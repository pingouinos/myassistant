/**
 * Import des actions d'un ancien classeur backlog (format d'origine, avant
 * la réécriture : en-têtes « Project, Tags, Task ID, Action, Frequency,
 * Nature, Owner/Involved Persons, Status, Post date, Due Date, Priority,
 * CW, File, Action Type, Notes ») vers l'onglet ACTIONS de MyAssistant_Data
 * (D-020).
 *
 * Lecture seule côté source, jamais de modification de l'ancien classeur.
 * Idempotent : chaque action importée garde la trace de son ancien
 * « Task ID » dans `comments`, et une ligne déjà importée n'est jamais
 * réinsérée — relancer l'import après avoir complété l'ancien fichier
 * n'ajoute que les nouvelles lignes.
 */

import { Ids, Referentiel, readSheetDisplayRows } from '@myassistant/core';
import { ActionEntity, ACTIONS_SHEET_NAME, actionsRepo, matchCode, dedupKey } from './index';

/** Ce que la conversion d'une ligne produit, avant résolution projet/statut contre le référentiel. */
export interface LegacyAction {
  legacyId: string;
  project: string;
  description: string;
  owner: string;
  dueDate: string;
  status: string;
  priority: string;
  frequency: string;
  type: string;
  comments: string;
}

/** Repère posé dans `comments` pour reconnaître une action déjà importée. */
export function legacyMarker(legacyId: string): string {
  return `[ancien ID ${legacyId}]`;
}

/** En-tête normalisé : minuscules, sans espaces, retours à la ligne ni ponctuation (« Owner/\nInvolved Persons » → « ownerinvolvedpersons »). */
export function normalizeHeader(header: string): string {
  return String(header || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

/** Pour chaque champ, les en-têtes (normalisés) acceptés, du plus précis au plus vague. */
const HEADER_ALIASES: Record<string, string[]> = {
  project: ['project', 'projet'],
  tags: ['tags', 'tag'],
  legacyId: ['taskid', 'id'],
  description: ['action', 'description'],
  frequency: ['frequency', 'frequence'],
  nature: ['nature'],
  owner: ['ownerinvolvedpersons', 'owner', 'porteur'],
  status: ['status', 'statut'],
  postDate: ['postdate'],
  dueDate: ['duedate', 'echeance'],
  priority: ['priority', 'priorite'],
  cw: ['cw'],
  file: ['file', 'fichier'],
  actionType: ['actiontype', 'type'],
  notes: ['notes', 'comments', 'commentaires']
};

export function columnIndexes(headers: string[]): Record<string, number> {
  const normalized = headers.map(normalizeHeader);
  const indexes: Record<string, number> = {};
  Object.keys(HEADER_ALIASES).forEach(field => {
    for (const alias of HEADER_ALIASES[field]) {
      const index = normalized.indexOf(alias);
      if (index !== -1) {
        indexes[field] = index;
        break;
      }
    }
  });
  return indexes;
}

/**
 * Convertit une ligne de l'ancien format. Les colonnes sans équivalent
 * direct (Tags, Nature, Post date, CW, File) ne sont pas perdues : elles
 * sont reportées dans `comments`, après les notes. `null` pour une ligne
 * sans texte d'action (ligne vide ou de séparation).
 */
export function legacyRowToAction(row: string[], indexes: Record<string, number>): LegacyAction | null {
  const cell = (field: string): string => (indexes[field] === undefined ? '' : String(row[indexes[field]] ?? '').trim());
  const description = cell('description');
  if (!description) return null;

  const legacyId = cell('legacyId');
  const extras = [
    cell('tags') && `Tags : ${cell('tags')}`,
    cell('nature') && `Nature : ${cell('nature')}`,
    cell('postDate') && `Créée le : ${cell('postDate')}`,
    cell('cw') && `CW : ${cell('cw')}`,
    cell('file') && `Fichier : ${cell('file')}`
  ].filter(Boolean);

  const comments = [cell('notes'), extras.join(' · '), legacyId && legacyMarker(legacyId)]
    .filter(Boolean)
    .join('\n');

  return {
    legacyId,
    project: cell('project'),
    description,
    owner: cell('owner'),
    dueDate: cell('dueDate'),
    status: cell('status'),
    priority: cell('priority'),
    frequency: cell('frequency'),
    type: cell('actionType') || cell('nature'),
    comments
  };
}

/** Écarte les lignes déjà présentes : même ancien ID si la ligne en a un, sinon même (projet, description). */
export function filterAlreadyImported(candidates: LegacyAction[], existing: Array<{ comments: string; projectCode: string; description: string }>, resolveProject: (raw: string) => string): LegacyAction[] {
  const seenKeys = new Set(existing.map(a => dedupKey(a.projectCode, a.description)));
  return candidates.filter(candidate => {
    if (candidate.legacyId) {
      const marker = legacyMarker(candidate.legacyId);
      return !existing.some(a => (a.comments || '').indexOf(marker) !== -1);
    }
    return !seenKeys.has(dedupKey(resolveProject(candidate.project), candidate.description));
  });
}

export interface LegacyImportResult {
  sheet: string;
  read: number;
  imported: number;
  skipped: number;
  /** En-têtes reconnus dans l'ancien fichier — affichés pour vérifier que la correspondance des colonnes est la bonne. */
  recognizedColumns: string[];
}

export function importLegacyActions(sourceSpreadsheetId: string): LegacyImportResult {
  const { sheet, headers, rows } = readSheetDisplayRows(sourceSpreadsheetId, ACTIONS_SHEET_NAME);
  const indexes = columnIndexes(headers);
  if (indexes.description === undefined) {
    throw new Error(`Aucune colonne « Action » ou « Description » trouvée dans l'onglet « ${sheet} » : ce n'est pas un ancien fichier d'actions.`);
  }

  // Projets et statuts lus une seule fois : une table vide (STATUSES juste
  // après l'installation) n'est pas mise en cache, et la relire à chaque
  // ligne fait dépasser la limite d'exécution d'Apps Script.
  const projects = Referentiel.projects();
  const statuses = Referentiel.statuses('action');
  const resolveProjectCode = (raw: string): string => matchCode(raw, projects);
  const resolveStatusCode = (raw: string): string => matchCode(raw, statuses);

  const candidates = rows.map(row => legacyRowToAction(row, indexes)).filter((a): a is LegacyAction => a !== null);
  const repo = actionsRepo();
  const fresh = filterAlreadyImported(candidates, repo.findAll(true), resolveProjectCode);
  const ids = Ids.nextBatch('ACT', fresh.length);

  repo.insertManyWithId(fresh.map((action, i): Omit<ActionEntity, 'createdAt' | 'updatedAt'> => ({
    id: ids[i],
    projectCode: resolveProjectCode(action.project),
    description: action.description,
    owner: action.owner,
    dueDate: action.dueDate,
    statusCode: resolveStatusCode(action.status || 'Not started'),
    priority: action.priority || 'Medium',
    frequency: action.frequency,
    type: action.type,
    comments: action.comments,
    sourceId: '',
    status: 'active'
  })));

  return {
    sheet,
    read: candidates.length,
    imported: fresh.length,
    skipped: candidates.length - fresh.length,
    recognizedColumns: Object.keys(indexes).map(field => headers[indexes[field]].replace(/\s+/g, ' ').trim())
  };
}
