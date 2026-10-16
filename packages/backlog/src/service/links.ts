/**
 * Liens d'une action (colonne `file`, nom historique gardé pour ne pas
 * casser le Sheet) : un lien par ligne, « Titre | URL » ou l'URL seule. Une
 * ligne sans URL reste un simple nom de fichier. Le Sheet reste lisible et
 * modifiable à la main ; l'ancien contenu (un seul lien ou nom) est déjà au
 * bon format.
 */

export interface CardLink {
  /** Vide si non saisi : l'interface affiche alors un titre déduit de l'URL. */
  title: string;
  /** Vide pour un simple nom de fichier, sans lien. */
  url: string;
}

const SEPARATOR = ' | ';

function isUrl(value: string): boolean {
  return /^https?:\/\/\S+$/i.test(value);
}

/** Cellule → liens, dans l'ordre. */
export function parseLinks(cell: unknown): CardLink[] {
  return String(cell ?? '').split(/\r?\n/).map(line => line.trim()).filter(Boolean).map(line => {
    if (isUrl(line)) return { title: '', url: line };
    const at = line.lastIndexOf(SEPARATOR.trim());
    if (at > 0) {
      const url = line.slice(at + 1).trim();
      if (isUrl(url)) return { title: line.slice(0, at).trim(), url };
    }
    return { title: line, url: '' };
  });
}

/** Liens → cellule ; les entrées vides ou en double (même URL) sont écartées. */
export function formatLinks(links: CardLink[]): string {
  const seen: Record<string, boolean> = {};
  return (links || []).map(l => ({ title: String(l.title || '').replace(/\s*\|\s*/g, ' ').replace(/\s+/g, ' ').trim(), url: String(l.url || '').trim() }))
    .filter(l => {
      if (l.url && !isUrl(l.url)) { l.title = l.title || l.url; l.url = ''; }
      if (!l.title && !l.url) return false;
      if (!l.url) return true;
      if (seen[l.url]) return false;
      seen[l.url] = true;
      return true;
    })
    .map(l => (!l.url ? l.title : l.title ? l.title + SEPARATOR + l.url : l.url))
    .join('\n');
}

/** Identifiant Drive d'un lien Docs/Sheets/Slides/Drive, vide sinon. */
export function driveFileId(url: string): string {
  const m = /docs\.google\.com\/(?:document|spreadsheets|presentation|forms|drawings)\/d\/([\w-]{20,})/.exec(url)
    || /drive\.google\.com\/(?:file\/d\/|drive\/(?:u\/\d+\/)?folders\/|open\?id=)([\w-]{20,})/.exec(url);
  return m ? m[1] : '';
}
