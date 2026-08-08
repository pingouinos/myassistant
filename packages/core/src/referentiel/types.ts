/**
 * Entités du référentiel partagé (ARCHITECTURE.md §4.3). Un classeur
 * unique `MYASSISTANT-REFERENCE`, une feuille par type ci-dessous. Toute entité
 * lue par plus d'un module vit ici, jamais dans le classeur d'un module
 * (règle d'or #3 : aucun libellé stocké dans une entité métier, uniquement
 * des codes résolus contre ces tables).
 */

import { Entity, Schema } from '../data';

// ---------------------------------------------------------------------------
// PROJETS (§4.3.1)
// ---------------------------------------------------------------------------

export interface Projet {
  code: string;
  libelle: string;
  perimetre: string;
  statut: string;
  pilote: string;
  dateDebut: string;
  dateFin: string;
  /** ID du label Gmail — jamais son nom, qui peut être renommé sans casser le rattachement (règle d'or #4). */
  gmailLabelId: string;
  gmailLabelName: string;
}

export const PROJETS_SHEET_NAME = 'PROJETS';
export const PROJETS_SCHEMA: Record<keyof Projet, { column: string; type: 'string' }> = {
  code: { column: 'code', type: 'string' },
  libelle: { column: 'libelle', type: 'string' },
  perimetre: { column: 'perimetre', type: 'string' },
  statut: { column: 'statut', type: 'string' },
  pilote: { column: 'pilote', type: 'string' },
  dateDebut: { column: 'dateDebut', type: 'string' },
  dateFin: { column: 'dateFin', type: 'string' },
  gmailLabelId: { column: 'gmailLabelId', type: 'string' },
  gmailLabelName: { column: 'gmailLabelName', type: 'string' }
};

// ---------------------------------------------------------------------------
// THEMES / SOUS_THEMES (§4.3, classification niveaux 1 et 2)
// ---------------------------------------------------------------------------

export interface Theme {
  code: string;
  libelle: string;
}

export const THEMES_SHEET_NAME = 'THEMES';
export const THEMES_SCHEMA: Record<keyof Theme, { column: string; type: 'string' }> = {
  code: { column: 'code', type: 'string' },
  libelle: { column: 'libelle', type: 'string' }
};

export interface SousTheme {
  code: string;
  libelle: string;
  themeCode: string;
}

export const SOUS_THEMES_SHEET_NAME = 'SOUS_THEMES';
export const SOUS_THEMES_SCHEMA: Record<keyof SousTheme, { column: string; type: 'string' }> = {
  code: { column: 'code', type: 'string' },
  libelle: { column: 'libelle', type: 'string' },
  themeCode: { column: 'themeCode', type: 'string' }
};

// ---------------------------------------------------------------------------
// LOGICIELS
// ---------------------------------------------------------------------------

export type RoleLogiciel = 'source' | 'cible' | 'peripherique';

export interface Logiciel {
  code: string;
  libelle: string;
  editeur: string;
  role: RoleLogiciel;
  statutMigration: string;
}

export const LOGICIELS_SHEET_NAME = 'LOGICIELS';
export const LOGICIELS_SCHEMA: Record<keyof Logiciel, { column: string; type: 'string' }> = {
  code: { column: 'code', type: 'string' },
  libelle: { column: 'libelle', type: 'string' },
  editeur: { column: 'editeur', type: 'string' },
  role: { column: 'role', type: 'string' },
  statutMigration: { column: 'statutMigration', type: 'string' }
};

// ---------------------------------------------------------------------------
// PERSONNES
// ---------------------------------------------------------------------------

export interface Personne {
  code: string;
  nom: string;
  email: string;
  entite: string;
  role: string;
}

export const PERSONNES_SHEET_NAME = 'PERSONNES';
export const PERSONNES_SCHEMA: Record<keyof Personne, { column: string; type: 'string' }> = {
  code: { column: 'code', type: 'string' },
  nom: { column: 'nom', type: 'string' },
  email: { column: 'email', type: 'string' },
  entite: { column: 'entite', type: 'string' },
  role: { column: 'role', type: 'string' }
};

// ---------------------------------------------------------------------------
// STATUTS — machines à états par domaine
// ---------------------------------------------------------------------------

export type Domaine = 'document' | 'thread' | 'action' | 'decision' | 'risque' | 'tache';

export interface Statut {
  code: string;
  domaine: Domaine;
  libelle: string;
  ordre: number;
}

export const STATUTS_SHEET_NAME = 'STATUTS';
export const STATUTS_SCHEMA: { code: { column: string; type: 'string' }; domaine: { column: string; type: 'string' }; libelle: { column: string; type: 'string' }; ordre: { column: string; type: 'number' } } = {
  code: { column: 'code', type: 'string' },
  domaine: { column: 'domaine', type: 'string' },
  libelle: { column: 'libelle', type: 'string' },
  ordre: { column: 'ordre', type: 'number' }
};

