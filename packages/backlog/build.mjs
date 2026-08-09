import { build } from 'esbuild';
import { execSync } from 'node:child_process';
import { copyFileSync } from 'node:fs';

const gitSha = execSync('git rev-parse --short HEAD').toString().trim();
const buildDate = new Date().toISOString();

const footerFunctions = [
  'function doGet(e) { return App.doGet(e); }',
  'function onSyncMeetingNotes() { return App.onSyncMeetingNotes(); }',
  'function api_getActionsData() { return App.api.getActionsData(); }',
  'function api_createAction(p) { return App.api.createAction(p); }',
  'function api_updateAction(p) { return App.api.updateAction(p); }',
  'function api_updateActionStatus(id, status) { return App.api.updateActionStatus(id, status); }',
  'function api_getConfigFields() { return App.api.getConfigFields(); }',
  'function api_getConfigValues() { return App.api.getConfigValues(); }',
  'function api_setConfigValues(values) { return App.api.setConfigValues(values); }',
  'function api_discoverSharedConfig() { return App.api.discoverSharedConfig(); }',
  'function api_installBacklog() { return App.api.installBacklog(); }',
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
 * Source : github.com/pingouinos/myassistant (packages/backlog)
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

console.log(`Built dist/backlog.gs (${gitSha})`);
