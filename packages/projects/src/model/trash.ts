/**
 * Corbeille d'un projet : les cartes supprimées restent dans la feuille avec le
 * statut `deleted` (suppression logique), et peuvent revenir. Fonctions pures,
 * sans appel Apps Script.
 *
 * Une suppression marque d'un coup la carte et toute sa branche, dans une même
 * écriture : elles ont alors le même `updatedAt` et le même `updatedBy`. C'est
 * ce qui distingue une sous-tâche emportée avec sa carte (elle revient avec
 * elle) d'une sous-tâche supprimée seule auparavant (elle reste dans la
 * corbeille, comme entrée à part).
 */

import { isOccurrenceMark } from './recurrence';

export interface TrashRow {
  id: string;
  parentId?: string;
  title: string;
  status?: string;
  updatedAt?: string;
  updatedBy?: string;
  recurrence?: unknown;
}

export interface TrashEntry {
  id: string;
  title: string;
  /** Titre de la carte parente encore présente, vide si la carte revient à la racine. */
  parentTitle: string;
  deletedAt: string;
  deletedBy: string;
  /** Sous-tâches supprimées avec elle, qui reviendront avec elle. */
  subtasks: number;
}

const isDeleted = (r: TrashRow): boolean => r.status === 'deleted';

/** Même écriture : même date et même auteur. */
const sameDeletion = (a: TrashRow, b: TrashRow): boolean =>
  !!a.updatedAt && a.updatedAt === b.updatedAt && (a.updatedBy || '') === (b.updatedBy || '');

function childrenMap(rows: TrashRow[]): Map<string, TrashRow[]> {
  const out = new Map<string, TrashRow[]>();
  rows.forEach(r => {
    if (!r.parentId) return;
    const list = out.get(r.parentId) || [];
    list.push(r);
    out.set(r.parentId, list);
  });
  return out;
}

/** La carte et les sous-tâches supprimées avec elle, la carte en tête. */
export function deletionBatch(rows: TrashRow[], rootId: string): TrashRow[] {
  const root = rows.find(r => r.id === rootId);
  if (!root || !isDeleted(root)) return [];
  const kids = childrenMap(rows);
  const out: TrashRow[] = [];
  const seen = new Set<string>();
  const walk = (r: TrashRow): void => {
    if (seen.has(r.id)) return;
    seen.add(r.id);
    out.push(r);
    (kids.get(r.id) || []).filter(k => isDeleted(k) && sameDeletion(k, root)).forEach(walk);
  };
  walk(root);
  return out;
}

/**
 * Entrées de la corbeille, la plus récente en tête : chaque carte supprimée
 * qui n'a pas été emportée par la suppression de sa parente. Les occurrences
 * retirées par leur série (changement de rythme) n'y sont pas : la série les
 * recrée ou les retire elle-même.
 */
export function trashEntries(rows: TrashRow[]): TrashEntry[] {
  const byId = new Map(rows.map(r => [r.id, r] as [string, TrashRow]));
  return rows
    .filter(isDeleted)
    .filter(r => {
      const parent = r.parentId ? byId.get(r.parentId) : undefined;
      if (parent && isDeleted(parent) && sameDeletion(parent, r)) return false;
      if (isOccurrenceMark(r.recurrence) && parent && !isDeleted(parent)) return false;
      return true;
    })
    .map(r => {
      const parent = r.parentId ? byId.get(r.parentId) : undefined;
      return {
        id: r.id,
        title: r.title,
        parentTitle: parent && !isDeleted(parent) ? parent.title : '',
        deletedAt: r.updatedAt || '',
        deletedBy: r.updatedBy || '',
        subtasks: deletionBatch(rows, r.id).length - 1
      };
    })
    .sort((a, b) => (a.deletedAt < b.deletedAt ? 1 : a.deletedAt > b.deletedAt ? -1 : 0));
}
