/**
 * Service ACTIONS (ARCHITECTURE.md §5.3, §6). `backlog` est le seul
 * écrivain de l'entité `ACT` (règle d'or #7). Le contrat client conserve
 * volontairement la forme de l'ancien `index.html` (`project`/`status` en
 * texte affiché, pas les codes internes) pour ne pas devoir retoucher le
 * front porté — la résolution vers `projectCode`/`statusCode` se fait ici.
 */

import { CardLink, driveFileId, formatLinks, parseLinks } from './links';
import { SheetRepository, Entity, Schema, getConfig, Ids, Referentiel } from '@myassistant/core';
import {
  GmailLabel, ProjectRef, LabelRefs, planProjectRefresh, planLabelsRefresh, readGmailLabels, resolveProjectRef, resolveLabelRefs
} from './projects';
import { normalizeChoice, DEFAULT_PRIORITY } from './choices';
import { normalizeDueDate } from './dates';
import { ownsLinkedTask } from '../gtasks/plan';
import {
  OwnerPerson, cleanOwners, ownerText, ownersFromText, planOwnerChips, readOwnerChipEmails, writeOwnerChips,
  ownersWithoutEmail, pickDirectoryMatch, planOwnerResolution, ownerNameKey
} from './owners';
import { searchDirectory } from './people';
import { planNextOccurrences, recurrenceStep, RecurringActionLite } from './recurrence';

export interface ActionEntity extends Entity {
  /** Nom du label Gmail du projet (D-024), ou ancien code PROJECTS pour une action hors Gmail. */
  projectCode: string;
  /** ID du label Gmail : seul moyen de suivre un renommage fait dans Gmail. */
  projectLabelId?: string;
  /** Labels Gmail complémentaires (noms), et leurs IDs à la même position. */
  labels?: string[];
  labelIds?: string[];
  description: string;
  owner: string;
  /** Porteurs exacts (nom + email annuaire) ; `owner` garde les noms en texte. */
  ownerPeople?: OwnerPerson[];
  dueDate: string;
  statusCode: string;
  priority: string;
  frequency: string;
  type: string;
  comments: string;
  /** Fichier à mettre à jour ou de référence : un lien (cliquable depuis la carte) ou un nom libre. */
  file?: string;
  /** Hérité de l'ancien connecteur notes de réunion (retiré, D-022) : vide pour toute nouvelle action, conservé pour ne pas perdre l'existant. */
  sourceId: string;
  /** Lien d'origine d'une action venue de Google Tasks (mail, document, tâche), pour la traçabilité (D-023). */
  sourceUrl?: string;
  /** Provenance de l'action (« Google Tasks »), distincte du type qui dit quoi faire ; vide pour une action saisie dans le backlog. */
  source?: string;
  /** Tâche planning reliée (`<ID classeur>:<ID tâche>`, D-026), vide sinon. */
  planningTaskRef?: string;
  /** Nom de cette tâche au moment du lien : la carte reste lisible sans relire le planning. */
  planningTask?: string;
  /** Compte Google (adresse) dont vient la tâche Google Tasks liée : seul lui peut la modifier. Vide = compte qui exécute. */
  tasksAccount?: string;
  /** Colonne « Task ID » d'un ancien ACTIONS tenu à la main : l'ID Google Tasks de la tâche, pour que la synchro (D-023) la reconnaisse au lieu de la recréer. */
  legacyTaskId?: string;
}

