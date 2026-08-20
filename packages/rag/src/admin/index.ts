/**
 * Administration des projets (issue #9) — CRUD sur la table `PROJECTS` du
 * référentiel partagé, exposé par la webapp de contrôle plutôt qu'à la main
 * dans la Sheet ou via `scripts/seed-referentiel.mjs` (qui exigent un poste
 * avec Node + un Client ID OAuth, hors de portée d'un poste d'entreprise
 * verrouillé).
 *
 * Ce module ne fait que valider et déléguer à `core/referentiel` — il
 * n'ouvre jamais de classeur lui-même (règle d'or #2). Les automatismes
 * associés au projet (classeur planner dédié, label Gmail, jalons) viendront
 * s'ajouter ici, chacun optionnel et indépendant : un projet reste valide
 * sans aucun d'eux.
 */

import {
  Referentiel,
  Project,
  ProjectStatus,
  PROJECT_STATUS_VALUES,
  isValidProjectStatus,
  ValidationError,
  getConfig,
  ensurePlannerWorkbook,
  parseDriveFileId,
  DriveIndex
} from '@myassistant/core';
import { listUserGmailLabels, createProjectGmailLabel, GmailLabelInfo } from '../mail/labels';

/** Code projet : majuscules/chiffres/underscore — c'est une clé étrangère lisible (référencée par DOCUMENTS, THREADS, ACTIONS...), pas un libellé. */
const CODE_PATTERN = /^[A-Z0-9_]{2,40}$/;

export interface ProjectInput {
  code: string;
  label?: string;
  scope?: string;
  projectStatus?: string;
  startDate?: string;
  endDate?: string;
}

type ProjectPatch = Omit<Partial<Project>, 'projectStatus'> & { projectStatus?: ProjectStatus };

export function listProjects(): Project[] {
  return Referentiel.projects();
}

/** Création : refuse un code déjà pris, pour ne pas écraser silencieusement un projet existant depuis un écran de création. */
export function createProject(input: ProjectInput): Project {
  const code = normalizeCode(input.code);
  if (Referentiel.projects().some(p => p.code === code)) {
    throw new ValidationError(`Project code "${code}" already exists.`);
  }
  return Referentiel.upsertProject({ ...sanitizeProjectInput(input, 'in_progress'), code });
}

/** Mise à jour : le code identifie la ligne, il n'est jamais modifiable (des entités d'autres modules le référencent déjà). */
export function updateProject(input: ProjectInput): Project {
  const code = normalizeCode(input.code);
  if (!Referentiel.projects().some(p => p.code === code)) {
    throw new ValidationError(`Unknown project code "${code}".`);
  }
  return Referentiel.upsertProject({ ...sanitizeProjectInput(input), code });
}

function normalizeCode(raw: string): string {
  const code = String(raw || '').trim().toUpperCase();
  if (!CODE_PATTERN.test(code)) {
    throw new ValidationError(`Invalid project code "${raw}" — use 2 to 40 characters among A-Z, 0-9 and underscore.`);
  }
  return code;
}

function normalizeProjectStatus(raw: string): ProjectStatus {
  const status = String(raw).trim();
  if (!isValidProjectStatus(status)) {
    throw new ValidationError(
      `Invalid project status "${raw}" — expected one of: ${PROJECT_STATUS_VALUES.join(', ')}.`
    );
  }
  return status;
}

/**
 * N'expose que les champs d'identité : les champs d'association
 * (spreadsheetId, gmailLabelIds, milestonesSpreadsheetId...) sont écrits
 * par leurs propres flux, jamais par ce formulaire. Le défaut n'est fourni
 * que par createProject ; une mise à jour partielle sans statut préserve la
 * valeur existante, tandis qu'une valeur explicite vide/inconnue est rejetée.
 */
export function sanitizeProjectInput(input: ProjectInput, defaultStatus?: ProjectStatus): ProjectPatch {
  const patch: ProjectPatch = {};
  if (input.label !== undefined) patch.label = String(input.label).trim();
  if (input.scope !== undefined) patch.scope = String(input.scope).trim();
  if (input.projectStatus !== undefined) patch.projectStatus = normalizeProjectStatus(input.projectStatus);
  else if (defaultStatus !== undefined) patch.projectStatus = defaultStatus;
  if (input.startDate !== undefined) patch.startDate = String(input.startDate).trim();
  if (input.endDate !== undefined) patch.endDate = String(input.endDate).trim();
  return patch;
}

