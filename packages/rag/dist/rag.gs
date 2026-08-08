/**
 * ⚠️ CODE GÉNÉRÉ — NE PAS MODIFIER DANS L'ÉDITEUR APPS SCRIPT
 * Source : github.com/pingouinos/myassistant (packages/rag)
 * Build   : e48c982 — 2026-08-08T10:39:38.340Z
 */
var BUILD_INFO = { sha: 'e48c982', date: '2026-08-08T10:39:38.340Z' };
"use strict";
var App = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // src/main.ts
  var main_exports = {};
  __export(main_exports, {
    api: () => api,
    doGet: () => doGet,
    onRenderMarkdownTrigger: () => onRenderMarkdownTrigger,
    onScanDriveTrigger: () => onScanDriveTrigger,
    onScanMailTrigger: () => onScanMailTrigger
  });

  // ../core/src/config/index.ts
  var CONFIG_FIELDS = [
    { key: "ENVIRONMENT", label: "Environnement", description: "'dev' ou 'prod' (d\xE9faut 'prod') \u2014 en dev, seules les cl\xE9s pr\xE9fix\xE9es DEV_ sont lues.", required: false, type: "string", modules: ["rag", "backlog", "planner"] },
    { key: "REFERENTIEL_SPREADSHEET_ID", label: "R\xE9f\xE9rentiel \u2014 ID du classeur", description: "Classeur PLM_REFERENTIEL partag\xE9 (voir scripts/seed-referentiel.mjs).", required: true, type: "string", modules: ["rag", "backlog", "planner"] },
    { key: "RAG_SPREADSHEET_ID", label: "rag \u2014 ID du classeur propre", description: "Classeur op\xE9rationnel de rag (feuille LOGS...), distinct du r\xE9f\xE9rentiel.", required: false, type: "string", modules: ["rag"] },
    { key: "BACKLOG_SPREADSHEET_ID", label: "backlog \u2014 ID du classeur propre", description: "Classeur ACTIONS/DECISIONS/RAID de backlog.", required: false, type: "string", modules: ["backlog"] },
    { key: "PLANNER_SPREADSHEET_ID", label: "planner \u2014 ID du classeur actif", description: "Classeur Tasks actuellement servi par ce d\xE9ploiement \u2014 modifiable aussi depuis l'\xE9cran de connexion de planner lui-m\xEAme.", required: false, type: "string", modules: ["planner"] },
    { key: "MARKDOWN_FOLDER_ID", label: "Dossier Drive \u2014 Markdown GEM", description: "Dossier o\xF9 rag \xE9crit les INDEX_*.md et fichiers par th\xE8me.", required: false, type: "string", modules: ["rag"] },
    { key: "CONTENT_FOLDER_ID", label: "Dossier Drive \u2014 contenu mail nettoy\xE9", description: "Dossier o\xF9 rag \xE9crit le contenu nettoy\xE9 de chaque fil Gmail.", required: false, type: "string", modules: ["rag"] },
    { key: "SCAN_FOLDER_IDS", label: "Dossiers Drive scann\xE9s", description: "IDs s\xE9par\xE9s par des virgules \u2014 dossiers balay\xE9s par la d\xE9couverte rag.", required: false, type: "stringList", modules: ["rag"] },
    { key: "MEETING_NOTES_FOLDER_ID", label: "Dossier des notes de r\xE9union", description: "Un des dossiers scann\xE9s ci-dessus, d\xE9sign\xE9 comme LE dossier de notes (typeCode = NOTE_REUNION).", required: false, type: "string", modules: ["rag"] },
    { key: "MAIL_WINDOW_DAYS", label: "Fen\xEAtre glissante Gmail (jours)", description: "D\xE9faut 120 \u2014 voir \xA75.2.1.", required: false, type: "number", modules: ["rag"] },
    { key: "MAIL_PERMANENT_LABEL", label: 'Label Gmail "permanent"', description: "D\xE9faut 'PLM/Permanent' \u2014 promeut un fil hors fen\xEAtre glissante.", required: false, type: "string", modules: ["rag"] },
    { key: "MAIL_LABEL_PREFIX", label: "Pr\xE9fixe des labels Gmail projet", description: "D\xE9faut 'PLM/' \u2014 voir scripts/sync-gmail-labels.mjs.", required: false, type: "string", modules: ["rag"] },
    { key: "MAIL_SENDER_WHITELIST", label: "Liste blanche exp\xE9diteurs/domaines", description: "S\xE9par\xE9s par des virgules \u2014 ex. @entreprise.com, nom@partenaire.com.", required: false, type: "stringList", modules: ["rag"] },
    { key: "NOTIFY_EMAIL", label: "E-mail d'alerte", description: "Destinataire du mail r\xE9capitulatif en cas de trigger en \xE9chec.", required: true, type: "email", modules: ["rag", "backlog", "planner"] }
  ];
  var cached = null;
  function prefixedKey_(bareKey, environment) {
    return environment === "dev" ? `DEV_${bareKey}` : bareKey;
  }
  function currentEnvironment_() {
    const raw = (PropertiesService.getScriptProperties().getProperty("ENVIRONMENT") || "prod").trim();
    return raw === "dev" ? "dev" : "prod";
  }
  function getConfig(forceRefresh = false) {
    if (cached && !forceRefresh) return cached;
    const props = PropertiesService.getScriptProperties();
    const environment = currentEnvironment_();
    const get = (key) => props.getProperty(prefixedKey_(key, environment));
    cached = {
      referentielSpreadsheetId: get("REFERENTIEL_SPREADSHEET_ID") || "",
      ragSpreadsheetId: get("RAG_SPREADSHEET_ID") || "",
      backlogSpreadsheetId: get("BACKLOG_SPREADSHEET_ID") || "",
      plannerSpreadsheetId: get("PLANNER_SPREADSHEET_ID") || "",
      markdownFolderId: get("MARKDOWN_FOLDER_ID") || "",
      contentFolderId: get("CONTENT_FOLDER_ID") || "",
      scanFolderIds: (get("SCAN_FOLDER_IDS") || "").split(",").map((s) => s.trim()).filter(Boolean),
      meetingNotesFolderId: get("MEETING_NOTES_FOLDER_ID") || "",
      mailWindowDays: Number(get("MAIL_WINDOW_DAYS")) || 120,
      mailPermanentLabel: get("MAIL_PERMANENT_LABEL") || "PLM/Permanent",
      mailLabelPrefix: get("MAIL_LABEL_PREFIX") || "PLM/",
      mailSenderWhitelist: (get("MAIL_SENDER_WHITELIST") || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean),
      notifyEmail: get("NOTIFY_EMAIL") || "",
      environment
    };
    return cached;
  }
  function invalidateConfigCache() {
    cached = null;
  }
  function setConfigValues(values) {
    const environment = currentEnvironment_();
    const props = {};
    Object.keys(values).forEach((bareKey) => {
      props[prefixedKey_(bareKey, environment)] = values[bareKey];
    });
    PropertiesService.getScriptProperties().setProperties(props);
    invalidateConfigCache();
  }
  function getConfigValues() {
    const environment = currentEnvironment_();
    const props = PropertiesService.getScriptProperties();
    const values = {};
    CONFIG_FIELDS.forEach((field) => {
      values[field.key] = props.getProperty(prefixedKey_(field.key, environment)) || "";
    });
    return values;
  }

  // ../core/src/errors/index.ts
  var AppError = class extends Error {
    constructor(message) {
      super(message);
      this.name = this.constructor.name;
    }
  };
  var SchemaError = class extends AppError {
  };
  var LockTimeoutError = class extends AppError {
  };
  var ExtractionError = class extends AppError {
  };
  var ReferentielError = class extends AppError {
  };

  // ../core/src/data/index.ts
  function serializeValue(value, type) {
    if (value === void 0 || value === null) return "";
    switch (type) {
      case "stringArray":
        return Array.isArray(value) ? value.join(", ") : String(value);
      case "json":
        return JSON.stringify(value);
      case "boolean":
        return !!value;
      case "number":
        return Number(value);
      case "date":
      case "string":
      default:
        return String(value);
    }
  }
  function deserializeValue(raw, type) {
    switch (type) {
      case "stringArray":
        return String(raw != null ? raw : "").split(",").map((s) => s.trim()).filter(Boolean);
      case "json":
        try {
          return raw ? JSON.parse(String(raw)) : null;
        } catch {
          return null;
        }
      case "boolean":
        return raw === true || String(raw).trim().toLowerCase() === "true";
      case "number":
        return raw === "" || raw === null || raw === void 0 ? null : Number(raw);
      case "date":
      case "string":
      default:
        return raw === null || raw === void 0 ? "" : String(raw);
    }
  }
  var SheetRepository = class {
    constructor(spreadsheetId, sheetName, schema, idGenerator) {
      this.spreadsheetId = spreadsheetId;
      this.sheetName = sheetName;
      this.schema = schema;
      this.idGenerator = idGenerator;
      this.columnMapCache = null;
    }
    getSheet() {
      const ss = SpreadsheetApp.openById(this.spreadsheetId);
      const sheet = ss.getSheetByName(this.sheetName);
      if (!sheet) throw new SchemaError(`Sheet "${this.sheetName}" not found in spreadsheet ${this.spreadsheetId}.`);
      return sheet;
    }
    getColumnMap(sheet) {
      if (this.columnMapCache) return this.columnMapCache;
      const lastCol = sheet.getLastColumn();
      if (lastCol === 0) throw new SchemaError(`Sheet "${this.sheetName}" has no header row.`);
      const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map((h) => String(h || "").trim());
      const map = {};
      Object.keys(this.schema).forEach((field) => {
        const fieldSchema = this.schema[field];
        const index = headers.indexOf(fieldSchema.column);
        if (index === -1) {
          throw new SchemaError(
            `Column "${fieldSchema.column}" (field "${field}") not found in sheet "${this.sheetName}". Headers: ${headers.join(", ")}`
          );
        }
        map[field] = { column: fieldSchema.column, index, type: fieldSchema.type };
      });
      this.columnMapCache = map;
      return map;
    }
    rowToEntity(row, map) {
      const entity = {};
      for (const field in map) {
        entity[field] = deserializeValue(row[map[field].index], map[field].type);
      }
      return entity;
    }
    entityToRow(entity, map, columnCount, existingRow) {
      const row = existingRow ? existingRow.slice() : new Array(columnCount).fill("");
      for (const field in map) {
        if (Object.prototype.hasOwnProperty.call(entity, field)) {
          row[map[field].index] = serializeValue(entity[field], map[field].type);
        }
      }
      return row;
    }
    /** Un seul getValues(). Exclut par défaut les entités à `status: 'deleted'` (voir softDelete). */
    findAll(includeDeleted = false) {
      var _a, _b;
      const sheet = this.getSheet();
      const map = this.getColumnMap(sheet);
      const lastRow = sheet.getLastRow();
      if (lastRow < 2) return [];
      const idIndex = (_b = (_a = map["id"]) == null ? void 0 : _a.index) != null ? _b : 0;
      const values = sheet.getRange(2, 1, lastRow - 1, sheet.getLastColumn()).getValues();
      const entities = values.filter((row) => row[idIndex] !== "" && row[idIndex] !== null).map((row) => this.rowToEntity(row, map));
      if (includeDeleted) return entities;
      return entities.filter((e) => e.status !== "deleted");
    }
    findById(id) {
      return this.findAll(true).find((e) => e.id === id) || null;
    }
    findBy(predicate) {
      return this.findAll().filter(predicate);
    }
    insert(entity) {
      return this.insertMany([entity])[0];
    }
    /**
     * Insertion à identifiant déjà connu (ex: `LNK-{hash}` dérivé du contenu,
     * voir core/links) — n'appelle jamais l'idGenerator. Toujours mappé par
     * en-tête comme le reste de la classe, jamais par ordre de colonnes.
     */
    insertWithId(entity) {
      const sheet = this.getSheet();
      const map = this.getColumnMap(sheet);
      const columnCount = sheet.getLastColumn();
      const now = (/* @__PURE__ */ new Date()).toISOString();
      const fullEntity = { ...entity, createdAt: now, updatedAt: now, status: "active" };
      const row = this.entityToRow(fullEntity, map, columnCount);
      sheet.getRange(sheet.getLastRow() + 1, 1, 1, columnCount).setValues([row]);
      return fullEntity;
    }
    /** Une seule écriture (bloc de lignes en fin de feuille) même pour plusieurs entités. */
    insertMany(entities) {
      if (entities.length === 0) return [];
      if (!this.idGenerator) throw new SchemaError(`No id generator configured for sheet "${this.sheetName}".`);
      const sheet = this.getSheet();
      const map = this.getColumnMap(sheet);
      const columnCount = sheet.getLastColumn();
      const now = (/* @__PURE__ */ new Date()).toISOString();
      const fullEntities = entities.map(
        (e) => ({
          ...e,
          id: this.idGenerator(),
          createdAt: now,
          updatedAt: now,
          status: "active"
        })
      );
      const rows = fullEntities.map((e) => this.entityToRow(e, map, columnCount));
      const startRow = sheet.getLastRow() + 1;
      sheet.getRange(startRow, 1, rows.length, columnCount).setValues(rows);
      return fullEntities;
    }
    update(id, patch) {
      this.updateMany([{ id, ...patch }]);
      const updated = this.findById(id);
      if (!updated) throw new SchemaError(`Entity "${id}" not found after update in sheet "${this.sheetName}".`);
      return updated;
    }
    /** Calcule la plage minimale englobante des lignes touchées, une seule lecture + une seule écriture. */
    updateMany(patches) {
      var _a;
      if (patches.length === 0) return;
      const sheet = this.getSheet();
      const map = this.getColumnMap(sheet);
      const columnCount = sheet.getLastColumn();
      const lastRow = sheet.getLastRow();
      if (lastRow < 2) throw new SchemaError(`Sheet "${this.sheetName}" has no data rows to update.`);
      const idIndex = (_a = map["id"]) == null ? void 0 : _a.index;
      if (idIndex === void 0) throw new SchemaError(`Schema for "${this.sheetName}" has no "id" field mapped.`);
      const allValues = sheet.getRange(2, 1, lastRow - 1, columnCount).getValues();
      const localIndexById = {};
      allValues.forEach((row, i) => {
        localIndexById[String(row[idIndex])] = i;
      });
      const now = (/* @__PURE__ */ new Date()).toISOString();
      let minRow = Infinity;
      let maxRow = -Infinity;
      patches.forEach((patch) => {
        const localIndex = localIndexById[patch.id];
        if (localIndex === void 0) throw new SchemaError(`Entity "${patch.id}" not found in sheet "${this.sheetName}".`);
        const patchWithTimestamp = { ...patch, updatedAt: now };
        allValues[localIndex] = this.entityToRow(patchWithTimestamp, map, columnCount, allValues[localIndex]);
        minRow = Math.min(minRow, localIndex);
        maxRow = Math.max(maxRow, localIndex);
      });
      const slice = allValues.slice(minRow, maxRow + 1);
      sheet.getRange(2 + minRow, 1, slice.length, columnCount).setValues(slice);
    }
    /** Suppression logique uniquement — jamais de suppression physique (règle d'or #13). */
    softDelete(id) {
      this.updateMany([{ id, status: "deleted" }]);
    }
    /** À appeler si le schéma de colonnes a pu changer sous nos pieds (réordonnancement manuel de la feuille). */
    invalidateColumnMap() {
      this.columnMapCache = null;
    }
  };

  // ../core/src/ids/index.ts
  var SEQUENCE_WIDTH = 6;
  var LOCK_TIMEOUT_MS = 3e4;
  var Ids = class _Ids {
    /** Réserve et retourne le prochain identifiant pour ce préfixe. */
    static next(prefix) {
      return _Ids.nextBatch(prefix, 1)[0];
    }
    /**
     * Réserve N identifiants consécutifs sous un seul verrou — à utiliser
     * systématiquement pour un traitement par lot plutôt que N appels à
     * next() (chacun prendrait et relâcherait le verrou séparément).
     */
    static nextBatch(prefix, count) {
      if (count <= 0) return [];
      const lock = LockService.getScriptLock();
      try {
        lock.waitLock(LOCK_TIMEOUT_MS);
      } catch {
        throw new LockTimeoutError(`Could not acquire script lock to reserve ${count} "${prefix}" id(s) within ${LOCK_TIMEOUT_MS}ms.`);
      }
      try {
        const props = PropertiesService.getScriptProperties();
        const key = `SEQ_${prefix}`;
        const current = Number(props.getProperty(key) || "0");
        const ids = [];
        for (let i = 1; i <= count; i++) {
          ids.push(`${prefix}-${String(current + i).padStart(SEQUENCE_WIDTH, "0")}`);
        }
        props.setProperty(key, String(current + count));
        return ids;
      } finally {
        lock.releaseLock();
      }
    }
    /**
     * Identifiant dérivé du contenu pour un lien du graphe (`LNK`), seule
     * entité à écriture multiple (règle d'or #7). La même arête produit
     * toujours le même ID : rejouer un scan complet ne duplique jamais un
     * lien déjà connu, sans qu'aucun module ait besoin de verrouiller les
     * deux autres pour vérifier l'unicité au préalable.
     */
    static linkId(sourceId, relation, targetId) {
      const digestBytes = Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, `${sourceId}|${relation}|${targetId}`);
      const hex = digestBytes.slice(0, 6).map((b) => (b & 255).toString(16).padStart(2, "0")).join("");
      return `LNK-${hex}`;
    }
  };

  // ../core/src/referentiel/types.ts
  var PROJETS_SHEET_NAME = "PROJETS";
  var PROJETS_SCHEMA = {
    code: { column: "code", type: "string" },
    libelle: { column: "libelle", type: "string" },
    perimetre: { column: "perimetre", type: "string" },
    statut: { column: "statut", type: "string" },
    pilote: { column: "pilote", type: "string" },
    dateDebut: { column: "dateDebut", type: "string" },
    dateFin: { column: "dateFin", type: "string" },
    gmailLabelId: { column: "gmailLabelId", type: "string" },
    gmailLabelName: { column: "gmailLabelName", type: "string" }
  };
  var THEMES_SHEET_NAME = "THEMES";
  var THEMES_SCHEMA = {
    code: { column: "code", type: "string" },
    libelle: { column: "libelle", type: "string" }
  };
  var SOUS_THEMES_SHEET_NAME = "SOUS_THEMES";
  var SOUS_THEMES_SCHEMA = {
    code: { column: "code", type: "string" },
    libelle: { column: "libelle", type: "string" },
    themeCode: { column: "themeCode", type: "string" }
  };
  var LOGICIELS_SHEET_NAME = "LOGICIELS";
  var LOGICIELS_SCHEMA = {
    code: { column: "code", type: "string" },
    libelle: { column: "libelle", type: "string" },
    editeur: { column: "editeur", type: "string" },
    role: { column: "role", type: "string" },
    statutMigration: { column: "statutMigration", type: "string" }
  };
  var PERSONNES_SHEET_NAME = "PERSONNES";
  var PERSONNES_SCHEMA = {
    code: { column: "code", type: "string" },
    nom: { column: "nom", type: "string" },
    email: { column: "email", type: "string" },
    entite: { column: "entite", type: "string" },
    role: { column: "role", type: "string" }
  };
  var STATUTS_SHEET_NAME = "STATUTS";
  var STATUTS_SCHEMA = {
    code: { column: "code", type: "string" },
    domaine: { column: "domaine", type: "string" },
    libelle: { column: "libelle", type: "string" },
    ordre: { column: "ordre", type: "number" }
  };
  var TYPES_DOC_SHEET_NAME = "TYPES_DOC";
  var TYPES_DOC_SCHEMA = {
    code: { column: "code", type: "string" },
    libelle: { column: "libelle", type: "string" },
    mimeTypes: { column: "mimeTypes", type: "stringArray" },
    extracteur: { column: "extracteur", type: "string" }
  };
  var DOCUMENTS_SHEET_NAME = "DOCUMENTS";
  var DOCUMENTS_SCHEMA = {
    id: { column: "id", type: "string" },
    driveId: { column: "driveId", type: "string" },
    url: { column: "url", type: "string" },
    titre: { column: "titre", type: "string" },
    mimeType: { column: "mimeType", type: "string" },
    typeCode: { column: "typeCode", type: "string" },
    projetCode: { column: "projetCode", type: "string" },
    themes: { column: "themes", type: "stringArray" },
    sousThemes: { column: "sousThemes", type: "stringArray" },
    logiciels: { column: "logiciels", type: "stringArray" },
    dateDocument: { column: "dateDocument", type: "string" },
    auteur: { column: "auteur", type: "string" },
    contentHash: { column: "contentHash", type: "string" },
    dateScan: { column: "dateScan", type: "string" },
    statutScan: { column: "statutScan", type: "string" },
    statutDocument: { column: "statutDocument", type: "string" },
    remplacePar: { column: "remplacePar", type: "string" },
    confidentialite: { column: "confidentialite", type: "string" },
    inscriptible: { column: "inscriptible", type: "boolean" },
    createdAt: { column: "createdAt", type: "date" },
    updatedAt: { column: "updatedAt", type: "date" },
    status: { column: "status", type: "string" }
  };
  var THREADS_SHEET_NAME = "THREADS";
  var THREADS_SCHEMA = {
    id: { column: "id", type: "string" },
    gmailThreadId: { column: "gmailThreadId", type: "string" },
    sujet: { column: "sujet", type: "string" },
    resume: { column: "resume", type: "string" },
    projetCode: { column: "projetCode", type: "string" },
    themes: { column: "themes", type: "stringArray" },
    sousThemes: { column: "sousThemes", type: "stringArray" },
    logiciels: { column: "logiciels", type: "stringArray" },
    participants: { column: "participants", type: "stringArray" },
    dateDebut: { column: "dateDebut", type: "string" },
    dateDernierMessage: { column: "dateDernierMessage", type: "string" },
    nbMessages: { column: "nbMessages", type: "number" },
    dernierHistoryId: { column: "dernierHistoryId", type: "string" },
    contentFileId: { column: "contentFileId", type: "string" },
    regime: { column: "regime", type: "string" },
    confidentialite: { column: "confidentialite", type: "string" },
    statutScan: { column: "statutScan", type: "string" },
    dateScan: { column: "dateScan", type: "string" },
    createdAt: { column: "createdAt", type: "date" },
    updatedAt: { column: "updatedAt", type: "date" },
    status: { column: "status", type: "string" }
  };
  var MAILS_SHEET_NAME = "MAILS";
  var MAILS_SCHEMA = {
    id: { column: "id", type: "string" },
    threadId: { column: "threadId", type: "string" },
    gmailMessageId: { column: "gmailMessageId", type: "string" },
    expediteur: { column: "expediteur", type: "string" },
    date: { column: "date", type: "string" },
    hasAttachments: { column: "hasAttachments", type: "boolean" },
    dateExtraction: { column: "dateExtraction", type: "string" },
    createdAt: { column: "createdAt", type: "date" },
    updatedAt: { column: "updatedAt", type: "date" },
    status: { column: "status", type: "string" }
  };
  var REGLES_CLASSIFICATION_SHEET_NAME = "REGLES_CLASSIFICATION";
  var REGLES_CLASSIFICATION_SCHEMA = {
    id: { column: "id", type: "string" },
    pattern: { column: "pattern", type: "string" },
    champ: { column: "champ", type: "string" },
    valeur: { column: "valeur", type: "string" },
    actif: { column: "actif", type: "boolean" }
  };
  var REGLES_NETTOYAGE_SHEET_NAME = "REGLES_NETTOYAGE";
  var REGLES_NETTOYAGE_SCHEMA = {
    type: { column: "type", type: "string" },
    pattern: { column: "pattern", type: "string" },
    actif: { column: "actif", type: "boolean" },
    commentaire: { column: "commentaire", type: "string" }
  };

  // ../core/src/referentiel/index.ts
  var CACHE_TTL_SECONDS = 21600;
  var CACHE_VERSION = "v1";
  var REFERENCE_TABLE_CACHE_KEYS = [
    "projets",
    "themes",
    "sousThemes",
    "logiciels",
    "personnes",
    "statuts",
    "typesDoc",
    "reglesClassification",
    "reglesNettoyage"
  ];
  function referentielId() {
    const id = getConfig().referentielSpreadsheetId;
    if (!id) throw new ReferentielError("REFERENTIEL_SPREADSHEET_ID not configured \u2014 see scripts/print-properties.mjs.");
    return id;
  }
  function coerce(raw, type) {
    if (type === "stringArray") {
      return String(raw != null ? raw : "").split(",").map((s) => s.trim()).filter(Boolean);
    }
    if (type === "boolean") return raw === true || String(raw).trim().toLowerCase() === "true";
    if (type === "number") return raw === "" || raw === null || raw === void 0 ? null : Number(raw);
    return raw === null || raw === void 0 ? "" : String(raw);
  }
  function readReferenceTable(sheetName, columnMap, cacheKey) {
    const cache = CacheService.getScriptCache();
    const key = `referentiel:${cacheKey}:${CACHE_VERSION}`;
    const cached2 = cache.get(key);
    if (cached2) {
      try {
        return JSON.parse(cached2);
      } catch {
      }
    }
    const ss = SpreadsheetApp.openById(referentielId());
    const sheet = ss.getSheetByName(sheetName);
    if (!sheet) throw new ReferentielError(`Sheet "${sheetName}" not found in referentiel.`);
    const lastRow = sheet.getLastRow();
    const lastCol = sheet.getLastColumn();
    if (lastRow < 2) return [];
    const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map((h) => String(h || "").trim());
    const fieldByIndex = headers.map((header) => {
      const entry = Object.entries(columnMap).find(([, def]) => def.column === header);
      return entry ? { field: entry[0], type: entry[1].type } : null;
    });
    const values = sheet.getRange(2, 1, lastRow - 1, lastCol).getValues();
    const rows = [];
    values.forEach((row) => {
      const obj = {};
      let hasKey = false;
      fieldByIndex.forEach((mapping, index) => {
        if (!mapping) return;
        const raw = row[index];
        obj[mapping.field] = coerce(raw, mapping.type);
        if (mapping.field === "code" && raw) hasKey = true;
      });
      if (hasKey) rows.push(obj);
    });
    cache.put(key, JSON.stringify(rows), CACHE_TTL_SECONDS);
    return rows;
  }
  var Referentiel = class _Referentiel {
    static projets() {
      return readReferenceTable(PROJETS_SHEET_NAME, PROJETS_SCHEMA, "projets");
    }
    /** Résolution par ID de label Gmail — jamais par nom (règle d'or #4). */
    static projetByGmailLabelId(labelId) {
      return _Referentiel.projets().find((p) => p.gmailLabelId === labelId) || null;
    }
    static themes() {
      return readReferenceTable(THEMES_SHEET_NAME, THEMES_SCHEMA, "themes");
    }
    static sousThemes(themeCode) {
      const all = readReferenceTable(SOUS_THEMES_SHEET_NAME, SOUS_THEMES_SCHEMA, "sousThemes");
      return themeCode ? all.filter((s) => s.themeCode === themeCode) : all;
    }
    static logiciels(role) {
      const all = readReferenceTable(LOGICIELS_SHEET_NAME, LOGICIELS_SCHEMA, "logiciels");
      return role ? all.filter((l) => l.role === role) : all;
    }
    static personnes() {
      return readReferenceTable(PERSONNES_SHEET_NAME, PERSONNES_SCHEMA, "personnes");
    }
    static personneByEmail(email) {
      const needle = email.trim().toLowerCase();
      return _Referentiel.personnes().find((p) => p.email.trim().toLowerCase() === needle) || null;
    }
    static statuts(domaine) {
      return readReferenceTable(STATUTS_SHEET_NAME, STATUTS_SCHEMA, "statuts").filter((s) => s.domaine === domaine);
    }
    static typesDoc() {
      return readReferenceTable(TYPES_DOC_SHEET_NAME, TYPES_DOC_SCHEMA, "typesDoc");
    }
    /** Pré-classification par regex (§5.1) — seules les règles actives sont retournées. */
    static reglesClassification() {
      return readReferenceTable(REGLES_CLASSIFICATION_SHEET_NAME, REGLES_CLASSIFICATION_SCHEMA, "reglesClassification").filter(
        (r) => r.actif
      );
    }
    /** Motifs de coupure des mails (§5.2.3) — seules les règles actives sont retournées. */
    static reglesNettoyage() {
      return readReferenceTable(REGLES_NETTOYAGE_SHEET_NAME, REGLES_NETTOYAGE_SCHEMA, "reglesNettoyage").filter((r) => r.actif);
    }
    static documents(filtre) {
      let all = documentsRepo().findAll();
      if (filtre == null ? void 0 : filtre.projetCode) all = all.filter((d) => d.projetCode === filtre.projetCode);
      if (filtre == null ? void 0 : filtre.typeCode) all = all.filter((d) => d.typeCode === filtre.typeCode);
      if (filtre == null ? void 0 : filtre.confidentialite) all = all.filter((d) => d.confidentialite === filtre.confidentialite);
      if (filtre == null ? void 0 : filtre.statutDocument) all = all.filter((d) => d.statutDocument === filtre.statutDocument);
      return all;
    }
    static threads(filtre) {
      let all = threadsRepo().findAll();
      if (filtre == null ? void 0 : filtre.projetCode) all = all.filter((t) => t.projetCode === filtre.projetCode);
      if (filtre == null ? void 0 : filtre.regime) all = all.filter((t) => t.regime === filtre.regime);
      if (filtre == null ? void 0 : filtre.confidentialite) all = all.filter((t) => t.confidentialite === filtre.confidentialite);
      return all;
    }
    /** Résolution générique par code contre l'une des tables de référence. */
    static resolve(collection, code) {
      const needle = code.trim().toUpperCase();
      switch (collection) {
        case "projets":
          return _Referentiel.projets().find((p) => p.code === needle) || null;
        case "themes":
          return _Referentiel.themes().find((t) => t.code === needle) || null;
        case "sousThemes":
          return _Referentiel.sousThemes().find((s) => s.code === needle) || null;
        case "logiciels":
          return _Referentiel.logiciels().find((l) => l.code === needle) || null;
        case "personnes":
          return _Referentiel.personnes().find((p) => p.code === needle) || null;
        default:
          return null;
      }
    }
    /** À appeler après toute écriture dans une table de référence — les registres à ID généré (DOCUMENTS...) ne sont jamais mis en cache ici. */
    static invalidateCache() {
      const cache = CacheService.getScriptCache();
      REFERENCE_TABLE_CACHE_KEYS.forEach((key) => cache.remove(`referentiel:${key}:${CACHE_VERSION}`));
    }
  };
  function documentsRepo() {
    return new SheetRepository(referentielId(), DOCUMENTS_SHEET_NAME, DOCUMENTS_SCHEMA, () => Ids.next("DOC"));
  }
  function threadsRepo() {
    return new SheetRepository(referentielId(), THREADS_SHEET_NAME, THREADS_SCHEMA, () => Ids.next("THR"));
  }
  function mailsRepo() {
    return new SheetRepository(referentielId(), MAILS_SHEET_NAME, MAILS_SCHEMA, () => Ids.next("MSG"));
  }

  // ../core/src/jobs/index.ts
  var MAX_ATTEMPTS = 3;
  var JobRunner = class _JobRunner {
    static run(handler) {
      const startTime = Date.now();
      const props = PropertiesService.getScriptProperties();
      const cursorKey = `job:${handler.name}:cursor`;
      const attemptsKey = `job:${handler.name}:attempts`;
      const quarantineKey = `job:${handler.name}:quarantine`;
      const items = handler.enumerate();
      let cursor = Number(props.getProperty(cursorKey) || "0");
      if (cursor >= items.length) cursor = 0;
      const attempts = JSON.parse(props.getProperty(attemptsKey) || "{}");
      const quarantineSet = new Set(JSON.parse(props.getProperty(quarantineKey) || "[]"));
      let processed = 0;
      let failed = 0;
      let index = cursor;
      let batchCount = 0;
      while (index < items.length && batchCount < handler.batchSize) {
        if (Date.now() - startTime > handler.maxRuntimeMs) break;
        const item = items[index];
        const key = _JobRunner.keyOf(item);
        if (quarantineSet.has(key)) {
          index++;
          continue;
        }
        try {
          handler.process(item);
          processed++;
          delete attempts[key];
        } catch (e) {
          failed++;
          attempts[key] = (attempts[key] || 0) + 1;
          Logger.log(`[job:${handler.name}] item "${key}" failed (attempt ${attempts[key]}): ${e instanceof Error ? e.message : String(e)}`);
          if (attempts[key] > MAX_ATTEMPTS) {
            quarantineSet.add(key);
            delete attempts[key];
            Logger.log(`[job:${handler.name}] item "${key}" quarantined after ${MAX_ATTEMPTS} failed attempts.`);
          }
        }
        batchCount++;
        index++;
      }
      props.setProperty(cursorKey, String(index >= items.length ? 0 : index));
      props.setProperty(attemptsKey, JSON.stringify(attempts));
      props.setProperty(quarantineKey, JSON.stringify(Array.from(quarantineSet)));
      return {
        processed,
        failed,
        remaining: Math.max(items.length - index, 0),
        quarantined: Array.from(quarantineSet),
        durationMs: Date.now() - startTime
      };
    }
    static keyOf(item) {
      if (typeof item === "string") return item;
      if (item && typeof item === "object" && "id" in item) {
        return String(item.id);
      }
      return JSON.stringify(item);
    }
    /** Vide la quarantaine d'un job — geste manuel après correction du problème sous-jacent, jamais d'auto-résolution silencieuse. */
    static clearQuarantine(jobName) {
      PropertiesService.getScriptProperties().deleteProperty(`job:${jobName}:quarantine`);
    }
    /** Remet le curseur à zéro (ex: après un changement de périmètre de scan). */
    static resetCursor(jobName) {
      PropertiesService.getScriptProperties().deleteProperty(`job:${jobName}:cursor`);
    }
  };

  // ../core/src/drive/index.ts
  var DriveIndex = class _DriveIndex {
    /** MD5 du texte extrait, normalisé agressivement (espaces réduits) — jamais des octets du fichier source. */
    static contentHash(extractedText) {
      const normalized = extractedText.trim().replace(/\s+/g, " ");
      const digestBytes = Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, normalized);
      return digestBytes.map((b) => (b & 255).toString(16).padStart(2, "0")).join("");
    }
    static hasChanged(previousHash, newText) {
      return _DriveIndex.contentHash(newText) !== previousHash;
    }
    /** Écrase un fichier Markdown existant du même nom dans ce dossier, ou le crée s'il n'existe pas. Retourne son ID Drive (stable). */
    static writeMarkdown(folderId, filename, content) {
      return _DriveIndex.writeOrOverwrite(folderId, filename, content);
    }
    /** Même mécanique que writeMarkdown, pour le contenu brut (ex: corps de mail nettoyé) plutôt qu'un Markdown destiné au GEM. */
    static writeContent(folderId, filename, content) {
      return _DriveIndex.writeOrOverwrite(folderId, filename, content);
    }
    static writeOrOverwrite(folderId, filename, content) {
      const folder = DriveApp.getFolderById(folderId);
      const existing = folder.getFilesByName(filename);
      if (existing.hasNext()) {
        const file = existing.next();
        file.setContent(content);
        return file.getId();
      }
      const created = folder.createFile(filename, content, MimeType.PLAIN_TEXT);
      return created.getId();
    }
    /** Droits d'écriture constatés sur un fichier — utilisé par le fallback lecture-seule de backlog (§5.3, point 5). */
    static isWritable(fileId) {
      try {
        const file = DriveApp.getFileById(fileId);
        const email = Session.getActiveUser().getEmail();
        const access = file.getAccess(email);
        return access === DriveApp.Permission.EDIT || access === DriveApp.Permission.OWNER;
      } catch (e) {
        throw new ExtractionError(`Could not check write access for file ${fileId}: ${e instanceof Error ? e.message : String(e)}`);
      }
    }
  };

  // ../core/src/log/index.ts
  var LOG_SHEET_NAME = "LOGS";
  var MAX_LOG_ROWS = 1e4;
  var LOG_HEADERS = ["Timestamp", "Level", "Module", "Message", "Detail"];
  var _Logger_ = class _Logger_ {
    static info(module, message, detail = "") {
      _Logger_.push("INFO", module, message, detail);
    }
    static warn(module, message, detail = "") {
      _Logger_.push("WARN", module, message, detail);
    }
    static error(module, message, detail = "") {
      _Logger_.push("ERROR", module, message, detail);
    }
    static push(level, module, message, detail) {
      const entry = { timestamp: (/* @__PURE__ */ new Date()).toISOString(), level, module, message, detail };
      _Logger_.buffer.push(entry);
      Logger.log(`[${level}] ${module}: ${message}${detail ? " \u2014 " + detail : ""}`);
    }
    /** Vide le buffer en une seule écriture dans la feuille LOGS du classeur donné. À appeler en fin d'exécution. */
    static flush(spreadsheetId) {
      if (_Logger_.buffer.length === 0) return;
      const entries = _Logger_.buffer;
      _Logger_.buffer = [];
      try {
        const ss = SpreadsheetApp.openById(spreadsheetId);
        let sheet = ss.getSheetByName(LOG_SHEET_NAME);
        if (!sheet) {
          sheet = ss.insertSheet(LOG_SHEET_NAME);
          sheet.getRange(1, 1, 1, LOG_HEADERS.length).setValues([LOG_HEADERS]).setFontWeight("bold");
          sheet.setFrozenRows(1);
        }
        const rows = entries.map((e) => [e.timestamp, e.level, e.module, e.message, e.detail]);
        sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, LOG_HEADERS.length).setValues(rows);
        const lastRow = sheet.getLastRow();
        if (lastRow > MAX_LOG_ROWS + 1) {
          sheet.deleteRows(2, lastRow - MAX_LOG_ROWS - 1);
        }
      } catch (e) {
        Logger.log("LOG FLUSH FAILED: " + (e instanceof Error ? e.message : String(e)));
      }
    }
    /**
     * Enveloppe un déclencheur (trigger temporel) : capture toute exception
     * non gérée, la journalise, envoie un mail récapitulatif à `notifyEmail`,
     * puis vide le journal — pour ne jamais laisser un scan planifié échouer
     * en silence pendant des semaines (ARCHITECTURE.md §4.8).
     */
    static runTrigger(spreadsheetId, module, notifyEmail, fn) {
      try {
        fn();
      } catch (e) {
        const message = e instanceof Error ? e.message : String(e);
        const stack = e instanceof Error && e.stack ? e.stack : "";
        _Logger_.error(module, "Exception non captur\xE9e dans un trigger", message);
        try {
          MailApp.sendEmail({
            to: notifyEmail,
            subject: `[plm-toolkit] \xC9chec du trigger "${module}"`,
            body: `Le trigger "${module}" a lev\xE9 une exception non captur\xE9e :

${message}

${stack}`
          });
        } catch (mailError) {
          Logger.log("\xC9chec envoi mail r\xE9capitulatif : " + (mailError instanceof Error ? mailError.message : String(mailError)));
        }
      } finally {
        _Logger_.flush(spreadsheetId);
      }
    }
  };
  _Logger_.buffer = [];
  var Logger_ = _Logger_;

  // src/extractors/index.ts
  function extractContent(fileId, mimeType) {
    try {
      if (mimeType === MimeType.GOOGLE_DOCS) {
        return { text: DocumentApp.openById(fileId).getBody().getText() };
      }
      if (mimeType === MimeType.GOOGLE_SHEETS) {
        let text = "";
        SpreadsheetApp.openById(fileId).getSheets().forEach((sheet) => {
          sheet.getDataRange().getDisplayValues().forEach((row) => {
            text += row.filter(String).join(" | ") + "\n";
          });
        });
        return { text };
      }
      if (mimeType === MimeType.GOOGLE_SLIDES) {
        let text = "";
        SlidesApp.openById(fileId).getSlides().forEach((slide) => {
          slide.getShapes().forEach((shape) => {
            try {
              if (shape.getText) text += shape.getText().asString() + "\n";
            } catch {
            }
          });
        });
        return { text };
      }
      if (mimeType === MimeType.PDF) {
        const blob = DriveApp.getFileById(fileId).getBlob();
        const tempFile = Drive.Files.create({ name: "Temp OCR", mimeType: MimeType.GOOGLE_DOCS }, blob);
        const text = DocumentApp.openById(tempFile.id).getBody().getText();
        Drive.Files.remove(tempFile.id);
        return { text };
      }
      return { text: "" };
    } catch (e) {
      throw new ExtractionError(`Failed to extract content from ${fileId} (${mimeType}): ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  var PRIVATE_USE_AREA_PATTERN = new RegExp("[\\uE000-\\uF8FF]", "g");
  var NBSP = String.fromCharCode(160);
  function cleanExtractedText(rawText) {
    if (!rawText) return "";
    return rawText.replace(PRIVATE_USE_AREA_PATTERN, "").split(NBSP).join(" ").replace(/[ \t]{2,}/g, " ").replace(/^\s*[\r\n]/gm, "").replace(/\n{3,}/g, "\n\n").trim();
  }

  // src/classifier/index.ts
  function classifyDocument(input) {
    const rules = Referentiel.reglesClassification();
    const haystack = `${input.title}
${input.text}`;
    let projetCode = "";
    const themes = /* @__PURE__ */ new Set();
    const sousThemes = /* @__PURE__ */ new Set();
    const logiciels = /* @__PURE__ */ new Set();
    rules.forEach((rule) => {
      let regex;
      try {
        regex = new RegExp(rule.pattern, "i");
      } catch {
        return;
      }
      if (!regex.test(haystack)) return;
      if (rule.champ === "projetCode" && !projetCode) projetCode = rule.valeur;
      if (rule.champ === "themes") themes.add(rule.valeur);
      if (rule.champ === "sousThemes") sousThemes.add(rule.valeur);
      if (rule.champ === "logiciels") logiciels.add(rule.valeur);
    });
    return {
      projetCode,
      themes: Array.from(themes),
      sousThemes: Array.from(sousThemes),
      logiciels: Array.from(logiciels)
    };
  }

  // src/discovery/index.ts
  function enumerateScanFolderFiles() {
    const config = getConfig();
    const files = [];
    const seenFolderIds = /* @__PURE__ */ new Set();
    const queue = config.scanFolderIds.map((id) => ({
      folderId: id,
      isMeetingNote: !!config.meetingNotesFolderId && id === config.meetingNotesFolderId
    }));
    while (queue.length) {
      const current = queue.shift();
      if (seenFolderIds.has(current.folderId)) continue;
      seenFolderIds.add(current.folderId);
      const folder = DriveApp.getFolderById(current.folderId);
      const subfolders = folder.getFolders();
      while (subfolders.hasNext()) {
        const sub = subfolders.next();
        queue.push({ folderId: sub.getId(), isMeetingNote: current.isMeetingNote });
      }
      const it = folder.getFiles();
      while (it.hasNext()) {
        const file = it.next();
        files.push({
          fileId: file.getId(),
          name: file.getName(),
          mimeType: file.getMimeType(),
          url: file.getUrl(),
          // @types/google-apps-script type ce retour en GoogleAppsScript.Base.Date,
          // un type distinct du Date global (bien qu'identique à l'exécution) —
          // cast pour éviter de propager ce type spécifique GAS dans DiscoveredFile.
          lastUpdated: file.getLastUpdated(),
          isMeetingNote: current.isMeetingNote
        });
      }
    }
    return files.sort((a, b) => a.fileId < b.fileId ? -1 : a.fileId > b.fileId ? 1 : 0);
  }
  function resolveTypeCode(file) {
    if (file.isMeetingNote) return "NOTE_REUNION";
    const match = Referentiel.typesDoc().find((t) => t.mimeTypes.includes(file.mimeType));
    return match ? match.code : "AUTRE";
  }
  function processDiscoveredFile(file) {
    const repo = documentsRepo();
    const existing = repo.findAll().find((d) => d.driveId === file.fileId) || null;
    const rawText = extractContent(file.fileId, file.mimeType).text;
    const cleanedText = cleanExtractedText(rawText);
    const newHash = DriveIndex.contentHash(cleanedText);
    if (existing && !DriveIndex.hasChanged(existing.contentHash, cleanedText)) {
      return;
    }
    const typeCode = resolveTypeCode(file);
    const classification = classifyDocument({ title: file.name, text: cleanedText });
    const patch = {
      driveId: file.fileId,
      url: file.url,
      titre: file.name,
      mimeType: file.mimeType,
      typeCode,
      projetCode: classification.projetCode,
      themes: classification.themes,
      sousThemes: classification.sousThemes,
      logiciels: classification.logiciels,
      dateDocument: file.lastUpdated.toISOString(),
      contentHash: newHash,
      dateScan: (/* @__PURE__ */ new Date()).toISOString(),
      statutScan: "scanne",
      statutDocument: "actif",
      // Documents : 'normal' par défaut — l'inverse du régime mail, dont le défaut est 'restreint' (§5.2.2).
      confidentialite: "normal",
      inscriptible: DriveIndex.isWritable(file.fileId)
    };
    if (existing) {
      repo.update(existing.id, patch);
    } else {
      repo.insert({
        ...patch,
        auteur: "",
        remplacePar: ""
      });
    }
  }

  // src/mail/labels.ts
  var INACTIVE_STATUSES = /* @__PURE__ */ new Set(["inactif", "termine", "termin\xE9", "abandonne", "abandonn\xE9"]);
  function listActiveProjectLabels() {
    return Referentiel.projets().filter((p) => p.gmailLabelId && !INACTIVE_STATUSES.has((p.statut || "").trim().toLowerCase())).map((p) => ({ projet: p, labelId: p.gmailLabelId }));
  }
  var permanentLabelIdCache;
  function resolvePermanentLabelId(permanentLabelName) {
    if (permanentLabelIdCache !== void 0) return permanentLabelIdCache;
    const list = Gmail.Users.Labels.list("me");
    const match = (list.labels || []).find((l) => l.name === permanentLabelName);
    permanentLabelIdCache = (match == null ? void 0 : match.id) || null;
    return permanentLabelIdCache;
  }

  // src/mail/clean.ts
  function cleanMailBody(rawBody) {
    const rules = Referentiel.reglesNettoyage();
    let text = rawBody;
    rules.filter((r) => r.type === "citation").forEach((rule) => {
      text = cutAtFirstMatch(text, rule.pattern);
    });
    const cutRules = rules.filter((r) => r.type === "signature" || r.type === "mention_legale");
    let earliestCutIndex = -1;
    cutRules.forEach((rule) => {
      const index = safeSearchIndex(text, rule.pattern);
      if (index !== -1 && (earliestCutIndex === -1 || index < earliestCutIndex)) {
        earliestCutIndex = index;
      }
    });
    if (earliestCutIndex !== -1) text = text.slice(0, earliestCutIndex);
    return text.trim();
  }
  function cutAtFirstMatch(text, pattern) {
    const index = safeSearchIndex(text, pattern);
    return index === -1 ? text : text.slice(0, index);
  }
  function safeSearchIndex(text, pattern) {
    try {
      const regex = new RegExp(pattern, "im");
      const match = regex.exec(text);
      return match ? match.index : -1;
    } catch {
      return -1;
    }
  }
  function extractPlainTextBody(payload) {
    var _a;
    if (!payload) return "";
    if (payload.mimeType === "text/plain" && ((_a = payload.body) == null ? void 0 : _a.data)) {
      return decodeBase64Url(payload.body.data);
    }
    for (const part of payload.parts || []) {
      const found = extractPlainTextBody(part);
      if (found) return found;
    }
    return "";
  }
  function decodeBase64Url(data) {
    const normalized = data.replace(/-/g, "+").replace(/_/g, "/");
    try {
      return Utilities.newBlob(Utilities.base64Decode(normalized)).getDataAsString("UTF-8");
    } catch {
      return "";
    }
  }

  // src/mail/fetch.ts
  var MAX_THREADS_PER_PROJECT_PER_RUN = 25;
  function fetchAndIngestMailThreads() {
    const config = getConfig();
    const projectLabels = listActiveProjectLabels();
    const permanentLabelId = resolvePermanentLabelId(config.mailPermanentLabel);
    const windowStartMs = Date.now() - config.mailWindowDays * 864e5;
    const existingThreads = threadsRepo().findAll();
    const existingByGmailId = new Map(existingThreads.map((t) => [t.gmailThreadId, t]));
    const result = { threadsUpdated: 0, messagesIngested: 0, promoted: 0, windowExits: [], skippedNotWhitelisted: 0 };
    existingThreads.forEach((t) => {
      if (t.regime === "permanent") return;
      const lastMs = new Date(t.dateDernierMessage).getTime();
      if (!isNaN(lastMs) && lastMs < windowStartMs) result.windowExits.push(t.id);
    });
    projectLabels.forEach(({ projet, labelId }) => {
      const page = Gmail.Users.Threads.list("me", { labelIds: [labelId], maxResults: MAX_THREADS_PER_PROJECT_PER_RUN });
      (page.threads || []).forEach((stub) => {
        processThread(stub.id, projet.code, permanentLabelId, windowStartMs, existingByGmailId, config.mailSenderWhitelist, config.contentFolderId, result);
      });
    });
    return result;
  }
  function processThread(gmailThreadId, projetCode, permanentLabelId, windowStartMs, existingByGmailId, senderWhitelist, contentFolderId, result) {
    const full = Gmail.Users.Threads.get("me", gmailThreadId, { format: "full" });
    const messages = full.messages || [];
    if (messages.length === 0) return;
    const existing = existingByGmailId.get(gmailThreadId) || null;
    const lastMessage = messages[messages.length - 1];
    const dateDernierMessage = new Date(Number(lastMessage.internalDate)).toISOString();
    const isPermanentNow = !!permanentLabelId && messages.some((m) => (m.labelIds || []).includes(permanentLabelId));
    const regime = (existing == null ? void 0 : existing.regime) === "permanent" || isPermanentNow ? "permanent" : "fenetre";
    const withinWindow = regime === "permanent" || new Date(dateDernierMessage).getTime() >= windowStartMs;
    if (!withinWindow) return;
    const dernierHistoryId = String(full.historyId || "");
    const unchanged = !!existing && existing.nbMessages === messages.length && existing.dernierHistoryId === dernierHistoryId;
    if (unchanged) return;
    const senders = messages.map((m) => headerValue(m, "From").toLowerCase());
    const isWhitelisted = senderWhitelist.length === 0 || senders.some((from) => senderWhitelist.some((rule) => rule.startsWith("@") ? from.includes(rule) : from.includes(rule)));
    if (!isWhitelisted) {
      result.skippedNotWhitelisted++;
      return;
    }
    if ((existing == null ? void 0 : existing.regime) === "fenetre" && regime === "permanent") result.promoted++;
    const cleanedBody = messages.slice(-3).map((m) => cleanMailBody(extractPlainTextBody(m.payload))).filter(Boolean).join("\n\n---\n\n");
    const contentFileId = DriveIndex.writeContent(contentFolderId, `thread-${gmailThreadId}.md`, cleanedBody || "Aucun contenu.");
    const threadPatch = {
      gmailThreadId,
      sujet: headerValue(lastMessage, "Subject") || (existing == null ? void 0 : existing.sujet) || "",
      // Une phrase de résumé (§4.3.4) : jamais générée automatiquement ici (§1, aucun appel modèle) — laissée à compléter à la main dans la feuille THREADS.
      resume: (existing == null ? void 0 : existing.resume) || "",
      projetCode,
      themes: (existing == null ? void 0 : existing.themes) || [],
      sousThemes: (existing == null ? void 0 : existing.sousThemes) || [],
      logiciels: (existing == null ? void 0 : existing.logiciels) || [],
      participants: (existing == null ? void 0 : existing.participants) || resolveParticipants(messages),
      dateDebut: (existing == null ? void 0 : existing.dateDebut) || new Date(Number(messages[0].internalDate)).toISOString(),
      dateDernierMessage,
      nbMessages: messages.length,
      dernierHistoryId,
      contentFileId,
      regime,
      // Défaut 'restreint', l'inverse du régime documents (§5.2.2) — un passage à 'normal' reste un geste explicite, jamais automatique ici.
      confidentialite: (existing == null ? void 0 : existing.confidentialite) || "restreint",
      statutScan: "scanne",
      dateScan: (/* @__PURE__ */ new Date()).toISOString()
    };
    let threadId;
    if (existing) {
      threadsRepo().update(existing.id, threadPatch);
      threadId = existing.id;
    } else {
      const created = threadsRepo().insert(threadPatch);
      threadId = created.id;
      existingByGmailId.set(gmailThreadId, created);
    }
    result.threadsUpdated++;
    result.messagesIngested += ingestNewMails(threadId, messages);
  }
  function ingestNewMails(threadId, messages) {
    const repo = mailsRepo();
    const known = new Set(repo.findAll().filter((m) => m.threadId === threadId).map((m) => m.gmailMessageId));
    const toInsert = messages.filter((m) => !known.has(m.id)).map((m) => ({
      threadId,
      gmailMessageId: m.id,
      expediteur: headerValue(m, "From"),
      date: new Date(Number(m.internalDate)).toISOString(),
      hasAttachments: hasAttachments(m.payload),
      dateExtraction: (/* @__PURE__ */ new Date()).toISOString()
    }));
    if (toInsert.length > 0) repo.insertMany(toInsert);
    return toInsert.length;
  }
  function headerValue(message, name) {
    var _a, _b;
    return ((_b = (((_a = message.payload) == null ? void 0 : _a.headers) || []).find((h) => h.name === name)) == null ? void 0 : _b.value) || "";
  }
  function hasAttachments(payload) {
    if (!payload) return false;
    if (payload.filename) return true;
    return (payload.parts || []).some(hasAttachments);
  }
  function resolveParticipants(messages) {
    const emails = /* @__PURE__ */ new Set();
    messages.forEach((m) => {
      ["From", "To", "Cc"].forEach((headerName) => {
        const raw = headerValue(m, headerName);
        raw.split(",").map((s) => {
          var _a;
          return (_a = (s.match(/<([^>]+)>/) || [, s])[1]) == null ? void 0 : _a.trim().toLowerCase();
        }).filter((e) => !!e).forEach((e) => emails.add(e));
      });
    });
    return Array.from(emails).map((email) => {
      const personne = Referentiel.personneByEmail(email);
      return personne ? personne.code : `?${email}`;
    });
  }

  // src/renderer/index.ts
  var GEM_TOKEN_BUDGET = 1e6;
  function renderMarkdown() {
    const config = getConfig();
    const mailWindowDays = config.mailWindowDays;
    const documents = Referentiel.documents({ statutDocument: "actif" }).filter((d) => d.confidentialite !== "restreint");
    const threads = Referentiel.threads().filter((t) => t.confidentialite !== "restreint" && isWithinWindowOrPermanent(t, mailWindowDays));
    const projets = Referentiel.projets();
    const byProjet = /* @__PURE__ */ new Map();
    const bucket = (code) => {
      if (!byProjet.has(code)) byProjet.set(code, { docs: [], threads: [] });
      return byProjet.get(code);
    };
    documents.forEach((d) => bucket(d.projetCode || "NON_CLASSE").docs.push(d));
    threads.forEach((t) => bucket(t.projetCode || "NON_CLASSE").threads.push(t));
    const filesWritten = [];
    let totalTokens = 0;
    byProjet.forEach((entry, projetCode) => {
      if (entry.docs.length === 0 && entry.threads.length === 0) return;
      const projet = projets.find((p) => p.code === projetCode);
      const label = (projet == null ? void 0 : projet.libelle) || projetCode;
      const indexContent = renderIndex(label, entry.docs, entry.threads);
      const indexFileName = `INDEX_${projetCode}.md`;
      DriveIndex.writeMarkdown(config.markdownFolderId, indexFileName, indexContent);
      filesWritten.push(indexFileName);
      totalTokens += estimateTokens(indexContent);
      const themeCodes = /* @__PURE__ */ new Set();
      entry.docs.forEach((d) => d.themes.forEach((t) => themeCodes.add(t)));
      entry.threads.forEach((t) => t.themes.forEach((t2) => themeCodes.add(t2)));
      themeCodes.forEach((themeCode) => {
        const themeDocs = entry.docs.filter((d) => d.themes.includes(themeCode));
        const themeThreads = entry.threads.filter((t) => t.themes.includes(themeCode));
        const content = renderThemeFile(label, themeCode, themeDocs, themeThreads);
        const fileName = `${projetCode}_${themeCode}.md`;
        DriveIndex.writeMarkdown(config.markdownFolderId, fileName, content);
        filesWritten.push(fileName);
        totalTokens += estimateTokens(content);
      });
      const untaggedDocs = entry.docs.filter((d) => d.themes.length === 0);
      const untaggedThreads = entry.threads.filter((t) => t.themes.length === 0);
      if (untaggedDocs.length > 0 || untaggedThreads.length > 0) {
        const content = renderThemeFile(label, "DIVERS", untaggedDocs, untaggedThreads);
        const fileName = `${projetCode}_DIVERS.md`;
        DriveIndex.writeMarkdown(config.markdownFolderId, fileName, content);
        filesWritten.push(fileName);
        totalTokens += estimateTokens(content);
      }
    });
    return { filesWritten, estimatedTokens: totalTokens, budgetUsedPercent: Math.round(totalTokens / GEM_TOKEN_BUDGET * 1e4) / 100 };
  }
  function isWithinWindowOrPermanent(thread, windowDays) {
    if (thread.regime === "permanent") return true;
    const lastMs = new Date(thread.dateDernierMessage).getTime();
    if (isNaN(lastMs)) return false;
    return Date.now() - lastMs <= windowDays * 864e5;
  }
  function renderIndex(projetLabel, docs, threads) {
    let md = `# INDEX \u2014 ${projetLabel}

`;
    md += `*Charg\xE9 syst\xE9matiquement dans le GEM \u2014 un r\xE9sum\xE9 d'une phrase par entr\xE9e. Le d\xE9tail est dans les fichiers par th\xE8me.*

`;
    md += `*Derni\xE8re g\xE9n\xE9ration : ${(/* @__PURE__ */ new Date()).toISOString()}*

---

`;
    if (docs.length > 0) {
      md += `## Documents

`;
      docs.forEach((d) => {
        md += `- **${d.titre}** (${d.typeCode}) \u2014 [Ouvrir](${d.url})${d.themes.length ? " \u2014 " + d.themes.join(", ") : ""}
`;
      });
      md += "\n";
    }
    if (threads.length > 0) {
      md += `## Fils de discussion

`;
      threads.forEach((t) => {
        const summary = t.resume || '(r\xE9sum\xE9 non saisi \u2014 compl\xE9ter la colonne "resume" de THREADS)';
        md += `- **${t.sujet}** \u2014 ${summary} (${t.nbMessages} message(s), dernier le ${t.dateDernierMessage.slice(0, 10)})
`;
      });
      md += "\n";
    }
    return md;
  }
  function renderThemeFile(projetLabel, themeCode, docs, threads) {
    let md = `# ${projetLabel} \u2014 ${themeCode}

`;
    md += `*Instruction GEM : en cas de contradiction entre sources, privil\xE9gier la date la plus r\xE9cente et signaler explicitement la contradiction.*

---

`;
    docs.forEach((d) => {
      md += frontMatterDocument(d) + "\n";
      md += `## ${d.titre}

\u{1F517} [Ouvrir le document](${d.url})

`;
      md += `(Contenu extrait non dupliqu\xE9 ici \u2014 voir DOCUMENTS.contentHash/dateScan dans le r\xE9f\xE9rentiel pour l'\xE9tat du dernier scan.)

---

`;
    });
    threads.forEach((t) => {
      md += frontMatterThread(t) + "\n";
      md += `## ${t.sujet}

${t.resume ? t.resume + "\n\n" : ""}`;
      md += `*${t.nbMessages} message(s), du ${t.dateDebut.slice(0, 10)} au ${t.dateDernierMessage.slice(0, 10)}.*

---

`;
    });
    return md;
  }
  function frontMatterThread(t) {
    return [
      "---",
      `id: ${t.id}`,
      `titre: ${t.sujet}`,
      "source: gmail",
      `url: https://mail.google.com/mail/u/0/#all/${t.gmailThreadId}`,
      "type: thread",
      `participants: [${t.participants.join(", ")}]`,
      `date_debut: ${t.dateDebut.slice(0, 10)}`,
      `date_dernier_message: ${t.dateDernierMessage.slice(0, 10)}`,
      `nb_messages: ${t.nbMessages}`,
      `date_scan: ${t.dateScan.slice(0, 10)}`,
      `projet: ${t.projetCode}`,
      `themes: [${t.themes.join(", ")}]`,
      `sous_themes: [${t.sousThemes.join(", ")}]`,
      `logiciels: [${t.logiciels.join(", ")}]`,
      `regime: ${t.regime}`,
      `statut: actif`,
      "remplace_par: null",
      "---"
    ].join("\n");
  }
  function frontMatterDocument(d) {
    return [
      "---",
      `id: ${d.id}`,
      `titre: ${d.titre}`,
      "source: drive",
      `url: ${d.url}`,
      `type: ${d.typeCode}`,
      `date_document: ${(d.dateDocument || "").slice(0, 10)}`,
      `date_scan: ${(d.dateScan || "").slice(0, 10)}`,
      `projet: ${d.projetCode}`,
      `themes: [${d.themes.join(", ")}]`,
      `sous_themes: [${d.sousThemes.join(", ")}]`,
      `logiciels: [${d.logiciels.join(", ")}]`,
      `statut: ${d.statutDocument}`,
      `remplace_par: ${d.remplacePar || "null"}`,
      "---"
    ].join("\n");
  }
  function estimateTokens(content) {
    return Math.ceil(content.length / 4);
  }

  // src/ui/index.html
  var ui_default = '<base target="_top">\n<style>/*__CSS__*/</style>\n\n<div class="app">\n  <header class="topbar">\n    <div class="topbar-title">\n      <span class="topbar-icon" data-icon="layers"></span>\n      <div>\n        <h1>MyAssistant-Rag</h1>\n        <p class="subtitle" data-i18n="app.subtitle"></p>\n      </div>\n    </div>\n    <div class="topbar-right">\n      <div class="lang-switch" id="lang-switch">\n        <button type="button" class="lang-btn" data-lang="fr">FR</button>\n        <button type="button" class="lang-btn" data-lang="en">EN</button>\n      </div>\n      <span id="build-badge" class="build-badge">\u2026</span>\n    </div>\n  </header>\n\n  <nav class="tabs">\n    <button type="button" class="tab active" data-tab="dashboard"><span data-icon="activity"></span> <span data-i18n="nav.dashboard"></span></button>\n    <button type="button" class="tab" data-tab="settings"><span data-icon="settings"></span> <span data-i18n="nav.settings"></span></button>\n  </nav>\n\n  <main>\n    <section id="tab-dashboard" class="tab-panel active">\n      <div class="grid">\n        <article class="card">\n          <div class="card-head">\n            <span class="card-icon" data-icon="hardDrive"></span>\n            <h2 data-i18n="drive.title"></h2>\n          </div>\n          <p data-i18n="drive.desc"></p>\n          <button id="btn-drive-scan" type="button" class="btn-primary" data-i18n="action.runScan"></button>\n          <div id="drive-result" class="stat-list"></div>\n        </article>\n\n        <article class="card">\n          <div class="card-head">\n            <span class="card-icon" data-icon="mail"></span>\n            <h2 data-i18n="mail.title"></h2>\n          </div>\n          <p data-i18n="mail.desc"></p>\n          <button id="btn-mail-scan" type="button" class="btn-primary" data-i18n="action.runScan"></button>\n          <div id="mail-result" class="stat-list"></div>\n        </article>\n\n        <article class="card">\n          <div class="card-head">\n            <span class="card-icon" data-icon="fileText"></span>\n            <h2 data-i18n="markdown.title"></h2>\n          </div>\n          <p data-i18n="markdown.desc"></p>\n          <button id="btn-render" type="button" class="btn-primary" data-i18n="action.generate"></button>\n          <div id="render-result" class="stat-list"></div>\n        </article>\n\n        <article class="card card-wide">\n          <div class="card-head">\n            <span class="card-icon" data-icon="alertTriangle"></span>\n            <h2 data-i18n="status.title"></h2>\n            <button id="btn-status" type="button" class="btn-ghost btn-small"><span data-icon="refreshCw"></span> <span data-i18n="action.refresh"></span></button>\n          </div>\n          <div id="status-result" class="stat-list"></div>\n        </article>\n      </div>\n    </section>\n\n    <section id="tab-settings" class="tab-panel">\n      <article class="card card-wide">\n        <div class="card-head">\n          <span class="card-icon" data-icon="settings"></span>\n          <h2 data-i18n="settings.title"></h2>\n        </div>\n        <p data-i18n="settings.desc"></p>\n        <div id="config-fields"></div>\n        <button id="btn-save-config" type="button" class="btn-primary" data-i18n="action.save"></button>\n        <div id="config-result" class="stat-list"></div>\n      </article>\n    </section>\n  </main>\n</div>\n\n<script>/*__JS__*/<\/script>\n';

  // src/ui/styles.css
  var styles_default = ":root {\n  --bg: #f5f6f8;\n  --panel: #ffffff;\n  --border: #dfe3e8;\n  --text: #1f2430;\n  --text-muted: #6b7280;\n  --primary: #4f8cff;\n  --primary-dark: #3b6fd6;\n  --success: #0ca30c;\n  --success-bg: #e6f7ef;\n  --warning: #b9770e;\n  --warning-bg: #fff6e0;\n  --danger: #d03b3b;\n  --danger-bg: #fdecec;\n  --radius: 10px;\n}\n\n* { box-sizing: border-box; }\n\nbody {\n  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;\n  background: var(--bg);\n  color: var(--text);\n  margin: 0;\n}\n\n.app { max-width: 880px; margin: 0 auto; padding: 0 20px 48px; }\n\n.icon { width: 16px; height: 16px; flex-shrink: 0; vertical-align: -3px; }\n\n.topbar {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  padding: 24px 0 18px;\n}\n.topbar-title { display: flex; align-items: center; gap: 12px; }\n.topbar-icon {\n  width: 36px; height: 36px;\n  display: flex; align-items: center; justify-content: center;\n  background: var(--primary);\n  color: #fff;\n  border-radius: 9px;\n}\n.topbar-icon .icon { width: 20px; height: 20px; }\n.topbar h1 { font-size: 19px; margin: 0; }\n.subtitle { color: var(--text-muted); font-size: 12.5px; margin: 2px 0 0; }\n\n.topbar-right { display: flex; align-items: center; gap: 8px; }\n\n.build-badge {\n  font-size: 11px;\n  color: var(--text-muted);\n  background: var(--panel);\n  border: 1px solid var(--border);\n  border-radius: 999px;\n  padding: 4px 10px;\n  white-space: nowrap;\n}\n\n.lang-switch {\n  display: inline-flex;\n  border: 1px solid var(--border);\n  border-radius: 999px;\n  overflow: hidden;\n}\n.lang-btn {\n  background: var(--panel);\n  border: none;\n  color: var(--text-muted);\n  font-size: 11px;\n  font-weight: 600;\n  padding: 5px 10px;\n}\n.lang-btn.active { background: var(--primary); color: #fff; }\n\n.tabs { display: flex; gap: 4px; border-bottom: 1px solid var(--border); margin-bottom: 20px; }\n.tab {\n  display: inline-flex; align-items: center; gap: 6px;\n  background: none; border: none; cursor: pointer;\n  padding: 9px 14px;\n  font-size: 13px; font-weight: 500;\n  color: var(--text-muted);\n  border-bottom: 2px solid transparent;\n  margin-bottom: -1px;\n}\n.tab:hover { color: var(--text); }\n.tab.active { color: var(--primary); border-bottom-color: var(--primary); }\n\n.tab-panel { display: none; }\n.tab-panel.active { display: block; }\n\n.grid {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));\n  gap: 14px;\n}\n\n.card {\n  background: var(--panel);\n  border: 1px solid var(--border);\n  border-radius: var(--radius);\n  padding: 16px 18px;\n  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03);\n}\n.card-wide { grid-column: 1 / -1; }\n\n.card-head { display: flex; align-items: center; gap: 8px; margin-bottom: 6px; }\n.card-head h2 { font-size: 14px; margin: 0; flex: 1; }\n.card-icon {\n  width: 26px; height: 26px;\n  display: flex; align-items: center; justify-content: center;\n  background: #eef2fb;\n  color: var(--primary);\n  border-radius: 7px;\n}\n.card-icon .icon { width: 15px; height: 15px; }\n\n.card p { font-size: 12.5px; color: var(--text-muted); margin: 0 0 12px; line-height: 1.5; }\n.card code { background: #f1f3f4; border-radius: 4px; padding: 1px 5px; font-size: 11.5px; }\n\nbutton {\n  font-family: inherit;\n  cursor: pointer;\n  border-radius: 7px;\n  font-size: 13px;\n}\n.btn-primary {\n  background: var(--primary);\n  color: #fff;\n  border: none;\n  padding: 8px 14px;\n  font-weight: 500;\n}\n.btn-primary:hover { background: var(--primary-dark); }\n.btn-primary:disabled { opacity: 0.55; cursor: default; }\n.btn-ghost {\n  background: none;\n  border: 1px solid var(--border);\n  color: var(--text);\n  padding: 6px 10px;\n  display: inline-flex; align-items: center; gap: 5px;\n}\n.btn-ghost:hover { background: #f0f2f5; }\n.btn-small { font-size: 12px; }\n\n.stat-list { margin-top: 12px; display: flex; flex-direction: column; gap: 6px; }\n.stat-row {\n  display: flex; align-items: center; justify-content: space-between;\n  font-size: 12.5px;\n  padding: 5px 0;\n}\n.stat-row .stat-label { color: var(--text-muted); }\n.stat-row .stat-value { font-weight: 600; }\n\n.pill {\n  display: inline-flex; align-items: center; gap: 4px;\n  font-size: 11.5px; font-weight: 600;\n  padding: 3px 9px;\n  border-radius: 999px;\n}\n.pill .icon { width: 12px; height: 12px; }\n.pill-success { background: var(--success-bg); color: var(--success); }\n.pill-warning { background: var(--warning-bg); color: var(--warning); }\n.pill-danger { background: var(--danger-bg); color: var(--danger); }\n.pill-muted { background: #eef1f5; color: var(--text-muted); }\n\n.progress-track {\n  height: 6px;\n  border-radius: 999px;\n  background: #eef1f5;\n  overflow: hidden;\n  margin-top: 6px;\n}\n.progress-fill { height: 100%; border-radius: 999px; transition: width 0.3s; }\n.progress-fill.ok { background: var(--success); }\n.progress-fill.warn { background: var(--warning); }\n.progress-fill.danger { background: var(--danger); }\n\n.quarantine-list, .exit-list {\n  list-style: none;\n  margin: 4px 0 0;\n  padding: 0;\n  font-size: 12px;\n  color: var(--text-muted);\n}\n.quarantine-list li, .exit-list li {\n  padding: 3px 0;\n  border-top: 1px solid var(--border);\n}\n.quarantine-list li:first-child, .exit-list li:first-child { border-top: none; }\n\n.empty-hint { font-size: 12px; color: var(--text-muted); font-style: italic; }\n\n.form-field { margin-bottom: 14px; }\n.form-field label { display: block; font-size: 12.5px; font-weight: 600; margin-bottom: 4px; }\n.form-field input {\n  width: 100%; box-sizing: border-box;\n  border: 1px solid var(--border);\n  border-radius: 7px;\n  padding: 8px 10px;\n  font-size: 13px;\n}\n.form-field input:focus { outline: 2px solid rgba(79, 140, 255, 0.3); border-color: var(--primary); }\n.form-field .field-hint { font-size: 11px; color: var(--text-muted); margin-top: 4px; }\n\n.error-text { color: var(--danger); font-size: 12.5px; }\n";

  // src/ui/client.js
  var client_default = `// ----------------------------------------------------------------------
// i18n : dictionnaire FR/EN + s\xE9lecteur persistant (localStorage, par
// navigateur \u2014 pas une ScriptProperty, \xE7a n'a rien \xE0 voir avec la config
// partag\xE9e du d\xE9ploiement). data-i18n="cl\xE9" sur un \xE9l\xE9ment statique fixe
// son textContent ; le reste (contenu g\xE9n\xE9r\xE9 dynamiquement) appelle t()
// directement dans le code qui construit le HTML.
// ----------------------------------------------------------------------
var LANG_STORAGE_KEY = 'myassistant_lang';

var STRINGS = {
  fr: {
    'app.subtitle': 'D\xE9couverte Drive & Gmail, g\xE9n\xE9ration Markdown pour le GEM',
    'nav.dashboard': 'Tableau de bord',
    'nav.settings': 'R\xE9glages',
    'drive.title': 'D\xE9couverte Drive',
    'drive.desc': 'Balaie les dossiers configur\xE9s, extrait, classe, met \xE0 jour DOCUMENTS.',
    'mail.title': 'Ingestion Gmail',
    'mail.desc': 'Fils de discussion, fen\xEAtre glissante + promotion (\xA75.2). Aucune pi\xE8ce jointe automatique.',
    'markdown.title': 'Markdown (GEM)',
    'markdown.desc': 'R\xE9g\xE9n\xE8re INDEX_*.md et les fichiers par th\xE8me sur Drive.',
    'status.title': '\xC9tat & quarantaine',
    'settings.title': 'R\xE9glages',
    'settings.desc': "Propri\xE9t\xE9s de script de ce projet Apps Script \u2014 n'affecte que rag (voir ARCHITECTURE.md \xA74.4 : cloisonn\xE9, pas partag\xE9 avec backlog/planner).",
    'action.runScan': 'Lancer le scan',
    'action.generate': 'G\xE9n\xE9rer',
    'action.refresh': 'Rafra\xEEchir',
    'action.save': 'Enregistrer',
    'common.running': 'En cours\u2026',
    'common.loading': 'Chargement\u2026',
    'common.saving': 'Enregistrement\u2026',
    'common.saved': 'R\xE9glages enregistr\xE9s',
    'stat.processed': 'Trait\xE9s',
    'stat.failed': '\xC9checs',
    'stat.remaining': 'Restants',
    'stat.duration': 'Dur\xE9e',
    'stat.threadsUpdated': 'Fils mis \xE0 jour',
    'stat.messagesIngested': 'Messages ing\xE9r\xE9s',
    'stat.promoted': 'Promus en permanent',
    'stat.windowExits': 'Sortis de la fen\xEAtre',
    'stat.skippedWhitelist': 'Ignor\xE9s (liste blanche)',
    'stat.filesWritten': 'Fichiers \xE9crits',
    'stat.tokensEstimated': 'Tokens estim\xE9s',
    'stat.budget': 'Budget GEM',
    'stat.driveCursor': 'Curseur du scan Drive',
    'stat.quarantineCount': 'En quarantaine',
    'quarantine.empty': 'Aucun \xE9l\xE9ment en quarantaine.',
    'quarantine.clear': 'Vider la quarantaine',
    'quarantine.badge': 'en quarantaine',
    'unit.seconds': 's'
  },
  en: {
    'app.subtitle': 'Drive & Gmail discovery, Markdown generation for the GEM',
    'nav.dashboard': 'Dashboard',
    'nav.settings': 'Settings',
    'drive.title': 'Drive discovery',
    'drive.desc': 'Scans the configured folders, extracts, classifies, updates DOCUMENTS.',
    'mail.title': 'Gmail ingestion',
    'mail.desc': 'Thread-based, sliding window + promotion (\xA75.2). No attachment is ever ingested automatically.',
    'markdown.title': 'Markdown (GEM)',
    'markdown.desc': 'Regenerates INDEX_*.md and the per-theme files on Drive.',
    'status.title': 'Status & quarantine',
    'settings.title': 'Settings',
    'settings.desc': 'Script properties for this Apps Script project \u2014 only affects rag (see ARCHITECTURE.md \xA74.4: siloed, not shared with backlog/planner).',
    'action.runScan': 'Run scan',
    'action.generate': 'Generate',
    'action.refresh': 'Refresh',
    'action.save': 'Save',
    'common.running': 'Running\u2026',
    'common.loading': 'Loading\u2026',
    'common.saving': 'Saving\u2026',
    'common.saved': 'Settings saved',
    'stat.processed': 'Processed',
    'stat.failed': 'Failed',
    'stat.remaining': 'Remaining',
    'stat.duration': 'Duration',
    'stat.threadsUpdated': 'Threads updated',
    'stat.messagesIngested': 'Messages ingested',
    'stat.promoted': 'Promoted to permanent',
    'stat.windowExits': 'Dropped out of window',
    'stat.skippedWhitelist': 'Skipped (whitelist)',
    'stat.filesWritten': 'Files written',
    'stat.tokensEstimated': 'Estimated tokens',
    'stat.budget': 'GEM budget',
    'stat.driveCursor': 'Drive scan cursor',
    'stat.quarantineCount': 'Quarantined',
    'quarantine.empty': 'Nothing in quarantine.',
    'quarantine.clear': 'Clear quarantine',
    'quarantine.badge': 'quarantined',
    'unit.seconds': 's'
  }
};

var currentLang = localStorage.getItem(LANG_STORAGE_KEY) || (navigator.language && navigator.language.indexOf('fr') === 0 ? 'fr' : 'en');

function t(key) {
  return (STRINGS[currentLang] && STRINGS[currentLang][key]) || STRINGS.en[key] || key;
}

function applyTranslations() {
  document.querySelectorAll('[data-i18n]').forEach(function (el) {
    el.textContent = t(el.dataset.i18n);
  });
  document.querySelectorAll('.lang-btn').forEach(function (btn) {
    btn.classList.toggle('active', btn.dataset.lang === currentLang);
  });
  document.documentElement.lang = currentLang;
}

function setLang(lang) {
  currentLang = lang;
  localStorage.setItem(LANG_STORAGE_KEY, lang);
  applyTranslations();
  // Les zones de r\xE9sultat d\xE9j\xE0 affich\xE9es contiennent du texte fig\xE9 dans
  // l'ancienne langue : on les revide plut\xF4t que de les traduire en place,
  // plus simple et sans risque d'incoh\xE9rence partielle.
  ['drive-result', 'mail-result', 'render-result'].forEach(function (id) {
    document.getElementById(id).innerHTML = '';
  });
  refreshStatus();
  if (configFormLoaded) { configFormLoaded = false; loadConfigForm(); }
}

function wireLangSwitch() {
  document.querySelectorAll('.lang-btn').forEach(function (btn) {
    btn.addEventListener('click', function () { setLang(btn.dataset.lang); });
  });
}

// ----------------------------------------------------------------------
// Ic\xF4nes Feather (MIT, https://feathericons.com), en SVG inline \u2014 m\xEAme
// principe que packages/planner/src/ui/gantt-adapter.js.
// ----------------------------------------------------------------------
var ICON_PATHS = {
  layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline>',
  activity: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>',
  settings: '<circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>',
  hardDrive: '<line x1="22" y1="12" x2="2" y2="12"></line><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"></path><line x1="6" y1="16" x2="6.01" y2="16"></line><line x1="10" y1="16" x2="10.01" y2="16"></line>',
  mail: '<path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22 6 12 13 2 6"></polyline>',
  fileText: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline>',
  alertTriangle: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line>',
  refreshCw: '<polyline points="23 4 23 10 17 10"></polyline><polyline points="1 20 1 14 7 14"></polyline><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>',
  checkCircle: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline>'
};

function iconSvg(name) {
  var inner = ICON_PATHS[name];
  if (!inner) return '';
  return '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + '</svg>';
}

function applyStaticIcons() {
  document.querySelectorAll('[data-icon]').forEach(function (el) {
    el.insertAdjacentHTML('afterbegin', iconSvg(el.dataset.icon));
  });
}

function escapeHtml(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function errorMessage(err) {
  return err && err.message ? err.message : String(err);
}

function statRow(labelKey, value, tone) {
  var valueHtml = tone
    ? '<span class="pill pill-' + tone + '">' + escapeHtml(value) + '</span>'
    : '<span class="stat-value">' + escapeHtml(value) + '</span>';
  return '<div class="stat-row"><span class="stat-label">' + escapeHtml(t(labelKey)) + '</span>' + valueHtml + '</div>';
}

// ----------------------------------------------------------------------
// Onglets
// ----------------------------------------------------------------------
function wireTabs() {
  document.querySelectorAll('.tab').forEach(function (tab) {
    tab.addEventListener('click', function () {
      document.querySelectorAll('.tab').forEach(function (t2) { t2.classList.remove('active'); });
      document.querySelectorAll('.tab-panel').forEach(function (p) { p.classList.remove('active'); });
      tab.classList.add('active');
      document.getElementById('tab-' + tab.dataset.tab).classList.add('active');
      if (tab.dataset.tab === 'settings') loadConfigForm();
    });
  });
}

// ----------------------------------------------------------------------
// Actions du tableau de bord
// ----------------------------------------------------------------------
function runAction(buttonId, serverFn, onSuccess) {
  var button = document.getElementById(buttonId);
  button.addEventListener('click', function () {
    button.disabled = true;
    var originalKey = button.dataset.i18n;
    button.textContent = t('common.running');
    google.script.run
      .withSuccessHandler(function (payload) {
        button.disabled = false;
        button.textContent = t(originalKey);
        onSuccess(payload);
      })
      .withFailureHandler(function (err) {
        button.disabled = false;
        button.textContent = t(originalKey);
        onSuccess(null, err);
      })
      [serverFn]();
  });
}

function renderDriveResult(r, err) {
  var el = document.getElementById('drive-result');
  if (err) { el.innerHTML = '<div class="error-text">' + escapeHtml(errorMessage(err)) + '</div>'; return; }
  var html = statRow('stat.processed', r.processed) +
    statRow('stat.failed', r.failed, r.failed > 0 ? 'warning' : null) +
    statRow('stat.remaining', r.remaining) +
    statRow('stat.duration', Math.round(r.durationMs / 1000) + t('unit.seconds'));
  if (r.quarantined.length) {
    html += '<div class="pill pill-danger" style="margin-top:4px;">' + iconSvg('alertTriangle') + ' ' + r.quarantined.length + ' ' + escapeHtml(t('quarantine.badge')) + '</div>';
  }
  el.innerHTML = html;
}

function renderMailResult(r, err) {
  var el = document.getElementById('mail-result');
  if (err) { el.innerHTML = '<div class="error-text">' + escapeHtml(errorMessage(err)) + '</div>'; return; }
  var html = statRow('stat.threadsUpdated', r.threadsUpdated) +
    statRow('stat.messagesIngested', r.messagesIngested) +
    statRow('stat.promoted', r.promoted) +
    statRow('stat.windowExits', r.windowExits.length, r.windowExits.length ? 'warning' : null);
  if (r.skippedNotWhitelisted) html += statRow('stat.skippedWhitelist', r.skippedNotWhitelisted, 'muted');
  el.innerHTML = html;
}

function renderMarkdownResult(r, err) {
  var el = document.getElementById('render-result');
  if (err) { el.innerHTML = '<div class="error-text">' + escapeHtml(errorMessage(err)) + '</div>'; return; }
  var pct = Math.min(r.budgetUsedPercent, 100);
  var tone = r.budgetUsedPercent >= 90 ? 'danger' : r.budgetUsedPercent >= 70 ? 'warn' : 'ok';
  var html = statRow('stat.filesWritten', r.filesWritten.length) +
    statRow('stat.tokensEstimated', r.estimatedTokens.toLocaleString(currentLang === 'fr' ? 'fr-FR' : 'en-US')) +
    '<div class="stat-row"><span class="stat-label">' + escapeHtml(t('stat.budget')) + '</span><span class="stat-value">' + r.budgetUsedPercent + '%</span></div>' +
    '<div class="progress-track"><div class="progress-fill ' + tone + '" style="width:' + pct + '%;"></div></div>';
  el.innerHTML = html;
}

function renderStatusResult(r, err) {
  var el = document.getElementById('status-result');
  if (err) { el.innerHTML = '<div class="error-text">' + escapeHtml(errorMessage(err)) + '</div>'; return; }
  var html = statRow('stat.driveCursor', r.driveCursor);
  if (r.driveQuarantine.length) {
    html += '<div class="stat-row"><span class="stat-label">' + escapeHtml(t('stat.quarantineCount')) + '</span><span class="pill pill-danger">' + r.driveQuarantine.length + '</span></div>';
    html += '<ul class="quarantine-list">' + r.driveQuarantine.map(function (id) { return '<li>' + escapeHtml(id) + '</li>'; }).join('') + '</ul>';
    html += '<button type="button" class="btn-ghost btn-small" id="btn-clear-quarantine" style="margin-top:8px;">' + iconSvg('refreshCw') + ' ' + escapeHtml(t('quarantine.clear')) + '</button>';
  } else {
    html += '<div class="empty-hint">' + escapeHtml(t('quarantine.empty')) + '</div>';
  }
  el.innerHTML = html;

  var clearBtn = document.getElementById('btn-clear-quarantine');
  if (clearBtn) {
    clearBtn.addEventListener('click', function () {
      clearBtn.disabled = true;
      google.script.run
        .withSuccessHandler(function () { refreshStatus(); })
        .withFailureHandler(function (err2) { renderStatusResult(null, err2); })
        .api_clearDriveQuarantine();
    });
  }
}

function refreshStatus() {
  google.script.run
    .withSuccessHandler(function (r) { renderStatusResult(r); })
    .withFailureHandler(function (err) { renderStatusResult(null, err); })
    .api_getStatus();
}

// ----------------------------------------------------------------------
// R\xE9glages : formulaire construit dynamiquement \xE0 partir de api_getConfigFields()
// (description des champs, voir core/config CONFIG_FIELDS) \u2014 les libell\xE9s
// viennent du serveur (en fran\xE7ais, donn\xE9es de config) donc pas traduits
// ici, seuls "Chargement"/"Enregistrement"/messages de statut le sont.
// ----------------------------------------------------------------------
var configFormLoaded = false;

function loadConfigForm() {
  if (configFormLoaded) return;
  configFormLoaded = true;

  var container = document.getElementById('config-fields');
  var result = document.getElementById('config-result');
  result.innerHTML = '<div class="empty-hint">' + escapeHtml(t('common.loading')) + '</div>';

  google.script.run
    .withSuccessHandler(function (fields) {
      google.script.run
        .withSuccessHandler(function (values) {
          container.innerHTML = fields.map(function (f) {
            var value = values[f.key] || '';
            var inputType = f.type === 'number' ? 'number' : 'text';
            return '<div class="form-field">' +
              '<label>' + escapeHtml(f.label) + (f.required ? ' *' : '') + '</label>' +
              '<input type="' + inputType + '" class="config-field" data-key="' + escapeHtml(f.key) + '" value="' + escapeHtml(value) + '">' +
              '<div class="field-hint">' + escapeHtml(f.description) + '</div>' +
              '</div>';
          }).join('');
          result.innerHTML = '';
        })
        .withFailureHandler(function (err) {
          result.innerHTML = '<div class="error-text">' + escapeHtml(errorMessage(err)) + '</div>';
        })
        .api_getConfigValues();
    })
    .withFailureHandler(function (err) {
      result.innerHTML = '<div class="error-text">' + escapeHtml(errorMessage(err)) + '</div>';
    })
    .api_getConfigFields();
}

document.getElementById('btn-save-config').addEventListener('click', function () {
  var values = {};
  document.querySelectorAll('.config-field').forEach(function (el) {
    values[el.dataset.key] = el.value;
  });
  var result = document.getElementById('config-result');
  result.innerHTML = '<div class="empty-hint">' + escapeHtml(t('common.saving')) + '</div>';

  google.script.run
    .withSuccessHandler(function () {
      result.innerHTML = '<div class="pill pill-success">' + iconSvg('checkCircle') + ' ' + escapeHtml(t('common.saved')) + '</div>';
    })
    .withFailureHandler(function (err) {
      result.innerHTML = '<div class="error-text">' + escapeHtml(errorMessage(err)) + '</div>';
    })
    .api_setConfigValues(values);
});

// ----------------------------------------------------------------------
// Initialisation
// ----------------------------------------------------------------------
applyStaticIcons();
applyTranslations();
wireTabs();
wireLangSwitch();

runAction('btn-drive-scan', 'api_triggerDriveScan', function (r, err) { renderDriveResult(r, err); refreshStatus(); });
runAction('btn-mail-scan', 'api_triggerMailScan', renderMailResult);
runAction('btn-render', 'api_triggerRenderMarkdown', renderMarkdownResult);
document.getElementById('btn-status').addEventListener('click', refreshStatus);

refreshStatus();

google.script.run
  .withSuccessHandler(function (info) {
    document.getElementById('build-badge').textContent = info && info.sha ? info.sha : '\u2014';
  })
  .withFailureHandler(function () {
    document.getElementById('build-badge').textContent = '\u2014';
  })
  .version();
`;

  // src/main.ts
  var DRIVE_JOB_NAME = "rag-drive-scan";
  var DRIVE_JOB_BATCH_SIZE = 20;
  var DRIVE_JOB_MAX_RUNTIME_MS = 4.5 * 60 * 1e3;
  function driveJobHandler() {
    return {
      name: DRIVE_JOB_NAME,
      enumerate: enumerateScanFolderFiles,
      process: processDiscoveredFile,
      batchSize: DRIVE_JOB_BATCH_SIZE,
      maxRuntimeMs: DRIVE_JOB_MAX_RUNTIME_MS
    };
  }
  function operationalSpreadsheetId() {
    const config = getConfig();
    return config.ragSpreadsheetId || config.referentielSpreadsheetId;
  }
  function doGet() {
    const page = String(ui_default).replace("/*__CSS__*/", String(styles_default)).replace("/*__JS__*/", String(client_default));
    return HtmlService.createHtmlOutput(page).setTitle("MyAssistant-Rag").addMetaTag("viewport", "width=device-width, initial-scale=1").setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  }
  function onScanDriveTrigger() {
    Logger_.runTrigger(operationalSpreadsheetId(), "rag.onScanDriveTrigger", getConfig().notifyEmail, () => {
      const result = JobRunner.run(driveJobHandler());
      Logger_.info("rag.onScanDriveTrigger", `processed=${result.processed} failed=${result.failed} remaining=${result.remaining}`);
    });
  }
  function onScanMailTrigger() {
    Logger_.runTrigger(operationalSpreadsheetId(), "rag.onScanMailTrigger", getConfig().notifyEmail, () => {
      const result = fetchAndIngestMailThreads();
      Logger_.info(
        "rag.onScanMailTrigger",
        `threadsUpdated=${result.threadsUpdated} messagesIngested=${result.messagesIngested} promoted=${result.promoted} windowExits=${result.windowExits.length}`
      );
    });
  }
  function onRenderMarkdownTrigger() {
    Logger_.runTrigger(operationalSpreadsheetId(), "rag.onRenderMarkdownTrigger", getConfig().notifyEmail, () => {
      const result = renderMarkdown();
      Logger_.info("rag.onRenderMarkdownTrigger", `filesWritten=${result.filesWritten.length} budgetUsedPercent=${result.budgetUsedPercent}`);
    });
  }
  var api = {
    getStatus() {
      const props = PropertiesService.getScriptProperties();
      return {
        driveCursor: props.getProperty(`job:${DRIVE_JOB_NAME}:cursor`) || "0",
        driveQuarantine: JSON.parse(props.getProperty(`job:${DRIVE_JOB_NAME}:quarantine`) || "[]")
      };
    },
    triggerDriveScan() {
      return JobRunner.run(driveJobHandler());
    },
    triggerMailScan() {
      return fetchAndIngestMailThreads();
    },
    triggerRenderMarkdown() {
      return renderMarkdown();
    },
    clearDriveQuarantine() {
      JobRunner.clearQuarantine(DRIVE_JOB_NAME);
    },
    getConfigFields() {
      return CONFIG_FIELDS.filter((f) => f.modules.includes("rag"));
    },
    getConfigValues() {
      return getConfigValues();
    },
    setConfigValues(values) {
      setConfigValues(values);
      return getConfigValues();
    }
  };
  return __toCommonJS(main_exports);
})();
function doGet(e) { return App.doGet(e); }
function onScanDriveTrigger() { return App.onScanDriveTrigger(); }
function onScanMailTrigger() { return App.onScanMailTrigger(); }
function onRenderMarkdownTrigger() { return App.onRenderMarkdownTrigger(); }
function api_getStatus() { return App.api.getStatus(); }
function api_triggerDriveScan() { return App.api.triggerDriveScan(); }
function api_triggerMailScan() { return App.api.triggerMailScan(); }
function api_triggerRenderMarkdown() { return App.api.triggerRenderMarkdown(); }
function api_clearDriveQuarantine() { return App.api.clearDriveQuarantine(); }
function api_getConfigFields() { return App.api.getConfigFields(); }
function api_getConfigValues() { return App.api.getConfigValues(); }
function api_setConfigValues(values) { return App.api.setConfigValues(values); }
function version() { return BUILD_INFO; }
