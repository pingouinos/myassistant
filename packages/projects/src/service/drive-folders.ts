/**
 * Dossiers Drive choisis par l'administrateur (lien collé) : dossier des
 * nouveaux classeurs projet, dossier des sauvegardes. Leur ID est gardé dans
 * les propriétés du script ; un dossier supprimé ou devenu inaccessible est
 * ignoré et l'emplacement par défaut reprend.
 */

type Folder = GoogleAppsScript.Drive.Folder;

/** Propriété du script qui garde le dossier des nouveaux classeurs projet. */
export const PROJECTS_FOLDER_KEY = 'PROJECTS_FOLDER_ID';

/** ID Drive d'un lien de dossier collé (…/folders/<id>…) ou d'un ID nu. */
export function folderIdFrom(value: unknown): string {
  const text = String(value || '').trim();
  const m = text.match(/\/folders\/([\w-]{10,})/) || text.match(/[?&]id=([\w-]{10,})/) || text.match(/^([\w-]{10,})$/);
  if (!m) throw new Error('Colle le lien d\'un dossier Google Drive (https://drive.google.com/drive/folders/…).');
  return m[1];
}

/** Ouvre le dossier d'un lien collé, avec un message clair s'il ne s'ouvre pas avec le compte courant. */
export function openFolderLink(link: unknown): Folder {
  const id = folderIdFrom(link);
  try {
    const folder = DriveApp.getFolderById(id);
    if (folder.isTrashed()) throw new Error('dans la corbeille');
    return folder;
  } catch {
    throw new Error('Ce dossier ne s\'ouvre pas avec ton compte : vérifie le lien, ou qu\'il t\'est partagé en modification.');
  }
}

/** Le dossier gardé sous `key`, s'il existe encore (même déplacé) et s'ouvre avec le compte courant. */
export function storedFolder(key: string): Folder | null {
  const id = PropertiesService.getScriptProperties().getProperty(key);
  if (!id) return null;
  try {
    const folder = DriveApp.getFolderById(id);
    return folder.isTrashed() ? null : folder;
  } catch {
    return null;
  }
}

/** Dossier parent d'un fichier, ou null (fichier à la racine d'un Drive auquel on n'a pas accès). */
export function parentFolder(fileId: string): Folder | null {
  const parents = DriveApp.getFileById(fileId).getParents();
  return parents.hasNext() ? parents.next() : null;
}
