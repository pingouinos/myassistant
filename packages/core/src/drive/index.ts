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

/** Littéral plutôt que `MimeType.SHORTCUT` : cette valeur part dans une requête Drive, pas dans une comparaison Apps Script. */
const SHORTCUT_MIME_TYPE = 'application/vnd.google-apps.shortcut';

/** Métadonnées d'un raccourci Drive, telles qu'une seule réponse `Drive.Files.list` les rapporte — voir `DriveIndex.listShortcutInfos`. */
export interface ShortcutInfo {
  id: string;
  name: string;
  url: string;
  targetId: string;
  targetMimeType: string;
  /** RFC3339, tel que renvoyé par Drive — même forme que le `toISOString()` que produisait `getDateCreated()`. */
  createdAt: string;
}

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

  /** Inventaire léger d'un dossier, sans lire le contenu des fichiers. */
  static listFiles(folderId: string): Array<{ id: string; name: string }> {
    const files: Array<{ id: string; name: string }> = [];
    const iterator = DriveApp.getFolderById(folderId).getFiles();
    while (iterator.hasNext()) {
      const file = iterator.next();
      files.push({ id: file.getId(), name: file.getName() });
    }
    return files;
  }

  /** Premier dossier parent d'un fichier, '' s'il n'en a pas (fichier partagé hors de "Mon Drive"). */
  static parentFolderId(fileId: string): string {
    const parents = DriveApp.getFileById(fileId).getParents();
    return parents.hasNext() ? parents.next().getId() : '';
  }

  /** Écrase par ID afin de neutraliser un ancien corpus tout en gardant son URL stable. */
  static overwriteFile(fileId: string, content: string): void {
    DriveApp.getFileById(fileId).setContent(content);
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

  /** Lit un fichier par nom dans un dossier — null s'il n'existe pas. Repli du renderer quand un contentFileId enregistré est périmé (fichier supprimé puis recréé : nouvel ID, ligne pas réécrite tant que la source est "unchanged") — le nom, lui, est déterministe. */
  static readFileByName(folderId: string, filename: string): string | null {
    const files = DriveApp.getFolderById(folderId).getFilesByName(filename);
    return files.hasNext() ? files.next().getBlob().getDataAsString() : null;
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

  /**
   * Mêmes raccourcis que `listShortcuts`, mais en métadonnées plates et via
   * le service avancé Drive : le filtre par mimeType est appliqué côté
   * serveur (au lieu d'énumérer tout le dossier pour rejeter les non-
   * raccourcis un par un), et `shortcutDetails` arrive dans la même réponse
   * plutôt que par un `getTargetId()`/`getTargetMimeType()` par fichier.
   *
   * Renvoie des objets simples et non des `Drive.File` : l'appelant ne peut
   * ainsi pas rappeler un getter et réintroduire un aller-retour par ligne.
   */
  static listShortcutInfos(folderId: string): ShortcutInfo[] {
    // Un ID Drive est alphanumérique (plus `-` et `_`) ; on refuse tout le
    // reste au lieu de l'échapper, pour ne pas construire une requête
    // Drive à partir d'une valeur inattendue.
    if (!/^[A-Za-z0-9_-]+$/.test(folderId)) throw new Error(`Invalid Drive folder id: ${folderId}`);

    const infos: ShortcutInfo[] = [];
    let pageToken: string | undefined;
    do {
      const response = (Drive.Files as any).list({
        q: `'${folderId}' in parents and mimeType = '${SHORTCUT_MIME_TYPE}' and trashed = false`,
        fields: 'nextPageToken,items(id,title,alternateLink,createdDate,shortcutDetails(targetId,targetMimeType))',
        maxResults: 1000,
        supportsAllDrives: true,
        includeItemsFromAllDrives: true,
        pageToken
      });
      (response.items || []).forEach((item: any) => {
        infos.push({
          id: item.id || '',
          name: item.title || '',
          url: item.alternateLink || '',
          targetId: item.shortcutDetails?.targetId || '',
          targetMimeType: item.shortcutDetails?.targetMimeType || '',
          createdAt: item.createdDate || ''
        });
      });
      pageToken = response.nextPageToken;
    } while (pageToken);
    return infos;
  }

  /** Corbeille (réversible, ~30 jours) — jamais de suppression physique (règle d'or #13). */
  static trashFile(fileId: string): void {
    DriveApp.getFileById(fileId).setTrashed(true);
  }

  /**
   * Cherche un dossier par nom ; le crée s'il n'existe pas. Sans
   * `parentFolderId`, la recherche porte sur tout le Drive (pas seulement
   * la racine "Mon Drive") — c'est justement l'emplacement qu'on ne veut
   * pas avoir à connaître à l'avance, même règle que `writeSharedConfig`
   * ci-dessous pour l'ID. Avec `parentFolderId`, la recherche est bornée à
   * ce dossier précis, pour ne jamais confondre avec un homonyme ailleurs
   * sur le Drive. Utilisé par l'installation "un clic" de chaque module
   * (voir `rag`/`backlog`/`planner` `src/install/`, ARCHITECTURE.md §3.8).
   */
  static ensureFolder(name: string, parentFolderId?: string): string {
    if (!parentFolderId) {
      const existing = DriveApp.getFoldersByName(name);
      if (existing.hasNext()) return existing.next().getId();
      return DriveApp.createFolder(name).getId();
    }
    const parent = DriveApp.getFolderById(parentFolderId);
    const existing = parent.getFoldersByName(name);
    if (existing.hasNext()) return existing.next().getId();
    return parent.createFolder(name).getId();
  }

  /**
   * Écrit (en la fusionnant à l'existant) le fichier de découverte partagé
   * entre les trois projets Apps Script — `ScriptProperties` étant
   * cloisonnées par projet (§4.4), c'est le seul canal qui leur permet de
   * se transmettre des IDs sans copier/coller manuel. Retrouvé par NOM
   * plutôt que par ID : c'est justement l'ID qu'on cherche à ne plus avoir
   * à connaître à l'avance.
   *
   * Fusion, jamais écrasement total : `rag`, `backlog` et `planner`
   * publient chacun leur propre installation indépendamment (ARCHITECTURE.md
   * §3.8) — un appel de l'un ne doit jamais effacer ce qu'un autre a déjà
   * écrit ici.
   */
  static writeSharedConfig(values: Record<string, string>): void {
    const file = DriveIndex.findSharedConfigFile_();
    const existing = file ? DriveIndex.parseSharedConfigFile_(file) : {};
    const json = JSON.stringify({ ...existing, ...values }, null, 2);
    if (file) {
      file.setContent(json);
    } else {
      DriveApp.createFile(SHARED_CONFIG_FILENAME, json, MimeType.PLAIN_TEXT);
    }
  }

  /**
   * Retrouve et lit le fichier de découverte partagé. `null` s'il n'existe
   * pas encore (aucun module n'a encore été installé) — jamais d'erreur
   * pour une simple absence. Lève en revanche si le nom est ambigu
   * (plusieurs fichiers), plutôt que de résoudre au hasard vers
   * potentiellement le mauvais classeur.
   */
  static discoverSharedConfig(): Record<string, string> | null {
    const file = DriveIndex.findSharedConfigFile_();
    return file ? DriveIndex.parseSharedConfigFile_(file) : null;
  }

  private static findSharedConfigFile_(): GoogleAppsScript.Drive.File | null {
    // `getFilesByName` remonte aussi les fichiers de la corbeille : sans ce
    // filtre, un ancien myassistant-config.json supprimé suffit à rendre la
    // découverte « ambiguë » et donc à la faire échouer.
    const files: GoogleAppsScript.Drive.File[] = [];
    const it = DriveApp.getFilesByName(SHARED_CONFIG_FILENAME);
    while (it.hasNext()) {
      const file = it.next();
      if (!file.isTrashed()) files.push(file);
    }
    if (!files.length) return null;
    if (files.length > 1) {
      throw new ValidationError(`Multiple files named "${SHARED_CONFIG_FILENAME}" found on Drive (${files.map(f => f.getId()).join(', ')}) — remove the duplicates before discovering config.`);
    }
    return files[0];
  }

  private static parseSharedConfigFile_(file: GoogleAppsScript.Drive.File): Record<string, string> {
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