export const ACTIONS_SHEET_NAME = 'ACTIONS';
export const ACTIONS_SCHEMA: Schema<ActionEntity> = {
  // Alias = en-têtes d'une feuille saisie à la main (Project, Action, Due Date...). Un `Task ID` Google Tasks n'est volontairement PAS un alias de `id`.
  id: { column: 'id', type: 'string', autoCreate: true },
  // Le lien projet est facultatif : une feuille sans colonne projet reste valide (la colonne est créée à la volée, vide).
  projectCode: { column: 'projectCode', type: 'string', aliases: ['Project'], autoCreate: true },
  projectLabelId: { column: 'projectLabelId', type: 'string', autoCreate: true },
  labels: { column: 'labels', type: 'stringArray', autoCreate: true },
  labelIds: { column: 'labelIds', type: 'stringArray', autoCreate: true },
  description: { column: 'description', type: 'string', aliases: ['Action'] },
  owner: { column: 'owner', type: 'string', aliases: ['Owner/ Involved Persons', 'Owner'] },
  ownerPeople: { column: 'ownerPeople', type: 'json', autoCreate: true },
  dueDate: { column: 'dueDate', type: 'string', aliases: ['Due Date'] },
  statusCode: { column: 'statusCode', type: 'string', aliases: ['Status'] },
  priority: { column: 'priority', type: 'string', aliases: ['Priority'] },
  frequency: { column: 'frequency', type: 'string', aliases: ['Frequency'] },
  type: { column: 'type', type: 'string', aliases: ['Action Type', 'Nature'] },
  comments: { column: 'comments', type: 'string', aliases: ['Notes'] },
  file: { column: 'file', type: 'string', aliases: ['File'], autoCreate: true },
  sourceId: { column: 'sourceId', type: 'string', autoCreate: true },
  sourceUrl: { column: 'sourceUrl', type: 'string', autoCreate: true },
  tasksAccount: { column: 'tasksAccount', type: 'string', autoCreate: true },
  source: { column: 'source', type: 'string', aliases: ['Source'], autoCreate: true },
  planningTaskRef: { column: 'planningTaskRef', type: 'string', autoCreate: true },
  planningTask: { column: 'planningTask', type: 'string', autoCreate: true },
  legacyTaskId: { column: 'Task ID', type: 'string', aliases: ['Task ID', 'TaskID', 'Google Task ID'], optional: true },
  createdAt: { column: 'createdAt', type: 'date', autoCreate: true },
  updatedAt: { column: 'updatedAt', type: 'date', autoCreate: true },
  status: { column: 'status', type: 'string', autoCreate: true }
};

/** backlog ne lit que MyAssistant_Data (D-022). */
export function actionsRepo(): SheetRepository<ActionEntity> {
  return new SheetRepository<ActionEntity>(getConfig().dataSpreadsheetId, ACTIONS_SHEET_NAME, ACTIONS_SCHEMA, () => Ids.next('ACT'));
}

export interface ActionPayload {
  id?: string;
  project: string;
  /** Labels Gmail complémentaires, en plus du projet. */
  labels?: string[];
  description: string;
  owner: string;
  /** Porteurs en chips (annuaire) ; absent = déduit de `owner`. */
  owners?: OwnerPerson[];
  dueDate: string;
  status: string;
  priority: string;
  frequency: string;
  type: string;
  comments: string;
  /** Contenu brut de la colonne `file` (lecture) ; ignoré à l'écriture si `links` est fourni. */
  file?: string;
  /** Liens de la carte (colonne `file`, un par ligne) ; absent = inchangé à la mise à jour. */
  links?: CardLink[];
  /** Tâche planning reliée (ref et nom) ; absent = inchangé à la mise à jour. */
  planningTaskRef?: string;
  planningTask?: string;
  /** Lecture seule : lien d'origine (Google Tasks), vide sinon. */
  sourceUrl?: string;
  /** Lecture seule : provenance (« Google Tasks »), vide pour une action saisie ici. */
  source?: string;
  /** Lecture seule : l'action est liée à une Google Task (supprimer l'action la supprime aussi). */
  googleTaskLinked?: boolean;
  /** Lecture seule : compte Google dont vient la tâche liée, vide si inconnu. */
  tasksAccount?: string;
}

export const GOOGLE_TASKS_SOURCE = 'Google Tasks';

function isFromGoogleTasks(a: ActionEntity): boolean {
  return (a.sourceId || '').indexOf('GTASK:') === 0 || /(^|,)\s*google tasks\s*(,|$)/i.test(a.type || '');
}

