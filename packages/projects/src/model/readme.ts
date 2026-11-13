/**
 * Onglet `README` d'un classeur projet : la description du projet, écrite
 * par ses admins, puis un dictionnaire des onglets et des colonnes, généré.
 * Il sert à qui lit le classeur sans l'appli, en premier lieu Gemini quand on
 * lui donne le classeur avec @ : les ID de parent, les liens du Gantt et les
 * champs personnalisés ne se devinent pas. Cœur pur : le service réécrit
 * l'onglet en entier à chaque changement de description, de tags, de champs
 * ou de modèle.
 */

import { FieldDef } from './fields';
import { TASK_STATES } from './task';
import { CHOICE_VALUES } from '../shared/choices';

export const README_SHEET = 'README';
/** Clés de l'onglet Settings. */
export const DESCRIPTION_KEY = 'description';
export const README_LANG_KEY = 'readmeLang';
/** Une cellule Sheets tient 50 000 caractères : on garde de la marge. */
export const DESCRIPTION_MAX = 20000;

export type ReadmeLang = 'fr' | 'en';

export interface ReadmeInput {
  code: string;
  name: string;
  description: string;
  lang: ReadmeLang;
  /** Jour de génération, AAAA-MM-JJ. */
  generatedOn: string;
  schemaVersion: number;
  workingDays: number[];
  fields: FieldDef[];
  tags: string[];
}

/** Une ligne de l'onglet : [libellé, texte] ; `section` = titre en gras. */
export interface ReadmeRow {
  label: string;
  text: string;
  section?: boolean;
}

export const readmeLang = (value: unknown): ReadmeLang => (String(value || '').trim().toLowerCase() === 'en' ? 'en' : 'fr');

/** Texte tel qu'il sera rangé : sans retours chariot Windows, ni blancs autour, ni au-delà du plafond. */
export function cleanDescription(value: unknown): string {
  const text = String(value === undefined || value === null ? '' : value).replace(/\r\n?/g, '\n').trim();
  if (text.length > DESCRIPTION_MAX) throw new Error(`Description trop longue (${text.length} caractères, ${DESCRIPTION_MAX} au plus).`);
  return text;
}

/** Une cellule qui commence par = + - @ serait lue comme une formule : on la force en texte. */
export const asText = (value: string): string => (/^[=+\-@]/.test(value) ? '\'' + value : value);

const DAYS: Record<ReadmeLang, string[]> = {
  fr: ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'],
  en: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
};

const TYPES: Record<ReadmeLang, Record<string, string>> = {
  fr: { text: 'texte', number: 'nombre', date: 'date (AAAA-MM-JJ)', select: 'liste', checkbox: 'case à cocher (TRUE/FALSE)' },
  en: { text: 'text', number: 'number', date: 'date (YYYY-MM-DD)', select: 'list', checkbox: 'checkbox (TRUE/FALSE)' }
};

const list = (values: readonly string[]): string => values.join(', ');

