/**
 * Lecture/écriture Drive et détection de changement (ARCHITECTURE.md
 * §4.7). Deux règles structurantes :
 *
 * - **Hasher le texte extrait et normalisé, jamais les octets** : backlog
 *   écrit des named ranges dans les notes de réunion, un hash binaire
 *   déclencherait un re-scan à chaque écriture de sa part.
 * - **Écraser, ne jamais supprimer/recréer** : `writeMarkdown`/
 *   `writeContent` réutilisent le fichier existant s'il y en a un, pour
 *   que l'URL Drive chargée dans le GEM reste stable indéfiniment.
 *
 * Note de conception : `hasChanged` prend le hash précédent en paramètre
 * plutôt que d'aller le chercher lui-même dans le référentiel (la
 * signature de la spec, `hasChanged(docId, newText)`, supposerait que
 * `core/drive` connaisse `core/referentiel` — une dépendance qui casserait
 * la séparation des couches pour un module qui ne devrait avoir besoin de
 * rien d'autre que DriveApp/Utilities). L'appelant (rag) lit
 * `Referentiel.documents()` pour obtenir le hash enregistré, puis appelle
 * cette fonction pure — testable hors GAS via vitest, comme demandé au §8.
 */

import { ExtractionError, ValidationError } from '../errors';

