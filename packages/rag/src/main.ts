/**
 * Point d'entrée du module `rag` (ARCHITECTURE.md §3.4, §5.1, §5.2).
 * Webapp de contrôle minimale (le script est standalone, il n'y a plus de
 * menu `onOpen` — voir §3.1) + déclencheurs temporels + API `api_*` pour
 * lancer les jobs à la demande depuis cette webapp.
 *
 * Toute fonction ici doit être répercutée dans le `footer` de build.mjs
 * (voir §3.4) — sinon "fonction introuvable" une fois collée dans
 * l'éditeur Apps Script.
 */

import { getConfig, JobRunner, JobHandler, JobResult, Logger_, CONFIG_FIELDS, getConfigValues, setConfigValues, ConfigFieldDescriptor, DriveIndex, Referentiel } from '@myassistant/core';
import { installMyAssistant, InstallResult } from './install';
import { enumerateScanFolderFiles, processDiscoveredFile, DiscoveredFile } from './discovery';
import { fetchAndIngestMailThreads, MailFetchResult } from './mail/fetch';
import { renderMarkdown, RenderResult } from './renderer';
import { estimateCorpusVolume, CorpusVolume } from './renderer/volume';
import {
  listCuratedSources,
  addCuratedSource,
  updateCuratedSourceAssignment,
  removeCuratedSource,
  importCuratedSourcesFromCsv,
  CuratedSource,
  CuratedSourceKind,
  CsvImportRowResult
} from './sources';
import { DRIVE_SCAN_JOB_NAME } from './jobs';
import { buildDocumentSummaries, DocumentSummary } from './documents';
import { buildThreadSummaries, ThreadSummary } from './threads';
import { getAutomationSettings, setAutomationSettings, AutomationSetting } from './automation';
import {
  listProjects, createProject, updateProject, ProjectInput,
  listGmailLabels, associateGmailLabel, createAndAssociateGmailLabel, removeGmailLabel,
  createProjectPlannerWorkbook, associateProjectPlannerWorkbook, removeProjectPlannerWorkbook
} from './admin';
import type { Project, Label } from '@myassistant/core';
import { importGmailLabelsAsClassificationLabels, GmailLabelImportResult } from './mail/labels';
import type { GmailLabelInfo } from './mail/labels';

// @ts-ignore -- loader "text" (esbuild), voir build.mjs
import controlPageHtml from './ui/index.html';
// @ts-ignore
import controlPageCss from './ui/styles.css';
// @ts-ignore
import controlPageJs from './ui/client.js';

const DRIVE_JOB_BATCH_SIZE = 20;
const DRIVE_JOB_MAX_RUNTIME_MS = 4.5 * 60 * 1000; // marge sous la limite de 6 min (§1)

function driveJobHandler(): JobHandler<DiscoveredFile> {
  return {
    name: DRIVE_SCAN_JOB_NAME,
    enumerate: enumerateScanFolderFiles,
    process: processDiscoveredFile,
    batchSize: DRIVE_JOB_BATCH_SIZE,
    maxRuntimeMs: DRIVE_JOB_MAX_RUNTIME_MS
  };
}

function operationalSpreadsheetId(): string {
  const config = getConfig();
  return config.ragSpreadsheetId || config.referentielSpreadsheetId;
}

