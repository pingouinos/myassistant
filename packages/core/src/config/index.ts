/**
 * Accesseur typé aux ScriptProperties (ARCHITECTURE.md §4.1). Zéro
 * identifiant en dur dans le code : tout passe par ici (règle d'or #1).
 *
 * `ScriptProperties` étant cloisonnées par projet Apps Script (§4.4), CE
 * fichier tourne dans les trois modules mais chacun ne renseigne que les
 * clés qui le concernent.
 *
 * `getConfig()` ne lève **jamais** d'erreur par elle-même : elle retourne
 * ce qui est configuré, chaîne vide sinon (comme le fait déjà
 * `plannerSpreadsheetId`/`ragSpreadsheetId`/etc.) — chaque champ est
 * validé par celui qui en a réellement besoin, à l'usage (voir
 * `core/referentiel`'s `referentielId()`, qui lève `ReferentielError` au
 * premier accès réel au référentiel, pas avant). Ce choix (plutôt qu'une
 * validation éagère de type `REQUIRED_KEYS`) est ce qui permet à
 * `planner` d'appeler `getConfig()` juste pour lire `plannerSpreadsheetId`
 * sans être bloqué par l'absence de `REFERENTIEL_SPREADSHEET_ID` — un
 * module doit rester déployable et fonctionnel indépendamment (§9).
 *
 * Un seul jeu de propriétés par projet (D-021) : l'isolation test/prod
 * vient de ce que le déploiement de test et le déploiement réel sont deux
 * projets Apps Script distincts, sur deux comptes Google distincts (D-011),
 * pas d'un interrupteur dans le même projet. Les anciennes clés `DEV_*`
 * restent lues en repli tant qu'aucune clé sans préfixe n'existe, pour
 * qu'un projet de test configuré avant ce changement continue de marcher.
 */

import { DriveIndex, SHARED_CONFIG_FILENAME } from '../drive';

