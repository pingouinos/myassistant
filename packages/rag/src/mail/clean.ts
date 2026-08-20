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

  if (payload.mimeType === 'text/plain' && typeof payload.body?.data === 'string' && payload.body.data) {
    return decodeBase64Url(payload.body.data);
  }

  for (const part of payload.parts || []) {
    const found = extractPlainTextBody(part);
    if (found) return found;
  }

  return '';
}

/**
 * `data` vient de l'API Gmail (frontière externe, jamais garantie par le
 * typage TypeScript à l'exécution) — un corps vide ou une pièce jointe sans
 * texte peut renvoyer autre chose qu'une chaîne selon le message. Un
 * message dont le décodage échoue perd son corps mais ne doit jamais faire
 * planter tout le scan (voir safeSearchIndex, même principe).
 */
function decodeBase64Url(data: string): string {
  if (typeof data !== 'string') return '';
  // L'API Gmail renvoie du base64url sans padding (RFC 4648 §5) : Utilities.base64Decode
  // exige une longueur multiple de 4 et lève sinon (voir catch ci-dessous, silencieux) — d'où
  // le padding manuel, sans quoi TOUT corps de message échoue au décodage (fils vides).
  const normalized = data.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  try {
    return Utilities.newBlob(Utilities.base64Decode(padded)).getDataAsString('UTF-8');
  } catch {
    return '';
  }
}
