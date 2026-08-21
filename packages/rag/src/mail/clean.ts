/**
 * Nettoyage des corps de mail (ARCHITECTURE.md §5.2.3), dans cet ordre :
 * retrait du texte cité, puis coupe à la première signature/mention
 * légale rencontrée. Les motifs vivent dans CLEANING_RULES (feuille du
 * référentiel), pas en dur ici — ajustables sans déploiement, l'exhaustivité
 * n'étant pas visée (le pire cas est un peu de redondance, jamais une
 * perte de contenu).
 */

import { Referentiel, CleaningRule } from '@myassistant/core';

export function cleanMailBody(rawBody: string): string {
  return cleanMailBodyWithRules(rawBody, Referentiel.cleaningRules());
}

/**
 * Cœur pur de `cleanMailBody`, séparé pour être testable (vitest) sans
 * environnement Apps Script — `Referentiel.cleaningRules()` dépend de
 * `SpreadsheetApp`/`CacheService`, ce que cette fonction n'a jamais besoin
 * de connaître. Extraction pure, comportement inchangé.
 */
export function cleanMailBodyWithRules(rawBody: string, rules: CleaningRule[]): string {
  let text = rawBody;

  rules
    .filter(r => r.type === 'quote')
    .forEach(rule => {
      text = cutAtFirstMatch(text, rule.pattern);
    });

  const cutRules = rules.filter(r => r.type === 'signature' || r.type === 'legal_notice');
  let earliestCutIndex = -1;
  cutRules.forEach(rule => {
    const index = safeSearchIndex(text, rule.pattern);
    if (index !== -1 && (earliestCutIndex === -1 || index < earliestCutIndex)) {
      earliestCutIndex = index;
    }
  });
  if (earliestCutIndex !== -1) text = text.slice(0, earliestCutIndex);

  return text.trim();
}

function cutAtFirstMatch(text: string, pattern: string): string {
  const index = safeSearchIndex(text, pattern);
  return index === -1 ? text : text.slice(0, index);
}

function safeSearchIndex(text: string, pattern: string): number {
  try {
    const regex = new RegExp(pattern, 'im');
    const match = regex.exec(text);
    return match ? match.index : -1;
  } catch {
    return -1; // pattern invalide dans CLEANING_RULES : ignoré plutôt que de faire planter tout le job.
  }
}

/** Décode le corps texte brut d'un message Gmail API (parties imbriquées, base64url) — prend la première partie text/plain trouvée. */
export function extractPlainTextBody(payload: GoogleAppsScript.Gmail.Schema.MessagePart | undefined): string {
  if (!payload) return '';

  const mimeType = (payload.mimeType || '').toLowerCase();

  if (mimeType.startsWith('text/plain')) {
    if (typeof payload.body?.data === 'string' && payload.body.data) {
      const decoded = decodeBase64Url(payload.body.data);
      if (decoded) return decoded;
    }
  }

  // Chercher récursivement dans les parts
  if (payload.parts && Array.isArray(payload.parts)) {
    for (let i = 0; i < payload.parts.length; i++) {
      const found = extractPlainTextBody(payload.parts[i]);
      if (found) return found;
    }
  }

  return '';
}

/** Décode le corps HTML d'un message Gmail API, en le convertissant en texte brut. Prend la première partie text/html trouvée après avoir cherché text/plain. */
export function extractBodyText(payload: GoogleAppsScript.Gmail.Schema.MessagePart | undefined): string {
  const plainText = extractPlainTextBody(payload);
  if (plainText) return plainText;

  const html = extractHtmlBody(payload);
  if (!html) return '';

  return stripHtmlTags(html);
}

function extractHtmlBody(payload: GoogleAppsScript.Gmail.Schema.MessagePart | undefined): string {
  if (!payload) return '';

  const mimeType = (payload.mimeType || '').toLowerCase();

  if (mimeType.startsWith('text/html')) {
    if (typeof payload.body?.data === 'string' && payload.body.data) {
      const decoded = decodeBase64Url(payload.body.data);
      if (decoded) return decoded;
    }
  }

  // Chercher récursivement dans les parts
  if (payload.parts && Array.isArray(payload.parts)) {
    for (let i = 0; i < payload.parts.length; i++) {
      const found = extractHtmlBody(payload.parts[i]);
      if (found) return found;
    }
  }

  return '';
}

function stripHtmlTags(html: string): string {
  // Remplace les balises br et div par des retours à la ligne
  let text = html.replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|li|blockquote)>/gi, '\n');
  // Retire tous les autres tags HTML
  text = text.replace(/<[^>]+>/g, '');
  // Décodes les entités HTML courantes
  text = text
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&#x27;/g, "'");
  // Nettoie les espaces blancs inutiles
  text = text
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean)
    .join('\n');
  return text.trim();
}

/**
 * `data` vient de l'API Gmail (frontière externe, jamais garantie par le
 * typage TypeScript à l'exécution) — un corps vide ou une pièce jointe sans
 * texte peut renvoyer autre chose qu'une chaîne selon le message. Un
 * message dont le décodage échoue perd son corps mais ne doit jamais faire
 * planter tout le scan (voir safeSearchIndex, même principe).
 *
 * `base64DecodeWebSafe` est obligatoire ici : l'API Gmail renvoie du
 * base64url SANS padding, que `Utilities.base64Decode` (contrairement au
 * Buffer de Node utilisé par le mock vitest) rejette — chaque corps
 * décodait donc en chaîne vide en production alors que les tests passaient.
 */
function decodeBase64Url(data: string): string {
  if (typeof data !== 'string') return '';
  try {
    return Utilities.newBlob(Utilities.base64DecodeWebSafe(data)).getDataAsString('UTF-8');
  } catch {
    // Repli si la variante web-safe échoue (donnée déjà en base64 standard) : normalisation + padding explicites.
    try {
      let normalized = data.replace(/-/g, '+').replace(/_/g, '/');
      while (normalized.length % 4 !== 0) normalized += '=';
      return Utilities.newBlob(Utilities.base64Decode(normalized)).getDataAsString('UTF-8');
    } catch {
      return '';
    }
  }
}