export interface AppConfig {
  /**
   * Classeur unique `MyAssistant_Data` (DECISIONS.md D-020) : référentiel,
   * ACTIONS, DECISIONS, RAID, LINKS et ENTITY_LABELS de backlog. Renseigné,
   * il prime sur `referentielSpreadsheetId` (tables de référence) et sur
   * `indexSpreadsheetId` (registres de pilotage) — voir core/referentiel.
   * Vide, chaque module garde l'ancien découpage en trois classeurs.
   */
  dataSpreadsheetId: string;
  referentielSpreadsheetId: string;
  /**
   * Classeur partagé `MyAssistant_Index` (§4.3bis) — les registres générés
   * par un scan (`DOCUMENTS`, `MEETINGS`, `THREADS`, `EMAILS`, `LINKS`),
   * séparés du référentiel proprement dit (config curatée à la main :
   * `PROJECTS`, `THEMES`...). Même raison d'être que `referentielSpreadsheetId`
   * (lu par plus d'un module) mais une nature d'écriture opposée — jamais
   * édité à la main, grossit à chaque scan. Requis dès qu'un module lit ou
   * écrit l'une de ces feuilles (`referentielId`-style : échoue bruyamment
   * si absent, jamais de repli silencieux sur le référentiel).
   */
  indexSpreadsheetId: string;
  ragSpreadsheetId: string;
  backlogSpreadsheetId: string;
  plannerSpreadsheetId: string;
  /** Classeurs planning (feuille Tasks) dont backlog propose les tâches à relier aux actions (D-026). */
  planningSpreadsheetIds: string[];
  /** Lecteurs de backlog (adresses, ou « @domaine » pour tout un domaine) : consultation seule. */
  backlogReaders: string[];
  markdownFolderId: string;
  /**
   * Dossier Drive où `rag` dépose le texte extrait/nettoyé (§6.2 "contenu
   * intégral") de chaque fil Gmail (`THREADS.contentFileId`) et de chaque
   * document scanné (`DOCUMENTS.contentFileId`) — jamais en cellule (règle
   * d'or #15), `renderer/index.ts` se contente d'en relire le contenu.
   * Optionnel : vide, les Markdown générés n'embarquent alors qu'un lien
   * vers le fichier Drive original, sans son contenu.
   */
  contentFolderId: string;
  scanFolderIds: string[];
  /**
   * Un des `scanFolderIds`, désigné comme LE dossier des notes de réunion
   * (§4.1 : "le dossier des notes doit être un dossier explicite de
   * scanFolderIds" ; §5.1 : le raccourci de série y est déposé). Absent de
   * la liste du §4.1 mais nécessaire pour que la découverte sache assigner
   * `typeCode = NOTE_REUNION` sans deviner sur le nom du fichier — voir
   * discovery/index.ts. Optionnel : vide, aucun fichier n'est reconnu
   * comme note de réunion (backlog n'aura simplement rien à lire).
   */
  meetingNotesFolderId: string;
  /**
   * Dossier Drive dédié aux raccourcis vers des documents ailleurs sur
   * Drive (§5.1 : "Parade retenue : un raccourci...", généralisée ici à
   * toute source curée) — balayé comme les autres, voir discovery/index.ts.
   * Gérable depuis le panneau "Sources individuelles" de l'onglet
   * Documents de rag (packages/rag/src/sources/index.ts). Optionnel :
   * vide, pas de curation par raccourcis.
   */
  curatedFolderId: string;
  mailWindowDays: number;
  /**
   * Nombre de messages les plus récents repris par fil dans le contenu
   * publié (§5.2). Défaut 3 — un fil de 40 messages n'apporte pas 40 fois
   * l'information du dernier échange, et le début est presque toujours
   * déjà cité dans les réponses suivantes.
   */
  mailMessagesPerThread: number;
  mailPermanentLabel: string;
  mailLabelPrefix: string;
  /**
   * Plafond de tokens estimés pour le contenu intégral d'UNE source dans le
   * corpus (§6.4). Au-delà, la source passe en `index_seul` (§6.2) : elle
   * reste listée dans l'INDEX avec son titre, son id et son URL, mais son
   * contenu n'est PAS publié — ni en entier, ni tronqué. Un extrait partiel
   * serait pire que pas d'extrait du tout : le GEM répondrait avec assurance
   * à partir d'un fragment, sans moyen de savoir qu'il lui manque le reste.
   * Ici il voit la source, sait qu'elle n'est pas chargée, et renvoie à
   * l'original.
   *
   * Défaut 0 = aucun plafond, toutes les sources publiées intégralement.
   * C'est un outil à activer sciemment quand `RenderResult.heaviestSources`
   * montre qu'une poignée de sources écrase le budget, pas un réglage qui
   * retire du contenu dans le dos de l'exploitant.
   */
  gemTokenBudgetPerSource: number;
  notifyEmail: string;
}

export type ConfigFieldType = 'string' | 'number' | 'stringList' | 'email';

/** Regroupement purement informatif d'un champ, pour une UI de réglages qui voudrait les afficher par sous-section plutôt qu'à plat — voir loadConfigForm() dans rag/ui/client.js. */
export type ConfigSection = 'general' | 'sources' | 'emails';

export interface ConfigFieldDescriptor {
  /** Clé brute dans ScriptProperties (voir readProperty_ pour le repli sur les anciennes clés DEV_). */
  key: string;
  label: string;
  labelEn: string;
  description: string;
  descriptionEn: string;
  required: boolean;
  type: ConfigFieldType;
  /** Modules concernés — purement informatif, pour une UI de réglages qui afficherait ce champ partout. */
  modules: Array<'rag' | 'backlog' | 'planner'>;
  /** Sous-section d'affichage — décidée ici plutôt que dans chaque UI (règle d'or 3bis) ; le libellé affiché reste dans le STRINGS i18n de chaque module. */
  section: ConfigSection;
}

/**
 * Description de tous les champs connus de `AppConfig`, utilisée par
 * l'écran de réglages de chaque module (voir `ui/` de rag/backlog/planner)
 * pour construire un formulaire plutôt que de faire éditer la grille brute
 * de Script Properties. Ne préjuge pas de ce qui est réellement requis
 * pour un module donné — un module ignore juste les champs qui ne le
 * concernent pas.
 */
