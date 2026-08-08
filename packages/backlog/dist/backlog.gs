/**
 * ⚠️ CODE GÉNÉRÉ — NE PAS MODIFIER DANS L'ÉDITEUR APPS SCRIPT
 * Source : github.com/pingouinos/myassistant (packages/backlog)
 * Build   : 744debf — 2026-08-08T12:33:21.076Z
 */
var BUILD_INFO = { sha: '744debf', date: '2026-08-08T12:33:21.076Z' };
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
    onSyncMeetingNotes: () => onSyncMeetingNotes
  });

  // ../core/src/config/index.ts
  var CONFIG_FIELDS = [
    { key: "ENVIRONMENT", label: "Environnement", description: "'dev' ou 'prod' (d\xE9faut 'prod') \u2014 en dev, seules les cl\xE9s pr\xE9fix\xE9es DEV_ sont lues.", required: false, type: "string", modules: ["rag", "backlog", "planner"], section: "general" },
    { key: "REFERENTIEL_SPREADSHEET_ID", label: "R\xE9f\xE9rentiel \u2014 ID du classeur", description: "Classeur MYASSISTANT-REFERENCE partag\xE9 (voir scripts/seed-referentiel.mjs).", required: true, type: "string", modules: ["rag", "backlog", "planner"], section: "general" },
    { key: "RAG_SPREADSHEET_ID", label: "rag \u2014 ID du classeur propre", description: "Classeur op\xE9rationnel de rag (feuille LOGS...), distinct du r\xE9f\xE9rentiel.", required: false, type: "string", modules: ["rag"], section: "general" },
    { key: "BACKLOG_SPREADSHEET_ID", label: "backlog \u2014 ID du classeur propre", description: "Classeur ACTIONS/DECISIONS/RAID de backlog.", required: false, type: "string", modules: ["backlog"], section: "general" },
    { key: "PLANNER_SPREADSHEET_ID", label: "planner \u2014 ID du classeur actif", description: "Classeur Tasks actuellement servi par ce d\xE9ploiement \u2014 modifiable aussi depuis l'\xE9cran de connexion de planner lui-m\xEAme.", required: false, type: "string", modules: ["planner"], section: "general" },
    { key: "MARKDOWN_FOLDER_ID", label: "Dossier Drive \u2014 Markdown GEM", description: "Dossier o\xF9 rag \xE9crit les INDEX_*.md et fichiers par th\xE8me.", required: false, type: "string", modules: ["rag"], section: "sources" },
    { key: "CONTENT_FOLDER_ID", label: "Dossier Drive \u2014 contenu mail nettoy\xE9", description: "Dossier o\xF9 rag \xE9crit le contenu nettoy\xE9 de chaque fil Gmail.", required: false, type: "string", modules: ["rag"], section: "sources" },
    { key: "SCAN_FOLDER_IDS", label: "Dossiers Drive scann\xE9s", description: "IDs s\xE9par\xE9s par des virgules \u2014 dossiers balay\xE9s par la d\xE9couverte rag.", required: false, type: "stringList", modules: ["rag"], section: "sources" },
    { key: "MEETING_NOTES_FOLDER_ID", label: "Dossier des notes de r\xE9union", description: "Un des dossiers scann\xE9s ci-dessus, d\xE9sign\xE9 comme LE dossier de notes (typeCode = NOTE_REUNION).", required: false, type: "string", modules: ["rag"], section: "sources" },
    { key: "CURATED_FOLDER_ID", label: "Dossier des sources cur\xE9es", description: 'Dossier Drive d\xE9di\xE9 aux raccourcis vers des documents ailleurs sur Drive \u2014 balay\xE9 comme les autres (\xA75.1). G\xE9rable aussi depuis le widget "Sources" ci-dessous.', required: false, type: "string", modules: ["rag"], section: "sources" },
    { key: "MAIL_WINDOW_DAYS", label: "Fen\xEAtre glissante Gmail (jours)", description: "D\xE9faut 120 \u2014 voir \xA75.2.1.", required: false, type: "number", modules: ["rag"], section: "emails" },
    { key: "MAIL_PERMANENT_LABEL", label: 'Label Gmail "permanent"', description: "D\xE9faut 'PLM/Permanent' \u2014 promeut un fil hors fen\xEAtre glissante.", required: false, type: "string", modules: ["rag"], section: "emails" },
    { key: "MAIL_LABEL_PREFIX", label: "Pr\xE9fixe des labels Gmail projet", description: "D\xE9faut 'PLM/' \u2014 voir scripts/sync-gmail-labels.mjs.", required: false, type: "string", modules: ["rag"], section: "emails" },
    { key: "MAIL_SENDER_WHITELIST", label: "Liste blanche exp\xE9diteurs/domaines", description: "S\xE9par\xE9s par des virgules \u2014 ex. @entreprise.com, nom@partenaire.com.", required: false, type: "stringList", modules: ["rag"], section: "emails" },
    { key: "NOTIFY_EMAIL", label: "E-mail d'alerte", description: "Destinataire du mail r\xE9capitulatif en cas de trigger en \xE9chec.", required: true, type: "email", modules: ["rag", "backlog", "planner"], section: "general" }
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
      curatedFolderId: get("CURATED_FOLDER_ID") || "",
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
  var ReferentielError = class extends AppError {
  };
  var DocsApiError = class extends AppError {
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

  // ../core/src/links/index.ts
  var LIENS_SHEET_NAME = "LIENS";
  var LIENS_SCHEMA = {
    id: { column: "id", type: "string" },
    sourceId: { column: "sourceId", type: "string" },
    targetId: { column: "targetId", type: "string" },
    relation: { column: "relation", type: "string" },
    createdBy: { column: "createdBy", type: "string" },
    createdAt: { column: "createdAt", type: "date" },
    updatedAt: { column: "updatedAt", type: "date" },
    status: { column: "status", type: "string" }
  };
  var LinkGraph = class _LinkGraph {
    static repo(referentielSpreadsheetId) {
      return new SheetRepository(referentielSpreadsheetId, LIENS_SHEET_NAME, LIENS_SCHEMA);
    }
    /**
     * Idempotent : la même arête (source, relation, cible) ne crée jamais de
     * doublon, l'ID étant dérivé du contenu — un second passage du
     * connecteur qui relie deux fois les mêmes entités est donc un no-op.
     */
    static link(referentielSpreadsheetId, sourceId, targetId, relation, createdBy = "") {
      const repo = _LinkGraph.repo(referentielSpreadsheetId);
      const id = Ids.linkId(sourceId, relation, targetId);
      const existing = repo.findById(id);
      if (existing) return existing;
      return repo.insertWithId({ id, sourceId, targetId, relation, createdBy, status: "active" });
    }
    /** Entités que `id` référence (arêtes sortantes), optionnellement filtrées par relation. */
    static neighbors(referentielSpreadsheetId, id, relation) {
      return _LinkGraph.repo(referentielSpreadsheetId).findAll().filter((l) => l.sourceId === id && (!relation || l.relation === relation)).map((l) => ({ id: l.targetId, relation: l.relation }));
    }
    /** Entités qui référencent `id` (arêtes entrantes), optionnellement filtrées par relation. */
    static backlinks(referentielSpreadsheetId, id, relation) {
      return _LinkGraph.repo(referentielSpreadsheetId).findAll().filter((l) => l.targetId === id && (!relation || l.relation === relation)).map((l) => ({ id: l.sourceId, relation: l.relation }));
    }
    static unlink(referentielSpreadsheetId, sourceId, targetId, relation) {
      const repo = _LinkGraph.repo(referentielSpreadsheetId);
      const id = Ids.linkId(sourceId, relation, targetId);
      if (repo.findById(id)) repo.softDelete(id);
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

  // src/service/index.ts
  var ACTIONS_SHEET_NAME = "ACTIONS";
  var ACTIONS_SCHEMA = {
    id: { column: "id", type: "string" },
    projetCode: { column: "projetCode", type: "string" },
    description: { column: "description", type: "string" },
    porteur: { column: "porteur", type: "string" },
    dateEcheance: { column: "dateEcheance", type: "string" },
    statutCode: { column: "statutCode", type: "string" },
    priorite: { column: "priorite", type: "string" },
    frequency: { column: "frequency", type: "string" },
    nature: { column: "nature", type: "string" },
    commentaires: { column: "commentaires", type: "string" },
    sourceId: { column: "sourceId", type: "string" },
    createdAt: { column: "createdAt", type: "date" },
    updatedAt: { column: "updatedAt", type: "date" },
    status: { column: "status", type: "string" }
  };
  function actionsRepo() {
    return new SheetRepository(getConfig().backlogSpreadsheetId, ACTIONS_SHEET_NAME, ACTIONS_SCHEMA, () => Ids.next("ACT"));
  }
  function toPayload(entity) {
    const projet = Referentiel.projets().find((p) => p.code === entity.projetCode);
    const statut = Referentiel.statuts("action").find((s) => s.code === entity.statutCode);
    return {
      id: entity.id,
      projet: (projet == null ? void 0 : projet.libelle) || entity.projetCode,
      description: entity.description,
      porteur: entity.porteur,
      dateEcheance: entity.dateEcheance,
      statut: (statut == null ? void 0 : statut.libelle) || entity.statutCode,
      priorite: entity.priorite,
      frequency: entity.frequency,
      nature: entity.nature,
      commentaires: entity.commentaires
    };
  }
  function resolveProjetCode(rawProjet) {
    const needle = rawProjet.trim().toLowerCase();
    if (!needle) return "";
    const match = Referentiel.projets().find((p) => p.code.toLowerCase() === needle || p.libelle.toLowerCase() === needle);
    return match ? match.code : rawProjet.trim();
  }
  function resolveStatutCode(rawStatut) {
    const needle = (rawStatut || "").trim().toLowerCase();
    const match = Referentiel.statuts("action").find((s) => s.code.toLowerCase() === needle || s.libelle.toLowerCase() === needle);
    return match ? match.code : (rawStatut || "").trim();
  }
  function listActions() {
    return actionsRepo().findAll().map(toPayload);
  }
  function createAction(payload) {
    const entity = actionsRepo().insert({
      projetCode: resolveProjetCode(payload.projet),
      description: payload.description,
      porteur: payload.porteur,
      dateEcheance: payload.dateEcheance || "",
      statutCode: resolveStatutCode(payload.statut || "Non commenc\xE9"),
      priorite: payload.priorite || "Moyenne",
      frequency: payload.frequency || "",
      nature: payload.nature || "",
      commentaires: payload.commentaires || "",
      sourceId: ""
    });
    return toPayload(entity);
  }
  function updateAction(payload) {
    if (!payload.id) throw new Error("Missing action id for update.");
    const entity = actionsRepo().update(payload.id, {
      projetCode: resolveProjetCode(payload.projet),
      description: payload.description,
      porteur: payload.porteur,
      dateEcheance: payload.dateEcheance || "",
      statutCode: resolveStatutCode(payload.statut),
      priorite: payload.priorite,
      frequency: payload.frequency || "",
      nature: payload.nature || "",
      commentaires: payload.commentaires || ""
    });
    return toPayload(entity);
  }
  function updateActionStatus(id, newStatut) {
    actionsRepo().update(id, { statutCode: resolveStatutCode(newStatut) });
    return { id, statut: newStatut };
  }
  function createActionFromConnector(input) {
    const existing = actionsRepo().findAll();
    const dedupKey = (p, d) => `${p.trim().toLowerCase()}|${d.trim().toLowerCase()}`;
    const key = dedupKey(input.projetCode, input.description);
    if (existing.some((a) => dedupKey(a.projetCode, a.description) === key)) return null;
    const entity = actionsRepo().insert({
      projetCode: input.projetCode,
      description: input.description,
      porteur: input.porteur || "Non assign\xE9",
      dateEcheance: "",
      statutCode: resolveStatutCode("Non commenc\xE9"),
      priorite: "Moyenne",
      frequency: "",
      nature: "CR R\xE9union",
      commentaires: "",
      sourceId: input.sourceId
    });
    LinkGraph.link(getConfig().referentielSpreadsheetId, entity.id, input.sourceId, input.relation, "backlog.sync");
    return toPayload(entity);
  }

  // src/sync/index.ts
  function syncMeetingNotes() {
    const notes = Referentiel.documents({ typeCode: "NOTE_REUNION", statutDocument: "actif" });
    const result = { meetingsProcessed: 0, actionsCreated: 0, actionsSkipped: 0, fallbackCount: 0, errors: 0 };
    notes.forEach((note) => {
      try {
        const items = extractChecklistItems(note.driveId);
        result.meetingsProcessed++;
        items.forEach((item) => {
          var _a;
          const created = createActionFromConnector({
            projetCode: note.projetCode,
            description: item.text,
            porteur: item.personEmail ? ((_a = Referentiel.personneByEmail(item.personEmail)) == null ? void 0 : _a.code) || item.personEmail : "Non assign\xE9",
            sourceId: note.id,
            relation: "derive_de"
          });
          if (created) result.actionsCreated++;
          else result.actionsSkipped++;
          if (!item.namedRangeId) {
            applyNamedRangeFallback(note.driveId, item, !!created);
            result.fallbackCount++;
          }
        });
      } catch (e) {
        result.errors++;
        Logger_.error("backlog.sync", `Meeting note ${note.id} (${note.driveId}) failed`, e instanceof Error ? e.message : String(e));
      }
    });
    return result;
  }
  function syncMeetingNotesTrigger() {
    const config = getConfig();
    Logger_.runTrigger(config.backlogSpreadsheetId || config.referentielSpreadsheetId, "backlog.syncMeetingNotes", config.notifyEmail, () => {
      const result = syncMeetingNotes();
      Logger_.info(
        "backlog.syncMeetingNotes",
        `meetingsProcessed=${result.meetingsProcessed} actionsCreated=${result.actionsCreated} actionsSkipped=${result.actionsSkipped} fallback=${result.fallbackCount} errors=${result.errors}`
      );
    });
  }
  function extractChecklistItems(driveId) {
    var _a;
    let doc;
    try {
      doc = Docs.Documents.get(driveId);
    } catch (e) {
      throw new DocsApiError(`Docs API v1 get() failed for ${driveId}: ${e instanceof Error ? e.message : String(e)}`);
    }
    const items = [];
    const content = ((_a = doc.body) == null ? void 0 : _a.content) || [];
    const lists = doc.lists;
    content.forEach((element, index) => {
      var _a2, _b, _c, _d, _e;
      const paragraph = element.paragraph;
      if (!(paragraph == null ? void 0 : paragraph.bullet)) return;
      const list = lists == null ? void 0 : lists[paragraph.bullet.listId || ""];
      const nestingLevel = paragraph.bullet.nestingLevel || 0;
      const glyphType = ((_c = (_b = (_a2 = list == null ? void 0 : list.listProperties) == null ? void 0 : _a2.nestingLevels) == null ? void 0 : _b[nestingLevel]) == null ? void 0 : _c.glyphType) || "";
      if (!glyphType.includes("CHECKBOX")) return;
      const elements = paragraph.elements || [];
      const personElement = elements.find((e) => !!e.person);
      const text = elements.map((e) => {
        var _a3;
        return ((_a3 = e.textRun) == null ? void 0 : _a3.content) || "";
      }).join("").trim();
      if (!text) return;
      items.push({
        text,
        // Hypothèse À CONFIRMER : le chemin exact du champ email sur un élément `person` (peut nécessiter un second appel People API selon la structure réelle).
        personEmail: ((_e = (_d = personElement == null ? void 0 : personElement.person) == null ? void 0 : _d.personProperties) == null ? void 0 : _e.email) || null,
        namedRangeId: findExistingNamedRangeForElement(doc, index),
        elementIndex: index
      });
    });
    return items;
  }
  function findExistingNamedRangeForElement(doc, elementIndex) {
    const namedRanges = doc.namedRanges || {};
    for (const name of Object.keys(namedRanges)) {
      if (name.startsWith("ACT-")) return name;
    }
    return null;
  }
  function applyNamedRangeFallback(driveId, item, wasCreated) {
    Logger_.warn(
      "backlog.sync",
      `Named range anchoring not implemented yet for ${driveId}#${item.elementIndex} (action ${wasCreated ? "created" : "already existed"}) \u2014 see ARCHITECTURE.md \xA75.3 point 4 and the header of this file.`
    );
  }

  // src/ui/index.html
  var ui_default = `<base target="_top">
<style>/*__CSS__*/</style>

<header>
  <div class="logo-area">
    <h1>MyAssistant-Backlog</h1>
  </div>

  <div class="filters-area">
    <div class="filter-group">
      <label data-i18n="filter.projects"></label>
      <div class="custom-dropdown-btn" onclick="toggleDropdown('projetMenu', event)">
        <span id="projetBtnLabel" data-i18n="filter.all"></span>
      </div>
      <div class="custom-dropdown-menu" id="projetMenu"></div>
    </div>

    <div class="filter-group">
      <label data-i18n="filter.statuses"></label>
      <div class="custom-dropdown-btn" onclick="toggleDropdown('statutMenu', event)">
        <span id="statutBtnLabel" data-i18n="filter.all"></span>
      </div>
      <div class="custom-dropdown-menu" id="statutMenu"></div>
    </div>

    <div class="filter-group">
      <label data-i18n="filter.frequency"></label>
      <div class="custom-dropdown-btn" onclick="toggleDropdown('frequencyMenu', event)">
        <span id="frequencyBtnLabel" data-i18n="filter.allFem"></span>
      </div>
      <div class="custom-dropdown-menu" id="frequencyMenu"></div>
    </div>

    <div class="filter-group">
      <label data-i18n="filter.nature"></label>
      <div class="custom-dropdown-btn" onclick="toggleDropdown('natureMenu', event)">
        <span id="natureBtnLabel" data-i18n="filter.allFem"></span>
      </div>
      <div class="custom-dropdown-menu" id="natureMenu"></div>
    </div>

    <div class="filter-group">
      <label data-i18n="filter.search"></label>
      <input type="text" id="filterSearch" data-i18n-placeholder="filter.searchPlaceholder" oninput="applyFilters()" style="height:34px; width:150px;">
    </div>

    <div class="view-toggle">
      <button id="btnKanbanView" class="active" onclick="switchView('kanban')">Kanban</button>
      <button id="btnTableView" onclick="switchView('table')" data-i18n="view.table"></button>
    </div>

    <button class="btn-primary" onclick="openModalForCreate()" data-i18n="action.newAction"></button>
    <div class="lang-switch" id="lang-switch">
      <button type="button" class="lang-btn" data-lang="fr">FR</button>
      <button type="button" class="lang-btn" data-lang="en">EN</button>
    </div>
    <button type="button" onclick="openSettingsModal()" data-i18n-title="settings.tooltip">\u2699\uFE0F</button>
  </div>
</header>

<main>
  <div id="kanbanView" class="kanban-board"></div>

  <div id="tableView" class="table-container" style="display: none;">
    <table>
      <thead>
        <tr>
          <th>ID</th>
          <th data-i18n="table.project"></th>
          <th data-i18n="table.description"></th>
          <th data-i18n="table.owner"></th>
          <th data-i18n="table.frequency"></th>
          <th data-i18n="table.nature"></th>
          <th data-i18n="table.dueDate"></th>
          <th data-i18n="table.priority"></th>
          <th data-i18n="table.status"></th>
          <th data-i18n="table.actions"></th>
        </tr>
      </thead>
      <tbody id="tableBody"></tbody>
    </table>
  </div>
</main>

<!-- Pas de <form> (r\xE8gle \xA74.9) : un <div>, soumission g\xE9r\xE9e par un clic sur le bouton "Enregistrer". -->
<div class="modal-overlay" id="actionModal">
  <div class="modal">
    <div class="modal-header">
      <h3 id="modalTitle" data-i18n="modal.newActionTitle"></h3>
      <button type="button" onclick="closeModal()" style="border:none; background:none; cursor:pointer; font-size:1.2rem;">&times;</button>
    </div>
    <div id="actionForm">
      <input type="hidden" id="editActionId" value="">

      <div class="form-row">
        <div class="form-group">
          <label data-i18n="form.project"></label>
          <input type="text" id="inputProjet" required data-i18n-placeholder="placeholder.project">
        </div>
        <div class="form-group">
          <label data-i18n="form.owner"></label>
          <input type="text" id="inputPorteur" required data-i18n-placeholder="placeholder.owner">
        </div>
      </div>

      <div class="form-group">
        <label data-i18n="form.description"></label>
        <textarea id="inputDescription" rows="3" required data-i18n-placeholder="placeholder.description"></textarea>
      </div>

      <div class="form-row">
        <div class="form-group">
          <label data-i18n="form.frequency"></label>
          <input type="text" id="inputFrequency" data-i18n-placeholder="placeholder.frequency">
        </div>
        <div class="form-group">
          <label data-i18n="form.nature"></label>
          <input type="text" id="inputNature" data-i18n-placeholder="placeholder.nature">
        </div>
      </div>

      <div class="form-row">
        <div class="form-group">
          <label data-i18n="form.dueDate"></label>
          <input type="text" id="inputDateEcheance" data-i18n-placeholder="placeholder.dueDate">
        </div>
        <div class="form-group">
          <label data-i18n="form.priority"></label>
          <select id="inputPriorite" style="height:34px; padding:6px;">
            <option value="Haute" data-i18n="priority.high">Haute</option>
            <option value="Moyenne" selected data-i18n="priority.medium">Moyenne</option>
            <option value="Basse" data-i18n="priority.low">Basse</option>
          </select>
        </div>
      </div>

      <div class="form-group">
        <label data-i18n="form.status"></label>
        <select id="inputStatut" style="height:34px; padding:6px;">
          <option value="Non commenc\xE9" data-i18n="status.notStarted">Non commenc\xE9</option>
          <option value="En cours" data-i18n="status.inProgress">En cours</option>
          <option value="En attente" data-i18n="status.waiting">En attente</option>
          <option value="Bloqu\xE9" data-i18n="status.blocked">Bloqu\xE9</option>
          <option value="Termin\xE9" data-i18n="status.done">Termin\xE9</option>
        </select>
      </div>

      <div class="form-group">
        <label data-i18n="form.notes"></label>
        <textarea id="inputCommentaires" rows="2" data-i18n-placeholder="placeholder.notes"></textarea>
      </div>

      <div class="modal-footer">
        <button type="button" onclick="closeModal()" data-i18n="action.cancel"></button>
        <button type="button" class="btn-primary" id="btnSubmitForm" onclick="handleFormSubmit()" data-i18n="action.save"></button>
      </div>
    </div>
  </div>
</div>

<!-- R\xE9glages : propri\xE9t\xE9s de script de ce projet (n'affecte que backlog). -->
<div class="modal-overlay" id="settingsModal">
  <div class="modal">
    <div class="modal-header">
      <h3 data-i18n="settings.title"></h3>
      <button type="button" onclick="closeSettingsModal()" style="border:none; background:none; cursor:pointer; font-size:1.2rem;">&times;</button>
    </div>
    <div id="settingsFields"></div>
    <div class="modal-footer">
      <button type="button" onclick="closeSettingsModal()" data-i18n="action.cancel"></button>
      <button type="button" class="btn-primary" onclick="handleSaveSettings()" data-i18n="action.save"></button>
    </div>
    <div id="settingsStatus" style="padding: 0 20px 16px; font-size: 0.8rem;"></div>
  </div>
</div>

<div id="toast"></div>

<script>/*__JS__*/<\/script>
`;

  // src/ui/styles.css
  var styles_default = `/* Port\xE9 depuis l'ancien packages/backlog/index.html \u2014 inchang\xE9, juste extrait dans son propre fichier (\xA74.9). */
:root {
  --bg-primary: #f4f6f9;
  --panel-bg: #ffffff;
  --text-main: #1f2937;
  --text-muted: #6b7280;
  --border-color: #d1d5db;
  --primary-color: #2563eb;
  --primary-hover: #1d4ed8;
}

.lang-switch {
  display: inline-flex;
  border: 1px solid var(--border-color);
  border-radius: 999px;
  overflow: hidden;
  height: 34px;
}
.lang-btn {
  background: white;
  border: none;
  color: var(--text-muted);
  font-size: 0.7rem;
  font-weight: 700;
  padding: 0 10px;
  cursor: pointer;
}
.lang-btn.active { background: var(--primary-color); color: #fff; }

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
}

body {
  background-color: var(--bg-primary);
  color: var(--text-main);
  height: 100vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

header {
  background: var(--panel-bg);
  border-bottom: 1px solid #e5e7eb;
  padding: 10px 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  flex-shrink: 0;
}

.logo-area h1 {
  font-size: 1.15rem;
  font-weight: 700;
  color: #111827;
}

.filters-area {
  display: flex;
  align-items: flex-end;
  gap: 8px;
  flex-grow: 1;
  justify-content: flex-end;
  flex-wrap: wrap;
}

.filter-group {
  display: flex;
  flex-direction: column;
  gap: 3px;
  position: relative;
}

.filter-group label {
  font-size: 0.65rem;
  font-weight: 700;
  text-transform: uppercase;
  color: var(--text-muted);
}

input,
button,
select {
  padding: 6px 10px;
  border-radius: 6px;
  border: 1px solid var(--border-color);
  font-size: 0.825rem;
  outline: none;
}

input:focus,
textarea:focus {
  border-color: var(--primary-color);
}

.custom-dropdown-btn {
  background: white;
  border: 1px solid var(--border-color);
  border-radius: 6px;
  padding: 6px 10px;
  font-size: 0.825rem;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  min-width: 130px;
  height: 34px;
  user-select: none;
}

.custom-dropdown-btn:hover {
  border-color: #9ca3af;
}

.custom-dropdown-btn::after {
  content: "\u25BC";
  font-size: 0.6rem;
  color: var(--text-muted);
}

.custom-dropdown-menu {
  display: none;
  position: absolute;
  top: 100%;
  left: 0;
  margin-top: 4px;
  background: white;
  border: 1px solid var(--border-color);
  border-radius: 6px;
  box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.15);
  z-index: 999;
  min-width: 180px;
  max-height: 250px;
  overflow-y: auto;
  padding: 6px;
}

.custom-dropdown-menu.show {
  display: block !important;
}

.dropdown-item {
  display: flex !important;
  align-items: center !important;
  gap: 8px !important;
  padding: 5px 8px;
  font-size: 0.8rem;
  border-radius: 4px;
  cursor: pointer;
  user-select: none;
  color: var(--text-main);
}

.dropdown-item:hover {
  background: #f3f4f6;
}

.dropdown-item input[type="checkbox"] {
  cursor: pointer;
  accent-color: var(--primary-color);
  width: 14px;
  height: 14px;
}

.btn-primary {
  background-color: var(--primary-color);
  color: white;
  border: none;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s;
  height: 34px;
}

.btn-primary:hover {
  background-color: var(--primary-hover);
}

.view-toggle {
  display: flex;
  border: 1px solid var(--border-color);
  border-radius: 6px;
  overflow: hidden;
  height: 34px;
}

.view-toggle button {
  border: none;
  border-radius: 0;
  background: white;
  cursor: pointer;
  padding: 6px 12px;
  color: var(--text-muted);
  height: 100%;
}

.view-toggle button.active {
  background: #e0e7ff;
  color: var(--primary-color);
  font-weight: 600;
}

main {
  flex: 1;
  padding: 14px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  height: calc(100vh - 58px);
}

.kanban-board {
  display: grid;
  grid-template-columns: repeat(5, minmax(250px, 1fr));
  gap: 14px;
  height: 100%;
  align-items: stretch;
  overflow-x: auto;
}

.kanban-col {
  background: #ebedf0;
  border-radius: 8px;
  padding: 10px;
  height: 100%;
  display: flex;
  flex-direction: column;
  transition: background 0.2s;
  overflow: hidden;
}

.kanban-col.drag-over {
  background: #dbeafe;
  border: 2px dashed #2563eb;
}

.kanban-col-header {
  font-weight: 700;
  font-size: 0.875rem;
  margin-bottom: 10px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  color: #374151;
  flex-shrink: 0;
}

.kanban-col-count {
  background: #d1d5db;
  padding: 2px 8px;
  border-radius: 12px;
  font-size: 0.75rem;
}

.kanban-cards {
  display: flex;
  flex-direction: column;
  gap: 10px;
  overflow-y: auto;
  flex: 1;
  padding-right: 4px;
}

.card {
  position: relative;
  background: white;
  border-radius: 6px;
  padding: 10px 12px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  cursor: move;
  transition: transform 0.15s, box-shadow 0.15s;
  border-left: 4px solid #3b82f6;
  user-select: none;
  flex-shrink: 0;
}

.card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.12);
}

.card.dragging {
  opacity: 0.3;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.75rem;
  color: var(--text-muted);
  margin-bottom: 4px;
  padding-right: 20px;
}

.card-title {
  font-weight: 500;
  font-size: 0.85rem;
  margin: 6px 0;
  line-height: 1.35;
  color: #1f2937;
  word-break: break-word;
}

.card-tags {
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
  margin-bottom: 6px;
}

.tag {
  font-size: 0.68rem;
  padding: 1px 5px;
  border-radius: 3px;
  background: #f3f4f6;
  color: #4b5563;
  font-weight: 500;
}

.tag-freq {
  background: #e0f2fe;
  color: #0369a1;
}

.tag-nature {
  background: #fef3c7;
  color: #92400e;
}

.card-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.72rem;
  color: var(--text-muted);
  border-top: 1px solid #f3f4f6;
  padding-top: 6px;
  margin-top: 4px;
}

.btn-edit-card {
  position: absolute;
  top: 8px;
  right: 8px;
  background: transparent;
  border: none;
  cursor: pointer;
  font-size: 0.85rem;
  opacity: 0.4;
  transition: opacity 0.2s;
  padding: 2px;
}

.card:hover .btn-edit-card {
  opacity: 1;
}

.tooltip-icon {
  display: inline-block;
  margin-left: 4px;
  cursor: help;
  font-size: 0.8rem;
}

[data-tooltip] {
  position: relative;
}

[data-tooltip]:hover::after {
  content: attr(data-tooltip);
  position: absolute;
  bottom: 100%;
  left: 50%;
  transform: translateX(-50%);
  background-color: #1f2937;
  color: #ffffff;
  padding: 6px 10px;
  border-radius: 6px;
  font-size: 0.75rem;
  font-weight: 400;
  white-space: pre-wrap;
  max-width: 240px;
  width: max-content;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.2);
  z-index: 100;
  pointer-events: none;
  margin-bottom: 6px;
}

.prio-Haute,
.prio-High,
.prio-P1 {
  border-left-color: #ef4444;
}

.prio-Moyenne,
.prio-Medium,
.prio-P2 {
  border-left-color: #f59e0b;
}

.prio-Basse,
.prio-Low,
.prio-P3 {
  border-left-color: #10b981;
}

.table-container {
  background: white;
  border-radius: 8px;
  border: 1px solid var(--border-color);
  overflow: auto;
  height: 100%;
}

table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
  font-size: 0.85rem;
}

th,
td {
  padding: 10px 14px;
  border-bottom: 1px solid #e5e7eb;
}

th {
  background: #f9fafb;
  font-weight: 600;
  position: sticky;
  top: 0;
}

tbody tr:hover {
  background: #f9fafb;
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.2s;
}

.modal-overlay.active {
  opacity: 1;
  pointer-events: auto;
}

.modal {
  background: white;
  border-radius: 8px;
  width: 100%;
  max-width: 550px;
  padding: 20px;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.2);
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 14px;
}

.form-group {
  margin-bottom: 10px;
}

.form-group label {
  display: block;
  font-size: 0.7rem;
  font-weight: 600;
  margin-bottom: 3px;
  text-transform: uppercase;
  color: var(--text-muted);
}

.form-group input,
.form-group select,
.form-group textarea {
  width: 100%;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 16px;
}

#toast {
  position: fixed;
  bottom: 20px;
  right: 20px;
  background: #1f2937;
  color: white;
  padding: 12px 20px;
  border-radius: 6px;
  font-size: 0.875rem;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  display: none;
  z-index: 2000;
}
`;

  // src/ui/client.js
  var client_default = `// Port\xE9 depuis l'ancien packages/backlog/index.html \u2014 logique inchang\xE9e,
// seuls les noms de fonctions serveur (api_*) et l'ajout de l'i18n ont chang\xE9.

// ----------------------------------------------------------------------
// i18n : dictionnaire FR/EN + s\xE9lecteur persistant (localStorage, par
// navigateur). Les VALEURS m\xE9tier (statut/priorit\xE9 stock\xE9es dans la
// feuille, ex. "Termin\xE9") ne sont jamais traduites \u2014 seul leur LIBELL\xC9
// affich\xE9 l'est (voir STATUS_LABELS/PRIORITY_LABELS), pour ne jamais
// d\xE9synchroniser l'UI de ce qui est r\xE9ellement \xE9crit dans le Sheet.
// ----------------------------------------------------------------------
const LANG_STORAGE_KEY = 'myassistant_lang';

const STRINGS = {
  fr: {
    'filter.projects': 'Projets',
    'filter.statuses': 'Statuts',
    'filter.frequency': 'Fr\xE9quence',
    'filter.nature': 'Nature',
    'filter.search': 'Recherche',
    'filter.searchPlaceholder': 'Mot-cl\xE9 / Porteur...',
    'filter.all': 'Tous',
    'filter.allFem': 'Toutes',
    'filter.selected': '{n} s\xE9l.',
    'view.table': 'Tableau',
    'action.newAction': '+ Nouvelle Action',
    'action.cancel': 'Annuler',
    'action.save': 'Enregistrer',
    'action.createAction': "Cr\xE9er l'action",
    'action.updateAction': 'Mettre \xE0 jour',
    'settings.tooltip': 'R\xE9glages',
    'settings.title': 'R\xE9glages',
    'table.project': 'Projet',
    'table.description': 'Description',
    'table.owner': 'Porteur',
    'table.frequency': 'Fr\xE9quence',
    'table.nature': 'Nature',
    'table.dueDate': '\xC9ch\xE9ance',
    'table.priority': 'Priorit\xE9',
    'table.status': 'Statut',
    'table.actions': 'Actions',
    'modal.newActionTitle': 'Nouvelle Action PMO',
    'modal.editActionTitle': "\xC9diter l'action {id}",
    'form.project': 'Projet',
    'form.owner': 'Porteur',
    'form.description': 'Description',
    'form.frequency': 'Fr\xE9quence',
    'form.nature': 'Nature',
    'form.dueDate': 'Date \xC9ch\xE9ance',
    'form.priority': 'Priorit\xE9',
    'form.status': 'Statut',
    'form.notes': 'Notes / Commentaires',
    'placeholder.project': 'ex: FST Transfo Step 2',
    'placeholder.owner': 'Nom / Initiales',
    'placeholder.description': "Description d\xE9taill\xE9e de l'action...",
    'placeholder.frequency': 'ex: R\xE9currente, Hebdo, Ponctuelle',
    'placeholder.nature': 'ex: Technique, Risque, Gouvernance',
    'placeholder.dueDate': 'ex: 2026-08-15 ou 15/08/2026',
    'placeholder.notes': 'Notes additionnelles ou d\xE9tails techniques...',
    'priority.high': 'Haute',
    'priority.medium': 'Moyenne',
    'priority.low': 'Basse',
    'status.notStarted': 'Non commenc\xE9',
    'status.inProgress': 'En cours',
    'status.waiting': 'En attente',
    'status.blocked': 'Bloqu\xE9',
    'status.done': 'Termin\xE9',
    'tooltip.editAction': "\xC9diter l'action",
    'tooltip.hasNotes': 'Contient des notes',
    'note.prefix': '\u{1F4DD} Note : ',
    'na': 'N/C',
    'toast.loadingData': 'Chargement des donn\xE9es...',
    'toast.dataUpToDate': 'Donn\xE9es \xE0 jour',
    'toast.loadError': 'Erreur de chargement : ',
    'toast.actionModified': 'Action {id} modifi\xE9e : {statut}',
    'toast.syncError': 'Erreur de synchronisation !',
    'toast.updating': "Mise \xE0 jour de l'action...",
    'toast.actionUpdated': 'Action {id} mise \xE0 jour !',
    'toast.updateError': 'Erreur de modification : ',
    'toast.creating': "Cr\xE9ation de l'action...",
    'toast.actionCreated': 'Action {id} cr\xE9\xE9e avec succ\xE8s.',
    'toast.createError': 'Erreur de cr\xE9ation : ',
    'toast.settingsSaved': 'R\xE9glages enregistr\xE9s.',
    'validation.required': 'Projet, porteur et description sont obligatoires.',
    'common.loading': 'Chargement...',
    'common.saving': 'Enregistrement...',
    'common.error': 'Erreur : '
  },
  en: {
    'filter.projects': 'Projects',
    'filter.statuses': 'Statuses',
    'filter.frequency': 'Frequency',
    'filter.nature': 'Type',
    'filter.search': 'Search',
    'filter.searchPlaceholder': 'Keyword / Owner...',
    'filter.all': 'All',
    'filter.allFem': 'All',
    'filter.selected': '{n} selected',
    'view.table': 'Table',
    'action.newAction': '+ New Action',
    'action.cancel': 'Cancel',
    'action.save': 'Save',
    'action.createAction': 'Create action',
    'action.updateAction': 'Update',
    'settings.tooltip': 'Settings',
    'settings.title': 'Settings',
    'table.project': 'Project',
    'table.description': 'Description',
    'table.owner': 'Owner',
    'table.frequency': 'Frequency',
    'table.nature': 'Type',
    'table.dueDate': 'Due date',
    'table.priority': 'Priority',
    'table.status': 'Status',
    'table.actions': 'Actions',
    'modal.newActionTitle': 'New PMO Action',
    'modal.editActionTitle': 'Edit action {id}',
    'form.project': 'Project',
    'form.owner': 'Owner',
    'form.description': 'Description',
    'form.frequency': 'Frequency',
    'form.nature': 'Type',
    'form.dueDate': 'Due date',
    'form.priority': 'Priority',
    'form.status': 'Status',
    'form.notes': 'Notes / Comments',
    'placeholder.project': 'e.g. FST Transfo Step 2',
    'placeholder.owner': 'Name / Initials',
    'placeholder.description': 'Detailed description of the action...',
    'placeholder.frequency': 'e.g. Recurring, Weekly, One-off',
    'placeholder.nature': 'e.g. Technical, Risk, Governance',
    'placeholder.dueDate': 'e.g. 2026-08-15',
    'placeholder.notes': 'Additional notes or technical details...',
    'priority.high': 'High',
    'priority.medium': 'Medium',
    'priority.low': 'Low',
    'status.notStarted': 'Not started',
    'status.inProgress': 'In progress',
    'status.waiting': 'Waiting',
    'status.blocked': 'Blocked',
    'status.done': 'Done',
    'tooltip.editAction': 'Edit action',
    'tooltip.hasNotes': 'Has notes',
    'note.prefix': '\u{1F4DD} Note: ',
    'na': 'N/A',
    'toast.loadingData': 'Loading data...',
    'toast.dataUpToDate': 'Data up to date',
    'toast.loadError': 'Load error: ',
    'toast.actionModified': 'Action {id} changed: {statut}',
    'toast.syncError': 'Sync error!',
    'toast.updating': 'Updating action...',
    'toast.actionUpdated': 'Action {id} updated!',
    'toast.updateError': 'Update error: ',
    'toast.creating': 'Creating action...',
    'toast.actionCreated': 'Action {id} created successfully.',
    'toast.createError': 'Create error: ',
    'toast.settingsSaved': 'Settings saved.',
    'validation.required': 'Project, owner and description are required.',
    'common.loading': 'Loading...',
    'common.saving': 'Saving...',
    'common.error': 'Error: '
  }
};

// Valeur m\xE9tier (stock\xE9e dans la feuille, jamais traduite) -> cl\xE9 de libell\xE9 affich\xE9.
const STATUS_LABEL_KEYS = {
  'Non commenc\xE9': 'status.notStarted',
  'En cours': 'status.inProgress',
  'En attente': 'status.waiting',
  'Bloqu\xE9': 'status.blocked',
  'Termin\xE9': 'status.done'
};
const PRIORITY_LABEL_KEYS = {
  'Haute': 'priority.high',
  'Moyenne': 'priority.medium',
  'Basse': 'priority.low'
};

let currentLang = localStorage.getItem(LANG_STORAGE_KEY) || (navigator.language && navigator.language.indexOf('fr') === 0 ? 'fr' : 'en');

function t(key, vars) {
  let str = (STRINGS[currentLang] && STRINGS[currentLang][key]) || STRINGS.fr[key] || key;
  if (vars) {
    Object.keys(vars).forEach(k => { str = str.replace('{' + k + '}', vars[k]); });
  }
  return str;
}

function statusLabel(value) {
  return STATUS_LABEL_KEYS[value] ? t(STATUS_LABEL_KEYS[value]) : value;
}
function priorityLabel(value) {
  return PRIORITY_LABEL_KEYS[value] ? t(PRIORITY_LABEL_KEYS[value]) : value;
}

function applyTranslations() {
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => { el.placeholder = t(el.dataset.i18nPlaceholder); });
  document.querySelectorAll('[data-i18n-title]').forEach(el => { el.title = t(el.dataset.i18nTitle); });
  // <option> : le texte affich\xE9 change, la value (donn\xE9e m\xE9tier) ne change jamais.
  document.querySelectorAll('#inputPriorite option').forEach(opt => { opt.textContent = priorityLabel(opt.value); });
  document.querySelectorAll('#inputStatut option').forEach(opt => { opt.textContent = statusLabel(opt.value); });
  document.querySelectorAll('.lang-btn').forEach(btn => btn.classList.toggle('active', btn.dataset.lang === currentLang));
  document.documentElement.lang = currentLang;
}

function setLang(lang) {
  currentLang = lang;
  localStorage.setItem(LANG_STORAGE_KEY, lang);
  applyTranslations();
  populateDynamicDropdowns();
  render();
}

function wireLangSwitch() {
  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.addEventListener('click', () => setLang(btn.dataset.lang));
  });
}

// ----------------------------------------------------------------------

const STATUTS = ['Non commenc\xE9', 'En cours', 'En attente', 'Bloqu\xE9', 'Termin\xE9'];
let rawActionsData = [];
let filteredActionsData = [];
let currentView = 'kanban';
let draggedActionId = null;

let selectedProjects = [];
let selectedStatuts = [];
let selectedFrequencies = [];
let selectedNatures = [];

window.addEventListener('DOMContentLoaded', () => {
  applyTranslations();
  wireLangSwitch();
  initStatutDropdown();
  fetchServerData();

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.filter-group')) {
      document.querySelectorAll('.custom-dropdown-menu').forEach(m => m.classList.remove('show'));
    }
  });
});

function toggleDropdown(id, event) {
  if (event) event.stopPropagation();
  const menu = document.getElementById(id);
  const isShow = menu.classList.contains('show');
  document.querySelectorAll('.custom-dropdown-menu').forEach(m => m.classList.remove('show'));
  if (!isShow) menu.classList.add('show');
}

function initStatutDropdown() {
  const container = document.getElementById('statutMenu');
  container.innerHTML = '';
  STATUTS.forEach(s => {
    const item = document.createElement('label');
    item.className = 'dropdown-item';
    item.innerHTML = \`<input type="checkbox" value="\${s}"> <span>\${escapeHtml(statusLabel(s))}</span>\`;
    item.querySelector('input').addEventListener('change', onStatutCheckChange);
    container.appendChild(item);
  });
}

function populateDynamicDropdowns() {
  const projContainer = document.getElementById('projetMenu');
  projContainer.innerHTML = '';
  const projets = [...new Set(rawActionsData.map(a => a.projet).filter(Boolean))].sort();
  projets.forEach(p => {
    const item = document.createElement('label');
    item.className = 'dropdown-item';
    item.innerHTML = \`<input type="checkbox" value="\${escapeHtml(p)}"> <span>\${escapeHtml(p)}</span>\`;
    item.querySelector('input').addEventListener('change', onProjetCheckChange);
    projContainer.appendChild(item);
  });

  const freqContainer = document.getElementById('frequencyMenu');
  freqContainer.innerHTML = '';
  const frequencies = [...new Set(rawActionsData.map(a => a.frequency).filter(Boolean))].sort();
  frequencies.forEach(f => {
    const item = document.createElement('label');
    item.className = 'dropdown-item';
    item.innerHTML = \`<input type="checkbox" value="\${escapeHtml(f)}"> <span>\${escapeHtml(f)}</span>\`;
    item.querySelector('input').addEventListener('change', onFrequencyCheckChange);
    freqContainer.appendChild(item);
  });

  const natContainer = document.getElementById('natureMenu');
  natContainer.innerHTML = '';
  const natures = [...new Set(rawActionsData.map(a => a.nature).filter(Boolean))].sort();
  natures.forEach(n => {
    const item = document.createElement('label');
    item.className = 'dropdown-item';
    item.innerHTML = \`<input type="checkbox" value="\${escapeHtml(n)}"> <span>\${escapeHtml(n)}</span>\`;
    item.querySelector('input').addEventListener('change', onNatureCheckChange);
    natContainer.appendChild(item);
  });
}

function onProjetCheckChange() {
  const checkboxes = document.querySelectorAll('#projetMenu input[type="checkbox"]:checked');
  selectedProjects = Array.from(checkboxes).map(cb => cb.value.toLowerCase());
  updateLabel('projetBtnLabel', selectedProjects, checkboxes, t('filter.all'));
  applyFilters();
}

function onStatutCheckChange() {
  const checkboxes = document.querySelectorAll('#statutMenu input[type="checkbox"]:checked');
  selectedStatuts = Array.from(checkboxes).map(cb => cb.value.toLowerCase());
  updateLabel('statutBtnLabel', selectedStatuts, checkboxes, t('filter.all'), statusLabel);
  applyFilters();
}

function onFrequencyCheckChange() {
  const checkboxes = document.querySelectorAll('#frequencyMenu input[type="checkbox"]:checked');
  selectedFrequencies = Array.from(checkboxes).map(cb => cb.value.toLowerCase());
  updateLabel('frequencyBtnLabel', selectedFrequencies, checkboxes, t('filter.allFem'));
  applyFilters();
}

function onNatureCheckChange() {
  const checkboxes = document.querySelectorAll('#natureMenu input[type="checkbox"]:checked');
  selectedNatures = Array.from(checkboxes).map(cb => cb.value.toLowerCase());
  updateLabel('natureBtnLabel', selectedNatures, checkboxes, t('filter.allFem'));
  applyFilters();
}

function updateLabel(elementId, selectedArray, checkboxes, defaultText, labelFn) {
  const label = document.getElementById(elementId);
  if (selectedArray.length === 0) label.textContent = defaultText;
  else if (selectedArray.length === 1) label.textContent = labelFn ? labelFn(checkboxes[0].value) : checkboxes[0].value;
  else label.textContent = t('filter.selected', { n: selectedArray.length });
}

function fetchServerData() {
  showToast(t('toast.loadingData'));
  google.script.run
    .withSuccessHandler(data => {
      rawActionsData = data;
      populateDynamicDropdowns();
      applyFilters();
      showToast(t('toast.dataUpToDate'));
    })
    .withFailureHandler(err => showToast(t('toast.loadError') + err.message, true))
    .api_getActionsData();
}

function applyFilters() {
  const searchFilter = document.getElementById('filterSearch').value.toLowerCase();

  filteredActionsData = rawActionsData.filter(item => {
    const matchProjet = selectedProjects.length === 0 ||
      (item.projet && selectedProjects.includes(item.projet.toLowerCase()));
    const matchStatut = selectedStatuts.length === 0 ||
      (item.statut && selectedStatuts.includes(item.statut.toLowerCase()));
    const matchFrequency = selectedFrequencies.length === 0 ||
      (item.frequency && selectedFrequencies.includes(item.frequency.toLowerCase()));
    const matchNature = selectedNatures.length === 0 ||
      (item.nature && selectedNatures.includes(item.nature.toLowerCase()));

    const matchSearch = !searchFilter ||
      (item.description && item.description.toLowerCase().includes(searchFilter)) ||
      (item.porteur && item.porteur.toLowerCase().includes(searchFilter)) ||
      (item.id && item.id.toLowerCase().includes(searchFilter)) ||
      (item.commentaires && item.commentaires.toLowerCase().includes(searchFilter));

    return matchProjet && matchStatut && matchFrequency && matchNature && matchSearch;
  });

  render();
}

function render() {
  if (currentView === 'kanban') renderKanban();
  else renderTable();
}

function renderKanban() {
  const board = document.getElementById('kanbanView');
  board.innerHTML = '';

  STATUTS.forEach(statut => {
    const actionsForStatut = filteredActionsData.filter(a => a.statut === statut);

    const col = document.createElement('div');
    col.className = 'kanban-col';
    col.dataset.statut = statut;

    col.innerHTML = \`
      <div class="kanban-col-header">
        <span>\${escapeHtml(statusLabel(statut))}</span>
        <span class="kanban-col-count">\${actionsForStatut.length}</span>
      </div>
      <div class="kanban-cards"></div>
    \`;

    col.addEventListener('dragover', e => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      col.classList.add('drag-over');
    });

    col.addEventListener('dragleave', () => col.classList.remove('drag-over'));

    col.addEventListener('drop', e => {
      e.preventDefault();
      col.classList.remove('drag-over');
      if (draggedActionId) {
        updateStatusOptimistic(draggedActionId, statut);
        draggedActionId = null;
      }
    });

    const cardsContainer = col.querySelector('.kanban-cards');

    actionsForStatut.forEach(action => {
      const card = document.createElement('div');
      card.className = \`card prio-\${action.priorite}\`;
      card.setAttribute('draggable', 'true');

      if (action.commentaires && action.commentaires.trim() !== '') {
        card.setAttribute('data-tooltip', t('note.prefix') + action.commentaires);
      }

      card.innerHTML = \`
        <button class="btn-edit-card" title="\${escapeHtml(t('tooltip.editAction'))}">\u{1F58A}\uFE0F</button>
        <div class="card-header">
          <span style="font-weight: 700; color: #2563eb; text-transform: uppercase; font-size: 0.72rem;">\${escapeHtml(action.projet)}</span>
          <span style="font-size:0.68rem; background:#f3f4f6; padding:2px 5px; border-radius:3px; color:#4b5563;">\${escapeHtml(action.id)}</span>
        </div>
        <div class="card-title">
          \${escapeHtml(action.description)}
          \${action.commentaires ? \`<span class="tooltip-icon" title="\${escapeHtml(t('tooltip.hasNotes'))}">\u{1F4DD}</span>\` : ''}
        </div>
        <div class="card-tags">
          \${action.frequency ? \`<span class="tag tag-freq">\u{1F504} \${escapeHtml(action.frequency)}</span>\` : ''}
          \${action.nature ? \`<span class="tag tag-nature">\u{1F3F7}\uFE0F \${escapeHtml(action.nature)}</span>\` : ''}
        </div>
        <div class="card-meta">
          <span>\u{1F464} \${escapeHtml(action.porteur)}</span>
          <span>\u{1F4C5} \${action.dateEcheance || t('na')}</span>
        </div>
      \`;

      const editBtn = card.querySelector('.btn-edit-card');
      editBtn.addEventListener('click', e => {
        e.stopPropagation();
        openModalForEdit(action.id);
      });

      card.addEventListener('dragstart', e => {
        draggedActionId = action.id;
        e.dataTransfer.setData('text/plain', action.id);
        e.dataTransfer.effectAllowed = 'move';
        card.classList.add('dragging');
      });

      card.addEventListener('dragend', () => card.classList.remove('dragging'));

      cardsContainer.appendChild(card);
    });

    board.appendChild(col);
  });
}

function renderTable() {
  const tbody = document.getElementById('tableBody');
  tbody.innerHTML = '';

  filteredActionsData.forEach(action => {
    const tr = document.createElement('tr');
    tr.innerHTML = \`
      <td><strong>\${escapeHtml(action.id)}</strong></td>
      <td>\${escapeHtml(action.projet)}</td>
      <td>
        \${escapeHtml(action.description)}
        \${action.commentaires ? \`<span class="tooltip-icon" data-tooltip="\${escapeHtml(action.commentaires)}">\u{1F4DD}</span>\` : ''}
      </td>
      <td>\${escapeHtml(action.porteur)}</td>
      <td><span class="tag tag-freq">\${escapeHtml(action.frequency || '-')}</span></td>
      <td><span class="tag tag-nature">\${escapeHtml(action.nature || '-')}</span></td>
      <td>\${action.dateEcheance}</td>
      <td><span class="badge" style="background:#f3f4f6;">\${escapeHtml(priorityLabel(action.priorite))}</span></td>
      <td>
        <select class="status-select" style="padding:4px 8px;">
          \${STATUTS.map(s => \`<option value="\${s}" \${s === action.statut ? 'selected' : ''}>\${escapeHtml(statusLabel(s))}</option>\`).join('')}
        </select>
      </td>
      <td>
        <button class="btn-edit-row" style="cursor:pointer; border:none; background:none;">\u{1F58A}\uFE0F</button>
      </td>
    \`;

    tr.querySelector('.status-select').addEventListener(
      'change',
      e => updateStatusOptimistic(action.id, e.target.value)
    );
    tr.querySelector('.btn-edit-row').addEventListener('click', () => openModalForEdit(action.id));

    tbody.appendChild(tr);
  });
}

function switchView(view) {
  currentView = view;
  document.getElementById('btnKanbanView').classList.toggle('active', view === 'kanban');
  document.getElementById('btnTableView').classList.toggle('active', view === 'table');
  document.getElementById('kanbanView').style.display = view === 'kanban' ? 'grid' : 'none';
  document.getElementById('tableView').style.display = view === 'table' ? 'block' : 'none';
  render();
}

function updateStatusOptimistic(id, newStatut) {
  const targetAction = rawActionsData.find(a => String(a.id) === String(id));
  if (!targetAction || targetAction.statut === newStatut) return;

  const oldStatut = targetAction.statut;
  targetAction.statut = newStatut;

  applyFilters();
  showToast(t('toast.actionModified', { id, statut: statusLabel(newStatut) }));

  google.script.run
    .withFailureHandler(err => {
      targetAction.statut = oldStatut;
      applyFilters();
      showToast(t('toast.syncError'), true);
    })
    .api_updateActionStatus(id, newStatut);
}

function handleFormSubmit() {
  const editId = document.getElementById('editActionId').value;
  const formData = {
    id: editId,
    projet: document.getElementById('inputProjet').value,
    description: document.getElementById('inputDescription').value,
    porteur: document.getElementById('inputPorteur').value,
    frequency: document.getElementById('inputFrequency').value,
    nature: document.getElementById('inputNature').value,
    dateEcheance: document.getElementById('inputDateEcheance').value,
    priorite: document.getElementById('inputPriorite').value,
    statut: document.getElementById('inputStatut').value,
    commentaires: document.getElementById('inputCommentaires').value
  };

  if (!formData.projet || !formData.porteur || !formData.description) {
    showToast(t('validation.required'), true);
    return;
  }

  closeModal();

  if (editId) {
    const index = rawActionsData.findIndex(a => String(a.id) === String(editId));
    if (index !== -1) {
      rawActionsData[index] = { ...rawActionsData[index], ...formData };
      applyFilters();
    }
    showToast(t('toast.updating'));

    google.script.run
      .withSuccessHandler(updatedAction => {
        fetchServerData();
        showToast(t('toast.actionUpdated', { id: updatedAction.id }));
      })
      .withFailureHandler(err => showToast(t('toast.updateError') + err.message, true))
      .api_updateAction(formData);
  } else {
    showToast(t('toast.creating'));
    google.script.run
      .withSuccessHandler(createdAction => {
        rawActionsData.push(createdAction);
        populateDynamicDropdowns();
        applyFilters();
        showToast(t('toast.actionCreated', { id: createdAction.id }));
      })
      .withFailureHandler(err => showToast(t('toast.createError') + err.message, true))
      .api_createAction(formData);
  }
}

function openModalForCreate() {
  document.getElementById('editActionId').value = '';
  document.getElementById('inputProjet').value = '';
  document.getElementById('inputPorteur').value = '';
  document.getElementById('inputDescription').value = '';
  document.getElementById('inputFrequency').value = '';
  document.getElementById('inputNature').value = '';
  document.getElementById('inputDateEcheance').value = '';
  document.getElementById('inputPriorite').value = 'Moyenne';
  document.getElementById('inputStatut').value = 'Non commenc\xE9';
  document.getElementById('inputCommentaires').value = '';
  document.getElementById('modalTitle').textContent = t('modal.newActionTitle');
  document.getElementById('btnSubmitForm').textContent = t('action.createAction');
  document.getElementById('actionModal').classList.add('active');
}

function openModalForEdit(id) {
  const action = rawActionsData.find(a => String(a.id) === String(id));
  if (!action) return;

  document.getElementById('editActionId').value = action.id;
  document.getElementById('inputProjet').value = action.projet || '';
  document.getElementById('inputPorteur').value = action.porteur || '';
  document.getElementById('inputDescription').value = action.description || '';
  document.getElementById('inputFrequency').value = action.frequency || '';
  document.getElementById('inputNature').value = action.nature || '';
  document.getElementById('inputDateEcheance').value = action.dateEcheance || '';
  document.getElementById('inputPriorite').value = action.priorite || 'Moyenne';
  document.getElementById('inputStatut').value = action.statut || 'Non commenc\xE9';
  document.getElementById('inputCommentaires').value = action.commentaires || '';

  document.getElementById('modalTitle').textContent = t('modal.editActionTitle', { id: action.id });
  document.getElementById('btnSubmitForm').textContent = t('action.updateAction');
  document.getElementById('actionModal').classList.add('active');
}

function closeModal() {
  document.getElementById('actionModal').classList.remove('active');
}

function showToast(message, isError = false) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.style.background = isError ? '#dc2626' : '#1f2937';
  toast.style.display = 'block';
  setTimeout(() => { toast.style.display = 'none'; }, 3000);
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// R\xE9glages : formulaire construit dynamiquement \xE0 partir de api_getConfigFields()
// (description des champs, voir core/config CONFIG_FIELDS) plut\xF4t que cod\xE9 en dur ici.
// Les libell\xE9s viennent du serveur (d\xE9j\xE0 en fran\xE7ais, donn\xE9es de config) \u2014 non traduits.
function openSettingsModal() {
  var container = document.getElementById('settingsFields');
  var status = document.getElementById('settingsStatus');
  status.textContent = t('common.loading');
  container.innerHTML = '';
  document.getElementById('settingsModal').classList.add('active');

  google.script.run
    .withSuccessHandler(function (fields) {
      google.script.run
        .withSuccessHandler(function (values) {
          container.innerHTML = fields.map(function (f) {
            var value = values[f.key] || '';
            var inputType = f.type === 'number' ? 'number' : 'text';
            return '<div class="form-group">' +
              '<label>' + escapeHtml(f.label) + (f.required ? ' *' : '') + '</label>' +
              '<input type="' + inputType + '" class="settings-field" data-key="' + escapeHtml(f.key) + '" value="' + escapeHtml(value) + '">' +
              '<small style="color:var(--text-muted);">' + escapeHtml(f.description) + '</small>' +
              '</div>';
          }).join('');
          status.textContent = '';
        })
        .withFailureHandler(function (err) {
          status.textContent = t('common.error') + err.message;
        })
        .api_getConfigValues();
    })
    .withFailureHandler(function (err) {
      status.textContent = t('common.error') + err.message;
    })
    .api_getConfigFields();
}

function closeSettingsModal() {
  document.getElementById('settingsModal').classList.remove('active');
}

function handleSaveSettings() {
  var values = {};
  document.querySelectorAll('.settings-field').forEach(function (el) {
    values[el.dataset.key] = el.value;
  });
  var status = document.getElementById('settingsStatus');
  status.textContent = t('common.saving');

  google.script.run
    .withSuccessHandler(function () {
      status.textContent = t('toast.settingsSaved');
      showToast(t('toast.settingsSaved'));
    })
    .withFailureHandler(function (err) {
      status.textContent = t('common.error') + err.message;
    })
    .api_setConfigValues(values);
}
`;

  // src/main.ts
  function doGet() {
    const page = String(ui_default).replace("/*__CSS__*/", String(styles_default)).replace("/*__JS__*/", String(client_default));
    return HtmlService.createHtmlOutput(page).setTitle("MyAssistant-Backlog").addMetaTag("viewport", "width=device-width, initial-scale=1").setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  }
  function onSyncMeetingNotes() {
    syncMeetingNotesTrigger();
  }
  var api = {
    getActionsData() {
      return listActions();
    },
    createAction(payload) {
      return createAction(payload);
    },
    updateAction(payload) {
      return updateAction(payload);
    },
    updateActionStatus(id, newStatut) {
      return updateActionStatus(id, newStatut);
    },
    getConfigFields() {
      return CONFIG_FIELDS.filter((f) => f.modules.includes("backlog"));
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
function onSyncMeetingNotes() { return App.onSyncMeetingNotes(); }
function api_getActionsData() { return App.api.getActionsData(); }
function api_createAction(p) { return App.api.createAction(p); }
function api_updateAction(p) { return App.api.updateAction(p); }
function api_updateActionStatus(id, statut) { return App.api.updateActionStatus(id, statut); }
function api_getConfigFields() { return App.api.getConfigFields(); }
function api_getConfigValues() { return App.api.getConfigValues(); }
function api_setConfigValues(values) { return App.api.setConfigValues(values); }
function version() { return BUILD_INFO; }