function ownersOf(entity: ActionEntity): OwnerPerson[] {
  const people = cleanOwners(entity.ownerPeople || []);
  return people.length ? people : ownersFromText(entity.owner);
}

/** Porteurs saisis : la liste de chips si fournie, sinon le texte (ancien client). */
function ownersFor(payload: ActionPayload): OwnerPerson[] {
  return payload.owners ? cleanOwners(payload.owners) : ownersFromText(payload.owner);
}

/** Un lien Drive sans titre prend le nom du fichier, lu une fois à l'enregistrement. */
function withDriveTitles(links: CardLink[]): CardLink[] {
  return links.map(l => {
    const id = !l.title && l.url ? driveFileId(l.url) : '';
    if (!id) return l;
    try {
      return { title: DriveApp.getFileById(id).getName(), url: l.url };
    } catch (e) {
      try {
        return { title: DriveApp.getFolderById(id).getName(), url: l.url };
      } catch (e2) {
        return l;
      }
    }
  });
}

/** Valeur de la colonne `file` à écrire : les liens s'ils sont fournis, sinon l'ancien champ texte ; undefined = inchangé. */
function fileCellFor(payload: ActionPayload): string | undefined {
  if (payload.links) return formatLinks(withDriveTitles(payload.links));
  return payload.file === undefined ? undefined : payload.file.trim();
}

function toPayload(entity: ActionEntity): ActionPayload {
  const project = Referentiel.projects().find(p => p.code === entity.projectCode);
  const status = Referentiel.statuses('action').find(s => s.code === entity.statusCode);
  return {
    id: entity.id,
    project: project?.label || entity.projectCode,
    labels: entity.labels || [],
    description: entity.description,
    owner: ownerText(ownersOf(entity)),
    owners: ownersOf(entity),
    dueDate: normalizeDueDate(entity.dueDate),
    status: status?.label || entity.statusCode,
    priority: entity.priority,
    frequency: entity.frequency,
    type: entity.type,
    comments: entity.comments,
    file: entity.file || '',
    links: parseLinks(entity.file),
    planningTaskRef: entity.planningTaskRef || '',
    planningTask: entity.planningTask || '',
    sourceUrl: entity.sourceUrl || '',
    source: entity.source || '',
    googleTaskLinked: /^GTASK:/.test(entity.sourceId || ''),
    tasksAccount: /^GTASK:/.test(entity.sourceId || '') ? (entity.tasksAccount || '') : ''
  };
}

/** Résolution souple (code OU libellé, insensible à la casse) — une valeur non référencée est conservée telle quelle plutôt que rejetée, cohérent avec la gouvernance souple du reste du système. */
export function matchCode(raw: string, entries: Array<{ code: string; label: string }>): string {
  const value = (raw || '').trim();
  const needle = value.toLowerCase();
  if (!needle) return '';
  const match = entries.find(e => e.code.toLowerCase() === needle || e.label.toLowerCase() === needle);
  return match ? match.code : value;
}

export function resolveProjectCode(rawProject: string): string {
  return matchCode(rawProject, Referentiel.projects());
}

export function resolveStatusCode(rawStatus: string): string {
  return matchCode(rawStatus, Referentiel.statuses('action'));
}

/**
 * Projet saisi → { nom, ID de label }. Gmail est maître (D-024) : seul un
 * label existant est accepté. Gmail inaccessible : la valeur est gardée telle
 * quelle, l'écran signale déjà pourquoi la liste est vide.
 */
export function projectRefFor(value: string, current: ProjectRef | null, labels: GmailLabel[] | null = readGmailLabels()): ProjectRef {
  if (labels) return resolveProjectRef(value, current, labels);
  const name = resolveProjectCode(value);
  return { name, labelId: current && current.name === name ? current.labelId : '' };
}

function currentRef(entity: ActionEntity): ProjectRef {
  return { name: entity.projectCode, labelId: entity.projectLabelId || '' };
}

