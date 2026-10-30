import { build } from 'esbuild';
import { execSync } from 'node:child_process';
import { copyFileSync } from 'node:fs';
import { stripSourcePaths } from '../../scripts/lib/strip-source-paths.mjs';

const gitSha = execSync('git rev-parse --short HEAD').toString().trim();
const buildDate = new Date().toISOString();

const footerFunctions = [
  'function doGet(e) { return App.doGet(e); }',
  'function onScanDriveTrigger() { return App.onScanDriveTrigger(); }',
  'function onScanMailTrigger() { return App.onScanMailTrigger(); }',
  'function onRenderMarkdownTrigger() { return App.onRenderMarkdownTrigger(); }',
  'function api_getStatus() { return App.api.getStatus(); }',
  'function api_triggerDriveScan() { return App.api.triggerDriveScan(); }',
  'function api_triggerMailScan() { return App.api.triggerMailScan(); }',
  'function api_triggerRenderMarkdown() { return App.api.triggerRenderMarkdown(); }',
  'function api_getCorpusVolume() { return App.api.getCorpusVolume(); }',
  'function api_clearDriveQuarantine() { return App.api.clearDriveQuarantine(); }',
  'function api_getConfigFields() { return App.api.getConfigFields(); }',
  'function api_getConfigValues() { return App.api.getConfigValues(); }',
  'function api_setConfigValues(values) { return App.api.setConfigValues(values); }',
  'function api_installMyAssistant() { return App.api.installMyAssistant(); }',
  'function api_listDriveFolders(parentId, includeSpreadsheets) { return App.api.listDriveFolders(parentId, includeSpreadsheets); }',
  'function api_resolveDriveFolders(ids) { return App.api.resolveDriveFolders(ids); }',
  'function api_resolveDriveFiles(ids) { return App.api.resolveDriveFiles(ids); }',
  'function api_getAutomationSettings() { return App.api.getAutomationSettings(); }',
  'function api_setAutomationSettings(values) { return App.api.setAutomationSettings(values); }',
  'function api_listCuratedSources() { return App.api.listCuratedSources(); }',
  'function api_addCuratedSource(urlOrId, kind, projectCodes, labelCodes) { return App.api.addCuratedSource(urlOrId, kind, projectCodes, labelCodes); }',
  'function api_updateCuratedSourceAssignment(sourceIdOrShortcutId, kind, projectCodes, labelCodes) { return App.api.updateCuratedSourceAssignment(sourceIdOrShortcutId, kind, projectCodes, labelCodes); }',
  'function api_removeCuratedSource(sourceIdOrShortcutId) { return App.api.removeCuratedSource(sourceIdOrShortcutId); }',
  'function api_importCuratedSourcesFromCsv(csvText) { return App.api.importCuratedSourcesFromCsv(csvText); }',
  'function api_getDocuments() { return App.api.getDocuments(); }',
  'function api_listLabels() { return App.api.listLabels(); }',
  'function api_importGmailLabels() { return App.api.importGmailLabels(); }',
  'function api_getThreads() { return App.api.getThreads(); }',
  'function api_listProjects() { return App.api.listProjects(); }',
  'function api_createProject(input) { return App.api.createProject(input); }',
  'function api_updateProject(input) { return App.api.updateProject(input); }',
  'function api_listGmailLabels() { return App.api.listGmailLabels(); }',
  'function api_associateGmailLabel(code, label) { return App.api.associateGmailLabel(code, label); }',
  'function api_createAndAssociateGmailLabel(code) { return App.api.createAndAssociateGmailLabel(code); }',
  'function api_removeGmailLabel(code, labelId) { return App.api.removeGmailLabel(code, labelId); }',
  'function api_createProjectPlannerWorkbook(code) { return App.api.createProjectPlannerWorkbook(code); }',
  'function api_associateProjectPlannerWorkbook(code, urlOrId) { return App.api.associateProjectPlannerWorkbook(code, urlOrId); }',
  'function api_removeProjectPlannerWorkbook(code) { return App.api.removeProjectPlannerWorkbook(code); }',
  'function api_invalidateReferentielCache() { return App.api.invalidateReferentielCache(); }',
  'function version() { return BUILD_INFO; }'
];

await build({
  entryPoints: ['src/main.ts'],
  outfile: 'dist/rag.gs',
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

stripSourcePaths('dist/rag.gs');

// Copié dans dist/ (jamais lu par esbuild) uniquement pour que `clasp push`
// (déploiement test compte perso, DECISIONS.md D-011) puisse le pousser en
// même temps que le bundle — le flux manuel (CLAUDE.md) continue de dire
// de le recopier à la main, ceci ne le remplace que côté clasp.
copyFileSync('appsscript.json', 'dist/appsscript.json');

console.log(`Built dist/rag.gs (${gitSha})`);