// ---------------------------------------------------------------------------
// TYPES_DOC
// ---------------------------------------------------------------------------

export interface TypeDoc {
  code: string;
  libelle: string;
  mimeTypes: string[];
  extracteur: string;
}

export const TYPES_DOC_SHEET_NAME = 'TYPES_DOC';
export const TYPES_DOC_SCHEMA: { code: { column: string; type: 'string' }; libelle: { column: string; type: 'string' }; mimeTypes: { column: string; type: 'stringArray' }; extracteur: { column: string; type: 'string' } } = {
  code: { column: 'code', type: 'string' },
  libelle: { column: 'libelle', type: 'string' },
  mimeTypes: { column: 'mimeTypes', type: 'stringArray' },
  extracteur: { column: 'extracteur', type: 'string' }
};

// ---------------------------------------------------------------------------
// DOCUMENTS (§4.3.2) — le registre vit ici, pas dans le classeur de rag.
// ---------------------------------------------------------------------------

export type StatutDocument = 'actif' | 'obsolete' | 'superseded';
export type Confidentialite = 'normal' | 'restreint';

export interface DocumentEntry extends Entity {
  driveId: string;
  url: string;
  titre: string;
  mimeType: string;
  typeCode: string;
  projetCode: string;
  themes: string[];
  sousThemes: string[];
  logiciels: string[];
  dateDocument: string;
  auteur: string;
  contentHash: string;
  dateScan: string;
  statutScan: string;
  statutDocument: StatutDocument;
  remplacePar: string;
  confidentialite: Confidentialite;
  inscriptible: boolean;
}

export interface DocFiltre {
  projetCode?: string;
  typeCode?: string;
  confidentialite?: Confidentialite;
  statutDocument?: StatutDocument;
}

export const DOCUMENTS_SHEET_NAME = 'DOCUMENTS';
export const DOCUMENTS_SCHEMA: Schema<DocumentEntry> = {
  id: { column: 'id', type: 'string' },
  driveId: { column: 'driveId', type: 'string' },
  url: { column: 'url', type: 'string' },
  titre: { column: 'titre', type: 'string' },
  mimeType: { column: 'mimeType', type: 'string' },
  typeCode: { column: 'typeCode', type: 'string' },
  projetCode: { column: 'projetCode', type: 'string' },
  themes: { column: 'themes', type: 'stringArray' },
  sousThemes: { column: 'sousThemes', type: 'stringArray' },
  logiciels: { column: 'logiciels', type: 'stringArray' },
  dateDocument: { column: 'dateDocument', type: 'string' },
  auteur: { column: 'auteur', type: 'string' },
  contentHash: { column: 'contentHash', type: 'string' },
  dateScan: { column: 'dateScan', type: 'string' },
  statutScan: { column: 'statutScan', type: 'string' },
  statutDocument: { column: 'statutDocument', type: 'string' },
  remplacePar: { column: 'remplacePar', type: 'string' },
  confidentialite: { column: 'confidentialite', type: 'string' },
  inscriptible: { column: 'inscriptible', type: 'boolean' },
  createdAt: { column: 'createdAt', type: 'date' },
  updatedAt: { column: 'updatedAt', type: 'date' },
  status: { column: 'status', type: 'string' }
};

// ---------------------------------------------------------------------------
// REUNIONS (§4.3.3) — une note de réunion est un document ; une réunion n'en est pas un.
// ---------------------------------------------------------------------------

export interface ReunionEntry extends Entity {
  docId: string;
  serie: string;
  date: string;
  participants: string[];
  projetCode: string;
  eventId: string;
}

export const REUNIONS_SHEET_NAME = 'REUNIONS';
export const REUNIONS_SCHEMA: Schema<ReunionEntry> = {
  id: { column: 'id', type: 'string' },
  docId: { column: 'docId', type: 'string' },
  serie: { column: 'serie', type: 'string' },
  date: { column: 'date', type: 'string' },
  participants: { column: 'participants', type: 'stringArray' },
  projetCode: { column: 'projetCode', type: 'string' },
  eventId: { column: 'eventId', type: 'string' },
  createdAt: { column: 'createdAt', type: 'date' },
  updatedAt: { column: 'updatedAt', type: 'date' },
  status: { column: 'status', type: 'string' }
};

// ---------------------------------------------------------------------------
// THREADS (§4.3.4) — l'unité d'ingestion Gmail, jamais le message isolé.
// ---------------------------------------------------------------------------

export type RegimeMail = 'fenetre' | 'permanent';