function currentLabels(entity: ActionEntity): LabelRefs {
  return { names: entity.labels || [], ids: entity.labelIds || [] };
}

/** Labels complémentaires saisis : seulement des labels Gmail ; Gmail inaccessible → gardés tels quels. */
function labelRefsFor(values: string[] | undefined, current: LabelRefs | null, labels: GmailLabel[] | null): LabelRefs {
  if (labels) return resolveLabelRefs(values || [], current, labels);
  const names = (values || []).map(v => (v || '').trim()).filter(Boolean);
  return { names, ids: names.map(n => (current && current.ids[current.names.indexOf(n)]) || '') };
}

export function listActions(): ActionPayload[] {
  const repo = actionsRepo();
  // Les lignes saisies directement dans le GSheet n'ont pas d'id : sans lui elles seraient ignorées (et non modifiables).
  repo.backfillMissingIds();
  const actions = repo.findAll();
  // Gmail maître : un label renommé dans Gmail renomme le projet des actions, en une seule écriture.
  const patches: Record<string, { id: string } & Partial<ActionEntity>> = {};
  const patchOf = (id: string) => (patches[id] = patches[id] || { id });
  // Fréquence/Nature en anglais, priorité en P0–P3 : les anciennes saisies (« Hebdo », « High »…) sont réécrites une fois.
  actions.forEach(a => {
    // « Google Tasks » rangé autrefois dans Nature : la provenance passe dans `source` avant que Nature ne la retire.
    if (!a.source && isFromGoogleTasks(a)) patchOf(a.id).source = GOOGLE_TASKS_SOURCE;
    const frequency = normalizeChoice('frequency', a.frequency);
    const type = normalizeChoice('type', a.type);
    if (frequency !== (a.frequency || '')) patchOf(a.id).frequency = frequency;
    if (type !== (a.type || '')) patchOf(a.id).type = type;
    const priority = normalizeChoice('priority', a.priority);
    if (priority !== (a.priority || '')) patchOf(a.id).priority = priority;
  });
  const labels = readGmailLabels();
  if (labels) {
    planProjectRefresh(actions.map(a => ({ id: a.id, ...currentRef(a) })), labels).forEach(p => {
      Object.assign(patchOf(p.id), { projectCode: p.name, projectLabelId: p.labelId });
    });
    planLabelsRefresh(actions.map(a => ({ id: a.id, ...currentLabels(a) })), labels).forEach(p => {
      Object.assign(patchOf(p.id), { labels: p.names, labelIds: p.ids });
    });
  }
  // Chips porteurs : reprendre ceux posés à la main dans le Sheet.
  const spreadsheetId = getConfig().dataSpreadsheetId;
  const chips = readOwnerChipEmails(spreadsheetId, ACTIONS_SHEET_NAME);
  const chipPlan = chips
    ? planOwnerChips(actions.map(a => ({ id: a.id, people: ownersOf(a), chipEmails: chips.get(a.id) || [] })))
    : { write: [], adopt: [] };
  chipPlan.adopt.forEach(a => Object.assign(patchOf(a.id), { ownerPeople: a.people, owner: ownerText(a.people) }));
  const list = Object.keys(patches).map(id => patches[id]);
  if (list.length) {
    repo.updateMany(list);
    actions.forEach(a => { if (patches[a.id]) Object.assign(a, patches[a.id]); });
  }
  // updateMany réécrit des lignes entières (chips effacés) : on remet tous les chips ; sinon seulement ceux qui manquent.
  if (chips) {
    writeOwnerChips(spreadsheetId, ACTIONS_SHEET_NAME, list.length
      ? actions.map(a => ({ id: a.id, people: ownersOf(a) }))
      : chipPlan.write);
  }
  return actions.map(toPayload);
}

