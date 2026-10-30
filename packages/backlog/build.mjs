import { build } from 'esbuild';
import { execSync } from 'node:child_process';
import { copyFileSync } from 'node:fs';
import { stripSourcePaths } from '../../scripts/lib/strip-source-paths.mjs';

const gitSha = execSync('git rev-parse --short HEAD').toString().trim();
const buildDate = new Date().toISOString();

const footerFunctions = [
  'function doGet(e) { return App.doGet(e); }',
  'function api_getActionsData() { return App.api.getActionsData(); }',
  'function api_createAction(p) { return App.api.createAction(p); }',
  'function api_updateAction(p) { return App.api.updateAction(p); }',
  'function api_updateActionStatus(id, status) { return App.api.updateActionStatus(id, status); }',
  'function api_deleteAction(id) { return App.api.deleteAction(id); }',
  'function api_getDecisionsData() { return App.api.getDecisionsData(); }',
  'function api_searchDecisions(q) { return App.api.searchDecisions(q); }',
  'function api_createDecisionCandidate(input) { return App.api.createDecisionCandidate(input); }',
  'function api_updateDecision(id, patch) { return App.api.updateDecision(id, patch); }',
  'function api_confirmDecision(id) { return App.api.confirmDecision(id); }',
  'function api_supersedeDecision(id, input) { return App.api.supersedeDecision(id, input); }',
  'function api_revokeDecision(id) { return App.api.revokeDecision(id); }',
  'function api_getDecisionRefData() { return App.api.getDecisionRefData(); }',
  'function api_searchPeople(q) { return App.api.searchPeople(q); }',
  'function api_getCurrentUser() { return App.api.getCurrentUser(); }',
  'function api_getAdminAccess() { return App.api.getAdminAccess(); }',
  'function api_getAdminData() { return App.api.getAdminData(); }',
  'function api_saveUser(input) { return App.api.saveUser(input); }',
  'function api_deleteUser(email) { return App.api.deleteUser(email); }',
  'function api_saveProjectMember(input) { return App.api.saveProjectMember(input); }',
  'function api_deleteProjectMember(projectId, email) { return App.api.deleteProjectMember(projectId, email); }',
  'function api_getPlanningTasks() { return App.api.getPlanningTasks(); }',
  'function api_resolveOwnerEmails() { return App.api.resolveOwnerEmails(); }',
  'function api_getConfigFields() { return App.api.getConfigFields(); }',
  'function api_getConfigValues() { return App.api.getConfigValues(); }',
  'function api_setConfigValues(values) { return App.api.setConfigValues(values); }',
  'function api_installBacklog() { return App.api.installBacklog(); }',
  'function api_checkSetup() { return App.api.checkSetup(); }',
  'function onSyncGoogleTasks() { return App.onSyncGoogleTasks(); }',
  'function api_syncGoogleTasks() { return App.api.syncGoogleTasks(); }',
  'function api_getTasksAutoSync() { return App.api.getTasksAutoSync(); }',
  'function api_setTasksAutoSync(enabled) { return App.api.setTasksAutoSync(enabled); }',
  'function version() { return BUILD_INFO; }'
];

await build({
  entryPoints: ['src/main.ts'],
  outfile: 'dist/backlog.gs',
  bundle: true,
  format: 'iife',
  globalName: 'App',
  target: 'es2019',
  loader: { '.html': 'text', '.css': 'text', '.js': 'text' },
  banner: {
    js: `/**
 * ⚠️ CODE GÉNÉRÉ — NE PAS MODIFIER DANS L'ÉDITEUR APPS SCRIPT
 * Build   : ${gitSha} — ${buildDate}
 */
var BUILD_INFO = { sha: '${gitSha}', date: '${buildDate}' };`
  },
  footer: { js: footerFunctions.join('\n') }
});

stripSourcePaths('dist/backlog.gs');

// Copié dans dist/ (jamais lu par esbuild) uniquement pour que `clasp push`
// (déploiement test compte perso, DECISIONS.md D-011) puisse le pousser en
// même temps que le bundle — le flux manuel (CLAUDE.md) continue de dire
// de le recopier à la main, ceci ne le remplace que côté clasp.
copyFileSync('appsscript.json', 'dist/appsscript.json');

console.log(`Built dist/backlog.gs (${gitSha})`);
