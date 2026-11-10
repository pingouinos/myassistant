/**
 * Révision de chaque classeur projet, pour prévenir un écran ouvert qu'un autre
 * a modifié le projet depuis son chargement (bandeau « Rafraîchir »).
 *
 * Tenue dans le cache du script, sans écriture dans Sheets : chaque écriture
 * sous `withLock` (sheets.ts) y ajoute son auteur, sous le bail du classeur,
 * donc sans course. Le numéro est un horodatage strictement croissant : une
 * entrée expirée (6 h sans écriture) ne fait pas revenir le compteur en arrière.
 */

export interface RevEntry { n: number; by: string }
interface RevLog { n: number; log: RevEntry[] }

const REV_SECONDS = 21600;
const KEEP = 40;
const revKey = (workbookId: string): string => 'projects:rev:v1:' + workbookId;

function read(workbookId: string): RevLog {
  try {
    const hit = CacheService.getScriptCache().get(revKey(workbookId));
    const parsed = hit ? (JSON.parse(hit) as RevLog) : null;
    if (parsed && typeof parsed.n === 'number' && Array.isArray(parsed.log)) return parsed;
  } catch {
    // Cache illisible : comme vide.
  }
  return { n: 0, log: [] };
}

/** Appelé après chaque écriture d'un classeur projet ; ne fait jamais échouer l'écriture. */
export function noteChange(workbookId: string): void {
  try {
    const by = String(Session.getActiveUser().getEmail() || '').trim().toLowerCase();
    const cur = read(workbookId);
    const n = Math.max(cur.n + 1, Date.now());
    const log = cur.log.concat([{ n, by }]).slice(-KEEP);
    CacheService.getScriptCache().put(revKey(workbookId), JSON.stringify({ n, log }), REV_SECONDS);
  } catch {
    // Sans cache, pas de bandeau : l'écriture, elle, est faite.
  }
}

/** Révision actuelle, renvoyée avec le tableau : le client la compare ensuite. */
export function currentRev(workbookId: string): number {
  return read(workbookId).n;
}

/** Auteurs (e-mails, sans doublon, dans l'ordre) des écritures postérieures à `since`. */
export function changedSince(workbookId: string, since: number): string[] {
  const out: string[] = [];
  read(workbookId).log.forEach(e => {
    if (e.n > since && e.by && out.indexOf(e.by) < 0) out.push(e.by);
  });
  return out;
}