export const CONFIG_FIELDS: ConfigFieldDescriptor[] = [
  { key: 'DATA_SPREADSHEET_ID', label: 'MyAssistant_Data — ID du classeur', labelEn: 'MyAssistant_Data — Workbook ID', description: "Le seul classeur de backlog : projets, actions, décisions. Rempli par le bouton Installation de backlog. Dans planner : renseigné, chaque tâche montre les actions qui lui sont reliées.", descriptionEn: "backlog's only workbook: projects, actions, decisions. Filled by backlog's Install button. In planner: when set, each task shows the actions linked to it.", required: false, type: 'string', modules: ['backlog', 'planner'], section: 'general' },
  { key: 'PLANNING_SPREADSHEET_IDS', label: 'Plannings — classeurs (IDs ou URLs)', labelEn: 'Plannings — workbooks (IDs or URLs)', description: "Classeurs planner dont les tâches peuvent être reliées aux actions, séparés par des virgules. Vide : pas de lien action ↔ tâche.", descriptionEn: "planner workbooks whose tasks can be linked to actions, comma-separated. Empty: no action ↔ task link.", required: false, type: 'stringList', modules: ['backlog'], section: 'general' },
  { key: 'BACKLOG_READERS', label: 'Lecteurs (lecture seule)', labelEn: 'Readers (read-only)', description: "Adresses e-mail autorisées à consulter le backlog sans le modifier, séparées par des virgules. « @domaine.com » autorise tout le domaine. Vide : toi seul y accèdes. Le déploiement doit aussi être ouvert à ces personnes.", descriptionEn: "Email addresses allowed to view the backlog without editing it, comma-separated. '@domain.com' allows the whole domain. Empty: only you have access. The deployment must also be open to these people.", required: false, type: 'stringList', modules: ['backlog'], section: 'general' },
  { key: 'REFERENTIEL_SPREADSHEET_ID', label: 'Référentiel — ID du classeur', labelEn: 'Referentiel — Workbook ID', description: 'Classeur MyAssistant_Reference partagé — config curatée à la main (voir scripts/seed-referentiel.mjs). Laisser vide pour le retrouver automatiquement (config partagée).', descriptionEn: 'Shared MyAssistant_Reference workbook — hand-curated config (see scripts/seed-referentiel.mjs). Leave empty to auto-discover (shared config).', required: false, type: 'string', modules: ['rag', 'backlog', 'planner'], section: 'general' },
  { key: 'INDEX_SPREADSHEET_ID', label: 'Index — ID du classeur', labelEn: 'Index — Workbook ID', description: 'Classeur MyAssistant_Index partagé — registres générés par les scans (DOCUMENTS, MEETINGS, THREADS, EMAILS, LINKS), distinct du référentiel. Laisser vide pour le retrouver automatiquement.', descriptionEn: 'Shared MyAssistant_Index workbook — scan-generated registries (DOCUMENTS, MEETINGS, THREADS, EMAILS, LINKS), distinct from the referentiel. Leave empty to auto-discover.', required: false, type: 'string', modules: ['rag'], section: 'general' },
  { key: 'RAG_SPREADSHEET_ID', label: 'rag — ID du classeur de logs', labelEn: 'rag — logs workbook ID', description: "Classeur où rag écrit ses journaux d'exécution (feuille LOGS — un scan planifié = plusieurs lignes). Optionnel : vide, les logs sont écrits dans le référentiel à la place, qu'ils finissent par encombrer.", descriptionEn: "Workbook where rag writes its execution logs (LOGS sheet — one scheduled scan = several rows). Optional: empty, logs are written to the referentiel instead, which they end up cluttering.", required: false, type: 'string', modules: ['rag'], section: 'general' },
  { key: 'BACKLOG_SPREADSHEET_ID', label: 'backlog — ID du classeur propre', labelEn: 'backlog — own workbook ID', description: 'Classeur ACTIONS de backlog. DECISIONS et RAID ne sont pas ici : ils vivent dans le classeur Index partagé, que rag et planner doivent lire (§7, D-014).', descriptionEn: "backlog's ACTIONS workbook. DECISIONS and RAID are not here: they live in the shared Index workbook, which rag and planner must read (§7, D-014).", required: false, type: 'string', modules: ['backlog'], section: 'general' },
  { key: 'PLANNER_SPREADSHEET_ID', label: 'planner — ID du classeur actif', labelEn: 'planner — active workbook ID', description: "Classeur Tasks actuellement servi par ce déploiement — modifiable aussi depuis l'écran de connexion de planner lui-même.", descriptionEn: "Tasks workbook currently served by this deployment — also editable from planner's own connection screen.", required: false, type: 'string', modules: ['planner'], section: 'general' },
  { key: 'MARKDOWN_FOLDER_ID', label: 'Dossier Drive — Markdown GEM', labelEn: 'Drive folder — GEM Markdown', description: 'Dossier où rag écrit les INDEX_*.md et fichiers par thème.', descriptionEn: 'Folder where rag writes the INDEX_*.md and per-theme files.', required: false, type: 'string', modules: ['rag'], section: 'sources' },
  { key: 'CONTENT_FOLDER_ID', label: 'Dossier Drive — contenu extrait', labelEn: 'Drive folder — extracted content', description: 'Dossier où rag écrit le contenu nettoyé de chaque fil Gmail et de chaque document scanné — repris tel quel dans les Markdown du GEM.', descriptionEn: 'Folder where rag writes the cleaned content of each Gmail thread and each scanned document — reused as-is in the GEM Markdown files.', required: false, type: 'string', modules: ['rag'], section: 'sources' },
  { key: 'SCAN_FOLDER_IDS', label: 'Dossiers Drive scannés', labelEn: 'Scanned Drive folders', description: 'Dossiers balayés par la découverte rag.', descriptionEn: 'Folders scanned by rag discovery.', required: false, type: 'stringList', modules: ['rag'], section: 'sources' },
  { key: 'MEETING_NOTES_FOLDER_ID', label: 'Dossier des notes de réunion', labelEn: 'Meeting notes folder', description: "Un des dossiers scannés ci-dessus, désigné comme LE dossier de notes (typeCode = NOTE_REUNION).", descriptionEn: 'One of the folders scanned above, designated as THE notes folder (typeCode = NOTE_REUNION).', required: false, type: 'string', modules: ['rag'], section: 'sources' },
  { key: 'CURATED_FOLDER_ID', label: 'Dossier des sources individuelles', labelEn: 'Individual sources folder', description: 'Dossier GDrive permettant de stocker des URLs de documents individuels.', descriptionEn: 'GDrive folder used to store URLs to individual documents.', required: false, type: 'string', modules: ['rag'], section: 'sources' },
  { key: 'MAIL_WINDOW_DAYS', label: 'Fenêtre glissante Gmail (jours)', labelEn: 'Gmail sliding window (days)', description: 'Défaut 120 — voir §5.2.1.', descriptionEn: 'Default 120 — see §5.2.1.', required: false, type: 'number', modules: ['rag'], section: 'emails' },
  { key: 'MAIL_MESSAGES_PER_THREAD', label: 'Messages repris par fil', labelEn: 'Messages kept per thread', description: 'Défaut 3 — nombre de messages les plus récents publiés par fil. Un fil de 40 messages ne vaut pas 40 fois le dernier échange ; les augmenter gonfle le corpus du GEM.', descriptionEn: 'Default 3 — most recent messages published per thread. A 40-message thread is not worth 40× the latest exchange; raising this inflates the GEM corpus.', required: false, type: 'number', modules: ['rag'], section: 'emails' },
  { key: 'MAIL_PERMANENT_LABEL', label: 'Label Gmail "permanent"', labelEn: 'Gmail "permanent" label', description: "Défaut 'PLM/Permanent' — promeut un fil hors fenêtre glissante.", descriptionEn: "Default 'PLM/Permanent' — promotes a thread out of the sliding window.", required: false, type: 'string', modules: ['rag'], section: 'emails' },
  { key: 'GEM_TOKEN_BUDGET_PER_SOURCE', label: 'Budget tokens par source', labelEn: 'Token budget per source', description: "Défaut 0 = pas de plafond, tout est publié intégralement. Si renseigné, une source dépassant ce poids n'est PAS tronquée : elle reste listée dans l'INDEX (titre, id, lien) mais son contenu n'est pas publié, et le GEM est instruit de renvoyer à l'original. À activer seulement si « Sources les plus lourdes » montre que quelques sources écrasent le budget.", descriptionEn: "Default 0 = no cap, everything is published in full. When set, a source above this weight is NOT truncated: it stays listed in the INDEX (title, id, link) but its content is not published, and the GEM is instructed to point to the original. Enable only if 'Heaviest sources' shows a few sources crushing the budget.", required: false, type: 'number', modules: ['rag'], section: 'sources' },
  { key: 'MAIL_LABEL_PREFIX', label: 'Préfixe des labels Gmail projet', labelEn: 'Gmail project label prefix', description: "Défaut 'PLM/' — voir scripts/sync-gmail-labels.mjs.", descriptionEn: "Default 'PLM/' — see scripts/sync-gmail-labels.mjs.", required: false, type: 'string', modules: ['rag'], section: 'emails' },
  { key: 'NOTIFY_EMAIL', label: "E-mail d'alerte", labelEn: 'Alert email', description: 'Destinataire du mail récapitulatif en cas de trigger en échec.', descriptionEn: 'Recipient of the summary email when a trigger fails.', required: true, type: 'email', modules: ['rag', 'planner'], section: 'general' }
];

