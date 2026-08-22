/**
 * Un extracteur par type MIME (ARCHITECTURE.md §5.1) — porté depuis
 * l'ancien `packages/rag/Code.gs` (`parseFileContent`/`cleanExtractedText`),
 * fonctionnellement inchangé : c'est du code qui tourne déjà en
 * production, pas un point qui bénéficie d'être "corrigé" sans preuve
 * qu'il y a un bug réel.
 */

import { ExtractionError } from '@myassistant/core';

/** MIME types as strings — Apps Script MimeType class lacks PDF. */
const MimeTypeStrings = {
  SHORTCUT: 'application/vnd.google-apps.shortcut',
  GOOGLE_DOCS: 'application/vnd.google-apps.document',
  GOOGLE_SHEETS: 'application/vnd.google-apps.spreadsheet',
  GOOGLE_SLIDES: 'application/vnd.google-apps.presentation',
  PDF: 'application/pdf'
};

/**
 * Un chunk = une unité adressable du document (§4.3.9, §6.2 "contenu
 * intégral"). `anchor` identifie l'unité pour un humain (n° de slide, nom
 * d'onglet) ; `''` quand le format n'offre pas de découpage naturel moins
 * cher qu'un rendu page-à-page (Docs, PDF) — un chunk unique couvre alors
 * tout le document plutôt que d'inventer une pagination. `stableKey` est la
 * clé de réconciliation au re-scan (voir `rag/chunker`) — native quand la
 * source en fournit une (`sheetId`/`objectId`, stable même si l'onglet/la
 * diapositive est renommé·e ou déplacé·e), sinon la constante `'body'` pour
 * un document à chunk unique.
 */
export interface ExtractionChunk {
  stableKey: string;
  anchor: string;
  text: string;
}

/** Change à chaque évolution de la logique d'extraction ci-dessous — force une reconstruction complète au prochain scan même si le contenu Drive est inchangé (voir discovery/index.ts). */
export const EXTRACTOR_VERSION = '2';

/**
 * Exporte un fichier Google (Doc, Slides) en texte brut via l'API Drive REST,
 * authentifié par le token du script — ne requiert que les scopes `drive` et
 * `script.external_request`, tous deux déjà accordés au déploiement.
 * Remplace DocumentApp/SlidesApp, dont les scopes dédiés
 * (auth/documents, auth/presentations) ne sont pas accordés sur le
 * déploiement Workspace et n'ont pas pu l'être (aucun écran de consentement
 * proposé malgré la mise à jour du manifeste — restriction d'administration
 * probable). Prouvé en production : "Vous n'êtes pas autorisé à appeler
 * SlidesApp.openById / DocumentApp.openById".
 */
