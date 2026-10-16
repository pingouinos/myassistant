import { build } from 'esbuild';
import { execSync } from 'node:child_process';
import { copyFileSync } from 'node:fs';

const gitSha = execSync('git rev-parse --short HEAD').toString().trim();
const buildDate = new Date().toISOString();

const footerFunctions = [
  'function doGet(e) { return App.doGet(e); }',
  'function api_getSession() { return App.api.getSession(); }',
  'function api_install() { return App.api.install(); }',
  'function api_getProject(code) { return App.api.getProject(code); }',
  'function api_createProject(input) { return App.api.createProject(input); }',
  'function api_saveMember(code, input) { return App.api.saveMember(code, input); }',
  'function api_deleteMember(code, email) { return App.api.deleteMember(code, email); }',
  'function api_listUsers() { return App.api.listUsers(); }',
  'function api_saveUser(input) { return App.api.saveUser(input); }',
  'function version() { return BUILD_INFO; }'
];

await build({
  entryPoints: ['src/main.ts'],
  outfile: 'dist/projects.gs',
  bundle: true,
  format: 'iife',
  globalName: 'App',
  target: 'es2019',
  loader: { '.html': 'text', '.css': 'text', '.js': 'text' },
  banner: {
    js: `/**
 * ⚠️ CODE GÉNÉRÉ — NE PAS MODIFIER DANS L'ÉDITEUR APPS SCRIPT
 * Source : github.com/pingouinos/myassistant (packages/projects)
 * Build   : ${gitSha} — ${buildDate}
 */
var BUILD_INFO = { sha: '${gitSha}', date: '${buildDate}' };`
  },
  footer: { js: footerFunctions.join('\n') }
});

// Pour `clasp push` (déploiement de test, DECISIONS.md D-011) ; le flux manuel
// recopie appsscript.json à la main.
copyFileSync('appsscript.json', 'dist/appsscript.json');

console.log(`Built dist/projects.gs (${gitSha})`);