// ---------------------------------------------------------------------------
// Association label(s) Gmail (issue #9, étape 2 du parcours "empaqueter un
// projet") — un projet peut avoir plusieurs labels associés (ex: le label
// `PLM/{code}` géré par convention, plus un label préexistant repris tel
// quel) : ces fonctions ajoutent/retirent un ID de la liste, elles ne la
// remplacent jamais entièrement. Le label Gmail existe toujours
// indépendamment de ce qu'on en fait ici : associer/dissocier ne crée ni ne
// supprime jamais le label lui-même, sauf le cas explicite de "créer un
// nouveau label".
// ---------------------------------------------------------------------------

export function listGmailLabels(): GmailLabelInfo[] {
  return listUserGmailLabels();
}

function requireProject(code: string): Project {
  const project = Referentiel.projects().find(p => p.code === normalizeCode(code));
  if (!project) throw new ValidationError(`Unknown project code "${code}".`);
  return project;
}

function addGmailLabel(project: Project, label: GmailLabelInfo): Project {
  if (project.gmailLabelIds.includes(label.id)) return project;
  return Referentiel.upsertProject({
    code: project.code,
    gmailLabelIds: project.gmailLabelIds.concat(label.id),
    gmailLabelNames: project.gmailLabelNames.concat(label.name)
  });
}

export function associateGmailLabel(code: string, label: GmailLabelInfo): Project {
  return addGmailLabel(requireProject(code), label);
}

export function createAndAssociateGmailLabel(code: string): Project {
  const project = requireProject(code);
  const label = createProjectGmailLabel(project.code, getConfig().mailLabelPrefix || 'PLM/');
  return addGmailLabel(project, label);
}

/** Dissocie ce label précisément (un projet peut en avoir d'autres) sans jamais le supprimer lui-même (même principe que les labels orphelins de scripts/sync-gmail-labels.mjs — jamais détruits). */
export function removeGmailLabel(code: string, labelId: string): Project {
  const project = requireProject(code);
  const index = project.gmailLabelIds.indexOf(labelId);
  if (index === -1) return project;
  const gmailLabelIds = project.gmailLabelIds.slice();
  const gmailLabelNames = project.gmailLabelNames.slice();
  gmailLabelIds.splice(index, 1);
  gmailLabelNames.splice(index, 1);
  return Referentiel.upsertProject({ code: project.code, gmailLabelIds, gmailLabelNames });
}

// ---------------------------------------------------------------------------
// Classeur planner dédié (issue #9, étape 3 du parcours "empaqueter un
// projet") — `ensurePlannerWorkbook` (core/planner-workbook, étape 1 du
// séquencement) fait tout le travail Drive/Sheets ; ce module se contente
// de résoudre le dossier Planner/ publié par l'installation de rag
// (DriveIndex.discoverSharedConfig, ARCHITECTURE.md §3.8) et d'écrire l'ID
// obtenu sur PROJECTS.spreadsheetId.
// ---------------------------------------------------------------------------

function plannerWorkbookTitle(code: string): string {
  return `MyAssistant_Planner_${code}`;
}

function plannerFolderId(): string | undefined {
  const shared = DriveIndex.discoverSharedConfig();
  return shared && shared.plannerFolderId ? shared.plannerFolderId : undefined;
}

/** Crée un nouveau classeur Tasks/Resources vide dans Planner/ et l'associe — retrouve un classeur du même nom déjà présent dans ce dossier plutôt que d'en recréer un doublon (voir ensureWorkbook, core/data). */
export function createProjectPlannerWorkbook(code: string): Project {
  const project = requireProject(code);
  const spreadsheetId = ensurePlannerWorkbook('', plannerWorkbookTitle(project.code), plannerFolderId());
  return Referentiel.upsertProject({ code: project.code, spreadsheetId });
}

/** Associe un classeur déjà existant (URL Drive ou ID collé) — complète les onglets Tasks/Resources manquants sans jamais toucher au contenu déjà présent (ensureWorkbook n'écrase que la ligne 1 d'un onglet vide). */
export function associateProjectPlannerWorkbook(code: string, urlOrId: string): Project {
  const project = requireProject(code);
  const id = parseDriveFileId(urlOrId);
  if (!id) throw new ValidationError(`Could not read a spreadsheet ID from "${urlOrId}".`);
  const spreadsheetId = ensurePlannerWorkbook(id, plannerWorkbookTitle(project.code), plannerFolderId());
  return Referentiel.upsertProject({ code: project.code, spreadsheetId });
}

/** Dissocie sans jamais supprimer le classeur lui-même (même principe que removeGmailLabel ci-dessus). */
export function removeProjectPlannerWorkbook(code: string): Project {
  const project = requireProject(code);
  return Referentiel.upsertProject({ code: project.code, spreadsheetId: '' });
}
