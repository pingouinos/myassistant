import { build } from 'esbuild';
import { execSync } from 'node:child_process';
import { copyFileSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { stripSourcePaths } from '../../scripts/lib/strip-source-paths.mjs';

const gitSha = execSync('git rev-parse --short HEAD').toString().trim();
const buildDate = new Date().toISOString();
// Numéro lisible affiché dans l'appli (« Version 337 ») : le plus grand numéro des notes de version.
const release = Math.max(0, ...(readFileSync('src/ui/releases.md', 'utf8').match(/#\d+/g) || []).map(s => Number(s.slice(1))));

const footerFunctions = [
  'function doGet(e) { return App.doGet(e); }',
  'function api_getSession() { return App.api.getSession(); }',
  'function api_getCurrentUser() { return App.api.getCurrentUser(); }',
  'function api_searchPeople(q) { return App.api.searchPeople(q); }',
  'function api_install(source) { return App.api.install(source); }',
  'function api_getProject(code) { return App.api.getProject(code); }',
  'function api_createProject(input) { return App.api.createProject(input); }',
  'function api_getProjectsFolder() { return App.api.getProjectsFolder(); }',
  'function api_setProjectsFolder(link) { return App.api.setProjectsFolder(link); }',
  'function api_saveMember(code, input) { return App.api.saveMember(code, input); }',
  'function api_deleteMember(code, email) { return App.api.deleteMember(code, email); }',
  'function api_listUsers() { return App.api.listUsers(); }',
  'function api_saveUser(input) { return App.api.saveUser(input); }',
  'function api_saveProjectIdentity(code, input) { return App.api.saveProjectIdentity(code, input); }',
  'function api_saveProjectSettings(code, input) { return App.api.saveProjectSettings(code, input); }',
  'function api_getProjectDescription(code) { return App.api.getProjectDescription(code); }',
  'function api_repairAccess() { return App.api.repairAccess(); }',
  'function api_checkWorkbooks(apply) { return App.api.checkWorkbooks(apply); }',
  'function api_getBoard(code, space) { return App.api.getBoard(code, space); }',
  'function api_heartbeat(code, state) { return App.api.heartbeat(code, state); }',
  'function api_createTask(code, input, space) { return App.api.createTask(code, input, space); }',
  'function api_updateTask(code, id, input, space) { return App.api.updateTask(code, id, input, space); }',
  'function api_updateTasks(code, changes, space) { return App.api.updateTasks(code, changes, space); }',
  'function api_deleteTasks(code, ids, space) { return App.api.deleteTasks(code, ids, space); }',
  'function api_moveTask(code, id, parentId, order, space) { return App.api.moveTask(code, id, parentId, order, space); }',
  'function api_setInPlanning(code, id, value, space) { return App.api.setInPlanning(code, id, value, space); }',
  'function api_tracked(name, args) { return App.api.tracked(name, args); }',
  'function api_undo(code, items, space) { return App.api.undo(code, items, space); }',
  'function api_deleteTask(code, id, keepGoogle, space) { return App.api.deleteTask(code, id, keepGoogle, space); }',
  'function api_listTrash(code) { return App.api.listTrash(code); }',
  'function api_restoreTask(code, id) { return App.api.restoreTask(code, id); }',
  'function api_previewImport(code, text) { return App.api.previewImport(code, text); }',
  'function api_importTasks(code, input) { return App.api.importTasks(code, input); }',
  'function api_previewPlanImport(code, text, parentId) { return App.api.previewPlanImport(code, text, parentId); }',
  'function api_importPlan(code, input) { return App.api.importPlan(code, input); }',
  'function api_exportZoho(code, options) { return App.api.exportZoho(code, options); }',
  'function api_exportZohoChanges(code, versionId, options) { return App.api.exportZohoChanges(code, versionId, options); }',
  'function api_listActivity(code, taskId) { return App.api.listActivity(code, taskId); }',
  'function api_listSlipFacts(code, since, until) { return App.api.listSlipFacts(code, since, until); }',
  'function api_listDashboardChanges(code, since) { return App.api.listDashboardChanges(code, since); }',
  'function api_listLastComments(code) { return App.api.listLastComments(code); }',
  'function api_addComment(code, taskId, text, space) { return App.api.addComment(code, taskId, text, space); }',
  'function api_editComment(code, id, text) { return App.api.editComment(code, id, text); }',
  'function api_deleteComment(code, id) { return App.api.deleteComment(code, id); }',
  'function api_listTags(code) { return App.api.listTags(code); }',
  'function api_saveTag(code, input) { return App.api.saveTag(code, input); }',
  'function api_deleteTag(code, id) { return App.api.deleteTag(code, id); }',
  'function api_listTemplates(code) { return App.api.listTemplates(code); }',
  'function api_saveAsTemplate(code, taskId) { return App.api.saveAsTemplate(code, taskId); }',
  'function api_createTemplate(code, input) { return App.api.createTemplate(code, input); }',
  'function api_createFromTemplate(code, templateId, input) { return App.api.createFromTemplate(code, templateId, input); }',
  'function api_deleteTemplate(code, templateId) { return App.api.deleteTemplate(code, templateId); }',
  'function api_replaceTemplate(code, templateId, taskId) { return App.api.replaceTemplate(code, templateId, taskId); }',
  'function api_applyTemplate(code, templateId, taskId) { return App.api.applyTemplate(code, templateId, taskId); }',
  'function api_duplicateTasks(code, ids, input) { return App.api.duplicateTasks(code, ids, input); }',
  'function api_listFields(code) { return App.api.listFields(code); }',
  'function api_saveField(code, input) { return App.api.saveField(code, input); }',
  'function api_moveField(code, id, delta) { return App.api.moveField(code, id, delta); }',
  'function api_deleteField(code, id) { return App.api.deleteField(code, id); }',
  'function api_listVersions(code) { return App.api.listVersions(code); }',
  'function api_getVersion(code, id) { return App.api.getVersion(code, id); }',
  'function api_freezeVersion(code, input) { return App.api.freezeVersion(code, input); }',
  'function api_syncGoogleTasks() { return App.api.syncGoogleTasks(); }',
  'function api_getTasksAutoSync() { return App.api.getTasksAutoSync(); }',
  'function api_setTasksAutoSync(enabled) { return App.api.setTasksAutoSync(enabled); }',
  'function api_listInbox() { return App.api.listInbox(); }',
  'function api_attachInboxTask(listId, taskId, code, targetId) { return App.api.attachInboxTask(listId, taskId, code, targetId); }',
  'function api_fileInboxTask(listId, taskId, code, parentId) { return App.api.fileInboxTask(listId, taskId, code, parentId); }',
  'function api_dismissInboxTask(listId, taskId) { return App.api.dismissInboxTask(listId, taskId); }',
  'function onGoogleTasksTimer() { return App.onGoogleTasksTimer(); }',
  'function onBackupTimer() { return App.onBackupTimer(); }',
  'function api_getBackupStatus() { return App.api.getBackupStatus(); }',
  'function api_setBackupSchedule(enabled, keep) { return App.api.setBackupSchedule(enabled, keep); }',
  'function api_setBackupFolder(link) { return App.api.setBackupFolder(link); }',
  'function api_runBackup() { return App.api.runBackup(); }',
  'function api_restoreProject(code, setId) { return App.api.restoreProject(code, setId); }',
  'function version() { return BUILD_INFO; }'
];

// Le script de la page principale est découpé en fichiers dans src/ui/client/ :
// `import ... from './ui/client'` les recolle dans l'ordre de leur nom, en texte
// comme les autres scripts de page (même contenu qu'un fichier unique).
const clientDir = 'src/ui/client';
const concatClient = {
  name: 'concat-client',
  setup(b) {
    // Chemin fictif, traité ici seulement : son commentaire `// src/ui/client.js`
    // disparaît avec les autres (stripSourcePaths).
    const virtual = join(process.cwd(), clientDir + '.js');
    b.onResolve({ filter: /^\.\/ui\/client$/ }, () => ({ path: virtual }));
    b.onLoad({ filter: /[\\/]src[\\/]ui[\\/]client\.js$/ }, () => ({
      contents: readdirSync(clientDir).filter(f => f.endsWith('.js')).sort()
        .map(f => readFileSync(join(clientDir, f), 'utf8')).join(''),
      loader: 'text'
    }));
  }
};

await build({
  entryPoints: ['src/main.ts'],
  outfile: 'dist/projects.gs',
  bundle: true,
  format: 'iife',
  globalName: 'App',
  target: 'es2019',
  plugins: [concatClient],
  loader: { '.html': 'text', '.css': 'text', '.js': 'text', '.md': 'text' },
  banner: {
    js: `/**
 * ⚠️ CODE GÉNÉRÉ — NE PAS MODIFIER DANS L'ÉDITEUR APPS SCRIPT
 * Version : ${release} — build ${gitSha} — ${buildDate}
 */
var BUILD_INFO = { release: ${release}, sha: '${gitSha}', date: '${buildDate}' };`
  },
  footer: { js: footerFunctions.join('\n') }
});

stripSourcePaths('dist/projects.gs');

// Pour `clasp push` (déploiement de test, DECISIONS.md D-011) ; le flux manuel
// recopie appsscript.json à la main.
copyFileSync('appsscript.json', 'dist/appsscript.json');

console.log(`Built dist/projects.gs (${gitSha})`);