let cached: AppConfig | null = null;

/** « url1, id2 » → IDs de classeur : une URL complète collée telle quelle est acceptée. */
function spreadsheetIdList_(raw: string): string[] {
  return raw.split(/[\s,;]+/).map(s => {
    const m = /\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/.exec(s);
    return m ? m[1] : s.trim();
  }).filter(Boolean);
}

/** Clé sans préfixe d'abord, puis l'ancienne clé `DEV_*` (projets de test d'avant D-021). */
function readProperty_(props: GoogleAppsScript.Properties.Properties, bareKey: string): string | null {
  const value = props.getProperty(bareKey);
  return value !== null ? value : props.getProperty(`DEV_${bareKey}`);
}

export function getConfig(forceRefresh = false): AppConfig {
  if (cached && !forceRefresh) return cached;

  const props = PropertiesService.getScriptProperties();
  const get = (key: string): string | null => readProperty_(props, key);

  const dataSpreadsheetId = get('DATA_SPREADSHEET_ID') || '';
  let referentielSpreadsheetId = get('REFERENTIEL_SPREADSHEET_ID') || '';
  let indexSpreadsheetId = get('INDEX_SPREADSHEET_ID') || '';
  // Repli sur le fichier de découverte partagé (écrit par l'installation de
  // rag) quand l'ID n'est pas saisi à la main : un seul endroit à configurer
  // au lieu de recopier les mêmes IDs dans chaque module. Une valeur
  // saisie explicitement reste prioritaire. Jamais
  // avec MyAssistant_Data : ce classeur se suffit à lui-même (D-020), et
  // la recherche Drive coûterait un appel par exécution pour rien.
  if (!dataSpreadsheetId && (!referentielSpreadsheetId || !indexSpreadsheetId)) {
    const shared = discoverSharedIds_();
    referentielSpreadsheetId = referentielSpreadsheetId || shared.referentielSpreadsheetId || '';
    indexSpreadsheetId = indexSpreadsheetId || shared.indexSpreadsheetId || '';
  }

  cached = {
    dataSpreadsheetId,
    referentielSpreadsheetId,
    indexSpreadsheetId,
    ragSpreadsheetId: get('RAG_SPREADSHEET_ID') || '',
    backlogSpreadsheetId: get('BACKLOG_SPREADSHEET_ID') || '',
    plannerSpreadsheetId: get('PLANNER_SPREADSHEET_ID') || '',
    planningSpreadsheetIds: spreadsheetIdList_(get('PLANNING_SPREADSHEET_IDS') || ''),
    backlogReaders: (get('BACKLOG_READERS') || '').split(/[\s,;]+/).map(s => s.trim().toLowerCase()).filter(Boolean),
    markdownFolderId: get('MARKDOWN_FOLDER_ID') || '',
    contentFolderId: get('CONTENT_FOLDER_ID') || '',
    scanFolderIds: (get('SCAN_FOLDER_IDS') || '').split(',').map(s => s.trim()).filter(Boolean),
    meetingNotesFolderId: get('MEETING_NOTES_FOLDER_ID') || '',
    curatedFolderId: get('CURATED_FOLDER_ID') || '',
    mailWindowDays: Number(get('MAIL_WINDOW_DAYS')) || 120,
    mailMessagesPerThread: Number(get('MAIL_MESSAGES_PER_THREAD')) || 3,
    mailPermanentLabel: get('MAIL_PERMANENT_LABEL') || 'PLM/Permanent',
    mailLabelPrefix: get('MAIL_LABEL_PREFIX') || 'PLM/',
    // `?? 12000` et non `|| 12000` : 0 est une valeur significative ici
    // (plafond désactivé), que `||` écraserait par le défaut.
    gemTokenBudgetPerSource: numberOrDefault_(get('GEM_TOKEN_BUDGET_PER_SOURCE'), 0),
    notifyEmail: get('NOTIFY_EMAIL') || ''
  };
  return cached;
}