function texts(lang: ReadmeLang, input: ReadmeInput) {
  const states = list(TASK_STATES);
  const natures = list(CHOICE_VALUES.type);
  if (lang === 'en') {
    return {
      title: `MyAssistant project ${input.code}: ${input.name}`,
      about: `This tab is rewritten by MyAssistant (${input.generatedOn}, model v${input.schemaVersion}): do not edit it, changes would be lost. Project admins edit the description in the app, Administration › ${input.code} › Description. Read this tab first: it explains how the other tabs fit together.`,
      descriptionSection: 'Project description',
      noDescription: '(No description yet.)',
      tabsSection: 'Tabs',
      tabs: [
        ['Tasks', 'One row per task (card of the board). Ignore rows whose status is "deleted" (deleted tasks) and rows whose template is TRUE (task templates, not project work).'],
        ['Activity', 'History of the tasks, one row per event, in chronological order. taskId = id of the task in Tasks; at = date; by = author\'s e-mail; kind = "comment" (text in text) or "change" (field, before and after values).'],
        ['Members', 'Who has access to the project: e-mail and role (admin, editor, viewer).'],
        ['Tags', 'Tags of the project. Tasks.tags lists the tag names of a task.'],
        ['Fields', 'Custom fields of the project (list below). Their values are in Tasks.customFields.'],
        ['Versions', 'Frozen copies of the planning (baselines): one row per task and per version (versionId, versionName, frozenAt, then the task\'s taskId, start, end, progress). Compare them with Tasks to measure slips.'],
        ['Settings, _Meta', 'Technical settings, no project content.']
      ],
      columnsSection: 'Tasks columns',
      columns: [
        ['id', 'Unique id of the task (T-…). Referenced by parentId, dependencies, Activity.taskId and Versions.taskId.'],
        ['parentId', 'id of the parent task; empty = top-level task. Rebuild the task tree (up to 6 levels) from this column; row order means nothing.'],
        ['title, description', 'Title and free description of the task.'],
        ['state', `Status: ${states}.`],
        ['priority', 'P0 (critical), P1 (high), P2 (normal), P3 (low).'],
        ['owner, ownerPeople', 'Owners\' names, separated by commas. ownerPeople holds the same people as JSON, with their e-mails.'],
        ['watchers', 'Watchers as JSON (name and e-mail): people e-mailed when the task is done.'],
        ['tags', 'Tag names, separated by commas.'],
        ['inPlanning', 'TRUE = the task is in the planning (Gantt). FALSE = follow-up action only, without planned dates.'],
        ['start, end', 'Planned dates (YYYY-MM-DD) of a task in the planning. A parent\'s dates and progress roll up from its children in the planning.'],
        ['due', 'Due date (YYYY-MM-DD) of an action.'],
        ['progress', 'Progress, 0 to 100 %.'],
        ['effort, assignments', 'Workload. assignments = JSON { owner key (e-mail or name, lower case): % of their working days on the task }. An owner not listed counts 100 % for a task in the planning, 0 % otherwise. Work in person-days = working days of the task × %. effort = older total in person-days, used only when assignments is empty. Only tasks without subtasks count.'],
        ['milestone', 'TRUE = milestone (zero duration, its date is end).'],
        ['dependencies', 'Predecessors, separated by commas. "T-12" = T-12 must finish before this task starts. A suffix gives another link type: ":SS" start-to-start, ":FF" finish-to-finish, ":SF" start-to-finish, then an optional lag in working days, e.g. "T-12:FS+2" or "T-12:SS-1".'],
        ['locked', '"yes" = dates fixed in the Gantt; "no" or empty = free (milestones are locked by default).'],
        ['order', 'Rank among siblings (Gantt) or in its board column.'],
        ['type', `Nature of the work, several values possible: ${natures}.`],
        ['frequency, recurrence', 'Recurring tasks: rhythm (Daily, Weekly, Monthly) and series rule as JSON.'],
        ['links', 'Links of the card, one per line: "Title | URL".'],
        ['customFields', 'Values of the custom fields as JSON, { field id: value }. Field ids are listed below.'],
        ['source, sourceId, sourceUrl, tasksAccount', 'Link to a Google Tasks task (technical).'],
        ['template, activeFields', 'Task templates and custom fields shown on the card (technical).'],
        ['createdBy, createdAt, updatedBy, updatedAt, status', 'Author and dates of creation and last change; status "deleted" = deleted task.']
      ],
      fieldsSection: 'Custom fields of this project',
      noFields: 'None.',
      options: 'values',
      onCard: 'shown on the card',
      tagsSection: 'Tags of this project',
      noTags: 'None.',
      calendarSection: 'Calendar',
      workingDays: 'Working days',
      calendarText: (days: string) => `${days}. Durations and dependency lags count working days.`
    };
  }
  return {
    title: `Projet MyAssistant ${input.code} : ${input.name}`,
    about: `Cet onglet est réécrit par MyAssistant (${input.generatedOn}, modèle v${input.schemaVersion}) : ne le modifie pas, tes changements seraient perdus. Les admins du projet écrivent la description dans l'appli, Administration › ${input.code} › Description. Lis cet onglet en premier : il explique comment les autres onglets s'articulent.`,
    descriptionSection: 'Description du projet',
    noDescription: '(Pas encore de description.)',
    tabsSection: 'Onglets',
    tabs: [
      ['Tasks', 'Une ligne par tâche (carte du tableau). Ignore les lignes dont status vaut « deleted » (tâches supprimées) et celles dont template vaut TRUE (modèles de tâches, pas du travail du projet).'],
      ['Activity', 'Historique des tâches, une ligne par évènement, dans l\'ordre chronologique. taskId = id de la tâche dans Tasks ; at = date ; by = e-mail de l\'auteur ; kind = « comment » (texte dans text) ou « change » (field, valeurs before et after).'],
      ['Members', 'Qui a accès au projet : e-mail et rôle (admin, editor, viewer).'],
      ['Tags', 'Tags du projet. Tasks.tags liste les noms des tags d\'une tâche.'],
      ['Fields', 'Champs personnalisés du projet (liste plus bas). Leurs valeurs sont dans Tasks.customFields.'],
      ['Versions', 'Copies figées du planning (versions de référence) : une ligne par tâche et par version (versionId, versionName, frozenAt, puis taskId, start, end, progress de la tâche). À comparer avec Tasks pour mesurer les glissements.'],
      ['Settings, _Meta', 'Réglages techniques, pas de contenu de projet.']
    ],
    columnsSection: 'Colonnes de Tasks',
    columns: [
      ['id', 'Identifiant unique de la tâche (T-…). Repris par parentId, dependencies, Activity.taskId et Versions.taskId.'],
      ['parentId', 'id de la tâche parente ; vide = tâche de premier niveau. Reconstruis l\'arbre des tâches (jusqu\'à 6 niveaux) à partir de cette colonne ; l\'ordre des lignes ne veut rien dire.'],
      ['title, description', 'Titre et description libre de la tâche.'],
      ['state', `Statut : ${states}.`],
      ['priority', 'P0 (critique), P1 (haute), P2 (normale), P3 (basse).'],
      ['owner, ownerPeople', 'Noms des responsables, séparés par des virgules. ownerPeople contient les mêmes personnes en JSON, avec leurs e-mails.'],
      ['watchers', 'Observateurs en JSON (nom et e-mail) : personnes prévenues par e-mail quand la tâche est terminée.'],
      ['tags', 'Noms des tags, séparés par des virgules.'],
      ['inPlanning', 'TRUE = la tâche est au planning (Gantt). FALSE = simple action de suivi, sans dates planifiées.'],
      ['start, end', 'Dates planifiées (AAAA-MM-JJ) d\'une tâche au planning. Les dates et l\'avancement d\'une tâche parente sont calculés à partir de ses enfants au planning.'],
      ['due', 'Échéance (AAAA-MM-JJ) d\'une action.'],
      ['progress', 'Avancement, de 0 à 100 %.'],
      ['effort, assignments', 'Charge. assignments = JSON { clé du porteur (e-mail ou nom, en minuscules): % de ses jours travaillés sur la tâche }. Un porteur absent compte 100 % pour une tâche au planning, 0 % sinon. Travail en jours-personne = jours travaillés de la tâche × %. effort = ancien total en jours-personne, lu seulement quand assignments est vide. Seules les tâches sans sous-tâche comptent.'],
      ['milestone', 'TRUE = jalon (durée nulle, sa date est end).'],
      ['dependencies', 'Tâches précédentes, séparées par des virgules. « T-12 » = T-12 doit finir avant que cette tâche commence. Un suffixe donne un autre type de lien : « :SS » début-début, « :FF » fin-fin, « :SF » début-fin, puis un décalage éventuel en jours travaillés, par exemple « T-12:FS+2 » ou « T-12:SS-1 ».'],
      ['locked', '« yes » = dates figées dans le Gantt ; « no » ou vide = libres (un jalon est figé par défaut).'],
      ['order', 'Rang parmi les tâches sœurs (Gantt) ou dans sa colonne du tableau.'],
      ['type', `Nature du travail, plusieurs valeurs possibles : ${natures}.`],
      ['frequency, recurrence', 'Tâches récurrentes : rythme (Daily, Weekly, Monthly) et règle de la série en JSON.'],
      ['links', 'Liens de la carte, un par ligne : « Titre | URL ».'],
      ['customFields', 'Valeurs des champs personnalisés en JSON, { id du champ: valeur }. Les id des champs sont listés plus bas.'],
      ['source, sourceId, sourceUrl, tasksAccount', 'Lien avec une tâche Google Tasks (technique).'],
      ['template, activeFields', 'Modèles de tâches et champs personnalisés affichés sur la carte (technique).'],
      ['createdBy, createdAt, updatedBy, updatedAt, status', 'Auteur et dates de création et de dernière modification ; status « deleted » = tâche supprimée.']
    ],
    fieldsSection: 'Champs personnalisés de ce projet',
    noFields: 'Aucun.',
    options: 'valeurs',
    onCard: 'affiché sur la carte',
    tagsSection: 'Tags de ce projet',
    noTags: 'Aucun.',
    calendarSection: 'Calendrier',
    workingDays: 'Jours travaillés',
    calendarText: (days: string) => `${days}. Les durées et les décalages des liens se comptent en jours travaillés.`
  };
}

