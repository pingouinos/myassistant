/**
 * Point d'entrée du module `planner` (ARCHITECTURE.md §3.4, §5.4).
 * Toute fonction ici doit être répercutée dans le `footer` de build.mjs.
 */

import { getProjectData, getCriticalPath, createTask, updateTask, updateTaskSchedule, deleteTask, addDependency, removeDependency, reorderTask } from './service/tasks';
import {
  getActiveProjectInfo,
  setActiveSpreadsheet,
  getProjectMembers,
  upsertProjectMember,
  deleteProjectMember,
  getPlannerConfigFields,
  getSharedConfigValues,
  setSharedConfigValues,
  discoverSharedConfig
} from './service/config';
import type { ProjectMemberInput } from './service/access';
import { getTagsList, upsertTag, deleteTag } from './service/tags';
import type { TagInput } from './service/tags';
import { setupSampleSheet } from './service/setup';
import { installPlanner, InstallResult } from './install';
import type { TaskFormData } from './service/tasks';

// @ts-ignore -- loader "text" (esbuild), voir build.mjs
import pageHtml from './ui/index.html';
// @ts-ignore
import pageCss from './ui/styles.css';
// @ts-ignore
import clientJs from './ui/client.js';
// @ts-ignore
import ganttAdapterJs from './ui/gantt-adapter.js';
import { getTaskActions } from './service/actions';
import { listVersions, freezeVersion, getVersionDrift } from './service/versions';
import type { FreezeInput } from './service/versions';

export function doGet(): GoogleAppsScript.HTML.HtmlOutput {
  // Les deux scripts client (client.js + gantt-adapter.js, voir §4.9) sont
  // concaténés dans le même placeholder : deux fichiers source séparés
  // pour la lisibilité/l'édition, une seule balise <script> à l'exécution.
  const combinedJs = String(clientJs) + '\n' + String(ganttAdapterJs);
  const page = String(pageHtml).replace('/*__CSS__*/', String(pageCss)).replace('/*__JS__*/', combinedJs);
  return HtmlService.createHtmlOutput(page)
    .setTitle('MyAssistant-Planner')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

export const api = {
  getActiveProjectInfo,
  setActiveSpreadsheet,
  getProjectMembers,
  upsertProjectMember: (payload: ProjectMemberInput) => upsertProjectMember(payload),
  deleteProjectMember,
  getPlannerConfigFields,
  getSharedConfigValues,
  setSharedConfigValues: (values: Record<string, string>) => setSharedConfigValues(values),
  discoverSharedConfig,
  getTags: (forceRefresh?: boolean) => getTagsList(!!forceRefresh),
  upsertTag: (payload: TagInput) => upsertTag(payload),
  deleteTag,
  setupSampleSheet,
  installPlanner: (): InstallResult => installPlanner(),
  getProjectData,
  getCriticalPath,
  createTask: (payload: TaskFormData) => createTask(payload),
  updateTask: (payload: TaskFormData) => updateTask(payload),
  updateTaskSchedule,
  deleteTask,
  addDependency,
  removeDependency,
  reorderTask,
  /** Actions de backlog reliées aux tâches du planning actif (D-026), en lecture seule. */
  getTaskActions,
  /** Versions figées du planning et dérive par rapport à l'une d'elles. */
  listVersions,
  freezeVersion: (input: FreezeInput) => freezeVersion(input),
  getVersionDrift
};