let discoveryProblem = '';

/** Lecture best-effort du fichier de découverte partagé — jamais d'erreur ici (absent, doublon, scope Drive manquant : on retombe simplement sur "non configuré", signalé à l'usage). La cause est conservée pour que l'erreur levée à l'usage la nomme (voir configProblem). */
function discoverSharedIds_(): Record<string, string> {
  try {
    const shared = DriveIndex.discoverSharedConfig();
    discoveryProblem = shared ? '' : `${SHARED_CONFIG_FILENAME} not found on Drive (run rag's Installation first)`;
    return shared || {};
  } catch (e) {
    discoveryProblem = e instanceof Error ? e.message : String(e);
    return {};
  }
}

/**
 * Explication lisible d'un ID non résolu, pour les messages d'erreur levés
 * à l'usage (referentielId/indexId) : dit si la clé manque dans les
 * propriétés de CE projet, et pourquoi la découverte partagée n'a pas pris
 * le relais.
 */
export function configProblem(bareKey: string): string {
  getConfig();
  const where = `${bareKey} is empty in this project's Script Properties`;
  return discoveryProblem ? `${where} and auto-discovery failed: ${discoveryProblem}` : `${where} and ${SHARED_CONFIG_FILENAME} does not contain it`;
}

/** Lit un entier optionnel en préservant 0, que `Number(x) || défaut` écraserait. Vide/absent/illisible retombent sur le défaut. */
function numberOrDefault_(raw: string | null, fallback: number): number {
  if (raw === null || raw.trim() === '') return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

/** À appeler après toute modification manuelle des ScriptProperties dans l'éditeur, ou après setConfigValue. */
export function invalidateConfigCache(): void {
  cached = null;
}

/**
 * Écrit une propriété de script (toujours sans préfixe), puis invalide le cache — pour qu'un écran de
 * réglages (voir chaque module `ui/`) puisse modifier la config du projet
 * courant sans redéploiement. `bareKey` est l'un des `key` de `CONFIG_FIELDS`.
 */
export function setConfigValue(bareKey: string, value: string): void {
  PropertiesService.getScriptProperties().setProperty(bareKey, value);
  invalidateConfigCache();
}

/** Comme setConfigValue, mais pour plusieurs champs en une seule écriture (setProperties) — utilisé par l'écran de réglages de chaque module (bouton "Enregistrer" unique). */
export function setConfigValues(values: Record<string, string>): void {
  PropertiesService.getScriptProperties().setProperties(values);
  invalidateConfigCache();
}

/**
 * Valeurs actuelles de tous les `CONFIG_FIELDS` (anciennes clés DEV_
 * comprises, voir readProperty_) — c'est ce que lit un écran de réglages
 * pour pré-remplir son formulaire.
 */
export function getConfigValues(): Record<string, string> {
  const props = PropertiesService.getScriptProperties();
  const values: Record<string, string> = {};
  CONFIG_FIELDS.forEach(field => {
    values[field.key] = readProperty_(props, field.key) || '';
  });
  return values;
}