export interface ThreadEntry extends Entity {
  gmailThreadId: string;
  sujet: string;
  /** Une phrase — sans elle, INDEX.md est illisible (§4.3.4). */
  resume: string;
  projetCode: string;
  themes: string[];
  sousThemes: string[];
  logiciels: string[];
  /** Codes PERSONNES ; non résolus conservés en champ libre (préfixés "?" par le classifieur, voir rag/mail). */
  participants: string[];
  dateDebut: string;
  dateDernierMessage: string;
  nbMessages: number;
  dernierHistoryId: string;
  contentFileId: string;
  regime: RegimeMail;
  /** Défaut 'restreint' — l'inverse du régime des documents (§5.2.2). */
  confidentialite: Confidentialite;
  statutScan: string;
  dateScan: string;
}

export interface ThreadFiltre {
  projetCode?: string;
  regime?: RegimeMail;
  confidentialite?: Confidentialite;
}

export const THREADS_SHEET_NAME = 'THREADS';
export const THREADS_SCHEMA: Schema<ThreadEntry> = {
  id: { column: 'id', type: 'string' },
  gmailThreadId: { column: 'gmailThreadId', type: 'string' },
  sujet: { column: 'sujet', type: 'string' },
  resume: { column: 'resume', type: 'string' },
  projetCode: { column: 'projetCode', type: 'string' },
  themes: { column: 'themes', type: 'stringArray' },
  sousThemes: { column: 'sousThemes', type: 'stringArray' },
  logiciels: { column: 'logiciels', type: 'stringArray' },
  participants: { column: 'participants', type: 'stringArray' },
  dateDebut: { column: 'dateDebut', type: 'string' },
  dateDernierMessage: { column: 'dateDernierMessage', type: 'string' },
  nbMessages: { column: 'nbMessages', type: 'number' },
  dernierHistoryId: { column: 'dernierHistoryId', type: 'string' },
  contentFileId: { column: 'contentFileId', type: 'string' },
  regime: { column: 'regime', type: 'string' },
  confidentialite: { column: 'confidentialite', type: 'string' },
  statutScan: { column: 'statutScan', type: 'string' },
  dateScan: { column: 'dateScan', type: 'string' },
  createdAt: { column: 'createdAt', type: 'date' },
  updatedAt: { column: 'updatedAt', type: 'date' },
  status: { column: 'status', type: 'string' }
};

// ---------------------------------------------------------------------------
// MAILS (§4.3.5) — curseur d'incrémental, aucun corps de message en cellule.
// ---------------------------------------------------------------------------

export interface MailEntry extends Entity {
  threadId: string;
  gmailMessageId: string;
  expediteur: string;
  date: string;
  hasAttachments: boolean;
  dateExtraction: string;
}

export const MAILS_SHEET_NAME = 'MAILS';
export const MAILS_SCHEMA: Schema<MailEntry> = {
  id: { column: 'id', type: 'string' },
  threadId: { column: 'threadId', type: 'string' },
  gmailMessageId: { column: 'gmailMessageId', type: 'string' },
  expediteur: { column: 'expediteur', type: 'string' },
  date: { column: 'date', type: 'string' },
  hasAttachments: { column: 'hasAttachments', type: 'boolean' },
  dateExtraction: { column: 'dateExtraction', type: 'string' },
  createdAt: { column: 'createdAt', type: 'date' },
  updatedAt: { column: 'updatedAt', type: 'date' },
  status: { column: 'status', type: 'string' }
};

// ---------------------------------------------------------------------------
// REGLES_CLASSIFICATION — pré-classification par regex, avant validation humaine.
// ---------------------------------------------------------------------------

export type ChampClassification = 'projetCode' | 'themes' | 'sousThemes' | 'logiciels';

export interface RegleClassification {
  id: string;
  pattern: string;
  champ: ChampClassification;
  valeur: string;
  actif: boolean;
}

export const REGLES_CLASSIFICATION_SHEET_NAME = 'REGLES_CLASSIFICATION';
export const REGLES_CLASSIFICATION_SCHEMA: Record<keyof RegleClassification, { column: string; type: 'string' | 'boolean' }> = {
  id: { column: 'id', type: 'string' },
  pattern: { column: 'pattern', type: 'string' },
  champ: { column: 'champ', type: 'string' },
  valeur: { column: 'valeur', type: 'string' },
  actif: { column: 'actif', type: 'boolean' }
};

// ---------------------------------------------------------------------------
// REGLES_NETTOYAGE (§5.2.3) — motifs de coupure des mails, ajustables sans déploiement.
// ---------------------------------------------------------------------------

export type TypeNettoyage = 'citation' | 'signature' | 'mention_legale';

export interface RegleNettoyage {
  type: TypeNettoyage;
  pattern: string;
  actif: boolean;
  commentaire: string;
}

export const REGLES_NETTOYAGE_SHEET_NAME = 'REGLES_NETTOYAGE';
export const REGLES_NETTOYAGE_SCHEMA: Record<keyof RegleNettoyage, { column: string; type: 'string' | 'boolean' }> = {
  type: { column: 'type', type: 'string' },
  pattern: { column: 'pattern', type: 'string' },
  actif: { column: 'actif', type: 'boolean' },
  commentaire: { column: 'commentaire', type: 'string' }
};
