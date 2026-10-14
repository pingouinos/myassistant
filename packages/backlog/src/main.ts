/**
 * Point d'entrée du module `backlog` (ARCHITECTURE.md §3.4, §5.3).
 * Toute fonction ici doit être répercutée dans le `footer` de build.mjs.
 */

import { listActions, createAction, updateAction, updateActionStatus, deleteAction, ActionPayload, resolveOwnerEmails, OwnerResolutionResult } from './service';
import {
  listDecisions,
  searchDecisions,
  createDecisionCandidate,
  updateDecision,
  confirmDecision,
  supersedeDecision,
  revokeDecision,
  listDecisionRefData,
  DecisionPayload,
  DecisionInput,
  DecisionQuery
} from './service/decisions';
import { DecisionEntry } from '@myassistant/core';
import { installBacklog, InstallResult, checkBacklogSetup, SetupReport } from './install';
import { CONFIG_FIELDS, getConfigValues, setConfigValues, ConfigFieldDescriptor } from '@myassistant/core';
import { syncGoogleTasks, syncGoogleTasksTrigger, isAutoSyncEnabled, setAutoSync, TasksSyncResult } from './gtasks';

// @ts-ignore -- loader "text" (esbuild), voir build.mjs
import pageHtml from './ui/index.html';
// @ts-ignore
import pageCss from './ui/styles.css';
// @ts-ignore
import pageJs from './ui/client.js';
import { DirectorySearch, searchDirectory } from './service/people';
import { listPlanningTasks, PlanningWorkbook } from './service/planning';
import { assertCanRead, assertIsOwner, currentAccess } from './service/access';

function escapeHtml_(value: string): string {
  return value.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
}

export function doGet(): GoogleAppsScript.HTML.HtmlOutput {
  const access = currentAccess();
  if (access.role === 'none') {
    const who = access.email ? escapeHtml_(access.email) : 'ce compte';
    return HtmlService.createHtmlOutput(
      `<div style="font-family:sans-serif;max-width:480px;margin:80px auto;text-align:center;color:#374151">` +
      `<h2>MyAssistant-Backlog</h2><p>Accès refusé pour ${who}.</p>` +
      `<p>Demande au propriétaire du backlog de t'ajouter aux lecteurs.</p></div>`
    ).setTitle('MyAssistant-Backlog');
  }
  const page = String(pageHtml)
    .replace('/*__CSS__*/', String(pageCss))
    .replace('/*__ACCESS__*/null', JSON.stringify({ role: access.role, canEdit: access.canEdit }))
    .replace('/*__JS__*/', String(pageJs));
  return HtmlService.createHtmlOutput(page)
    .setTitle('MyAssistant-Backlog')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/** Déclencheur temporel de la synchro Google Tasks (installé depuis les Réglages). */
export function onSyncGoogleTasks(): void {
  syncGoogleTasksTrigger();
}

export const api = {
  getActionsData(): ActionPayload[] {
    assertCanRead();
    return listActions();
  },
  createAction(payload: ActionPayload): ActionPayload {
    assertIsOwner();
    return createAction(payload);
  },
  updateAction(payload: ActionPayload): ActionPayload {
    assertIsOwner();
    return updateAction(payload);
  },
  deleteAction(id: string): { id: string; googleTask: 'deleted' | 'failed' | 'none' } {
    assertIsOwner();
    return deleteAction(id);
  },
  updateActionStatus(id: string, newStatus: string): { id: string; status: string; next?: ActionPayload } {
    assertIsOwner();
    return updateActionStatus(id, newStatus);
  },
  // --- DECISIONS (§7, D-014, D-022) --------------------------------------------
  getDecisionsData(): DecisionPayload[] {
    assertCanRead();
    return listDecisions();
  },
  /** Recherche déterministe par projet, statut et texte, sans IA ni index. */
  searchDecisions(query: DecisionQuery): DecisionPayload[] {
    assertCanRead();
    return searchDecisions(query);
  },
  createDecisionCandidate(input: DecisionInput): DecisionPayload {
    assertIsOwner();
    return createDecisionCandidate(input);
  },
  updateDecision(id: string, patch: Partial<DecisionEntry>): DecisionPayload {
    assertIsOwner();
    return updateDecision(id, patch);
  },
  confirmDecision(id: string): DecisionPayload {
    assertIsOwner();
    return confirmDecision(id);
  },
  supersedeDecision(supersededId: string, input: DecisionInput): DecisionPayload {
    assertIsOwner();
    return supersedeDecision(supersededId, input);
  },
  revokeDecision(id: string): DecisionPayload {
    assertIsOwner();
    return revokeDecision(id);
  },
  getDecisionRefData(): ReturnType<typeof listDecisionRefData> {
    assertCanRead();
    return listDecisionRefData();
  },
  /** Champ Owner : « @dia » cherche dans l'annuaire Google Workspace. */
  resolveOwnerEmails(): OwnerResolutionResult {
    assertIsOwner();
    return resolveOwnerEmails();
  },
  /** Tâches des classeurs planning du réglage « Plannings », pour relier une action (D-026). */
  getPlanningTasks(): PlanningWorkbook[] {
    assertCanRead();
    return listPlanningTasks();
  },
  searchPeople(query: string): DirectorySearch {
    assertIsOwner();
    return searchDirectory(query);
  },
  /** Réglages : l'ID de MyAssistant_Data (D-022), les plannings reliés (D-026) et les lecteurs (D-029). */
  getConfigFields(): ConfigFieldDescriptor[] {
    assertIsOwner();
    return CONFIG_FIELDS.filter(f => f.key === 'DATA_SPREADSHEET_ID' || f.key === 'PLANNING_SPREADSHEET_IDS' || f.key === 'BACKLOG_READERS');
  },
  getConfigValues(): Record<string, string> {
    assertIsOwner();
    return getConfigValues();
  },
  setConfigValues(values: Record<string, string>): Record<string, string> {
    assertIsOwner();
    setConfigValues(values);
    return getConfigValues();
  },
  installBacklog(): InstallResult {
    assertIsOwner();
    return installBacklog();
  },
  /** « Vérifier l'installation » : onglets présents, manquants ou incomplets dans MyAssistant_Data. */
  checkSetup(): SetupReport {
    assertIsOwner();
    return checkBacklogSetup();
  },
  // --- Google Tasks (D-023) ----------------------------------------------------
  syncGoogleTasks(): TasksSyncResult {
    assertIsOwner();
    return syncGoogleTasks();
  },
  getTasksAutoSync(): boolean {
    assertIsOwner();
    return isAutoSyncEnabled();
  },
  setTasksAutoSync(enabled: boolean): boolean {
    assertIsOwner();
    return setAutoSync(enabled);
  }
};