export class DriveIndex {
  /** MD5 du texte extrait, normalisé agressivement (espaces réduits) — jamais des octets du fichier source. */
  static contentHash(extractedText: string): string {
    const normalized = extractedText.trim().replace(/\s+/g, ' ');
    const digestBytes = Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, normalized);
    return digestBytes.map(b => (b & 0xff).toString(16).padStart(2, '0')).join('');
  }

  static hasChanged(previousHash: string, newText: string): boolean {
    return DriveIndex.contentHash(newText) !== previousHash;
  }

  /** Écrase un fichier Markdown existant du même nom dans ce dossier, ou le crée s'il n'existe pas. Retourne son ID Drive (stable). */
  static writeMarkdown(folderId: string, filename: string, content: string): string {
    return DriveIndex.writeOrOverwrite(folderId, filename, content);
  }

  /** Même mécanique que writeMarkdown, pour le contenu brut (ex: corps de mail nettoyé) plutôt qu'un Markdown destiné au GEM. */
  static writeContent(folderId: string, filename: string, content: string): string {
    return DriveIndex.writeOrOverwrite(folderId, filename, content);
  }

  private static writeOrOverwrite(folderId: string, filename: string, content: string): string {
    const folder = DriveApp.getFolderById(folderId);
    const existing = folder.getFilesByName(filename);
    if (existing.hasNext()) {
      const file = existing.next();
      file.setContent(content);
      return file.getId();
    }
    const created = folder.createFile(filename, content, MimeType.PLAIN_TEXT);
    return created.getId();
  }

  /** Droits d'écriture constatés sur un fichier — utilisé par le fallback lecture-seule de backlog (§5.3, point 5). */
  static isWritable(fileId: string): boolean {
    try {
      const file = DriveApp.getFileById(fileId);
      const email = Session.getActiveUser().getEmail();
      const access = file.getAccess(email);
      return access === DriveApp.Permission.EDIT || access === DriveApp.Permission.OWNER;
    } catch (e) {
      throw new ExtractionError(`Could not check write access for file ${fileId}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }

  /**
   * Résout un raccourci Drive vers son fichier cible (§5.1 — "un raccourci
   * dans le dossier de notes" comme parade au balayage limité aux dossiers
   * déclarés ; réutilisé par rag pour les "sources curées"). Ne lève
   * jamais : appelée depuis la boucle d'énumération de rag
   * (enumerateScanFolderFiles), qui n'est pas protégée par le try/catch
   * par-item de JobRunner — un raccourci cassé ne doit jamais faire
   * échouer tout le scan, seulement ce fichier-là (voir extractContent,
   * qui lève sur un mimeType SHORTCUT encore non résolu à ce stade,
   * remontant alors dans le chemin protégé de JobRunner). Boucle sur
   * quelques sauts par prudence (chaîne de raccourcis).
   */
  static resolveShortcut(file: GoogleAppsScript.Drive.File): GoogleAppsScript.Drive.File | null {
    let current = file;
    for (let hop = 0; hop < 3; hop++) {
      if (current.getMimeType() !== MimeType.SHORTCUT) return current;
      const targetId = current.getTargetId();
      if (!targetId) return null;
      try {
        current = DriveApp.getFileById(targetId);
      } catch {
        return null;
      }
    }
    return current.getMimeType() === MimeType.SHORTCUT ? null : current;
  }

  /** Crée un raccourci vers `targetId` dans `folderId` (widget "Sources curées", rag). */
  static createShortcut(folderId: string, targetId: string): GoogleAppsScript.Drive.File {
    return DriveApp.getFolderById(folderId).createShortcut(targetId);
  }

  /** Raccourcis présents dans `folderId` — jamais ceux en corbeille, Drive ne les liste pas. */
  static listShortcuts(folderId: string): GoogleAppsScript.Drive.File[] {
    const result: GoogleAppsScript.Drive.File[] = [];
    const it = DriveApp.getFolderById(folderId).getFiles();
    while (it.hasNext()) {
      const file = it.next();
      if (file.getMimeType() === MimeType.SHORTCUT) result.push(file);
    }
    return result;
  }

  /** Corbeille (réversible, ~30 jours) — jamais de suppression physique (règle d'or #13). */
  static trashFile(fileId: string): void {
    DriveApp.getFileById(fileId).setTrashed(true);
  }

  /**
   * Écrit (ou écrase) le fichier de découverte partagé entre les trois
   * projets Apps Script — `ScriptProperties` étant cloisonnées par projet
   * (§4.4), c'est le seul canal qui leur permet de se transmettre des IDs
   * sans copier/coller manuel. Retrouvé par NOM plutôt que par ID : c'est
   * justement l'ID qu'on cherche à ne plus avoir à connaître à l'avance.
   */
  static writeSharedConfig(values: Record<string, string>): void {
    const json = JSON.stringify(values, null, 2);
    const existing = DriveApp.getFilesByName(SHARED_CONFIG_FILENAME);
    if (existing.hasNext()) {
      existing.next().setContent(json);
    } else {
      DriveApp.createFile(SHARED_CONFIG_FILENAME, json, MimeType.PLAIN_TEXT);
    }
  }

  /**
   * Retrouve et lit le fichier de découverte partagé. `null` s'il n'existe
   * pas encore (aucun module n'a encore lancé de bootstrap) — jamais
   * d'erreur pour une simple absence. Lève en revanche si le nom est
   * ambigu (plusieurs fichiers), plutôt que de résoudre au hasard vers
   * potentiellement le mauvais classeur.
   */
  static discoverSharedConfig(): Record<string, string> | null {
    const it = DriveApp.getFilesByName(SHARED_CONFIG_FILENAME);
    if (!it.hasNext()) return null;
    const file = it.next();
    if (it.hasNext()) {
      throw new ValidationError(`Multiple files named "${SHARED_CONFIG_FILENAME}" found on Drive — remove the duplicates before discovering config.`);
    }
    try {
      return JSON.parse(file.getBlob().getDataAsString());
    } catch (e) {
      throw new ValidationError(`Could not parse ${SHARED_CONFIG_FILENAME}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
}

/** Nom du fichier de découverte partagé (voir writeSharedConfig/discoverSharedConfig) — un seul par compte Google, cherché par nom sur tout le Drive. */
export const SHARED_CONFIG_FILENAME = 'myassistant-config.json';

/**
 * Extrait un ID de fichier Drive depuis une URL Drive collée ou un ID brut
 * (widget "Sources curées", rag) — fonction pure, sans global GAS, testable
 * hors GAS via vitest comme demandé au §8.
 */
export function parseDriveFileId(input: string): string | null {
  const trimmed = (input || '').trim();
  if (!trimmed) return null;
  const patterns = [/\/d\/([-\w]{10,})/, /[?&]id=([-\w]{10,})/, /\/folders\/([-\w]{10,})/];
  for (const pattern of patterns) {
    const match = trimmed.match(pattern);
    if (match) return match[1];
  }
  return /^[-\w]{10,}$/.test(trimmed) ? trimmed : null;
}
