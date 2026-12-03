/**
 * Point d'entrée du module `projects` : backlog et planning fusionnés en une
 * seule liste de tâches par projet (DECISIONS.md D-030). Il remplacera
 * `backlog` et `planner` une fois les données migrées.
 * Toute fonction exportée ici doit être répercutée dans le `footer` de build.mjs.
 */

// @ts-ignore -- loader "text" (esbuild), voir build.mjs
import pageHtml from './ui/index.html';
// @ts-ignore
import pageCss from './ui/styles.css';
// @ts-ignore -- les fichiers de ui/client/ recollés par build.mjs
import pageJs from './ui/client';
// @ts-ignore
import ganttCss from './ui/gantt.css';
// @ts-ignore
import ganttJs from './ui/gantt.js';
// @ts-ignore
import networkCss from './ui/network.css';
// @ts-ignore
import networkJs from './ui/network.js';
// @ts-ignore
import dashboardCss from './ui/dashboard.css';
// @ts-ignore
import dashboardJs from './ui/dashboard.js';
// @ts-ignore
import timelineCss from './ui/timeline.css';
// @ts-ignore
import timelineJs from './ui/timeline.js';
// @ts-ignore
import workloadCss from './ui/workload.css';
// @ts-ignore
import workloadJs from './ui/workload.js';
// @ts-ignore
import adminHtml from './ui/admin.html';
// @ts-ignore
import adminCss from './ui/admin.css';
// @ts-ignore
import adminJs from './ui/admin.js';
// @ts-ignore
import helpMd from './ui/help.md';
// @ts-ignore
import helpEnMd from './ui/help.en.md';
// @ts-ignore
import helpCss from './ui/help.css';
// @ts-ignore
import helpPageHtml from './ui/help.html';
// @ts-ignore
import releasesMd from './ui/releases.md';
// @ts-ignore
import releasesEnMd from './ui/releases.en.md';
import { renderMarkdown } from './shared/markdown';
import { latestRelease } from './shared/releases';
import {
  ProjectCheck, ProjectInfo, ProjectIdentityInput, ProjectInput, ProjectSettingsInput, SessionInfo,
  checkWorkbooks, createProject, deleteMember, getProjectsFolder, setProjectsFolder, ProjectsFolderInfo, getProject, getProjectDescription, install, listUsers, saveMember, saveProjectIdentity, saveProjectSettings, saveUser, session,
  MemberSaveInput, AccessRepair, repairAccess
} from './service/workspace';
import { AppUser, Member, UserInput } from './model/access';
import { TaskInput, TaskPayload } from './model/task';
import { ActivityItem, LastComment } from './model/activity';
import { SlipFacts } from './model/slips';
import { ProjectDescription } from './service/readme';
import { CurrentUser, DirectorySearch, currentUser, searchDirectory } from './shared/people';
import {
  Board, CreatedTask, ExportFile, FromTemplateInput, ImportInput, ImportPreview, ImportResult, NewTaskInput, Space, Tag, TagInput, TaskDeletion, TaskRestore, TaskUpdate, TemplateInfo, BulkChange, BulkUpdate, updateTasks, deleteTasks, DuplicateInput, DuplicateResult, duplicateTasks,
  addComment, applyTemplate, createFromTemplate, createTask, createTemplate, deleteComment, deleteTag, deleteTask, deleteTemplate, editComment, listTrash, restoreTask, getBoard, listActivity, listDashboardChanges, listLastComments, listSlipFacts, listTags,
  exportZoho, exportZohoChanges, importTasks, importPlan, previewPlanImport, PlanImportInput, PlanImportResult, PlanPreview, listTemplates, moveTask, previewImport, replaceTemplate, saveAsTemplate, saveTag, setInPlanning, updateTask
} from './service/tasks';
import { Heartbeat, PresenceState, heartbeat } from './service/presence';
import { Tracked, UndoResult, tracked, undo } from './service/undo';
import { UndoItem } from './model/undo';
import { FreezeInput, freezeVersion, getVersion, listVersions } from './service/versions';
import { deleteField, listFields, moveField, saveField } from './service/fields';
import { FieldDef, FieldInput } from './model/fields';
import { ZohoExportOptions } from './model/zoho-export';
import { TrashEntry } from './model/trash';
import { VersionDetail, VersionInfo } from './model/versions';
import { normalizeColorBy, normalizeFlag, normalizeLevel, normalizeView, normalizeZoom, parseQueryRows } from './shared/views';
import {
  AttachResult, Inbox, TasksSyncResult, attachInboxTask, dismissInboxTask, fileInboxTask, getTasksAutoSync, listInbox, setTasksAutoSync, syncGoogleTasks, syncGoogleTasksTrigger
} from './service/gtasks-sync';
import { BackupRun, BackupStatus, RestoreResult, backupTrigger, getBackupStatus, restoreProject, runBackup, setBackupFolder, setBackupSchedule } from './service/backup';