/** Lignes de l'onglet README, dans l'ordre. */
export function buildReadme(input: ReadmeInput): ReadmeRow[] {
  const lang = input.lang;
  const tx = texts(lang, input);
  const rows: ReadmeRow[] = [
    { label: tx.title, text: '', section: true },
    { label: '', text: tx.about },
    { label: tx.descriptionSection, text: '', section: true },
    { label: '', text: input.description.trim() || tx.noDescription },
    { label: tx.tabsSection, text: '', section: true }
  ];
  tx.tabs.forEach(([label, text]) => rows.push({ label, text }));
  rows.push({ label: tx.columnsSection, text: '', section: true });
  tx.columns.forEach(([label, text]) => rows.push({ label, text }));
  rows.push({ label: tx.fieldsSection, text: '', section: true });
  if (!input.fields.length) rows.push({ label: '', text: tx.noFields });
  input.fields.forEach(f => {
    const parts = [f.name, TYPES[lang][f.type] || f.type];
    if (f.type === 'select' && f.options.length) parts.push(tx.options + (lang === 'en' ? ': ' : ' : ') + list(f.options));
    if (f.onCard) parts.push(tx.onCard);
    rows.push({ label: f.id, text: parts.join(lang === 'en' ? '; ' : ' ; ') });
  });
  rows.push({ label: tx.tagsSection, text: '', section: true });
  rows.push({ label: '', text: input.tags.length ? list(input.tags) : tx.noTags });
  rows.push({ label: tx.calendarSection, text: '', section: true });
  const days = DAYS[lang].filter((_d, i) => input.workingDays.indexOf(i + 1) >= 0);
  rows.push({ label: tx.workingDays, text: tx.calendarText(list(days)) });
  return rows;
}