export function createAction(payload: ActionPayload): ActionPayload {
  const labels = readGmailLabels();
  const project = projectRefFor(payload.project, null, labels);
  const extra = labelRefsFor(payload.labels, null, labels);
  const entity = actionsRepo().insert({
    projectCode: project.name,
    projectLabelId: project.labelId,
    labels: extra.names,
    labelIds: extra.ids,
    description: payload.description,
    owner: ownerText(ownersFor(payload)),
    ownerPeople: ownersFor(payload),
    dueDate: payload.dueDate || '',
    statusCode: resolveStatusCode(payload.status || 'Not started'),
    priority: normalizeChoice('priority', payload.priority) || DEFAULT_PRIORITY,
    frequency: normalizeChoice('frequency', payload.frequency),
    type: normalizeChoice('type', payload.type),
    comments: payload.comments || '',
    file: fileCellFor(payload) ?? '',
    planningTaskRef: payload.planningTaskRef || '',
    planningTask: payload.planningTaskRef ? (payload.planningTask || '') : '',
    sourceId: ''
  });
  writeOwnerChips(getConfig().dataSpreadsheetId, ACTIONS_SHEET_NAME, [{ id: entity.id, people: ownersOf(entity) }]);
  return toPayload(entity);
}

export function updateAction(payload: ActionPayload): ActionPayload {
  if (!payload.id) throw new Error('Missing action id for update.');
  const repo = actionsRepo();
  const current = repo.findById(payload.id);
  const labels = readGmailLabels();
  const project = projectRefFor(payload.project, current ? currentRef(current) : null, labels);
  const extra = payload.labels === undefined && current
    ? currentLabels(current)
    : labelRefsFor(payload.labels, current ? currentLabels(current) : null, labels);
  const fileCell = fileCellFor(payload);
  const entity = repo.update(payload.id, {
    projectCode: project.name,
    projectLabelId: project.labelId,
    labels: extra.names,
    labelIds: extra.ids,
    description: payload.description,
    owner: ownerText(ownersFor(payload)),
    ownerPeople: ownersFor(payload),
    dueDate: payload.dueDate || '',
    statusCode: resolveStatusCode(payload.status),
    priority: normalizeChoice('priority', payload.priority),
    frequency: normalizeChoice('frequency', payload.frequency),
    type: normalizeChoice('type', payload.type),
    comments: payload.comments || '',
    ...(fileCell === undefined ? {} : { file: fileCell }),
    ...(payload.planningTaskRef === undefined ? {} : {
      planningTaskRef: payload.planningTaskRef,
      planningTask: payload.planningTaskRef ? (payload.planningTask || '') : ''
    })
  });
  writeOwnerChips(getConfig().dataSpreadsheetId, ACTIONS_SHEET_NAME, [{ id: entity.id, people: ownersOf(entity) }]);
  if (current) pushDoneStateToGoogle(current, entity);
  if (current && !isDoneCode(current.statusCode) && isDoneCode(entity.statusCode)) createNextOccurrences([entity.id]);
  return toPayload(entity);
}

export function updateActionStatus(id: string, newStatus: string): { id: string; status: string; next?: ActionPayload } {
  const repo = actionsRepo();
  const before = repo.findById(id);
  const entity = repo.update(id, { statusCode: resolveStatusCode(newStatus) });
  // L'écriture de la ligne efface les chips porteurs : on les remet.
  writeOwnerChips(getConfig().dataSpreadsheetId, ACTIONS_SHEET_NAME, [{ id, people: ownersOf(entity) }]);
  if (before) pushDoneStateToGoogle(before, entity);
  const next = before && !isDoneCode(before.statusCode) && isDoneCode(entity.statusCode) ? createNextOccurrences([id]) : [];
  return next.length ? { id, status: newStatus, next: toPayload(next[0]) } : { id, status: newStatus };
}

/**
 * Suppression douce (règle d'or #13) : la ligne reste dans ACTIONS avec
 * `status = deleted`, réversible depuis la feuille. Une action liée à Google
 * Tasks supprime aussi sa tâche ; si Google refuse, la synchro ne la réimporte
 * pas pour autant (gtasks/plan.ts).
 */