declare const BUILD_INFO: { release: number; sha: string; date: string };

let helpCache: { doc: string; toc: string } | null = null;

/**
 * Guide d'utilisation rendu en HTML, avec son sommaire ; une fois par
 * exécution. Les deux langues (ui/help.md, ui/help.en.md) sont dans la page,
 * chacune dans un bloc `data-help-lang` : la page montre celle de l'appli.
 */
function helpParts(): { doc: string; toc: string } {
  if (!helpCache) {
    const langs: Array<[string, string]> = [['fr', String(helpMd)], ['en', String(helpEnMd)]];
    let doc = '';
    let toc = '';
    langs.forEach(([lang, md], i) => {
      const { html, sections } = renderMarkdown(md);
      const hidden = i ? ' hidden' : '';
      doc += '<div data-help-lang="' + lang + '" lang="' + lang + '"' + hidden + '>' + html + '</div>';
      toc += '<div data-help-lang="' + lang + '"' + hidden + '>' +
        sections.map(s => '<a href="#' + s.id + '" data-help-anchor="' + s.id + '">' + s.title.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</a>').join('') + '</div>';
    });
    helpCache = { doc, toc };
  }
  return helpCache;
}

let releasesCache: { html: string; latest: number } | null = null;

/**
 * Notes de version rendues en HTML, et leur numéro le plus récent. Comme le
 * guide, les deux langues (ui/releases.md, ui/releases.en.md) sont dans la
 * page, chacune dans un bloc `data-help-lang` : la page montre celle de l'appli.
 */
function releaseNotes(): { html: string; latest: number } {
  if (!releasesCache) {
    const langs: Array<[string, string]> = [['fr', String(releasesMd)], ['en', String(releasesEnMd)]];
    const html = langs.map(([lang, md], i) =>
      '<div data-help-lang="' + lang + '" lang="' + lang + '"' + (i ? ' hidden' : '') + '>' + renderMarkdown(md).html + '</div>').join('');
    releasesCache = { html, latest: latestRelease(String(releasesMd)) };
  }
  return releasesCache;
}

/** Remplit les emplacements du guide d'une page. */
function withHelp(page: string): string {
  const help = helpParts();
  return page
    .replace('/*__HELP_CSS__*/', () => String(helpCss))
    .replace('/*__HELP_TOC__*/', () => help.toc)
    .replace('/*__HELP__*/', () => help.doc);
}

/** `?projet=<code>` ouvre directement ce projet ; les droits sont vérifiés au premier appel. */
export function doGet(e?: GoogleAppsScript.Events.DoGet): GoogleAppsScript.HTML.HtmlOutput {
  const params = (e && e.parameter) || {};
  const boot = {
    build: BUILD_INFO.sha,
    buildDate: BUILD_INFO.date,
    // Repère de la pastille « Nouveautés » : comparé à ce que le navigateur a déjà vu.
    releasesLatest: releaseNotes().latest,
    appUrl: ScriptApp.getService().getUrl(),
    project: String(params.projet || params.project || ''),
    // `&carte=<id>` ouvre cette carte (lien de l'e-mail envoyé à son nouveau responsable).
    card: String(params.carte || params.card || ''),
    // `?vue=gantt` ouvre sur cette vue ; `&embed=1` n'affiche qu'elle, en lecture, pour l'intégrer (Google Sites).
    view: normalizeView(params.vue || params.view),
    embed: params.embed === '1' || params.embed === 'true',
    // Présentation du Gantt à l'ouverture (`&niveaux=2&zoom=mois`) ; ensuite, chacun règle la sienne.
    level: normalizeLevel(params.niveaux || params.levels),
    zoom: normalizeZoom(params.zoom),
    colorBy: normalizeColorBy(params.couleur || params.color),
    critical: normalizeFlag(params.critique || params.critical),
    grid: normalizeFlag(params.grille || params.grid),
    // Lien « Partager » : recherche et recherche avancée du projet ouvert par `?projet=`.
    search: String(params.recherche || params.search || '').slice(0, 200),
    query: parseQueryRows(params.filtres || params.filters),
    // `&reperer=1` : dans le Gantt, la recherche surligne et centre au lieu de réduire la vue.
    locate: normalizeFlag(params.reperer || params.locate) === true
  };
  const bootJs = () => 'var BOOT = ' + JSON.stringify(boot).replace(/</g, '\\u003c') + ';';
  // `?page=admin` : administration (projets, membres, tags, utilisateurs) ; chaque appel revérifie les droits.
  if (params.page === 'admin') {
    const admin = String(adminHtml)
      .replace('/*__CSS__*/', () => String(pageCss))
      .replace('/*__ADMIN_CSS__*/', () => String(adminCss))
      .replace('/*__ADMIN_JS__*/', () => String(adminJs))
      .replace('/*__BOOT__*/', bootJs);
    return HtmlService.createHtmlOutput(admin)
      .setTitle('MyAssistant-Projects · Administration')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  }
  // `?page=aide` : le guide d'utilisation seul, dans un onglet (lien depuis l'appli et l'administration).
  if (params.page === 'aide') {
    const help = withHelp(String(helpPageHtml).replace('/*__CSS__*/', () => String(pageCss)));
    return HtmlService.createHtmlOutput(help)
      .setTitle('MyAssistant-Projects · Aide')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  }
  // `<` échappé : la valeur vient de l'URL et finit dans un <script>.
  const page = withHelp(String(pageHtml))
    .replace('/*__RELEASES__*/', () => releaseNotes().html)
    .replace('/*__CSS__*/', () => String(pageCss))
    .replace('/*__GANTT_CSS__*/', () => String(ganttCss))
    .replace('/*__NETWORK_CSS__*/', () => String(networkCss))
    .replace('/*__DASHBOARD_CSS__*/', () => String(dashboardCss))
    .replace('/*__TIMELINE_CSS__*/', () => String(timelineCss))
    .replace('/*__WORKLOAD_CSS__*/', () => String(workloadCss))
    .replace('/*__GANTT_JS__*/', () => String(ganttJs))
    .replace('/*__NETWORK_JS__*/', () => String(networkJs))
    .replace('/*__DASHBOARD_JS__*/', () => String(dashboardJs))
    .replace('/*__TIMELINE_JS__*/', () => String(timelineJs))
    .replace('/*__WORKLOAD_JS__*/', () => String(workloadJs))
    .replace('/*__JS__*/', () => String(pageJs))
    // En dernier : la valeur vient de l'URL, aucun autre remplacement ne doit la toucher.
    .replace('/*__BOOT__*/', bootJs);
  return HtmlService.createHtmlOutput(page)
    .setTitle('MyAssistant-Projects')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

export const api = {
  getSession(): SessionInfo {
    return session();
  },
  getCurrentUser(): CurrentUser {
    return currentUser();
  },
  searchPeople(query: string): DirectorySearch {
    return searchDirectory(query);
  },
  install(source?: string): SessionInfo {
    return install(source);
  },
  getProject(code: string): ProjectInfo {
    return getProject(code);
  },
  createProject(input: ProjectInput): ProjectInfo {
    return createProject(input);
  },
  getProjectsFolder(): ProjectsFolderInfo {
    return getProjectsFolder();
  },
  setProjectsFolder(link: string): ProjectsFolderInfo {
    return setProjectsFolder(link);
  },
  saveProjectIdentity(code: string, input: ProjectIdentityInput): ProjectInfo {
    return saveProjectIdentity(code, input || {});
  },
  saveProjectSettings(code: string, input: ProjectSettingsInput): ProjectInfo {
    return saveProjectSettings(code, input || {});
  },
  getProjectDescription(code: string): ProjectDescription {
    return getProjectDescription(code);
  },
  saveMember(code: string, input: MemberSaveInput): Member[] {
    return saveMember(code, input);
  },
  deleteMember(code: string, email: string): Member[] {
    return deleteMember(code, email);
  },
  listUsers(): AppUser[] {
    return listUsers();
  },
  saveUser(input: UserInput): AppUser[] {
    return saveUser(input);
  },
  repairAccess(): AccessRepair {
    return repairAccess();
  },
  checkWorkbooks(apply: boolean): { schemaVersion: number; projects: ProjectCheck[] } {
    return checkWorkbooks(!!apply);
  },
  getBoard(code: string, space?: Space): Board {
    return getBoard(code, space);
  },
  heartbeat(code: string, state: PresenceState): Heartbeat {
    return heartbeat(code, state);
  },
  createTask(code: string, input: NewTaskInput, space?: Space): CreatedTask {
    return createTask(code, input, space);
  },
  previewImport(code: string, text: string): ImportPreview {
    return previewImport(code, text);
  },
  importTasks(code: string, input: ImportInput): ImportResult {
    return importTasks(code, input);
  },
  previewPlanImport(code: string, text: string, parentId?: string): PlanPreview {
    return previewPlanImport(code, text, parentId);
  },
  importPlan(code: string, input: PlanImportInput): PlanImportResult {
    return importPlan(code, input);
  },
  exportZoho(code: string, options: Partial<ZohoExportOptions>): ExportFile {
    return exportZoho(code, options);
  },
  exportZohoChanges(code: string, versionId: string, options: Partial<ZohoExportOptions>): ExportFile {
    return exportZohoChanges(code, versionId, options);
  },
  updateTask(code: string, id: string, input: TaskInput, space?: Space): TaskUpdate {
    return updateTask(code, id, input, space);
  },
  updateTasks(code: string, changes: BulkChange[], space?: Space): BulkUpdate {
    return updateTasks(code, changes, space);
  },
  deleteTasks(code: string, ids: string[], space?: Space): TaskDeletion & { roots: string[] } {
    return deleteTasks(code, ids, space);
  },
  moveTask(code: string, id: string, parentId: string, order?: number | null, space?: Space): TaskPayload[] {
    return moveTask(code, id, parentId, order, space);
  },
  setInPlanning(code: string, id: string, value: boolean, space?: Space): TaskPayload[] {
    return setInPlanning(code, id, value, space);
  },
  tracked(name: string, args: unknown[]): Tracked {
    return tracked(name, args);
  },
  undo(code: string, items: UndoItem[], space?: Space): UndoResult {
    return undo(code, items, space);
  },
  deleteTask(code: string, id: string, keepGoogle?: boolean, space?: Space): TaskDeletion {
    return deleteTask(code, id, !!keepGoogle, space);
  },
  listTrash(code: string): TrashEntry[] {
    return listTrash(code);
  },
  restoreTask(code: string, id: string): TaskRestore {
    return restoreTask(code, id);
  },
  listActivity(code: string, taskId: string): ActivityItem[] {
    return listActivity(code, taskId);
  },
  listSlipFacts(code: string, since: string, until: string): Record<string, SlipFacts> {
    return listSlipFacts(code, since, until);
  },
  listDashboardChanges(code: string, since: string): ActivityItem[] {
    return listDashboardChanges(code, since);
  },
  listLastComments(code: string): Record<string, LastComment> {
    return listLastComments(code);
  },
  addComment(code: string, taskId: string, text: string, space?: Space): ActivityItem {
    return addComment(code, taskId, text, space);
  },
  editComment(code: string, id: string, text: string): ActivityItem {
    return editComment(code, id, text);
  },
  deleteComment(code: string, id: string): string {
    return deleteComment(code, id);
  },
  listTags(code: string): Tag[] {
    return listTags(code);
  },
  saveTag(code: string, input: TagInput): Tag[] {
    return saveTag(code, input);
  },
  deleteTag(code: string, id: string): Tag[] {
    return deleteTag(code, id);
  },
  listTemplates(code: string): TemplateInfo[] {
    return listTemplates(code);
  },
  saveAsTemplate(code: string, taskId: string): TemplateInfo[] {
    return saveAsTemplate(code, taskId);
  },
  createTemplate(code: string, input: TaskInput): TemplateInfo[] {
    return createTemplate(code, input || {} as TaskInput);
  },
  createFromTemplate(code: string, templateId: string, input: FromTemplateInput): TaskPayload[] {
    return createFromTemplate(code, templateId, input || {});
  },
  deleteTemplate(code: string, templateId: string): TemplateInfo[] {
    return deleteTemplate(code, templateId);
  },
  replaceTemplate(code: string, templateId: string, taskId: string): TemplateInfo[] {
    return replaceTemplate(code, templateId, taskId);
  },
  applyTemplate(code: string, templateId: string, taskId: string): TaskPayload[] {
    return applyTemplate(code, templateId, taskId);
  },
  duplicateTasks(code: string, ids: string[], input: DuplicateInput): DuplicateResult {
    return duplicateTasks(code, ids, input || {});
  },
  listFields(code: string): FieldDef[] {
    return listFields(code);
  },
  saveField(code: string, input: FieldInput): FieldDef[] {
    return saveField(code, input);
  },
  moveField(code: string, id: string, delta: number): FieldDef[] {
    return moveField(code, id, delta);
  },
  deleteField(code: string, id: string): FieldDef[] {
    return deleteField(code, id);
  },
  listVersions(code: string): VersionInfo[] {
    return listVersions(code);
  },
  getVersion(code: string, id: string): VersionDetail {
    return getVersion(code, id);
  },
  freezeVersion(code: string, input: FreezeInput): VersionInfo {
    return freezeVersion(code, input || {});
  },
  syncGoogleTasks(): TasksSyncResult {
    return syncGoogleTasks();
  },
  getTasksAutoSync(): boolean {
    return getTasksAutoSync();
  },
  setTasksAutoSync(enabled: boolean): boolean {
    return setTasksAutoSync(!!enabled);
  },
  listInbox(): Inbox {
    return listInbox();
  },
  fileInboxTask(listId: string, taskId: string, code: string, parentId: string): TaskPayload {
    return fileInboxTask(listId, taskId, code, parentId);
  },
  attachInboxTask(listId: string, taskId: string, code: string, targetId: string): AttachResult {
    return attachInboxTask(listId, taskId, code, targetId);
  },
  dismissInboxTask(listId: string, taskId: string): void {
    dismissInboxTask(listId, taskId);
  },
  getBackupStatus(): BackupStatus {
    return getBackupStatus();
  },
  setBackupSchedule(enabled: boolean, keep?: number): BackupStatus {
    return setBackupSchedule(!!enabled, keep);
  },
  setBackupFolder(link: string): BackupStatus {
    return setBackupFolder(link);
  },
  runBackup(): BackupRun {
    return runBackup();
  },
  restoreProject(code: string, setId: string): RestoreResult {
    return restoreProject(code, setId);
  }
};

/** Déclencheur horaire de la synchro Google Tasks (nom fixé par TASKS_TRIGGER_HANDLER). */
export function onGoogleTasksTimer(): void {
  syncGoogleTasksTrigger();
}

/** Déclencheur nocturne de la sauvegarde des classeurs (nom fixé par BACKUP_TRIGGER_HANDLER). */
export function onBackupTimer(): void {
  backupTrigger();
}
