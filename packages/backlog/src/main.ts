/**
 * Point d'entrée du module `backlog` (ARCHITECTURE.md §3.4, §5.3).
 * Toute fonction ici doit être répercutée dans le `footer` de build.mjs.
 */

import { listActions, createAction, updateAction, updateActionStatus, ActionPayload } from './service';
import {
  listDecisions,
  searchDecisions,
  createDecisionCandidate,
  updateDecision,
  confirmDecision,
  supersedeDecision,
  revokeDecision,
  linkDecisionEvidence,
  setDecisionLabels,
  listDecisionSources,
  listDecisionRefData,
  DecisionSource,
  listRaid,
  createRaid,
  updateRaid,
  DecisionPayload,
  DecisionInput,
  DecisionQuery,
  RaidInput
} from './service/decisions';
import { DecisionEntry, RaidEntry, Relation } from '@myassistant/core';
import { syncMeetingNotesTrigger } from './sync';
import { installBacklog, InstallResult, checkBacklogSetup, SetupReport } from './install';
import { CONFIG_FIELDS, getConfigValues, setConfigValues, ConfigFieldDescriptor, parseDriveFileId } from '@myassistant/core';
import { importLegacyActions, LegacyImportResult } from './service/legacy-import';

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
  // --- DECISIONS (§7, D-014) — backlog est le seul écrivain -----------------
  getDecisionsData(): DecisionPayload[] {
    return listDecisions();
  },
  /** Recherche déterministe par facettes + texte, sans IA ni index (§6.5). */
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
  linkDecisionEvidence(id: string, targetId: string, relation: Relation): DecisionPayload {
    return linkDecisionEvidence(id, targetId, relation);
  },
  setDecisionLabels(id: string, labelCodes: string[]): string[] {
    return setDecisionLabels(id, labelCodes);
  },
  /** File de travail : les fils promus `permanent` sans décision rattachée (§5.2.1). */
  getDecisionSources(): DecisionSource[] {
    return listDecisionSources();
  },
  getDecisionRefData(): { projects: Array<{ code: string; label: string }>; labels: Array<{ code: string; label: string }> } {
    return listDecisionRefData();
  },
  getRaidData(): RaidEntry[] {
    return listRaid();
  },
  createRaid(input: RaidInput): RaidEntry {
    return createRaid(input);
  },
  updateRaid(id: string, patch: Partial<RaidEntry>): RaidEntry {
    return updateRaid(id, patch);
  },
  /**
   * Réglages réduits à l'essentiel (D-020) : l'ID MyAssistant_Data et
   * l'e-mail d'alerte. Les anciens IDs (référentiel, index, backlog) ne
   * sont plus affichés mais restent en place : l'installation s'en sert
   * comme source de recopie, et l'Index garde actives les fonctions
   * alimentées par rag.
   */
  getConfigFields(): ConfigFieldDescriptor[] {
    const visible = ['DATA_SPREADSHEET_ID', 'NOTIFY_EMAIL'];
    return CONFIG_FIELDS.filter(f => visible.indexOf(f.key) !== -1);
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
  /** « Vérifier l'installation » : onglets présents, manquants ou incomplets dans MyAssistant_Data (D-020). */
  checkSetup(): SetupReport {
    return checkBacklogSetup();
  },
  /** Importe les actions d'un ancien classeur backlog (URL ou ID collé) dans ACTIONS — idempotent, source jamais modifiée. */
  importLegacyActions(urlOrId: string): LegacyImportResult {
    const id = parseDriveFileId(urlOrId);
    if (!id) throw new Error(`Impossible de lire un ID de classeur dans « ${urlOrId} ».`);
    return importLegacyActions(id);
  }
};