export function deleteAction(id: string): { id: string; googleTask: 'deleted' | 'failed' | 'none' } {
  const repo = actionsRepo();
  const current = repo.findById(id);
  if (!current) throw new Error(`Action ${id} introuvable.`);
  repo.softDelete(id);
  const m = /^GTASK:([^:]+):(.+)$/.exec(current.sourceId || '');
  if (!m) return { id, googleTask: 'none' };
  // La tâche d'un autre compte n'est pas atteignable d'ici : elle reste dans ses Tasks.
  if (!ownsLinkedTask(current.tasksAccount, currentAccount())) return { id, googleTask: 'failed' };
  try {
    Tasks.Tasks!.remove(m[1], m[2]);
    return { id, googleTask: 'deleted' };
  } catch (e) {
    console.warn(`Google Task non supprimée pour ${id} : ${e}`);
    return { id, googleTask: 'failed' };
  }
}

export function isDoneCode(statusCode: string): boolean {
  return (statusCode || '').toLowerCase() === resolveStatusCode('Done').toLowerCase();
}

/**
 * Action liée à une Google Task qui vient de passer à Done ou d'en sortir :
 * la tâche suit tout de suite, sans attendre la synchro. Si Google refuse, la
 * synchro suivante rattrapera l'écart (l'action, modifiée en dernier, l'emporte).
 */
function pushDoneStateToGoogle(before: ActionEntity, after: ActionEntity): void {
  const done = isDoneCode(after.statusCode);
  if (done === isDoneCode(before.statusCode)) return;
  const m = /^GTASK:([^:]+):(.+)$/.exec(after.sourceId || '');
  if (!m) return;
  // Tâche d'un autre compte : sa synchro appliquera l'état (l'action, modifiée en dernier, l'emporte).
  if (!ownsLinkedTask(after.tasksAccount, currentAccount())) return;
  try {
    // `completed: null` est nécessaire pour rouvrir : sans lui l'API garde la date de fin.
    const patch = (done ? { status: 'completed' } : { status: 'needsAction', completed: null }) as GoogleAppsScript.Tasks.Schema.Task;
    Tasks.Tasks!.patch(patch, m[1], m[2]);
  } catch (e) {
    console.warn(`Google Task non mise à jour pour ${after.id} : ${e}`);
  }
}

/** Compte qui exécute : celui dont l'API Tasks voit les listes. */
export function currentAccount(): string {
  return String(Session.getEffectiveUser().getEmail() || '').trim().toLowerCase();
}

/** Liste et tâche Google d'une action liée (`GTASK:<listId>:<taskId>`), ou null. */
function linkedTaskList(sourceId: string): string | null {
  const m = /^GTASK:([^:]+):/.exec(sourceId || '');
  return m ? m[1] : null;
}

/**
 * Actions qui viennent de passer à Done → occurrence suivante pour celles dont
 * la fréquence se répète (service/recurrence.ts). Une action liée à Google
 * Tasks reçoit une nouvelle tâche dans la même liste ; si Google refuse, l'action
 * est quand même créée, sans lien. Retourne les actions créées.
 */
