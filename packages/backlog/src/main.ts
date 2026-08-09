/**
 * Point d'entrée du module `backlog` (ARCHITECTURE.md §3.4, §5.3).
 * Toute fonction ici doit être répercutée dans le `footer` de build.mjs.
 */

import { listActions, createAction, updateAction, updateActionStatus, ActionPayload } from './service';
import { syncMeetingNotesTrigger } from './sync';
import { installBacklog, InstallResult } from './install';
import { CONFIG_FIELDS, getConfigValues, setConfigValues, ConfigFieldDescriptor, DriveIndex } from '@myassistant/core';

// @ts-ignore -- loader "text" (esbuild), voir build.mjs
import pageHtml from './ui/index.html';
// @ts-ignore
import pageCss from './ui/styles.css';
// @ts-ignore
import pageJs from './ui/client.js';

export function doGet(): GoogleAppsScript.HTML.HtmlOutput {
  const page = String(pageHtml).replace('/*__CSS__*/', String(pageCss)).replace('/*__JS__*/', String(pageJs));
  return HtmlService.createHtmlOutput(page)
    .setTitle('MyAssistant-Backlog')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

export function onSyncMeetingNotes(): void {
  syncMeetingNotesTrigger();
}

export const api = {
  getActionsData(): ActionPayload[] {
    return listActions();
  },
  createAction(payload: ActionPayload): ActionPayload {
    return createAction(payload);
  },
  updateAction(payload: ActionPayload): ActionPayload {
    return updateAction(payload);
  },
  updateActionStatus(id: string, newStatus: string): { id: string; status: string } {
    return updateActionStatus(id, newStatus);
  },
  getConfigFields(): ConfigFieldDescriptor[] {
    return CONFIG_FIELDS.filter(f => f.modules.includes('backlog'));
  },
  getConfigValues(): Record<string, string> {
    return getConfigValues();
  },
  setConfigValues(values: Record<string, string>): Record<string, string> {
    setConfigValues(values);
    return getConfigValues();
  },
  /** Retrouve les IDs de classeurs partagés publiés par l'installation de rag (ARCHITECTURE.md §3.8) — `null` si rag n'a encore rien publié. */
  discoverSharedConfig(): Record<string, string> | null {
    return DriveIndex.discoverSharedConfig();
  },
  installBacklog(): InstallResult {
    return installBacklog();
  }
};