export function doGet(): GoogleAppsScript.HTML.HtmlOutput {
  const page = String(controlPageHtml).replace('/*__CSS__*/', String(controlPageCss)).replace('/*__JS__*/', String(controlPageJs));
  return HtmlService.createHtmlOutput(page)
    .setTitle('MyAssistant-Admin')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

export function onScanDriveTrigger(): void {
  Logger_.runTrigger(operationalSpreadsheetId(), 'rag.onScanDriveTrigger', getConfig().notifyEmail, () => {
    const result = JobRunner.run(driveJobHandler());
    Logger_.info('rag.onScanDriveTrigger', `processed=${result.processed} failed=${result.failed} remaining=${result.remaining}`);
    if (result.quarantined.length > 0) {
      const reasons = result.quarantineReasons || {};
      const detail = result.quarantined.map(key => `${key}: ${reasons[key] || '(quarantined before reasons were recorded — clear quarantine and re-scan)'}`).join(' | ');
      Logger_.warn('rag.onScanDriveTrigger', `${result.quarantined.length} item(s) in quarantine`, detail);
    }
  });
}

export function onScanMailTrigger(): void {
  Logger_.runTrigger(operationalSpreadsheetId(), 'rag.onScanMailTrigger', getConfig().notifyEmail, () => {
    const result = fetchAndIngestMailThreads();
    Logger_.info(
      'rag.onScanMailTrigger',
      `threadsUpdated=${result.threadsUpdated} messagesIngested=${result.messagesIngested} promoted=${result.promoted} windowExits=${result.windowExits.length}`
    );
  });
}

export function onRenderMarkdownTrigger(): void {
  Logger_.runTrigger(operationalSpreadsheetId(), 'rag.onRenderMarkdownTrigger', getConfig().notifyEmail, () => {
    const result = renderMarkdown();
    Logger_.info(
      'rag.onRenderMarkdownTrigger',
      `filesWritten=${result.filesWritten.length} filesRetired=${result.filesRetired.length} estimatedTokens=${result.estimatedTokens} budgetUsedPercent=${result.budgetUsedPercent}`
    );
    // §6.2/§6.4 : une source écartée du corpus ne doit jamais passer inaperçue.
    if (result.indexOnlySources.length > 0) {
      Logger_.warn(
        'rag.onRenderMarkdownTrigger',
        `${result.indexOnlySources.length} source(s) en index seul — contenu non publié, au-delà du budget par source`,
        result.indexOnlySources.map(s => `${s.id} "${s.title}" (${s.tokens} tokens)`).join(' | ')
      );
    }
    if (result.cancelledProjectCodes.length > 0) {
      Logger_.warn(
        'rag.onRenderMarkdownTrigger',
        'Cancelled project corpora require manual removal from their Gems',
        result.cancelledProjectCodes.join(', ')
      );
    }
  });
}

export interface StatusPayload {
  driveCursor: string;
  driveQuarantine: string[];
  driveQuarantineReasons: Record<string, string>;
}

export interface DriveFolderChoice {
  id: string;
  name: string;
  url: string;
}

export interface DriveFolderListing {
  current: DriveFolderChoice;
  parentId: string | null;
  folders: DriveFolderChoice[];
  files: DriveFolderChoice[];
}

function listDriveFolders(parentId?: string, includeSpreadsheets = false): DriveFolderListing {
  const current = parentId ? DriveApp.getFolderById(parentId) : DriveApp.getRootFolder();
  const parents = current.getParents();
  const folders: DriveFolderChoice[] = [];
  const iterator = current.getFolders();
  while (iterator.hasNext()) {
    const folder = iterator.next();
    folders.push({ id: folder.getId(), name: folder.getName(), url: folder.getUrl() });
  }
  const files: DriveFolderChoice[] = [];
  if (includeSpreadsheets) {
    const fileIterator = current.getFilesByType(MimeType.GOOGLE_SHEETS);
    while (fileIterator.hasNext()) {
      const file = fileIterator.next();
      files.push({ id: file.getId(), name: file.getName(), url: file.getUrl() });
    }
    files.sort((a, b) => a.name.localeCompare(b.name));
  }
  folders.sort((a, b) => a.name.localeCompare(b.name));
  return {
    current: { id: current.getId(), name: current.getName() || 'Mon Drive', url: current.getUrl() },
    parentId: parents.hasNext() ? parents.next().getId() : null,
    folders,
    files
  };
}

function resolveDriveFiles(ids: string[]): DriveFolderChoice[] {
  return ids.map(id => {
    try {
      const file = DriveApp.getFileById(id);
      return { id, name: file.getName(), url: file.getUrl() };
    } catch (_) {
      return { id, name: id, url: '' };
    }
  });
}

function resolveDriveFolders(ids: string[]): DriveFolderChoice[] {
  return ids.map(id => {
    try {
      const folder = DriveApp.getFolderById(id);
      return { id, name: folder.getName(), url: folder.getUrl() };
    } catch (_) {
      return { id, name: id, url: '' };
    }
  });
}

export const api = {
  getStatus(): StatusPayload {
    const props = PropertiesService.getScriptProperties();
    return {
      driveCursor: props.getProperty(`job:${DRIVE_SCAN_JOB_NAME}:cursor`) || '0',
      driveQuarantine: JSON.parse(props.getProperty(`job:${DRIVE_SCAN_JOB_NAME}:quarantine`) || '[]'),
      driveQuarantineReasons: JSON.parse(props.getProperty(`job:${DRIVE_SCAN_JOB_NAME}:quarantine_reasons`) || '{}')
    };
  },
  triggerDriveScan(): JobResult {
    // flush : les échecs par item loggés par JobRunner (via Logger_) doivent
    // atteindre la feuille LOGS même hors trigger — sans quoi un scan lancé
    // depuis l'UI perdait ses messages d'erreur en fin d'exécution.
    try {
      return JobRunner.run(driveJobHandler());
    } finally {
      Logger_.flush(operationalSpreadsheetId());
    }
  },
  triggerMailScan(): MailFetchResult {
    return fetchAndIngestMailThreads();
  },
  triggerRenderMarkdown(): RenderResult {
    return renderMarkdown();
  },
  /**
   * Volume courant du corpus, SANS régénérer : une jauge ne doit pas
   * republier les fichiers Drive pour se lire (§6.4). Sûr à appeler à
   * l'ouverture de l'écran et après chaque scan.
   */
  getCorpusVolume(): CorpusVolume {
    return estimateCorpusVolume();
  },
  clearDriveQuarantine(): void {
    JobRunner.clearQuarantine(DRIVE_SCAN_JOB_NAME);
  },
  getConfigFields(): ConfigFieldDescriptor[] {
    return CONFIG_FIELDS.filter(f => f.modules.includes('rag'));
  },
  getConfigValues(): Record<string, string> {
    return getConfigValues();
  },
  setConfigValues(values: Record<string, string>): Record<string, string> {
    setConfigValues(values);
    const saved = getConfigValues();
    // Publie les IDs partagés pour que backlog/planner puissent les
    // découvrir sans copier/coller (voir DriveIndex.discoverSharedConfig,
    // ARCHITECTURE.md §3.8) — seulement une fois effectivement enregistrés
    // ici, jamais avant. installMyAssistant() (install/index.ts) publie
    // déjà ces deux IDs lui-même ; ce bloc ne fait que rejouer la même
    // publication quand l'utilisateur les modifie ensuite à la main.
    if (saved.REFERENTIEL_SPREADSHEET_ID && saved.INDEX_SPREADSHEET_ID) {
      DriveIndex.writeSharedConfig({
        referentielSpreadsheetId: saved.REFERENTIEL_SPREADSHEET_ID,
        indexSpreadsheetId: saved.INDEX_SPREADSHEET_ID
      });
    }
    return saved;
  },
  installMyAssistant(): InstallResult {
    return installMyAssistant();
  },
  listDriveFolders(parentId?: string, includeSpreadsheets = false): DriveFolderListing {
    return listDriveFolders(parentId, includeSpreadsheets);
  },
  resolveDriveFolders(ids: string[]): DriveFolderChoice[] {
    return resolveDriveFolders(ids);
  },
  resolveDriveFiles(ids: string[]): DriveFolderChoice[] {
    return resolveDriveFiles(ids);
  },
  getAutomationSettings(): AutomationSetting[] {
    return getAutomationSettings();
  },
  setAutomationSettings(values: Record<string, number>): AutomationSetting[] {
    return setAutomationSettings(values);
  },
  listCuratedSources(): CuratedSource[] {
    return listCuratedSources();
  },
  addCuratedSource(
    urlOrId: string,
    kind: CuratedSourceKind | undefined,
    projectCodes: string[],
    labelCodes?: string[]
  ): CuratedSource {
    return addCuratedSource(urlOrId, kind, projectCodes, labelCodes);
  },
  updateCuratedSourceAssignment(
    sourceIdOrShortcutId: string,
    kind: CuratedSourceKind,
    projectCodes: string[],
    labelCodes?: string[]
  ): CuratedSource {
    return updateCuratedSourceAssignment(sourceIdOrShortcutId, kind, projectCodes, labelCodes);
  },
  removeCuratedSource(sourceIdOrShortcutId: string): void {
    removeCuratedSource(sourceIdOrShortcutId);
  },
  importCuratedSourcesFromCsv(csvText: string): CsvImportRowResult[] {
    return importCuratedSourcesFromCsv(csvText);
  },
  getDocuments(): DocumentSummary[] {
    return buildDocumentSummaries();
  },
  listLabels(): Label[] {
    return Referentiel.labels();
  },
  importGmailLabels(): GmailLabelImportResult {
    return importGmailLabelsAsClassificationLabels();
  },
  getThreads(): ThreadSummary[] {
    return buildThreadSummaries();
  },
  listProjects(): Project[] {
    return listProjects();
  },
  createProject(input: ProjectInput): Project {
    const project = createProject(input);
    JobRunner.resetCursor(DRIVE_SCAN_JOB_NAME);
    return project;
  },
  updateProject(input: ProjectInput): Project {
    const project = updateProject(input);
    JobRunner.resetCursor(DRIVE_SCAN_JOB_NAME);
    return project;
  },
  listGmailLabels(): GmailLabelInfo[] {
    return listGmailLabels();
  },
  associateGmailLabel(code: string, label: GmailLabelInfo): Project {
    return associateGmailLabel(code, label);
  },
  createAndAssociateGmailLabel(code: string): Project {
    return createAndAssociateGmailLabel(code);
  },
  removeGmailLabel(code: string, labelId: string): Project {
    return removeGmailLabel(code, labelId);
  },
  createProjectPlannerWorkbook(code: string): Project {
    return createProjectPlannerWorkbook(code);
  },
  associateProjectPlannerWorkbook(code: string, urlOrId: string): Project {
    return associateProjectPlannerWorkbook(code, urlOrId);
  },
  removeProjectPlannerWorkbook(code: string): Project {
    return removeProjectPlannerWorkbook(code);
  },
  invalidateReferentielCache(): void {
    Referentiel.invalidateCache();
  }
};
