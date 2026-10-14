import { build } from 'esbuild';
import { execSync } from 'node:child_process';
import { copyFileSync } from 'node:fs';

const gitSha = execSync('git rev-parse --short HEAD').toString().trim();
const buildDate = new Date().toISOString();

// Noms EXPOSÉS SANS préfixe api_ (contrairement à rag/backlog) : le client
// porté depuis l'ancien JavaScript.html appelle déjà ces noms bruts
// (google.script.run.createTask(...), etc.) à des dizaines d'endroits —
// les renommer aurait été le principal risque de régression de ce portage,
// pour aucun bénéfice (la règle du §3.4 est "toute fonction doit figurer
// dans le footer", pas un préfixe imposé).
const footerFunctions = [
  'function doGet(e) { return App.doGet(e); }',
  'function getActiveProjectInfo() { return App.api.getActiveProjectInfo(); }',
  'function setActiveSpreadsheet(urlOrId) { return App.api.setActiveSpreadsheet(urlOrId); }',
  'function getProjectMembers() { return App.api.getProjectMembers(); }',
  'function upsertProjectMember(payload) { return App.api.upsertProjectMember(payload); }',
  'function deleteProjectMember(email) { return App.api.deleteProjectMember(email); }',
  'function getPlannerConfigFields() { return App.api.getPlannerConfigFields(); }',
  'function getSharedConfigValues() { return App.api.getSharedConfigValues(); }',
  'function setSharedConfigValues(values) { return App.api.setSharedConfigValues(values); }',
  'function discoverSharedConfig() { return App.api.discoverSharedConfig(); }',
  'function getTags(forceRefresh) { return App.api.getTags(forceRefresh); }',
  'function upsertTag(payload) { return App.api.upsertTag(payload); }',
  'function deleteTag(name) { return App.api.deleteTag(name); }',
  'function setupSampleSheet(overwrite) { return App.api.setupSampleSheet(overwrite); }',
  'function installPlanner() { return App.api.installPlanner(); }',
  'function getProjectData(forceRefresh) { return App.api.getProjectData(forceRefresh); }',
  'function getCriticalPath() { return App.api.getCriticalPath(); }',
  'function createTask(payload) { return App.api.createTask(payload); }',
  'function updateTask(payload) { return App.api.updateTask(payload); }',
  'function updateTaskSchedule(id, startISO, endISO) { return App.api.updateTaskSchedule(id, startISO, endISO); }',
  'function deleteTask(id) { return App.api.deleteTask(id); }',
  'function addDependency(fromId, toId) { return App.api.addDependency(fromId, toId); }',
  'function removeDependency(fromId, toId) { return App.api.removeDependency(fromId, toId); }',
  'function reorderTask(draggedId, targetId, insertBefore) { return App.api.reorderTask(draggedId, targetId, insertBefore); }',
  'function getTaskActions() { return App.api.getTaskActions(); }',
  'function listVersions() { return App.api.listVersions(); }',
  'function freezeVersion(input) { return App.api.freezeVersion(input); }',
  'function getVersionDrift(versionId) { return App.api.getVersionDrift(versionId); }',
  'function version() { return BUILD_INFO; }'
];

await build({
  entryPoints: ['src/main.ts'],
  outfile: 'dist/planner.gs',
  bundle: true,
  format: 'iife',
  globalName: 'App',
  target: 'es2019',
  loader: { '.html': 'text', '.css': 'text', '.js': 'text' },
  banner: {
    js: `/**
 * ⚠️ CODE GÉNÉRÉ — NE PAS MODIFIER DANS L'ÉDITEUR APPS SCRIPT
 * Source : github.com/pingouinos/myassistant (packages/planner)
 * Build   : ${gitSha} — ${buildDate}
 */
var BUILD_INFO = { sha: '${gitSha}', date: '${buildDate}' };`
  },
  footer: { js: footerFunctions.join('\n') }
});

// Copié dans dist/ (jamais lu par esbuild) uniquement pour que `clasp push`
// (déploiement test compte perso, DECISIONS.md D-011) puisse le pousser en
// même temps que le bundle — le flux manuel (CLAUDE.md) continue de dire
// de le recopier à la main, ceci ne le remplace que côté clasp.
copyFileSync('appsscript.json', 'dist/appsscript.json');

console.log(`Built dist/planner.gs (${gitSha})`);
