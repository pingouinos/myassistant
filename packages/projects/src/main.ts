/**
 * Point d'entrée du module `projects` : backlog et planning fusionnés en une
 * seule liste de tâches par projet (DECISIONS.md D-030). Squelette pour
 * l'instant ; il remplacera `backlog` et `planner` une fois les données migrées.
 * Toute fonction exportée ici doit être répercutée dans le `footer` de build.mjs.
 */

// @ts-ignore -- loader "text" (esbuild), voir build.mjs
import pageHtml from './ui/index.html';

declare const BUILD_INFO: { sha: string; date: string };

export function doGet(): GoogleAppsScript.HTML.HtmlOutput {
  const page = String(pageHtml).replace('__BUILD__', BUILD_INFO.sha);
  return HtmlService.createHtmlOutput(page)
    .setTitle('MyAssistant-Projects')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
