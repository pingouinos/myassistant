/**
 * Un extracteur par type MIME (ARCHITECTURE.md §5.1) — porté depuis
 * l'ancien `packages/rag/Code.gs` (`parseFileContent`/`cleanExtractedText`),
 * fonctionnellement inchangé : c'est du code qui tourne déjà en
 * production, pas un point qui bénéficie d'être "corrigé" sans preuve
 * qu'il y a un bug réel.
 */

import { ExtractionError } from '@myassistant/core';

export interface ExtractionResult {
  text: string;
}

export function extractContent(fileId: string, mimeType: string): ExtractionResult {
  try {
    // Raccourci Drive encore non résolu à ce stade (§5.1, "sources curées")
    // : sa cible a disparu ou est devenue inaccessible entre le balayage et
    // l'extraction (voir resolveShortcut dans core/drive, appelé depuis
    // discovery/index.ts). Lever ici — plutôt que de tomber dans le
    // fallback silencieux `{text: ''}` ci-dessous — fait remonter l'échec
    // dans le chemin déjà protégé/quarantiné de JobRunner via
    // processDiscoveredFile, sans inventer de nouveau canal d'erreur.
    if (mimeType === MimeType.SHORTCUT) {
      throw new Error('Unresolved Drive shortcut (target missing or inaccessible)');
    }

    if (mimeType === MimeType.GOOGLE_DOCS) {
      return { text: DocumentApp.openById(fileId).getBody().getText() };
    }

    if (mimeType === MimeType.GOOGLE_SHEETS) {
      let text = '';
      SpreadsheetApp.openById(fileId)
        .getSheets()
        .forEach(sheet => {
          sheet.getDataRange().getDisplayValues().forEach(row => {
            text += row.filter(String).join(' | ') + '\n';
          });
        });
      return { text };
    }

    if (mimeType === MimeType.GOOGLE_SLIDES) {
      let text = '';
      SlidesApp.openById(fileId)
        .getSlides()
        .forEach(slide => {
          slide.getShapes().forEach(shape => {
            try {
              if (shape.getText) text += shape.getText().asString() + '\n';
            } catch {
              // forme sans texte (image, ligne...) : ignorée.
            }
          });
        });
      return { text };
    }

    if (mimeType === MimeType.PDF) {
      const blob = DriveApp.getFileById(fileId).getBlob();
      // Conservé à l'identique de l'ancien Code.gs (service avancé Drive v2,
      // appelé ici avec la forme "create"/"name" plutôt que "insert"/"title")
      // : ce chemin tourne déjà en production, on ne le "corrige" pas vers
      // la syntaxe v2 stricte sans preuve qu'il y a un vrai bug. `as any`
      // pour contourner un désaccord de typage avec @types/google-apps-script
      // — à vérifier au premier `npm run typecheck` réel.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const tempFile = (Drive.Files as any).create({ name: 'Temp OCR', mimeType: MimeType.GOOGLE_DOCS }, blob);
      const text = DocumentApp.openById(tempFile.id).getBody().getText();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (Drive.Files as any).remove(tempFile.id);
      return { text };
    }

    return { text: '' };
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