function exportAsText_(fileId: string): string {
  const response = UrlFetchApp.fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}/export?mimeType=text%2Fplain&supportsAllDrives=true`,
    { headers: { Authorization: `Bearer ${ScriptApp.getOAuthToken()}` }, muteHttpExceptions: true }
  );
  const code = response.getResponseCode();
  if (code !== 200) {
    throw new Error(`Drive export failed (HTTP ${code}): ${response.getContentText().slice(0, 300)}`);
  }
  return response.getContentText();
}

export interface ExtractionResult {
  /** Concaténation de tous les chunks — pour le hash (§4.7) et le classifieur (§5.1), qui n'ont besoin d'aucune structure. */
  text: string;
  chunks: ExtractionChunk[];
}

export function extractContent(fileId: string, mimeType: string): ExtractionResult {
  try {
    // Raccourci Drive encore non résolu à ce stade (§5.1, "sources curées")
    // : sa cible a disparu ou est devenue inaccessible entre le balayage et
    // l'extraction (voir resolveShortcut dans core/drive, appelé depuis
    // discovery/index.ts). Lever ici — plutôt que de tomber dans le
    // fallback silencieux `{text: '', chunks: []}` ci-dessous — fait
    // remonter l'échec dans le chemin déjà protégé/quarantiné de JobRunner
    // via processDiscoveredFile, sans inventer de nouveau canal d'erreur.
    if (mimeType === MimeTypeStrings.SHORTCUT) {
      throw new Error('Unresolved Drive shortcut (target missing or inaccessible)');
    }

    if (mimeType === MimeTypeStrings.GOOGLE_DOCS) {
      const text = exportAsText_(fileId);
      return { text, chunks: [{ stableKey: 'body', anchor: '', text }] };
    }

    if (mimeType === MimeTypeStrings.GOOGLE_SHEETS) {
      const chunks: ExtractionChunk[] = [];
      SpreadsheetApp.openById(fileId)
        .getSheets()
        .forEach(sheet => {
          let sheetText = '';
          sheet.getDataRange().getDisplayValues().forEach(row => {
            const line = row.filter(String).join(' | ');
            if (line) sheetText += line + '\n';
          });
          // sheetId : ID natif stable de l'onglet (survit à un renommage/déplacement), contrairement à getName() gardé ici seulement comme anchor d'affichage.
          if (sheetText) chunks.push({ stableKey: String(sheet.getSheetId()), anchor: sheet.getName(), text: sheetText });
        });
      return { text: chunks.map(c => c.text).join('\n'), chunks };
    }

    if (mimeType === MimeTypeStrings.GOOGLE_SLIDES) {
      // Export texte brut via l'API Drive (voir exportAsText_) : on perd le
      // découpage par diapositive qu'offrait SlidesApp (stableKey objectId,
      // anchor "Slide N") au profit d'un chunk unique 'body' — même
      // granularité que Docs/PDF. À restaurer si les scopes dédiés
      // deviennent accessibles un jour sur le déploiement Workspace.
      const text = exportAsText_(fileId);
      return { text, chunks: [{ stableKey: 'body', anchor: '', text }] };
    }

    if (mimeType === MimeTypeStrings.PDF) {
      const blob = DriveApp.getFileById(fileId).getBlob();
      // Syntaxe Drive v2 stricte ("insert"/"title") : le manifeste déclare le
      // service avancé Drive en v2, où "create"/"name" (forme v3, héritée du
      // portage de l'ancien Code.gs) n'existe pas — prouvé en production par
      // "Drive.Files.create is not a function". `ocr: true` convertit le PDF
      // en Google Doc (texte extrait, y compris pour un PDF scanné) ; pas de
      // mimeType cible dans la ressource — le déclarer Google Docs fait
      // rejeter l'appel ("OCR is not supported for files of type
      // application/vnd.google-apps.document", prouvé en production aussi).
      // `as any` pour contourner un désaccord de typage avec
      // @types/google-apps-script. Un seul chunk : l'OCR de conversion insère
      // des sauts de page dans le Doc temporaire, mais les détecter proprement
      // (éléments PageBreak) reste à faire — pas de pagination inventée en
      // attendant.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const tempFile = (Drive.Files as any).insert({ title: 'Temp OCR' }, blob, { ocr: true });
      try {
        // Export texte brut du Doc temporaire (voir exportAsText_) plutôt que
        // DocumentApp.openById, dont le scope auth/documents n'est pas accordé.
        const text = exportAsText_(tempFile.id);
        return { text, chunks: [{ stableKey: 'body', anchor: '', text }] };
      } finally {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (Drive.Files as any).remove(tempFile.id);
      }
    }

    return { text: '', chunks: [] };
  } catch (e) {
    throw new ExtractionError(`Failed to extract content from ${fileId} (${mimeType}): ${e instanceof Error ? e.message : String(e)}`);
  }
}

// Constructeurs de RegExp à partir de chaînes (plutôt que des littéraux
// /-/ inline) : évite tout souci d'échappement Unicode lors de
// l'édition de ce fichier — voir cleanExtractedText ci-dessous.
const PRIVATE_USE_AREA_PATTERN = new RegExp('[' + '\\uE000-\\uF8FF' + ']', 'g');
const NBSP = String.fromCharCode(160);

/** Pictogrammes parasites, espaces insécables/multiples, lignes vides en excès — porté depuis cleanExtractedText. */
export function cleanExtractedText(rawText: string): string {
  if (!rawText) return '';
  return rawText
    .replace(PRIVATE_USE_AREA_PATTERN, '')
    .split(NBSP)
    .join(' ')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/^\s*[\r\n]/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
