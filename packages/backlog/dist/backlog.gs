/**
 * ⚠️ CODE GÉNÉRÉ — NE PAS MODIFIER DANS L'ÉDITEUR APPS SCRIPT
 * Source : github.com/pingouinos/myassistant (packages/backlog)
 * Build   : 7f467e2 — 2026-10-07T11:58:40.818Z
 */
var BUILD_INFO = { sha: '7f467e2', date: '2026-10-07T11:58:40.818Z' };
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
  var DocsApiError = class extends AppError {
  };
  var ValidationError = class extends AppError {
  };

  // ../core/src/drive/index.ts
  var SHORTCUT_MIME_TYPE = "application/vnd.google-apps.shortcut";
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
    /** Inventaire léger d'un dossier, sans lire le contenu des fichiers. */
    static listFiles(folderId) {
      const files = [];
      const iterator = DriveApp.getFolderById(folderId).getFiles();
      while (iterator.hasNext()) {
        const file = iterator.next();
        files.push({ id: file.getId(), name: file.getName() });
      }
      return files;
    }
    /** Premier dossier parent d'un fichier, '' s'il n'en a pas (fichier partagé hors de "Mon Drive"). */
    static parentFolderId(fileId) {
      const parents = DriveApp.getFileById(fileId).getParents();
      return parents.hasNext() ? parents.next().getId() : "";
    }
    /** Écrase par ID afin de neutraliser un ancien corpus tout en gardant son URL stable. */
    static overwriteFile(fileId, content) {
      DriveApp.getFileById(fileId).setContent(content);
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
    /** Lit un fichier par nom dans un dossier — null s'il n'existe pas. Repli du renderer quand un contentFileId enregistré est périmé (fichier supprimé puis recréé : nouvel ID, ligne pas réécrite tant que la source est "unchanged") — le nom, lui, est déterministe. */
    static readFileByName(folderId, filename) {
      const files = DriveApp.getFolderById(folderId).getFilesByName(filename);
      return files.hasNext() ? files.next().getBlob().getDataAsString() : null;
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
    /**
     * Résout un raccourci Drive vers son fichier cible (§5.1 — "un raccourci
     * dans le dossier de notes" comme parade au balayage limité aux dossiers
     * déclarés ; réutilisé par rag pour les "sources curées"). Ne lève
     * jamais : appelée depuis la boucle d'énumération de rag
     * (enumerateScanFolderFiles), qui n'est pas protégée par le try/catch
     * par-item de JobRunner — un raccourci cassé ne doit jamais faire
     * échouer tout le scan, seulement ce fichier-là (voir extractContent,
     * qui lève sur un mimeType SHORTCUT encore non résolu à ce stade,
     * remontant alors dans le chemin protégé de JobRunner). Boucle sur
     * quelques sauts par prudence (chaîne de raccourcis).
     */
    static resolveShortcut(file) {
      let current = file;
      for (let hop = 0; hop < 3; hop++) {
        if (current.getMimeType() !== MimeType.SHORTCUT) return current;
        const targetId = current.getTargetId();
        if (!targetId) return null;
        try {
          current = DriveApp.getFileById(targetId);
        } catch {
          return null;
        }
      }
      return current.getMimeType() === MimeType.SHORTCUT ? null : current;
    }
    /** Crée un raccourci vers `targetId` dans `folderId` (widget "Sources curées", rag). */
    static createShortcut(folderId, targetId) {
      return DriveApp.getFolderById(folderId).createShortcut(targetId);
    }
    /** Raccourcis présents dans `folderId` — jamais ceux en corbeille, Drive ne les liste pas. */
    static listShortcuts(folderId) {
      const result = [];
      const it = DriveApp.getFolderById(folderId).getFiles();
      while (it.hasNext()) {
        const file = it.next();
        if (file.getMimeType() === MimeType.SHORTCUT) result.push(file);
      }
      return result;
    }
    /**
     * Mêmes raccourcis que `listShortcuts`, mais en métadonnées plates et via
     * le service avancé Drive : le filtre par mimeType est appliqué côté
     * serveur (au lieu d'énumérer tout le dossier pour rejeter les non-
     * raccourcis un par un), et `shortcutDetails` arrive dans la même réponse
     * plutôt que par un `getTargetId()`/`getTargetMimeType()` par fichier.
     *
     * Renvoie des objets simples et non des `Drive.File` : l'appelant ne peut
     * ainsi pas rappeler un getter et réintroduire un aller-retour par ligne.
     */
    static listShortcutInfos(folderId) {
      if (!/^[A-Za-z0-9_-]+$/.test(folderId)) throw new Error(`Invalid Drive folder id: ${folderId}`);
      const infos = [];
      let pageToken;
      do {
        const response = Drive.Files.list({
          q: `'${folderId}' in parents and mimeType = '${SHORTCUT_MIME_TYPE}' and trashed = false`,
          fields: "nextPageToken,items(id,title,alternateLink,createdDate,shortcutDetails(targetId,targetMimeType))",
          maxResults: 1e3,
          supportsAllDrives: true,
          includeItemsFromAllDrives: true,
          pageToken
        });
        (response.items || []).forEach((item) => {
          var _a, _b;
          infos.push({
            id: item.id || "",
            name: item.title || "",
            url: item.alternateLink || "",
            targetId: ((_a = item.shortcutDetails) == null ? void 0 : _a.targetId) || "",
            targetMimeType: ((_b = item.shortcutDetails) == null ? void 0 : _b.targetMimeType) || "",
            createdAt: item.createdDate || ""
          });
        });
        pageToken = response.nextPageToken;
      } while (pageToken);
      return infos;
    }
    /** Corbeille (réversible, ~30 jours) — jamais de suppression physique (règle d'or #13). */
    static trashFile(fileId) {
      DriveApp.getFileById(fileId).setTrashed(true);
    }
    /**
     * Cherche un dossier par nom ; le crée s'il n'existe pas. Sans
     * `parentFolderId`, la recherche porte sur tout le Drive (pas seulement
     * la racine "Mon Drive") — c'est justement l'emplacement qu'on ne veut
     * pas avoir à connaître à l'avance, même règle que `writeSharedConfig`
     * ci-dessous pour l'ID. Avec `parentFolderId`, la recherche est bornée à
     * ce dossier précis, pour ne jamais confondre avec un homonyme ailleurs
     * sur le Drive. Utilisé par l'installation "un clic" de chaque module
     * (voir `rag`/`backlog`/`planner` `src/install/`, ARCHITECTURE.md §3.8).
     */
    static ensureFolder(name, parentFolderId) {
      if (!parentFolderId) {
        const existing2 = DriveApp.getFoldersByName(name);
        if (existing2.hasNext()) return existing2.next().getId();
        return DriveApp.createFolder(name).getId();
      }
      const parent = DriveApp.getFolderById(parentFolderId);
      const existing = parent.getFoldersByName(name);
      if (existing.hasNext()) return existing.next().getId();
      return parent.createFolder(name).getId();
    }
    /**
     * Écrit (en la fusionnant à l'existant) le fichier de découverte partagé
     * entre les trois projets Apps Script — `ScriptProperties` étant
     * cloisonnées par projet (§4.4), c'est le seul canal qui leur permet de
     * se transmettre des IDs sans copier/coller manuel. Retrouvé par NOM
     * plutôt que par ID : c'est justement l'ID qu'on cherche à ne plus avoir
     * à connaître à l'avance.
     *
     * Fusion, jamais écrasement total : `rag`, `backlog` et `planner`
     * publient chacun leur propre installation indépendamment (ARCHITECTURE.md
     * §3.8) — un appel de l'un ne doit jamais effacer ce qu'un autre a déjà
     * écrit ici.
     */
    static writeSharedConfig(values) {
      const file = _DriveIndex.findSharedConfigFile_();
      const existing = file ? _DriveIndex.parseSharedConfigFile_(file) : {};
      const json = JSON.stringify({ ...existing, ...values }, null, 2);
      if (file) {
        file.setContent(json);
      } else {
        DriveApp.createFile(SHARED_CONFIG_FILENAME, json, MimeType.PLAIN_TEXT);
      }
    }
    /**
     * Retrouve et lit le fichier de découverte partagé. `null` s'il n'existe
     * pas encore (aucun module n'a encore été installé) — jamais d'erreur
     * pour une simple absence. Lève en revanche si le nom est ambigu
     * (plusieurs fichiers), plutôt que de résoudre au hasard vers
     * potentiellement le mauvais classeur.
     */
    static discoverSharedConfig() {
      const file = _DriveIndex.findSharedConfigFile_();
      return file ? _DriveIndex.parseSharedConfigFile_(file) : null;
    }
    static findSharedConfigFile_() {
      const files = [];
      const it = DriveApp.getFilesByName(SHARED_CONFIG_FILENAME);
      while (it.hasNext()) {
        const file = it.next();
        if (!file.isTrashed()) files.push(file);
      }
      if (!files.length) return null;
      if (files.length > 1) {
        throw new ValidationError(`Multiple files named "${SHARED_CONFIG_FILENAME}" found on Drive (${files.map((f) => f.getId()).join(", ")}) \u2014 remove the duplicates before discovering config.`);
      }
      return files[0];
    }
    static parseSharedConfigFile_(file) {
      try {
        return JSON.parse(file.getBlob().getDataAsString());
      } catch (e) {
        throw new ValidationError(`Could not parse ${SHARED_CONFIG_FILENAME}: ${e instanceof Error ? e.message : String(e)}`);
      }
    }
  };
  var SHARED_CONFIG_FILENAME = "myassistant-config.json";
  function parseDriveFileId(input) {
    const trimmed = (input || "").trim();
    if (!trimmed) return null;
    const patterns = [/\/d\/([-\w]{10,})/, /[?&]id=([-\w]{10,})/, /\/folders\/([-\w]{10,})/];
    for (const pattern of patterns) {
      const match = trimmed.match(pattern);
      if (match) return match[1];
    }
    return /^[-\w]{10,}$/.test(trimmed) ? trimmed : null;
  }

  // ../core/src/config/index.ts
  var CONFIG_FIELDS = [
    { key: "DATA_SPREADSHEET_ID", label: "MyAssistant_Data \u2014 ID du classeur", labelEn: "MyAssistant_Data \u2014 Workbook ID", description: "Classeur unique de pilotage (r\xE9f\xE9rentiel, actions, d\xE9cisions, RAID, liens). Rempli par le bouton Installation.", descriptionEn: "Single steering workbook (referentiel, actions, decisions, RAID, links). Filled by the Install button.", required: false, type: "string", modules: ["backlog"], section: "general" },
    { key: "REFERENTIEL_SPREADSHEET_ID", label: "R\xE9f\xE9rentiel \u2014 ID du classeur", labelEn: "Referentiel \u2014 Workbook ID", description: "Classeur MyAssistant_Reference partag\xE9 \u2014 config curat\xE9e \xE0 la main (voir scripts/seed-referentiel.mjs). Laisser vide pour le retrouver automatiquement (config partag\xE9e).", descriptionEn: "Shared MyAssistant_Reference workbook \u2014 hand-curated config (see scripts/seed-referentiel.mjs). Leave empty to auto-discover (shared config).", required: false, type: "string", modules: ["rag", "backlog", "planner"], section: "general" },
    { key: "INDEX_SPREADSHEET_ID", label: "Index \u2014 ID du classeur", labelEn: "Index \u2014 Workbook ID", description: "Classeur MyAssistant_Index partag\xE9 \u2014 registres g\xE9n\xE9r\xE9s par les scans (DOCUMENTS, MEETINGS, THREADS, EMAILS, LINKS), distinct du r\xE9f\xE9rentiel. Laisser vide pour le retrouver automatiquement.", descriptionEn: "Shared MyAssistant_Index workbook \u2014 scan-generated registries (DOCUMENTS, MEETINGS, THREADS, EMAILS, LINKS), distinct from the referentiel. Leave empty to auto-discover.", required: false, type: "string", modules: ["rag", "backlog"], section: "general" },
    { key: "RAG_SPREADSHEET_ID", label: "rag \u2014 ID du classeur de logs", labelEn: "rag \u2014 logs workbook ID", description: "Classeur o\xF9 rag \xE9crit ses journaux d'ex\xE9cution (feuille LOGS \u2014 un scan planifi\xE9 = plusieurs lignes). Optionnel : vide, les logs sont \xE9crits dans le r\xE9f\xE9rentiel \xE0 la place, qu'ils finissent par encombrer.", descriptionEn: "Workbook where rag writes its execution logs (LOGS sheet \u2014 one scheduled scan = several rows). Optional: empty, logs are written to the referentiel instead, which they end up cluttering.", required: false, type: "string", modules: ["rag"], section: "general" },
    { key: "BACKLOG_SPREADSHEET_ID", label: "backlog \u2014 ID du classeur propre", labelEn: "backlog \u2014 own workbook ID", description: "Classeur ACTIONS de backlog. DECISIONS et RAID ne sont pas ici : ils vivent dans le classeur Index partag\xE9, que rag et planner doivent lire (\xA77, D-014).", descriptionEn: "backlog's ACTIONS workbook. DECISIONS and RAID are not here: they live in the shared Index workbook, which rag and planner must read (\xA77, D-014).", required: false, type: "string", modules: ["backlog"], section: "general" },
    { key: "PLANNER_SPREADSHEET_ID", label: "planner \u2014 ID du classeur actif", labelEn: "planner \u2014 active workbook ID", description: "Classeur Tasks actuellement servi par ce d\xE9ploiement \u2014 modifiable aussi depuis l'\xE9cran de connexion de planner lui-m\xEAme.", descriptionEn: "Tasks workbook currently served by this deployment \u2014 also editable from planner's own connection screen.", required: false, type: "string", modules: ["planner"], section: "general" },
    { key: "MARKDOWN_FOLDER_ID", label: "Dossier Drive \u2014 Markdown GEM", labelEn: "Drive folder \u2014 GEM Markdown", description: "Dossier o\xF9 rag \xE9crit les INDEX_*.md et fichiers par th\xE8me.", descriptionEn: "Folder where rag writes the INDEX_*.md and per-theme files.", required: false, type: "string", modules: ["rag"], section: "sources" },
    { key: "CONTENT_FOLDER_ID", label: "Dossier Drive \u2014 contenu extrait", labelEn: "Drive folder \u2014 extracted content", description: "Dossier o\xF9 rag \xE9crit le contenu nettoy\xE9 de chaque fil Gmail et de chaque document scann\xE9 \u2014 repris tel quel dans les Markdown du GEM.", descriptionEn: "Folder where rag writes the cleaned content of each Gmail thread and each scanned document \u2014 reused as-is in the GEM Markdown files.", required: false, type: "string", modules: ["rag"], section: "sources" },
    { key: "SCAN_FOLDER_IDS", label: "Dossiers Drive scann\xE9s", labelEn: "Scanned Drive folders", description: "Dossiers balay\xE9s par la d\xE9couverte rag.", descriptionEn: "Folders scanned by rag discovery.", required: false, type: "stringList", modules: ["rag"], section: "sources" },
    { key: "MEETING_NOTES_FOLDER_ID", label: "Dossier des notes de r\xE9union", labelEn: "Meeting notes folder", description: "Un des dossiers scann\xE9s ci-dessus, d\xE9sign\xE9 comme LE dossier de notes (typeCode = NOTE_REUNION).", descriptionEn: "One of the folders scanned above, designated as THE notes folder (typeCode = NOTE_REUNION).", required: false, type: "string", modules: ["rag"], section: "sources" },
    { key: "CURATED_FOLDER_ID", label: "Dossier des sources individuelles", labelEn: "Individual sources folder", description: "Dossier GDrive permettant de stocker des URLs de documents individuels.", descriptionEn: "GDrive folder used to store URLs to individual documents.", required: false, type: "string", modules: ["rag"], section: "sources" },
    { key: "MAIL_WINDOW_DAYS", label: "Fen\xEAtre glissante Gmail (jours)", labelEn: "Gmail sliding window (days)", description: "D\xE9faut 120 \u2014 voir \xA75.2.1.", descriptionEn: "Default 120 \u2014 see \xA75.2.1.", required: false, type: "number", modules: ["rag"], section: "emails" },
    { key: "MAIL_MESSAGES_PER_THREAD", label: "Messages repris par fil", labelEn: "Messages kept per thread", description: "D\xE9faut 3 \u2014 nombre de messages les plus r\xE9cents publi\xE9s par fil. Un fil de 40 messages ne vaut pas 40 fois le dernier \xE9change ; les augmenter gonfle le corpus du GEM.", descriptionEn: "Default 3 \u2014 most recent messages published per thread. A 40-message thread is not worth 40\xD7 the latest exchange; raising this inflates the GEM corpus.", required: false, type: "number", modules: ["rag"], section: "emails" },
    { key: "MAIL_PERMANENT_LABEL", label: 'Label Gmail "permanent"', labelEn: 'Gmail "permanent" label', description: "D\xE9faut 'PLM/Permanent' \u2014 promeut un fil hors fen\xEAtre glissante.", descriptionEn: "Default 'PLM/Permanent' \u2014 promotes a thread out of the sliding window.", required: false, type: "string", modules: ["rag"], section: "emails" },
    { key: "GEM_TOKEN_BUDGET_PER_SOURCE", label: "Budget tokens par source", labelEn: "Token budget per source", description: "D\xE9faut 0 = pas de plafond, tout est publi\xE9 int\xE9gralement. Si renseign\xE9, une source d\xE9passant ce poids n'est PAS tronqu\xE9e : elle reste list\xE9e dans l'INDEX (titre, id, lien) mais son contenu n'est pas publi\xE9, et le GEM est instruit de renvoyer \xE0 l'original. \xC0 activer seulement si \xAB Sources les plus lourdes \xBB montre que quelques sources \xE9crasent le budget.", descriptionEn: "Default 0 = no cap, everything is published in full. When set, a source above this weight is NOT truncated: it stays listed in the INDEX (title, id, link) but its content is not published, and the GEM is instructed to point to the original. Enable only if 'Heaviest sources' shows a few sources crushing the budget.", required: false, type: "number", modules: ["rag"], section: "sources" },
    { key: "MAIL_LABEL_PREFIX", label: "Pr\xE9fixe des labels Gmail projet", labelEn: "Gmail project label prefix", description: "D\xE9faut 'PLM/' \u2014 voir scripts/sync-gmail-labels.mjs.", descriptionEn: "Default 'PLM/' \u2014 see scripts/sync-gmail-labels.mjs.", required: false, type: "string", modules: ["rag"], section: "emails" },
    { key: "NOTIFY_EMAIL", label: "E-mail d'alerte", labelEn: "Alert email", description: "Destinataire du mail r\xE9capitulatif en cas de trigger en \xE9chec.", descriptionEn: "Recipient of the summary email when a trigger fails.", required: true, type: "email", modules: ["rag", "backlog", "planner"], section: "general" }
  ];
  var cached = null;
  function readProperty_(props, bareKey) {
    const value = props.getProperty(bareKey);
    return value !== null ? value : props.getProperty(`DEV_${bareKey}`);
  }
  function getConfig(forceRefresh = false) {
    if (cached && !forceRefresh) return cached;
    const props = PropertiesService.getScriptProperties();
    const get = (key) => readProperty_(props, key);
    const dataSpreadsheetId = get("DATA_SPREADSHEET_ID") || "";
    let referentielSpreadsheetId = get("REFERENTIEL_SPREADSHEET_ID") || "";
    let indexSpreadsheetId = get("INDEX_SPREADSHEET_ID") || "";
    if (!dataSpreadsheetId && (!referentielSpreadsheetId || !indexSpreadsheetId)) {
      const shared = discoverSharedIds_();
      referentielSpreadsheetId = referentielSpreadsheetId || shared.referentielSpreadsheetId || "";
      indexSpreadsheetId = indexSpreadsheetId || shared.indexSpreadsheetId || "";
    }
    cached = {
      dataSpreadsheetId,
      referentielSpreadsheetId,
      indexSpreadsheetId,
      ragSpreadsheetId: get("RAG_SPREADSHEET_ID") || "",
      backlogSpreadsheetId: get("BACKLOG_SPREADSHEET_ID") || "",
      plannerSpreadsheetId: get("PLANNER_SPREADSHEET_ID") || "",
      markdownFolderId: get("MARKDOWN_FOLDER_ID") || "",
      contentFolderId: get("CONTENT_FOLDER_ID") || "",
      scanFolderIds: (get("SCAN_FOLDER_IDS") || "").split(",").map((s) => s.trim()).filter(Boolean),
      meetingNotesFolderId: get("MEETING_NOTES_FOLDER_ID") || "",
      curatedFolderId: get("CURATED_FOLDER_ID") || "",
      mailWindowDays: Number(get("MAIL_WINDOW_DAYS")) || 120,
      mailMessagesPerThread: Number(get("MAIL_MESSAGES_PER_THREAD")) || 3,
      mailPermanentLabel: get("MAIL_PERMANENT_LABEL") || "PLM/Permanent",
      mailLabelPrefix: get("MAIL_LABEL_PREFIX") || "PLM/",
      // `?? 12000` et non `|| 12000` : 0 est une valeur significative ici
      // (plafond désactivé), que `||` écraserait par le défaut.
      gemTokenBudgetPerSource: numberOrDefault_(get("GEM_TOKEN_BUDGET_PER_SOURCE"), 0),
      notifyEmail: get("NOTIFY_EMAIL") || ""
    };
    return cached;
  }
  var discoveryProblem = "";
  function discoverSharedIds_() {
    try {
      const shared = DriveIndex.discoverSharedConfig();
      discoveryProblem = shared ? "" : `${SHARED_CONFIG_FILENAME} not found on Drive (run rag's Installation first)`;
      return shared || {};
    } catch (e) {
      discoveryProblem = e instanceof Error ? e.message : String(e);
      return {};
    }
  }
  function configProblem(bareKey) {
    getConfig();
    const where = `${bareKey} is empty in this project's Script Properties`;
    return discoveryProblem ? `${where} and auto-discovery failed: ${discoveryProblem}` : `${where} and ${SHARED_CONFIG_FILENAME} does not contain it`;
  }
  function numberOrDefault_(raw, fallback) {
    if (raw === null || raw.trim() === "") return fallback;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
  }
  function invalidateConfigCache() {
    cached = null;
  }
  function setConfigValue(bareKey, value) {
    PropertiesService.getScriptProperties().setProperty(bareKey, value);
    invalidateConfigCache();
  }
  function setConfigValues(values) {
    PropertiesService.getScriptProperties().setProperties(values);
    invalidateConfigCache();
  }
  function getConfigValues() {
    const props = PropertiesService.getScriptProperties();
    const values = {};
    CONFIG_FIELDS.forEach((field) => {
      values[field.key] = readProperty_(props, field.key) || "";
    });
    return values;
  }

  // ../core/src/data/index.ts
  function schemaColumns(schema) {
    return Object.values(schema).map((f) => f.column);
  }
  var MODULE_WRITERS = ["rag", "backlog", "planner"];
  function partitionSheetName(base, writer) {
    return `${base}_${writer.toUpperCase()}`;
  }
  function mergePartitionRows(groups) {
    const byId = /* @__PURE__ */ new Map();
    groups.forEach((rows) => {
      rows.forEach((row) => {
        if (!byId.has(row.id)) byId.set(row.id, row);
      });
    });
    return Array.from(byId.values()).filter((row) => row.status !== "deleted");
  }
  function existingSheetNames(spreadsheetId, candidates) {
    const present = new Set(SpreadsheetApp.openById(spreadsheetId).getSheets().map((sheet) => sheet.getName()));
    return candidates.filter((name) => present.has(name));
  }
  function checkSheetHeaders(sheet, expected, actualHeaders, rows = 0) {
    if (actualHeaders === null) return { sheet, status: "missing", missingColumns: [], rows: 0 };
    const present = new Set(actualHeaders.map((h) => String(h || "").trim()));
    const missingColumns = expected.filter((column) => !present.has(column));
    return { sheet, status: missingColumns.length ? "columns" : "ok", missingColumns, rows };
  }
  function describeSheets(spreadsheetId, sheets) {
    const ss = SpreadsheetApp.openById(spreadsheetId);
    return sheets.map(([name, expected]) => {
      const sheet = ss.getSheetByName(name);
      if (!sheet) return checkSheetHeaders(name, expected, null);
      const lastCol = sheet.getLastColumn();
      const headers = lastCol ? sheet.getRange(1, 1, 1, lastCol).getValues()[0].map((h) => String(h || "")) : [];
      return checkSheetHeaders(name, expected, headers, Math.max(sheet.getLastRow() - 1, 0));
    });
  }
  function readSheetDisplayRows(spreadsheetId, preferredSheet) {
    const ss = SpreadsheetApp.openById(spreadsheetId);
    const sheet = ss.getSheetByName(preferredSheet) || ss.getSheets()[0];
    const lastRow = sheet.getLastRow();
    const lastCol = sheet.getLastColumn();
    if (lastRow < 1 || lastCol < 1) return { sheet: sheet.getName(), headers: [], rows: [] };
    const values = sheet.getRange(1, 1, lastRow, lastCol).getDisplayValues();
    return { sheet: sheet.getName(), headers: values[0], rows: values.slice(1) };
  }
  function copySheetIfEmpty(sourceId, targetId, sheetName) {
    const source = SpreadsheetApp.openById(sourceId).getSheetByName(sheetName);
    if (!source || source.getLastRow() < 2) return false;
    const target = SpreadsheetApp.openById(targetId);
    const existing = target.getSheetByName(sheetName);
    if (existing && existing.getLastRow() > 1) return false;
    const copy = source.copyTo(target);
    if (existing) target.deleteSheet(existing);
    copy.setName(sheetName);
    return true;
  }
  function findWorkbookInFolder_(parentFolderId, title) {
    const matches = DriveApp.getFolderById(parentFolderId).getFilesByName(title);
    if (!matches.hasNext()) return "";
    const file = matches.next();
    if (matches.hasNext()) {
      throw new ValidationError(`Multiple files named "${title}" found in this folder \u2014 remove the duplicates before installing again.`);
    }
    return file.getId();
  }
  function ensureWorkbook(spreadsheetId, title, sheets, parentFolderId) {
    const resolvedId = spreadsheetId || (parentFolderId ? findWorkbookInFolder_(parentFolderId, title) : "");
    const isNew = !resolvedId;
    const ss = isNew ? SpreadsheetApp.create(title) : SpreadsheetApp.openById(resolvedId);
    sheets.forEach(([name, headers]) => {
      const sheet = ss.getSheetByName(name) || ss.insertSheet(name);
      if (sheet.getLastRow() === 0) {
        sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      }
    });
    if (isNew) {
      const defaultSheet = ss.getSheets().find((s) => /^(Feuille ?1|Sheet1)$/i.test(s.getName()));
      if (defaultSheet && ss.getSheets().length > 1) ss.deleteSheet(defaultSheet);
      if (parentFolderId) DriveApp.getFileById(ss.getId()).moveTo(DriveApp.getFolderById(parentFolderId));
    }
    return ss.getId();
  }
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
      if (!this.spreadsheetId) throw new SchemaError(`No workbook configured for sheet "${this.sheetName}" \u2014 check this module's Settings.`);
      const ss = SpreadsheetApp.openById(this.spreadsheetId);
      const sheet = ss.getSheetByName(this.sheetName);
      if (!sheet) throw new SchemaError(`Sheet "${this.sheetName}" not found in workbook "${ss.getName()}" (${this.spreadsheetId}).`);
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
    /**
     * Insertion en lot à identifiants déjà connus (ex: `CHK` alloués par
     * `Ids.nextBatch` avant l'appel, `CRV` dérivés d'un hash) — n'appelle
     * jamais l'idGenerator, une seule écriture pour tout le lot comme
     * `insertMany`. Pendant `insertWithId` (une ligne à la fois) pour un lot :
     * évite N allers-retours Sheets quand une seule source produit plusieurs
     * nouvelles entités d'un coup (ex: un chunk par onglet d'un classeur).
     */
    insertManyWithId(entities) {
      if (entities.length === 0) return [];
      const sheet = this.getSheet();
      const map = this.getColumnMap(sheet);
      const columnCount = sheet.getLastColumn();
      const now = (/* @__PURE__ */ new Date()).toISOString();
      const fullEntities = entities.map(
        (e) => ({ ...e, createdAt: now, updatedAt: now, status: "active" })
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
    /**
     * Identifiant dérivé du contenu pour une révision de chunk (`CRV`,
     * ARCHITECTURE.md §4.3.9bis) — même construction que `linkId`. Une
     * révision au contenu identique (même chunk, même hash) produit toujours
     * le même ID : rejouer un scan sans changement ne crée jamais de doublon.
     */
    static chunkRevisionId(chunkId, contentHash) {
      const digestBytes = Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, `${chunkId}|${contentHash}`);
      const hex = digestBytes.slice(0, 6).map((b) => (b & 255).toString(16).padStart(2, "0")).join("");
      return `CRV-${hex}`;
    }
    /**
     * Identifiant dérivé du contenu pour une association entité×label (`LBL`)
     * — même construction que `linkId`/`chunkRevisionId`. La dimension reste
     * optionnelle afin de préserver les IDs historiques des labels de contenu ;
     * les nouvelles facettes typées (notamment `project`) la fournissent pour
     * qu'un code projet puisse coexister avec un label de contenu homonyme.
     */
    static labelId(entityId, labelCode, dimension) {
      const identity = dimension ? `${entityId}|${dimension}|${labelCode}` : `${entityId}|${labelCode}`;
      const digestBytes = Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, identity);
      const hex = digestBytes.slice(0, 6).map((b) => (b & 255).toString(16).padStart(2, "0")).join("");
      return `LBL-${hex}`;
    }
  };

  // ../core/src/labels/index.ts
  var ENTITY_LABELS_SHEET_BASE = "ENTITY_LABELS";
  function entityLabelsSheetName(writer) {
    return partitionSheetName(ENTITY_LABELS_SHEET_BASE, writer);
  }
  var ENTITY_LABELS_RAG_SHEET_NAME = entityLabelsSheetName("rag");
  var INDEX_WORKBOOK_TITLE = "MyAssistant_Index";
  var ENTITY_LABELS_SCHEMA = {
    id: { column: "id", type: "string" },
    entityId: { column: "entityId", type: "string" },
    labelCode: { column: "labelCode", type: "string" },
    origin: { column: "origin", type: "string" },
    disposition: { column: "disposition", type: "string" },
    propagation: { column: "propagation", type: "string" },
    ruleIds: { column: "ruleIds", type: "stringArray" },
    confidence: { column: "confidence", type: "number" },
    validationStatus: { column: "validationStatus", type: "string" },
    evidenceRevisionIds: { column: "evidenceRevisionIds", type: "stringArray" },
    validatedBy: { column: "validatedBy", type: "string" },
    validatedAt: { column: "validatedAt", type: "date" },
    createdAt: { column: "createdAt", type: "date" },
    updatedAt: { column: "updatedAt", type: "date" },
    status: { column: "status", type: "string" }
  };
  var ensuredSheets = /* @__PURE__ */ new Set();
  function ensureSheet_(spreadsheetId, sheetName) {
    const key = `${spreadsheetId}|${sheetName}`;
    if (ensuredSheets.has(key)) return;
    const lock = LockService.getScriptLock();
    lock.waitLock(3e4);
    try {
      if (!ensuredSheets.has(key)) {
        ensureWorkbook(spreadsheetId, INDEX_WORKBOOK_TITLE, [[sheetName, schemaColumns(ENTITY_LABELS_SCHEMA)]]);
        ensuredSheets.add(key);
      }
    } finally {
      lock.releaseLock();
    }
  }
  function writeRepo_(spreadsheetId, writer) {
    const sheetName = entityLabelsSheetName(writer);
    ensureSheet_(spreadsheetId, sheetName);
    return new SheetRepository(spreadsheetId, sheetName, ENTITY_LABELS_SCHEMA);
  }
  function readAll_(spreadsheetId, predicate, writers) {
    const wanted = writers && writers.length ? writers : MODULE_WRITERS;
    const sheetNames = existingSheetNames(spreadsheetId, wanted.map(entityLabelsSheetName));
    const groups = sheetNames.map(
      (sheetName) => new SheetRepository(spreadsheetId, sheetName, ENTITY_LABELS_SCHEMA).findAll(true).filter(predicate)
    );
    return mergePartitionRows(groups);
  }
  function matchesEntityLabelFilter(row, filter) {
    if (!filter) return true;
    if (filter.entityId && row.entityId !== filter.entityId) return false;
    if (filter.labelCode && row.labelCode !== filter.labelCode) return false;
    if (filter.entityIdPrefix && row.entityId.indexOf(filter.entityIdPrefix) !== 0) return false;
    if (filter.origin && row.origin !== filter.origin) return false;
    return true;
  }
  function canOverwriteWithSuggestion(existing) {
    return !existing || existing.validationStatus === "suggested";
  }
  function labelsToRetireByOrigin(rows, origin, keepCodes) {
    const keep = new Set(keepCodes);
    return rows.filter((row) => row.status !== "deleted" && row.origin === origin && !keep.has(row.labelCode));
  }
  function computeEffectiveCodes(rows) {
    const contentRows = rows.filter((r) => r.status !== "deleted" && r.origin !== "source_authorization");
    const validated = dedupe(contentRows.filter((r) => r.validationStatus === "validated" && r.disposition !== "exclude").map((r) => r.labelCode));
    if (validated.length) return validated;
    return dedupe(contentRows.filter((r) => r.validationStatus === "suggested" && r.disposition !== "exclude").map((r) => r.labelCode));
  }
  function planEntityLabelWrites(entityId, existingRows, plan, now) {
    const byId = new Map(existingRows.map((row) => [row.id, row]));
    const toInsert = [];
    const toUpdate = [];
    (plan.suggested || []).forEach(({ labelCode, ruleIds, confidence }) => {
      const id = Ids.labelId(entityId, labelCode);
      const existing = byId.get(id);
      if (!canOverwriteWithSuggestion(existing)) return;
      const normalizedRuleIds = ruleIds || [];
      const normalizedConfidence = confidence != null ? confidence : null;
      if (!existing) {
        toInsert.push({
          id,
          entityId,
          labelCode,
          origin: "rule",
          disposition: "include",
          propagation: "self_only",
          ruleIds: normalizedRuleIds,
          confidence: normalizedConfidence,
          validationStatus: "suggested",
          evidenceRevisionIds: [],
          validatedBy: "",
          validatedAt: "",
          status: "active"
        });
        return;
      }
      const unchanged = existing.status === "active" && sameStringArray(existing.ruleIds, normalizedRuleIds) && existing.confidence === normalizedConfidence;
      if (unchanged) return;
      toUpdate.push({ id, status: "active", ruleIds: normalizedRuleIds, confidence: normalizedConfidence });
    });
    (plan.validated || []).forEach(({ labelCode, origin, validatedBy }) => {
      const id = Ids.labelId(entityId, labelCode, origin === "source_authorization" ? "project" : void 0);
      const existing = byId.get(id);
      const normalizedValidatedBy = validatedBy || "";
      if (!existing) {
        toInsert.push({
          id,
          entityId,
          labelCode,
          origin,
          disposition: "include",
          propagation: "to_chunks",
          ruleIds: [],
          confidence: null,
          validationStatus: "validated",
          evidenceRevisionIds: [],
          validatedBy: normalizedValidatedBy,
          validatedAt: now,
          status: "active"
        });
        return;
      }
      const unchanged = existing.status === "active" && existing.origin === origin && existing.disposition === "include" && existing.propagation === "to_chunks" && existing.validationStatus === "validated" && existing.validatedBy === normalizedValidatedBy;
      if (unchanged) return;
      toUpdate.push({
        id,
        status: "active",
        origin,
        disposition: "include",
        propagation: "to_chunks",
        validationStatus: "validated",
        validatedBy: normalizedValidatedBy,
        validatedAt: now
      });
    });
    const keepByOrigin = /* @__PURE__ */ new Map();
    (plan.validated || []).forEach(({ labelCode, origin }) => {
      if (!keepByOrigin.has(origin)) keepByOrigin.set(origin, []);
      keepByOrigin.get(origin).push(labelCode);
    });
    (plan.reconcileOrigins || []).forEach((origin) => {
      const alreadyQueued = new Set(toUpdate.map((u) => u.id));
      labelsToRetireByOrigin(existingRows, origin, keepByOrigin.get(origin) || []).forEach((row) => {
        if (!alreadyQueued.has(row.id)) toUpdate.push({ id: row.id, status: "deleted" });
      });
    });
    return { toInsert, toUpdate };
  }
  var EntityLabels = class {
    /**
     * Réconciliation en un lot pour une entité : une lecture, puis les
     * insertions/mises à jour nécessaires (souvent aucune, sur un re-scan
     * sans changement — alors aucune écriture ni relecture). Remplace un
     * appel par label (`suggest`/`setValidated`/`retireOrigin`), chacun
     * relisant toute la feuille sans cache.
     *
     * Lit et écrit **la seule partition de `writer`**, là où `forEntity` et
     * `list` lisent l'union. Deux raisons : `planEntityLabelWrites` produit
     * des `toUpdate` ciblant des lignes existantes, qui iraient donc écrire
     * chez un autre écrivain si le plan était calculé sur l'union ; et un
     * scan appelle cette méthode une fois par entité, où deux lectures de
     * feuille supplémentaires se paieraient à chaque document. Les codes
     * effectifs renvoyés restent donc ceux de la partition — correct tant
     * qu'un type d'entité n'est labellisé que par un module (rag pose les
     * labels de DOC/CHK/THR, backlog ceux de DEC/RSK), ce que la règle d'or
     * #7 garantit déjà pour l'entité elle-même.
     */
    static reconcile(indexSpreadsheetId, writer, entityId, plan) {
      const r = writeRepo_(indexSpreadsheetId, writer);
      const existingRows = r.findAll(true).filter((row) => row.entityId === entityId);
      const { toInsert, toUpdate } = planEntityLabelWrites(entityId, existingRows, plan, (/* @__PURE__ */ new Date()).toISOString());
      if (!toInsert.length && !toUpdate.length) return computeEffectiveCodes(existingRows);
      if (toInsert.length) r.insertManyWithId(toInsert);
      if (toUpdate.length) r.updateMany(toUpdate);
      return computeEffectiveCodes(r.findBy((row) => row.entityId === entityId));
    }
    static forEntity(indexSpreadsheetId, entityId) {
      return readAll_(indexSpreadsheetId, (row) => row.entityId === entityId);
    }
    static list(indexSpreadsheetId, filter) {
      return readAll_(indexSpreadsheetId, (row) => matchesEntityLabelFilter(row, filter), filter == null ? void 0 : filter.writers);
    }
  };
  function dedupe(codes) {
    return Array.from(new Set(codes)).sort();
  }
  function sameStringArray(a, b) {
    return a.length === b.length && a.every((value, i) => value === b[i]);
  }

  // ../core/src/referentiel/types.ts
  var PROJECT_STATUS_VALUES = ["in_progress", "paused", "completed", "cancelled"];
  function isValidProjectStatus(value) {
    return typeof value === "string" && PROJECT_STATUS_VALUES.includes(value);
  }
  function projectStatusOrNull(value) {
    return isValidProjectStatus(value) ? value : null;
  }
  var PROJECTS_SHEET_NAME = "PROJECTS";
  var PROJECTS_SCHEMA = {
    code: { column: "code", type: "string" },
    label: { column: "label", type: "string" },
    scope: { column: "scope", type: "string" },
    projectStatus: { column: "projectStatus", type: "string" },
    startDate: { column: "startDate", type: "string" },
    endDate: { column: "endDate", type: "string" },
    // Colonnes restées au nom singulier (compat avec les classeurs déjà en
    // production, contenant un ID/nom seuls) — un ID isolé se relit comme une
    // liste à un élément, aucune migration de colonne nécessaire.
    gmailLabelIds: { column: "gmailLabelId", type: "stringArray" },
    gmailLabelNames: { column: "gmailLabelName", type: "stringArray" },
    spreadsheetId: { column: "spreadsheetId", type: "string" },
    parentCode: { column: "parentCode", type: "string" },
    milestonesSpreadsheetId: { column: "milestonesSpreadsheetId", type: "string" }
  };
  var LABELS_SHEET_NAME = "LABELS";
  var LABELS_SCHEMA = {
    code: { column: "code", type: "string" },
    label: { column: "label", type: "string" },
    gmailLabelId: { column: "gmailLabelId", type: "string" }
  };
  function planLabelSyncFromGmail(existingRows, gmailLabels) {
    const indexByGmailId = /* @__PURE__ */ new Map();
    const legacyIndexByCode = /* @__PURE__ */ new Map();
    existingRows.forEach((row, i) => {
      if (row.gmailLabelId) indexByGmailId.set(row.gmailLabelId, i);
      else if (row.code && !legacyIndexByCode.has(row.code)) legacyIndexByCode.set(row.code, i);
    });
    const toRename = [];
    const toAdopt = [];
    const toInsert = [];
    const claimedRows = /* @__PURE__ */ new Set();
    gmailLabels.forEach(({ gmailLabelId, code, label }) => {
      const rowIndex = indexByGmailId.get(gmailLabelId);
      if (rowIndex !== void 0 && !claimedRows.has(rowIndex)) {
        claimedRows.add(rowIndex);
        const existing = existingRows[rowIndex];
        if (existing.code !== code || existing.label !== label) {
          toRename.push({ rowIndex, code, label });
        }
        return;
      }
      const legacyRowIndex = legacyIndexByCode.get(code);
      if (legacyRowIndex !== void 0 && !claimedRows.has(legacyRowIndex)) {
        claimedRows.add(legacyRowIndex);
        toAdopt.push({ rowIndex: legacyRowIndex, code, label, gmailLabelId });
        return;
      }
      toInsert.push({ code, label, gmailLabelId });
    });
    const toRemove = [];
    existingRows.forEach((_, i) => {
      if (!claimedRows.has(i)) toRemove.push(i);
    });
    return { toRename, toAdopt, toInsert, toRemove };
  }
  function planLabelCodeDelta(existingRows, plan) {
    const removedIndices = new Set(plan.toRemove);
    const codeByRenamedIndex = new Map(plan.toRename.map((r) => [r.rowIndex, r.code]));
    const codeByAdoptedIndex = new Map(plan.toAdopt.map((a) => [a.rowIndex, a.code]));
    const finalCodes = /* @__PURE__ */ new Set();
    existingRows.forEach((row, i) => {
      if (removedIndices.has(i)) return;
      const code = codeByRenamedIndex.get(i) || codeByAdoptedIndex.get(i) || row.code;
      if (code) finalCodes.add(code);
    });
    plan.toInsert.forEach((entry) => {
      if (entry.code) finalCodes.add(entry.code);
    });
    const renamed = [];
    plan.toRename.forEach(({ rowIndex, code }) => {
      const from = existingRows[rowIndex].code;
      if (from && from !== code && !finalCodes.has(from)) renamed.push({ from, to: code });
    });
    const removed = Array.from(
      new Set(plan.toRemove.map((i) => existingRows[i].code).filter((code) => code && !finalCodes.has(code)))
    ).sort();
    return { renamed, removed };
  }
  function planSourceLabelCodeRewrites(sources, delta) {
    if (!delta.renamed.length && !delta.removed.length) return [];
    const renameByCode = new Map(delta.renamed.map(({ from, to }) => [from, to]));
    const removedCodes = new Set(delta.removed);
    const updates = [];
    sources.forEach((source) => {
      const current = source.labelCodes || [];
      const next = Array.from(
        new Set(current.map((code) => renameByCode.get(code) || code).filter((code) => code && !removedCodes.has(code)))
      ).sort();
      const currentAsSet = Array.from(new Set(current.filter(Boolean))).sort();
      if (next.join("\0") !== currentAsSet.join("\0")) updates.push({ id: source.id, labelCodes: next });
    });
    return updates;
  }
  var SOFTWARE_SHEET_NAME = "SOFTWARE";
  var SOFTWARE_SCHEMA = {
    code: { column: "code", type: "string" },
    label: { column: "label", type: "string" },
    publisher: { column: "publisher", type: "string" },
    role: { column: "role", type: "string" },
    migrationStatus: { column: "migrationStatus", type: "string" }
  };
  var PEOPLE_SHEET_NAME = "PEOPLE";
  var PEOPLE_SCHEMA = {
    code: { column: "code", type: "string" },
    name: { column: "name", type: "string" },
    email: { column: "email", type: "string" },
    department: { column: "department", type: "string" },
    role: { column: "role", type: "string" }
  };
  var STATUSES_SHEET_NAME = "STATUSES";
  var STATUSES_SCHEMA = {
    code: { column: "code", type: "string" },
    domain: { column: "domain", type: "string" },
    label: { column: "label", type: "string" },
    order: { column: "order", type: "number" }
  };
  var DOC_TYPES_SHEET_NAME = "DOC_TYPES";
  var DOC_TYPES_SCHEMA = {
    code: { column: "code", type: "string" },
    label: { column: "label", type: "string" },
    mimeTypes: { column: "mimeTypes", type: "stringArray" },
    extractor: { column: "extractor", type: "string" }
  };
  var DRIVE_SOURCES_SHEET_NAME = "DRIVE_SOURCES";
  var DRIVE_SOURCES_SCHEMA = {
    id: { column: "id", type: "string" },
    driveId: { column: "driveId", type: "string" },
    shortcutId: { column: "shortcutId", type: "string" },
    itemType: { column: "itemType", type: "string" },
    kind: { column: "kind", type: "string" },
    displayName: { column: "displayName", type: "string" },
    projectCodes: { column: "projectCodes", type: "stringArray" },
    labelCodes: { column: "labelCodes", type: "stringArray" },
    createdAt: { column: "createdAt", type: "date" },
    updatedAt: { column: "updatedAt", type: "date" },
    status: { column: "status", type: "string" }
  };
  var DOCUMENTS_SHEET_NAME = "DOCUMENTS";
  var DOCUMENTS_SCHEMA = {
    id: { column: "id", type: "string" },
    driveId: { column: "driveId", type: "string" },
    url: { column: "url", type: "string" },
    title: { column: "title", type: "string" },
    mimeType: { column: "mimeType", type: "string" },
    typeCode: { column: "typeCode", type: "string" },
    projectCode: { column: "projectCode", type: "string" },
    labels: { column: "labels", type: "stringArray" },
    software: { column: "software", type: "stringArray" },
    documentDate: { column: "documentDate", type: "string" },
    author: { column: "author", type: "string" },
    contentHash: { column: "contentHash", type: "string" },
    contentFileId: { column: "contentFileId", type: "string" },
    extractorVersion: { column: "extractorVersion", type: "string" },
    chunkerVersion: { column: "chunkerVersion", type: "string" },
    contentFormatVersion: { column: "contentFormatVersion", type: "string" },
    scanDate: { column: "scanDate", type: "string" },
    scanStatus: { column: "scanStatus", type: "string" },
    documentStatus: { column: "documentStatus", type: "string" },
    replacedBy: { column: "replacedBy", type: "string" },
    confidentiality: { column: "confidentiality", type: "string" },
    writable: { column: "writable", type: "boolean" },
    createdAt: { column: "createdAt", type: "date" },
    updatedAt: { column: "updatedAt", type: "date" },
    status: { column: "status", type: "string" }
  };
  var THREADS_SHEET_NAME = "THREADS";
  var THREADS_SCHEMA = {
    id: { column: "id", type: "string" },
    gmailThreadId: { column: "gmailThreadId", type: "string" },
    subject: { column: "subject", type: "string" },
    summary: { column: "summary", type: "string" },
    projectCode: { column: "projectCode", type: "string" },
    labels: { column: "labels", type: "stringArray" },
    software: { column: "software", type: "stringArray" },
    participants: { column: "participants", type: "stringArray" },
    startDate: { column: "startDate", type: "string" },
    lastMessageDate: { column: "lastMessageDate", type: "string" },
    messageCount: { column: "messageCount", type: "number" },
    lastHistoryId: { column: "lastHistoryId", type: "string" },
    contentFileId: { column: "contentFileId", type: "string" },
    regime: { column: "regime", type: "string" },
    confidentiality: { column: "confidentiality", type: "string" },
    scanStatus: { column: "scanStatus", type: "string" },
    scanDate: { column: "scanDate", type: "string" },
    createdAt: { column: "createdAt", type: "date" },
    updatedAt: { column: "updatedAt", type: "date" },
    status: { column: "status", type: "string" }
  };
  var DECISION_FROZEN_FIELDS = ["objet", "decision", "alternativesEcartees", "motif", "dateEffet"];
  var DECISIONS_SHEET_NAME = "DECISIONS";
  var DECISIONS_SCHEMA = {
    id: { column: "id", type: "string" },
    objet: { column: "objet", type: "string" },
    decision: { column: "decision", type: "string" },
    alternativesEcartees: { column: "alternativesEcartees", type: "string" },
    motif: { column: "motif", type: "string" },
    statut: { column: "statut", type: "string" },
    dateDecision: { column: "dateDecision", type: "string" },
    dateEffet: { column: "dateEffet", type: "string" },
    dateRevue: { column: "dateRevue", type: "string" },
    decideurs: { column: "decideurs", type: "stringArray" },
    projetPrincipal: { column: "projetPrincipal", type: "string" },
    confidentiality: { column: "confidentiality", type: "string" },
    createdAt: { column: "createdAt", type: "date" },
    updatedAt: { column: "updatedAt", type: "date" },
    status: { column: "status", type: "string" }
  };
  function isDecisionFrozen(statut) {
    return statut !== "candidate";
  }
  function decisionFrozenViolations(current, patch) {
    if (!isDecisionFrozen(current.statut)) return [];
    return DECISION_FROZEN_FIELDS.filter(
      (field) => patch[field] !== void 0 && patch[field] !== current[field]
    );
  }
  function isAllowedDecisionTransition(from, to) {
    if (from === to) return true;
    if (from === "candidate") return to === "confirmed" || to === "revoked";
    if (from === "confirmed") return to === "superseded" || to === "revoked";
    return false;
  }
  var RAID_TYPES = ["risque", "hypothese", "issue", "dependance"];
  var RAID_SHEET_NAME = "RAID";
  var RAID_SCHEMA = {
    id: { column: "id", type: "string" },
    type: { column: "type", type: "string" },
    libelle: { column: "libelle", type: "string" },
    probabilite: { column: "probabilite", type: "string" },
    impact: { column: "impact", type: "string" },
    mitigation: { column: "mitigation", type: "string" },
    proprietaire: { column: "proprietaire", type: "string" },
    statut: { column: "statut", type: "string" },
    dateRevue: { column: "dateRevue", type: "string" },
    confidentiality: { column: "confidentiality", type: "string" },
    createdAt: { column: "createdAt", type: "date" },
    updatedAt: { column: "updatedAt", type: "date" },
    status: { column: "status", type: "string" }
  };
  function isValidRaidType(value) {
    return typeof value === "string" && RAID_TYPES.includes(value);
  }
  var CLASSIFICATION_RULES_SHEET_NAME = "CLASSIFICATION_RULES";
  var CLASSIFICATION_RULES_SCHEMA = {
    id: { column: "id", type: "string" },
    pattern: { column: "pattern", type: "string" },
    field: { column: "field", type: "string" },
    value: { column: "value", type: "string" },
    active: { column: "active", type: "boolean" }
  };
  var CLEANING_RULES_SHEET_NAME = "CLEANING_RULES";
  var CLEANING_RULES_SCHEMA = {
    type: { column: "type", type: "string" },
    pattern: { column: "pattern", type: "string" },
    active: { column: "active", type: "boolean" },
    comment: { column: "comment", type: "string" }
  };

  // ../core/src/referentiel/index.ts
  var INDEX_WORKBOOK_TITLE2 = "MyAssistant_Index";
  var CACHE_TTL_SECONDS = 21600;
  var CACHE_VERSION = "v4";
  var REFERENCE_TABLE_CACHE_KEYS = [
    "projects",
    "labels",
    "software",
    "people",
    "statuses",
    "docTypes",
    "classificationRules",
    "cleaningRules"
  ];
  function referentielId() {
    const config = getConfig();
    if (config.dataSpreadsheetId) return config.dataSpreadsheetId;
    const id = config.referentielSpreadsheetId;
    if (!id) throw new ReferentielError(`REFERENTIEL_SPREADSHEET_ID not resolved \u2014 ${configProblem("REFERENTIEL_SPREADSHEET_ID")}.`);
    return id;
  }
  function indexId() {
    const id = getConfig().indexSpreadsheetId;
    if (!id) throw new ReferentielError(`INDEX_SPREADSHEET_ID not resolved \u2014 ${configProblem("INDEX_SPREADSHEET_ID")}.`);
    return id;
  }
  function pmoSpreadsheetId() {
    const config = getConfig();
    return config.dataSpreadsheetId || indexId();
  }
  function coerce(raw, type) {
    if (type === "stringArray") {
      return String(raw != null ? raw : "").split(",").map((s) => s.trim()).filter(Boolean);
    }
    if (type === "boolean") return raw === true || String(raw).trim().toLowerCase() === "true";
    if (type === "number") return raw === "" || raw === null || raw === void 0 ? null : Number(raw);
    return raw === null || raw === void 0 ? "" : String(raw);
  }
  function defaultForType(type) {
    if (type === "stringArray") return [];
    if (type === "boolean") return false;
    if (type === "number") return null;
    return "";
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
    if (!sheet) return [];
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
      Object.entries(columnMap).forEach(([field, def]) => {
        obj[field] = defaultForType(def.type);
      });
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
  function upsertReferenceRow(sheetName, columnMap, patch) {
    var _a;
    const ss = SpreadsheetApp.openById(referentielId());
    const sheet = ss.getSheetByName(sheetName);
    if (!sheet) throw new ReferentielError(`Sheet "${sheetName}" not found in referentiel.`);
    const lastCol = sheet.getLastColumn();
    let headers = lastCol > 0 ? sheet.getRange(1, 1, 1, lastCol).getValues()[0].map((h) => String(h || "").trim()) : [];
    const missingColumns = Object.values(columnMap).map((c) => c.column).filter((c) => !headers.includes(c));
    if (missingColumns.length) {
      headers = headers.concat(missingColumns);
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    }
    const fieldByColumn = {};
    Object.entries(columnMap).forEach(([field, def]) => fieldByColumn[def.column] = field);
    const codeColumn = (_a = columnMap.code) == null ? void 0 : _a.column;
    if (!codeColumn) throw new ReferentielError(`No "code" field declared for "${sheetName}".`);
    const codeColIndex = headers.indexOf(codeColumn);
    const lastRow = sheet.getLastRow();
    const existingCodes = lastRow >= 2 ? sheet.getRange(2, codeColIndex + 1, lastRow - 1, 1).getValues().map((r) => String(r[0] || "")) : [];
    const dataRowIndex = existingCodes.indexOf(patch.code);
    const targetRow = dataRowIndex === -1 ? lastRow + 1 : dataRowIndex + 2;
    const currentValues = dataRowIndex === -1 ? headers.map(() => "") : sheet.getRange(targetRow, 1, 1, headers.length).getValues()[0];
    const newValues = headers.map((header, i) => {
      const field = fieldByColumn[header];
      if (field && field in patch) return serializeValue(patch[field], columnMap[field].type);
      return currentValues[i];
    });
    sheet.getRange(targetRow, 1, 1, headers.length).setValues([newValues]);
    const result = {};
    headers.forEach((header, i) => {
      const field = fieldByColumn[header];
      if (field) result[field] = coerce(newValues[i], columnMap[field].type);
    });
    return result;
  }
  var Referentiel = class _Referentiel {
    static projects() {
      return readReferenceTable(PROJECTS_SHEET_NAME, PROJECTS_SCHEMA, "projects").map((project) => ({ ...project, projectStatus: projectStatusOrNull(project.projectStatus) }));
    }
    /** Résolution par ID de label Gmail — jamais par nom (règle d'or #4). */
    static projectByGmailLabelId(labelId) {
      return _Referentiel.projects().find((p) => p.gmailLabelIds.includes(labelId)) || null;
    }
    /**
     * Crée ou met à jour un projet — seuls les champs présents dans `patch`
     * sont écrits, les autres colonnes d'une ligne existante sont préservées
     * (l'écran d'administration modifie une section à la fois, jamais la ligne
     * entière). Invalide le cache pour que la lecture suivante voie l'écriture.
     */
    static upsertProject(patch) {
      const saved = upsertReferenceRow(PROJECTS_SHEET_NAME, PROJECTS_SCHEMA, patch);
      _Referentiel.invalidateCache();
      return { ...saved, projectStatus: projectStatusOrNull(saved.projectStatus) };
    }
    static labels() {
      return readReferenceTable(LABELS_SHEET_NAME, LABELS_SCHEMA, "labels");
    }
    /** Crée ou renomme un label — seule la table de vocabulaire, jamais un libellé libre ; pas les associations ENTITY_LABELS qui la référencent. */
    static upsertLabel(patch) {
      const saved = upsertReferenceRow(LABELS_SHEET_NAME, LABELS_SCHEMA, patch);
      _Referentiel.invalidateCache();
      return saved;
    }
    /**
     * Synchronise LABELS depuis Gmail (source de vérité, voir mail/labels.ts)
     * en un seul passage — une lecture, un lot de renommages en place, un lot
     * d'insertions, un retrait des lignes devenues sans correspondance.
     * Un label déjà importé est retrouvé par `gmailLabelId`, jamais par
     * code/nom : un renommage dans Gmail renomme la ligne existante au
     * prochain import au lieu d'en créer une seconde.
     *
     * Exception unique et transitoire : une ligne héritée sans `gmailLabelId`
     * (importée avant l'ajout de la colonne, que la migration ne backfille
     * pas) est rattachée une fois par `code`, puis suit la règle générale.
     *
     * `LABELS` étant un miroir de Gmail (voir `planLabelSyncFromGmail`),
     * toute ligne sans label Gmail correspondant est retirée — c'est ce
     * qui fait disparaître l'ancien nom après un renommage.
     *
     * Les codes étant stockés en dur dans `DRIVE_SOURCES.labelCodes`, un
     * renommage ou un retrait y est propagé dans la foulée : c'est le seul
     * point où un code change, donc le seul endroit d'où la propagation ne
     * peut pas être oubliée.
     */
    static syncLabelsFromGmail(gmailLabels) {
      const ss = SpreadsheetApp.openById(referentielId());
      const sheet = ss.getSheetByName(LABELS_SHEET_NAME);
      if (!sheet) throw new ReferentielError(`Sheet "${LABELS_SHEET_NAME}" not found in referentiel.`);
      const lastCol = sheet.getLastColumn();
      let headers = lastCol > 0 ? sheet.getRange(1, 1, 1, lastCol).getValues()[0].map((h) => String(h || "").trim()) : [];
      const missingColumns = Object.values(LABELS_SCHEMA).map((c) => c.column).filter((c) => !headers.includes(c));
      if (missingColumns.length) {
        headers = headers.concat(missingColumns);
        sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      }
      const codeColIndex = headers.indexOf(LABELS_SCHEMA.code.column);
      const labelColIndex = headers.indexOf(LABELS_SCHEMA.label.column);
      const gmailIdColIndex = headers.indexOf(LABELS_SCHEMA.gmailLabelId.column);
      const lastRow = sheet.getLastRow();
      const values = lastRow >= 2 ? sheet.getRange(2, 1, lastRow - 1, headers.length).getValues() : [];
      const existingRows = values.map((row) => ({
        code: String(row[codeColIndex] || ""),
        label: String(row[labelColIndex] || ""),
        gmailLabelId: String(row[gmailIdColIndex] || "")
      }));
      const plan = planLabelSyncFromGmail(existingRows, gmailLabels);
      const { toRename, toAdopt, toInsert, toRemove } = plan;
      if (!toRename.length && !toAdopt.length && !toInsert.length && !toRemove.length) {
        return { imported: 0, renamed: 0, adopted: 0, removed: 0, sourcesRewritten: 0 };
      }
      toRename.forEach(({ rowIndex, code, label }) => {
        values[rowIndex][codeColIndex] = code;
        values[rowIndex][labelColIndex] = label;
      });
      toAdopt.forEach(({ rowIndex, code, label, gmailLabelId }) => {
        values[rowIndex][codeColIndex] = code;
        values[rowIndex][labelColIndex] = label;
        values[rowIndex][gmailIdColIndex] = gmailLabelId;
      });
      const removed = new Set(toRemove);
      const finalRows = values.filter((_, i) => !removed.has(i));
      toInsert.forEach((entry) => {
        const row = headers.map(() => "");
        row[codeColIndex] = entry.code;
        row[labelColIndex] = entry.label;
        row[gmailIdColIndex] = entry.gmailLabelId;
        finalRows.push(row);
      });
      if (lastRow >= 2) sheet.getRange(2, 1, lastRow - 1, headers.length).clearContent();
      if (finalRows.length) sheet.getRange(2, 1, finalRows.length, headers.length).setValues(finalRows);
      const codeDelta = planLabelCodeDelta(existingRows, plan);
      let sourceRewrites = [];
      if (codeDelta.renamed.length || codeDelta.removed.length) {
        const sources = driveSourcesRepo();
        sourceRewrites = planSourceLabelCodeRewrites(sources.findAll(true), codeDelta);
        if (sourceRewrites.length) sources.updateMany(sourceRewrites);
      }
      _Referentiel.invalidateCache();
      return {
        imported: toInsert.length,
        renamed: toRename.length,
        adopted: toAdopt.length,
        removed: toRemove.length,
        sourcesRewritten: sourceRewrites.length
      };
    }
    static software(role) {
      const all = readReferenceTable(SOFTWARE_SHEET_NAME, SOFTWARE_SCHEMA, "software");
      return role ? all.filter((l) => l.role === role) : all;
    }
    static people() {
      return readReferenceTable(PEOPLE_SHEET_NAME, PEOPLE_SCHEMA, "people");
    }
    static personByEmail(email) {
      const needle = email.trim().toLowerCase();
      return _Referentiel.people().find((p) => p.email.trim().toLowerCase() === needle) || null;
    }
    static statuses(domain) {
      return readReferenceTable(STATUSES_SHEET_NAME, STATUSES_SCHEMA, "statuses").filter((s) => s.domain === domain);
    }
    static docTypes() {
      return readReferenceTable(DOC_TYPES_SHEET_NAME, DOC_TYPES_SCHEMA, "docTypes");
    }
    /** Sources Drive gouvernées ; les tombstones ne sont exposés que sur demande explicite. */
    static driveSources(includeDeleted = false) {
      return driveSourcesRepo().findAll(includeDeleted);
    }
    /** Pré-classification par regex (§5.1) — seules les règles actives sont retournées. */
    static classificationRules() {
      return readReferenceTable(CLASSIFICATION_RULES_SHEET_NAME, CLASSIFICATION_RULES_SCHEMA, "classificationRules").filter(
        (r) => r.active
      );
    }
    /** Motifs de coupure des mails (§5.2.3) — seules les règles actives sont retournées. */
    static cleaningRules() {
      return readReferenceTable(CLEANING_RULES_SHEET_NAME, CLEANING_RULES_SCHEMA, "cleaningRules").filter((r) => r.active);
    }
    static documents(filter) {
      let all = documentsRepo().findAll();
      if (filter == null ? void 0 : filter.projectCode) all = all.filter((d) => d.projectCode === filter.projectCode);
      if (filter == null ? void 0 : filter.typeCode) all = all.filter((d) => d.typeCode === filter.typeCode);
      if (filter == null ? void 0 : filter.confidentiality) all = all.filter((d) => d.confidentiality === filter.confidentiality);
      if (filter == null ? void 0 : filter.documentStatus) all = all.filter((d) => d.documentStatus === filter.documentStatus);
      return all;
    }
    static threads(filter) {
      let all = threadsRepo().findAll();
      if (filter == null ? void 0 : filter.projectCode) all = all.filter((t) => t.projectCode === filter.projectCode);
      if (filter == null ? void 0 : filter.regime) all = all.filter((t) => t.regime === filter.regime);
      if (filter == null ? void 0 : filter.confidentiality) all = all.filter((t) => t.confidentiality === filter.confidentiality);
      return all;
    }
    /**
     * Décisions confirmées, candidates et historiques (§7). Lecture ouverte
     * aux trois modules ; seul `backlog` écrit. Le filtrage fin « par projet
     * et par sujet » ne se fait PAS ici : il passe par les labels validés
     * (§6.5), `projetPrincipal` n'étant qu'une projection d'affichage.
     */
    static decisions(filter) {
      let all = decisionsRepo().findAll();
      if (filter == null ? void 0 : filter.statut) all = all.filter((d) => d.statut === filter.statut);
      if (filter == null ? void 0 : filter.projetPrincipal) all = all.filter((d) => d.projetPrincipal === filter.projetPrincipal);
      if (filter == null ? void 0 : filter.confidentiality) all = all.filter((d) => d.confidentiality === filter.confidentiality);
      return all;
    }
    /** Éléments RAID — mêmes règles de lecture/écriture que `decisions`. */
    static raid(filter) {
      let all = raidRepo().findAll();
      if (filter == null ? void 0 : filter.type) all = all.filter((r) => r.type === filter.type);
      if (filter == null ? void 0 : filter.confidentiality) all = all.filter((r) => r.confidentiality === filter.confidentiality);
      return all;
    }
    /** Labels génériques par entité — délègue à core/labels, qui porte le partitionnement par écrivain. */
    static entityLabels(filter) {
      return EntityLabels.list(indexId(), filter);
    }
    /** Résolution générique par code contre l'une des tables de référence. */
    static resolve(collection, code) {
      const needle = code.trim().toUpperCase();
      switch (collection) {
        case "projects":
          return _Referentiel.projects().find((p) => p.code === needle) || null;
        case "labels":
          return _Referentiel.labels().find((l) => l.code === needle) || null;
        case "software":
          return _Referentiel.software().find((l) => l.code === needle) || null;
        case "people":
          return _Referentiel.people().find((p) => p.code === needle) || null;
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
    return new SheetRepository(indexId(), DOCUMENTS_SHEET_NAME, DOCUMENTS_SCHEMA, () => Ids.next("DOC"));
  }
  var ensuredDriveSourcesSpreadsheetId = "";
  function driveSourcesRepo() {
    const spreadsheetId = indexId();
    if (ensuredDriveSourcesSpreadsheetId !== spreadsheetId) {
      const lock = LockService.getScriptLock();
      lock.waitLock(3e4);
      try {
        if (ensuredDriveSourcesSpreadsheetId !== spreadsheetId) {
          ensureWorkbook(
            spreadsheetId,
            INDEX_WORKBOOK_TITLE2,
            [[DRIVE_SOURCES_SHEET_NAME, schemaColumns(DRIVE_SOURCES_SCHEMA)]]
          );
          ensuredDriveSourcesSpreadsheetId = spreadsheetId;
        }
      } finally {
        lock.releaseLock();
      }
    }
    return new SheetRepository(spreadsheetId, DRIVE_SOURCES_SHEET_NAME, DRIVE_SOURCES_SCHEMA, () => Ids.next("SRC"));
  }
  function threadsRepo() {
    return new SheetRepository(indexId(), THREADS_SHEET_NAME, THREADS_SCHEMA, () => Ids.next("THR"));
  }
  var ensuredPmoSheetsSpreadsheetId = "";
  function ensurePmoSheets_() {
    const spreadsheetId = pmoSpreadsheetId();
    if (ensuredPmoSheetsSpreadsheetId === spreadsheetId) return;
    const lock = LockService.getScriptLock();
    lock.waitLock(3e4);
    try {
      if (ensuredPmoSheetsSpreadsheetId !== spreadsheetId) {
        ensureWorkbook(spreadsheetId, INDEX_WORKBOOK_TITLE2, [
          [DECISIONS_SHEET_NAME, schemaColumns(DECISIONS_SCHEMA)],
          [RAID_SHEET_NAME, schemaColumns(RAID_SCHEMA)]
        ]);
        ensuredPmoSheetsSpreadsheetId = spreadsheetId;
      }
    } finally {
      lock.releaseLock();
    }
  }
  function decisionsRepo() {
    ensurePmoSheets_();
    return new SheetRepository(pmoSpreadsheetId(), DECISIONS_SHEET_NAME, DECISIONS_SCHEMA, () => Ids.next("DEC"));
  }
  function raidRepo() {
    ensurePmoSheets_();
    return new SheetRepository(pmoSpreadsheetId(), RAID_SHEET_NAME, RAID_SCHEMA, () => Ids.next("RSK"));
  }

  // ../core/src/links/index.ts
  var LINKS_SHEET_BASE = "LINKS";
  var LEGACY_LINKS_SHEET_NAME = "LINKS";
  function linksSheetName(writer) {
    return partitionSheetName(LINKS_SHEET_BASE, writer);
  }
  function linksReadOrder() {
    return [...MODULE_WRITERS.map(linksSheetName), LEGACY_LINKS_SHEET_NAME];
  }
  var LINKS_SCHEMA = {
    id: { column: "id", type: "string" },
    sourceId: { column: "sourceId", type: "string" },
    targetId: { column: "targetId", type: "string" },
    relation: { column: "relation", type: "string" },
    createdBy: { column: "createdBy", type: "string" },
    createdAt: { column: "createdAt", type: "date" },
    updatedAt: { column: "updatedAt", type: "date" },
    status: { column: "status", type: "string" }
  };
  var INDEX_WORKBOOK_TITLE3 = "MyAssistant_Index";
  var ensuredSheets2 = /* @__PURE__ */ new Set();
  function ensurePartition_(spreadsheetId, sheetName) {
    const key = `${spreadsheetId}|${sheetName}`;
    if (ensuredSheets2.has(key)) return;
    const lock = LockService.getScriptLock();
    lock.waitLock(3e4);
    try {
      if (!ensuredSheets2.has(key)) {
        ensureWorkbook(spreadsheetId, INDEX_WORKBOOK_TITLE3, [[sheetName, schemaColumns(LINKS_SCHEMA)]]);
        ensuredSheets2.add(key);
      }
    } finally {
      lock.releaseLock();
    }
  }
  function writeRepo_2(spreadsheetId, writer) {
    const sheetName = linksSheetName(writer);
    ensurePartition_(spreadsheetId, sheetName);
    return new SheetRepository(spreadsheetId, sheetName, LINKS_SCHEMA);
  }
  function readAll_2(spreadsheetId) {
    const groups = existingSheetNames(spreadsheetId, linksReadOrder()).map(
      (sheetName) => new SheetRepository(spreadsheetId, sheetName, LINKS_SCHEMA).findAll(true)
    );
    return mergePartitionRows(groups);
  }
  var LinkGraph = class {
    /**
     * Idempotent : la même arête (source, relation, cible) ne crée jamais de
     * doublon, l'ID étant dérivé du contenu — un second passage du
     * connecteur qui relie deux fois les mêmes entités est donc un no-op.
     * `writer` désigne la partition écrite, jamais l'auteur métier (c'est
     * `createdBy`) : un module n'écrit que dans la sienne.
     */
    static link(indexSpreadsheetId, writer, sourceId, targetId, relation, createdBy = "") {
      const repo = writeRepo_2(indexSpreadsheetId, writer);
      const id = Ids.linkId(sourceId, relation, targetId);
      const existing = repo.findById(id);
      if (existing) return existing;
      return repo.insertWithId({ id, sourceId, targetId, relation, createdBy, status: "active" });
    }
    /**
     * Toutes les arêtes, une seule lecture de l'union. Pour les appelants qui
     * doivent résoudre le voisinage de N entités : `neighbors` relit les
     * feuilles à chaque appel, donc l'appeler en boucle coûte N lectures là
     * où celle-ci en coûte une (voir listDecisions côté backlog).
     */
    static list(indexSpreadsheetId) {
      return readAll_2(indexSpreadsheetId);
    }
    /** Entités que `id` référence (arêtes sortantes), optionnellement filtrées par relation. */
    static neighbors(indexSpreadsheetId, id, relation) {
      return readAll_2(indexSpreadsheetId).filter((l) => l.sourceId === id && (!relation || l.relation === relation)).map((l) => ({ id: l.targetId, relation: l.relation }));
    }
    /** Entités qui référencent `id` (arêtes entrantes), optionnellement filtrées par relation. */
    static backlinks(indexSpreadsheetId, id, relation) {
      return readAll_2(indexSpreadsheetId).filter((l) => l.targetId === id && (!relation || l.relation === relation)).map((l) => ({ id: l.sourceId, relation: l.relation }));
    }
    /**
     * Retire l'arête de la partition de `writer`. Une arête encore présente
     * dans la feuille héritée est masquée par le `deleted` de la partition
     * (voir `mergePartitionRows`), pas supprimée sur place : ce module
     * n'écrit jamais hors de sa partition.
     */
    static unlink(indexSpreadsheetId, writer, sourceId, targetId, relation) {
      const repo = writeRepo_2(indexSpreadsheetId, writer);
      const id = Ids.linkId(sourceId, relation, targetId);
      if (repo.findById(id)) {
        repo.softDelete(id);
        return;
      }
      if (readAll_2(indexSpreadsheetId).some((l) => l.id === id)) {
        repo.insertWithId({ id, sourceId, targetId, relation, createdBy: writer, status: "deleted" });
      }
    }
  };

  // ../core/src/log/index.ts
  var LOG_SHEET_NAME = "LOGS";
  var LOG_HEADERS = ["Timestamp", "Level", "Module", "Message", "Detail"];
  var MAX_LOG_ROWS = 1e4;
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
    projectCode: { column: "projectCode", type: "string" },
    description: { column: "description", type: "string" },
    owner: { column: "owner", type: "string" },
    dueDate: { column: "dueDate", type: "string" },
    statusCode: { column: "statusCode", type: "string" },
    priority: { column: "priority", type: "string" },
    frequency: { column: "frequency", type: "string" },
    type: { column: "type", type: "string" },
    comments: { column: "comments", type: "string" },
    sourceId: { column: "sourceId", type: "string" },
    createdAt: { column: "createdAt", type: "date" },
    updatedAt: { column: "updatedAt", type: "date" },
    status: { column: "status", type: "string" }
  };
  function actionsRepo() {
    const config = getConfig();
    return new SheetRepository(config.dataSpreadsheetId || config.backlogSpreadsheetId, ACTIONS_SHEET_NAME, ACTIONS_SCHEMA, () => Ids.next("ACT"));
  }
  function toPayload(entity) {
    const project = Referentiel.projects().find((p) => p.code === entity.projectCode);
    const status = Referentiel.statuses("action").find((s) => s.code === entity.statusCode);
    return {
      id: entity.id,
      project: (project == null ? void 0 : project.label) || entity.projectCode,
      description: entity.description,
      owner: entity.owner,
      dueDate: entity.dueDate,
      status: (status == null ? void 0 : status.label) || entity.statusCode,
      priority: entity.priority,
      frequency: entity.frequency,
      type: entity.type,
      comments: entity.comments
    };
  }
  function matchCode(raw, entries) {
    const value = (raw || "").trim();
    const needle = value.toLowerCase();
    if (!needle) return "";
    const match = entries.find((e) => e.code.toLowerCase() === needle || e.label.toLowerCase() === needle);
    return match ? match.code : value;
  }
  function resolveProjectCode(rawProject) {
    return matchCode(rawProject, Referentiel.projects());
  }
  function resolveStatusCode(rawStatus) {
    return matchCode(rawStatus, Referentiel.statuses("action"));
  }
  function listActions() {
    return actionsRepo().findAll().map(toPayload);
  }
  function createAction(payload) {
    const entity = actionsRepo().insert({
      projectCode: resolveProjectCode(payload.project),
      description: payload.description,
      owner: payload.owner,
      dueDate: payload.dueDate || "",
      statusCode: resolveStatusCode(payload.status || "Not started"),
      priority: payload.priority || "Medium",
      frequency: payload.frequency || "",
      type: payload.type || "",
      comments: payload.comments || "",
      sourceId: ""
    });
    return toPayload(entity);
  }
  function updateAction(payload) {
    if (!payload.id) throw new Error("Missing action id for update.");
    const entity = actionsRepo().update(payload.id, {
      projectCode: resolveProjectCode(payload.project),
      description: payload.description,
      owner: payload.owner,
      dueDate: payload.dueDate || "",
      statusCode: resolveStatusCode(payload.status),
      priority: payload.priority,
      frequency: payload.frequency || "",
      type: payload.type || "",
      comments: payload.comments || ""
    });
    return toPayload(entity);
  }
  function updateActionStatus(id, newStatus) {
    actionsRepo().update(id, { statusCode: resolveStatusCode(newStatus) });
    return { id, status: newStatus };
  }
  function dedupKey(projectCode, description) {
    return `${(projectCode || "").trim().toLowerCase()}|${(description || "").trim().toLowerCase()}`;
  }
  function createActionFromConnector(input) {
    const existing = actionsRepo().findAll();
    const key = dedupKey(input.projectCode, input.description);
    if (existing.some((a) => dedupKey(a.projectCode, a.description) === key)) return null;
    const entity = actionsRepo().insert({
      projectCode: input.projectCode,
      description: input.description,
      owner: input.owner || "Unassigned",
      dueDate: "",
      statusCode: resolveStatusCode("Not started"),
      priority: "Medium",
      frequency: "",
      type: "Meeting notes",
      comments: "",
      sourceId: input.sourceId
    });
    LinkGraph.link(pmoSpreadsheetId(), "backlog", entity.id, input.sourceId, input.relation, "backlog.sync");
    return toPayload(entity);
  }

  // src/service/decisions.ts
  var PROBATIVE_RELATIONS = ["derived_from", "confirmed_by", "supports", "contradicts"];
  function isProbativeRelation(relation) {
    return PROBATIVE_RELATIONS.indexOf(relation) !== -1;
  }
  function evidenceTargetRejection(relation, targetId) {
    if (!targetId) return "Un lien de preuve exige une cible.";
    if (isProbativeRelation(relation) && targetId.indexOf("CHK-") === 0) {
      return `Une relation probatoire (${relation}) ne peut pas cibler le chunk ${targetId}, dont le texte change \xE0 chaque scan : viser sa r\xE9vision fig\xE9e (CRV-) ou la source enti\xE8re.`;
    }
    return null;
  }
  function indexId2() {
    return pmoSpreadsheetId();
  }
  function scalarPayload(entity) {
    return {
      id: entity.id,
      objet: entity.objet,
      decision: entity.decision,
      alternativesEcartees: entity.alternativesEcartees,
      motif: entity.motif,
      statut: entity.statut,
      dateDecision: entity.dateDecision,
      dateEffet: entity.dateEffet,
      dateRevue: entity.dateRevue,
      decideurs: entity.decideurs,
      projetPrincipal: entity.projetPrincipal,
      confidentiality: entity.confidentiality
    };
  }
  function toPayload2(entity) {
    return {
      ...scalarPayload(entity),
      labels: EntityLabels.forEntity(indexId2(), entity.id).filter((row) => row.disposition !== "exclude").map((row) => row.labelCode),
      evidence: LinkGraph.neighbors(indexId2(), entity.id)
    };
  }
  function createDecisionCandidate(input) {
    if (!input.objet || !input.objet.trim()) throw new Error("Une d\xE9cision exige un objet.");
    if (!input.decision || !input.decision.trim()) throw new Error("Une d\xE9cision exige son \xE9nonc\xE9.");
    const entity = decisionsRepo().insert({
      objet: input.objet.trim(),
      decision: input.decision.trim(),
      alternativesEcartees: input.alternativesEcartees || "",
      motif: input.motif || "",
      statut: "candidate",
      dateDecision: input.dateDecision || "",
      dateEffet: input.dateEffet || "",
      dateRevue: input.dateRevue || "",
      decideurs: input.decideurs || [],
      projetPrincipal: input.projetPrincipal || "",
      confidentiality: input.confidentiality || "restricted"
    });
    if (input.labels && input.labels.length) setDecisionLabels(entity.id, input.labels);
    return toPayload2(entity);
  }
  function updateDecision(id, patch) {
    const current = decisionsRepo().findById(id);
    if (!current) throw new Error(`D\xE9cision introuvable : ${id}`);
    const violations = decisionFrozenViolations(current, patch);
    if (violations.length) {
      throw new Error(
        `D\xE9cision ${id} (${current.statut}) : ${violations.join(", ")} ne peuvent plus \xEAtre modifi\xE9s. Corriger une d\xE9cision confirm\xE9e demande une nouvelle d\xE9cision qui la remplace (supersedeDecision).`
      );
    }
    if (patch.statut !== void 0 && patch.statut !== current.statut) {
      throw new Error(
        `D\xE9cision ${id} : le statut ne se change pas par une \xE9dition. Utiliser confirmDecision, supersedeDecision ou revokeDecision.`
      );
    }
    return toPayload2(decisionsRepo().update(id, patch));
  }
  function confirmDecision(id) {
    const current = decisionsRepo().findById(id);
    if (!current) throw new Error(`D\xE9cision introuvable : ${id}`);
    if (!isAllowedDecisionTransition(current.statut, "confirmed")) {
      throw new Error(`Transition interdite : ${current.statut} vers confirmed.`);
    }
    const labels = EntityLabels.forEntity(indexId2(), id).filter((row) => row.disposition !== "exclude");
    if (!labels.length) {
      throw new Error(
        `D\xE9cision ${id} : au moins un label est requis avant confirmation, sans quoi elle n'appara\xEEtrait dans aucun scope ni aucune recherche.`
      );
    }
    const repo = decisionsRepo();
    const confirmed = repo.update(id, { statut: "confirmed" });
    const toSupersede = LinkGraph.neighbors(indexId2(), id, "supersedes").map(({ id: supersededId }) => repo.findById(supersededId)).filter((row) => !!row && isAllowedDecisionTransition(row.statut, "superseded")).map((row) => ({ id: row.id, statut: "superseded" }));
    if (toSupersede.length) repo.updateMany(toSupersede);
    return toPayload2(confirmed);
  }
  function supersedeDecision(supersededId, input) {
    const superseded = decisionsRepo().findById(supersededId);
    if (!superseded) throw new Error(`D\xE9cision introuvable : ${supersededId}`);
    const replacement = createDecisionCandidate(input);
    LinkGraph.link(indexId2(), "backlog", replacement.id, supersededId, "supersedes", "backlog.decisions");
    return { ...replacement, evidence: LinkGraph.neighbors(indexId2(), replacement.id) };
  }
  function revokeDecision(id) {
    const current = decisionsRepo().findById(id);
    if (!current) throw new Error(`D\xE9cision introuvable : ${id}`);
    if (!isAllowedDecisionTransition(current.statut, "revoked")) {
      throw new Error(`Transition interdite : ${current.statut} vers revoked.`);
    }
    return toPayload2(decisionsRepo().update(id, { statut: "revoked" }));
  }
  function linkDecisionEvidence(id, targetId, relation) {
    const current = decisionsRepo().findById(id);
    if (!current) throw new Error(`D\xE9cision introuvable : ${id}`);
    const rejection = evidenceTargetRejection(relation, targetId);
    if (rejection) throw new Error(rejection);
    LinkGraph.link(indexId2(), "backlog", id, targetId, relation, "backlog.decisions");
    return toPayload2(current);
  }
  function setDecisionLabels(id, labelCodes) {
    return EntityLabels.reconcile(indexId2(), "backlog", id, {
      validated: labelCodes.map((labelCode) => ({ labelCode, origin: "manual", validatedBy: "backlog.decisions" })),
      reconcileOrigins: ["manual"]
    });
  }
  function toPayloads(entities) {
    if (!entities.length) return [];
    const labelsById = {};
    EntityLabels.list(indexId2(), { entityIdPrefix: "DEC-", writers: ["backlog"] }).filter((row) => row.disposition !== "exclude").forEach((row) => {
      if (!labelsById[row.entityId]) labelsById[row.entityId] = [];
      labelsById[row.entityId].push(row.labelCode);
    });
    const evidenceById = {};
    LinkGraph.list(indexId2()).forEach((link) => {
      if (!evidenceById[link.sourceId]) evidenceById[link.sourceId] = [];
      evidenceById[link.sourceId].push({ id: link.targetId, relation: link.relation });
    });
    return entities.map((entity) => ({
      ...scalarPayload(entity),
      labels: labelsById[entity.id] || [],
      evidence: evidenceById[entity.id] || []
    }));
  }
  function listDecisions(filter) {
    return toPayloads(Referentiel.decisions(filter));
  }
  function unaddressedSourceIds(links, threads) {
    const cited = {};
    links.forEach((link) => {
      if (link.sourceId.indexOf("DEC-") === 0) cited[link.targetId] = true;
    });
    return threads.filter((thread) => !cited[thread.id]);
  }
  function listDecisionSources() {
    if (!getConfig().indexSpreadsheetId) return [];
    return unaddressedSourceIds(LinkGraph.list(indexId2()), Referentiel.threads({ regime: "permanent" })).map((thread) => ({
      id: thread.id,
      subject: thread.subject,
      summary: thread.summary,
      projectCode: thread.projectCode,
      labels: thread.labels,
      lastMessageDate: thread.lastMessageDate
    }));
  }
  function listDecisionRefData() {
    return {
      projects: Referentiel.projects().map((p) => ({ code: p.code, label: p.label })),
      labels: Referentiel.labels().map((l) => ({ code: l.code, label: l.label }))
    };
  }
  var ACCENTED = "\xE0\xE2\xE4\xE7\xE9\xE8\xEA\xEB\xEE\xEF\xF4\xF6\xF9\xFB\xFC\xFF";
  var UNACCENTED = "aaaceeeeiioouuuy";
  function normalize(value) {
    const lower = (value || "").toLowerCase();
    let out = "";
    for (let i = 0; i < lower.length; i++) {
      const index = ACCENTED.indexOf(lower.charAt(i));
      out += index === -1 ? lower.charAt(i) : UNACCENTED.charAt(index);
    }
    return out;
  }
  function matchesDecisionQuery(decision, labelCodes, query) {
    if (query.statut && decision.statut !== query.statut) return false;
    if (query.labelCodes && query.labelCodes.length) {
      const carried = {};
      labelCodes.forEach((code) => {
        carried[code] = true;
      });
      if (!query.labelCodes.every((code) => carried[code])) return false;
    }
    if (query.text && query.text.trim()) {
      const needle = normalize(query.text.trim());
      const haystack = normalize([decision.objet, decision.decision, decision.motif, decision.alternativesEcartees].join("  "));
      if (haystack.indexOf(needle) === -1) return false;
    }
    return true;
  }
  function searchDecisions(query) {
    const labelsByDecision = {};
    EntityLabels.list(indexId2(), { entityIdPrefix: "DEC-", writers: ["backlog"] }).filter((row) => row.disposition !== "exclude").forEach((row) => {
      if (!labelsByDecision[row.entityId]) labelsByDecision[row.entityId] = [];
      labelsByDecision[row.entityId].push(row.labelCode);
    });
    return toPayloads(
      Referentiel.decisions().filter((decision) => matchesDecisionQuery(decision, labelsByDecision[decision.id] || [], query))
    );
  }
  function listRaid(filter) {
    return Referentiel.raid(filter);
  }
  function createRaid(input) {
    if (!isValidRaidType(input.type)) throw new Error(`Type RAID inconnu : ${input.type}`);
    if (!input.libelle || !input.libelle.trim()) throw new Error("Un \xE9l\xE9ment RAID exige un libell\xE9.");
    return raidRepo().insert({
      type: input.type,
      libelle: input.libelle.trim(),
      probabilite: input.probabilite || "",
      impact: input.impact || "",
      mitigation: input.mitigation || "",
      proprietaire: input.proprietaire || "",
      statut: input.statut || "",
      dateRevue: input.dateRevue || "",
      confidentiality: input.confidentiality || "restricted"
    });
  }
  function updateRaid(id, patch) {
    if (!raidRepo().findById(id)) throw new Error(`\xC9l\xE9ment RAID introuvable : ${id}`);
    return raidRepo().update(id, patch);
  }

  // src/sync/index.ts
  function syncMeetingNotes() {
    const result = { meetingsProcessed: 0, actionsCreated: 0, actionsSkipped: 0, fallbackCount: 0, errors: 0 };
    if (!getConfig().indexSpreadsheetId) return result;
    const notes = Referentiel.documents({ typeCode: "NOTE_REUNION", documentStatus: "active" });
    notes.forEach((note) => {
      try {
        const items = extractChecklistItems(note.driveId);
        result.meetingsProcessed++;
        items.forEach((item) => {
          var _a;
          const created = createActionFromConnector({
            projectCode: note.projectCode,
            description: item.text,
            owner: item.personEmail ? ((_a = Referentiel.personByEmail(item.personEmail)) == null ? void 0 : _a.code) || item.personEmail : "Unassigned",
            sourceId: note.id,
            relation: "derived_from"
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
    Logger_.runTrigger(config.dataSpreadsheetId || config.backlogSpreadsheetId || config.referentielSpreadsheetId, "backlog.syncMeetingNotes", config.notifyEmail, () => {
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

  // src/install/index.ts
  var DATA_WORKBOOK_TITLE = "MyAssistant_Data";
  var DATA_SHEETS = [
    { name: PROJECTS_SHEET_NAME, columns: schemaColumns(PROJECTS_SCHEMA), origin: "referentiel", required: true },
    { name: ACTIONS_SHEET_NAME, columns: schemaColumns(ACTIONS_SCHEMA), origin: "backlog", required: true },
    { name: DECISIONS_SHEET_NAME, columns: schemaColumns(DECISIONS_SCHEMA), origin: "index", required: true },
    { name: RAID_SHEET_NAME, columns: schemaColumns(RAID_SCHEMA), origin: "index", required: true },
    { name: PEOPLE_SHEET_NAME, columns: schemaColumns(PEOPLE_SCHEMA), origin: "referentiel", required: false },
    { name: STATUSES_SHEET_NAME, columns: schemaColumns(STATUSES_SCHEMA), origin: "referentiel", required: false },
    { name: LABELS_SHEET_NAME, columns: schemaColumns(LABELS_SCHEMA), origin: "referentiel", required: false },
    { name: linksSheetName("backlog"), columns: schemaColumns(LINKS_SCHEMA), origin: "index", required: false },
    { name: entityLabelsSheetName("backlog"), columns: schemaColumns(ENTITY_LABELS_SCHEMA), origin: "index", required: false },
    { name: LOG_SHEET_NAME, columns: LOG_HEADERS, origin: "none", required: false }
  ];
  function originId_(origin) {
    const config = getConfig();
    if (origin === "referentiel") return config.referentielSpreadsheetId;
    if (origin === "index") return config.indexSpreadsheetId;
    if (origin === "backlog") return config.backlogSpreadsheetId;
    return "";
  }
  function parentFolderOf_(fileId) {
    if (!fileId) return void 0;
    try {
      return DriveIndex.parentFolderId(fileId) || void 0;
    } catch (e) {
      return void 0;
    }
  }
  function installBacklog() {
    const config = getConfig();
    const alreadyConfigured = !!config.dataSpreadsheetId;
    const dataSpreadsheetId = ensureWorkbook(
      config.dataSpreadsheetId,
      DATA_WORKBOOK_TITLE,
      DATA_SHEETS.filter((sheet) => sheet.required).map((sheet) => [sheet.name, sheet.columns]),
      alreadyConfigured ? void 0 : parentFolderOf_(config.backlogSpreadsheetId)
    );
    const copied = [];
    DATA_SHEETS.forEach((sheet) => {
      const sourceId = originId_(sheet.origin);
      if (sourceId && sourceId !== dataSpreadsheetId && copySheetIfEmpty(sourceId, dataSpreadsheetId, sheet.name)) {
        copied.push(sheet.name);
      }
    });
    if (config.indexSpreadsheetId && copySheetIfEmpty(config.indexSpreadsheetId, dataSpreadsheetId, LEGACY_LINKS_SHEET_NAME)) {
      copied.push(LEGACY_LINKS_SHEET_NAME);
    }
    if (!alreadyConfigured) setConfigValue("DATA_SPREADSHEET_ID", dataSpreadsheetId);
    Referentiel.invalidateCache();
    return { dataSpreadsheetId, alreadyConfigured, copied };
  }
  function checkBacklogSetup() {
    const config = getConfig();
    const indexFeatures = !!config.indexSpreadsheetId;
    if (!config.dataSpreadsheetId) {
      return { dataSpreadsheetId: "", sheets: [], indexFeatures };
    }
    const optional = new Set(DATA_SHEETS.filter((sheet) => !sheet.required).map((sheet) => sheet.name));
    const sheets = describeSheets(
      config.dataSpreadsheetId,
      DATA_SHEETS.map((sheet) => [sheet.name, sheet.columns])
    ).filter((check) => !(check.status === "missing" && optional.has(check.sheet)));
    return { dataSpreadsheetId: config.dataSpreadsheetId, sheets, indexFeatures };
  }

  // src/service/legacy-import.ts
  function legacyMarker(legacyId) {
    return `[ancien ID ${legacyId}]`;
  }
  function normalizeHeader(header) {
    return String(header || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  }
  var HEADER_ALIASES = {
    project: ["project", "projet"],
    tags: ["tags", "tag"],
    legacyId: ["taskid", "id"],
    description: ["action", "description"],
    frequency: ["frequency", "frequence"],
    nature: ["nature"],
    owner: ["ownerinvolvedpersons", "owner", "porteur"],
    status: ["status", "statut"],
    postDate: ["postdate"],
    dueDate: ["duedate", "echeance"],
    priority: ["priority", "priorite"],
    cw: ["cw"],
    file: ["file", "fichier"],
    actionType: ["actiontype", "type"],
    notes: ["notes", "comments", "commentaires"]
  };
  function columnIndexes(headers) {
    const normalized = headers.map(normalizeHeader);
    const indexes = {};
    Object.keys(HEADER_ALIASES).forEach((field) => {
      for (const alias of HEADER_ALIASES[field]) {
        const index = normalized.indexOf(alias);
        if (index !== -1) {
          indexes[field] = index;
          break;
        }
      }
    });
    return indexes;
  }
  function legacyRowToAction(row, indexes) {
    const cell = (field) => {
      var _a;
      return indexes[field] === void 0 ? "" : String((_a = row[indexes[field]]) != null ? _a : "").trim();
    };
    const description = cell("description");
    if (!description) return null;
    const legacyId = cell("legacyId");
    const extras = [
      cell("tags") && `Tags : ${cell("tags")}`,
      cell("nature") && `Nature : ${cell("nature")}`,
      cell("postDate") && `Cr\xE9\xE9e le : ${cell("postDate")}`,
      cell("cw") && `CW : ${cell("cw")}`,
      cell("file") && `Fichier : ${cell("file")}`
    ].filter(Boolean);
    const comments = [cell("notes"), extras.join(" \xB7 "), legacyId && legacyMarker(legacyId)].filter(Boolean).join("\n");
    return {
      legacyId,
      project: cell("project"),
      description,
      owner: cell("owner"),
      dueDate: cell("dueDate"),
      status: cell("status"),
      priority: cell("priority"),
      frequency: cell("frequency"),
      type: cell("actionType") || cell("nature"),
      comments
    };
  }
  function filterAlreadyImported(candidates, existing, resolveProject) {
    const seenKeys = new Set(existing.map((a) => dedupKey(a.projectCode, a.description)));
    return candidates.filter((candidate) => {
      if (candidate.legacyId) {
        const marker = legacyMarker(candidate.legacyId);
        return !existing.some((a) => (a.comments || "").indexOf(marker) !== -1);
      }
      return !seenKeys.has(dedupKey(resolveProject(candidate.project), candidate.description));
    });
  }
  function importLegacyActions(sourceSpreadsheetId) {
    const { sheet, headers, rows } = readSheetDisplayRows(sourceSpreadsheetId, ACTIONS_SHEET_NAME);
    const indexes = columnIndexes(headers);
    if (indexes.description === void 0) {
      throw new Error(`Aucune colonne \xAB Action \xBB ou \xAB Description \xBB trouv\xE9e dans l'onglet \xAB ${sheet} \xBB : ce n'est pas un ancien fichier d'actions.`);
    }
    const projects = Referentiel.projects();
    const statuses = Referentiel.statuses("action");
    const resolveProjectCode2 = (raw) => matchCode(raw, projects);
    const resolveStatusCode2 = (raw) => matchCode(raw, statuses);
    const candidates = rows.map((row) => legacyRowToAction(row, indexes)).filter((a) => a !== null);
    const repo = actionsRepo();
    const fresh = filterAlreadyImported(candidates, repo.findAll(true), resolveProjectCode2);
    const ids = Ids.nextBatch("ACT", fresh.length);
    repo.insertManyWithId(fresh.map((action, i) => ({
      id: ids[i],
      projectCode: resolveProjectCode2(action.project),
      description: action.description,
      owner: action.owner,
      dueDate: action.dueDate,
      statusCode: resolveStatusCode2(action.status || "Not started"),
      priority: action.priority || "Medium",
      frequency: action.frequency,
      type: action.type,
      comments: action.comments,
      sourceId: "",
      status: "active"
    })));
    return {
      sheet,
      read: candidates.length,
      imported: fresh.length,
      skipped: candidates.length - fresh.length,
      recognizedColumns: Object.keys(indexes).map((field) => headers[indexes[field]].replace(/\s+/g, " ").trim())
    };
  }

  // src/ui/index.html
  var ui_default = `<base target="_top">
<style>/*__CSS__*/</style>

<header>
  <div class="logo-area">
    <h1>MyAssistant-Backlog</h1>
  </div>

  <div class="filters-area">
    <!-- Deux entit\xE9s distinctes, deux jeux de filtres : \`display:contents\`
         sur les conteneurs pour qu'ils restent transparents au flex parent. -->
    <div class="mode-switch">
      <button id="btnModeActions" class="active" onclick="switchMode('actions')" data-i18n="mode.actions"></button>
      <button id="btnModeDecisions" onclick="switchMode('decisions')" data-i18n="mode.decisions"></button>
    </div>

    <div id="actionsFilters" class="mode-pane">
    <div class="filter-group">
      <label data-i18n="filter.projects"></label>
      <div class="custom-dropdown-btn" onclick="toggleDropdown('projectMenu', event)">
        <span id="projectBtnLabel" data-i18n="filter.all"></span>
      </div>
      <div class="custom-dropdown-menu" id="projectMenu"></div>
    </div>

    <div class="filter-group">
      <label data-i18n="filter.statuses"></label>
      <div class="custom-dropdown-btn" onclick="toggleDropdown('statusMenu', event)">
        <span id="statusBtnLabel" data-i18n="filter.all"></span>
      </div>
      <div class="custom-dropdown-menu" id="statusMenu"></div>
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
      <div class="custom-dropdown-btn" onclick="toggleDropdown('typeMenu', event)">
        <span id="typeBtnLabel" data-i18n="filter.allFem"></span>
      </div>
      <div class="custom-dropdown-menu" id="typeMenu"></div>
    </div>

    <div class="filter-group">
      <label data-i18n="filter.search"></label>
      <input type="text" id="filterSearch" class="search-input" data-i18n-placeholder="filter.searchPlaceholder" oninput="applyFilters()">
    </div>

    <div class="view-toggle">
      <button id="btnKanbanView" class="active" onclick="switchView('kanban')">Kanban</button>
      <button id="btnTableView" onclick="switchView('table')" data-i18n="view.table"></button>
    </div>

    <button class="btn-primary" onclick="openModalForCreate()" data-i18n="action.newAction"></button>
    </div>

    <div id="decisionsFilters" class="mode-pane" style="display:none;">
      <div class="filter-group">
        <label data-i18n="filter.projects"></label>
        <div class="custom-dropdown-btn" onclick="toggleDropdown('decProjectMenu', event)">
          <span id="decProjectBtnLabel" data-i18n="filter.all"></span>
        </div>
        <div class="custom-dropdown-menu" id="decProjectMenu"></div>
      </div>

      <div class="filter-group">
        <label data-i18n="filter.labels"></label>
        <div class="custom-dropdown-btn" onclick="toggleDropdown('decLabelMenu', event)">
          <span id="decLabelBtnLabel" data-i18n="filter.all"></span>
        </div>
        <div class="custom-dropdown-menu" id="decLabelMenu"></div>
      </div>

      <div class="filter-group">
        <label data-i18n="filter.statuses"></label>
        <div class="custom-dropdown-btn" onclick="toggleDropdown('decStatusMenu', event)">
          <span id="decStatusBtnLabel" data-i18n="filter.all"></span>
        </div>
        <div class="custom-dropdown-menu" id="decStatusMenu"></div>
      </div>

      <div class="filter-group">
        <label data-i18n="filter.search"></label>
        <input type="text" id="decFilterSearch" class="search-input" data-i18n-placeholder="filter.decSearchPlaceholder" oninput="applyDecisionFilters()">
      </div>

      <button class="btn-primary" onclick="openDecisionModalForCreate('')" data-i18n="decision.new"></button>
    </div>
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

  <div id="decisionsView" style="display: none;">
    <!-- La file de travail : ce que TU as marqu\xE9 important dans Gmail et qui
         n'a pas encore d'arbitrage formalis\xE9 (\xA75.2.1). C'est le seul
         "d\xE9tecteur" du syst\xE8me, et il est humain. -->
    <section class="worklist">
      <div class="worklist-header">
        <strong data-i18n="worklist.title"></strong>
        <span class="badge" id="worklistCount">0</span>
      </div>
      <p class="settings-hint" data-i18n="worklist.hint"></p>
      <div id="worklistItems" class="worklist-items"></div>
    </section>

    <div class="table-container">
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th data-i18n="table.objet"></th>
            <th data-i18n="table.decision"></th>
            <th data-i18n="table.project"></th>
            <th data-i18n="table.labels"></th>
            <th data-i18n="table.evidence"></th>
            <th data-i18n="table.dateEffet"></th>
            <th data-i18n="table.status"></th>
            <th data-i18n="table.actions"></th>
          </tr>
        </thead>
        <tbody id="decisionsTableBody"></tbody>
      </table>
    </div>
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

<details class="form-section">
<summary data-i18n="section.main"></summary>
      <div class="form-row">
        <div class="form-group">
          <label data-i18n="form.project"></label>
          <input type="text" id="inputProject" required data-i18n-placeholder="placeholder.project">
        </div>
        <div class="form-group">
          <label data-i18n="form.owner"></label>
          <input type="text" id="inputOwner" required data-i18n-placeholder="placeholder.owner">
        </div>
      </div>

      <div class="form-group">
        <label data-i18n="form.description"></label>
        <textarea id="inputDescription" rows="3" required data-i18n-placeholder="placeholder.description"></textarea>
      </div>

</details>

<details class="form-section">
<summary data-i18n="section.planning"></summary>
      <div class="form-row">
        <div class="form-group">
          <label data-i18n="form.frequency"></label>
          <input type="text" id="inputFrequency" data-i18n-placeholder="placeholder.frequency">
        </div>
        <div class="form-group">
          <label data-i18n="form.nature"></label>
          <input type="text" id="inputType" data-i18n-placeholder="placeholder.nature">
        </div>
      </div>

      <div class="form-row">
        <div class="form-group">
          <label data-i18n="form.dueDate"></label>
          <input type="text" id="inputDueDate" data-i18n-placeholder="placeholder.dueDate">
        </div>
        <div class="form-group">
          <label data-i18n="form.priority"></label>
          <select id="inputPriority" style="height:34px; padding:6px;">
            <option value="High" data-i18n="priority.high">High</option>
            <option value="Medium" selected data-i18n="priority.medium">Medium</option>
            <option value="Low" data-i18n="priority.low">Low</option>
          </select>
        </div>
      </div>

</details>

<details class="form-section">
<summary data-i18n="section.status"></summary>
      <div class="form-group">
        <label data-i18n="form.status"></label>
        <select id="inputStatus" style="height:34px; padding:6px;">
          <option value="Not started" data-i18n="status.notStarted">Not started</option>
          <option value="In progress" data-i18n="status.inProgress">In progress</option>
          <option value="Waiting" data-i18n="status.waiting">Waiting</option>
          <option value="Blocked" data-i18n="status.blocked">Blocked</option>
          <option value="Done" data-i18n="status.done">Done</option>
        </select>
      </div>

</details>

<details class="form-section">
<summary data-i18n="section.notes"></summary>
      <div class="form-group">
        <label data-i18n="form.notes"></label>
        <textarea id="inputComments" rows="6" data-i18n-placeholder="placeholder.notes"></textarea>
      </div>
</details>

      <div class="modal-footer">
        <button type="button" onclick="closeModal()" data-i18n="action.cancel"></button>
        <button type="button" class="btn-primary" id="btnSubmitForm" onclick="handleFormSubmit()" data-i18n="action.save"></button>
      </div>
    </div>
  </div>
</div>

<!-- D\xE9cision : cr\xE9ation d'un candidat, \xE9dition tant qu'il l'est, et
     consultation fig\xE9e ensuite. Le formulaire passe en lecture seule d\xE8s
     que la d\xE9cision est confirm\xE9e (D-014) \u2014 le serveur refuse de toute
     fa\xE7on, mais griser les champs vaut mieux qu'une erreur apr\xE8s coup. -->
<div class="modal-overlay" id="decisionModal">
  <div class="modal">
    <div class="modal-header">
      <h3 id="decisionModalTitle" data-i18n="decision.newTitle"></h3>
      <button type="button" onclick="closeDecisionModal()" style="border:none; background:none; cursor:pointer; font-size:1.2rem;">&times;</button>
    </div>
    <div id="decisionForm">
      <input type="hidden" id="editDecisionId" value="">
      <input type="hidden" id="decisionSourceId" value="">
      <input type="hidden" id="supersedesId" value="">

      <div id="decisionFrozenBanner" class="frozen-banner" style="display:none;" data-i18n="decision.frozenBanner"></div>

      <div class="form-group">
        <label data-i18n="form.objet"></label>
        <input type="text" id="inputObjet" required data-i18n-placeholder="placeholder.objet">
      </div>

      <div class="form-group">
        <label data-i18n="form.decision"></label>
        <textarea id="inputDecision" rows="2" required data-i18n-placeholder="placeholder.decision"></textarea>
      </div>

      <div class="form-group">
        <label data-i18n="form.motif"></label>
        <textarea id="inputMotif" rows="2" data-i18n-placeholder="placeholder.motif"></textarea>
      </div>

      <div class="form-group">
        <label data-i18n="form.alternatives"></label>
        <textarea id="inputAlternatives" rows="2" data-i18n-placeholder="placeholder.alternatives"></textarea>
      </div>

      <div class="form-row">
        <div class="form-group">
          <label data-i18n="form.projetPrincipal"></label>
          <input type="text" id="inputProjetPrincipal" data-i18n-placeholder="placeholder.projetPrincipal">
        </div>
        <div class="form-group">
          <label data-i18n="form.decideurs"></label>
          <input type="text" id="inputDecideurs" data-i18n-placeholder="placeholder.decideurs">
        </div>
      </div>

      <div class="form-row">
        <div class="form-group">
          <label data-i18n="form.dateDecision"></label>
          <input type="text" id="inputDateDecision" data-i18n-placeholder="placeholder.date">
        </div>
        <div class="form-group">
          <label data-i18n="form.dateEffet"></label>
          <input type="text" id="inputDateEffet" data-i18n-placeholder="placeholder.date">
        </div>
      </div>

      <div class="form-row">
        <div class="form-group">
          <label data-i18n="form.dateRevue"></label>
          <input type="text" id="inputDateRevue" data-i18n-placeholder="placeholder.date">
        </div>
        <div class="form-group">
          <label data-i18n="form.confidentiality"></label>
          <select id="inputConfidentiality" style="height:34px; padding:6px;">
            <option value="restricted">restricted</option>
            <option value="normal">normal</option>
          </select>
        </div>
      </div>

      <!-- Les labels ne sont pas d\xE9coratifs : sans eux la d\xE9cision n'entre
           dans aucun scope GEM et reste introuvable par la recherche, d'o\xF9
           le refus serveur \xE0 la confirmation. -->
      <div class="form-group">
        <label data-i18n="form.labels"></label>
        <div id="decisionLabelPicker" class="label-picker"></div>
      </div>

      <div class="form-group" id="decisionEvidenceGroup">
        <label data-i18n="form.evidence"></label>
        <div id="decisionEvidenceList" class="evidence-list"></div>
      </div>

      <div class="modal-footer">
        <button type="button" onclick="closeDecisionModal()" data-i18n="action.cancel"></button>
        <button type="button" id="btnRevokeDecision" onclick="handleRevokeDecision()" data-i18n="decision.revoke" style="display:none;"></button>
        <button type="button" id="btnSupersedeDecision" onclick="handleSupersedeDecision()" data-i18n="decision.supersede" style="display:none;"></button>
        <button type="button" id="btnConfirmDecision" onclick="handleConfirmDecision()" data-i18n="decision.confirm" style="display:none;"></button>
        <button type="button" class="btn-primary" id="btnSaveDecision" onclick="handleDecisionSubmit()" data-i18n="action.save"></button>
      </div>
      <div id="decisionStatus" style="padding: 0 20px 16px; font-size: 0.8rem;"></div>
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
    <div class="settings-install-row">
      <strong data-i18n="install.title"></strong>
      <p class="settings-hint" data-i18n="install.desc"></p>
      <button type="button" onclick="handleInstall()" data-i18n="install.run"></button>
      <button type="button" onclick="handleCheckSetup()" data-i18n="check.run"></button>
      <div id="setupReport" class="setup-report"></div>
    </div>
    <div class="settings-install-row">
      <strong data-i18n="legacy.title"></strong>
      <p class="settings-hint" data-i18n="legacy.desc"></p>
      <input type="text" id="legacySource" data-i18n-placeholder="legacy.placeholder" style="width:100%; margin-bottom:6px;">
      <button type="button" onclick="handleImportLegacy()" data-i18n="legacy.run"></button>
      <div id="legacyReport" class="setup-report"></div>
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
  var styles_default = '/* Port\xE9 depuis l\'ancien packages/backlog/index.html \u2014 inchang\xE9, juste extrait dans son propre fichier (\xA74.9). */\n:root {\n  --bg-primary: #f4f6f9;\n  --panel-bg: #ffffff;\n  --text-main: #1f2937;\n  --text-muted: #6b7280;\n  --border-color: #d1d5db;\n  --primary-color: #2563eb;\n  --primary-hover: #1d4ed8;\n}\n\n.lang-switch {\n  display: inline-flex;\n  flex-shrink: 0;\n  border: 1px solid var(--border-color);\n  border-radius: 999px;\n  overflow: hidden;\n  height: 34px;\n}\n.lang-btn {\n  background: white;\n  border: none;\n  color: var(--text-muted);\n  font-size: 0.7rem;\n  font-weight: 700;\n  padding: 0 10px;\n  cursor: pointer;\n}\n.lang-btn.active { background: var(--primary-color); color: #fff; }\n\n* {\n  box-sizing: border-box;\n  margin: 0;\n  padding: 0;\n  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;\n}\n\nbody {\n  background-color: var(--bg-primary);\n  color: var(--text-main);\n  height: 100vh;\n  display: flex;\n  flex-direction: column;\n  overflow: hidden;\n}\n\nheader {\n  background: var(--panel-bg);\n  border-bottom: 1px solid #e5e7eb;\n  padding: 10px 20px;\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 12px;\n  flex-wrap: wrap;\n  flex-shrink: 0;\n}\n\n.logo-area h1 {\n  font-size: 1.15rem;\n  font-weight: 700;\n  color: #111827;\n}\n\n.filters-area {\n  display: flex;\n  align-items: flex-end;\n  gap: 8px;\n  flex-grow: 1;\n  justify-content: flex-end;\n  flex-wrap: wrap;\n}\n\n.filter-group {\n  display: flex;\n  flex-direction: column;\n  gap: 3px;\n  position: relative;\n}\n\n.search-input { height: 34px; width: 150px; }\n\n/* \xC9crans \xE9troits (~14") : header/.filters-area passent d\xE9j\xE0 \xE0 la ligne\n   (flex-wrap ci-dessus) \u2014 on r\xE9duit juste la recherche pour limiter le\n   nombre de retours \xE0 la ligne n\xE9cessaires. */\n@media (max-width: 900px) {\n  .search-input { width: 110px; }\n}\n\n.filter-group label {\n  font-size: 0.65rem;\n  font-weight: 700;\n  text-transform: uppercase;\n  color: var(--text-muted);\n}\n\ninput,\nbutton,\nselect {\n  padding: 6px 10px;\n  border-radius: 6px;\n  border: 1px solid var(--border-color);\n  font-size: 0.825rem;\n  outline: none;\n}\n\ninput:focus,\ntextarea:focus {\n  border-color: var(--primary-color);\n}\n\n.custom-dropdown-btn {\n  background: white;\n  border: 1px solid var(--border-color);\n  border-radius: 6px;\n  padding: 6px 10px;\n  font-size: 0.825rem;\n  cursor: pointer;\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 6px;\n  min-width: 130px;\n  height: 34px;\n  user-select: none;\n}\n\n.custom-dropdown-btn:hover {\n  border-color: #9ca3af;\n}\n\n.custom-dropdown-btn::after {\n  content: "\u25BC";\n  font-size: 0.6rem;\n  color: var(--text-muted);\n}\n\n.custom-dropdown-menu {\n  display: none;\n  position: absolute;\n  top: 100%;\n  left: 0;\n  margin-top: 4px;\n  background: white;\n  border: 1px solid var(--border-color);\n  border-radius: 6px;\n  box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.15);\n  z-index: 999;\n  min-width: 180px;\n  max-height: 250px;\n  overflow-y: auto;\n  padding: 6px;\n}\n\n.custom-dropdown-menu.show {\n  display: block !important;\n}\n\n.dropdown-item {\n  display: flex !important;\n  align-items: center !important;\n  gap: 8px !important;\n  padding: 5px 8px;\n  font-size: 0.8rem;\n  border-radius: 4px;\n  cursor: pointer;\n  user-select: none;\n  color: var(--text-main);\n}\n\n.dropdown-item:hover {\n  background: #f3f4f6;\n}\n\n.dropdown-item input[type="checkbox"] {\n  cursor: pointer;\n  accent-color: var(--primary-color);\n  width: 14px;\n  height: 14px;\n}\n\n.btn-primary {\n  background-color: var(--primary-color);\n  color: white;\n  border: none;\n  font-weight: 600;\n  cursor: pointer;\n  transition: background 0.2s;\n  height: 34px;\n}\n\n.btn-primary:hover {\n  background-color: var(--primary-hover);\n}\n\n.view-toggle {\n  display: flex;\n  border: 1px solid var(--border-color);\n  border-radius: 6px;\n  overflow: hidden;\n  height: 34px;\n}\n\n.view-toggle button {\n  border: none;\n  border-radius: 0;\n  background: white;\n  cursor: pointer;\n  padding: 6px 12px;\n  color: var(--text-muted);\n  height: 100%;\n}\n\n.view-toggle button.active {\n  background: #e0e7ff;\n  color: var(--primary-color);\n  font-weight: 600;\n}\n\nmain {\n  flex: 1;\n  padding: 14px;\n  overflow: hidden;\n  display: flex;\n  flex-direction: column;\n  height: calc(100vh - 58px);\n}\n\n.kanban-board {\n  display: grid;\n  grid-template-columns: repeat(5, minmax(250px, 1fr));\n  gap: 14px;\n  height: 100%;\n  align-items: stretch;\n  overflow-x: auto;\n}\n\n.kanban-col {\n  background: #ebedf0;\n  border-radius: 8px;\n  padding: 10px;\n  height: 100%;\n  display: flex;\n  flex-direction: column;\n  transition: background 0.2s;\n  overflow: hidden;\n}\n\n.kanban-col.drag-over {\n  background: #dbeafe;\n  border: 2px dashed #2563eb;\n}\n\n.kanban-col-header {\n  font-weight: 700;\n  font-size: 0.875rem;\n  margin-bottom: 10px;\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  color: #374151;\n  flex-shrink: 0;\n}\n\n.kanban-col-count {\n  background: #d1d5db;\n  padding: 2px 8px;\n  border-radius: 12px;\n  font-size: 0.75rem;\n}\n\n.kanban-cards {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  overflow-y: auto;\n  flex: 1;\n  padding-right: 4px;\n}\n\n.card {\n  position: relative;\n  background: white;\n  border-radius: 6px;\n  padding: 10px 12px;\n  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);\n  cursor: move;\n  transition: transform 0.15s, box-shadow 0.15s;\n  border-left: 4px solid #3b82f6;\n  user-select: none;\n  flex-shrink: 0;\n}\n\n.card:hover {\n  transform: translateY(-2px);\n  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.12);\n}\n\n.card.dragging {\n  opacity: 0.3;\n}\n\n.card-header {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  font-size: 0.75rem;\n  color: var(--text-muted);\n  margin-bottom: 4px;\n  padding-right: 20px;\n}\n\n.card-title {\n  font-weight: 500;\n  font-size: 0.85rem;\n  margin: 6px 0;\n  line-height: 1.35;\n  color: #1f2937;\n  word-break: break-word;\n}\n\n.card-tags {\n  display: flex;\n  gap: 4px;\n  flex-wrap: wrap;\n  margin-bottom: 6px;\n}\n\n.tag {\n  font-size: 0.68rem;\n  padding: 1px 5px;\n  border-radius: 3px;\n  background: #f3f4f6;\n  color: #4b5563;\n  font-weight: 500;\n}\n\n.tag-freq {\n  background: #e0f2fe;\n  color: #0369a1;\n}\n\n.tag-nature {\n  background: #fef3c7;\n  color: #92400e;\n}\n\n.card-meta {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  font-size: 0.72rem;\n  color: var(--text-muted);\n  border-top: 1px solid #f3f4f6;\n  padding-top: 6px;\n  margin-top: 4px;\n}\n\n.btn-edit-card {\n  position: absolute;\n  top: 8px;\n  right: 8px;\n  background: transparent;\n  border: none;\n  cursor: pointer;\n  font-size: 0.85rem;\n  opacity: 0.4;\n  transition: opacity 0.2s;\n  padding: 2px;\n}\n\n.card:hover .btn-edit-card {\n  opacity: 1;\n}\n\n.tooltip-icon {\n  display: inline-block;\n  margin-left: 4px;\n  cursor: help;\n  font-size: 0.8rem;\n}\n\n[data-tooltip] {\n  position: relative;\n}\n\n[data-tooltip]:hover::after {\n  content: attr(data-tooltip);\n  position: absolute;\n  bottom: 100%;\n  left: 50%;\n  transform: translateX(-50%);\n  background-color: #1f2937;\n  color: #ffffff;\n  padding: 6px 10px;\n  border-radius: 6px;\n  font-size: 0.75rem;\n  font-weight: 400;\n  white-space: pre-wrap;\n  max-width: 240px;\n  width: max-content;\n  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.2);\n  z-index: 100;\n  pointer-events: none;\n  margin-bottom: 6px;\n}\n\n.prio-Haute,\n.prio-High,\n.prio-P1 {\n  border-left-color: #ef4444;\n}\n\n.prio-Moyenne,\n.prio-Medium,\n.prio-P2 {\n  border-left-color: #f59e0b;\n}\n\n.prio-Basse,\n.prio-Low,\n.prio-P3 {\n  border-left-color: #10b981;\n}\n\n.table-container {\n  background: white;\n  border-radius: 8px;\n  border: 1px solid var(--border-color);\n  overflow: auto;\n  height: 100%;\n}\n\ntable {\n  width: 100%;\n  border-collapse: collapse;\n  text-align: left;\n  font-size: 0.85rem;\n}\n\nth,\ntd {\n  padding: 10px 14px;\n  border-bottom: 1px solid #e5e7eb;\n}\n\nth {\n  background: #f9fafb;\n  font-weight: 600;\n  position: sticky;\n  top: 0;\n}\n\ntbody tr:hover {\n  background: #f9fafb;\n}\n\n.modal-overlay {\n  position: fixed;\n  top: 0;\n  left: 0;\n  right: 0;\n  bottom: 0;\n  background: rgba(0, 0, 0, 0.5);\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  z-index: 1000;\n  opacity: 0;\n  pointer-events: none;\n  transition: opacity 0.2s;\n}\n\n.modal-overlay.active {\n  opacity: 1;\n  pointer-events: auto;\n}\n\n.modal {\n  background: white;\n  border-radius: 8px;\n  width: 100%;\n  max-width: 550px;\n  padding: 20px;\n  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.2);\n}\n\n.modal-header {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  margin-bottom: 14px;\n}\n\n.settings-install-row {\n  margin-bottom: 14px;\n  padding: 10px 12px;\n  background: #f8fafc;\n  border: 1px solid var(--border-color);\n  border-radius: 6px;\n}\n.settings-install-row strong { display: block; font-size: 0.85rem; margin-bottom: 3px; }\n\n.settings-hint {\n  color: var(--text-muted);\n  font-size: 0.75rem;\n  margin: 0 0 8px;\n}\n\n.setup-report { margin-top: 8px; font-size: 0.78rem; }\n.setup-report ul { margin: 4px 0 0; padding-left: 18px; }\n.setup-report .ok { color: #15803d; }\n.setup-report .ko { color: #b91c1c; }\n\n.form-group {\n  margin-bottom: 10px;\n}\n\n.form-section {\n  border: 1px solid #e5e7eb;\n  border-radius: 6px;\n  margin-bottom: 8px;\n  padding: 0 10px;\n}\n\n.form-section > summary {\n  cursor: pointer;\n  font-weight: 600;\n  padding: 8px 0;\n}\n\n.form-section[open] > summary {\n  margin-bottom: 6px;\n}\n\n.form-group label {\n  display: block;\n  font-size: 0.7rem;\n  font-weight: 600;\n  margin-bottom: 3px;\n  text-transform: uppercase;\n  color: var(--text-muted);\n}\n\n.form-group input,\n.form-group select,\n.form-group textarea {\n  width: 100%;\n}\n\n.form-row {\n  display: grid;\n  grid-template-columns: 1fr 1fr;\n  gap: 10px;\n}\n\n.modal-footer {\n  display: flex;\n  justify-content: flex-end;\n  gap: 8px;\n  margin-top: 16px;\n}\n\n#toast {\n  position: fixed;\n  bottom: 20px;\n  right: 20px;\n  background: #1f2937;\n  color: white;\n  padding: 12px 20px;\n  border-radius: 6px;\n  font-size: 0.875rem;\n  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);\n  display: none;\n  z-index: 2000;\n}\n\n/* ----------------------------------------------------------------------\n   D\xE9cisions (\xA77, D-014). `display: contents` sur les conteneurs de mode :\n   ils groupent les filtres sans s\'interposer dans le flex de .filters-area,\n   qui continue donc d\'aligner les .filter-group comme avant.\n   ---------------------------------------------------------------------- */\n.mode-pane { display: contents; }\n.mode-pane[style*="none"] { display: none !important; }\n\n.mode-switch { display: flex; gap: 4px; margin-right: 12px; }\n.mode-switch button {\n  padding: 6px 14px; border: 1px solid #d1d5db; background: #fff;\n  border-radius: 6px; cursor: pointer; font-size: 0.85rem;\n}\n.mode-switch button.active { background: #1f2937; color: #fff; border-color: #1f2937; }\n\n/* File de travail : les fils promus `permanent` sans d\xE9cision formalis\xE9e. */\n.worklist { margin: 16px; padding: 14px 16px; background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; }\n.worklist-header { display: flex; align-items: center; gap: 8px; }\n.worklist-items { display: flex; flex-direction: column; gap: 6px; margin-top: 10px; }\n.worklist-item {\n  display: flex; align-items: center; gap: 10px; padding: 8px 10px;\n  background: #fff; border: 1px solid #fef3c7; border-radius: 6px; font-size: 0.85rem;\n}\n.worklist-item .worklist-subject { flex: 1; font-weight: 500; }\n.worklist-empty { font-size: 0.85rem; color: #6b7280; font-style: italic; }\n\n/* Statuts de d\xE9cision : couleurs porteuses de sens, pas d\xE9coratives \u2014\n   `superseded` et `revoked` doivent se distinguer d\'un coup d\'oeil d\'une\n   d\xE9cision en vigueur. */\n.dec-candidate { background: #eff6ff; color: #1d4ed8; }\n.dec-confirmed { background: #ecfdf5; color: #047857; }\n.dec-superseded { background: #f3f4f6; color: #6b7280; text-decoration: line-through; }\n.dec-revoked { background: #fef2f2; color: #b91c1c; text-decoration: line-through; }\n\n.frozen-banner {\n  margin: 0 20px 12px; padding: 8px 12px; border-radius: 6px;\n  background: #f3f4f6; color: #374151; font-size: 0.8rem; border-left: 3px solid #9ca3af;\n}\n\n.label-picker { display: flex; flex-wrap: wrap; gap: 6px; max-height: 120px; overflow-y: auto; }\n.label-picker label {\n  display: inline-flex; align-items: center; gap: 4px; padding: 3px 8px;\n  border: 1px solid #d1d5db; border-radius: 12px; font-size: 0.78rem; cursor: pointer;\n}\n.label-picker input { margin: 0; }\n\n.evidence-list { display: flex; flex-direction: column; gap: 4px; font-size: 0.8rem; }\n.evidence-item { display: flex; gap: 8px; align-items: center; }\n.evidence-relation { font-family: monospace; font-size: 0.72rem; color: #6b7280; }\n';

  // src/ui/client.js
  var client_default = `// Port\xE9 depuis l'ancien packages/backlog/index.html \u2014 logique inchang\xE9e,
// seuls les noms de fonctions serveur (api_*) et l'ajout de l'i18n ont chang\xE9.

// ----------------------------------------------------------------------
// i18n : dictionnaire FR/EN + s\xE9lecteur persistant (localStorage, par
// navigateur). Les VALEURS m\xE9tier (statut/priorit\xE9 stock\xE9es dans la
// feuille, ex. "Done") ne sont jamais traduites \u2014 seul leur LIBELL\xC9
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
    'install.title': 'Installation',
    'install.desc': 'Cr\xE9e le classeur unique MyAssistant_Data et y recopie tes donn\xE9es (r\xE9f\xE9rentiel, actions, d\xE9cisions, RAID, liens) depuis les anciens classeurs, sans jamais les modifier. Relan\xE7able sans risque.',
    'install.run': 'Installer / mettre \xE0 jour',
    'install.done': 'MyAssistant_Data pr\xEAt et enregistr\xE9.',
    'install.alreadyDone': 'MyAssistant_Data d\xE9j\xE0 configur\xE9.',
    'install.copied': 'Onglets recopi\xE9s : {list}.',
    'install.nothingCopied': 'Aucun onglet \xE0 recopier.',
    'legacy.title': 'Importer un ancien fichier d\\'actions',
    'legacy.desc': 'Colle l\\'URL de ton ancien classeur backlog (colonnes Project, Task ID, Action, Owner, Status\u2026). Les actions sont ajout\xE9es \xE0 MyAssistant_Data ; l\\'ancien fichier n\\'est jamais modifi\xE9 et relancer l\\'import n\\'ajoute que les nouvelles lignes.',
    'legacy.placeholder': 'URL ou ID du classeur',
    'legacy.run': 'Importer les actions',
    'legacy.done': '{imported} action(s) import\xE9e(s) depuis l\\'onglet \xAB {sheet} \xBB ({skipped} d\xE9j\xE0 pr\xE9sente(s)).',
    'legacy.columns': 'Colonnes reconnues : {list}.',
    'check.run': 'V\xE9rifier l\\'installation',
    'check.noData': 'MyAssistant_Data n\\'est pas configur\xE9 : clique sur \xAB Installer / mettre \xE0 jour \xBB.',
    'check.allOk': 'Tout est en place.',
    'check.ok': '{sheet} : OK ({rows} lignes)',
    'check.missing': '{sheet} : onglet manquant',
    'check.columns': '{sheet} : colonnes manquantes ({list})',
    'check.indexOn': 'Notes de r\xE9union et fils Gmail : actifs (Index rag configur\xE9).',
    'check.indexOff': 'Notes de r\xE9union et fils Gmail : d\xE9sactiv\xE9s (pas d\\'Index rag, normal si rag est gel\xE9).',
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
    'section.main': 'G\xE9n\xE9ral',
    'section.planning': 'Planning',
    'section.status': 'Statut',
    'section.notes': 'Notes',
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
    'toast.actionModified': 'Action {id} modifi\xE9e : {status}',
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
    'common.error': 'Erreur : ',
    'mode.actions': 'Actions',
    'mode.decisions': 'D\xE9cisions',
    'filter.labels': 'Labels',
    'filter.decSearchPlaceholder': 'Objet / d\xE9cision / motif...',
    'table.objet': 'Objet',
    'table.decision': 'D\xE9cision',
    'table.labels': 'Labels',
    'table.evidence': 'Preuves',
    'table.dateEffet': "Date d'effet",
    'decision.new': '+ D\xE9cision',
    'decision.newTitle': 'Nouvelle d\xE9cision (candidate)',
    'decision.editTitle': 'D\xE9cision {id}',
    'decision.confirm': 'Confirmer',
    'decision.revoke': 'R\xE9voquer',
    'decision.supersede': 'Remplacer',
    'decision.frozenBanner': 'D\xE9cision confirm\xE9e : son contenu est fig\xE9. Pour la corriger, cr\xE9ez une d\xE9cision qui la remplace.',
    'decision.confirmNeedsLabel': 'Au moins un label est requis avant de confirmer.',
    'decision.confirmed': 'D\xE9cision {id} confirm\xE9e.',
    'decision.revoked': 'D\xE9cision {id} r\xE9voqu\xE9e.',
    'decision.saved': 'D\xE9cision {id} enregistr\xE9e.',
    'decision.supersedePrompt': 'La nouvelle d\xE9cision remplacera {id} une fois confirm\xE9e.',
    'decision.fromSource': 'D\xE9cision cr\xE9\xE9e depuis {id}',
    'status.candidate': 'Candidate',
    'status.confirmed': 'Confirm\xE9e',
    'status.superseded': 'Remplac\xE9e',
    'status.revoked': 'R\xE9voqu\xE9e',
    'form.objet': 'Objet',
    'form.decision': 'D\xE9cision retenue',
    'form.motif': 'Motif',
    'form.alternatives': 'Alternatives \xE9cart\xE9es',
    'form.projetPrincipal': 'Projet principal',
    'form.decideurs': 'D\xE9cideurs',
    'form.dateDecision': 'Date de d\xE9cision',
    'form.dateEffet': "Date d'effet",
    'form.dateRevue': 'Date de revue',
    'form.confidentiality': 'Confidentialit\xE9',
    'form.labels': 'Labels (projet et sujet)',
    'form.evidence': 'Preuves et liens',
    'placeholder.objet': "Ex. Format d'\xE9change CATIA vers Capital",
    'placeholder.decision': 'Ex. Passer par STEP AP242',
    'placeholder.motif': 'Pourquoi cet arbitrage a \xE9t\xE9 rendu',
    'placeholder.alternatives': 'Ex. IGES, export natif',
    'placeholder.projetPrincipal': 'Code projet',
    'placeholder.decideurs': 'Codes s\xE9par\xE9s par des virgules',
    'placeholder.date': 'AAAA-MM-JJ',
    'worklist.title': 'Fils \xE0 formaliser',
    'worklist.hint': "Fils que vous avez marqu\xE9s \xAB permanent \xBB dans Gmail et dont aucune d\xE9cision n'a encore \xE9t\xE9 tir\xE9e.",
    'worklist.empty': 'Aucun fil en attente.',
    'worklist.promote': 'Cr\xE9er une d\xE9cision',
    'toast.noEvidence': 'Aucune preuve rattach\xE9e.'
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
    'install.title': 'Installation',
    'install.desc': 'Creates the single MyAssistant_Data workbook and copies your data (referentiel, actions, decisions, RAID, links) from the old workbooks, never modifying them. Safe to run again.',
    'install.run': 'Install / update',
    'install.done': 'MyAssistant_Data ready and saved.',
    'install.alreadyDone': 'MyAssistant_Data already configured.',
    'install.copied': 'Tabs copied: {list}.',
    'install.nothingCopied': 'No tab to copy.',
    'legacy.title': 'Import an old actions file',
    'legacy.desc': 'Paste the URL of your old backlog workbook (columns Project, Task ID, Action, Owner, Status\u2026). Actions are added to MyAssistant_Data; the old file is never modified and running the import again only adds new rows.',
    'legacy.placeholder': 'Workbook URL or ID',
    'legacy.run': 'Import actions',
    'legacy.done': '{imported} action(s) imported from tab "{sheet}" ({skipped} already present).',
    'legacy.columns': 'Recognized columns: {list}.',
    'check.run': 'Check installation',
    'check.noData': 'MyAssistant_Data is not configured: click "Install / update".',
    'check.allOk': 'Everything is in place.',
    'check.ok': '{sheet}: OK ({rows} rows)',
    'check.missing': '{sheet}: tab missing',
    'check.columns': '{sheet}: missing columns ({list})',
    'check.indexOn': 'Meeting notes and Gmail threads: on (rag Index configured).',
    'check.indexOff': 'Meeting notes and Gmail threads: off (no rag Index, expected if rag is frozen).',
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
    'section.main': 'General',
    'section.planning': 'Planning',
    'section.status': 'Status',
    'section.notes': 'Notes',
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
    'toast.actionModified': 'Action {id} changed: {status}',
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
    'common.error': 'Error: ',
    'mode.actions': 'Actions',
    'mode.decisions': 'Decisions',
    'filter.labels': 'Labels',
    'filter.decSearchPlaceholder': 'Subject / decision / rationale...',
    'table.objet': 'Subject',
    'table.decision': 'Decision',
    'table.labels': 'Labels',
    'table.evidence': 'Evidence',
    'table.dateEffet': 'Effective date',
    'decision.new': '+ Decision',
    'decision.newTitle': 'New decision (candidate)',
    'decision.editTitle': 'Decision {id}',
    'decision.confirm': 'Confirm',
    'decision.revoke': 'Revoke',
    'decision.supersede': 'Supersede',
    'decision.frozenBanner': 'Confirmed decision: its content is frozen. To correct it, create a decision that supersedes it.',
    'decision.confirmNeedsLabel': 'At least one label is required before confirming.',
    'decision.confirmed': 'Decision {id} confirmed.',
    'decision.revoked': 'Decision {id} revoked.',
    'decision.saved': 'Decision {id} saved.',
    'decision.supersedePrompt': 'The new decision will supersede {id} once confirmed.',
    'decision.fromSource': 'Decision created from {id}',
    'status.candidate': 'Candidate',
    'status.confirmed': 'Confirmed',
    'status.superseded': 'Superseded',
    'status.revoked': 'Revoked',
    'form.objet': 'Subject',
    'form.decision': 'Decision made',
    'form.motif': 'Rationale',
    'form.alternatives': 'Alternatives rejected',
    'form.projetPrincipal': 'Main project',
    'form.decideurs': 'Deciders',
    'form.dateDecision': 'Decision date',
    'form.dateEffet': 'Effective date',
    'form.dateRevue': 'Review date',
    'form.confidentiality': 'Confidentiality',
    'form.labels': 'Labels (project and subject)',
    'form.evidence': 'Evidence and links',
    'placeholder.objet': 'e.g. CATIA to Capital exchange format',
    'placeholder.decision': 'e.g. Use STEP AP242',
    'placeholder.motif': 'Why this call was made',
    'placeholder.alternatives': 'e.g. IGES, native export',
    'placeholder.projetPrincipal': 'Project code',
    'placeholder.decideurs': 'Comma-separated codes',
    'placeholder.date': 'YYYY-MM-DD',
    'worklist.title': 'Threads to formalise',
    'worklist.hint': 'Threads you flagged "permanent" in Gmail that no decision has been drawn from yet.',
    'worklist.empty': 'Nothing pending.',
    'worklist.promote': 'Create a decision',
    'toast.noEvidence': 'No evidence attached.'
  }
};

// Valeur m\xE9tier (stock\xE9e dans la feuille, jamais traduite) -> cl\xE9 de libell\xE9 affich\xE9.
const STATUS_LABEL_KEYS = {
  'Not started': 'status.notStarted',
  'In progress': 'status.inProgress',
  'Waiting': 'status.waiting',
  'Blocked': 'status.blocked',
  'Done': 'status.done'
};
const PRIORITY_LABEL_KEYS = {
  'High': 'priority.high',
  'Medium': 'priority.medium',
  'Low': 'priority.low'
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
  document.querySelectorAll('#inputPriority option').forEach(opt => { opt.textContent = priorityLabel(opt.value); });
  document.querySelectorAll('#inputStatus option').forEach(opt => { opt.textContent = statusLabel(opt.value); });
  document.querySelectorAll('.lang-btn').forEach(btn => btn.classList.toggle('active', btn.dataset.lang === currentLang));
  document.documentElement.lang = currentLang;
}

function setLang(lang) {
  currentLang = lang;
  localStorage.setItem(LANG_STORAGE_KEY, lang);
  applyTranslations();
  populateDynamicDropdowns();
  render();
  if (rawDecisionsData.length || decisionRefData.labels.length) {
    populateDecisionDropdowns();
    renderDecisions();
    renderWorklist();
  }
}

function wireLangSwitch() {
  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.addEventListener('click', () => setLang(btn.dataset.lang));
  });
}

// ----------------------------------------------------------------------

const STATUSES = ['Not started', 'In progress', 'Waiting', 'Blocked', 'Done'];
let rawActionsData = [];
let filteredActionsData = [];
let currentView = 'kanban';
let draggedActionId = null;

let selectedProjects = [];
let selectedStatuses = [];
let selectedFrequencies = [];
let selectedTypes = [];

window.addEventListener('DOMContentLoaded', () => {
  applyTranslations();
  wireLangSwitch();
  initStatusDropdown();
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

function initStatusDropdown() {
  const container = document.getElementById('statusMenu');
  container.innerHTML = '';
  STATUSES.forEach(s => {
    const item = document.createElement('label');
    item.className = 'dropdown-item';
    item.innerHTML = \`<input type="checkbox" value="\${s}"> <span>\${escapeHtml(statusLabel(s))}</span>\`;
    item.querySelector('input').addEventListener('change', onStatusCheckChange);
    container.appendChild(item);
  });
}

function populateDynamicDropdowns() {
  const projContainer = document.getElementById('projectMenu');
  projContainer.innerHTML = '';
  const projects = [...new Set(rawActionsData.map(a => a.project).filter(Boolean))].sort();
  projects.forEach(p => {
    const item = document.createElement('label');
    item.className = 'dropdown-item';
    item.innerHTML = \`<input type="checkbox" value="\${escapeHtml(p)}"> <span>\${escapeHtml(p)}</span>\`;
    item.querySelector('input').addEventListener('change', onProjectCheckChange);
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

  const typeContainer = document.getElementById('typeMenu');
  typeContainer.innerHTML = '';
  const types = [...new Set(rawActionsData.map(a => a.type).filter(Boolean))].sort();
  types.forEach(n => {
    const item = document.createElement('label');
    item.className = 'dropdown-item';
    item.innerHTML = \`<input type="checkbox" value="\${escapeHtml(n)}"> <span>\${escapeHtml(n)}</span>\`;
    item.querySelector('input').addEventListener('change', onTypeCheckChange);
    typeContainer.appendChild(item);
  });
}

function onProjectCheckChange() {
  const checkboxes = document.querySelectorAll('#projectMenu input[type="checkbox"]:checked');
  selectedProjects = Array.from(checkboxes).map(cb => cb.value.toLowerCase());
  updateLabel('projectBtnLabel', selectedProjects, checkboxes, t('filter.all'));
  applyFilters();
}

function onStatusCheckChange() {
  const checkboxes = document.querySelectorAll('#statusMenu input[type="checkbox"]:checked');
  selectedStatuses = Array.from(checkboxes).map(cb => cb.value.toLowerCase());
  updateLabel('statusBtnLabel', selectedStatuses, checkboxes, t('filter.all'), statusLabel);
  applyFilters();
}

function onFrequencyCheckChange() {
  const checkboxes = document.querySelectorAll('#frequencyMenu input[type="checkbox"]:checked');
  selectedFrequencies = Array.from(checkboxes).map(cb => cb.value.toLowerCase());
  updateLabel('frequencyBtnLabel', selectedFrequencies, checkboxes, t('filter.allFem'));
  applyFilters();
}

function onTypeCheckChange() {
  const checkboxes = document.querySelectorAll('#typeMenu input[type="checkbox"]:checked');
  selectedTypes = Array.from(checkboxes).map(cb => cb.value.toLowerCase());
  updateLabel('typeBtnLabel', selectedTypes, checkboxes, t('filter.allFem'));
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
    const matchProject = selectedProjects.length === 0 ||
      (item.project && selectedProjects.includes(item.project.toLowerCase()));
    const matchStatus = selectedStatuses.length === 0 ||
      (item.status && selectedStatuses.includes(item.status.toLowerCase()));
    const matchFrequency = selectedFrequencies.length === 0 ||
      (item.frequency && selectedFrequencies.includes(item.frequency.toLowerCase()));
    const matchType = selectedTypes.length === 0 ||
      (item.type && selectedTypes.includes(item.type.toLowerCase()));

    const matchSearch = !searchFilter ||
      (item.description && item.description.toLowerCase().includes(searchFilter)) ||
      (item.owner && item.owner.toLowerCase().includes(searchFilter)) ||
      (item.id && item.id.toLowerCase().includes(searchFilter)) ||
      (item.comments && item.comments.toLowerCase().includes(searchFilter));

    return matchProject && matchStatus && matchFrequency && matchType && matchSearch;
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

  STATUSES.forEach(status => {
    const actionsForStatus = filteredActionsData.filter(a => a.status === status);

    const col = document.createElement('div');
    col.className = 'kanban-col';
    col.dataset.status = status;

    col.innerHTML = \`
      <div class="kanban-col-header">
        <span>\${escapeHtml(statusLabel(status))}</span>
        <span class="kanban-col-count">\${actionsForStatus.length}</span>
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
        updateStatusOptimistic(draggedActionId, status);
        draggedActionId = null;
      }
    });

    const cardsContainer = col.querySelector('.kanban-cards');

    actionsForStatus.forEach(action => {
      const card = document.createElement('div');
      card.className = \`card prio-\${action.priority}\`;
      card.setAttribute('draggable', 'true');

      if (action.comments && action.comments.trim() !== '') {
        card.setAttribute('data-tooltip', t('note.prefix') + action.comments);
      }

      card.innerHTML = \`
        <button class="btn-edit-card" title="\${escapeHtml(t('tooltip.editAction'))}">\u{1F58A}\uFE0F</button>
        <div class="card-header">
          <span style="font-weight: 700; color: #2563eb; text-transform: uppercase; font-size: 0.72rem;">\${escapeHtml(action.project)}</span>
          <span style="font-size:0.68rem; background:#f3f4f6; padding:2px 5px; border-radius:3px; color:#4b5563;">\${escapeHtml(action.id)}</span>
        </div>
        <div class="card-title">
          \${escapeHtml(action.description)}
          \${action.comments ? \`<span class="tooltip-icon" title="\${escapeHtml(t('tooltip.hasNotes'))}">\u{1F4DD}</span>\` : ''}
        </div>
        <div class="card-tags">
          \${action.frequency ? \`<span class="tag tag-freq">\u{1F504} \${escapeHtml(action.frequency)}</span>\` : ''}
          \${action.type ? \`<span class="tag tag-nature">\u{1F3F7}\uFE0F \${escapeHtml(action.type)}</span>\` : ''}
        </div>
        <div class="card-meta">
          <span>\u{1F464} \${escapeHtml(action.owner)}</span>
          <span>\u{1F4C5} \${action.dueDate || t('na')}</span>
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
      <td>\${escapeHtml(action.project)}</td>
      <td>
        \${escapeHtml(action.description)}
        \${action.comments ? \`<span class="tooltip-icon" data-tooltip="\${escapeHtml(action.comments)}">\u{1F4DD}</span>\` : ''}
      </td>
      <td>\${escapeHtml(action.owner)}</td>
      <td><span class="tag tag-freq">\${escapeHtml(action.frequency || '-')}</span></td>
      <td><span class="tag tag-nature">\${escapeHtml(action.type || '-')}</span></td>
      <td>\${action.dueDate}</td>
      <td><span class="badge" style="background:#f3f4f6;">\${escapeHtml(priorityLabel(action.priority))}</span></td>
      <td>
        <select class="status-select" style="padding:4px 8px;">
          \${STATUSES.map(s => \`<option value="\${s}" \${s === action.status ? 'selected' : ''}>\${escapeHtml(statusLabel(s))}</option>\`).join('')}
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

function updateStatusOptimistic(id, newStatus) {
  const targetAction = rawActionsData.find(a => String(a.id) === String(id));
  if (!targetAction || targetAction.status === newStatus) return;

  const oldStatus = targetAction.status;
  targetAction.status = newStatus;

  applyFilters();
  showToast(t('toast.actionModified', { id, status: statusLabel(newStatus) }));

  google.script.run
    .withFailureHandler(err => {
      targetAction.status = oldStatus;
      applyFilters();
      showToast(t('toast.syncError'), true);
    })
    .api_updateActionStatus(id, newStatus);
}

function handleFormSubmit() {
  const editId = document.getElementById('editActionId').value;
  const formData = {
    id: editId,
    project: document.getElementById('inputProject').value,
    description: document.getElementById('inputDescription').value,
    owner: document.getElementById('inputOwner').value,
    frequency: document.getElementById('inputFrequency').value,
    type: document.getElementById('inputType').value,
    dueDate: document.getElementById('inputDueDate').value,
    priority: document.getElementById('inputPriority').value,
    status: document.getElementById('inputStatus').value,
    comments: document.getElementById('inputComments').value
  };

  if (!formData.project || !formData.owner || !formData.description) {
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

function collapseActionSections() {
  document.querySelectorAll('#actionForm details.form-section').forEach(d => { d.open = false; });
}

function openModalForCreate() {
  collapseActionSections();
  document.getElementById('editActionId').value = '';
  document.getElementById('inputProject').value = '';
  document.getElementById('inputOwner').value = '';
  document.getElementById('inputDescription').value = '';
  document.getElementById('inputFrequency').value = '';
  document.getElementById('inputType').value = '';
  document.getElementById('inputDueDate').value = '';
  document.getElementById('inputPriority').value = 'Medium';
  document.getElementById('inputStatus').value = 'Not started';
  document.getElementById('inputComments').value = '';
  document.getElementById('modalTitle').textContent = t('modal.newActionTitle');
  document.getElementById('btnSubmitForm').textContent = t('action.createAction');
  document.getElementById('actionModal').classList.add('active');
}

function openModalForEdit(id) {
  const action = rawActionsData.find(a => String(a.id) === String(id));
  if (!action) return;

  collapseActionSections();
  document.getElementById('editActionId').value = action.id;
  document.getElementById('inputProject').value = action.project || '';
  document.getElementById('inputOwner').value = action.owner || '';
  document.getElementById('inputDescription').value = action.description || '';
  document.getElementById('inputFrequency').value = action.frequency || '';
  document.getElementById('inputType').value = action.type || '';
  document.getElementById('inputDueDate').value = action.dueDate || '';
  document.getElementById('inputPriority').value = action.priority || 'Medium';
  document.getElementById('inputStatus').value = action.status || 'Not started';
  document.getElementById('inputComments').value = action.comments || '';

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
// Chaque champ porte d\xE9j\xE0 ses deux libell\xE9s (label/labelEn, description/descriptionEn),
// choisis selon currentLang au rendu \u2014 la valeur d\xE9j\xE0 saisie par l'utilisateur, elle,
// n'est jamais traduite.
function openSettingsModal() {
  var container = document.getElementById('settingsFields');
  var status = document.getElementById('settingsStatus');
  status.textContent = t('common.loading');
  container.innerHTML = '';
  document.getElementById('setupReport').innerHTML = '';
  document.getElementById('legacyReport').innerHTML = '';
  document.getElementById('settingsModal').classList.add('active');

  google.script.run
    .withSuccessHandler(function (fields) {
      google.script.run
        .withSuccessHandler(function (values) {
          container.innerHTML = fields.map(function (f) {
            var value = values[f.key] || '';
            var inputType = f.type === 'number' ? 'number' : 'text';
            var label = (currentLang === 'en' && f.labelEn) ? f.labelEn : f.label;
            var description = (currentLang === 'en' && f.descriptionEn) ? f.descriptionEn : f.description;
            return '<div class="form-group">' +
              '<label>' + escapeHtml(label) + (f.required ? ' *' : '') + '</label>' +
              '<input type="' + inputType + '" class="settings-field" data-key="' + escapeHtml(f.key) + '" value="' + escapeHtml(value) + '">' +
              '<small style="color:var(--text-muted);">' + escapeHtml(description) + '</small>' +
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

/**
 * Cr\xE9e MyAssistant_Data (une fois, jamais destructif \u2014 voir
 * packages/backlog/src/install/index.ts, DECISIONS.md D-020), y recopie les
 * onglets des anciens classeurs, et enregistre directement son ID : pas
 * besoin de cliquer "Enregistrer" apr\xE8s.
 */
function handleInstall() {
  var status = document.getElementById('settingsStatus');
  status.textContent = t('common.loading');

  google.script.run
    .withSuccessHandler(function (r) {
      var copied = r.copied && r.copied.length ? t('install.copied', { list: r.copied.join(', ') }) : t('install.nothingCopied');
      // openSettingsModal() efface settingsStatus \xE0 la fin de son chargement :
      // le compte rendu d'installation passe donc en t\xEAte du rapport de v\xE9rification.
      openSettingsModal();
      handleCheckSetup((r.alreadyConfigured ? t('install.alreadyDone') : t('install.done')) + ' ' + copied);
    })
    .withFailureHandler(function (err) {
      status.textContent = t('common.error') + err.message;
    })
    .api_installBacklog();
}

/** Affiche, onglet par onglet, ce qui est pr\xE9sent, manquant ou incomplet dans MyAssistant_Data. */
function handleCheckSetup(prefix) {
  var report = document.getElementById('setupReport');
  var head = typeof prefix === 'string' && prefix ? '<div>' + escapeHtml(prefix) + '</div>' : '';
  report.textContent = t('common.loading');

  google.script.run
    .withSuccessHandler(function (r) {
      var index = '<div>' + escapeHtml(t(r.indexFeatures ? 'check.indexOn' : 'check.indexOff')) + '</div>';
      if (!r.dataSpreadsheetId) {
        report.innerHTML = head + '<div class="ko">' + escapeHtml(t('check.noData')) + '</div>' + index;
        return;
      }
      var problems = r.sheets.filter(function (s) { return s.status !== 'ok'; });
      var items = r.sheets.map(function (s) {
        var text = s.status === 'ok'
          ? t('check.ok', { sheet: s.sheet, rows: s.rows })
          : s.status === 'missing'
            ? t('check.missing', { sheet: s.sheet })
            : t('check.columns', { sheet: s.sheet, list: s.missingColumns.join(', ') });
        return '<li class="' + (s.status === 'ok' ? 'ok' : 'ko') + '">' + escapeHtml(text) + '</li>';
      }).join('');
      var summary = problems.length ? '' : '<div class="ok">' + escapeHtml(t('check.allOk')) + '</div>';
      report.innerHTML = head + summary + '<ul>' + items + '</ul>' + index;
    })
    .withFailureHandler(function (err) {
      report.textContent = t('common.error') + err.message;
    })
    .api_checkSetup();
}

/** Importe les actions d'un ancien classeur backlog dans MyAssistant_Data (voir service/legacy-import.ts). */
function handleImportLegacy() {
  var source = document.getElementById('legacySource').value.trim();
  var report = document.getElementById('legacyReport');
  if (!source) return;
  report.textContent = t('common.loading');

  google.script.run
    .withSuccessHandler(function (r) {
      report.innerHTML = '<div class="ok">' + escapeHtml(t('legacy.done', { imported: r.imported, sheet: r.sheet, skipped: r.skipped })) + '</div>' +
        '<div>' + escapeHtml(t('legacy.columns', { list: r.recognizedColumns.join(', ') })) + '</div>';
      fetchServerData();
    })
    .withFailureHandler(function (err) {
      report.innerHTML = '<div class="ko">' + escapeHtml(t('common.error') + err.message) + '</div>';
    })
    .api_importLegacyActions(source);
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

// ======================================================================
// D\xE9cisions (ARCHITECTURE.md \xA77, DECISIONS.md D-014)
//
// M\xEAme parti pris que les actions : on charge une fois, on filtre c\xF4t\xE9
// client. \`api_searchDecisions\` existe c\xF4t\xE9 serveur mais n'est pas appel\xE9
// \xE0 chaque frappe \u2014 une table curat\xE9e de quelques centaines de lignes tient
// en m\xE9moire, et un aller-retour par caract\xE8re serait un g\xE2chis de quota.
// ======================================================================

const DECISION_STATUSES = ['candidate', 'confirmed', 'superseded', 'revoked'];
const DECISION_STATUS_LABEL_KEYS = {
  candidate: 'status.candidate',
  confirmed: 'status.confirmed',
  superseded: 'status.superseded',
  revoked: 'status.revoked'
};

let currentMode = 'actions';
let rawDecisionsData = [];
let filteredDecisionsData = [];
let decisionSources = [];
let decisionRefData = { projects: [], labels: [] };

let selectedDecProjects = [];
let selectedDecLabels = [];
let selectedDecStatuses = [];

function decisionStatusLabel(value) {
  return DECISION_STATUS_LABEL_KEYS[value] ? t(DECISION_STATUS_LABEL_KEYS[value]) : value;
}

function switchMode(mode) {
  currentMode = mode;
  document.getElementById('btnModeActions').classList.toggle('active', mode === 'actions');
  document.getElementById('btnModeDecisions').classList.toggle('active', mode === 'decisions');
  document.getElementById('actionsFilters').style.display = mode === 'actions' ? '' : 'none';
  document.getElementById('decisionsFilters').style.display = mode === 'decisions' ? '' : 'none';
  document.getElementById('decisionsView').style.display = mode === 'decisions' ? 'block' : 'none';

  // Les deux vues d'actions sont pilot\xE9es par switchView : en mode
  // d\xE9cisions, on les masque toutes les deux sans toucher \xE0 currentView,
  // pour retrouver la vue choisie en revenant.
  document.getElementById('kanbanView').style.display = mode === 'actions' && currentView === 'kanban' ? 'grid' : 'none';
  document.getElementById('tableView').style.display = mode === 'actions' && currentView === 'table' ? 'block' : 'none';

  if (mode === 'decisions' && !rawDecisionsData.length) fetchDecisionsData();
}

function fetchDecisionsData() {
  showToast(t('toast.loadingData'));
  google.script.run
    .withSuccessHandler(data => {
      rawDecisionsData = data;
      populateDecisionDropdowns();
      applyDecisionFilters();
      showToast(t('toast.dataUpToDate'));
    })
    .withFailureHandler(err => showToast(t('toast.loadError') + err.message, true))
    .api_getDecisionsData();

  google.script.run
    .withSuccessHandler(data => { decisionSources = data; renderWorklist(); })
    .withFailureHandler(() => { decisionSources = []; renderWorklist(); })
    .api_getDecisionSources();

  google.script.run
    .withSuccessHandler(data => { decisionRefData = data; populateDecisionDropdowns(); })
    .withFailureHandler(() => {})
    .api_getDecisionRefData();
}

function populateDecisionDropdowns() {
  // Les projets et labels viennent du r\xE9f\xE9rentiel, PAS des d\xE9cisions
  // existantes : on doit pouvoir filtrer sur un label qu'aucune d\xE9cision ne
  // porte encore (r\xE9sultat vide, mais question l\xE9gitime).
  fillCheckboxMenu('decProjectMenu', decisionRefData.projects.map(p => p.code), onDecProjectChange);
  fillCheckboxMenu('decLabelMenu', decisionRefData.labels.map(l => l.code), onDecLabelChange);
  fillCheckboxMenu('decStatusMenu', DECISION_STATUSES, onDecStatusChange, decisionStatusLabel);
}

function fillCheckboxMenu(menuId, values, onChange, labelFn) {
  const menu = document.getElementById(menuId);
  if (!menu) return;
  const previously = Array.prototype.slice
    .call(menu.querySelectorAll('input:checked'))
    .map(cb => cb.value);
  menu.innerHTML = '';
  values.forEach(value => {
    const item = document.createElement('label');
    item.className = 'dropdown-item';
    item.innerHTML = \`<input type="checkbox" value="\${escapeHtml(value)}" \${previously.indexOf(value) !== -1 ? 'checked' : ''}> \${escapeHtml(labelFn ? labelFn(value) : value)}\`;
    item.querySelector('input').addEventListener('change', onChange);
    menu.appendChild(item);
  });
  onChange();
}

function onDecProjectChange() {
  const boxes = document.querySelectorAll('#decProjectMenu input:checked');
  selectedDecProjects = Array.prototype.slice.call(boxes).map(cb => cb.value);
  updateLabel('decProjectBtnLabel', selectedDecProjects, boxes, t('filter.all'));
  applyDecisionFilters();
}

function onDecLabelChange() {
  const boxes = document.querySelectorAll('#decLabelMenu input:checked');
  selectedDecLabels = Array.prototype.slice.call(boxes).map(cb => cb.value);
  updateLabel('decLabelBtnLabel', selectedDecLabels, boxes, t('filter.all'));
  applyDecisionFilters();
}

function onDecStatusChange() {
  const boxes = document.querySelectorAll('#decStatusMenu input:checked');
  selectedDecStatuses = Array.prototype.slice.call(boxes).map(cb => cb.value);
  updateLabel('decStatusBtnLabel', selectedDecStatuses, boxes, t('filter.all'), decisionStatusLabel);
  applyDecisionFilters();
}

/**
 * Miroir client de \`matchesDecisionQuery\` (service/decisions.ts) : les
 * labels se combinent en ET \u2014 \xAB projet X ET sujet Y \xBB \u2014, pas en OU. C'est
 * ce qui rend la question \xAB les d\xE9cisions de ce projet sur ce sujet \xBB
 * exprimable sans index.
 */
/**
 * Miroir de \`normalize()\` dans service/decisions.ts. Le filtrage se faisant
 * ici et pas sur le serveur, sans cette table la recherche de l'\xE9cran serait
 * sensible aux accents alors que celle de l'API ne l'est pas \u2014 \xAB geometrique \xBB
 * ne trouverait pas \xAB g\xE9om\xE9trique \xBB.
 */
const ACCENTED = '\xE0\xE2\xE4\xE7\xE9\xE8\xEA\xEB\xEE\xEF\xF4\xF6\xF9\xFB\xFC\xFF';
const UNACCENTED = 'aaaceeeeiioouuuy';

function foldAccents(value) {
  const lower = String(value || '').toLowerCase();
  let out = '';
  for (let i = 0; i < lower.length; i++) {
    const index = ACCENTED.indexOf(lower.charAt(i));
    out += index === -1 ? lower.charAt(i) : UNACCENTED.charAt(index);
  }
  return out;
}

function applyDecisionFilters() {
  const search = foldAccents(document.getElementById('decFilterSearch').value);

  filteredDecisionsData = rawDecisionsData.filter(d => {
    const labels = d.labels || [];
    const matchProject = selectedDecProjects.length === 0 ||
      selectedDecProjects.indexOf(d.projetPrincipal) !== -1 ||
      selectedDecProjects.some(code => labels.indexOf(code) !== -1);
    const matchLabels = selectedDecLabels.length === 0 ||
      selectedDecLabels.every(code => labels.indexOf(code) !== -1);
    const matchStatus = selectedDecStatuses.length === 0 || selectedDecStatuses.indexOf(d.statut) !== -1;
    const matchSearch = !search ||
      [d.id, d.objet, d.decision, d.motif, d.alternativesEcartees]
        .some(field => field && foldAccents(field).indexOf(search) !== -1);

    return matchProject && matchLabels && matchStatus && matchSearch;
  });

  renderDecisions();
}

function renderDecisions() {
  const tbody = document.getElementById('decisionsTableBody');
  tbody.innerHTML = '';

  filteredDecisionsData.forEach(d => {
    const tr = document.createElement('tr');
    tr.innerHTML = \`
      <td><strong>\${escapeHtml(d.id)}</strong></td>
      <td>\${escapeHtml(d.objet)}</td>
      <td>\${escapeHtml(d.decision)}</td>
      <td>\${escapeHtml(d.projetPrincipal || '-')}</td>
      <td>\${(d.labels || []).map(c => \`<span class="tag tag-nature">\${escapeHtml(c)}</span>\`).join(' ') || '-'}</td>
      <td>\${(d.evidence || []).length || '-'}</td>
      <td>\${escapeHtml(d.dateEffet || '-')}</td>
      <td><span class="badge dec-\${escapeHtml(d.statut)}">\${escapeHtml(decisionStatusLabel(d.statut))}</span></td>
      <td><button class="btn-edit-row" style="cursor:pointer; border:none; background:none;">\u{1F50D}</button></td>
    \`;
    tr.querySelector('.btn-edit-row').addEventListener('click', () => openDecisionModalForEdit(d.id));
    tbody.appendChild(tr);
  });
}

function renderWorklist() {
  const container = document.getElementById('worklistItems');
  document.getElementById('worklistCount').textContent = decisionSources.length;
  container.innerHTML = '';

  if (!decisionSources.length) {
    container.innerHTML = \`<div class="worklist-empty">\${escapeHtml(t('worklist.empty'))}</div>\`;
    return;
  }

  decisionSources.forEach(source => {
    const row = document.createElement('div');
    row.className = 'worklist-item';
    row.innerHTML = \`
      <strong>\${escapeHtml(source.id)}</strong>
      <span class="worklist-subject">\${escapeHtml(source.subject || '')}</span>
      <span class="tag tag-freq">\${escapeHtml(source.projectCode || '-')}</span>
      <span>\${escapeHtml(source.lastMessageDate || '')}</span>
      <button class="btn-primary btn-promote">\${escapeHtml(t('worklist.promote'))}</button>
    \`;
    row.querySelector('.btn-promote').addEventListener('click', () => openDecisionModalForCreate(source.id, source));
    container.appendChild(row);
  });
}

// ----------------------------------------------------------------------
// Modal d\xE9cision. Les gardes serveur (immuabilit\xE9, label obligatoire \xE0 la
// confirmation, transitions) restent la seule autorit\xE9 \u2014 l'UI se contente
// de ne pas proposer ce qui sera refus\xE9, et d'afficher le motif quand \xE7a
// l'est quand m\xEAme.
// ----------------------------------------------------------------------

const DECISION_FIELD_IDS = [
  'inputObjet', 'inputDecision', 'inputMotif', 'inputAlternatives',
  'inputProjetPrincipal', 'inputDecideurs', 'inputDateDecision',
  'inputDateEffet', 'inputDateRevue', 'inputConfidentiality'
];

function renderLabelPicker(selected) {
  const picker = document.getElementById('decisionLabelPicker');
  picker.innerHTML = '';
  const chosen = selected || [];
  decisionRefData.labels.forEach(label => {
    const item = document.createElement('label');
    item.innerHTML = \`<input type="checkbox" value="\${escapeHtml(label.code)}" \${chosen.indexOf(label.code) !== -1 ? 'checked' : ''}> \${escapeHtml(label.code)}\`;
    picker.appendChild(item);
  });
}

function selectedDecisionLabels() {
  return Array.prototype.slice
    .call(document.querySelectorAll('#decisionLabelPicker input:checked'))
    .map(cb => cb.value);
}

function renderEvidence(evidence) {
  const list = document.getElementById('decisionEvidenceList');
  list.innerHTML = '';
  if (!evidence || !evidence.length) {
    list.innerHTML = \`<div class="worklist-empty">\${escapeHtml(t('toast.noEvidence'))}</div>\`;
    return;
  }
  evidence.forEach(link => {
    const row = document.createElement('div');
    row.className = 'evidence-item';
    row.innerHTML = \`<span class="evidence-relation">\${escapeHtml(link.relation)}</span><strong>\${escapeHtml(link.id)}</strong>\`;
    list.appendChild(row);
  });
}

function setDecisionFormReadonly(readonly) {
  DECISION_FIELD_IDS.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.disabled = readonly;
  });
  document.querySelectorAll('#decisionLabelPicker input').forEach(cb => { cb.disabled = readonly; });
  document.getElementById('decisionFrozenBanner').style.display = readonly ? 'block' : 'none';
  document.getElementById('btnSaveDecision').style.display = readonly ? 'none' : '';
}

function openDecisionModalForCreate(sourceId, source) {
  document.getElementById('decisionModalTitle').textContent = t('decision.newTitle');
  document.getElementById('editDecisionId').value = '';
  document.getElementById('decisionSourceId').value = sourceId || '';
  document.getElementById('supersedesId').value = '';
  document.getElementById('decisionStatus').textContent = sourceId ? t('decision.fromSource', { id: sourceId }) : '';

  DECISION_FIELD_IDS.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = id === 'inputConfidentiality' ? 'restricted' : '';
  });

  // Pr\xE9-remplissage depuis le fil : le sujet du mail est un point de d\xE9part
  // pour l'objet, jamais la d\xE9cision elle-m\xEAme \u2014 la reformulation est le
  // geste qui a de la valeur, on ne peut pas la deviner.
  if (source) {
    document.getElementById('inputObjet').value = source.subject || '';
    document.getElementById('inputProjetPrincipal').value = source.projectCode || '';
  }

  renderLabelPicker(source ? source.labels : []);
  renderEvidence([]);
  setDecisionFormReadonly(false);
  ['btnConfirmDecision', 'btnRevokeDecision', 'btnSupersedeDecision'].forEach(id => {
    document.getElementById(id).style.display = 'none';
  });
  document.getElementById('decisionModal').classList.add('active');
}

function openDecisionModalForEdit(id) {
  const d = rawDecisionsData.find(x => x.id === id);
  if (!d) return;

  document.getElementById('decisionModalTitle').textContent = t('decision.editTitle', { id: d.id });
  document.getElementById('editDecisionId').value = d.id;
  document.getElementById('decisionSourceId').value = '';
  document.getElementById('decisionStatus').textContent = '';

  document.getElementById('inputObjet').value = d.objet || '';
  document.getElementById('inputDecision').value = d.decision || '';
  document.getElementById('inputMotif').value = d.motif || '';
  document.getElementById('inputAlternatives').value = d.alternativesEcartees || '';
  document.getElementById('inputProjetPrincipal').value = d.projetPrincipal || '';
  document.getElementById('inputDecideurs').value = (d.decideurs || []).join(', ');
  document.getElementById('inputDateDecision').value = d.dateDecision || '';
  document.getElementById('inputDateEffet').value = d.dateEffet || '';
  document.getElementById('inputDateRevue').value = d.dateRevue || '';
  document.getElementById('inputConfidentiality').value = d.confidentiality || 'restricted';

  renderLabelPicker(d.labels);
  renderEvidence(d.evidence);

  const frozen = d.statut !== 'candidate';
  setDecisionFormReadonly(frozen);
  document.getElementById('btnConfirmDecision').style.display = d.statut === 'candidate' ? '' : 'none';
  document.getElementById('btnRevokeDecision').style.display = d.statut === 'candidate' || d.statut === 'confirmed' ? '' : 'none';
  document.getElementById('btnSupersedeDecision').style.display = d.statut === 'confirmed' ? '' : 'none';

  document.getElementById('decisionModal').classList.add('active');
}

function closeDecisionModal() {
  // \`.active\`, pas \`style.display\` : l'overlay est d\xE9j\xE0 \`display:flex\` en
  // permanence et ne se r\xE9v\xE8le que par opacity/pointer-events (styles.css).
  // Le piloter par display le laisse transparent et incliquable.
  document.getElementById('decisionModal').classList.remove('active');
}

function decisionInputFromForm() {
  return {
    objet: document.getElementById('inputObjet').value.trim(),
    decision: document.getElementById('inputDecision').value.trim(),
    motif: document.getElementById('inputMotif').value.trim(),
    alternativesEcartees: document.getElementById('inputAlternatives').value.trim(),
    projetPrincipal: document.getElementById('inputProjetPrincipal').value.trim(),
    decideurs: document.getElementById('inputDecideurs').value.split(',').map(v => v.trim()).filter(Boolean),
    dateDecision: document.getElementById('inputDateDecision').value.trim(),
    dateEffet: document.getElementById('inputDateEffet').value.trim(),
    dateRevue: document.getElementById('inputDateRevue').value.trim(),
    confidentiality: document.getElementById('inputConfidentiality').value,
    labels: selectedDecisionLabels()
  };
}

function decisionFailure(err) {
  document.getElementById('decisionStatus').textContent = t('common.error') + err.message;
  showToast(err.message, true);
}

function handleDecisionSubmit() {
  const id = document.getElementById('editDecisionId').value;
  const sourceId = document.getElementById('decisionSourceId').value;
  const input = decisionInputFromForm();

  if (!input.objet || !input.decision) {
    showToast(t('common.error') + t('form.objet') + ' / ' + t('form.decision'), true);
    return;
  }
  document.getElementById('decisionStatus').textContent = t('common.saving');

  if (!id) {
    // Remplacement : \`supersedeDecision\` cr\xE9e le candidat ET pose l'ar\xEAte
    // \`supersedes\`. Passer par \`createDecisionCandidate\` produirait une
    // d\xE9cision orpheline, sans lien vers celle qu'elle corrige.
    const supersedes = document.getElementById('supersedesId').value;
    const runner = google.script.run
      .withSuccessHandler(created => {
        // Le lien de preuve est pos\xE9 APR\xC8S la cr\xE9ation : la d\xE9cision doit
        // exister pour \xEAtre la source de l'ar\xEAte.
        if (sourceId) {
          google.script.run
            .withSuccessHandler(() => afterDecisionWrite(t('decision.saved', { id: created.id })))
            .withFailureHandler(decisionFailure)
            .api_linkDecisionEvidence(created.id, sourceId, 'derived_from');
        } else {
          afterDecisionWrite(t('decision.saved', { id: created.id }));
        }
      })
      .withFailureHandler(decisionFailure);

    if (supersedes) runner.api_supersedeDecision(supersedes, input);
    else runner.api_createDecisionCandidate(input);
    return;
  }

  const labels = input.labels;
  delete input.labels;
  google.script.run
    .withSuccessHandler(() => {
      google.script.run
        .withSuccessHandler(() => afterDecisionWrite(t('decision.saved', { id })))
        .withFailureHandler(decisionFailure)
        .api_setDecisionLabels(id, labels);
    })
    .withFailureHandler(decisionFailure)
    .api_updateDecision(id, input);
}

function handleConfirmDecision() {
  const id = document.getElementById('editDecisionId').value;
  if (!id) return;
  if (!selectedDecisionLabels().length) {
    // Le serveur refuserait de toute fa\xE7on (D-014) \u2014 autant le dire avant
    // l'aller-retour, avec le motif plut\xF4t qu'un message d'erreur brut.
    showToast(t('decision.confirmNeedsLabel'), true);
    return;
  }
  document.getElementById('decisionStatus').textContent = t('common.saving');
  google.script.run
    .withSuccessHandler(() => afterDecisionWrite(t('decision.confirmed', { id })))
    .withFailureHandler(decisionFailure)
    .api_confirmDecision(id);
}

function handleRevokeDecision() {
  const id = document.getElementById('editDecisionId').value;
  if (!id) return;
  document.getElementById('decisionStatus').textContent = t('common.saving');
  google.script.run
    .withSuccessHandler(() => afterDecisionWrite(t('decision.revoked', { id })))
    .withFailureHandler(decisionFailure)
    .api_revokeDecision(id);
}

/**
 * Remplacer = ouvrir un formulaire vierge pr\xE9-rempli depuis l'ancienne, que
 * l'utilisateur corrige. L'ancienne ne bascule en \`superseded\` qu'\xE0 la
 * confirmation de la nouvelle : tant que la rempla\xE7ante est candidate,
 * c'est l'ancienne qui fait foi.
 */
function handleSupersedeDecision() {
  const id = document.getElementById('editDecisionId').value;
  const previous = rawDecisionsData.find(x => x.id === id);
  if (!previous) return;

  closeDecisionModal();
  openDecisionModalForCreate('', {
    subject: previous.objet,
    projectCode: previous.projetPrincipal,
    labels: previous.labels
  });
  document.getElementById('inputDecision').value = previous.decision || '';
  document.getElementById('inputMotif').value = previous.motif || '';
  document.getElementById('supersedesId').value = id;
  document.getElementById('decisionStatus').textContent = t('decision.supersedePrompt', { id });
}

function afterDecisionWrite(message) {
  document.getElementById('supersedesId').value = '';
  closeDecisionModal();
  showToast(message);
  rawDecisionsData = [];
  fetchDecisionsData();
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
    updateActionStatus(id, newStatus) {
      return updateActionStatus(id, newStatus);
    },
    // --- DECISIONS (§7, D-014) — backlog est le seul écrivain -----------------
    getDecisionsData() {
      return listDecisions();
    },
    /** Recherche déterministe par facettes + texte, sans IA ni index (§6.5). */
    searchDecisions(query) {
      return searchDecisions(query);
    },
    createDecisionCandidate(input) {
      return createDecisionCandidate(input);
    },
    updateDecision(id, patch) {
      return updateDecision(id, patch);
    },
    confirmDecision(id) {
      return confirmDecision(id);
    },
    supersedeDecision(supersededId, input) {
      return supersedeDecision(supersededId, input);
    },
    revokeDecision(id) {
      return revokeDecision(id);
    },
    linkDecisionEvidence(id, targetId, relation) {
      return linkDecisionEvidence(id, targetId, relation);
    },
    setDecisionLabels(id, labelCodes) {
      return setDecisionLabels(id, labelCodes);
    },
    /** File de travail : les fils promus `permanent` sans décision rattachée (§5.2.1). */
    getDecisionSources() {
      return listDecisionSources();
    },
    getDecisionRefData() {
      return listDecisionRefData();
    },
    getRaidData() {
      return listRaid();
    },
    createRaid(input) {
      return createRaid(input);
    },
    updateRaid(id, patch) {
      return updateRaid(id, patch);
    },
    /**
     * Réglages réduits à l'essentiel (D-020) : l'ID MyAssistant_Data et
     * l'e-mail d'alerte. Les anciens IDs (référentiel, index, backlog) ne
     * sont plus affichés mais restent en place : l'installation s'en sert
     * comme source de recopie, et l'Index garde actives les fonctions
     * alimentées par rag.
     */
    getConfigFields() {
      const visible = ["DATA_SPREADSHEET_ID", "NOTIFY_EMAIL"];
      return CONFIG_FIELDS.filter((f) => visible.indexOf(f.key) !== -1);
    },
    getConfigValues() {
      return getConfigValues();
    },
    setConfigValues(values) {
      setConfigValues(values);
      return getConfigValues();
    },
    installBacklog() {
      return installBacklog();
    },
    /** « Vérifier l'installation » : onglets présents, manquants ou incomplets dans MyAssistant_Data (D-020). */
    checkSetup() {
      return checkBacklogSetup();
    },
    /** Importe les actions d'un ancien classeur backlog (URL ou ID collé) dans ACTIONS — idempotent, source jamais modifiée. */
    importLegacyActions(urlOrId) {
      const id = parseDriveFileId(urlOrId);
      if (!id) throw new Error(`Impossible de lire un ID de classeur dans \xAB ${urlOrId} \xBB.`);
      return importLegacyActions(id);
    }
  };
  return __toCommonJS(main_exports);
})();
function doGet(e) { return App.doGet(e); }
function onSyncMeetingNotes() { return App.onSyncMeetingNotes(); }
function api_getActionsData() { return App.api.getActionsData(); }
function api_createAction(p) { return App.api.createAction(p); }
function api_updateAction(p) { return App.api.updateAction(p); }
function api_updateActionStatus(id, status) { return App.api.updateActionStatus(id, status); }
function api_getDecisionsData() { return App.api.getDecisionsData(); }
function api_searchDecisions(q) { return App.api.searchDecisions(q); }
function api_createDecisionCandidate(input) { return App.api.createDecisionCandidate(input); }
function api_updateDecision(id, patch) { return App.api.updateDecision(id, patch); }
function api_confirmDecision(id) { return App.api.confirmDecision(id); }
function api_supersedeDecision(id, input) { return App.api.supersedeDecision(id, input); }
function api_revokeDecision(id) { return App.api.revokeDecision(id); }
function api_linkDecisionEvidence(id, targetId, relation) { return App.api.linkDecisionEvidence(id, targetId, relation); }
function api_setDecisionLabels(id, codes) { return App.api.setDecisionLabels(id, codes); }
function api_getDecisionSources() { return App.api.getDecisionSources(); }
function api_getDecisionRefData() { return App.api.getDecisionRefData(); }
function api_getRaidData() { return App.api.getRaidData(); }
function api_createRaid(input) { return App.api.createRaid(input); }
function api_updateRaid(id, patch) { return App.api.updateRaid(id, patch); }
function api_getConfigFields() { return App.api.getConfigFields(); }
function api_getConfigValues() { return App.api.getConfigValues(); }
function api_setConfigValues(values) { return App.api.setConfigValues(values); }
function api_installBacklog() { return App.api.installBacklog(); }
function api_checkSetup() { return App.api.checkSetup(); }
function api_importLegacyActions(urlOrId) { return App.api.importLegacyActions(urlOrId); }
function version() { return BUILD_INFO; }