export function createNextOccurrences(doneIds: string[]): ActionEntity[] {
  const repo = actionsRepo();
  const all = repo.findAll();
  const byId: Record<string, ActionEntity> = {};
  all.forEach(a => { byId[a.id] = a; });
  const lite = (a: ActionEntity): RecurringActionLite => ({
    id: a.id, projectCode: a.projectCode, description: a.description, frequency: a.frequency, dueDate: a.dueDate, done: isDoneCode(a.statusCode)
  });
  const done = doneIds.map(id => byId[id]).filter(a => a && recurrenceStep(a.frequency));
  if (!done.length) return [];
  const today = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  const plan = planNextOccurrences(done.map(lite), all.map(lite), today);
  if (!plan.length) return [];

  const notStarted = resolveStatusCode('Not started');
  const ids = Ids.nextBatch('ACT', plan.length);
  const created = repo.insertManyWithId(plan.map((p, i): Omit<ActionEntity, 'createdAt' | 'updatedAt'> => {
    const from = byId[p.fromId];
    let sourceId = '';
    let tasksAccount = '';
    const listId = ownsLinkedTask(from.tasksAccount, currentAccount()) ? linkedTaskList(from.sourceId) : null;
    if (listId) {
      try {
        // L'API ne garde que la date de l'échéance : l'heure est ignorée.
        const task = Tasks.Tasks!.insert({ title: from.description, notes: from.comments || '', due: `${p.dueDate}T00:00:00.000Z` }, listId);
        sourceId = `GTASK:${listId}:${task.id}`;
        tasksAccount = currentAccount();
      } catch (e) {
        console.warn(`Google Task non créée pour l'occurrence suivante de ${from.id} : ${e}`);
      }
    }
    return {
      id: ids[i],
      projectCode: from.projectCode,
      projectLabelId: from.projectLabelId || '',
      labels: from.labels || [],
      labelIds: from.labelIds || [],
      description: from.description,
      owner: from.owner,
      ownerPeople: ownersOf(from),
      dueDate: p.dueDate,
      statusCode: notStarted,
      priority: from.priority,
      frequency: from.frequency,
      type: from.type,
      comments: from.comments,
      file: from.file || '',
      planningTaskRef: from.planningTaskRef || '',
      planningTask: from.planningTask || '',
      sourceId,
      sourceUrl: from.sourceUrl || '',
      source: from.source || '',
      tasksAccount,
      status: 'active'
    };
  }));
  writeOwnerChips(getConfig().dataSpreadsheetId, ACTIONS_SHEET_NAME, created.map(a => ({ id: a.id, people: ownersOf(a) })));
  return created;
}

/** Clé de dédoublonnage (projet, description) normalisés — utilisée par l'import d'ancien fichier. */
export function dedupKey(projectCode: string, description: string): string {
  return `${(projectCode || '').trim().toLowerCase()}|${(description || '').trim().toLowerCase()}`;
}

export interface OwnerResolutionResult {
  /** Noms sans email examinés. */
  names: number;
  /** Noms retrouvés dans l'annuaire. */
  found: number;
  /** Actions dont au moins un porteur a reçu son email. */
  actions: number;
  /** Noms restés sans email (absents de l'annuaire ou ambigus). */
  unresolved: string[];
}

/** Au-delà, un passage risquerait la limite de 6 minutes d'Apps Script : relancer traite la suite. */
const MAX_NAMES_PER_RUN = 60;

/**
 * Porteurs saisis à la main (nom seul) : cherche chaque nom dans l'annuaire et,
 * quand une seule personne correspond, enregistre son email et pose le chip.
 * Les noms ambigus ou inconnus restent tels quels.
 */
export function resolveOwnerEmails(): OwnerResolutionResult {
  const repo = actionsRepo();
  const actions = repo.findAll();
  const current = actions.map(a => ({ id: a.id, people: ownersOf(a) }));
  const names = ownersWithoutEmail(current).slice(0, MAX_NAMES_PER_RUN);
  const found = new Map<string, OwnerPerson>();
  const unresolved: string[] = [];
  names.forEach(name => {
    const search = searchDirectory(name);
    if (search.error) throw new Error(search.error);
    const match = pickDirectoryMatch(name, search.people);
    if (match) found.set(ownerNameKey(name), match);
    else unresolved.push(name);
  });
  const plan = planOwnerResolution(current, found);
  if (plan.length) {
    repo.updateMany(plan.map(p => ({ id: p.id, ownerPeople: p.people, owner: ownerText(p.people) })));
    writeOwnerChips(getConfig().dataSpreadsheetId, ACTIONS_SHEET_NAME, plan);
  }
  return { names: names.length, found: found.size, actions: plan.length, unresolved };
}
