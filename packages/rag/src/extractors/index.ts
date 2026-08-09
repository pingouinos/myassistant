/**
 * Un extracteur par type MIME (ARCHITECTURE.md §5.1) — porté depuis
 * l'ancien `packages/rag/Code.gs` (`parseFileContent`/`cleanExtractedText`),
 * fonctionnellement inchangé : c'est du code qui tourne déjà en
 * production, pas un point qui bénéficie d'être "corrigé" sans preuve
 * qu'il y a un bug réel.
 */

import { ExtractionError } from '@myassistant/core';

/**
 * Un chunk = une unité adressable du document (§6.2 "contenu intégral" —
 * "chunks avec ancres"). `anchor` identifie l'unité pour un humain (n° de
 * slide, nom d'onglet) ; `''` quand le format n'offre pas de découpage
 * naturel moins cher qu'un rendu page-à-page (Docs, PDF) — un chunk unique
 * couvre alors tout le document plutôt que d'inventer une pagination.
 */
export interface ExtractionChunk {
  anchor: string;
  text: string;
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
    if (mimeType === MimeType.SHORTCUT) {
      throw new Error('Unresolved Drive shortcut (target missing or inaccessible)');
    }

    if (mimeType === MimeType.GOOGLE_DOCS) {
      const text = DocumentApp.openById(fileId).getBody().getText();
      return { text, chunks: [{ anchor: '', text }] };
    }

    if (mimeType === MimeType.GOOGLE_SHEETS) {
      const chunks: ExtractionChunk[] = [];
      SpreadsheetApp.openById(fileId)
        .getSheets()
        .forEach(sheet => {
          let sheetText = '';
          sheet.getDataRange().getDisplayValues().forEach(row => {
            const line = row.filter(String).join(' | ');
            if (line) sheetText += line + '\n';
          });
          if (sheetText) chunks.push({ anchor: sheet.getName(), text: sheetText });
        });
      return { text: chunks.map(c => c.text).join('\n'), chunks };
    }

    if (mimeType === MimeType.GOOGLE_SLIDES) {
      const chunks: ExtractionChunk[] = [];
      SlidesApp.openById(fileId)
        .getSlides()
        .forEach((slide, index) => {
          let slideText = '';
          slide.getShapes().forEach(shape => {
            try {
              if (shape.getText) slideText += shape.getText().asString() + '\n';
            } catch {
              // forme sans texte (image, ligne...) : ignorée.
            }
          });
          if (slideText) chunks.push({ anchor: `Slide ${index + 1}`, text: slideText });
        });
      return { text: chunks.map(c => c.text).join('\n'), chunks };
    }

    if (mimeType === MimeType.PDF) {
      const blob = DriveApp.getFileById(fileId).getBlob();
      // Conservé à l'identique de l'ancien Code.gs (service avancé Drive v2,
      // appelé ici avec la forme "create"/"name" plutôt que "insert"/"title")
      // : ce chemin tourne déjà en production, on ne le "corrige" pas vers
      // la syntaxe v2 stricte sans preuve qu'il y a un vrai bug. `as any`
      // pour contourner un désaccord de typage avec @types/google-apps-script
      // — à vérifier au premier `npm run typecheck` réel. Un seul chunk :
      // l'OCR de conversion insère des sauts de page dans le Doc temporaire,
      // mais les détecter proprement (éléments PageBreak) reste à faire —
      // pas de pagination inventée en attendant.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const tempFile = (Drive.Files as any).create({ name: 'Temp OCR', mimeType: MimeType.GOOGLE_DOCS }, blob);
      const text = DocumentApp.openById(tempFile.id).getBody().getText();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (Drive.Files as any).remove(tempFile.id);
      return { text, chunks: [{ anchor: '', text }] };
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
