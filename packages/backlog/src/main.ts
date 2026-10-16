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
import { CurrentUser, DirectorySearch, currentUser, searchDirectory } from './service/people';
import { listPlanningTasks, PlanningWorkbook } from './service/planning';

export function doGet(): GoogleAppsScript.HTML.HtmlOutput {
  const page = String(pageHtml).replace('/*__CSS__*/', String(pageCss)).replace('/*__JS__*/', String(pageJs));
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
    return listActions();
  },
  createAction(payload: ActionPayload): ActionPayload {
    return createAction(payload);
  },
  updateAction(payload: ActionPayload): ActionPayload {
    return updateAction(payload);
  },
  deleteAction(id: string): { id: string; googleTask: 'deleted' | 'failed' | 'none' } {
    return deleteAction(id);
  },
  updateActionStatus(id: string, newStatus: string): { id: string; status: string; next?: ActionPayload } {
    return updateActionStatus(id, newStatus);
  },
  // --- DECISIONS (§7, D-014, D-022) --------------------------------------------
  getDecisionsData(): DecisionPayload[] {
    return listDecisions();
  },
  /** Recherche déterministe par projet, statut et texte, sans IA ni index. */
  searchDecisions(query: DecisionQuery): DecisionPayload[] {
    return searchDecisions(query);
  },
  createDecisionCandidate(input: DecisionInput): DecisionPayload {
    return createDecisionCandidate(input);
  },
  updateDecision(id: string, patch: Partial<DecisionEntry>): DecisionPayload {
    return updateDecision(id, patch);
  },
  confirmDecision(id: string): DecisionPayload {
    return confirmDecision(id);
  },
  supersedeDecision(supersededId: string, input: DecisionInput): DecisionPayload {
    return supersedeDecision(supersededId, input);
  },
  revokeDecision(id: string): DecisionPayload {
    return revokeDecision(id);
  },
  getDecisionRefData(): ReturnType<typeof listDecisionRefData> {
    return listDecisionRefData();
  },
  /** Champ Owner : « @dia » cherche dans l'annuaire Google Workspace. */
  resolveOwnerEmails(): OwnerResolutionResult {
    return resolveOwnerEmails();
  },
  /** Tâches des classeurs planning du réglage « Plannings », pour relier une action (D-026). */
  getPlanningTasks(): PlanningWorkbook[] {
    return listPlanningTasks();
  },
  searchPeople(query: string): DirectorySearch {
    return searchDirectory(query);
  },
  /** Pastille de l'en-tête : nom, email et photo de l'utilisateur connecté. */
  getCurrentUser(): CurrentUser {
    return currentUser();
  },
  /** Un seul réglage (D-022) : l'ID de MyAssistant_Data, le seul classeur que backlog lit. */
  getConfigFields(): ConfigFieldDescriptor[] {
    return CONFIG_FIELDS.filter(f => f.key === 'DATA_SPREADSHEET_ID' || f.key === 'PLANNING_SPREADSHEET_IDS');
  },
  getConfigValues(): Record<string, string> {
    return getConfigValues();
  },
  setConfigValues(values: Record<string, string>): Record<string, string> {
    setConfigValues(values);
    return getConfigValues();
  },
  installBacklog(): InstallResult {
    return installBacklog();
  },
  /** « Vérifier l'installation » : onglets présents, manquants ou incomplets dans MyAssistant_Data. */
  checkSetup(): SetupReport {
    return checkBacklogSetup();
  },
  // --- Google Tasks (D-023) ----------------------------------------------------
  syncGoogleTasks(): TasksSyncResult {
    return syncGoogleTasks();
  },
  getTasksAutoSync(): boolean {
    return isAutoSyncEnabled();
  },
  setTasksAutoSync(enabled: boolean): boolean {
    return setAutoSync(enabled);
  }
};
