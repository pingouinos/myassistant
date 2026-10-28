/**
 * ⚠️ CODE GÉNÉRÉ — NE PAS MODIFIER DANS L'ÉDITEUR APPS SCRIPT
 * Source : github.com/pingouinos/myassistant (packages/rag)
 * Build   : 6b852c7 — 2026-10-28T13:52:23.106Z
 */
var BUILD_INFO = { sha: '6b852c7', date: '2026-10-28T13:52:23.106Z' };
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

  // ../core/src/errors/index.ts
  var AppError = class extends Error {
    constructor(message) {
      super(message);
      this.name = this.constructor.name;
    }
  };
  var ConfigError = class extends AppError {
  };
  var SchemaError = class extends AppError {
  };
  var LockTimeoutError = class extends AppError {
  };
  var ExtractionError = class extends AppError {
  };
  var ReferentielError = class extends AppError {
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
    { key: "DATA_SPREADSHEET_ID", label: "MyAssistant_Data \u2014 ID du classeur", labelEn: "MyAssistant_Data \u2014 Workbook ID", description: "Le seul classeur de backlog : projets, actions, d\xE9cisions. Rempli par le bouton Installation de backlog. Dans planner : renseign\xE9, chaque t\xE2che montre les actions qui lui sont reli\xE9es.", descriptionEn: "backlog's only workbook: projects, actions, decisions. Filled by backlog's Install button. In planner: when set, each task shows the actions linked to it.", required: false, type: "string", modules: ["backlog", "planner"], section: "general" },
    { key: "PLANNING_SPREADSHEET_IDS", label: "Plannings \u2014 classeurs (IDs ou URLs)", labelEn: "Plannings \u2014 workbooks (IDs or URLs)", description: "Classeurs planner dont les t\xE2ches peuvent \xEAtre reli\xE9es aux actions, s\xE9par\xE9s par des virgules. Vide : pas de lien action \u2194 t\xE2che.", descriptionEn: "planner workbooks whose tasks can be linked to actions, comma-separated. Empty: no action \u2194 task link.", required: false, type: "stringList", modules: ["backlog"], section: "general" },
    { key: "REFERENTIEL_SPREADSHEET_ID", label: "R\xE9f\xE9rentiel \u2014 ID du classeur", labelEn: "Referentiel \u2014 Workbook ID", description: "Classeur MyAssistant_Reference partag\xE9 \u2014 config curat\xE9e \xE0 la main (voir scripts/seed-referentiel.mjs). Laisser vide pour le retrouver automatiquement (config partag\xE9e).", descriptionEn: "Shared MyAssistant_Reference workbook \u2014 hand-curated config (see scripts/seed-referentiel.mjs). Leave empty to auto-discover (shared config).", required: false, type: "string", modules: ["rag", "backlog", "planner"], section: "general" },
    { key: "INDEX_SPREADSHEET_ID", label: "Index \u2014 ID du classeur", labelEn: "Index \u2014 Workbook ID", description: "Classeur MyAssistant_Index partag\xE9 \u2014 registres g\xE9n\xE9r\xE9s par les scans (DOCUMENTS, MEETINGS, THREADS, EMAILS, LINKS), distinct du r\xE9f\xE9rentiel. Laisser vide pour le retrouver automatiquement.", descriptionEn: "Shared MyAssistant_Index workbook \u2014 scan-generated registries (DOCUMENTS, MEETINGS, THREADS, EMAILS, LINKS), distinct from the referentiel. Leave empty to auto-discover.", required: false, type: "string", modules: ["rag"], section: "general" },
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
    { key: "NOTIFY_EMAIL", label: "E-mail d'alerte", labelEn: "Alert email", description: "Destinataire du mail r\xE9capitulatif en cas de trigger en \xE9chec.", descriptionEn: "Recipient of the summary email when a trigger fails.", required: true, type: "email", modules: ["rag", "planner"], section: "general" }
  ];
  var cached = null;
  function spreadsheetIdList_(raw) {
    return raw.split(/[\s,;]+/).map((s) => {
      const m = /\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/.exec(s);
      return m ? m[1] : s.trim();
    }).filter(Boolean);
  }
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
      planningSpreadsheetIds: spreadsheetIdList_(get("PLANNING_SPREADSHEET_IDS") || ""),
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
    return Object.values(schema).filter((f) => !f.optional).map((f) => f.column);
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
  function ensureColumnListValidation(spreadsheetId, sheetName, headerName, allowedValues, helpText) {
    if (!allowedValues.length) throw new ValidationError(`No allowed values configured for ${sheetName}.${headerName}.`);
    const sheet = SpreadsheetApp.openById(spreadsheetId).getSheetByName(sheetName);
    if (!sheet) throw new SchemaError(`Sheet "${sheetName}" not found.`);
    const lastColumn = sheet.getLastColumn();
    if (lastColumn === 0) throw new SchemaError(`Sheet "${sheetName}" has no headers.`);
    const headers = sheet.getRange(1, 1, 1, lastColumn).getValues()[0].map((value) => String(value).trim());
    const columnIndex = headers.indexOf(headerName);
    if (columnIndex === -1) throw new SchemaError(`Column "${headerName}" not found in sheet "${sheetName}".`);
    let builder = SpreadsheetApp.newDataValidation().requireValueInList([...allowedValues], true).setAllowInvalid(false);
    if (helpText) builder = builder.setHelpText(helpText);
    const dataRowCount = Math.max(sheet.getMaxRows() - 1, 1);
    sheet.getRange(2, columnIndex + 1, dataRowCount, 1).setDataValidation(builder.build());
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
      /** Une instance vit le temps d'un appel : l'onglet n'est ouvert qu'une fois (chaque openById coûte un aller-retour). */
      this.sheetCache = null;
    }
    getSheet() {
      if (this.sheetCache) return this.sheetCache;
      if (!this.spreadsheetId) throw new SchemaError(`No workbook configured for sheet "${this.sheetName}" \u2014 check this module's Settings.`);
      const ss = SpreadsheetApp.openById(this.spreadsheetId);
      const sheet = ss.getSheetByName(this.sheetName);
      if (!sheet) throw new SchemaError(`Sheet "${this.sheetName}" not found in workbook "${ss.getName()}" (${this.spreadsheetId}).`);
      this.sheetCache = sheet;
      return sheet;
    }
    getColumnMap(sheet) {
      if (this.columnMapCache) return this.columnMapCache;
      const lastCol = sheet.getLastColumn();
      if (lastCol === 0) throw new SchemaError(`Sheet "${this.sheetName}" has no header row.`);
      const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map((h) => String(h || "").trim());
      const lowerHeaders = headers.map((h) => h.toLowerCase());
      const claimed = /* @__PURE__ */ new Set();
      const created = [];
      const map = {};
      Object.keys(this.schema).forEach((field) => {
        const fieldSchema = this.schema[field];
        let index = headers.indexOf(fieldSchema.column);
        if (index === -1 && fieldSchema.aliases) {
          index = lowerHeaders.findIndex((h, i) => !claimed.has(i) && fieldSchema.aliases.some((a) => a.toLowerCase() === h));
        }
        if (index === -1 && fieldSchema.autoCreate) {
          index = lastCol + created.length;
          created.push(fieldSchema.column);
        }
        if (index === -1 && fieldSchema.optional) return;
        if (index === -1) {
          throw new SchemaError(
            `Column "${fieldSchema.column}" (field "${field}") not found in sheet "${this.sheetName}". Headers: ${headers.join(", ")}`
          );
        }
        claimed.add(index);
        map[field] = { column: fieldSchema.column, index, type: fieldSchema.type };
      });
      if (created.length) sheet.getRange(1, lastCol + 1, 1, created.length).setValues([created]);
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
    /**
     * Attribue un id (et createdAt/updatedAt/status s'ils sont vides) aux lignes
     * saisies à la main dans la feuille, qui comportent des données mais pas
     * d'id — `findAll` les ignore sinon, silencieusement. Une seule écriture ;
     * retourne le nombre de lignes complétées.
     */
    backfillMissingIds() {
      return this.readBackfilled().filled;
    }
    /** `findAll` après `backfillMissingIds`, en une seule lecture. */
    findAllBackfilled(includeDeleted = false) {
      const { values, map } = this.readBackfilled();
      if (!map) return [];
      const idIndex = map["id"].index;
      const entities = values.filter((row) => row[idIndex] !== "" && row[idIndex] !== null).map((row) => this.rowToEntity(row, map));
      return includeDeleted ? entities : entities.filter((e) => e.status !== "deleted");
    }
    readBackfilled() {
      if (!this.idGenerator) throw new SchemaError(`No id generator configured for sheet "${this.sheetName}".`);
      const sheet = this.getSheet();
      const map = this.getColumnMap(sheet);
      const lastRow = sheet.getLastRow();
      if (lastRow < 2) return { values: [], map, filled: 0 };
      const columnCount = sheet.getLastColumn();
      const idIndex = map["id"].index;
      const values = sheet.getRange(2, 1, lastRow - 1, columnCount).getValues();
      const now = (/* @__PURE__ */ new Date()).toISOString();
      let filled = 0;
      values.forEach((row) => {
        var _a;
        const hasId = row[idIndex] !== "" && row[idIndex] !== null;
        const hasContent = row.some((cell) => String(cell != null ? cell : "").trim() !== "");
        if (hasId || !hasContent) return;
        const patch = { id: this.idGenerator() };
        ["createdAt", "updatedAt"].forEach((f) => {
          var _a2;
          if (map[f] && String((_a2 = row[map[f].index]) != null ? _a2 : "") === "") patch[f] = now;
        });
        if (map["status"] && String((_a = row[map["status"].index]) != null ? _a : "") === "") patch["status"] = "active";
        Object.keys(patch).forEach((f) => {
          row[map[f].index] = serializeValue(patch[f], map[f].type);
        });
        filled++;
      });
      if (filled > 0) sheet.getRange(2, 1, values.length, columnCount).setValues(values);
      return { values, map, filled };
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
      const [updated] = this.updateMany([{ id, ...patch }]);
      if (!updated) throw new SchemaError(`Entity "${id}" not found after update in sheet "${this.sheetName}".`);
      return updated;
    }
    /** Calcule la plage minimale englobante des lignes touchées, une seule lecture + une seule écriture. */
    updateMany(patches) {
      var _a;
      if (patches.length === 0) return [];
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
      return patches.map((patch) => this.rowToEntity(allValues[localIndexById[patch.id]], map));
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
  function entityLabelsPartitionSheets() {
    return MODULE_WRITERS.map((writer) => [entityLabelsSheetName(writer), ENTITY_LABELS_SCHEMA]);
  }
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
  function validatedProjectAuthorizationCodes(rows, knownProjectCodes) {
    const known = new Set(knownProjectCodes);
    const assigned = dedupe(rows.filter(
      (row) => row.status === "active" && row.origin === "source_authorization" && row.validationStatus === "validated" && row.disposition === "include"
    ).map((row) => row.labelCode.trim()).filter(Boolean));
    if (!assigned.length || assigned.some((code) => !known.has(code))) return [];
    return assigned;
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
  function isProjectAutomationEnabled(value) {
    return isValidProjectStatus(value) && value === "in_progress";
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
  var CHUNKS_SHEET_NAME = "CHUNKS";
  var CHUNKS_SCHEMA = {
    id: { column: "id", type: "string" },
    sourceId: { column: "sourceId", type: "string" },
    stableKey: { column: "stableKey", type: "string" },
    ordinal: { column: "ordinal", type: "number" },
    anchor: { column: "anchor", type: "string" },
    currentRevisionId: { column: "currentRevisionId", type: "string" },
    contentFileId: { column: "contentFileId", type: "string" },
    contentKey: { column: "contentKey", type: "string" },
    contentHash: { column: "contentHash", type: "string" },
    classificationRulesHash: { column: "classificationRulesHash", type: "string" },
    summary: { column: "summary", type: "string" },
    synthese: { column: "synthese", type: "string" },
    injectionLevelOverride: { column: "injectionLevelOverride", type: "string" },
    tokensIntegral: { column: "tokensIntegral", type: "number" },
    tokensSynthese: { column: "tokensSynthese", type: "number" },
    chunkStatus: { column: "chunkStatus", type: "string" },
    createdAt: { column: "createdAt", type: "date" },
    updatedAt: { column: "updatedAt", type: "date" },
    status: { column: "status", type: "string" }
  };
  var CHUNK_REVISIONS_SHEET_NAME = "CHUNK_REVISIONS";
  var CHUNK_REVISIONS_SCHEMA = {
    id: { column: "id", type: "string" },
    chunkId: { column: "chunkId", type: "string" },
    sourceId: { column: "sourceId", type: "string" },
    contentHash: { column: "contentHash", type: "string" },
    contentFileId: { column: "contentFileId", type: "string" },
    contentKey: { column: "contentKey", type: "string" },
    anchor: { column: "anchor", type: "string" },
    createdAt: { column: "createdAt", type: "date" },
    updatedAt: { column: "updatedAt", type: "date" },
    status: { column: "status", type: "string" }
  };
  var MEETINGS_SHEET_NAME = "MEETINGS";
  var MEETINGS_SCHEMA = {
    id: { column: "id", type: "string" },
    docId: { column: "docId", type: "string" },
    series: { column: "series", type: "string" },
    date: { column: "date", type: "string" },
    participants: { column: "participants", type: "stringArray" },
    projectCode: { column: "projectCode", type: "string" },
    eventId: { column: "eventId", type: "string" },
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
  var EMAILS_SHEET_NAME = "EMAILS";
  var EMAILS_SCHEMA = {
    id: { column: "id", type: "string" },
    threadId: { column: "threadId", type: "string" },
    gmailMessageId: { column: "gmailMessageId", type: "string" },
    sender: { column: "sender", type: "string" },
    date: { column: "date", type: "string" },
    hasAttachments: { column: "hasAttachments", type: "boolean" },
    extractionDate: { column: "extractionDate", type: "string" },
    createdAt: { column: "createdAt", type: "date" },
    updatedAt: { column: "updatedAt", type: "date" },
    status: { column: "status", type: "string" }
  };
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
    projetLabelId: { column: "projetLabelId", type: "string", autoCreate: true },
    confidentiality: { column: "confidentiality", type: "string" },
    createdAt: { column: "createdAt", type: "date" },
    updatedAt: { column: "updatedAt", type: "date" },
    status: { column: "status", type: "string" }
  };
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
  var REFERENTIEL_WORKBOOK_TITLE = "MyAssistant_Reference";
  var INDEX_WORKBOOK_TITLE2 = "MyAssistant_Index";
  var REFERENTIEL_SHEET_SCHEMAS = [
    [PROJECTS_SHEET_NAME, PROJECTS_SCHEMA],
    [LABELS_SHEET_NAME, LABELS_SCHEMA],
    [SOFTWARE_SHEET_NAME, SOFTWARE_SCHEMA],
    [PEOPLE_SHEET_NAME, PEOPLE_SCHEMA],
    [STATUSES_SHEET_NAME, STATUSES_SCHEMA],
    [DOC_TYPES_SHEET_NAME, DOC_TYPES_SCHEMA],
    [CLASSIFICATION_RULES_SHEET_NAME, CLASSIFICATION_RULES_SCHEMA],
    [CLEANING_RULES_SHEET_NAME, CLEANING_RULES_SCHEMA]
  ];
  var INDEX_SHEET_SCHEMAS = [
    [DRIVE_SOURCES_SHEET_NAME, DRIVE_SOURCES_SCHEMA],
    [DOCUMENTS_SHEET_NAME, DOCUMENTS_SCHEMA],
    [CHUNKS_SHEET_NAME, CHUNKS_SCHEMA],
    [CHUNK_REVISIONS_SHEET_NAME, CHUNK_REVISIONS_SCHEMA],
    [MEETINGS_SHEET_NAME, MEETINGS_SCHEMA],
    [THREADS_SHEET_NAME, THREADS_SCHEMA],
    [EMAILS_SHEET_NAME, EMAILS_SCHEMA],
    [DECISIONS_SHEET_NAME, DECISIONS_SCHEMA],
    [RAID_SHEET_NAME, RAID_SCHEMA]
  ];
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
  var ensuredChunkSheetsSpreadsheetId = "";
  function ensureChunkSheets_() {
    const spreadsheetId = indexId();
    if (ensuredChunkSheetsSpreadsheetId === spreadsheetId) return;
    const lock = LockService.getScriptLock();
    lock.waitLock(3e4);
    try {
      if (ensuredChunkSheetsSpreadsheetId !== spreadsheetId) {
        ensureWorkbook(spreadsheetId, INDEX_WORKBOOK_TITLE2, [
          [CHUNKS_SHEET_NAME, schemaColumns(CHUNKS_SCHEMA)],
          [CHUNK_REVISIONS_SHEET_NAME, schemaColumns(CHUNK_REVISIONS_SCHEMA)]
        ]);
        ensuredChunkSheetsSpreadsheetId = spreadsheetId;
      }
    } finally {
      lock.releaseLock();
    }
  }
  function chunksRepo() {
    ensureChunkSheets_();
    return new SheetRepository(indexId(), CHUNKS_SHEET_NAME, CHUNKS_SCHEMA, () => Ids.next("CHK"));
  }
  function chunkRevisionsRepo() {
    ensureChunkSheets_();
    return new SheetRepository(indexId(), CHUNK_REVISIONS_SHEET_NAME, CHUNK_REVISIONS_SCHEMA);
  }
  function meetingsRepo() {
    return new SheetRepository(indexId(), MEETINGS_SHEET_NAME, MEETINGS_SCHEMA, () => Ids.next("MTG"));
  }
  function threadsRepo() {
    return new SheetRepository(indexId(), THREADS_SHEET_NAME, THREADS_SCHEMA, () => Ids.next("THR"));
  }
  function emailsRepo() {
    return new SheetRepository(indexId(), EMAILS_SHEET_NAME, EMAILS_SCHEMA, () => Ids.next("MSG"));
  }
  var ensuredPmoSheets = /* @__PURE__ */ new Set();
  function ensurePmoSheet_(sheetName, columns) {
    const spreadsheetId = pmoSpreadsheetId();
    const key = `${spreadsheetId}|${sheetName}`;
    if (ensuredPmoSheets.has(key)) return;
    const lock = LockService.getScriptLock();
    lock.waitLock(3e4);
    try {
      if (!ensuredPmoSheets.has(key)) {
        ensureWorkbook(spreadsheetId, INDEX_WORKBOOK_TITLE2, [[sheetName, columns]]);
        ensuredPmoSheets.add(key);
      }
    } finally {
      lock.releaseLock();
    }
  }
  function decisionsRepo() {
    ensurePmoSheet_(DECISIONS_SHEET_NAME, schemaColumns(DECISIONS_SCHEMA));
    return new SheetRepository(pmoSpreadsheetId(), DECISIONS_SHEET_NAME, DECISIONS_SCHEMA, () => Ids.next("DEC"));
  }
  function raidRepo() {
    ensurePmoSheet_(RAID_SHEET_NAME, schemaColumns(RAID_SCHEMA));
    return new SheetRepository(pmoSpreadsheetId(), RAID_SHEET_NAME, RAID_SCHEMA, () => Ids.next("RSK"));
  }

  // ../core/src/tokens/index.ts
  var CHARS_PER_TOKEN = 3.5;
  function estimateTokens(content) {
    return Math.ceil((content || "").length / CHARS_PER_TOKEN);
  }
  var GEM_TOKEN_BUDGET = 1e6;
  function budgetUsedPercent(tokens) {
    return Math.round(tokens / GEM_TOKEN_BUDGET * 1e4) / 100;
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
  function linksPartitionSheets() {
    return MODULE_WRITERS.map((writer) => [linksSheetName(writer), LINKS_SCHEMA]);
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

  // ../core/src/jobs/index.ts
  var MAX_ATTEMPTS = 3;
  var JobRunner = class _JobRunner {
    static run(handler) {
      const startTime = Date.now();
      const props = PropertiesService.getScriptProperties();
      const cursorKey = `job:${handler.name}:cursor`;
      const attemptsKey = `job:${handler.name}:attempts`;
      const quarantineKey = `job:${handler.name}:quarantine`;
      const quarantineReasonsKey = `job:${handler.name}:quarantine_reasons`;
      const items = handler.enumerate();
      let cursor = Number(props.getProperty(cursorKey) || "0");
      if (cursor >= items.length) cursor = 0;
      const attempts = JSON.parse(props.getProperty(attemptsKey) || "{}");
      const quarantineSet = new Set(JSON.parse(props.getProperty(quarantineKey) || "[]"));
      const quarantineReasons = JSON.parse(props.getProperty(quarantineReasonsKey) || "{}");
      let processed = 0;
      let failed = 0;
      let index = cursor;
      let batchCount = 0;
      const failures = {};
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
          const errorMsg = e instanceof Error ? e.message : String(e);
          failures[key] = errorMsg;
          Logger_.warn(`job:${handler.name}`, `item "${key}" failed (attempt ${attempts[key]})`, errorMsg);
          if (attempts[key] > MAX_ATTEMPTS) {
            quarantineSet.add(key);
            quarantineReasons[key] = errorMsg;
            delete attempts[key];
            Logger_.warn(`job:${handler.name}`, `item "${key}" quarantined after ${MAX_ATTEMPTS} failed attempts`, errorMsg);
          }
        }
        batchCount++;
        index++;
      }
      props.setProperty(cursorKey, String(index >= items.length ? 0 : index));
      props.setProperty(attemptsKey, JSON.stringify(attempts));
      props.setProperty(quarantineKey, JSON.stringify(Array.from(quarantineSet)));
      props.setProperty(quarantineReasonsKey, JSON.stringify(quarantineReasons));
      return {
        processed,
        failed,
        remaining: Math.max(items.length - index, 0),
        quarantined: Array.from(quarantineSet),
        durationMs: Date.now() - startTime,
        quarantineReasons,
        failures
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
      const props = PropertiesService.getScriptProperties();
      props.deleteProperty(`job:${jobName}:quarantine`);
      props.deleteProperty(`job:${jobName}:quarantine_reasons`);
    }
    /** Remet le curseur à zéro (ex: après un changement de périmètre de scan). */
    static resetCursor(jobName) {
      PropertiesService.getScriptProperties().deleteProperty(`job:${jobName}:cursor`);
    }
  };

  // ../core/src/planner-workbook/index.ts
  var PLANNER_TASKS_HEADERS = ["ID", "Task", "Parent", "Start Date", "End Date", "Progress", "Dependencies", "Resource", "Tags", "Color", "Notes", "Locked"];
  var PLANNER_RESOURCES_HEADERS = ["Name"];
  function ensurePlannerWorkbook(spreadsheetId, title, parentFolderId) {
    return ensureWorkbook(
      spreadsheetId,
      title,
      [
        ["Tasks", PLANNER_TASKS_HEADERS],
        ["Resources", PLANNER_RESOURCES_HEADERS]
      ],
      parentFolderId
    );
  }

  // src/install/index.ts
  var RAG_WORKBOOK_TITLE = "MyAssistant_Rag_Logs";
  var ROOT_FOLDER_NAME = "MyAssistant";
  var RAG_MODULE_FOLDER_NAME = "Rag";
  var BACKLOG_MODULE_FOLDER_NAME = "Backlog";
  var PLANNER_MODULE_FOLDER_NAME = "Planner";
  var DOCUMENTS_FOLDER_NAME = "Documents to scan";
  var MEETING_NOTES_FOLDER_NAME = "Meeting notes";
  var CURATED_FOLDER_NAME = "Individual sources";
  var MARKDOWN_FOLDER_NAME = "Markdown GEM";
  var CONTENT_FOLDER_NAME = "Extracted content";
  function toColumnSheets_(schemas) {
    return schemas.map(([name, schema]) => [name, schemaColumns(schema)]);
  }
  function installMyAssistant() {
    const config = getConfig();
    const rootFolderId = DriveIndex.ensureFolder(ROOT_FOLDER_NAME);
    const referentielSpreadsheetId = ensureWorkbook(config.referentielSpreadsheetId, REFERENTIEL_WORKBOOK_TITLE, toColumnSheets_(REFERENTIEL_SHEET_SCHEMAS), rootFolderId);
    ensureColumnListValidation(
      referentielSpreadsheetId,
      PROJECTS_SHEET_NAME,
      "projectStatus",
      PROJECT_STATUS_VALUES,
      "Valeurs autoris\xE9es : in_progress, paused, completed, cancelled."
    );
    const indexSpreadsheetId = ensureWorkbook(
      config.indexSpreadsheetId,
      INDEX_WORKBOOK_TITLE2,
      // rag crée le classeur partagé (§3.8), donc il y pose les six
      // partitions d'un coup — backlog et planner n'ont jamais à créer une
      // feuille chez le voisin, et `ENTITY_LABELS_RAG` déjà présent est
      // conservé tel quel par ensureWorkbook.
      toColumnSheets_([...INDEX_SHEET_SCHEMAS, ...linksPartitionSheets(), ...entityLabelsPartitionSheets()]),
      rootFolderId
    );
    const ragFolderId = DriveIndex.ensureFolder(RAG_MODULE_FOLDER_NAME, rootFolderId);
    const backlogFolderId = DriveIndex.ensureFolder(BACKLOG_MODULE_FOLDER_NAME, rootFolderId);
    const plannerFolderId2 = DriveIndex.ensureFolder(PLANNER_MODULE_FOLDER_NAME, rootFolderId);
    const ragSpreadsheetId = ensureWorkbook(config.ragSpreadsheetId, RAG_WORKBOOK_TITLE, [[LOG_SHEET_NAME, LOG_HEADERS]], ragFolderId);
    let scanFolderIds = config.scanFolderIds;
    let meetingNotesFolderId = config.meetingNotesFolderId;
    let curatedFolderId = config.curatedFolderId;
    let markdownFolderId = config.markdownFolderId;
    let contentFolderId = config.contentFolderId;
    if (!scanFolderIds.length) {
      const documentsFolderId = DriveIndex.ensureFolder(DOCUMENTS_FOLDER_NAME, ragFolderId);
      meetingNotesFolderId = DriveIndex.ensureFolder(MEETING_NOTES_FOLDER_NAME, ragFolderId);
      scanFolderIds = [documentsFolderId, meetingNotesFolderId];
    } else if (!meetingNotesFolderId) {
      meetingNotesFolderId = DriveIndex.ensureFolder(MEETING_NOTES_FOLDER_NAME, ragFolderId);
      scanFolderIds = scanFolderIds.concat(meetingNotesFolderId);
    }
    if (!curatedFolderId) curatedFolderId = DriveIndex.ensureFolder(CURATED_FOLDER_NAME, ragFolderId);
    if (!markdownFolderId) markdownFolderId = DriveIndex.ensureFolder(MARKDOWN_FOLDER_NAME, ragFolderId);
    if (!contentFolderId) contentFolderId = DriveIndex.ensureFolder(CONTENT_FOLDER_NAME, ragFolderId);
    setConfigValues({
      REFERENTIEL_SPREADSHEET_ID: referentielSpreadsheetId,
      INDEX_SPREADSHEET_ID: indexSpreadsheetId,
      RAG_SPREADSHEET_ID: ragSpreadsheetId,
      SCAN_FOLDER_IDS: scanFolderIds.join(","),
      MEETING_NOTES_FOLDER_ID: meetingNotesFolderId,
      CURATED_FOLDER_ID: curatedFolderId,
      MARKDOWN_FOLDER_ID: markdownFolderId,
      CONTENT_FOLDER_ID: contentFolderId
    });
    DriveIndex.writeSharedConfig({ referentielSpreadsheetId, indexSpreadsheetId, backlogFolderId, plannerFolderId: plannerFolderId2 });
    return { referentielSpreadsheetId, indexSpreadsheetId, ragSpreadsheetId, scanFolderIds, meetingNotesFolderId, curatedFolderId, markdownFolderId, contentFolderId };
  }

  // src/extractors/index.ts
  var MimeTypeStrings = {
    SHORTCUT: "application/vnd.google-apps.shortcut",
    GOOGLE_DOCS: "application/vnd.google-apps.document",
    GOOGLE_SHEETS: "application/vnd.google-apps.spreadsheet",
    GOOGLE_SLIDES: "application/vnd.google-apps.presentation",
    PDF: "application/pdf"
  };
  var EXTRACTOR_VERSION = "2";
  function exportAsText_(fileId) {
    const response = UrlFetchApp.fetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}/export?mimeType=text%2Fplain&supportsAllDrives=true`,
      { headers: { Authorization: `Bearer ${ScriptApp.getOAuthToken()}` }, muteHttpExceptions: true }
    );
    const code = response.getResponseCode();
    if (code !== 200) {
      throw new Error(`Drive export failed (HTTP ${code}): ${response.getContentText().slice(0, 300)}`);
    }
    return response.getContentText();
  }
  function extractContent(fileId, mimeType) {
    try {
      if (mimeType === MimeTypeStrings.SHORTCUT) {
        throw new Error("Unresolved Drive shortcut (target missing or inaccessible)");
      }
      if (mimeType === MimeTypeStrings.GOOGLE_DOCS) {
        const text = exportAsText_(fileId);
        return { text, chunks: [{ stableKey: "body", anchor: "", text }] };
      }
      if (mimeType === MimeTypeStrings.GOOGLE_SHEETS) {
        const chunks = [];
        SpreadsheetApp.openById(fileId).getSheets().forEach((sheet) => {
          let sheetText = "";
          sheet.getDataRange().getDisplayValues().forEach((row) => {
            const line = row.filter(String).join(" | ");
            if (line) sheetText += line + "\n";
          });
          if (sheetText) chunks.push({ stableKey: String(sheet.getSheetId()), anchor: sheet.getName(), text: sheetText });
        });
        return { text: chunks.map((c) => c.text).join("\n"), chunks };
      }
      if (mimeType === MimeTypeStrings.GOOGLE_SLIDES) {
        const text = exportAsText_(fileId);
        return { text, chunks: [{ stableKey: "body", anchor: "", text }] };
      }
      if (mimeType === MimeTypeStrings.PDF) {
        const blob = DriveApp.getFileById(fileId).getBlob();
        const tempFile = Drive.Files.insert({ title: "Temp OCR" }, blob, { ocr: true });
        try {
          const text = exportAsText_(tempFile.id);
          return { text, chunks: [{ stableKey: "body", anchor: "", text }] };
        } finally {
          Drive.Files.remove(tempFile.id);
        }
      }
      return { text: "", chunks: [] };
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
    return classifyDocumentWithRules(input, Referentiel.classificationRules());
  }
  function classifyDocumentWithRules(input, rules) {
    const haystack = `${input.title}
${input.text}`;
    let projectCode = "";
    const labels = /* @__PURE__ */ new Set();
    const software = /* @__PURE__ */ new Set();
    rules.forEach((rule) => {
      let regex;
      try {
        regex = new RegExp(rule.pattern, "i");
      } catch {
        return;
      }
      if (!regex.test(haystack)) return;
      if (rule.field === "projectCode" && !projectCode) projectCode = rule.value;
      if (rule.field === "labels") labels.add(rule.value);
      if (rule.field === "software") software.add(rule.value);
    });
    return {
      projectCode,
      labels: Array.from(labels),
      software: Array.from(software)
    };
  }

  // src/chunker/index.ts
  var CHUNKER_VERSION = "1";
  var CONTENT_FORMAT_VERSION = "1";
  function serializeJsonlCache(lines) {
    return lines.map((line) => JSON.stringify(line)).join("\n");
  }
  function parseJsonlCache(content) {
    return content.split("\n").map((line) => line.trim()).filter(Boolean).map((line) => {
      const parsed = JSON.parse(line);
      if (typeof parsed.text !== "string") throw new Error('JSONL line missing "text"');
      return parsed;
    });
  }
  function renderChunkLinesAsText(lines) {
    if (lines.length === 1 && !lines[0].anchor) return lines[0].text;
    return lines.map((line) => line.anchor ? `### ${line.anchor}

${line.text}` : line.text).join("\n\n");
  }
  function reconcileChunks(sourceId, extractedChunks, existingChunks, allocateChunkIds) {
    const existingByStableKey = new Map(existingChunks.map((chunk) => [chunk.stableKey, chunk]));
    const seenStableKeys = /* @__PURE__ */ new Set();
    const chunksToInsert = [];
    const chunksToUpdate = [];
    const revisionsToInsert = [];
    const jsonlLines = [];
    const newStableKeys = extractedChunks.map((chunk) => chunk.stableKey).filter((stableKey) => !existingByStableKey.has(stableKey));
    const newChunkIds = allocateChunkIds(newStableKeys.length);
    const newChunkIdByStableKey = new Map(newStableKeys.map((stableKey, i) => [stableKey, newChunkIds[i]]));
    extractedChunks.forEach((extracted, index) => {
      const { stableKey, anchor, text } = extracted;
      seenStableKeys.add(stableKey);
      const ordinal = index + 1;
      const contentHash = DriveIndex.contentHash(text);
      const tokens = estimateTokens(text);
      const existing = existingByStableKey.get(stableKey);
      if (existing && existing.contentHash === contentHash) {
        jsonlLines.push({ revisionId: existing.currentRevisionId, chunkId: existing.id, stableKey, anchor, contentHash, text });
        if (existing.chunkStatus === "superseded") {
          chunksToUpdate.push({ id: existing.id, chunkStatus: "active", ordinal, anchor, tokensIntegral: tokens });
        } else if (existing.tokensIntegral !== tokens) {
          chunksToUpdate.push({ id: existing.id, tokensIntegral: tokens });
        }
        return;
      }
      if (existing) {
        const revisionId2 = Ids.chunkRevisionId(existing.id, contentHash);
        chunksToUpdate.push({
          id: existing.id,
          currentRevisionId: revisionId2,
          contentKey: revisionId2,
          contentHash,
          ordinal,
          anchor,
          chunkStatus: "active",
          tokensIntegral: tokens
        });
        revisionsToInsert.push({ id: revisionId2, chunkId: existing.id, sourceId, contentHash, contentKey: revisionId2, anchor });
        jsonlLines.push({ revisionId: revisionId2, chunkId: existing.id, stableKey, anchor, contentHash, text });
        return;
      }
      const chunkId = newChunkIdByStableKey.get(stableKey);
      const revisionId = Ids.chunkRevisionId(chunkId, contentHash);
      chunksToInsert.push({
        id: chunkId,
        sourceId,
        stableKey,
        ordinal,
        anchor,
        currentRevisionId: revisionId,
        contentKey: revisionId,
        contentHash,
        classificationRulesHash: "",
        summary: "",
        synthese: "",
        injectionLevelOverride: "",
        // Mesuré ici, où le texte est déjà en main : c'est ce qui permet de
        // connaître le volume du corpus sans relancer une génération (§6.4).
        tokensIntegral: tokens,
        // La synthèse n'existe pas encore à la création du chunk ; elle est
        // mesurée le jour où elle est écrite.
        tokensSynthese: 0,
        chunkStatus: "active"
      });
      revisionsToInsert.push({ id: revisionId, chunkId, sourceId, contentHash, contentKey: revisionId, anchor });
      jsonlLines.push({ revisionId, chunkId, stableKey, anchor, contentHash, text });
    });
    existingChunks.forEach((chunk) => {
      if (chunk.chunkStatus === "active" && !seenStableKeys.has(chunk.stableKey)) {
        chunksToUpdate.push({ id: chunk.id, chunkStatus: "superseded" });
      }
    });
    return { chunksToInsert, chunksToUpdate, revisionsToInsert, jsonlLines };
  }

  // src/discovery/index.ts
  function governedSourceEligibility(source, projects) {
    if (source.status === "deleted") return { eligibleProjectCodes: [], valid: false, reason: "deleted" };
    if (source.itemType !== "file") return { eligibleProjectCodes: [], valid: false, reason: "unsupported" };
    const projectByCode = new Map(projects.map((project) => [project.code, project]));
    const codes = Array.from(new Set(source.projectCodes.map((code) => code.trim()).filter(Boolean))).sort();
    if (!codes.length) return { eligibleProjectCodes: [], valid: false, reason: "unassigned" };
    if (codes.some((code) => !projectByCode.has(code))) {
      return { eligibleProjectCodes: [], valid: false, reason: "unknown_project" };
    }
    const eligibleProjectCodes = codes.filter((code) => {
      var _a;
      return isProjectAutomationEnabled((_a = projectByCode.get(code)) == null ? void 0 : _a.projectStatus);
    });
    if (!eligibleProjectCodes.length) return { eligibleProjectCodes: [], valid: true, reason: "inactive" };
    return { eligibleProjectCodes, valid: true, reason: "eligible" };
  }
  function enumerateScanFolderFiles() {
    if (!isDriveScanEnabled(Referentiel.projects())) return [];
    const config = getConfig();
    const governedSources = Referentiel.driveSources(true);
    const governedDriveIds = new Set(governedSources.map((source) => source.driveId));
    const files = /* @__PURE__ */ new Map();
    const seenFolderIds = /* @__PURE__ */ new Set();
    const queue = config.scanFolderIds.map((folderId) => ({
      folderId,
      isMeetingNote: !!config.meetingNotesFolderId && folderId === config.meetingNotesFolderId
    }));
    while (queue.length) {
      const current = queue.shift();
      if (seenFolderIds.has(current.folderId)) continue;
      seenFolderIds.add(current.folderId);
      const folder = DriveApp.getFolderById(current.folderId);
      const subfolders = folder.getFolders();
      while (subfolders.hasNext()) {
        const subfolder = subfolders.next();
        queue.push({ folderId: subfolder.getId(), isMeetingNote: current.isMeetingNote });
      }
      const iterator = folder.getFiles();
      while (iterator.hasNext()) {
        const file = iterator.next();
        if (file.getMimeType() === MimeType.SHORTCUT) continue;
        if (governedDriveIds.has(file.getId())) continue;
        if (files.has(`FILE:${file.getId()}`)) continue;
        files.set(`FILE:${file.getId()}`, {
          id: `FILE:${file.getId()}`,
          fileId: file.getId(),
          name: file.getName(),
          mimeType: file.getMimeType(),
          url: file.getUrl(),
          lastUpdated: file.getLastUpdated(),
          isMeetingNote: current.isMeetingNote
        });
      }
    }
    governedSources.forEach((source) => {
      files.set(`SOURCE:${source.id}`, {
        id: `SOURCE:${source.id}`,
        sourceId: source.id,
        fileId: source.driveId,
        name: source.displayName || source.driveId,
        mimeType: "",
        url: "",
        lastUpdated: /* @__PURE__ */ new Date(0),
        isMeetingNote: source.kind === "meetingNote"
      });
    });
    return Array.from(files.values()).sort((a, b) => a.id.localeCompare(b.id));
  }
  function isDriveScanEnabled(projects) {
    return projects.some((project) => isProjectAutomationEnabled(project.projectStatus));
  }
  function resolveTypeCode(file) {
    if (file.isMeetingNote) return "NOTE_REUNION";
    const match = Referentiel.docTypes().find((type) => type.mimeTypes.includes(file.mimeType));
    return match ? match.code : "AUTRE";
  }
  function resolveGovernedFile_(item) {
    if (!item.sourceId) return { file: item, projectCodes: [], labelCodes: [] };
    const allSources = Referentiel.driveSources(true);
    const source = allSources.find((candidate) => candidate.id === item.sourceId);
    if (!source) return null;
    if (allSources.filter((candidate) => candidate.driveId === source.driveId && candidate.itemType === source.itemType).length !== 1) {
      throw new ValidationError(`Duplicate DRIVE_SOURCES bindings for ${source.itemType} ${source.driveId}; target was not opened.`);
    }
    const eligibility = governedSourceEligibility(source, Referentiel.projects());
    if (!eligibility.valid && eligibility.reason === "unknown_project") {
      Logger.log(`[rag-drive-scan] DRIVE_SOURCES ${source.id} references an unknown project; target ${source.driveId} was not opened.`);
      return null;
    }
    if (eligibility.reason === "unsupported") {
      Logger.log(`[rag-drive-scan] DRIVE_SOURCES ${source.id} uses unsupported itemType=${source.itemType}; target ${source.driveId} was not opened.`);
      return null;
    }
    if (eligibility.reason === "unassigned") {
      Logger.log(`[rag-drive-scan] DRIVE_SOURCES ${source.id} has no projectCodes; target ${source.driveId} was not opened.`);
      return null;
    }
    if (eligibility.reason !== "eligible") return null;
    const target = DriveApp.getFileById(source.driveId);
    return {
      file: {
        ...item,
        fileId: target.getId(),
        name: target.getName(),
        mimeType: target.getMimeType(),
        url: target.getUrl(),
        lastUpdated: target.getLastUpdated(),
        isMeetingNote: source.kind === "meetingNote"
      },
      projectCodes: eligibility.eligibleProjectCodes,
      labelCodes: source.labelCodes
    };
  }
  function processDiscoveredFile(item) {
    const resolved = resolveGovernedFile_(item);
    if (!resolved) return;
    const file = resolved.file;
    const governedProjectCodes = resolved.projectCodes;
    const governedLabelCodes = resolved.labelCodes;
    const repo = documentsRepo();
    const existing = repo.findAll().find((document) => document.driveId === file.fileId) || null;
    const extraction = extractContent(file.fileId, file.mimeType);
    const cleanedChunks = extraction.chunks.map((chunk) => ({ stableKey: chunk.stableKey, anchor: chunk.anchor, text: cleanExtractedText(chunk.text) })).filter((chunk) => chunk.text);
    const cleanedText = cleanedChunks.map((chunk) => chunk.text).join("\n\n");
    const projectedProjectCode = governedProjectCodes[0] || "";
    const unchanged = existing && !DriveIndex.hasChanged(existing.contentHash, cleanedText) && existing.extractorVersion === EXTRACTOR_VERSION && existing.chunkerVersion === CHUNKER_VERSION;
    if (unchanged) {
      if (projectedProjectCode && existing.projectCode !== projectedProjectCode) {
        repo.update(existing.id, { projectCode: projectedProjectCode });
      }
      return;
    }
    const classification = classifyDocument({ title: file.name, text: cleanedText });
    const typeCode = resolveTypeCode(file);
    const config = getConfig();
    const documentId = (existing == null ? void 0 : existing.id) || Ids.next("DOC");
    const existingChunks = chunksRepo().findBy((chunk) => chunk.sourceId === documentId);
    const plan = reconcileChunks(documentId, cleanedChunks, existingChunks, (count) => Ids.nextBatch("CHK", count));
    let contentFileId = (existing == null ? void 0 : existing.contentFileId) || "";
    if (cleanedChunks.length && config.contentFolderId) {
      contentFileId = DriveIndex.writeContent(config.contentFolderId, `doc-${file.fileId}.md`, serializeJsonlCache(plan.jsonlLines));
    }
    if (plan.chunksToInsert.length) {
      chunksRepo().insertManyWithId(plan.chunksToInsert.map((chunk) => ({ ...chunk, contentFileId })));
    }
    if (plan.chunksToUpdate.length) {
      chunksRepo().updateMany(plan.chunksToUpdate);
    }
    if (plan.revisionsToInsert.length) {
      chunkRevisionsRepo().insertManyWithId(plan.revisionsToInsert.map((revision) => ({ ...revision, contentFileId })));
    }
    const effectiveLabels = EntityLabels.reconcile(config.indexSpreadsheetId, "rag", documentId, {
      suggested: classification.labels.map((labelCode) => ({ labelCode })),
      validated: governedLabelCodes.map((labelCode) => ({ labelCode, origin: "manual" })),
      reconcileOrigins: ["manual"]
    });
    const patch = {
      driveId: file.fileId,
      url: file.url,
      title: file.name,
      mimeType: file.mimeType,
      typeCode,
      projectCode: projectedProjectCode || classification.projectCode,
      labels: effectiveLabels,
      software: classification.software,
      documentDate: file.lastUpdated.toISOString(),
      contentHash: DriveIndex.contentHash(cleanedText),
      contentFileId,
      extractorVersion: EXTRACTOR_VERSION,
      chunkerVersion: CHUNKER_VERSION,
      contentFormatVersion: CONTENT_FORMAT_VERSION,
      scanDate: (/* @__PURE__ */ new Date()).toISOString(),
      scanStatus: "scanned",
      documentStatus: "active",
      confidentiality: "normal",
      writable: DriveIndex.isWritable(file.fileId)
    };
    if (existing) {
      repo.update(existing.id, patch);
    } else {
      repo.insertWithId({ ...patch, id: documentId, author: "", replacedBy: "" });
    }
  }

  // src/mail/labels.ts
  function activeProjectLabels(projects) {
    return projectLabels(projects.filter((p) => isProjectAutomationEnabled(p.projectStatus)));
  }
  function projectLabels(projects) {
    return projects.filter((p) => p.gmailLabelIds.length).flatMap((p) => p.gmailLabelIds.map((labelId) => ({ project: p, labelId })));
  }
  function projectCodesForLabelIds(projects, labelIds) {
    const applied = new Set(labelIds);
    return Array.from(new Set(projectLabels(projects).filter(({ labelId }) => applied.has(labelId)).map(({ project }) => project.code))).sort();
  }
  function listUserGmailLabels() {
    const list = Gmail.Users.Labels.list("me");
    return (list.labels || []).filter((l) => l.type === "user").map((l) => ({ id: l.id, name: l.name })).sort((a, b) => a.name.localeCompare(b.name));
  }
  function createProjectGmailLabel(code, prefix) {
    const desiredName = `${prefix}${code}`;
    const existing = listUserGmailLabels().find((l) => l.name === desiredName);
    if (existing) return existing;
    const created = Gmail.Users.Labels.create({ name: desiredName, labelListVisibility: "labelShow", messageListVisibility: "show" }, "me");
    return { id: created.id, name: created.name };
  }
  function sanitizeLabelCode(name) {
    return name.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/[^A-Z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  }
  function importGmailLabelsAsClassificationLabels() {
    const gmailLabels = listUserGmailLabels();
    let skipped = 0;
    const entries = gmailLabels.map((gmailLabel) => ({ gmailLabelId: gmailLabel.id, code: sanitizeLabelCode(gmailLabel.name), label: gmailLabel.name })).filter((entry) => {
      if (entry.code) return true;
      skipped++;
      return false;
    });
    const { imported, renamed, adopted, removed, sourcesRewritten } = Referentiel.syncLabelsFromGmail(entries);
    return { imported, renamed, adopted, removed, sourcesRewritten, skipped };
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
    return cleanMailBodyWithRules(rawBody, Referentiel.cleaningRules());
  }
  function cleanMailBodyWithRules(rawBody, rules) {
    let text = rawBody;
    rules.filter((r) => r.type === "quote").forEach((rule) => {
      text = cutAtFirstMatch(text, rule.pattern);
    });
    const cutRules = rules.filter((r) => r.type === "signature" || r.type === "legal_notice");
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
    const mimeType = (payload.mimeType || "").toLowerCase();
    if (mimeType.startsWith("text/plain")) {
      if (typeof ((_a = payload.body) == null ? void 0 : _a.data) === "string" && payload.body.data) {
        const decoded = decodeBase64Url(payload.body.data);
        if (decoded) return decoded;
      }
    }
    if (payload.parts && Array.isArray(payload.parts)) {
      for (let i = 0; i < payload.parts.length; i++) {
        const found = extractPlainTextBody(payload.parts[i]);
        if (found) return found;
      }
    }
    return "";
  }
  function extractBodyText(payload) {
    const plainText = extractPlainTextBody(payload);
    if (plainText) return plainText;
    const html = extractHtmlBody(payload);
    if (!html) return "";
    return stripHtmlTags(html);
  }
  function extractHtmlBody(payload) {
    var _a;
    if (!payload) return "";
    const mimeType = (payload.mimeType || "").toLowerCase();
    if (mimeType.startsWith("text/html")) {
      if (typeof ((_a = payload.body) == null ? void 0 : _a.data) === "string" && payload.body.data) {
        const decoded = decodeBase64Url(payload.body.data);
        if (decoded) return decoded;
      }
    }
    if (payload.parts && Array.isArray(payload.parts)) {
      for (let i = 0; i < payload.parts.length; i++) {
        const found = extractHtmlBody(payload.parts[i]);
        if (found) return found;
      }
    }
    return "";
  }
  function stripHtmlTags(html) {
    let text = html.replace(/<br\s*\/?>/gi, "\n").replace(/<\/(p|div|li|blockquote)>/gi, "\n");
    text = text.replace(/<[^>]+>/g, "");
    text = text.replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#039;/g, "'").replace(/&#x27;/g, "'");
    text = text.split("\n").map((line) => line.trim()).filter(Boolean).join("\n");
    return text.trim();
  }
  function decodeBase64Url(data) {
    if (typeof data !== "string") return "";
    try {
      return Utilities.newBlob(Utilities.base64DecodeWebSafe(data)).getDataAsString("UTF-8");
    } catch {
      try {
        let normalized = data.replace(/-/g, "+").replace(/_/g, "/");
        while (normalized.length % 4 !== 0) normalized += "=";
        return Utilities.newBlob(Utilities.base64Decode(normalized)).getDataAsString("UTF-8");
      } catch {
        return "";
      }
    }
  }

  // src/mail/fetch.ts
  var MAX_THREADS_PER_PROJECT_PER_RUN = 25;
  function fetchAndIngestMailThreads() {
    const config = getConfig();
    const projects = Referentiel.projects();
    const queryProjectLabels = activeProjectLabels(projects);
    const result = { threadsUpdated: 0, messagesIngested: 0, promoted: 0, windowExits: [] };
    if (queryProjectLabels.length === 0) return result;
    const activeProjectCodes = new Set(queryProjectLabels.map(({ project }) => project.code));
    const knownProjectCodes = projects.map((project) => project.code);
    const permanentLabelId = resolvePermanentLabelId(config.mailPermanentLabel);
    const windowStartMs = Date.now() - config.mailWindowDays * 864e5;
    const gmailLabelById = new Map(listUserGmailLabels().map((l) => [l.id, l.name]));
    const routingLabelIds = new Set([...projectLabels(projects).map(({ labelId }) => labelId), permanentLabelId].filter((id) => !!id));
    const existingThreads = threadsRepo().findAll();
    const existingByGmailId = new Map(existingThreads.map((t) => [t.gmailThreadId, t]));
    const authorizationRowsByThread = groupLabelsByEntity(EntityLabels.list(config.indexSpreadsheetId, {
      entityIdPrefix: "THR-",
      origin: "source_authorization",
      writers: ["rag"]
    }));
    existingThreads.forEach((t) => {
      const authorizedCodes = validatedProjectAuthorizationCodes(authorizationRowsByThread.get(t.id) || [], knownProjectCodes);
      if (!authorizedCodes.some((code) => activeProjectCodes.has(code)) || t.regime === "permanent") return;
      const lastMs = new Date(t.lastMessageDate).getTime();
      if (!isNaN(lastMs) && lastMs < windowStartMs) result.windowExits.push(t.id);
    });
    const gmailThreadIds = /* @__PURE__ */ new Set();
    Array.from(new Set(queryProjectLabels.map(({ labelId }) => labelId))).forEach((labelId) => {
      const page = Gmail.Users.Threads.list("me", { labelIds: [labelId], maxResults: MAX_THREADS_PER_PROJECT_PER_RUN });
      (page.threads || []).forEach((stub) => {
        if (stub.id) gmailThreadIds.add(stub.id);
      });
    });
    Array.from(gmailThreadIds).sort().forEach((gmailThreadId) => {
      processThread(
        gmailThreadId,
        projects,
        permanentLabelId,
        windowStartMs,
        existingByGmailId,
        config.contentFolderId,
        config.indexSpreadsheetId,
        gmailLabelById,
        routingLabelIds,
        activeProjectCodes,
        config.mailMessagesPerThread,
        result
      );
    });
    return result;
  }
  function processThread(gmailThreadId, projects, permanentLabelId, windowStartMs, existingByGmailId, contentFolderId, indexSpreadsheetId, gmailLabelById, routingLabelIds, activeProjectCodes, messagesPerThread, result) {
    const full = Gmail.Users.Threads.get("me", gmailThreadId, { format: "full" });
    const messages = full.messages || [];
    if (messages.length === 0) return;
    const existing = existingByGmailId.get(gmailThreadId) || null;
    const lastMessage = messages[messages.length - 1];
    const lastMessageDate = new Date(Number(lastMessage.internalDate)).toISOString();
    const appliedGmailLabelIds = /* @__PURE__ */ new Set();
    messages.forEach((m) => (m.labelIds || []).forEach((id) => appliedGmailLabelIds.add(id)));
    const projectCodes = projectCodesForLabelIds(projects, appliedGmailLabelIds);
    const projectCode = projectCodes[0] || "";
    const isPermanentNow = !!permanentLabelId && messages.some((m) => (m.labelIds || []).includes(permanentLabelId));
    const regime = (existing == null ? void 0 : existing.regime) === "permanent" || isPermanentNow ? "permanent" : "window";
    const withinWindow = regime === "permanent" || new Date(lastMessageDate).getTime() >= windowStartMs;
    if (!withinWindow) return;
    const lastHistoryId = String(full.historyId || "");
    const contentLabelCodes = Array.from(new Set(Array.from(appliedGmailLabelIds).filter((id) => gmailLabelById.has(id) && !routingLabelIds.has(id)).map((id) => sanitizeLabelCode(gmailLabelById.get(id))).filter(Boolean))).sort();
    if (!projectCodes.some((code) => activeProjectCodes.has(code))) {
      if (existing) {
        const effectiveLabels2 = reconcileThreadLabels(indexSpreadsheetId, existing.id, contentLabelCodes, projectCodes);
        threadsRepo().update(existing.id, {
          projectCode,
          labels: effectiveLabels2,
          scanStatus: projectCodes.length ? "inactive" : "unassigned",
          scanDate: (/* @__PURE__ */ new Date()).toISOString()
        });
        result.threadsUpdated++;
      }
      return;
    }
    const unchangedContent = !!existing && existing.messageCount === messages.length && existing.lastHistoryId === lastHistoryId;
    if (existing && unchangedContent) {
      const effectiveLabels2 = reconcileThreadLabels(indexSpreadsheetId, existing.id, contentLabelCodes, projectCodes);
      const projectionChanged = existing.projectCode !== projectCode || existing.regime !== regime || existing.scanStatus !== "scanned" || !sameStringArray2(existing.labels, effectiveLabels2);
      if (projectionChanged) {
        threadsRepo().update(existing.id, {
          projectCode,
          labels: effectiveLabels2,
          regime,
          scanStatus: "scanned",
          scanDate: (/* @__PURE__ */ new Date()).toISOString()
        });
        result.threadsUpdated++;
      }
      if (existing.regime === "window" && regime === "permanent") result.promoted++;
      return;
    }
    if ((existing == null ? void 0 : existing.regime) === "window" && regime === "permanent") result.promoted++;
    const allBodies = messages.slice(-messagesPerThread).map((m) => messageBodyText(m));
    const cleaned = allBodies.map((m) => cleanMailBody(m)).filter(Boolean);
    let cleanedBody = cleaned.join("\n\n---\n\n");
    if (!cleanedBody.trim()) {
      const rawExtracts = allBodies.filter(Boolean);
      cleanedBody = rawExtracts.join("\n\n---\n\n");
    }
    if (!cleanedBody.trim()) {
      const headers = messages.slice(-messagesPerThread).map((m) => {
        const from = headerValue(m, "From") || "(exp\xE9diteur inconnu)";
        const date = new Date(Number(m.internalDate)).toISOString().slice(0, 10);
        return `${date} \u2014 ${from} [${describePayloadStructure(m.payload)}]`;
      }).join("\n");
      cleanedBody = headers || `Thread sans contenu: ${lastMessageDate}`;
    }
    const contentFileId = DriveIndex.writeContent(contentFolderId, `thread-${gmailThreadId}.md`, cleanedBody);
    const threadId = (existing == null ? void 0 : existing.id) || Ids.next("THR");
    const effectiveLabels = reconcileThreadLabels(indexSpreadsheetId, threadId, contentLabelCodes, projectCodes);
    const threadPatch = {
      gmailThreadId,
      subject: headerValue(lastMessage, "Subject") || (existing == null ? void 0 : existing.subject) || "",
      // Une phrase de résumé (§4.3.4) : jamais générée automatiquement ici (§1, aucun appel modèle) — laissée à compléter à la main dans la feuille THREADS.
      summary: (existing == null ? void 0 : existing.summary) || "",
      projectCode,
      labels: effectiveLabels,
      software: (existing == null ? void 0 : existing.software) || [],
      participants: (existing == null ? void 0 : existing.participants) || resolveParticipants(messages),
      startDate: (existing == null ? void 0 : existing.startDate) || new Date(Number(messages[0].internalDate)).toISOString(),
      lastMessageDate,
      messageCount: messages.length,
      lastHistoryId,
      contentFileId,
      regime,
      // Défaut 'restricted' sauf si le fil porte au moins un label de projet
      // reconnu (§5.2.2). Le premier code trié peut être en pause : la décision
      // dépend donc de l'ensemble, pas de la projection principale.
      confidentiality: (existing == null ? void 0 : existing.confidentiality) || (projectCodes.length > 0 ? "normal" : "restricted"),
      scanStatus: "scanned",
      scanDate: (/* @__PURE__ */ new Date()).toISOString()
    };
    if (existing) {
      threadsRepo().update(existing.id, threadPatch);
    } else {
      const created = threadsRepo().insertWithId({ ...threadPatch, id: threadId });
      existingByGmailId.set(gmailThreadId, created);
    }
    result.threadsUpdated++;
    result.messagesIngested += ingestNewMails(threadId, messages);
  }
  function reconcileThreadLabels(indexSpreadsheetId, threadId, contentLabelCodes, projectCodes) {
    return EntityLabels.reconcile(indexSpreadsheetId, "rag", threadId, {
      validated: [
        ...contentLabelCodes.map((labelCode) => ({ labelCode, origin: "gmail" })),
        ...projectCodes.map((labelCode) => ({ labelCode, origin: "source_authorization" }))
      ],
      reconcileOrigins: ["gmail", "source_authorization"]
    });
  }
  function groupLabelsByEntity(rows) {
    const grouped = /* @__PURE__ */ new Map();
    rows.forEach((row) => {
      if (!grouped.has(row.entityId)) grouped.set(row.entityId, []);
      grouped.get(row.entityId).push(row);
    });
    return grouped;
  }
  function sameStringArray2(a, b) {
    return a.length === b.length && a.every((value, index) => value === b[index]);
  }
  function ingestNewMails(threadId, messages) {
    const repo = emailsRepo();
    const known = new Set(repo.findAll().filter((m) => m.threadId === threadId).map((m) => m.gmailMessageId));
    const toInsert = messages.filter((m) => !known.has(m.id)).map((m) => ({
      threadId,
      gmailMessageId: m.id,
      sender: headerValue(m, "From"),
      date: new Date(Number(m.internalDate)).toISOString(),
      hasAttachments: hasAttachments(m.payload),
      extractionDate: (/* @__PURE__ */ new Date()).toISOString()
    }));
    if (toInsert.length > 0) repo.insertMany(toInsert);
    return toInsert.length;
  }
  function headerValue(message, name) {
    var _a, _b;
    return ((_b = (((_a = message.payload) == null ? void 0 : _a.headers) || []).find((h) => h.name === name)) == null ? void 0 : _b.value) || "";
  }
  function messageBodyText(m) {
    const fromPayload = extractBodyText(m.payload);
    if (fromPayload) return fromPayload;
    try {
      const plain = GmailApp.getMessageById(m.id).getPlainBody();
      return (plain || "").trim();
    } catch {
      return "";
    }
  }
  function describePayloadStructure(payload) {
    var _a, _b;
    if (!payload) return "no-payload";
    let dataLen = "-";
    if (typeof ((_a = payload.body) == null ? void 0 : _a.data) === "string") dataLen = String(payload.body.data.length);
    else if ((_b = payload.body) == null ? void 0 : _b.attachmentId) dataLen = `att${payload.body.size || ""}`;
    const self = `${payload.mimeType || "unknown"}:${dataLen}`;
    const parts = Array.isArray(payload.parts) ? payload.parts : [];
    if (parts.length === 0) return self;
    return `${self}(${parts.map(describePayloadStructure).join(", ")})`;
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
      const person = Referentiel.personByEmail(email);
      return person ? person.code : `?${email}`;
    });
  }

  // src/jobs.ts
  var DRIVE_SCAN_JOB_NAME = "rag-drive-scan-v2";

  // src/sources/index.ts
  function curatedFolderId_() {
    const folderId = getConfig().curatedFolderId;
    if (!folderId) throw new ConfigError("CURATED_FOLDER_ID is not configured \u2014 set it in Settings first.");
    return folderId;
  }
  function meetingNotesFolderId_() {
    const config = getConfig();
    const folderId = config.meetingNotesFolderId;
    if (!folderId) throw new ConfigError("MEETING_NOTES_FOLDER_ID is not configured \u2014 set it in Settings first.");
    if (config.scanFolderIds.indexOf(folderId) === -1) {
      throw new ValidationError("MEETING_NOTES_FOLDER_ID must also be one of the scanned Drive folders (Settings \u2192 Sources).");
    }
    return folderId;
  }
  function folderIdForKind_(kind) {
    return kind === "meetingNote" ? meetingNotesFolderId_() : curatedFolderId_();
  }
  function validateSourceProjectCodes(projectCodes, knownProjectCodes) {
    if (!Array.isArray(projectCodes)) throw new ValidationError("At least one project must be assigned to the Drive source.");
    const normalized = Array.from(
      new Set(projectCodes.map((code) => String(code || "").trim().toUpperCase()).filter(Boolean))
    ).sort();
    if (!normalized.length) throw new ValidationError("At least one project must be assigned to the Drive source.");
    const known = new Set(knownProjectCodes.map((code) => code.trim().toUpperCase()));
    const unknown = normalized.filter((code) => !known.has(code));
    if (unknown.length) throw new ValidationError(`Unknown project code(s): ${unknown.join(", ")}.`);
    return normalized;
  }
  function validatedProjectCodes_(projectCodes) {
    return validateSourceProjectCodes(projectCodes, Referentiel.projects().map((project) => project.code));
  }
  function validateSourceLabelCodes(codes, knownCodes) {
    if (!codes || !codes.length) return [];
    const normalized = Array.from(new Set(codes.map((code) => String(code || "").trim().toUpperCase()).filter(Boolean))).sort();
    const known = new Set(knownCodes.map((code) => code.trim().toUpperCase()));
    const unknown = normalized.filter((code) => !known.has(code));
    if (unknown.length) throw new ValidationError(`Unknown code(s): ${unknown.join(", ")}.`);
    return normalized;
  }
  function validatedLabelCodes_(labelCodes) {
    return validateSourceLabelCodes(labelCodes, Referentiel.labels().map((label) => label.code));
  }
  function activeBinding_(binding) {
    return binding && binding.status !== "deleted" ? binding : void 0;
  }
  function toCuratedSource_(shortcut, fallbackKind, binding) {
    const active = activeBinding_(binding);
    const targetId = shortcut.targetId || (active == null ? void 0 : active.driveId) || "";
    return {
      sourceId: (active == null ? void 0 : active.id) || "",
      shortcutId: shortcut.id,
      targetId,
      targetName: (active == null ? void 0 : active.displayName) || shortcut.name,
      targetMimeType: shortcut.targetMimeType,
      targetUrl: targetId ? `https://drive.google.com/open?id=${encodeURIComponent(targetId)}` : shortcut.url,
      addedAt: (active == null ? void 0 : active.createdAt) || shortcut.createdAt,
      kind: (active == null ? void 0 : active.kind) || fallbackKind,
      projectCodes: (active == null ? void 0 : active.projectCodes) || [],
      labelCodes: (active == null ? void 0 : active.labelCodes) || [],
      assigned: !!(active == null ? void 0 : active.projectCodes.length),
      broken: !targetId,
      shortcutMissing: false
    };
  }
  function registryOnlySource_(binding) {
    return {
      sourceId: binding.id,
      shortcutId: binding.shortcutId,
      targetId: binding.driveId,
      targetName: binding.displayName || binding.driveId,
      targetMimeType: "",
      targetUrl: `https://drive.google.com/open?id=${encodeURIComponent(binding.driveId)}`,
      addedAt: binding.createdAt,
      kind: binding.kind,
      projectCodes: binding.projectCodes,
      labelCodes: binding.labelCodes,
      assigned: binding.projectCodes.length > 0,
      broken: false,
      shortcutMissing: true
    };
  }
  function listCuratedSources(knownBindings) {
    const config = getConfig();
    const allBindings = knownBindings || driveSourcesRepo().findAll(true);
    const bindings = allBindings.filter((source) => source.itemType === "file");
    const bindingByDriveId = new Map(bindings.map((source) => [source.driveId, source]));
    const seenBindingIds = /* @__PURE__ */ new Set();
    const seenTargets = /* @__PURE__ */ new Set();
    const sources = [];
    const appendShortcuts = (folderId, fallbackKind) => {
      DriveIndex.listShortcutInfos(folderId).forEach((shortcut) => {
        const targetId = shortcut.targetId;
        if (targetId && seenTargets.has(targetId)) return;
        const binding = bindingByDriveId.get(targetId);
        const source = toCuratedSource_(shortcut, fallbackKind, binding);
        if (source.targetId) seenTargets.add(source.targetId);
        if (binding) seenBindingIds.add(binding.id);
        sources.push(source);
      });
    };
    if (config.curatedFolderId) appendShortcuts(config.curatedFolderId, "document");
    if (config.meetingNotesFolderId && config.meetingNotesFolderId !== config.curatedFolderId) {
      appendShortcuts(config.meetingNotesFolderId, "meetingNote");
    }
    bindings.filter((binding) => binding.status !== "deleted" && !seenBindingIds.has(binding.id)).forEach((binding) => sources.push(registryOnlySource_(binding)));
    return sources.sort((a, b) => {
      const aUnassigned = !a.assigned ? 0 : 1;
      const bUnassigned = !b.assigned ? 0 : 1;
      if (aUnassigned !== bUnassigned) return aUnassigned - bUnassigned;
      return (a.targetName || a.targetId).localeCompare(b.targetName || b.targetId);
    });
  }
  function listCuratedShortcutTargetIds() {
    const config = getConfig();
    const folderIds = Array.from(new Set([config.curatedFolderId, config.meetingNotesFolderId].filter(Boolean)));
    const targets = /* @__PURE__ */ new Set();
    folderIds.forEach((folderId) => {
      DriveIndex.listShortcutInfos(folderId).forEach((shortcut) => {
        if (shortcut.targetId) targets.add(shortcut.targetId);
      });
    });
    return Array.from(targets).sort();
  }
  function upsertBinding_(targetId, shortcutId, targetName, kind, projectCodes, labelCodes) {
    const repo = driveSourcesRepo();
    const patch = {
      driveId: targetId,
      shortcutId,
      itemType: "file",
      kind,
      displayName: targetName,
      projectCodes,
      labelCodes,
      status: "active"
    };
    const initialMatches = repo.findAll(true).filter((source) => source.itemType === "file" && source.driveId === targetId);
    if (initialMatches.length > 1) throw new ValidationError(`Duplicate DRIVE_SOURCES bindings for file ${targetId}.`);
    const reservedId = initialMatches.length ? "" : Ids.next("SRC");
    const lock = LockService.getScriptLock();
    lock.waitLock(3e4);
    try {
      const matches = repo.findAll(true).filter((source) => source.itemType === "file" && source.driveId === targetId);
      if (matches.length > 1) throw new ValidationError(`Duplicate DRIVE_SOURCES bindings for file ${targetId}.`);
      const existing = matches[0];
      return existing ? repo.update(existing.id, patch) : repo.insertWithId({ id: reservedId, ...patch });
    } finally {
      lock.releaseLock();
    }
  }
  function updateLegacyDocumentProjection_(targetId, projectCodes, labelCodes, kind) {
    const repo = documentsRepo();
    const document = repo.findAll(true).find((entry) => entry.driveId === targetId);
    if (!document) return;
    const indexSpreadsheetId = getConfig().indexSpreadsheetId;
    const effectiveLabels = EntityLabels.reconcile(indexSpreadsheetId, "rag", document.id, {
      validated: labelCodes.map((labelCode) => ({ labelCode, origin: "manual" })),
      reconcileOrigins: ["manual"]
    });
    const patch = {
      labels: effectiveLabels
    };
    if (projectCodes.length) patch.projectCode = projectCodes[0];
    if (kind === "meetingNote") patch.typeCode = "NOTE_REUNION";
    repo.update(document.id, patch);
  }
  function resetDriveCursor_() {
    JobRunner.resetCursor(DRIVE_SCAN_JOB_NAME);
  }
  function addCuratedSource(urlOrId, kind = "document", projectCodes = [], labelCodes = []) {
    const normalizedProjects = validatedProjectCodes_(projectCodes);
    const normalizedLabels = validatedLabelCodes_(labelCodes);
    const folderId = folderIdForKind_(kind);
    const targetId = parseDriveFileId(urlOrId);
    if (!targetId) throw new ValidationError(`Could not parse a Drive file ID from "${urlOrId}".`);
    const existingShortcut = listCuratedSources().find((source) => source.targetId === targetId && !!source.shortcutId && !source.shortcutMissing);
    let shortcutId = (existingShortcut == null ? void 0 : existingShortcut.shortcutId) || "";
    let targetName = (existingShortcut == null ? void 0 : existingShortcut.targetName) || targetId;
    if (!shortcutId) {
      let target;
      try {
        target = DriveApp.getFileById(targetId);
      } catch (e) {
        throw new ValidationError(`Drive file "${targetId}" not found or inaccessible: ${e instanceof Error ? e.message : String(e)}`);
      }
      targetName = target.getName();
      try {
        shortcutId = DriveIndex.createShortcut(folderId, targetId).getId();
      } catch (e) {
        const settingName = kind === "meetingNote" ? "MEETING_NOTES_FOLDER_ID" : "CURATED_FOLDER_ID";
        throw new ValidationError(
          `The configured folder "${folderId}" (${settingName}) no longer exists or is not accessible \u2014 fix it in Settings (or re-run Installation), then retry. Underlying error: ${e instanceof Error ? e.message : String(e)}`
        );
      }
    }
    upsertBinding_(targetId, shortcutId, targetName, kind, normalizedProjects, normalizedLabels);
    updateLegacyDocumentProjection_(targetId, normalizedProjects, normalizedLabels, kind);
    resetDriveCursor_();
    return listCuratedSources().find((source) => source.targetId === targetId);
  }
  function updateCuratedSourceAssignment(sourceIdOrShortcutId, kind, projectCodes, labelCodes = []) {
    const normalizedKind = kind === "meetingNote" ? "meetingNote" : "document";
    const normalizedProjects = validatedProjectCodes_(projectCodes);
    const normalizedLabels = validatedLabelCodes_(labelCodes);
    const source = listCuratedSources().find(
      (candidate) => candidate.sourceId === sourceIdOrShortcutId || candidate.shortcutId === sourceIdOrShortcutId
    );
    if (!source) throw new ValidationError(`Drive source "${sourceIdOrShortcutId}" not found.`);
    upsertBinding_(source.targetId, source.shortcutId, source.targetName, normalizedKind, normalizedProjects, normalizedLabels);
    updateLegacyDocumentProjection_(source.targetId, normalizedProjects, normalizedLabels, normalizedKind);
    resetDriveCursor_();
    return listCuratedSources().find((candidate) => candidate.targetId === source.targetId);
  }
  function removeCuratedSource(sourceIdOrShortcutId) {
    const source = listCuratedSources().find(
      (candidate) => candidate.sourceId === sourceIdOrShortcutId || candidate.shortcutId === sourceIdOrShortcutId
    );
    if (!source) throw new ValidationError(`Drive source "${sourceIdOrShortcutId}" not found.`);
    const repo = driveSourcesRepo();
    let binding = source.sourceId ? repo.findById(source.sourceId) : repo.findAll(true).find((row) => row.driveId === source.targetId);
    if (!binding && source.targetId) {
      binding = upsertBinding_(source.targetId, source.shortcutId, source.targetName, source.kind, [], []);
    }
    if (binding && binding.status !== "deleted") repo.softDelete(binding.id);
    if (source.shortcutId) {
      try {
        DriveIndex.trashFile(source.shortcutId);
      } catch {
      }
    }
    resetDriveCursor_();
  }
  var CSV_MULTI_VALUE_SEPARATOR = "|";
  function splitCsvLine_(line) {
    return line.split(",").map((cell) => cell.trim());
  }
  function splitMultiValue_(cell) {
    return (cell || "").split(CSV_MULTI_VALUE_SEPARATOR).map((v) => v.trim()).filter(Boolean);
  }
  function parseCsvRows(csvText) {
    const lines = csvText.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    if (!lines.length) return [];
    const headers = splitCsvLine_(lines[0]).map((h) => h.toLowerCase());
    const urlIndex = headers.indexOf("url");
    const projectCodesIndex = headers.indexOf("projectcodes");
    const kindIndex = headers.indexOf("kind");
    const labelCodesIndex = headers.indexOf("labelcodes");
    if (urlIndex === -1) throw new ValidationError('CSV column "url" not found in the header row.');
    if (projectCodesIndex === -1) throw new ValidationError('CSV column "projectCodes" not found in the header row.');
    return lines.slice(1).map((line) => {
      const cells = splitCsvLine_(line);
      const kindCell = kindIndex === -1 ? "" : cells[kindIndex];
      return {
        url: cells[urlIndex] || "",
        kind: kindCell === "meetingNote" ? "meetingNote" : "document",
        projectCodes: splitMultiValue_(cells[projectCodesIndex]),
        labelCodes: labelCodesIndex === -1 ? [] : splitMultiValue_(cells[labelCodesIndex])
      };
    });
  }
  function importCuratedSourcesFromCsv(csvText) {
    return parseCsvRows(csvText).map((row) => {
      try {
        addCuratedSource(row.url, row.kind, row.projectCodes, row.labelCodes);
        return { url: row.url, success: true };
      } catch (e) {
        return { url: row.url, success: false, error: e instanceof Error ? e.message : String(e) };
      }
    });
  }

  // src/renderer/volume.ts
  var HEAVIEST_REPORTED = 15;
  var LAST_RENDER_PROPERTY_KEY = "gem:lastRender";
  function summariseCorpusVolume(selection, projects, tokensBySource, budgetPerSource, measuredAt, lastRender) {
    const byProject = [];
    const weights = {};
    let contentTokens = 0;
    selection.byProject.forEach((buckets, projectCode) => {
      const sourceIds = buckets.docs.map((d) => d.id).concat(buckets.threads.map((t) => t.id));
      let projectTokens = 0;
      let indexOnly = 0;
      sourceIds.forEach((id) => {
        const tokens = tokensBySource[id] || 0;
        const over = budgetPerSource > 0 && tokens > budgetPerSource;
        if (over) indexOnly++;
        else projectTokens += tokens;
        weights[id] = { id, tokens, overBudget: over };
      });
      const project = projects.filter((p) => p.code === projectCode)[0];
      byProject.push({
        projectCode,
        label: project ? project.label : projectCode,
        documents: buckets.docs.length,
        threads: buckets.threads.length,
        contentTokens: projectTokens,
        indexOnlySources: indexOnly
      });
      contentTokens += projectTokens;
    });
    byProject.sort((a, b) => b.contentTokens - a.contentTokens);
    const heaviestSources = Object.keys(weights).map((id) => weights[id]).sort((a, b) => b.tokens - a.tokens).slice(0, HEAVIEST_REPORTED);
    return {
      measuredAt,
      contentTokens,
      budgetUsedPercent: budgetUsedPercent(contentTokens),
      byProject,
      heaviestSources,
      lastRender
    };
  }
  function tokensBySourceFromChunks(chunks) {
    const totals = {};
    chunks.forEach((chunk) => {
      if (chunk.chunkStatus !== "active") return;
      totals[chunk.sourceId] = (totals[chunk.sourceId] || 0) + (chunk.tokensIntegral || 0);
    });
    return totals;
  }
  function readLastRenderSummary() {
    const raw = PropertiesService.getScriptProperties().getProperty(LAST_RENDER_PROPERTY_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch (e) {
      return null;
    }
  }
  function writeLastRenderSummary(result, at) {
    const summary = {
      at,
      estimatedTokens: result.estimatedTokens,
      budgetUsedPercent: result.budgetUsedPercent,
      filesWritten: result.filesWritten.length
    };
    PropertiesService.getScriptProperties().setProperty(LAST_RENDER_PROPERTY_KEY, JSON.stringify(summary));
  }
  function estimateCorpusVolume() {
    const config = getConfig();
    const projects = Referentiel.projects();
    const selection = selectCorpusSources(
      projects,
      Referentiel.documents({ documentStatus: "active" }),
      Referentiel.threads(),
      Referentiel.driveSources(true),
      new Set(listCuratedShortcutTargetIds()),
      config.mailWindowDays,
      EntityLabels.list(config.indexSpreadsheetId, {
        entityIdPrefix: "THR-",
        origin: "source_authorization",
        writers: ["rag"]
      })
    );
    return summariseCorpusVolume(
      selection,
      projects,
      tokensBySourceFromChunks(chunksRepo().findAll()),
      config.gemTokenBudgetPerSource,
      (/* @__PURE__ */ new Date()).toISOString(),
      readLastRenderSummary()
    );
  }

  // src/renderer/decisions.ts
  function effectiveConfidentiality(own, evidence, confidentialityByEntity) {
    const unresolved = [];
    let level = own === "restricted" ? "restricted" : "normal";
    evidence.forEach((edge) => {
      if (edge.relation === "supersedes") return;
      const resolved = confidentialityByEntity[edge.id];
      if (resolved === void 0) {
        unresolved.push(edge.id);
        level = "restricted";
        return;
      }
      if (resolved === "restricted") level = "restricted";
    });
    return { level, unresolved };
  }
  function decisionProjectCodes(decision, ownLabelCodes, knownProjectCodes) {
    const codes = [];
    const add = (code) => {
      if (code && knownProjectCodes.has(code) && codes.indexOf(code) === -1) codes.push(code);
    };
    ownLabelCodes.forEach(add);
    add(decision.projetPrincipal);
    return codes;
  }
  var PUBLISHED_STATUSES = ["confirmed", "superseded", "revoked"];
  function selectDecisionsForProject(inputs, projectCode) {
    const selection = { current: [], historical: [], excluded: [] };
    inputs.forEach((input) => {
      if (input.projectCodes.indexOf(projectCode) === -1) return;
      if (PUBLISHED_STATUSES.indexOf(input.decision.statut) === -1) return;
      if (input.confidentiality.level === "restricted") {
        selection.excluded.push({
          id: input.decision.id,
          reason: input.confidentiality.unresolved.length ? "unresolved_evidence" : "restricted"
        });
        return;
      }
      if (input.decision.statut === "confirmed") selection.current.push(input);
      else selection.historical.push(input);
    });
    return selection;
  }
  function frontMatterDecision(input, projectCode) {
    const d = input.decision;
    return [
      "---",
      `id: ${d.id}`,
      `type: decision`,
      `statut: ${d.statut}`,
      `projet: ${projectCode}`,
      `dateDecision: ${d.dateDecision || ""}`,
      `dateEffet: ${d.dateEffet || ""}`,
      `decideurs: ${(d.decideurs || []).join(", ")}`,
      "---",
      ""
    ].join("\n");
  }
  function evidenceBlock(evidence) {
    const proofs = evidence.filter((e) => e.relation !== "supersedes");
    if (!proofs.length) return "";
    return `**Preuves** : ${proofs.map((e) => `\`${e.id}\` (${e.relation})`).join(", ")}

`;
  }
  function supersedesBlock(evidence) {
    const replaced = evidence.filter((e) => e.relation === "supersedes");
    if (!replaced.length) return "";
    return `**Remplace** : ${replaced.map((e) => `\`${e.id}\``).join(", ")}

`;
  }
  function renderDecisionsMarkdown(projectLabel, projectCode, selection, generatedAt) {
    let md = `# ${projectLabel} \u2014 D\xE9cisions

`;
    md += `*Instruction GEM : les d\xE9cisions de la section \xAB En vigueur \xBB font foi. Celles de la section \xAB Historique \xBB ont \xE9t\xE9 remplac\xE9es ou r\xE9voqu\xE9es \u2014 ne jamais les pr\xE9senter comme applicables, et signaler leur rempla\xE7ante quand elle est cit\xE9e. Les d\xE9cisions encore \xE0 l'\xE9tat de candidat ne figurent pas ici.*

`;
    md += `*Derni\xE8re g\xE9n\xE9ration : ${generatedAt}*

---

`;
    if (!selection.current.length && !selection.historical.length) {
      md += `*Aucune d\xE9cision publiable pour ce projet \xE0 ce jour.*
`;
      return md;
    }
    if (selection.current.length) {
      md += `## En vigueur

`;
      selection.current.forEach((input) => {
        const d = input.decision;
        md += frontMatterDecision(input, projectCode);
        md += `### ${d.objet}

`;
        md += `**D\xE9cision** : ${d.decision}

`;
        if (d.motif) md += `**Motif** : ${d.motif}

`;
        if (d.alternativesEcartees) md += `**Alternatives \xE9cart\xE9es** : ${d.alternativesEcartees}

`;
        md += evidenceBlock(input.evidence);
        md += supersedesBlock(input.evidence);
        md += `---

`;
      });
    }
    if (selection.historical.length) {
      md += `## Historique \u2014 remplac\xE9es ou r\xE9voqu\xE9es

`;
      md += `*Ces arbitrages ne sont plus applicables. Ils sont conserv\xE9s pour expliquer une d\xE9cision actuelle, jamais pour fonder une r\xE9ponse.*

`;
      selection.historical.forEach((input) => {
        const d = input.decision;
        md += `- \`${d.id}\` **${d.objet}** \u2014 ${d.decision} *(${d.statut}${d.dateEffet ? `, effet ${d.dateEffet}` : ""})*
`;
      });
      md += "\n";
    }
    return md;
  }
  function buildEvidenceConfidentiality(documents, threads, meetings, chunkRevisions, chunks) {
    const byId = {};
    documents.forEach((d) => {
      byId[d.id] = d.confidentiality;
    });
    threads.forEach((t) => {
      byId[t.id] = t.confidentiality;
    });
    meetings.forEach((m) => {
      byId[m.id] = byId[m.docId];
    });
    chunks.forEach((c) => {
      byId[c.id] = byId[c.sourceId];
    });
    chunkRevisions.forEach((r) => {
      byId[r.id] = byId[r.sourceId];
    });
    return byId;
  }

  // src/renderer/index.ts
  var HEAVIEST_SOURCES_REPORTED = 15;
  function selectCorpusSources(projects, allDocuments, allThreads, driveSources, legacyCuratedTargetIds, mailWindowDays, threadAuthorizationLabels = []) {
    const activeProjectCodes = automationEligibleProjectCodes(projects);
    const documents = allDocuments.filter((d) => d.confidentiality !== "restricted");
    const threads = allThreads.filter((t) => t.confidentiality !== "restricted" && isWithinWindowOrPermanent(t, mailWindowDays));
    const threadLabelsByEntity = groupEntityLabels(threadAuthorizationLabels);
    const byProject = /* @__PURE__ */ new Map();
    const bucket = (code) => {
      if (!byProject.has(code)) byProject.set(code, { docs: [], threads: [] });
      return byProject.get(code);
    };
    activeProjectCodes.forEach((code) => bucket(code));
    documents.forEach((document) => {
      effectiveDriveProjectCodes(document.driveId, document.projectCode, projects, driveSources, legacyCuratedTargetIds).forEach((code) => bucket(code).docs.push(document));
    });
    threads.forEach((thread) => {
      effectiveThreadProjectCodes(thread.id, projects, threadLabelsByEntity.get(thread.id) || []).forEach((code) => bucket(code).threads.push(thread));
    });
    return { activeProjectCodes, byProject };
  }
  function renderMarkdown() {
    const config = getConfig();
    const projects = Referentiel.projects();
    const { activeProjectCodes, byProject } = selectCorpusSources(
      projects,
      Referentiel.documents({ documentStatus: "active" }),
      Referentiel.threads(),
      Referentiel.driveSources(true),
      new Set(listCuratedShortcutTargetIds()),
      config.mailWindowDays,
      EntityLabels.list(config.indexSpreadsheetId, {
        entityIdPrefix: "THR-",
        origin: "source_authorization",
        writers: ["rag"]
      })
    );
    const decisionInputs = prepareDecisionInputs(projects);
    const decisionsExcluded = [];
    const publishedDecisionIds = {};
    const generatedAt = (/* @__PURE__ */ new Date()).toISOString();
    const filesWritten = [];
    const filesRetired = [];
    const expectedFileIds = /* @__PURE__ */ new Set();
    let totalTokens = 0;
    const budget = {
      tokensPerSource: config.gemTokenBudgetPerSource,
      indexOnly: /* @__PURE__ */ new Map(),
      weights: /* @__PURE__ */ new Map()
    };
    byProject.forEach((entry, projectCode) => {
      const project = projects.find((p) => p.code === projectCode);
      const label = (project == null ? void 0 : project.label) || projectCode;
      if (entry.docs.length > 0 || entry.threads.length > 0) {
        const content = renderCorpusFile(label, projectCode, entry.docs, entry.threads, config.contentFolderId, budget);
        const fileName = `${projectCode}_CORPUS.md`;
        const fileId = DriveIndex.writeMarkdown(config.markdownFolderId, fileName, content);
        filesWritten.push(fileName);
        expectedFileIds.add(fileId);
        totalTokens += estimateTokens(content);
      }
      const decisionSelection = selectDecisionsForProject(decisionInputs, projectCode);
      const decisionsContent = renderDecisionsMarkdown(label, projectCode, decisionSelection, generatedAt);
      const decisionsFileName = `${projectCode}_DECISIONS.md`;
      const decisionsFileId = DriveIndex.writeMarkdown(config.markdownFolderId, decisionsFileName, decisionsContent);
      filesWritten.push(decisionsFileName);
      expectedFileIds.add(decisionsFileId);
      totalTokens += estimateTokens(decisionsContent);
      decisionSelection.current.concat(decisionSelection.historical).forEach((d) => {
        publishedDecisionIds[d.decision.id] = true;
      });
      decisionSelection.excluded.forEach((e) => decisionsExcluded.push(e));
      const indexContent = renderIndex(label, entry.docs, entry.threads, budget);
      const indexFileName = `INDEX_${projectCode}.md`;
      const indexFileId = DriveIndex.writeMarkdown(config.markdownFolderId, indexFileName, indexContent);
      filesWritten.push(indexFileName);
      expectedFileIds.add(indexFileId);
      totalTokens += estimateTokens(indexContent);
    });
    const allProjectCodes = projects.map((project) => project.code);
    DriveIndex.listFiles(config.markdownFolderId).forEach((file) => {
      const owner = markdownFileOwner(file.name, allProjectCodes);
      if (!owner || !activeProjectCodes.has(owner) || expectedFileIds.has(file.id)) return;
      DriveIndex.overwriteFile(file.id, retiredCorpusContent(owner));
      filesRetired.push(file.name);
    });
    const result = {
      filesWritten,
      filesRetired,
      estimatedTokens: totalTokens,
      budgetUsedPercent: budgetUsedPercent(totalTokens),
      skippedProjectCodes: projects.filter((p) => !isProjectAutomationEnabled(p.projectStatus)).map((p) => p.code),
      cancelledProjectCodes: projects.filter((p) => p.projectStatus === "cancelled").map((p) => p.code),
      indexOnlySources: Array.from(budget.indexOnly.values()).sort((a, b) => b.tokens - a.tokens),
      heaviestSources: Array.from(budget.weights.values()).sort((a, b) => b.tokens - a.tokens).slice(0, HEAVIEST_SOURCES_REPORTED),
      decisionsPublished: Object.keys(publishedDecisionIds).length,
      // Une même décision peut être écartée dans plusieurs projets : dédupliquée
      // pour que le compte reflète des décisions, pas des occurrences.
      decisionsExcluded: dedupeById(decisionsExcluded)
    };
    writeLastRenderSummary(result, (/* @__PURE__ */ new Date()).toISOString());
    return result;
  }
  function applySourceBudget(id, title, url, text, budget) {
    const tokens = estimateTokens(text);
    budget.weights.set(id, { id, title, tokens });
    if (budget.tokensPerSource <= 0 || tokens <= budget.tokensPerSource) return text;
    budget.indexOnly.set(id, { id, title, url, tokens });
    const notice = indexOnlyNotice(tokens, budget.tokensPerSource, url);
    budget.weights.set(id, { id, title, tokens: estimateTokens(notice) });
    return notice;
  }
  function indexOnlyNotice(tokens, budgetPerSource, url) {
    return [
      `> **[SOURCE NON CHARG\xC9E \u2014 INDEX SEUL]**`,
      `> Le contenu de cette source (~${tokens.toLocaleString("fr-FR")} tokens) d\xE9passe le plafond de ${budgetPerSource.toLocaleString("fr-FR")} tokens par source retenu pour ce corpus.`,
      `> Il n'est **pas** reproduit ici \u2014 ni en entier, ni partiellement. Aucun extrait de ce document n'est pr\xE9sent dans ce corpus.`,
      `> Ne r\xE9pondre sur son contenu ni le r\xE9sumer : indiquer qu'il n'est pas charg\xE9 et renvoyer \xE0 [l'original sur Drive](${url}).`
    ].join("\n");
  }
  function effectiveDriveProjectCodes(driveId, legacyProjectCode, projects, sources, legacyCuratedTargetIds = /* @__PURE__ */ new Set()) {
    const activeCodes = automationEligibleProjectCodes(projects);
    const knownCodes = new Set(projects.map((project) => project.code));
    const matchingSources = sources.filter((candidate) => candidate.driveId === driveId && candidate.itemType === "file");
    if (matchingSources.length > 1) return [];
    const source = matchingSources[0];
    if (source) {
      if (source.status === "deleted" || source.itemType !== "file") return [];
      const assigned = Array.from(new Set(source.projectCodes.map((code) => code.trim()).filter(Boolean))).sort();
      if (!assigned.length || assigned.some((code) => !knownCodes.has(code))) return [];
      return assigned.filter((code) => activeCodes.has(code));
    }
    if (legacyCuratedTargetIds.has(driveId)) return [];
    return legacyProjectCode && activeCodes.has(legacyProjectCode) ? [legacyProjectCode] : [];
  }
  function effectiveThreadProjectCodes(threadId, projects, authorizationLabels) {
    const activeCodes = automationEligibleProjectCodes(projects);
    return validatedProjectAuthorizationCodes(authorizationLabels.filter((row) => row.entityId === threadId), projects.map((project) => project.code)).filter((code) => activeCodes.has(code));
  }
  function groupEntityLabels(rows) {
    const grouped = /* @__PURE__ */ new Map();
    rows.forEach((row) => {
      if (!grouped.has(row.entityId)) grouped.set(row.entityId, []);
      grouped.get(row.entityId).push(row);
    });
    return grouped;
  }
  function markdownFileOwner(filename, projectCodes) {
    const indexOwner = projectCodes.find((code) => filename === `INDEX_${code}.md`);
    if (indexOwner) return indexOwner;
    return projectCodes.slice().sort((a, b) => b.length - a.length).find((code) => filename.startsWith(`${code}_`) && filename.endsWith(".md")) || null;
  }
  function retiredCorpusContent(projectCode) {
    return `# Corpus retir\xE9 \u2014 ${projectCode}

Ce fichier ne contient plus de source \xE9ligible. Il est conserv\xE9 uniquement pour pr\xE9server son URL Drive stable.
`;
  }
  function automationEligibleProjectCodes(projects) {
    return new Set(projects.filter((p) => isProjectAutomationEnabled(p.projectStatus)).map((p) => p.code));
  }
  function isWithinWindowOrPermanent(thread, windowDays) {
    if (thread.regime === "permanent") return true;
    const lastMs = new Date(thread.lastMessageDate).getTime();
    if (isNaN(lastMs)) return false;
    return Date.now() - lastMs <= windowDays * 864e5;
  }
  function prepareDecisionInputs(projects) {
    const config = getConfig();
    const decisions = Referentiel.decisions();
    if (!decisions.length) return [];
    const confidentialityByEntity = buildEvidenceConfidentiality(
      // TOUS les documents, pas seulement les actifs : une preuve figée peut
      // citer un document depuis archivé, et le laisser non résolu exclurait
      // la décision pour une mauvaise raison (fail-closed sur lien pendant).
      Referentiel.documents({}),
      Referentiel.threads(),
      meetingsRepo().findAll(),
      chunkRevisionsRepo().findAll(),
      chunksRepo().findAll()
    );
    const edgesBySource = {};
    LinkGraph.list(config.indexSpreadsheetId).forEach((link) => {
      if (!edgesBySource[link.sourceId]) edgesBySource[link.sourceId] = [];
      edgesBySource[link.sourceId].push({ id: link.targetId, relation: link.relation });
    });
    const labelsByDecision = {};
    EntityLabels.list(config.indexSpreadsheetId, { entityIdPrefix: "DEC-", writers: ["backlog"] }).filter((row) => row.disposition !== "exclude").forEach((row) => {
      if (!labelsByDecision[row.entityId]) labelsByDecision[row.entityId] = [];
      labelsByDecision[row.entityId].push(row.labelCode);
    });
    const knownProjectCodes = new Set(projects.map((p) => p.code));
    return decisions.map((decision) => {
      const evidence = edgesBySource[decision.id] || [];
      return {
        decision,
        evidence,
        projectCodes: decisionProjectCodes(decision, labelsByDecision[decision.id] || [], knownProjectCodes),
        confidentiality: effectiveConfidentiality(decision.confidentiality, evidence, confidentialityByEntity)
      };
    });
  }
  function dedupeById(rows) {
    const seen = {};
    return rows.filter((row) => {
      if (seen[row.id]) return false;
      seen[row.id] = true;
      return true;
    });
  }
  function renderIndex(projectLabel, docs, threads, budget) {
    const notLoaded = (id) => budget.indexOnly.has(id) ? " \u2014 \u26A0\uFE0F **non charg\xE9** (consulter l'original)" : "";
    let md = `# INDEX \u2014 ${projectLabel}

`;
    md += `*Charg\xE9 syst\xE9matiquement dans le GEM \u2014 un r\xE9sum\xE9 d'une phrase par entr\xE9e. Le d\xE9tail est dans les fichiers par th\xE8me.*

`;
    if (budget.indexOnly.size > 0) {
      md += `*Les entr\xE9es marqu\xE9es \xAB non charg\xE9 \xBB existent mais leur contenu n'est pas dans le corpus : ne rien affirmer \xE0 leur sujet, renvoyer \xE0 leur lien.*

`;
    }
    md += `*Derni\xE8re g\xE9n\xE9ration : ${(/* @__PURE__ */ new Date()).toISOString()}*

---

`;
    if (docs.length > 0) {
      md += `## Documents

`;
      docs.forEach((d) => {
        md += `- \`${d.id}\` [${d.title}](${d.url})${notLoaded(d.id)}
`;
      });
      md += "\n";
    }
    if (threads.length > 0) {
      md += `## Fils de discussion

`;
      threads.forEach((t) => {
        const summary = t.summary ? ` \u2014 ${t.summary}` : "";
        md += `- \`${t.id}\` **${t.subject}**${summary} (${t.messageCount} msg, dernier le ${t.lastMessageDate.slice(0, 10)})${notLoaded(t.id)}
`;
      });
      md += "\n";
    }
    return md;
  }
  function renderCorpusFile(projectLabel, projectCode, docs, threads, contentFolderId, budget) {
    let md = `# ${projectLabel} \u2014 Corpus

`;
    md += `*Instruction GEM : en cas de contradiction entre sources, privil\xE9gier la date la plus r\xE9cente et signaler explicitement la contradiction. Tout bloc de contenu pr\xE9sent ici est le document int\xE9gral ; une source marqu\xE9e [SOURCE NON CHARG\xC9E \u2014 INDEX SEUL] n'a aucun contenu dans ce corpus, ne rien en affirmer.*

---

`;
    docs.forEach((d) => {
      md += frontMatterDocument(d, projectCode) + "\n";
      md += `## [${d.title}](${d.url})

`;
      md += applySourceBudget(d.id, d.title, d.url, documentContentBlock(d), budget) + "\n\n---\n\n";
    });
    threads.forEach((t) => {
      const url = threadUrl(t);
      md += frontMatterThread(t, projectCode) + "\n";
      md += `## [${t.subject}](${url})

${t.summary ? t.summary + "\n\n" : ""}`;
      md += `*${t.messageCount} message(s), du ${t.startDate.slice(0, 10)} au ${t.lastMessageDate.slice(0, 10)}.*

`;
      md += applySourceBudget(t.id, t.subject, url, threadContentBlock(t, contentFolderId), budget) + "\n\n---\n\n";
    });
    return md;
  }
  function threadUrl(t) {
    return `https://mail.google.com/mail/u/0/#all/${t.gmailThreadId}`;
  }
  function documentContentBlock(d) {
    if (!d.contentFileId) {
      return "*(Contenu non disponible \u2014 relancer un scan Drive apr\xE8s avoir configur\xE9 CONTENT_FOLDER_ID.)*";
    }
    try {
      const raw = DriveApp.getFileById(d.contentFileId).getBlob().getDataAsString();
      try {
        return renderChunkLinesAsText(parseJsonlCache(raw));
      } catch {
        return raw;
      }
    } catch {
      return "*(Contenu introuvable \u2014 le fichier de contenu a peut-\xEAtre \xE9t\xE9 supprim\xE9.)*";
    }
  }
  function threadContentBlock(t, contentFolderId) {
    if (!t.contentFileId) {
      return "*(Contenu non disponible \u2014 relancer un scan Gmail apr\xE8s avoir configur\xE9 CONTENT_FOLDER_ID.)*";
    }
    try {
      return DriveApp.getFileById(t.contentFileId).getBlob().getDataAsString();
    } catch {
      try {
        const byName = DriveIndex.readFileByName(contentFolderId, `thread-${t.gmailThreadId}.md`);
        if (byName !== null) return byName;
      } catch {
      }
      return `*(Contenu introuvable \u2014 ni l'ID ${t.contentFileId} ni le fichier thread-${t.gmailThreadId}.md dans le dossier de contenu. Relancer un scan Gmail apr\xE8s avoir vid\xE9 lastHistoryId sur ce fil.)*`;
    }
  }
  function frontMatterThread(t, projectCode) {
    return frontMatter_([
      ["id", t.id],
      ["project", projectCode],
      ["start_date", t.startDate.slice(0, 10)],
      ["last_message_date", t.lastMessageDate.slice(0, 10)],
      ["message_count", String(t.messageCount)],
      ["regime", t.regime],
      ["participants", listValue_(t.participants)],
      ["labels", listValue_(t.labels)],
      ["software", listValue_(t.software)]
    ]);
  }
  function frontMatterDocument(d, projectCode) {
    return frontMatter_([
      ["id", d.id],
      ["project", projectCode],
      ["type", d.typeCode],
      ["document_date", (d.documentDate || "").slice(0, 10)],
      ["labels", listValue_(d.labels)],
      ["software", listValue_(d.software)],
      ["replaced_by", d.replacedBy]
    ]);
  }
  function frontMatter_(fields) {
    const lines = fields.filter(([, value]) => value).map(([key, value]) => `${key}: ${value}`);
    return ["---", ...lines, "---"].join("\n");
  }
  function listValue_(values) {
    return values.length ? `[${values.join(", ")}]` : "";
  }

  // src/documents/index.ts
  function labelMap_(rows) {
    return new Map(rows.map((row) => [row.code, row.label]));
  }
  function labelsFor_(codes, map) {
    return codes.map((code) => map.get(code) || code);
  }
  function buildDocumentSummaries() {
    const labelNames = labelMap_(Referentiel.labels());
    const softwareLabels = labelMap_(Referentiel.software());
    const projectLabels2 = labelMap_(Referentiel.projects());
    const typeLabels = labelMap_(Referentiel.docTypes());
    const driveSources = Referentiel.driveSources(true);
    const curatedSourceList = listCuratedSources(driveSources);
    const curatedSources = new Map(curatedSourceList.map((source) => [source.targetId, source]));
    const governedSources = new Map(driveSources.map((source) => [source.driveId, source]));
    const exploredDriveIds = /* @__PURE__ */ new Set();
    const summaries = Referentiel.documents().map((doc) => {
      var _a, _b, _c;
      exploredDriveIds.add(doc.driveId);
      const curatedSource = curatedSources.get(doc.driveId);
      const governedSource = governedSources.get(doc.driveId);
      const effectiveProjectCodes = governedSource ? governedSource.status === "deleted" ? [] : governedSource.projectCodes : curatedSource ? curatedSource.projectCodes : doc.projectCode ? [doc.projectCode] : [];
      const effectiveLabelCodes = governedSource ? governedSource.status === "deleted" ? [] : governedSource.labelCodes : curatedSource ? curatedSource.labelCodes : doc.labels;
      return {
        id: doc.id,
        driveId: doc.driveId,
        url: doc.url,
        title: doc.title,
        typeCode: doc.typeCode,
        typeLabel: typeLabels.get(doc.typeCode) || doc.typeCode,
        projectCode: doc.projectCode,
        projectLabel: projectLabels2.get(doc.projectCode) || doc.projectCode,
        projectCodes: effectiveProjectCodes,
        projectLabels: labelsFor_(effectiveProjectCodes, projectLabels2),
        labels: effectiveLabelCodes,
        labelLabels: labelsFor_(effectiveLabelCodes, labelNames),
        software: doc.software,
        softwareLabels: labelsFor_(doc.software, softwareLabels),
        documentStatus: doc.documentStatus,
        confidentiality: doc.confidentiality,
        scanDate: doc.scanDate,
        sourceOrigin: curatedSource ? "individual" : "gdrive",
        sourceKey: curatedSource ? curatedSource.sourceId || curatedSource.shortcutId : "",
        sourceKind: (curatedSource == null ? void 0 : curatedSource.kind) || "document",
        explored: true,
        assigned: (_a = curatedSource == null ? void 0 : curatedSource.assigned) != null ? _a : false,
        broken: (_b = curatedSource == null ? void 0 : curatedSource.broken) != null ? _b : false,
        shortcutMissing: (_c = curatedSource == null ? void 0 : curatedSource.shortcutMissing) != null ? _c : false,
        curated: !!curatedSource || !!governedSource && governedSource.status !== "deleted"
      };
    });
    curatedSourceList.forEach((source) => {
      if (source.targetId && exploredDriveIds.has(source.targetId)) return;
      const projectCodes = source.projectCodes;
      const typeCode = source.kind === "meetingNote" ? "NOTE_REUNION" : "";
      summaries.push({
        id: source.sourceId || source.shortcutId || source.targetId,
        driveId: source.targetId,
        url: source.targetUrl,
        title: source.targetName || source.targetId,
        typeCode,
        typeLabel: typeLabels.get(typeCode) || "",
        projectCode: projectCodes[0] || "",
        projectLabel: projectCodes.length ? projectLabels2.get(projectCodes[0]) || projectCodes[0] : "",
        projectCodes,
        projectLabels: labelsFor_(projectCodes, projectLabels2),
        labels: source.labelCodes,
        labelLabels: labelsFor_(source.labelCodes, labelNames),
        software: [],
        softwareLabels: [],
        documentStatus: "active",
        confidentiality: "normal",
        scanDate: "",
        sourceOrigin: "individual",
        sourceKey: source.sourceId || source.shortcutId,
        sourceKind: source.kind,
        explored: false,
        assigned: source.assigned,
        broken: source.broken,
        shortcutMissing: source.shortcutMissing,
        curated: true
      });
    });
    return summaries.sort((a, b) => a.title.localeCompare(b.title));
  }

  // src/threads/index.ts
  function labelMap_2(rows) {
    return new Map(rows.map((row) => [row.code, row.label]));
  }
  function buildThreadSummaries() {
    const labelNames = labelMap_2(Referentiel.labels());
    const projects = Referentiel.projects();
    const projectNames = labelMap_2(projects);
    const authorizationRows = groupByEntity_(EntityLabels.list(getConfig().indexSpreadsheetId, {
      entityIdPrefix: "THR-",
      origin: "source_authorization",
      writers: ["rag"]
    }));
    const knownProjectCodes = projects.map((project) => project.code);
    return Referentiel.threads().map((thread) => {
      const projectCodes = validatedProjectAuthorizationCodes(authorizationRows.get(thread.id) || [], knownProjectCodes);
      return {
        id: thread.id,
        subject: thread.subject,
        summary: thread.summary,
        projectCode: thread.projectCode,
        projectLabel: projectNames.get(thread.projectCode) || thread.projectCode,
        projectCodes,
        projectLabels: projectCodes.map((code) => projectNames.get(code) || code),
        labels: thread.labels,
        labelLabels: thread.labels.map((code) => labelNames.get(code) || code),
        participants: thread.participants,
        startDate: thread.startDate,
        lastMessageDate: thread.lastMessageDate,
        messageCount: thread.messageCount,
        regime: thread.regime,
        confidentiality: thread.confidentiality
      };
    }).sort((a, b) => b.lastMessageDate.localeCompare(a.lastMessageDate));
  }
  function groupByEntity_(rows) {
    const grouped = /* @__PURE__ */ new Map();
    rows.forEach((row) => {
      if (!grouped.has(row.entityId)) grouped.set(row.entityId, []);
      grouped.get(row.entityId).push(row);
    });
    return grouped;
  }

  // src/automation.ts
  var AUTOMATION_JOBS = [
    { id: "drive", handler: "onScanDriveTrigger" },
    { id: "mail", handler: "onScanMailTrigger" },
    { id: "markdown", handler: "onRenderMarkdownTrigger" }
  ];
  var ALLOWED_FREQUENCIES = /* @__PURE__ */ new Set([-1, 0, 15, 30, 60, 120, 240, 360, 720, 1440]);
  function propertyKey_(handler) {
    return `automation:${handler}:frequencyMinutes`;
  }
  function getAutomationSettings() {
    const props = PropertiesService.getScriptProperties();
    const triggers = ScriptApp.getProjectTriggers();
    return AUTOMATION_JOBS.map((job) => {
      const triggerCount = triggers.filter((trigger) => trigger.getHandlerFunction() === job.handler).length;
      const stored = props.getProperty(propertyKey_(job.handler));
      const parsed = stored === null ? NaN : Number(stored);
      return {
        ...job,
        // Un trigger créé hors de l'UI reste visible sans prétendre connaître
        // sa fréquence, que l'API Apps Script ne permet pas de relire.
        frequencyMinutes: triggerCount > 0 && parsed === 0 ? -1 : Number.isFinite(parsed) && ALLOWED_FREQUENCIES.has(parsed) ? parsed : triggerCount > 0 ? -1 : 0,
        triggerCount
      };
    });
  }
  function setAutomationSettings(values) {
    const requested = AUTOMATION_JOBS.map((job) => {
      const frequencyMinutes = Number(values[job.id]);
      if (!ALLOWED_FREQUENCIES.has(frequencyMinutes)) {
        throw new Error(`Fr\xE9quence non prise en charge pour ${job.id}: ${values[job.id]}`);
      }
      return { ...job, frequencyMinutes };
    });
    const lock = LockService.getScriptLock();
    lock.waitLock(3e4);
    try {
      const props = PropertiesService.getScriptProperties();
      requested.forEach((job) => {
        if (job.frequencyMinutes === -1) return;
        ScriptApp.getProjectTriggers().filter((trigger) => trigger.getHandlerFunction() === job.handler).forEach((trigger) => ScriptApp.deleteTrigger(trigger));
        if (job.frequencyMinutes > 0) createClockTrigger_(job.handler, job.frequencyMinutes);
        props.setProperty(propertyKey_(job.handler), String(job.frequencyMinutes));
      });
    } finally {
      lock.releaseLock();
    }
    return getAutomationSettings();
  }
  function createClockTrigger_(handler, frequencyMinutes) {
    const builder = ScriptApp.newTrigger(handler).timeBased();
    if (frequencyMinutes < 60) {
      builder.everyMinutes(frequencyMinutes).create();
    } else if (frequencyMinutes < 1440) {
      builder.everyHours(frequencyMinutes / 60).create();
    } else {
      builder.everyDays(frequencyMinutes / 1440).create();
    }
  }

  // src/admin/index.ts
  var CODE_PATTERN = /^[A-Z0-9_]{2,40}$/;
  function listProjects() {
    return Referentiel.projects();
  }
  function createProject(input) {
    const code = normalizeCode(input.code);
    if (Referentiel.projects().some((p) => p.code === code)) {
      throw new ValidationError(`Project code "${code}" already exists.`);
    }
    return Referentiel.upsertProject({ ...sanitizeProjectInput(input, "in_progress"), code });
  }
  function updateProject(input) {
    const code = normalizeCode(input.code);
    if (!Referentiel.projects().some((p) => p.code === code)) {
      throw new ValidationError(`Unknown project code "${code}".`);
    }
    return Referentiel.upsertProject({ ...sanitizeProjectInput(input), code });
  }
  function normalizeCode(raw) {
    const code = String(raw || "").trim().toUpperCase();
    if (!CODE_PATTERN.test(code)) {
      throw new ValidationError(`Invalid project code "${raw}" \u2014 use 2 to 40 characters among A-Z, 0-9 and underscore.`);
    }
    return code;
  }
  function normalizeProjectStatus(raw) {
    const status = String(raw).trim();
    if (!isValidProjectStatus(status)) {
      throw new ValidationError(
        `Invalid project status "${raw}" \u2014 expected one of: ${PROJECT_STATUS_VALUES.join(", ")}.`
      );
    }
    return status;
  }
  function sanitizeProjectInput(input, defaultStatus) {
    const patch = {};
    if (input.label !== void 0) patch.label = String(input.label).trim();
    if (input.scope !== void 0) patch.scope = String(input.scope).trim();
    if (input.projectStatus !== void 0) patch.projectStatus = normalizeProjectStatus(input.projectStatus);
    else if (defaultStatus !== void 0) patch.projectStatus = defaultStatus;
    if (input.startDate !== void 0) patch.startDate = String(input.startDate).trim();
    if (input.endDate !== void 0) patch.endDate = String(input.endDate).trim();
    return patch;
  }
  function listGmailLabels() {
    return listUserGmailLabels();
  }
  function requireProject(code) {
    const project = Referentiel.projects().find((p) => p.code === normalizeCode(code));
    if (!project) throw new ValidationError(`Unknown project code "${code}".`);
    return project;
  }
  function addGmailLabel(project, label) {
    if (project.gmailLabelIds.includes(label.id)) return project;
    return Referentiel.upsertProject({
      code: project.code,
      gmailLabelIds: project.gmailLabelIds.concat(label.id),
      gmailLabelNames: project.gmailLabelNames.concat(label.name)
    });
  }
  function associateGmailLabel(code, label) {
    return addGmailLabel(requireProject(code), label);
  }
  function createAndAssociateGmailLabel(code) {
    const project = requireProject(code);
    const label = createProjectGmailLabel(project.code, getConfig().mailLabelPrefix || "PLM/");
    return addGmailLabel(project, label);
  }
  function removeGmailLabel(code, labelId) {
    const project = requireProject(code);
    const index = project.gmailLabelIds.indexOf(labelId);
    if (index === -1) return project;
    const gmailLabelIds = project.gmailLabelIds.slice();
    const gmailLabelNames = project.gmailLabelNames.slice();
    gmailLabelIds.splice(index, 1);
    gmailLabelNames.splice(index, 1);
    return Referentiel.upsertProject({ code: project.code, gmailLabelIds, gmailLabelNames });
  }
  function plannerWorkbookTitle(code) {
    return `MyAssistant_Planner_${code}`;
  }
  function plannerFolderId() {
    const shared = DriveIndex.discoverSharedConfig();
    return shared && shared.plannerFolderId ? shared.plannerFolderId : void 0;
  }
  function createProjectPlannerWorkbook(code) {
    const project = requireProject(code);
    const spreadsheetId = ensurePlannerWorkbook("", plannerWorkbookTitle(project.code), plannerFolderId());
    return Referentiel.upsertProject({ code: project.code, spreadsheetId });
  }
  function associateProjectPlannerWorkbook(code, urlOrId) {
    const project = requireProject(code);
    const id = parseDriveFileId(urlOrId);
    if (!id) throw new ValidationError(`Could not read a spreadsheet ID from "${urlOrId}".`);
    const spreadsheetId = ensurePlannerWorkbook(id, plannerWorkbookTitle(project.code), plannerFolderId());
    return Referentiel.upsertProject({ code: project.code, spreadsheetId });
  }
  function removeProjectPlannerWorkbook(code) {
    const project = requireProject(code);
    return Referentiel.upsertProject({ code: project.code, spreadsheetId: "" });
  }

  // src/ui/index.html
  var ui_default = `<base target="_top">
<style>/*__CSS__*/</style>

<div class="app">
  <header class="topbar">
    <div class="topbar-title">
      <span class="topbar-icon" data-icon="layers"></span>
      <div>
        <h1>MyAssistant-Admin</h1>
        <p class="subtitle" data-i18n="app.subtitle"></p>
      </div>
    </div>
    <div class="topbar-right">
      <div class="lang-switch" id="lang-switch">
        <button type="button" class="lang-btn" data-lang="fr">FR</button>
        <button type="button" class="lang-btn" data-lang="en">EN</button>
      </div>
      <span id="build-badge" class="build-badge">\u2026</span>
    </div>
  </header>

  <div class="app-body">
  <nav class="sidebar">
    <button type="button" class="tab active" data-tab="dashboard"><span data-icon="activity"></span> <span data-i18n="nav.dashboard"></span></button>
    <button type="button" class="tab" data-tab="documents"><span data-icon="fileText"></span> <span data-i18n="nav.documents"></span></button>
    <button type="button" class="tab" data-tab="threads"><span data-icon="mail"></span> <span data-i18n="nav.threads"></span></button>
    <button type="button" class="tab" data-tab="projects"><span data-icon="layers"></span> <span data-i18n="nav.projects"></span></button>
    <button type="button" class="tab" data-tab="settings"><span data-icon="settings"></span> <span data-i18n="nav.settings"></span></button>
  </nav>

  <main>
    <section id="tab-dashboard" class="tab-panel active">
      <div class="grid">
        <article class="card">
          <div class="card-head">
            <span class="card-icon" data-icon="hardDrive"></span>
            <h2 data-i18n="drive.title"></h2>
          </div>
          <p data-i18n="drive.desc"></p>
          <button id="btn-drive-scan" type="button" class="btn-primary" data-i18n="action.runScan"></button>
          <div id="drive-result" class="stat-list"></div>
        </article>

        <article class="card">
          <div class="card-head">
            <span class="card-icon" data-icon="mail"></span>
            <h2 data-i18n="mail.title"></h2>
          </div>
          <p data-i18n="mail.desc"></p>
          <button id="btn-mail-scan" type="button" class="btn-primary" data-i18n="action.runScan"></button>
          <div id="mail-result" class="stat-list"></div>
        </article>

        <article class="card">
          <div class="card-head">
            <span class="card-icon" data-icon="fileText"></span>
            <h2 data-i18n="markdown.title"></h2>
          </div>
          <p data-i18n="markdown.desc"></p>
          <button id="btn-render" type="button" class="btn-primary" data-i18n="action.generate"></button>
          <div id="render-result" class="stat-list"></div>
        </article>

        <!-- Jauge de volume : lue \xE0 l'ouverture et rafra\xEEchissable, SANS
             r\xE9g\xE9n\xE9rer. Une mesure ne doit pas r\xE9\xE9crire les fichiers Drive
             pour se consulter (\xA76.4). -->
        <article class="card">
          <div class="card-head">
            <span class="card-icon" data-icon="fileText"></span>
            <h2 data-i18n="volume.title"></h2>
            <button id="btn-volume" type="button" class="btn-ghost btn-small"><span data-icon="refreshCw"></span> <span data-i18n="action.refresh"></span></button>
          </div>
          <p data-i18n="volume.desc"></p>
          <div id="volume-result" class="stat-list"></div>
        </article>

        <article class="card card-wide">
          <div class="card-head">
            <span class="card-icon" data-icon="alertTriangle"></span>
            <h2 data-i18n="status.title"></h2>
            <button id="btn-status" type="button" class="btn-ghost btn-small"><span data-icon="refreshCw"></span> <span data-i18n="action.refresh"></span></button>
          </div>
          <div id="status-result" class="stat-list"></div>
        </article>
      </div>
    </section>

    <section id="tab-documents" class="tab-panel">
      <article class="card card-wide">
        <div class="card-head">
          <span class="card-icon" data-icon="fileText"></span>
          <h2 data-i18n="documents.title"></h2>
          <button id="btn-add-individual-source" type="button" class="btn-primary btn-small"><span data-icon="plus"></span> <span data-i18n="documents.curatedSources.addButton"></span></button>
          <button id="btn-import-csv" type="button" class="btn-ghost btn-small"><span data-icon="fileText"></span> <span data-i18n="csvImport.button"></span></button>
          <button id="btn-documents-refresh" type="button" class="btn-ghost btn-small"><span data-icon="refreshCw"></span> <span data-i18n="action.refresh"></span></button>
        </div>
        <p data-i18n="documents.desc"></p>

        <div class="documents-toolbar">
          <input type="text" id="documents-search" data-i18n-placeholder="documents.searchPlaceholder">
          <select id="documents-filter-source"></select>
          <select id="documents-filter-project"></select>
          <select id="documents-filter-type"></select>
          <select id="documents-filter-status"></select>
        </div>

        <div id="documents-count" class="empty-hint"></div>
        <div class="table-scroll">
          <table class="doc-table">
            <thead>
              <tr>
                <th data-i18n="documents.table.title"></th>
                <th data-i18n="documents.table.source"></th>
                <th data-i18n="documents.table.type"></th>
                <th data-i18n="documents.table.project"></th>
                <th data-i18n="documents.table.labels"></th>
                <th data-i18n="documents.table.status"></th>
                <th data-i18n="documents.table.date"></th>
                <th data-i18n="documents.table.actions"></th>
              </tr>
            </thead>
            <tbody id="documents-tbody"></tbody>
          </table>
        </div>
        <div id="documents-result" class="stat-list"></div>
      </article>

      <article id="curated-source-form-card" class="card card-wide" hidden>
        <div class="card-head">
          <span class="card-icon" data-icon="link"></span>
          <h2 data-i18n="documents.curatedSources.title"></h2>
        </div>
        <p class="field-hint" data-i18n="documents.curatedSources.desc"></p>
        <div class="curated-add-row">
          <input type="text" id="curated-add-url" data-i18n-placeholder="documents.curatedSources.urlPlaceholder">
          <select id="curated-add-kind">
            <option value="document" data-i18n="documents.curatedSources.kindDocument"></option>
            <option value="meetingNote" data-i18n="documents.curatedSources.kindMeetingNote"></option>
          </select>
        </div>
        <div class="source-project-field">
          <div class="source-project-label" data-i18n="documents.curatedSources.projects"></div>
          <div id="curated-add-projects" class="chip-group"></div>
          <p class="field-hint source-scope-warning" data-i18n="documents.curatedSources.scopeWarning"></p>
        </div>
        <div class="source-project-field">
          <div class="source-project-label" data-i18n="documents.curatedSources.labels"></div>
          <div id="curated-add-labels" class="chip-group"></div>
        </div>
        <div class="curated-add-actions">
          <button type="button" id="curated-add-btn" class="btn-primary"><span data-icon="link"></span> <span data-i18n="documents.curatedSources.add"></span></button>
          <button type="button" id="curated-add-cancel" class="btn-ghost" data-i18n="action.cancel"></button>
        </div>
        <div id="curated-sources-result" class="stat-list"></div>
      </article>

      <article id="csv-import-form-card" class="card card-wide" hidden>
        <div class="card-head">
          <span class="card-icon" data-icon="fileText"></span>
          <h2 data-i18n="csvImport.title"></h2>
        </div>
        <p class="field-hint" data-i18n="csvImport.desc"></p>
        <p class="field-hint">
          <button type="button" id="csv-import-download-sample" class="btn-ghost btn-small"><span data-icon="fileText"></span> <span data-i18n="csvImport.downloadSample"></span></button>
        </p>
        <div class="curated-add-row">
          <input type="file" id="csv-import-file" accept=".csv">
          <button type="button" id="csv-import-btn" class="btn-primary"><span data-icon="fileText"></span> <span data-i18n="csvImport.import"></span></button>
          <button type="button" id="csv-import-cancel" class="btn-ghost" data-i18n="action.cancel"></button>
        </div>
        <div id="csv-import-result" class="stat-list"></div>
      </article>
    </section>

    <section id="tab-threads" class="tab-panel">
      <article class="card card-wide">
        <div class="card-head">
          <span class="card-icon" data-icon="mail"></span>
          <h2 data-i18n="threads.title"></h2>
          <button id="btn-threads-refresh" type="button" class="btn-ghost btn-small"><span data-icon="refreshCw"></span> <span data-i18n="action.refresh"></span></button>
        </div>
        <p data-i18n="threads.desc"></p>

        <div class="documents-toolbar">
          <input type="text" id="threads-search" data-i18n-placeholder="threads.searchPlaceholder">
          <select id="threads-filter-project"></select>
        </div>

        <div id="threads-count" class="empty-hint"></div>
        <div class="table-scroll">
          <table class="doc-table">
            <thead>
              <tr>
                <th data-i18n="threads.table.subject"></th>
                <th data-i18n="documents.table.project"></th>
                <th data-i18n="documents.table.labels"></th>
                <th data-i18n="threads.table.messages"></th>
                <th data-i18n="threads.table.lastMessage"></th>
              </tr>
            </thead>
            <tbody id="threads-tbody"></tbody>
          </table>
        </div>
        <div id="threads-result" class="stat-list"></div>
      </article>
    </section>

    <section id="tab-projects" class="tab-panel">
      <article class="card card-wide">
        <div class="card-head">
          <span class="card-icon" data-icon="layers"></span>
          <h2 data-i18n="projects.listTitle"></h2>
          <button id="btn-projects-new" type="button" class="btn-primary btn-small"><span data-icon="plus"></span> <span data-i18n="projects.newProject"></span></button>
          <button id="btn-projects-refresh" type="button" class="btn-ghost btn-small"><span data-icon="refreshCw"></span> <span data-i18n="action.refresh"></span></button>
        </div>
        <p data-i18n="projects.desc"></p>
        <div id="projects-count" class="empty-hint"></div>
        <div class="table-scroll">
          <table class="doc-table">
            <thead>
              <tr>
                <th data-i18n="projects.table.code"></th>
                <th data-i18n="projects.field.label"></th>
                <th data-i18n="projects.field.scope"></th>
                <th data-i18n="projects.field.status"></th>
                <th data-i18n="projects.gmail.title"></th>
                <th data-i18n="projects.planning.title"></th>
                <th></th>
              </tr>
            </thead>
            <tbody id="projects-tbody"></tbody>
          </table>
        </div>
        <div id="projects-result" class="stat-list"></div>
      </article>

      <article id="projects-form-card" class="card card-wide" hidden>
        <div class="card-head">
          <span class="card-icon" data-icon="layers"></span>
          <h2 id="projects-form-title" data-i18n="projects.formTitleNew"></h2>
        </div>

        <form id="projects-form">
          <div class="form-row">
            <div class="form-field">
              <label data-i18n="projects.field.code"></label>
              <input type="text" id="projects-input-code" data-i18n-placeholder="projects.field.codePlaceholder" required>
              <div class="field-hint" data-i18n="projects.field.codeHint"></div>
            </div>
            <div class="form-field">
              <label data-i18n="projects.field.label"></label>
              <input type="text" id="projects-input-label">
            </div>
          </div>
          <div class="form-row">
            <div class="form-field">
              <label data-i18n="projects.field.scope"></label>
              <input type="text" id="projects-input-scope">
            </div>
            <div class="form-field">
              <label data-i18n="projects.field.status"></label>
              <select id="projects-input-status" required>
                <option value="" disabled data-i18n="projects.status.choose"></option>
                <option value="in_progress" data-i18n="projects.status.inProgress"></option>
                <option value="paused" data-i18n="projects.status.paused"></option>
                <option value="completed" data-i18n="projects.status.completed"></option>
                <option value="cancelled" data-i18n="projects.status.cancelled"></option>
              </select>
              <div class="field-hint" data-i18n="projects.field.statusHint"></div>
            </div>
          </div>
          <div class="form-row">
            <div class="form-field">
              <label data-i18n="projects.field.startDate"></label>
              <input type="date" id="projects-input-startDate">
            </div>
            <div class="form-field">
              <label data-i18n="projects.field.endDate"></label>
              <input type="date" id="projects-input-endDate">
            </div>
          </div>
          <button type="submit" id="projects-form-submit" class="btn-primary" data-i18n="projects.create"></button>
          <button type="button" id="projects-form-cancel" class="btn-ghost" data-i18n="action.cancel"></button>
        </form>
        <div id="projects-form-result" class="stat-list"></div>

        <div id="projects-gmail-section" class="curated-sources-panel" hidden>
          <h3><span data-icon="mail"></span> <span data-i18n="projects.gmail.title"></span></h3>
          <p class="field-hint" data-i18n="projects.gmail.desc"></p>
          <div class="curated-add-row">
            <input type="text" id="projects-gmail-filter" data-i18n-placeholder="projects.gmail.filterPlaceholder">
            <button type="button" id="projects-gmail-create-btn" class="btn-ghost"><span data-icon="plus"></span> <span data-i18n="projects.gmail.createNew"></span></button>
          </div>
          <div id="projects-gmail-chips" class="chip-group"></div>
          <div id="projects-gmail-result" class="stat-list"></div>
        </div>

        <div id="projects-planning-section" class="curated-sources-panel" hidden>
          <h3><span data-icon="calendar"></span> <span data-i18n="projects.planning.title"></span></h3>
          <p class="field-hint" data-i18n="projects.planning.desc"></p>
          <div id="projects-planning-current"></div>
          <div class="curated-add-row">
            <input type="text" id="projects-planning-url" data-i18n-placeholder="projects.planning.urlPlaceholder">
            <button type="button" id="projects-planning-associate-btn" class="btn-primary" data-i18n="projects.planning.associate"></button>
            <button type="button" id="projects-planning-create-btn" class="btn-ghost" data-i18n="projects.planning.createNew"></button>
          </div>
          <div id="projects-planning-result" class="stat-list"></div>
        </div>
      </article>
    </section>

    <section id="tab-settings" class="tab-panel">
      <article class="card card-wide">
        <div class="card-head">
          <span class="card-icon" data-icon="settings"></span>
          <h2 data-i18n="settings.title"></h2>
        </div>
        <p data-i18n="settings.desc"></p>

        <div class="install-panel">
          <h3><span data-icon="hardDrive"></span> <span data-i18n="install.title"></span></h3>
          <p class="field-hint" data-i18n="install.desc"></p>
          <button id="btn-install" type="button" class="btn-primary"><span data-icon="hardDrive"></span> <span data-i18n="install.run"></span></button>
          <div id="install-result" class="stat-list"></div>
        </div>

        <nav class="settings-nav" aria-label="Settings sections">
          <button type="button" class="settings-nav-btn active" data-settings-target="general" data-i18n="settings.section.general"></button>
          <button type="button" class="settings-nav-btn" data-settings-target="sources" data-i18n="settings.section.sources"></button>
          <button type="button" class="settings-nav-btn" data-settings-target="emails" data-i18n="settings.section.emails"></button>
          <button type="button" class="settings-nav-btn" data-settings-target="automation" data-i18n="settings.section.automation"></button>
        </nav>
        <div id="config-sections"></div>
        <button id="btn-save-config" type="button" class="btn-primary" data-i18n="action.save"></button>
        <div id="config-result" class="stat-list"></div>
      </article>
    </section>
  </main>
  </div>
</div>

<div id="folder-picker" class="modal-backdrop" hidden>
  <div class="folder-picker-dialog" role="dialog" aria-modal="true" aria-labelledby="folder-picker-title">
    <div class="folder-picker-head">
      <div>
        <h2 id="folder-picker-title" data-i18n="folderPicker.title"></h2>
        <div id="folder-picker-path" class="folder-picker-path"></div>
      </div>
      <button id="folder-picker-close" type="button" class="btn-ghost btn-icon" data-i18n-aria-label="common.close">\xD7</button>
    </div>
    <input type="search" id="folder-picker-search" data-i18n-placeholder="folderPicker.searchPlaceholder">
    <div id="folder-picker-result" class="folder-picker-list"></div>
    <div class="folder-picker-actions">
      <button id="folder-picker-up" type="button" class="btn-ghost" data-i18n="folderPicker.up"></button>
      <span class="folder-picker-spacer"></span>
      <button id="folder-picker-cancel" type="button" class="btn-ghost" data-i18n="action.cancel"></button>
      <button id="folder-picker-select" type="button" class="btn-primary" data-i18n="folderPicker.selectCurrent"></button>
    </div>
  </div>
</div>

<script>/*__JS__*/<\/script>
`;

  // src/ui/styles.css
  var styles_default = `:root {
  --bg: #f5f6f8;
  --panel: #ffffff;
  --border: #dfe3e8;
  --text: #1f2430;
  --text-muted: #6b7280;
  --primary: #4f8cff;
  --primary-dark: #3b6fd6;
  --success: #0ca30c;
  --success-bg: #e6f7ef;
  --warning: #b9770e;
  --warning-bg: #fff6e0;
  --danger: #d03b3b;
  --danger-bg: #fdecec;
  --radius: 10px;
}

* { box-sizing: border-box; }

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  background: var(--bg);
  color: var(--text);
  margin: 0;
}

.app { display: flex; flex-direction: column; min-height: 100vh; }

.icon { width: 16px; height: 16px; flex-shrink: 0; vertical-align: -3px; }

.topbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 14px 24px;
  background: var(--panel);
  border-bottom: 1px solid var(--border);
  flex-shrink: 0;
}
.topbar-title { display: flex; align-items: center; gap: 12px; }
.topbar-icon {
  width: 36px; height: 36px;
  display: flex; align-items: center; justify-content: center;
  background: var(--primary);
  color: #fff;
  border-radius: 9px;
}
.topbar-icon .icon { width: 20px; height: 20px; }
.topbar h1 { font-size: 19px; margin: 0; }
.subtitle { color: var(--text-muted); font-size: 12.5px; margin: 2px 0 0; }

.topbar-right { display: flex; align-items: center; gap: 8px; }

.build-badge {
  font-size: 11px;
  color: var(--text-muted);
  background: var(--panel);
  border: 1px solid var(--border);
  border-radius: 999px;
  padding: 4px 10px;
  white-space: nowrap;
}

.lang-switch {
  display: inline-flex;
  flex-shrink: 0;
  border: 1px solid var(--border);
  border-radius: 999px;
  overflow: hidden;
}
.lang-btn {
  background: var(--panel);
  border: none;
  color: var(--text-muted);
  font-size: 11px;
  font-weight: 600;
  padding: 5px 10px;
}
.lang-btn.active { background: var(--primary); color: #fff; }

.app-body { display: flex; flex: 1; min-height: 0; }

.sidebar {
  width: 216px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 16px 12px;
  background: var(--panel);
  border-right: 1px solid var(--border);
}
.tab {
  display: flex; align-items: center; gap: 10px;
  width: 100%;
  background: none; border: none; cursor: pointer;
  padding: 9px 12px;
  font-size: 13.5px; font-weight: 500;
  color: var(--text-muted);
  border-radius: 8px;
  text-align: left;
}
.tab:hover { background: #f0f2f5; color: var(--text); }
.tab.active { background: #eef2fb; color: var(--primary); font-weight: 600; }

.tab-panel { display: none; }
.tab-panel.active { display: block; }

main { flex: 1; min-width: 0; padding: 22px 28px 48px; }

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 14px;
}

.card {
  background: var(--panel);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 16px 18px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03);
}
.card-wide { grid-column: 1 / -1; }

.card-head { display: flex; align-items: center; gap: 8px; margin-bottom: 6px; }
.card-head h2 { font-size: 14px; margin: 0; flex: 1; }
.card-icon {
  width: 26px; height: 26px;
  display: flex; align-items: center; justify-content: center;
  background: #eef2fb;
  color: var(--primary);
  border-radius: 7px;
}
.card-icon .icon { width: 15px; height: 15px; }

.card p { font-size: 12.5px; color: var(--text-muted); margin: 0 0 12px; line-height: 1.5; }
.card code { background: #f1f3f4; border-radius: 4px; padding: 1px 5px; font-size: 11.5px; }

button {
  font-family: inherit;
  cursor: pointer;
  border-radius: 7px;
  font-size: 13px;
}
.btn-primary {
  background: var(--primary);
  color: #fff;
  border: none;
  padding: 8px 14px;
  font-weight: 500;
}
.btn-primary:hover { background: var(--primary-dark); }
.btn-primary:disabled { opacity: 0.55; cursor: default; }
.btn-ghost {
  background: none;
  border: 1px solid var(--border);
  color: var(--text);
  padding: 6px 10px;
  display: inline-flex; align-items: center; gap: 5px;
}
.btn-ghost:hover { background: #f0f2f5; }
.btn-small { font-size: 12px; }

.stat-list { margin-top: 12px; display: flex; flex-direction: column; gap: 6px; }
.stat-row {
  display: flex; align-items: center; justify-content: space-between;
  font-size: 12.5px;
  padding: 5px 0;
}
.stat-row .stat-label { color: var(--text-muted); }
.stat-row .stat-value { font-weight: 600; }

.pill {
  display: inline-flex; align-items: center; gap: 4px;
  font-size: 11.5px; font-weight: 600;
  padding: 3px 9px;
  border-radius: 999px;
}
.pill .icon { width: 12px; height: 12px; }
.pill-success { background: var(--success-bg); color: var(--success); }
.pill-warning { background: var(--warning-bg); color: var(--warning); }
.pill-danger { background: var(--danger-bg); color: var(--danger); }
.pill-muted { background: #eef1f5; color: var(--text-muted); }

.progress-track {
  height: 6px;
  border-radius: 999px;
  background: #eef1f5;
  overflow: hidden;
  margin-top: 6px;
}
.progress-fill { height: 100%; border-radius: 999px; transition: width 0.3s; }
.progress-fill.ok { background: var(--success); }
.progress-fill.warn { background: var(--warning); }
.progress-fill.danger { background: var(--danger); }

.quarantine-list, .exit-list {
  list-style: none;
  margin: 4px 0 0;
  padding: 0;
  font-size: 12px;
  color: var(--text-muted);
}
.quarantine-list li, .exit-list li {
  padding: 3px 0;
  border-top: 1px solid var(--border);
}
.quarantine-list li:first-child, .exit-list li:first-child { border-top: none; }
.quarantine-reason { color: var(--danger, #c62828); font-size: 11px; }

.empty-hint { font-size: 12px; color: var(--text-muted); font-style: italic; }

.form-row { display: flex; gap: 12px; }
.form-row .form-field { flex: 1; min-width: 0; }

.form-field { margin-bottom: 14px; }
.form-field label { display: block; font-size: 12.5px; font-weight: 600; margin-bottom: 4px; }
.form-field input,
.form-field select {
  width: 100%; box-sizing: border-box;
  border: 1px solid var(--border);
  border-radius: 7px;
  padding: 8px 10px;
  font-size: 13px;
  background: var(--panel);
  color: var(--text);
}
.form-field input:focus,
.form-field select:focus { outline: 2px solid rgba(79, 140, 255, 0.3); border-color: var(--primary); }
.form-field .field-hint { font-size: 11px; color: var(--text-muted); margin-top: 4px; }

.error-text { color: var(--danger); font-size: 12.5px; }

.settings-nav {
  display: flex;
  gap: 6px;
  margin: 18px 0;
  padding: 4px;
  background: #f0f2f5;
  border-radius: 9px;
}
.settings-nav-btn {
  flex: 1;
  border: none;
  background: transparent;
  color: var(--text-muted);
  padding: 8px 12px;
  font-weight: 600;
}
.settings-nav-btn:hover { color: var(--text); }
.settings-nav-btn.active { background: var(--panel); color: var(--primary); box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08); }

.settings-section { display: none; margin-bottom: 18px; }
.settings-section.active { display: block; }
.settings-section:last-child { margin-bottom: 0; }
.settings-section-title {
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--text-muted);
  margin: 0 0 10px;
  padding-top: 14px;
  border-top: 1px solid var(--border);
}
.settings-section:first-child .settings-section-title { padding-top: 0; border-top: none; }

.automation-heading { margin-bottom: 8px; }
.automation-heading h3 { margin: 0 0 4px; font-size: 14px; }
.automation-heading p { margin: 0; color: var(--text-muted); font-size: 12.5px; line-height: 1.5; }
.automation-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  padding: 14px 0;
  border-bottom: 1px solid var(--border);
}
.automation-row:last-of-type { margin-bottom: 14px; }
.automation-copy { flex: 1; min-width: 0; }
.automation-copy label { display: block; margin-bottom: 4px; font-size: 12.5px; font-weight: 600; }
.automation-copy .field-hint { color: var(--text-muted); font-size: 11px; line-height: 1.4; }
.automation-control { display: flex; align-items: center; justify-content: flex-end; gap: 8px; min-width: 300px; }
.automation-frequency {
  min-width: 210px;
  padding: 8px 10px;
  border: 1px solid var(--border);
  border-radius: 7px;
  background: var(--panel);
  color: var(--text);
  font-size: 12.5px;
}
.automation-frequency:focus { outline: 2px solid rgba(79, 140, 255, 0.3); border-color: var(--primary); }
.automation-status { min-width: 62px; justify-content: center; }

.folder-selection-list { display: flex; flex-direction: column; gap: 6px; margin-bottom: 7px; }
.folder-selection-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-height: 38px;
  padding: 6px 8px 6px 11px;
  background: #f8fafc;
  border: 1px solid var(--border);
  border-radius: 7px;
}
.folder-selection-name { display: flex; align-items: center; gap: 8px; min-width: 0; font-size: 12.5px; }
.folder-selection-name a, .folder-selection-name span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--text); }
.btn-icon { width: 32px; height: 32px; padding: 0; justify-content: center; }
.folder-selection-remove { color: var(--danger); border-color: transparent; }

.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: rgba(20, 25, 35, 0.45);
}
.modal-backdrop[hidden] { display: none; }
.folder-picker-dialog {
  width: min(560px, 100%);
  max-height: min(680px, 90vh);
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 18px;
  background: var(--panel);
  border-radius: 12px;
  box-shadow: 0 18px 50px rgba(0, 0, 0, 0.22);
}
.folder-picker-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
.folder-picker-head h2 { margin: 0; font-size: 15px; }
.folder-picker-path { margin-top: 3px; color: var(--text-muted); font-size: 12px; }
#folder-picker-search {
  width: 100%;
  border: 1px solid var(--border);
  border-radius: 7px;
  padding: 9px 10px;
  font-size: 13px;
}
.folder-picker-list { min-height: 180px; max-height: 390px; overflow-y: auto; border: 1px solid var(--border); border-radius: 8px; }
.folder-picker-list .empty-hint { padding: 18px; }
.folder-picker-row {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 10px 12px;
  border: none;
  border-bottom: 1px solid var(--border);
  border-radius: 0;
  background: var(--panel);
  color: var(--text);
  text-align: left;
}
.folder-picker-row:last-child { border-bottom: none; }
.folder-picker-row:hover { background: #f6f8fb; }
.folder-picker-row span:nth-child(2) { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.folder-picker-chevron { color: var(--text-muted); font-size: 20px; }
.folder-picker-actions { display: flex; align-items: center; gap: 8px; }
.folder-picker-spacer { flex: 1; }

.checkbox-inline { display: inline-flex; align-items: center; gap: 6px; font-size: 12.5px; color: var(--text-muted); white-space: nowrap; }

.install-panel {
  margin: 12px 0 16px;
  padding: 12px 14px;
  background: #f8fafc;
  border: 1px solid var(--border);
  border-radius: var(--radius);
}
.install-panel h3 { margin: 0 0 4px; font-size: 14px; display: flex; align-items: center; gap: 6px; }
.install-panel h3 .icon { width: 15px; height: 15px; }
.install-panel .field-hint { margin: 0 0 10px; }

.curated-sources-panel {
  margin: 12px 0;
  padding: 12px 14px;
  background: #f8fafc;
  border: 1px solid var(--border);
  border-radius: var(--radius);
}
.curated-sources-panel h3 { margin: 0 0 4px; font-size: 14px; display: flex; align-items: center; gap: 6px; }
.curated-sources-panel h3 .icon { width: 15px; height: 15px; }
.curated-sources-panel .field-hint { margin: 0 0 10px; }
.curated-add-row { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 10px; }
.curated-add-row input[type="text"],
.curated-add-row select {
  border: 1px solid var(--border);
  border-radius: 7px;
  padding: 7px 9px;
  font-size: 12.5px;
  background: var(--panel);
  color: var(--text);
}
.curated-add-row input[type="text"] { flex: 1; min-width: 220px; }
.curated-add-actions { display: flex; justify-content: flex-end; gap: 8px; margin-bottom: 4px; }
.curated-sources-panel .folder-selection-row { background: var(--panel); }
.source-project-field { margin: 2px 0 12px; }
.source-project-label { margin-bottom: 7px; color: var(--text); font-size: 12.5px; font-weight: 600; }
.label-quick-add { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 8px; }
.label-quick-add select,
.label-quick-add .input-compact {
  border: 1px solid var(--border);
  border-radius: 7px;
  padding: 5px 8px;
  font-size: 12px;
  background: var(--panel);
  color: var(--text);
  width: 150px;
}
.source-scope-warning { margin-top: 7px !important; }
.project-choice-status { color: var(--text-muted); font-size: 11px; font-weight: 400; }

.chip-group { display: flex; flex-wrap: wrap; gap: 8px; }
.chip {
  display: inline-flex; align-items: center; gap: 7px;
  padding: 6px 12px 6px 10px;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: var(--panel);
  color: var(--text-muted);
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
  user-select: none;
  transition: background 0.15s, border-color 0.15s, color 0.15s;
}
.chip:hover { border-color: var(--primary); color: var(--text); }
.chip input[type="checkbox"] { width: 14px; height: 14px; margin: 0; accent-color: var(--primary); cursor: pointer; }
.chip.chip-checked { background: #eef2fb; border-color: var(--primary); color: var(--primary); font-weight: 600; }
.chip.chip-pending { opacity: 0.55; pointer-events: none; }

.documents-toolbar { display: flex; flex-wrap: wrap; gap: 8px; margin: 10px 0 12px; }
.documents-toolbar input[type="text"],
.documents-toolbar select {
  border: 1px solid var(--border);
  border-radius: 7px;
  padding: 7px 9px;
  font-size: 12.5px;
  background: var(--panel);
  color: var(--text);
}
.documents-toolbar input[type="text"] { flex: 1; min-width: 160px; }

.table-scroll { overflow-x: auto; border: 1px solid var(--border); border-radius: var(--radius); }
.doc-table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
.doc-table th, .doc-table td {
  text-align: left;
  padding: 8px 10px;
  border-bottom: 1px solid var(--border);
  white-space: nowrap;
}
.doc-table th { color: var(--text-muted); font-weight: 600; background: #fafbfc; }
.doc-table td:nth-child(4) { white-space: normal; }
.doc-table td.tags-cell { white-space: normal; }
.doc-table td a { color: var(--primary); }
.doc-table tbody tr:last-child td { border-bottom: none; }
.doc-table td .pill { margin: 1px 3px 1px 0; }
.document-actions-cell { display: flex; align-items: center; gap: 4px; white-space: nowrap; }
.document-kind-select {
  border: 1px solid var(--border);
  border-radius: 7px;
  padding: 7px 9px;
  font-size: 12.5px;
  background: var(--panel);
  color: var(--text);
  min-width: 220px;
}
.document-project-editor-row td { padding: 0; background: #f8fafc; white-space: normal; }
.document-project-editor {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 14px 16px;
  border-left: 3px solid var(--primary);
}
.document-project-editor-actions { display: flex; flex-wrap: wrap; gap: 8px; justify-content: flex-end; }

@media (max-width: 760px) {
  .app-body { flex-direction: column; }
  .sidebar {
    width: 100%;
    flex-direction: row;
    overflow-x: auto;
    padding: 8px 12px;
    border-right: none;
    border-bottom: 1px solid var(--border);
  }
  .tab { flex-shrink: 0; }
  main { padding: 18px 16px 40px; }
}

@media (max-width: 680px) {
  .settings-nav { flex-wrap: wrap; }
  .settings-nav-btn { flex: 1 1 40%; }
  .automation-row { align-items: flex-start; flex-direction: column; gap: 8px; }
  .automation-control { width: 100%; min-width: 0; justify-content: space-between; }
  .automation-frequency { flex: 1; min-width: 0; }
}
`;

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
    'nav.documents': 'Documents',
    'nav.threads': 'Fils de discussion',
    'nav.projects': 'Projets',
    'nav.settings': 'R\xE9glages',
    'drive.title': 'D\xE9couverte Drive',
    'drive.desc': 'Balaie les dossiers configur\xE9s, extrait, classe, met \xE0 jour DOCUMENTS.',
    'mail.title': 'Ingestion Gmail',
    'mail.desc': 'Fils de discussion, fen\xEAtre glissante + promotion (\xA75.2). Aucune pi\xE8ce jointe automatique.',
    'markdown.title': 'Markdown (GEM)',
    'markdown.desc': 'R\xE9g\xE9n\xE8re INDEX_*.md et le corpus par projet sur Drive.',
    'status.title': '\xC9tat & quarantaine',
    'settings.title': 'R\xE9glages',
    'settings.desc': 'Mise \xE0 jour des propri\xE9t\xE9s sp\xE9cifiques du RAG',
    'install.title': 'Installation',
    'install.desc': 'Cr\xE9e automatiquement les dossiers et classeurs partag\xE9s (Reference, Index) sur ton Drive s\\'ils n\\'existent pas encore, et enregistre leurs ID ci-dessous \u2014 \xE0 faire en premier, avant d\\'installer backlog et planner depuis leurs propres r\xE9glages.',
    'install.run': 'Installer',
    'install.done': 'Installation termin\xE9e \u2014 classeurs et dossiers cr\xE9\xE9s (ou d\xE9j\xE0 existants) et enregistr\xE9s.',
    'action.runScan': 'Lancer le scan',
    'action.generate': 'G\xE9n\xE9rer',
    'action.refresh': 'Rafra\xEEchir',
    'action.save': 'Enregistrer',
    'action.cancel': 'Annuler',
    'common.close': 'Fermer',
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
    'stat.filesRetired': 'Anciens fichiers neutralis\xE9s',
    'stat.projectsSkipped': 'Projets non actifs ignor\xE9s',
    'stat.tokensEstimated': 'Tokens estim\xE9s',
    'stat.budget': 'Budget GEM',
    'markdown.cancelledWarning': 'Retirer manuellement du Gem les corpus des projets annul\xE9s : {codes}.',
    'markdown.indexOnly': '{count} source(s) en index seul (contenu non publi\xE9)',
    'markdown.indexOnlyReason': '~{tokens} tokens \u2014 au-del\xE0 du budget par source ; aucun extrait publi\xE9, le GEM renvoie \xE0 l\\'original',
    'markdown.heaviest': 'Sources les plus lourdes',
    'stat.decisionsPublished': 'D\xE9cisions publi\xE9es',
    'markdown.decisionsExcluded': '{count} d\xE9cision(s) \xE9cart\xE9e(s) \u2014 confidentialit\xE9 effective',
    'markdown.decisionsExcludedReason': 'une preuve restreinte, ou un lien de preuve non r\xE9solu, suffit \xE0 exclure la d\xE9cision du corpus',
    'volume.title': 'Volume du corpus',
    'volume.desc': "Volume actuellement retenu pour le GEM, mesur\xE9 sans r\xE9g\xE9n\xE9rer les fichiers.",
    'volume.estimated': 'Estimation courante',
    'volume.byProject': 'Par projet',
    'volume.indexOnly': '{count} source(s) au-del\xE0 du plafond \u2014 contenu non publi\xE9',
    'volume.lastRender': 'Dernier rendu r\xE9el',
    'volume.lastRenderNever': 'aucun depuis le d\xE9ploiement',
    'volume.approxNote': "Estimation du contenu seul : le rendu ajoute front-matter, en-t\xEAtes et fichiers INDEX, non compt\xE9s ici. Le chiffre exact est celui du dernier rendu.",
    'volume.measuredAt': 'Mesur\xE9 \xE0',
    'volume.projectLine': '{docs} doc / {threads} fil',
    'volume.overCap': '{count} hors plafond',
    'stat.driveCursor': 'Curseur du scan Drive',
    'stat.quarantineCount': 'En quarantaine',
    'quarantine.empty': 'Aucun \xE9l\xE9ment en quarantaine.',
    'quarantine.clear': 'Vider la quarantaine',
    'quarantine.badge': 'en quarantaine',
    'unit.seconds': 's',
    'settings.section.general': 'G\xE9n\xE9ral',
    'settings.section.sources': 'Sources',
    'settings.section.emails': 'Emails',
    'settings.section.automation': 'Automatisation',
    'automation.title': 'Surveillance automatique',
    'automation.desc': 'Configure les d\xE9clencheurs temporels du projet Apps Script. Chaque traitement poss\xE8de sa propre fr\xE9quence.',
    'automation.drive.label': 'Documents Google Drive',
    'automation.drive.desc': 'D\xE9tecte les documents nouveaux ou modifi\xE9s dans les dossiers configur\xE9s.',
    'automation.mail.label': 'E-mails Gmail',
    'automation.mail.desc': 'Recherche les fils nouveaux ou modifi\xE9s portant un label de projet.',
    'automation.markdown.label': 'Markdown pour le GEM',
    'automation.markdown.desc': 'R\xE9g\xE9n\xE8re les fichiers Markdown \xE0 partir des contenus d\xE9j\xE0 analys\xE9s.',
    'automation.disabled': 'D\xE9sactiv\xE9',
    'automation.manual': 'Trigger manuel existant \u2014 conserver',
    'automation.every15m': 'Toutes les 15 minutes',
    'automation.every30m': 'Toutes les 30 minutes',
    'automation.every1h': 'Toutes les heures',
    'automation.every2h': 'Toutes les 2 heures',
    'automation.every4h': 'Toutes les 4 heures',
    'automation.every6h': 'Toutes les 6 heures',
    'automation.every12h': 'Toutes les 12 heures',
    'automation.every24h': 'Tous les jours',
    'automation.save': 'Enregistrer l\u2019automatisation',
    'automation.saved': 'Automatisation enregistr\xE9e',
    'automation.active': 'Actif',
    'automation.inactive': 'Inactif',
    'folderPicker.title': 'Choisir un dossier Google Drive',
    'folderPicker.choose': 'Choisir un dossier',
    'folderPicker.add': 'Ajouter un dossier',
    'folderPicker.searchPlaceholder': 'Filtrer les dossiers affich\xE9s\u2026',
    'folderPicker.selectCurrent': 'S\xE9lectionner ce dossier',
    'folderPicker.up': 'Dossier parent',
    'folderPicker.empty': 'Aucun sous-dossier.',
    'folderPicker.loading': 'Chargement des dossiers\u2026',
    'folderPicker.remove': 'Supprimer ce dossier',
    'spreadsheetPicker.title': 'Choisir un classeur Google Sheets',
    'spreadsheetPicker.choose': 'Choisir un classeur',
    'spreadsheetPicker.empty': 'Aucun dossier ou classeur Google Sheets.',
    'spreadsheetPicker.remove': 'Supprimer ce classeur',
    'documents.title': 'Documents et sources',
    'documents.desc': 'Liste unifi\xE9e des documents explor\xE9s et des sources individuelles en attente. Les projets d\u2019une source individuelle se g\xE8rent directement dans le tableau.',
    'documents.searchPlaceholder': 'Rechercher un titre\u2026',
    'documents.empty': 'Aucun document ni source.',
    'documents.loadError': 'Erreur de chargement : ',
    'documents.restrictedBadge': 'restreint',
    'documents.curatedBadge': 'Explor\xE9',
    'documents.countSuffix': ' \xE9l\xE9ment(s)',
    'documents.filter.sourceAll': 'Toutes les sources',
    'documents.filter.allProjects': 'Tous les projets',
    'documents.filter.allTypes': 'Tous les types',
    'documents.filter.allStatus': 'Tous les statuts',
    'documents.table.title': 'Titre',
    'documents.table.source': 'Source',
    'documents.table.type': 'Type',
    'documents.table.project': 'Projet',
    'documents.table.labels': 'Labels',
    'documents.table.status': 'Statut',
    'documents.table.date': 'Scann\xE9 le',
    'documents.table.actions': 'Actions',
    'documents.source.gdrive': 'GDrive',
    'documents.source.individual': 'Individuelle',
    'documents.status.explored': 'Explor\xE9',
    'documents.status.pending': '\xC0 explorer',
    'documents.status.unassigned': 'Projet \xE0 associer',
    'documents.status.inactive': 'Aucun projet actif',
    'documents.status.broken': 'Source inaccessible',
    'documents.curatedSources.title': 'Sources individuelles',
    'documents.curatedSources.desc': 'Ajoutez un document ou une note, choisissez ses projets et, si besoin, ses labels. La source appara\xEEtra ensuite dans le tableau, o\xF9 cette affectation restera modifiable.',
    'documents.curatedSources.addButton': 'Ajouter une source individuelle',
    'documents.curatedSources.urlPlaceholder': 'URL ou ID Google Drive\u2026',
    'documents.curatedSources.kindDocument': 'Document',
    'documents.curatedSources.kindMeetingNote': 'Note de r\xE9union',
    'documents.curatedSources.add': 'Ajouter',
    'documents.curatedSources.type': 'Type',
    'documents.curatedSources.projects': 'Projets autoris\xE9s *',
    'documents.curatedSources.labels': 'Labels',
    'documents.curatedSources.noThemes': 'Aucun label configur\xE9.',
    'documents.curatedSources.scopeWarning': 'Le document complet sera partag\xE9 avec chacun des projets s\xE9lectionn\xE9s. L\u2019isolation par section viendra avec le d\xE9coupage en chunks.',
    'documents.curatedSources.projectRequired': 'S\xE9lectionnez au moins un projet.',
    'documents.curatedSources.noProjects': 'Cr\xE9ez d\u2019abord un projet.',
    'documents.curatedSources.unassignedBadge': '\xE0 affecter \u2014 non scann\xE9e',
    'documents.curatedSources.inactiveBadge': 'aucun projet actif \u2014 non scann\xE9e',
    'documents.curatedSources.shortcutMissingBadge': 'raccourci manquant',
    'documents.curatedSources.saveProjects': 'Enregistrer',
    'documents.curatedSources.editProjects': 'Modifier l\u2019affectation',
    'documents.curatedSources.cancelProjects': 'Annuler',
    'documents.curatedSources.saved': 'Affectation enregistr\xE9e.',
    'documents.curatedSources.empty': 'Aucune source individuelle.',
    'documents.curatedSources.pendingBadge': 'en attente de scan',
    'documents.curatedSources.brokenBadge': 'cible introuvable',
    'documents.curatedSources.remove': 'Retirer cette source',
    'documents.curatedSources.addError': 'Erreur : ',
    'documents.curatedSources.loadError': 'Erreur de chargement : ',
    'csvImport.button': 'Importer un CSV',
    'csvImport.title': 'Import CSV de sources',
    'csvImport.desc': 'Colonnes attendues : url (obligatoire), kind (document ou meetingNote, d\xE9faut document), projectCodes (obligatoire), labelCodes (optionnel). Premi\xE8re ligne = en-t\xEAtes, ordre libre. Plusieurs valeurs dans une colonne : s\xE9par\xE9es par \xAB | \xBB (ex. ALPHA|BETA).',
    'csvImport.downloadSample': 'T\xE9l\xE9charger un exemple',
    'csvImport.import': 'Importer',
    'csvImport.summary': '{succeeded} import\xE9e(s), {failed} \xE9chec(s).',
    'csvImport.error': 'Erreur : ',
    'csvImport.readError': 'Impossible de lire ce fichier.',
    'labels.title': 'Labels',
    'labels.desc': 'Gmail sert de r\xE9f\xE9rentiel : cr\xE9ez/renommez vos labels directement dans Gmail, puis importez-les ici pour classer documents et fils de discussion. Aucune cr\xE9ation manuelle c\xF4t\xE9 MyAssistant.',
    'labels.importButton': 'Importer depuis Gmail',
    'labels.importResult': '{imported} nouveau(x), {renamed} renomm\xE9(s).',
    'labels.importAdopted': '{adopted} ligne(s) h\xE9rit\xE9e(s) rattach\xE9e(s) \xE0 leur label Gmail.',
    'labels.importRemoved': '{removed} label(s) obsol\xE8te(s) retir\xE9(s) \u2014 absent(s) de Gmail.',
    'labels.importSources': '{sourcesRewritten} source(s) Drive r\xE9affect\xE9e(s) au nouveau code.',
    'labels.importError': 'Erreur : ',
    'labels.empty': 'Aucun label \u2014 importez-en depuis Gmail.',
    'threads.title': 'Fils de discussion',
    'threads.desc': 'Fils Gmail ing\xE9r\xE9s \u2014 les labels refl\xE8tent ceux r\xE9ellement appliqu\xE9s dans Gmail, import\xE9s \xE0 chaque scan mail. Pour changer un label, modifiez-le dans Gmail puis relancez le scan.',
    'threads.searchPlaceholder': 'Rechercher un sujet\u2026',
    'threads.empty': 'Aucun fil de discussion.',
    'threads.loadError': 'Erreur de chargement : ',
    'threads.countSuffix': ' fil(s)',
    'threads.table.subject': 'Sujet',
    'threads.table.messages': 'Messages',
    'threads.table.lastMessage': 'Dernier message',
    'projects.desc': "Cr\xE9er/\xE9diter une ligne PROJECTS du r\xE9f\xE9rentiel \u2014 remplace l'\xE9dition \xE0 la main dans la Sheet pour les champs d'identit\xE9. Les associations (classeur planning, label Gmail, jalons) se feront depuis la fiche projet, pas encore construites ici.",
    'projects.formTitleNew': 'Nouveau projet',
    'projects.formTitleEdit': '\xC9diter {code}',
    'projects.newProject': 'Nouveau projet',
    'projects.create': 'Cr\xE9er le projet',
    'projects.save': 'Enregistrer',
    'projects.listTitle': 'Projets',
    'projects.countSuffix': ' projet(s)',
    'projects.empty': 'Aucun projet \u2014 clique sur "Nouveau projet" pour cr\xE9er le premier.',
    'projects.table.code': 'Code',
    'projects.table.edit': '\xC9diter',
    'projects.field.code': 'Code *',
    'projects.field.codePlaceholder': 'ex. ATA92_ELEC',
    'projects.field.codeHint': 'Majuscules/chiffres/underscore, 2 \xE0 40 caract\xE8res \u2014 jamais modifiable apr\xE8s cr\xE9ation (r\xE9f\xE9renc\xE9 par les documents/fils/actions).',
    'projects.field.label': 'Libell\xE9',
    'projects.field.scope': 'Scope',
    'projects.field.status': 'Statut',
    'projects.field.statusHint': 'Seul \xAB En cours \xBB active les scans Gmail/Drive et la g\xE9n\xE9ration du corpus GEM.',
    'projects.status.choose': 'Choisir un statut\u2026',
    'projects.status.inProgress': 'En cours',
    'projects.status.paused': 'En pause',
    'projects.status.completed': 'Termin\xE9',
    'projects.status.cancelled': 'Annul\xE9',
    'projects.status.unknown': 'Inconnu',
    'projects.field.startDate': 'Date de d\xE9but',
    'projects.field.endDate': 'Date de fin',
    'projects.createError': '\xC9chec de la cr\xE9ation : ',
    'projects.saveError': "\xC9chec de l'enregistrement : ",
    'projects.loadError': 'Erreur de chargement : ',
    'projects.created': 'Projet cr\xE9\xE9.',
    'projects.saved': 'Projet enregistr\xE9.',
    'projects.cancelledWarning': "Le corpus existant est maintenant fig\xE9. Retirez manuellement ses fichiers du Gem concern\xE9 ; MyAssistant ne peut pas d\xE9tacher une source Knowledge de Gemini.",
    'projects.gmail.title': 'Labels Gmail',
    'projects.gmail.desc': "Coche un ou plusieurs labels Gmail existants pour les associer, ou cr\xE9e-en un nouveau selon la convention ({pr\xE9fixe}{code}). D\xE9cocher n'efface jamais le label lui-m\xEAme.",
    'projects.gmail.filterPlaceholder': 'Filtrer les labels\u2026',
    'projects.gmail.createNew': 'Cr\xE9er un nouveau label',
    'projects.gmail.none': 'Aucun label Gmail trouv\xE9.',
    'projects.gmail.noMatch': 'Aucun label ne correspond \xE0 ce filtre.',
    'projects.gmail.loadError': 'Erreur de chargement des labels : ',
    'projects.gmail.associateError': "\xC9chec de l'association : ",
    'projects.gmail.createError': '\xC9chec de la cr\xE9ation : ',
    'projects.gmail.removeError': '\xC9chec de la dissociation : ',
    'projects.gmail.associated': 'Label associ\xE9.',
    'projects.gmail.removed': 'Label dissoci\xE9.',
    'projects.planning.title': 'Classeur planning',
    'projects.planning.desc': "Cr\xE9e un classeur Tasks/Resources d\xE9di\xE9 dans le dossier Planner/, ou associe un classeur d\xE9j\xE0 existant en collant son URL. Dissocier n'efface jamais le classeur lui-m\xEAme.",
    'projects.planning.urlPlaceholder': 'URL ou ID du classeur planner',
    'projects.planning.associate': 'Associer',
    'projects.planning.createNew': 'Cr\xE9er un nouveau classeur',
    'projects.planning.remove': 'Dissocier',
    'projects.planning.none': 'Aucun classeur associ\xE9.',
    'projects.planning.current': 'Ouvrir le classeur associ\xE9',
    'projects.planning.associateError': "\xC9chec de l'association : ",
    'projects.planning.createError': '\xC9chec de la cr\xE9ation : ',
    'projects.planning.removeError': '\xC9chec de la dissociation : ',
    'projects.planning.associated': 'Classeur associ\xE9.',
    'projects.planning.removed': 'Classeur dissoci\xE9.'
  },
  en: {
    'app.subtitle': 'Drive & Gmail discovery, Markdown generation for the GEM',
    'nav.dashboard': 'Dashboard',
    'nav.documents': 'Documents',
    'nav.threads': 'Threads',
    'nav.projects': 'Projects',
    'nav.settings': 'Settings',
    'drive.title': 'Drive discovery',
    'drive.desc': 'Scans the configured folders, extracts, classifies, updates DOCUMENTS.',
    'mail.title': 'Gmail ingestion',
    'mail.desc': 'Thread-based, sliding window + promotion (\xA75.2). No attachment is ever ingested automatically.',
    'markdown.title': 'Markdown (GEM)',
    'markdown.desc': 'Regenerates INDEX_*.md and the per-project corpus on Drive.',
    'status.title': 'Status & quarantine',
    'settings.title': 'Settings',
    'settings.desc': 'Script properties for this Apps Script project \u2014 only affects rag (see ARCHITECTURE.md \xA74.4: siloed, not shared with backlog/planner).',
    'install.title': 'Installation',
    'install.desc': 'Automatically creates the shared folders and workbooks (Reference, Index) on your Drive if they don\\'t exist yet, and saves their IDs below \u2014 do this first, before installing backlog and planner from their own settings.',
    'install.run': 'Install',
    'install.done': 'Installation complete \u2014 workbooks and folders created (or already there) and saved.',
    'action.runScan': 'Run scan',
    'action.generate': 'Generate',
    'action.refresh': 'Refresh',
    'action.save': 'Save',
    'action.cancel': 'Cancel',
    'common.close': 'Close',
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
    'stat.filesRetired': 'Stale files retired',
    'stat.projectsSkipped': 'Inactive projects skipped',
    'stat.tokensEstimated': 'Estimated tokens',
    'stat.budget': 'GEM budget',
    'markdown.cancelledWarning': 'Manually remove cancelled project corpora from the Gem: {codes}.',
    'markdown.indexOnly': '{count} source(s) index-only (content not published)',
    'markdown.indexOnlyReason': '~{tokens} tokens \u2014 above the per-source budget; no excerpt published, the GEM points to the original',
    'markdown.heaviest': 'Heaviest sources',
    'stat.decisionsPublished': 'Decisions published',
    'markdown.decisionsExcluded': '{count} decision(s) excluded \u2014 effective confidentiality',
    'markdown.decisionsExcludedReason': 'one restricted proof, or one unresolved evidence link, is enough to keep a decision out of the corpus',
    'volume.title': 'Corpus volume',
    'volume.desc': 'Volume currently selected for the GEM, measured without regenerating the files.',
    'volume.estimated': 'Current estimate',
    'volume.byProject': 'By project',
    'volume.indexOnly': '{count} source(s) over the cap \u2014 content not published',
    'volume.lastRender': 'Last actual render',
    'volume.lastRenderNever': 'none since deployment',
    'volume.approxNote': 'Content-only estimate: rendering adds front-matter, headers and INDEX files, not counted here. The exact figure is the last render.',
    'volume.measuredAt': 'Measured at',
    'volume.projectLine': '{docs} doc / {threads} threads',
    'volume.overCap': '{count} over cap',
    'stat.driveCursor': 'Drive scan cursor',
    'stat.quarantineCount': 'Quarantined',
    'quarantine.empty': 'Nothing in quarantine.',
    'quarantine.clear': 'Clear quarantine',
    'quarantine.badge': 'quarantined',
    'unit.seconds': 's',
    'settings.section.general': 'General',
    'settings.section.sources': 'Sources',
    'settings.section.emails': 'Emails',
    'settings.section.automation': 'Automation',
    'automation.title': 'Automatic monitoring',
    'automation.desc': 'Configures time-driven triggers for the Apps Script project. Each job has its own frequency.',
    'automation.drive.label': 'Google Drive documents',
    'automation.drive.desc': 'Detects new or modified documents in the configured folders.',
    'automation.mail.label': 'Gmail emails',
    'automation.mail.desc': 'Looks for new or modified threads carrying a project label.',
    'automation.markdown.label': 'Markdown for the GEM',
    'automation.markdown.desc': 'Regenerates Markdown files from content that has already been analyzed.',
    'automation.disabled': 'Disabled',
    'automation.manual': 'Existing manual trigger \u2014 keep',
    'automation.every15m': 'Every 15 minutes',
    'automation.every30m': 'Every 30 minutes',
    'automation.every1h': 'Every hour',
    'automation.every2h': 'Every 2 hours',
    'automation.every4h': 'Every 4 hours',
    'automation.every6h': 'Every 6 hours',
    'automation.every12h': 'Every 12 hours',
    'automation.every24h': 'Every day',
    'automation.save': 'Save automation',
    'automation.saved': 'Automation saved',
    'automation.active': 'Active',
    'automation.inactive': 'Inactive',
    'folderPicker.title': 'Choose a Google Drive folder',
    'folderPicker.choose': 'Choose a folder',
    'folderPicker.add': 'Add a folder',
    'folderPicker.searchPlaceholder': 'Filter displayed folders\u2026',
    'folderPicker.selectCurrent': 'Select this folder',
    'folderPicker.up': 'Parent folder',
    'folderPicker.empty': 'No subfolder.',
    'folderPicker.loading': 'Loading folders\u2026',
    'folderPicker.remove': 'Remove this folder',
    'spreadsheetPicker.title': 'Choose a Google Sheets workbook',
    'spreadsheetPicker.choose': 'Choose a workbook',
    'spreadsheetPicker.empty': 'No folder or Google Sheets workbook.',
    'spreadsheetPicker.remove': 'Remove this workbook',
    'documents.title': 'Documents and sources',
    'documents.desc': 'Unified list of explored documents and pending individual sources. Project assignments for an individual source are managed directly in the table.',
    'documents.searchPlaceholder': 'Search a title\u2026',
    'documents.empty': 'No documents or sources.',
    'documents.loadError': 'Load error: ',
    'documents.restrictedBadge': 'restricted',
    'documents.curatedBadge': 'Explored',
    'documents.countSuffix': ' item(s)',
    'documents.filter.sourceAll': 'All sources',
    'documents.filter.allProjects': 'All projects',
    'documents.filter.allTypes': 'All types',
    'documents.filter.allStatus': 'All statuses',
    'documents.table.title': 'Title',
    'documents.table.source': 'Source',
    'documents.table.type': 'Type',
    'documents.table.project': 'Project',
    'documents.table.labels': 'Labels',
    'documents.table.status': 'Status',
    'documents.table.date': 'Scanned on',
    'documents.table.actions': 'Actions',
    'documents.source.gdrive': 'Google Drive',
    'documents.source.individual': 'Individual',
    'documents.status.explored': 'Explored',
    'documents.status.pending': 'Pending exploration',
    'documents.status.unassigned': 'Project assignment required',
    'documents.status.inactive': 'No active project',
    'documents.status.broken': 'Source unavailable',
    'documents.curatedSources.title': 'Individual sources',
    'documents.curatedSources.desc': 'Add a document or note, choose its projects and, optionally, its labels. The source will then appear in the table, where that assignment remains editable.',
    'documents.curatedSources.addButton': 'Add individual source',
    'documents.curatedSources.urlPlaceholder': 'Google Drive URL or ID\u2026',
    'documents.curatedSources.kindDocument': 'Document',
    'documents.curatedSources.kindMeetingNote': 'Meeting notes',
    'documents.curatedSources.add': 'Add',
    'documents.curatedSources.type': 'Type',
    'documents.curatedSources.projects': 'Authorized projects *',
    'documents.curatedSources.labels': 'Labels',
    'documents.curatedSources.noThemes': 'No label configured.',
    'documents.curatedSources.scopeWarning': 'The whole document will be shared with every selected project. Section-level isolation will require chunking.',
    'documents.curatedSources.projectRequired': 'Select at least one project.',
    'documents.curatedSources.noProjects': 'Create a project first.',
    'documents.curatedSources.unassignedBadge': 'assignment required \u2014 not scanned',
    'documents.curatedSources.inactiveBadge': 'no active project \u2014 not scanned',
    'documents.curatedSources.shortcutMissingBadge': 'shortcut missing',
    'documents.curatedSources.saveProjects': 'Save',
    'documents.curatedSources.editProjects': 'Edit assignment',
    'documents.curatedSources.cancelProjects': 'Cancel',
    'documents.curatedSources.saved': 'Assignment saved.',
    'documents.curatedSources.empty': 'No individual sources.',
    'documents.curatedSources.pendingBadge': 'pending scan',
    'documents.curatedSources.brokenBadge': 'target not found',
    'documents.curatedSources.remove': 'Remove this source',
    'documents.curatedSources.addError': 'Error: ',
    'documents.curatedSources.loadError': 'Load error: ',
    'csvImport.button': 'Import a CSV',
    'csvImport.title': 'CSV source import',
    'csvImport.desc': 'Expected columns: url (required), kind (document or meetingNote, defaults to document), projectCodes (required), labelCodes (optional). First row = headers, any order. Multiple values in a column: separated by "|" (e.g. ALPHA|BETA).',
    'csvImport.downloadSample': 'Download a sample',
    'csvImport.import': 'Import',
    'csvImport.summary': '{succeeded} imported, {failed} failed.',
    'csvImport.error': 'Error: ',
    'csvImport.readError': 'Could not read this file.',
    'labels.title': 'Labels',
    'labels.desc': 'Gmail is the source of truth: create/rename labels directly in Gmail, then import them here to classify documents and threads. No manual creation on the MyAssistant side.',
    'labels.importButton': 'Import from Gmail',
    'labels.importResult': '{imported} new, {renamed} renamed.',
    'labels.importAdopted': '{adopted} legacy row(s) linked to their Gmail label.',
    'labels.importRemoved': '{removed} stale label(s) removed \u2014 no longer in Gmail.',
    'labels.importSources': '{sourcesRewritten} Drive source(s) remapped to the new code.',
    'labels.importError': 'Error: ',
    'labels.empty': 'No labels \u2014 import some from Gmail.',
    'threads.title': 'Threads',
    'threads.desc': 'Ingested Gmail threads \u2014 labels mirror what is actually applied in Gmail, imported on every mail scan. To change a label, edit it in Gmail and re-run the scan.',
    'threads.searchPlaceholder': 'Search a subject\u2026',
    'threads.empty': 'No threads.',
    'threads.loadError': 'Load error: ',
    'threads.countSuffix': ' thread(s)',
    'threads.table.subject': 'Subject',
    'threads.table.messages': 'Messages',
    'threads.table.lastMessage': 'Last message',
    'projects.desc': "Create/edit a PROJECTS row in the referentiel \u2014 replaces hand-editing the Sheet for identity fields. Associations (planning workbook, Gmail label, milestones) will happen from the project record, not built here yet.",
    'projects.formTitleNew': 'New project',
    'projects.formTitleEdit': 'Edit {code}',
    'projects.newProject': 'New project',
    'projects.create': 'Create project',
    'projects.save': 'Save',
    'projects.listTitle': 'Projects',
    'projects.countSuffix': ' project(s)',
    'projects.empty': 'No projects yet \u2014 click "New project" to create the first one.',
    'projects.table.code': 'Code',
    'projects.table.edit': 'Edit',
    'projects.field.code': 'Code *',
    'projects.field.codePlaceholder': 'e.g. ATA92_ELEC',
    'projects.field.codeHint': 'Uppercase/digits/underscore, 2 to 40 characters \u2014 never editable after creation (referenced by documents/threads/actions).',
    'projects.field.label': 'Label',
    'projects.field.scope': 'Scope',
    'projects.field.status': 'Status',
    'projects.field.statusHint': 'Only \u201CIn progress\u201D enables Gmail/Drive scans and GEM corpus generation.',
    'projects.status.choose': 'Choose a status\u2026',
    'projects.status.inProgress': 'In progress',
    'projects.status.paused': 'Paused',
    'projects.status.completed': 'Completed',
    'projects.status.cancelled': 'Cancelled',
    'projects.status.unknown': 'Unknown',
    'projects.field.startDate': 'Start date',
    'projects.field.endDate': 'End date',
    'projects.createError': 'Create failed: ',
    'projects.saveError': 'Save failed: ',
    'projects.loadError': 'Load error: ',
    'projects.created': 'Project created.',
    'projects.saved': 'Project saved.',
    'projects.cancelledWarning': 'The existing corpus is now frozen. Manually remove its files from the relevant Gem; MyAssistant cannot detach a Gemini Knowledge source.',
    'projects.gmail.title': 'Gmail labels',
    'projects.gmail.desc': 'Check one or more existing Gmail labels to associate them, or create a new one following the convention ({prefix}{code}). Unchecking never deletes the label itself.',
    'projects.gmail.filterPlaceholder': 'Filter labels\u2026',
    'projects.gmail.createNew': 'Create a new label',
    'projects.gmail.none': 'No Gmail label found.',
    'projects.gmail.noMatch': 'No label matches this filter.',
    'projects.gmail.loadError': 'Error loading labels: ',
    'projects.gmail.associateError': 'Association failed: ',
    'projects.gmail.createError': 'Create failed: ',
    'projects.gmail.removeError': 'Removal failed: ',
    'projects.gmail.associated': 'Label associated.',
    'projects.gmail.removed': 'Label removed.',
    'projects.planning.title': 'Planning workbook',
    'projects.planning.desc': 'Creates a dedicated Tasks/Resources workbook in the Planner/ folder, or associates an existing one by pasting its URL. Removing the association never deletes the workbook itself.',
    'projects.planning.urlPlaceholder': 'Planner workbook URL or ID',
    'projects.planning.associate': 'Associate',
    'projects.planning.createNew': 'Create a new workbook',
    'projects.planning.remove': 'Remove',
    'projects.planning.none': 'No workbook associated.',
    'projects.planning.current': 'Open the associated workbook',
    'projects.planning.associateError': 'Association failed: ',
    'projects.planning.createError': 'Create failed: ',
    'projects.planning.removeError': 'Removal failed: ',
    'projects.planning.associated': 'Workbook associated.',
    'projects.planning.removed': 'Workbook removed.'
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
  document.querySelectorAll('[data-i18n-placeholder]').forEach(function (el) {
    el.placeholder = t(el.dataset.i18nPlaceholder);
  });
  document.querySelectorAll('[data-i18n-aria-label]').forEach(function (el) {
    el.setAttribute('aria-label', t(el.dataset.i18nAriaLabel));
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
  ['drive-result', 'mail-result', 'render-result', 'volume-result'].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.innerHTML = '';
  });
  refreshStatus();
  // La jauge porte des libell\xE9s traduits : on la relit plut\xF4t que de la
  // laisser vide apr\xE8s un changement de langue.
  refreshCorpusVolume();
  if (configFormLoaded) { configFormLoaded = false; loadConfigForm(); }
  if (documentsLoaded) {
    // Les donn\xE9es ne changent pas avec la langue, seuls les libell\xE9s
    // ("Tous", badges de statut) \u2014 un nouveau rendu suffit, pas un nouvel appel serveur.
    populateDocumentFilters(allDocuments);
    applyDocumentFilters();
  }
  if (projectsLoaded) renderProjectsTable(allProjects);
  renderCuratedAddProjects();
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
  checkCircle: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline>',
  trash2: '<polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line>',
  link: '<path d="M15 7h3a5 5 0 0 1 5 5 5 5 0 0 1-5 5h-3m-6 0H6a5 5 0 0 1-5-5 5 5 0 0 1 5-5h3"></path><line x1="8" y1="12" x2="16" y2="12"></line>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line>',
  edit: '<path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"></path>'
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
      if (tab.dataset.tab === 'settings') { loadConfigForm(); loadLabels(); }
      if (tab.dataset.tab === 'documents') { loadProjects(); loadLabels(); loadDocuments(); }
      if (tab.dataset.tab === 'threads') { loadLabels(); loadThreads(); }
      if (tab.dataset.tab === 'projects') loadProjects();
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
  var failureKeys = r.failures ? Object.keys(r.failures) : [];
  if (failureKeys.length) {
    html += '<ul class="quarantine-list">' + failureKeys.map(function (key) {
      return '<li>' + escapeHtml(key) + '<br><span class="quarantine-reason">' + escapeHtml(r.failures[key]) + '</span></li>';
    }).join('') + '</ul>';
  }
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
    statRow('stat.filesRetired', (r.filesRetired || []).length, (r.filesRetired || []).length ? 'warning' : null) +
    statRow('stat.tokensEstimated', r.estimatedTokens.toLocaleString(currentLang === 'fr' ? 'fr-FR' : 'en-US')) +
    '<div class="stat-row"><span class="stat-label">' + escapeHtml(t('stat.budget')) + '</span><span class="stat-value">' + r.budgetUsedPercent + '%</span></div>' +
    '<div class="progress-track"><div class="progress-fill ' + tone + '" style="width:' + pct + '%;"></div></div>';
  html += statRow('stat.decisionsPublished', r.decisionsPublished || 0);
  var decisionsExcluded = r.decisionsExcluded || [];
  if (decisionsExcluded.length) {
    // L'exclusion doit \xEAtre VUE : une d\xE9cision qui n'atteint jamais le GEM
    // sans que personne le sache est la perte silencieuse que \xA76.4 interdit.
    html += '<div class="pill pill-warning" style="margin-top:8px;">' + iconSvg('alertTriangle') + ' ' +
      escapeHtml(t('markdown.decisionsExcluded').replace('{count}', decisionsExcluded.length)) + '</div>';
    html += '<ul class="quarantine-list">' + decisionsExcluded.map(function (d) {
      return '<li>' + escapeHtml(d.id) + ' <span class="quarantine-reason">' + escapeHtml(d.reason) + '</span></li>';
    }).join('') + '</ul>';
    html += '<p class="settings-hint">' + escapeHtml(t('markdown.decisionsExcludedReason')) + '</p>';
  }
  if (r.skippedProjectCodes && r.skippedProjectCodes.length) {
    html += statRow('stat.projectsSkipped', r.skippedProjectCodes.length, 'muted');
  }
  if (r.cancelledProjectCodes && r.cancelledProjectCodes.length) {
    html += '<div class="pill pill-danger" style="margin-top:4px;">' + iconSvg('alertTriangle') + ' ' +
      escapeHtml(t('markdown.cancelledWarning').replace('{codes}', r.cancelledProjectCodes.join(', '))) + '</div>';
  }
  var indexOnly = r.indexOnlySources || [];
  if (indexOnly.length) {
    html += '<div class="pill pill-warning" style="margin-top:8px;">' + iconSvg('alertTriangle') + ' ' +
      escapeHtml(t('markdown.indexOnly').replace('{count}', indexOnly.length)) + '</div>';
    html += '<ul class="quarantine-list">' + indexOnly.map(function (s) {
      return '<li>' + escapeHtml(s.title) +
        '<br><span class="quarantine-reason">' + escapeHtml(t('markdown.indexOnlyReason')
          .replace('{tokens}', s.tokens.toLocaleString(currentLang === 'fr' ? 'fr-FR' : 'en-US'))) + '</span></li>';
    }).join('') + '</ul>';
  }
  var heaviest = r.heaviestSources || [];
  if (heaviest.length) {
    html += '<details style="margin-top:8px;"><summary class="stat-label" style="cursor:pointer;font-size:12.5px;">' +
      escapeHtml(t('markdown.heaviest')) + '</summary>';
    html += '<ul class="quarantine-list">' + heaviest.map(function (s) {
      return '<li>' + escapeHtml(s.title) + ' \u2014 ' +
        s.tokens.toLocaleString(currentLang === 'fr' ? 'fr-FR' : 'en-US') + ' tokens</li>';
    }).join('') + '</ul></details>';
  }
  el.innerHTML = html;
}

function renderStatusResult(r, err) {
  var el = document.getElementById('status-result');
  if (err) { el.innerHTML = '<div class="error-text">' + escapeHtml(errorMessage(err)) + '</div>'; return; }
  var html = statRow('stat.driveCursor', r.driveCursor);
  if (r.driveQuarantine.length) {
    html += '<div class="stat-row"><span class="stat-label">' + escapeHtml(t('stat.quarantineCount')) + '</span><span class="pill pill-danger">' + r.driveQuarantine.length + '</span></div>';
    var reasons = r.driveQuarantineReasons || {};
    html += '<ul class="quarantine-list">' + r.driveQuarantine.map(function (id) {
      var reason = reasons[id] ? '<br><span class="quarantine-reason">' + escapeHtml(reasons[id]) + '</span>' : '';
      return '<li>' + escapeHtml(id) + reason + '</li>';
    }).join('') + '</ul>';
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
// (description des champs, voir core/config CONFIG_FIELDS) \u2014 chaque champ
// porte d\xE9j\xE0 ses deux libell\xE9s (label/labelEn, description/descriptionEn),
// choisis selon currentLang dans renderConfigFieldHtml (voir aussi les
// valeurs d\xE9j\xE0 saisies par l'utilisateur, jamais traduites, elles). Le
// regroupement par section (f.section) est d\xE9cid\xE9 c\xF4t\xE9 serveur
// (core/config), pas ici \u2014 cette fonction ne fait qu'ordonner/afficher.
// ----------------------------------------------------------------------
var configFormLoaded = false;
var SETTINGS_SECTION_ORDER = ['general', 'sources', 'emails'];
var FOLDER_CONFIG_KEYS = ['MARKDOWN_FOLDER_ID', 'CONTENT_FOLDER_ID', 'SCAN_FOLDER_IDS', 'MEETING_NOTES_FOLDER_ID', 'CURATED_FOLDER_ID'];
var SPREADSHEET_CONFIG_KEYS = ['REFERENTIEL_SPREADSHEET_ID', 'INDEX_SPREADSHEET_ID', 'RAG_SPREADSHEET_ID'];
var DRIVE_CONFIG_KEYS = FOLDER_CONFIG_KEYS.concat(SPREADSHEET_CONFIG_KEYS);
var folderSelections = {};
var activeSettingsSection = 'general';
var folderPickerState = { targetKey: null, multiple: false, mode: 'folder', listing: null };

function isFolderConfigField(f) {
  return FOLDER_CONFIG_KEYS.indexOf(f.key) !== -1;
}

function isSpreadsheetConfigField(f) {
  return SPREADSHEET_CONFIG_KEYS.indexOf(f.key) !== -1;
}

function splitConfigList(value) {
  return String(value || '').split(',').map(function (id) { return id.trim(); }).filter(Boolean);
}

function renderConfigFieldHtml(f, value) {
  var label = (currentLang === 'en' && f.labelEn) ? f.labelEn : f.label;
  var description = (currentLang === 'en' && f.descriptionEn) ? f.descriptionEn : f.description;
  if (f.key === 'ENVIRONMENT') {
    return '<div class="form-field"><label>' + escapeHtml(label) + (f.required ? ' *' : '') + '</label>' +
      '<select class="config-field" data-key="ENVIRONMENT">' +
      '<option value="prod"' + (value === 'prod' ? ' selected' : '') + '>Prod</option>' +
      '<option value="dev"' + (value === 'dev' ? ' selected' : '') + '>Dev</option>' +
      '</select><div class="field-hint">' + escapeHtml(description) + '</div></div>';
  }
  if (isFolderConfigField(f) || isSpreadsheetConfigField(f)) {
    var isSpreadsheet = isSpreadsheetConfigField(f);
    folderSelections[f.key] = splitConfigList(value).map(function (id) { return { id: id, name: id, url: '' }; });
    return '<div class="form-field folder-config-field" data-folder-key="' + escapeHtml(f.key) + '">' +
      '<label>' + escapeHtml(label) + (f.required ? ' *' : '') + '</label>' +
      '<input type="hidden" class="config-field" data-key="' + escapeHtml(f.key) + '" value="' + escapeHtml(value) + '">' +
      '<div class="folder-selection-list" data-folder-list="' + escapeHtml(f.key) + '"></div>' +
      '<button type="button" class="btn-ghost folder-picker-open" data-folder-key="' + escapeHtml(f.key) + '">' +
        iconSvg(isSpreadsheet ? 'fileText' : 'hardDrive') + ' ' +
        escapeHtml(t(isSpreadsheet ? 'spreadsheetPicker.choose' : (f.key === 'SCAN_FOLDER_IDS' ? 'folderPicker.add' : 'folderPicker.choose'))) +
      '</button>' +
      '<div class="field-hint">' + escapeHtml(description) + '</div>' +
      '</div>';
  }
  var inputType = f.type === 'number' ? 'number' : 'text';
  return '<div class="form-field">' +
    '<label>' + escapeHtml(label) + (f.required ? ' *' : '') + '</label>' +
    '<input type="' + inputType + '" class="config-field" data-key="' + escapeHtml(f.key) + '" value="' + escapeHtml(value) + '">' +
    '<div class="field-hint">' + escapeHtml(description) + '</div>' +
    '</div>';
}

function setSettingsSection(section) {
  activeSettingsSection = section;
  document.querySelectorAll('.settings-nav-btn').forEach(function (btn) {
    btn.classList.toggle('active', btn.dataset.settingsTarget === section);
  });
  document.querySelectorAll('.settings-section').forEach(function (panel) {
    panel.classList.toggle('active', panel.dataset.settingsSection === section);
  });
  document.getElementById('btn-save-config').hidden = section === 'automation';
  document.getElementById('config-result').hidden = section === 'automation';
}

function wireSettingsNav() {
  document.querySelectorAll('.settings-nav-btn').forEach(function (btn) {
    btn.addEventListener('click', function () { setSettingsSection(btn.dataset.settingsTarget); });
  });
}

var AUTOMATION_JOBS = ['drive', 'mail', 'markdown'];

function automationOptionsHtml() {
  return [
    [0, 'automation.disabled'],
    [-1, 'automation.manual'],
    [15, 'automation.every15m'],
    [30, 'automation.every30m'],
    [60, 'automation.every1h'],
    [120, 'automation.every2h'],
    [240, 'automation.every4h'],
    [360, 'automation.every6h'],
    [720, 'automation.every12h'],
    [1440, 'automation.every24h']
  ].map(function (option) {
    return '<option value="' + option[0] + '">' + escapeHtml(t(option[1])) + '</option>';
  }).join('');
}

/** Bloc "Labels" inject\xE9 dans la section Emails (voir loadConfigForm) \u2014 Gmail est le r\xE9f\xE9rentiel, ce n'est pas un champ CONFIG_FIELDS g\xE9n\xE9rique. */
function labelsImportSectionHtml() {
  return '<div class="install-panel labels-import-panel">' +
    '<h3>' + escapeHtml(t('labels.title')) + '</h3>' +
    '<p class="field-hint">' + escapeHtml(t('labels.desc')) + '</p>' +
    '<button id="btn-import-gmail-labels" type="button" class="btn-primary">' + iconSvg('mail') + ' ' + escapeHtml(t('labels.importButton')) + '</button>' +
    '<div id="labels-import-result" class="stat-list"></div>' +
    '<div id="labels-admin-list" class="chip-group"></div>' +
    '</div>';
}

function wireLabelsImportButton() {
  var button = document.getElementById('btn-import-gmail-labels');
  if (!button) return;
  button.addEventListener('click', function () {
    var result = document.getElementById('labels-import-result');
    button.disabled = true;
    result.innerHTML = '<div class="empty-hint">' + escapeHtml(t('common.running')) + '</div>';
    google.script.run
      .withSuccessHandler(function (r) {
        button.disabled = false;
        var importHtml = '<div class="pill pill-success">' + escapeHtml(t('labels.importResult').replace('{imported}', r.imported).replace('{renamed}', r.renamed)) + '</div>';
        if (r.adopted) {
          importHtml += '<div class="pill pill-muted">' + escapeHtml(t('labels.importAdopted').replace('{adopted}', r.adopted)) + '</div>';
        }
        if (r.removed) {
          importHtml += '<div class="pill pill-muted">' + escapeHtml(t('labels.importRemoved').replace('{removed}', r.removed)) + '</div>';
        }
        if (r.sourcesRewritten) {
          importHtml += '<div class="pill pill-muted">' + escapeHtml(t('labels.importSources').replace('{sourcesRewritten}', r.sourcesRewritten)) + '</div>';
        }
        result.innerHTML = importHtml;
        reloadLabels();
      })
      .withFailureHandler(function (err) {
        button.disabled = false;
        result.innerHTML = '<div class="error-text">' + escapeHtml(t('labels.importError') + errorMessage(err)) + '</div>';
      })
      .api_importGmailLabels();
  });
}

function automationSettingsHtml() {
  var jobs = AUTOMATION_JOBS.map(function (id) {
    return '<div class="automation-row"><div class="automation-copy"><label for="automation-' + id + '">' +
      escapeHtml(t('automation.' + id + '.label')) + '</label><div class="field-hint">' +
      escapeHtml(t('automation.' + id + '.desc')) + '</div></div><div class="automation-control">' +
      '<select id="automation-' + id + '" class="automation-frequency" data-automation-id="' + id + '">' +
      automationOptionsHtml() + '</select><span class="automation-status" data-automation-status="' + id + '"></span></div></div>';
  }).join('');
  return '<div class="settings-section" data-settings-section="automation"><div class="automation-heading">' +
    '<h3>' + escapeHtml(t('automation.title')) + '</h3><p>' + escapeHtml(t('automation.desc')) + '</p></div>' + jobs +
    '<button id="btn-save-automation" type="button" class="btn-primary">' + escapeHtml(t('automation.save')) + '</button>' +
    '<div id="automation-result" class="stat-list"></div></div>';
}

function renderAutomationSettings(settings, err) {
  var result = document.getElementById('automation-result');
  if (!result) return;
  if (err) {
    result.innerHTML = '<div class="error-text">' + escapeHtml(errorMessage(err)) + '</div>';
    return;
  }
  settings.forEach(function (setting) {
    var select = document.querySelector('.automation-frequency[data-automation-id="' + setting.id + '"]');
    var status = document.querySelector('[data-automation-status="' + setting.id + '"]');
    if (select) select.value = String(setting.frequencyMinutes);
    if (status) {
      var active = setting.triggerCount > 0;
      status.className = 'automation-status pill ' + (active ? 'pill-success' : 'pill-muted');
      status.textContent = t(active ? 'automation.active' : 'automation.inactive');
    }
  });
}

function loadAutomationSettings() {
  var result = document.getElementById('automation-result');
  if (!result) return;
  result.innerHTML = '<div class="empty-hint">' + escapeHtml(t('common.loading')) + '</div>';
  google.script.run
    .withSuccessHandler(function (settings) { renderAutomationSettings(settings); result.innerHTML = ''; })
    .withFailureHandler(function (err) { renderAutomationSettings([], err); })
    .api_getAutomationSettings();
}

function wireAutomationSettings() {
  var button = document.getElementById('btn-save-automation');
  if (!button) return;
  button.addEventListener('click', function () {
    var values = {};
    document.querySelectorAll('.automation-frequency').forEach(function (select) {
      values[select.dataset.automationId] = Number(select.value);
    });
    var result = document.getElementById('automation-result');
    button.disabled = true;
    result.innerHTML = '<div class="empty-hint">' + escapeHtml(t('common.saving')) + '</div>';
    google.script.run
      .withSuccessHandler(function (settings) {
        button.disabled = false;
        renderAutomationSettings(settings);
        result.innerHTML = '<div class="pill pill-success">' + iconSvg('checkCircle') + ' ' + escapeHtml(t('automation.saved')) + '</div>';
      })
      .withFailureHandler(function (err) {
        button.disabled = false;
        result.innerHTML = '<div class="error-text">' + escapeHtml(errorMessage(err)) + '</div>';
      })
      .api_setAutomationSettings(values);
  });
}

function renderFolderSelection(key) {
  var listEl = document.querySelector('[data-folder-list="' + key + '"]');
  var input = document.querySelector('.config-field[data-key="' + key + '"]');
  if (!listEl || !input) return;
  var selected = folderSelections[key] || [];
  var isSpreadsheet = SPREADSHEET_CONFIG_KEYS.indexOf(key) !== -1;
  input.value = selected.map(function (folder) { return folder.id; }).join(',');
  listEl.innerHTML = selected.map(function (folder) {
    var name = folder.url
      ? '<a href="' + escapeHtml(folder.url) + '" target="_blank" rel="noopener">' + escapeHtml(folder.name) + '</a>'
      : '<span>' + escapeHtml(folder.name) + '</span>';
    return '<div class="folder-selection-row"><span class="folder-selection-name">' + iconSvg(isSpreadsheet ? 'fileText' : 'hardDrive') + name + '</span>' +
      '<button type="button" class="btn-ghost btn-icon folder-selection-remove" data-folder-key="' + escapeHtml(key) +
      '" data-folder-id="' + escapeHtml(folder.id) + '" title="' +
      escapeHtml(t(isSpreadsheet ? 'spreadsheetPicker.remove' : 'folderPicker.remove')) + '">' + iconSvg('trash2') + '</button></div>';
  }).join('');
  listEl.querySelectorAll('.folder-selection-remove').forEach(function (button) {
    button.addEventListener('click', function () {
      folderSelections[key] = selected.filter(function (folder) { return folder.id !== button.dataset.folderId; });
      renderFolderSelection(key);
    });
  });
}

/**
 * R\xE9sout les noms/URLs affich\xE9s pour tout ce qui est actuellement dans
 * \`folderSelections\` (juste des ID au chargement, tant que les noms
 * n'ont pas encore \xE9t\xE9 demand\xE9s au serveur) \u2014 factoris\xE9 hors de
 * wireFolderFields pour \xEAtre rappelable seul, sans r\xE9attacher une seconde
 * fois les \xE9couteurs de clic.
 */
function resolveFolderSelections_() {
  var folderIds = [];
  FOLDER_CONFIG_KEYS.forEach(function (key) {
    (folderSelections[key] || []).forEach(function (folder) {
      if (folderIds.indexOf(folder.id) === -1) folderIds.push(folder.id);
    });
  });
  if (folderIds.length) {
    google.script.run.withSuccessHandler(function (folders) {
      var resolved = {};
      folders.forEach(function (folder) { resolved[folder.id] = folder; });
      FOLDER_CONFIG_KEYS.forEach(function (key) {
        folderSelections[key] = (folderSelections[key] || []).map(function (folder) { return resolved[folder.id] || folder; });
        renderFolderSelection(key);
      });
    }).api_resolveDriveFolders(folderIds);
  }
  var fileIds = [];
  SPREADSHEET_CONFIG_KEYS.forEach(function (key) {
    (folderSelections[key] || []).forEach(function (file) {
      if (fileIds.indexOf(file.id) === -1) fileIds.push(file.id);
    });
  });
  if (fileIds.length) {
    google.script.run.withSuccessHandler(function (files) {
      var resolved = {};
      files.forEach(function (file) { resolved[file.id] = file; });
      SPREADSHEET_CONFIG_KEYS.forEach(function (key) {
        folderSelections[key] = (folderSelections[key] || []).map(function (file) { return resolved[file.id] || file; });
        renderFolderSelection(key);
      });
    }).api_resolveDriveFiles(fileIds);
  }
}

function wireFolderFields() {
  document.querySelectorAll('.folder-picker-open').forEach(function (button) {
    button.addEventListener('click', function () { openFolderPicker(button.dataset.folderKey); });
  });
  DRIVE_CONFIG_KEYS.forEach(renderFolderSelection);
  resolveFolderSelections_();
}

function loadConfigForm() {
  if (configFormLoaded) return;
  configFormLoaded = true;

  var container = document.getElementById('config-sections');
  var result = document.getElementById('config-result');
  result.innerHTML = '<div class="empty-hint">' + escapeHtml(t('common.loading')) + '</div>';

  google.script.run
    .withSuccessHandler(function (fields) {
      google.script.run
        .withSuccessHandler(function (values) {
          var bySection = {};
          fields.forEach(function (f) {
            var section = f.section || 'general';
            if (!bySection[section]) bySection[section] = [];
            bySection[section].push(f);
          });
          container.innerHTML = SETTINGS_SECTION_ORDER
            .filter(function (section) { return bySection[section] && bySection[section].length; })
            .map(function (section) {
              var fieldsHtml = bySection[section].map(function (f) { return renderConfigFieldHtml(f, values[f.key] || ''); }).join('');
              var extraHtml = section === 'emails' ? labelsImportSectionHtml() : '';
              return '<div class="settings-section" data-settings-section="' + section + '">' + fieldsHtml + extraHtml + '</div>';
            }).join('') + automationSettingsHtml();
          wireFolderFields();
          wireAutomationSettings();
          wireLabelsImportButton();
          renderLabelsAdminList();
          setSettingsSection(activeSettingsSection);
          loadAutomationSettings();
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

function openFolderPicker(key) {
  folderPickerState.targetKey = key;
  folderPickerState.multiple = key === 'SCAN_FOLDER_IDS';
  folderPickerState.mode = SPREADSHEET_CONFIG_KEYS.indexOf(key) !== -1 ? 'spreadsheet' : 'folder';
  document.getElementById('folder-picker').hidden = false;
  document.getElementById('folder-picker-search').value = '';
  document.getElementById('folder-picker-title').textContent = t(folderPickerState.mode === 'spreadsheet' ? 'spreadsheetPicker.title' : 'folderPicker.title');
  document.getElementById('folder-picker-select').hidden = folderPickerState.mode === 'spreadsheet';
  loadFolderPickerLocation();
}

function closeFolderPicker() {
  document.getElementById('folder-picker').hidden = true;
  folderPickerState = { targetKey: null, multiple: false, mode: 'folder', listing: null };
}

function loadFolderPickerLocation(folderId) {
  var result = document.getElementById('folder-picker-result');
  result.innerHTML = '<div class="empty-hint">' + escapeHtml(t('folderPicker.loading')) + '</div>';
  google.script.run
    .withSuccessHandler(function (listing) {
      folderPickerState.listing = listing;
      document.getElementById('folder-picker-path').textContent = listing.current.name;
      document.getElementById('folder-picker-up').disabled = !listing.parentId;
      renderFolderPickerFolders();
    })
    .withFailureHandler(function (err) { result.innerHTML = '<div class="error-text">' + escapeHtml(errorMessage(err)) + '</div>'; })
    .api_listDriveFolders(folderId || null, folderPickerState.mode === 'spreadsheet');
}

function renderFolderPickerFolders() {
  var result = document.getElementById('folder-picker-result');
  var listing = folderPickerState.listing;
  if (!listing) return;
  var query = document.getElementById('folder-picker-search').value.trim().toLowerCase();
  var folders = listing.folders.filter(function (folder) { return !query || folder.name.toLowerCase().indexOf(query) !== -1; });
  var files = (listing.files || []).filter(function (file) { return !query || file.name.toLowerCase().indexOf(query) !== -1; });
  var rows = folders.map(function (folder) {
    return '<button type="button" class="folder-picker-row" data-folder-id="' + escapeHtml(folder.id) + '">' +
      iconSvg('hardDrive') + '<span>' + escapeHtml(folder.name) + '</span><span class="folder-picker-chevron">\u203A</span></button>';
  }).concat(files.map(function (file) {
    return '<button type="button" class="folder-picker-row spreadsheet-picker-row" data-file-id="' + escapeHtml(file.id) + '">' +
      iconSvg('fileText') + '<span>' + escapeHtml(file.name) + '</span></button>';
  }));
  result.innerHTML = rows.length ? rows.join('') : '<div class="empty-hint">' +
    escapeHtml(t(folderPickerState.mode === 'spreadsheet' ? 'spreadsheetPicker.empty' : 'folderPicker.empty')) + '</div>';
  result.querySelectorAll('.folder-picker-row').forEach(function (row) {
    row.addEventListener('click', function () {
      if (row.dataset.fileId) {
        selectPickerFile(row.dataset.fileId);
        return;
      }
      document.getElementById('folder-picker-search').value = '';
      loadFolderPickerLocation(row.dataset.folderId);
    });
  });
}

function selectPickerFile(fileId) {
  var key = folderPickerState.targetKey;
  var listing = folderPickerState.listing;
  if (!key || !listing) return;
  var file = (listing.files || []).find(function (candidate) { return candidate.id === fileId; });
  if (!file) return;
  folderSelections[key] = [file];
  renderFolderSelection(key);
  closeFolderPicker();
}

function selectCurrentPickerFolder() {
  var key = folderPickerState.targetKey;
  var listing = folderPickerState.listing;
  if (!key || !listing) return;
  var selected = folderSelections[key] || [];
  if (folderPickerState.multiple) {
    if (!selected.some(function (folder) { return folder.id === listing.current.id; })) selected.push(listing.current);
  } else {
    selected = [listing.current];
  }
  folderSelections[key] = selected;
  renderFolderSelection(key);
  closeFolderPicker();
}

// ----------------------------------------------------------------------
// Documents et sources individuelles : vue unifi\xE9e, y compris avant le
// premier scan. Les associations projet d'une source individuelle sont
// administrables directement depuis sa ligne.
// ----------------------------------------------------------------------
var documentsLoaded = false;
var allDocuments = [];
var expandedSourceKey = '';

function uniqueSorted(values) {
  return Array.from(new Set(values)).sort();
}

function populateSelectOptions(selectEl, values, allLabelKey) {
  var current = selectEl.value;
  var options = ['<option value="">' + escapeHtml(t(allLabelKey)) + '</option>']
    .concat(uniqueSorted(values).map(function (v) { return '<option value="' + escapeHtml(v) + '">' + escapeHtml(v) + '</option>'; }));
  selectEl.innerHTML = options.join('');
  selectEl.value = current;
}

function sourceHasActiveProject(doc) {
  if (!projectsLoaded) return true;
  return (doc.projectCodes || []).some(function (code) {
    return allProjects.some(function (project) {
      return project.code === code && project.projectStatus === 'in_progress';
    });
  });
}

function documentPrimaryStatusKey(doc) {
  return doc.explored ? 'explored' : 'pending';
}

function documentGovernanceStatusKey(doc) {
  if (doc.sourceOrigin === 'individual') {
    if (doc.broken) return 'broken';
    if (!doc.assigned) return 'unassigned';
    if (!sourceHasActiveProject(doc)) return 'inactive';
  }
  return '';
}

function documentStatusKeys(doc) {
  return [documentPrimaryStatusKey(doc), documentGovernanceStatusKey(doc)].filter(Boolean);
}

function documentStatusLabel(statusKey) {
  return t('documents.status.' + statusKey);
}

function documentTypeLabel(doc) {
  if (doc.typeLabel) return doc.typeLabel;
  return t(doc.sourceKind === 'meetingNote'
    ? 'documents.curatedSources.kindMeetingNote'
    : 'documents.curatedSources.kindDocument');
}

function populateDocumentFilters(docs) {
  var sourceSelect = document.getElementById('documents-filter-source');
  var currentSource = sourceSelect.value;
  sourceSelect.innerHTML = [
    '<option value="">' + escapeHtml(t('documents.filter.sourceAll')) + '</option>',
    '<option value="gdrive">' + escapeHtml(t('documents.source.gdrive')) + '</option>',
    '<option value="individual">' + escapeHtml(t('documents.source.individual')) + '</option>'
  ].join('');
  sourceSelect.value = currentSource;
  populateSelectOptions(
    document.getElementById('documents-filter-project'),
    docs.reduce(function (labels, d) { return labels.concat(d.projectLabels || (d.projectLabel ? [d.projectLabel] : [])); }, []),
    'documents.filter.allProjects'
  );
  populateSelectOptions(document.getElementById('documents-filter-type'), docs.map(documentTypeLabel).filter(Boolean), 'documents.filter.allTypes');

  var statusSelect = document.getElementById('documents-filter-status');
  var currentStatus = statusSelect.value;
  statusSelect.innerHTML = ['<option value="">' + escapeHtml(t('documents.filter.allStatus')) + '</option>']
    .concat(uniqueSorted(docs.reduce(function (keys, doc) { return keys.concat(documentStatusKeys(doc)); }, [])).map(function (statusKey) {
      return '<option value="' + escapeHtml(statusKey) + '">' + escapeHtml(documentStatusLabel(statusKey)) + '</option>';
    })).join('');
  statusSelect.value = currentStatus;
}

function documentStatusBadgesHtml(doc) {
  var statusKey = documentPrimaryStatusKey(doc);
  var tone = statusKey === 'explored' ? 'success' : 'warning';
  var badges = ['<span class="pill pill-' + tone + '">' + escapeHtml(documentStatusLabel(statusKey)) + '</span>'];
  var governanceStatus = documentGovernanceStatusKey(doc);
  if (governanceStatus) {
    badges.push('<span class="pill pill-' + (governanceStatus === 'inactive' ? 'muted' : 'danger') + '">' + escapeHtml(documentStatusLabel(governanceStatus)) + '</span>');
  }
  if (doc.confidentiality === 'restricted') badges.push('<span class="pill pill-danger">' + escapeHtml(t('documents.restrictedBadge')) + '</span>');
  if (doc.documentStatus !== 'active') badges.push('<span class="pill pill-muted">' + escapeHtml(doc.documentStatus) + '</span>');
  if (doc.shortcutMissing) badges.push('<span class="pill pill-warning">' + escapeHtml(t('documents.curatedSources.shortcutMissingBadge')) + '</span>');
  return badges.join(' ');
}

function documentLabelsHtml(doc) {
  var labels = doc.labelLabels.concat(doc.softwareLabels);
  return labels.map(function (label) { return '<span class="pill pill-muted">' + escapeHtml(label) + '</span>'; }).join(' ');
}

function documentProjectsHtml(doc) {
  var labels = doc.projectLabels || (doc.projectLabel ? [doc.projectLabel] : []);
  return labels.length
    ? labels.map(function (label) { return '<span class="pill pill-muted">' + escapeHtml(label) + '</span>'; }).join(' ')
    : '<span class="empty-hint">\u2014</span>';
}

function documentSourceHtml(doc) {
  var key = doc.sourceOrigin === 'individual' ? 'documents.source.individual' : 'documents.source.gdrive';
  return '<span class="pill ' + (doc.sourceOrigin === 'individual' ? 'pill-success' : 'pill-muted') + '">' + escapeHtml(t(key)) + '</span>';
}

function documentKindOptionHtml(value, labelKey, selectedValue) {
  return '<option value="' + escapeHtml(value) + '"' + (value === selectedValue ? ' selected' : '') + '>' + escapeHtml(t(labelKey)) + '</option>';
}

/** \xC9diteur complet d'une source individuelle (type, projets, labels) \u2014 ouvert via le crayon de la colonne Actions. */
function documentAssignmentEditorHtml(doc) {
  if (expandedSourceKey !== doc.sourceKey || doc.sourceOrigin !== 'individual') return '';
  var projectChoices = allProjects.length
    ? allProjects.map(function (project) {
      return projectChoiceHtml(project, (doc.projectCodes || []).indexOf(project.code) !== -1);
    }).join('')
    : '<div class="empty-hint">' + escapeHtml(projectsLoaded ? t('documents.curatedSources.noProjects') : t('common.loading')) + '</div>';
  var labelChoices = allLabels.length
    ? allLabels.map(function (label) { return chipChoiceHtml(label.code, label.label, (doc.labels || []).indexOf(label.code) !== -1); }).join('')
    : '<div class="empty-hint">' + escapeHtml(t('documents.curatedSources.noThemes')) + '</div>';
  return '<tr class="document-project-editor-row"><td colspan="8"><div class="document-project-editor" data-source-key="' + escapeHtml(doc.sourceKey) + '">' +
    '<div><div class="source-project-label">' + escapeHtml(t('documents.curatedSources.type')) + '</div>' +
    '<select class="document-kind-select">' +
    documentKindOptionHtml('document', 'documents.curatedSources.kindDocument', doc.sourceKind) +
    documentKindOptionHtml('meetingNote', 'documents.curatedSources.kindMeetingNote', doc.sourceKind) +
    '</select></div>' +
    '<div><div class="source-project-label">' + escapeHtml(t('documents.curatedSources.projects')) + '</div>' +
    '<div class="chip-group document-project-chips">' + projectChoices + '</div>' +
    '<p class="field-hint source-scope-warning">' + escapeHtml(t('documents.curatedSources.scopeWarning')) + '</p></div>' +
    '<div><div class="source-project-label">' + escapeHtml(t('documents.curatedSources.labels')) + '</div>' +
    '<div class="chip-group document-label-chips">' + labelChoices + '</div></div>' +
    '<div class="document-project-editor-actions">' +
    '<button type="button" class="btn-primary btn-small document-project-save">' + escapeHtml(t('documents.curatedSources.saveProjects')) + '</button>' +
    '<button type="button" class="btn-ghost btn-small document-project-cancel">' + escapeHtml(t('documents.curatedSources.cancelProjects')) + '</button>' +
    '</div></div></td></tr>';
}

function wireDocumentTableActions() {
  var tbody = document.getElementById('documents-tbody');
  tbody.querySelectorAll('.document-edit-toggle').forEach(function (button) {
    button.addEventListener('click', function () {
      expandedSourceKey = expandedSourceKey === button.dataset.sourceKey ? '' : button.dataset.sourceKey;
      applyDocumentFilters();
    });
  });
  tbody.querySelectorAll('.document-project-editor').forEach(wireProjectChoiceChips);
  tbody.querySelectorAll('.document-project-cancel').forEach(function (button) {
    button.addEventListener('click', function () {
      expandedSourceKey = '';
      applyDocumentFilters();
    });
  });
  tbody.querySelectorAll('.document-project-save').forEach(function (button) {
    button.addEventListener('click', function () {
      var editor = button.closest('.document-project-editor');
      saveCuratedSourceAssignment(
        editor.dataset.sourceKey,
        editor.querySelector('.document-kind-select').value,
        checkedProjectCodes(editor.querySelector('.document-project-chips')),
        checkedChipCodes(editor.querySelector('.document-label-chips'))
      );
    });
  });
  tbody.querySelectorAll('.document-source-remove').forEach(function (button) {
    button.addEventListener('click', function () { removeCuratedSourceAction(button.dataset.sourceKey); });
  });
}

function renderDocumentsTable(docs) {
  document.getElementById('documents-count').textContent = docs.length + t('documents.countSuffix');
  var tbody = document.getElementById('documents-tbody');
  var result = document.getElementById('documents-result');

  if (!docs.length) {
    tbody.innerHTML = '';
    result.innerHTML = '<div class="empty-hint">' + escapeHtml(t('documents.empty')) + '</div>';
    return;
  }
  result.innerHTML = '';
  tbody.innerHTML = docs.map(function (doc) {
    var actionsHtml = doc.sourceOrigin === 'individual'
      ? '<button type="button" class="btn-ghost btn-icon document-edit-toggle" data-source-key="' + escapeHtml(doc.sourceKey) + '" title="' + escapeHtml(t('documents.curatedSources.editProjects')) + '">' + iconSvg('edit') + '</button>' +
        '<button type="button" class="btn-ghost btn-icon document-source-remove" data-source-key="' + escapeHtml(doc.sourceKey) + '" title="' + escapeHtml(t('documents.curatedSources.remove')) + '">' + iconSvg('trash2') + '</button>'
      : '';
    return '<tr>' +
      '<td><a href="' + escapeHtml(doc.url) + '" target="_blank" rel="noopener">' + escapeHtml(doc.title) + '</a></td>' +
      '<td>' + documentSourceHtml(doc) + '</td>' +
      '<td>' + escapeHtml(documentTypeLabel(doc)) + '</td>' +
      '<td class="document-project-cell">' + documentProjectsHtml(doc) + '</td>' +
      '<td class="tags-cell">' + documentLabelsHtml(doc) + '</td>' +
      '<td>' + documentStatusBadgesHtml(doc) + '</td>' +
      '<td>' + (doc.scanDate ? escapeHtml(doc.scanDate.slice(0, 10)) : '<span class="empty-hint">\u2014</span>') + '</td>' +
      '<td class="document-actions-cell">' + actionsHtml + '</td>' +
      '</tr>' + documentAssignmentEditorHtml(doc);
  }).join('');
  wireDocumentTableActions();
}

function applyDocumentFilters() {
  var search = document.getElementById('documents-search').value.trim().toLowerCase();
  var source = document.getElementById('documents-filter-source').value;
  var project = document.getElementById('documents-filter-project').value;
  var type = document.getElementById('documents-filter-type').value;
  var status = document.getElementById('documents-filter-status').value;

  var filtered = allDocuments.filter(function (doc) {
    if (search && doc.title.toLowerCase().indexOf(search) === -1) return false;
    if (source && doc.sourceOrigin !== source) return false;
    var projectLabels = doc.projectLabels || (doc.projectLabel ? [doc.projectLabel] : []);
    if (project && projectLabels.indexOf(project) === -1) return false;
    if (type && documentTypeLabel(doc) !== type) return false;
    if (status && documentStatusKeys(doc).indexOf(status) === -1) return false;
    return true;
  });
  renderDocumentsTable(filtered);
}

function loadDocuments() {
  if (documentsLoaded) return;
  documentsLoaded = true;
  document.getElementById('documents-result').innerHTML = '<div class="empty-hint">' + escapeHtml(t('common.loading')) + '</div>';

  google.script.run
    .withSuccessHandler(function (docs) {
      allDocuments = docs;
      populateDocumentFilters(docs);
      applyDocumentFilters();
    })
    .withFailureHandler(function (err) {
      documentsLoaded = false;
      document.getElementById('documents-result').innerHTML = '<div class="error-text">' + escapeHtml(t('documents.loadError') + errorMessage(err)) + '</div>';
    })
    .api_getDocuments();
}

document.getElementById('documents-search').addEventListener('input', applyDocumentFilters);
document.getElementById('documents-filter-source').addEventListener('change', applyDocumentFilters);
document.getElementById('documents-filter-project').addEventListener('change', applyDocumentFilters);
document.getElementById('documents-filter-type').addEventListener('change', applyDocumentFilters);
document.getElementById('documents-filter-status').addEventListener('change', applyDocumentFilters);
document.getElementById('btn-documents-refresh').addEventListener('click', function () {
  documentsLoaded = false;
  loadDocuments();
});

// ----------------------------------------------------------------------
// Sources individuelles gouvern\xE9es : le raccourci Drive n'est qu'une aide
// de navigation. L'autorisation r\xE9elle est l'affectation explicite \xE0 un ou
// plusieurs projets, persist\xE9e dans DRIVE_SOURCES avant tout scan.
// ----------------------------------------------------------------------
function projectChoiceHtml(project, checked) {
  var status = projectStatusLabel(project.projectStatus);
  return '<label class="chip' + (checked ? ' chip-checked' : '') + '" data-project-code="' + escapeHtml(project.code) + '">' +
    '<input type="checkbox"' + (checked ? ' checked' : '') + '>' + escapeHtml(project.label || project.code) +
    ' <span class="project-choice-status">(' + escapeHtml(status) + ')</span></label>';
}

function wireProjectChoiceChips(container) {
  container.querySelectorAll('.chip input[type="checkbox"]').forEach(function (checkbox) {
    checkbox.addEventListener('change', function () {
      checkbox.closest('.chip').classList.toggle('chip-checked', checkbox.checked);
    });
  });
}

function checkedProjectCodes(container) {
  return Array.from(container.querySelectorAll('.chip input[type="checkbox"]:checked')).map(function (checkbox) {
    return checkbox.closest('.chip').dataset.projectCode;
  });
}

/** Puce g\xE9n\xE9rique {code, label} \u2014 th\xE8mes/sous-th\xE8mes, contrairement aux projets, n'ont ni statut ni association requise. */
function chipChoiceHtml(code, label, checked) {
  return '<label class="chip' + (checked ? ' chip-checked' : '') + '" data-code="' + escapeHtml(code) + '">' +
    '<input type="checkbox"' + (checked ? ' checked' : '') + '>' + escapeHtml(label || code) + '</label>';
}

function checkedChipCodes(container) {
  if (!container) return [];
  return Array.from(container.querySelectorAll('.chip input[type="checkbox"]:checked')).map(function (checkbox) {
    return checkbox.closest('.chip').dataset.code;
  });
}

function renderCuratedAddProjects() {
  var container = document.getElementById('curated-add-projects');
  if (!container) return;
  if (!allProjects.length) {
    container.innerHTML = '<div class="empty-hint">' + escapeHtml(projectsLoaded ? t('documents.curatedSources.noProjects') : t('common.loading')) + '</div>';
    return;
  }
  container.innerHTML = allProjects.map(function (project) { return projectChoiceHtml(project, false); }).join('');
  wireProjectChoiceChips(container);
}

// ----------------------------------------------------------------------
// Labels \u2014 vocabulaire unique (remplace themes/subThemes), affectation
// \xE9ditoriale optionnelle des sources individuelles ET des threads
// (associable \xE0 l'ajout, \xE9ditable dans la liste, m\xEAme pattern que les
// projets ci-dessus). Administration centralis\xE9e : le formulaire "+
// Nouveau label" ci-dessous est le seul endroit qui cr\xE9e un code.
// ----------------------------------------------------------------------
var labelsLoaded = false;
var allLabels = [];

function renderCuratedAddLabels() {
  var container = document.getElementById('curated-add-labels');
  if (!container) return;
  container.innerHTML = allLabels.length
    ? allLabels.map(function (label) { return chipChoiceHtml(label.code, label.label, false); }).join('')
    : '<div class="empty-hint">' + escapeHtml(t('documents.curatedSources.noThemes')) + '</div>';
  wireProjectChoiceChips(container);
}

/** Liste en lecture seule (carte R\xE9glages) \u2014 Gmail est le r\xE9f\xE9rentiel, aucune cr\xE9ation possible ici. */
function renderLabelsAdminList() {
  var container = document.getElementById('labels-admin-list');
  if (!container) return;
  container.innerHTML = allLabels.length
    ? allLabels.map(function (label) { return '<span class="pill pill-muted">' + escapeHtml(label.label) + '</span>'; }).join(' ')
    : '<div class="empty-hint">' + escapeHtml(t('labels.empty')) + '</div>';
}

function loadLabels() {
  if (labelsLoaded) return;
  labelsLoaded = true;
  google.script.run
    .withSuccessHandler(function (labels) {
      allLabels = labels;
      renderCuratedAddLabels();
      renderLabelsAdminList();
      if (expandedSourceKey) applyDocumentFilters();
    })
    .withFailureHandler(function (err) {
      labelsLoaded = false;
      var container = document.getElementById('curated-add-labels');
      if (container) container.innerHTML = '<div class="error-text">' + escapeHtml(t('documents.curatedSources.loadError') + errorMessage(err)) + '</div>';
    })
    .api_listLabels();
}

/** Recharge LABELS depuis le serveur \u2014 le cache r\xE9f\xE9rentiel vient d'\xEAtre invalid\xE9 par l'\xE9criture (Referentiel.invalidateCache(), effet de bord d'upsertLabel appel\xE9 par l'import Gmail), donc cette relecture voit toujours les lignes fra\xEEchement import\xE9es. */
function reloadLabels() {
  labelsLoaded = false;
  loadLabels();
}

function removeCuratedSourceAction(sourceKey) {
  var result = document.getElementById('curated-sources-result');
  result.innerHTML = '<div class="empty-hint">' + escapeHtml(t('common.saving')) + '</div>';
  google.script.run
    .withSuccessHandler(function () {
      expandedSourceKey = '';
      documentsLoaded = false;
      loadDocuments();
      result.innerHTML = '';
    })
    .withFailureHandler(function (err) {
      document.getElementById('curated-sources-result').innerHTML = '<div class="error-text">' + escapeHtml(t('documents.curatedSources.addError') + errorMessage(err)) + '</div>';
    })
    .api_removeCuratedSource(sourceKey);
}

function saveCuratedSourceAssignment(sourceKey, kind, projectCodes, labelCodes) {
  var result = document.getElementById('curated-sources-result');
  if (!projectCodes.length) {
    result.innerHTML = '<div class="error-text">' + escapeHtml(t('documents.curatedSources.projectRequired')) + '</div>';
    return;
  }
  result.innerHTML = '<div class="empty-hint">' + escapeHtml(t('common.saving')) + '</div>';
  google.script.run
    .withSuccessHandler(function () {
      result.innerHTML = '<div class="pill pill-success">' + escapeHtml(t('documents.curatedSources.saved')) + '</div>';
      expandedSourceKey = '';
      documentsLoaded = false;
      loadDocuments();
    })
    .withFailureHandler(function (err) {
      result.innerHTML = '<div class="error-text">' + escapeHtml(t('documents.curatedSources.addError') + errorMessage(err)) + '</div>';
    })
    .api_updateCuratedSourceAssignment(sourceKey, kind, projectCodes, labelCodes);
}

function showDocumentsTable() {
  document.querySelectorAll('.documents-toolbar, .table-scroll, #documents-count').forEach(function (el) {
    el.style.display = '';
  });
}

function hideDocumentsTable() {
  document.querySelectorAll('.documents-toolbar, .table-scroll, #documents-count').forEach(function (el) {
    el.style.display = 'none';
  });
}

function showCuratedSourceForm() {
  hideCsvImportForm();
  hideDocumentsTable();
  var card = document.getElementById('curated-source-form-card');
  card.hidden = false;
}

function hideCuratedSourceForm() {
  document.getElementById('curated-source-form-card').hidden = true;
  showDocumentsTable();
}

function resetCuratedSourceForm() {
  document.getElementById('curated-add-url').value = '';
  document.getElementById('curated-add-kind').value = 'document';
  renderCuratedAddProjects();
  renderCuratedAddLabels();
  document.getElementById('curated-sources-result').innerHTML = '';
}

document.getElementById('btn-add-individual-source').addEventListener('click', function () {
  showCuratedSourceForm();
});

document.getElementById('curated-add-cancel').addEventListener('click', function () {
  resetCuratedSourceForm();
  hideCuratedSourceForm();
});

document.getElementById('curated-add-btn').addEventListener('click', function () {
  var input = document.getElementById('curated-add-url');
  var url = input.value.trim();
  if (!url) return;
  var kind = document.getElementById('curated-add-kind').value;
  var projectCodes = checkedProjectCodes(document.getElementById('curated-add-projects'));
  var labelCodes = checkedChipCodes(document.getElementById('curated-add-labels'));
  if (!projectCodes.length) {
    document.getElementById('curated-sources-result').innerHTML = '<div class="error-text">' + escapeHtml(t('documents.curatedSources.projectRequired')) + '</div>';
    return;
  }
  var button = document.getElementById('curated-add-btn');
  button.disabled = true;
  document.getElementById('curated-sources-result').innerHTML = '<div class="empty-hint">' + escapeHtml(t('common.saving')) + '</div>';
  google.script.run
    .withSuccessHandler(function () {
      button.disabled = false;
      documentsLoaded = false;
      loadDocuments();
      resetCuratedSourceForm();
      hideCuratedSourceForm();
    })
    .withFailureHandler(function (err) {
      button.disabled = false;
      document.getElementById('curated-sources-result').innerHTML = '<div class="error-text">' + escapeHtml(t('documents.curatedSources.addError') + errorMessage(err)) + '</div>';
    })
    .api_addCuratedSource(url, kind, projectCodes, labelCodes);
});

// ----------------------------------------------------------------------
// Import CSV (issue #47) \u2014 chaque ligne appelle addCuratedSource c\xF4t\xE9
// serveur (d\xE9j\xE0 idempotent) ; les erreurs restent locales \xE0 leur ligne,
// jamais un \xE9chec en cascade sur tout le fichier.
// ----------------------------------------------------------------------
function showCsvImportForm() {
  hideCuratedSourceForm();
  hideDocumentsTable();
  var card = document.getElementById('csv-import-form-card');
  card.hidden = false;
}

function hideCsvImportForm() {
  document.getElementById('csv-import-form-card').hidden = true;
  showDocumentsTable();
}

function resetCsvImportForm() {
  document.getElementById('csv-import-file').value = '';
  document.getElementById('csv-import-result').innerHTML = '';
}

document.getElementById('btn-import-csv').addEventListener('click', function () {
  showCsvImportForm();
});

document.getElementById('csv-import-cancel').addEventListener('click', function () {
  resetCsvImportForm();
  hideCsvImportForm();
});

document.getElementById('csv-import-download-sample').addEventListener('click', function () {
  var sample = 'url,kind,projectCodes,labelCodes\\n' +
    'https://drive.google.com/file/d/EXEMPLE_ID/view,document,ALPHA|BETA,MIGRATION\\n';
  var blob = new Blob([sample], { type: 'text/csv' });
  var url = URL.createObjectURL(blob);
  var link = document.createElement('a');
  link.href = url;
  link.download = 'myassistant-sources-exemple.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
});

function renderCsvImportResults(results) {
  var succeeded = results.filter(function (r) { return r.success; }).length;
  var failed = results.filter(function (r) { return !r.success; });
  var html = '<div class="pill ' + (failed.length ? 'pill-warning' : 'pill-success') + '">' +
    escapeHtml(t('csvImport.summary').replace('{succeeded}', succeeded).replace('{failed}', failed.length)) + '</div>';
  if (failed.length) {
    html += failed.map(function (r) {
      return '<div class="error-text">' + escapeHtml(r.url || '(url vide)') + ' \u2014 ' + escapeHtml(r.error || '') + '</div>';
    }).join('');
  }
  document.getElementById('csv-import-result').innerHTML = html;
}

document.getElementById('csv-import-btn').addEventListener('click', function () {
  var fileInput = document.getElementById('csv-import-file');
  var file = fileInput.files && fileInput.files[0];
  if (!file) return;
  var button = document.getElementById('csv-import-btn');
  var result = document.getElementById('csv-import-result');
  button.disabled = true;
  result.innerHTML = '<div class="empty-hint">' + escapeHtml(t('common.running')) + '</div>';

  var reader = new FileReader();
  reader.onload = function () {
    google.script.run
      .withSuccessHandler(function (results) {
        button.disabled = false;
        renderCsvImportResults(results);
        documentsLoaded = false;
        loadDocuments();
      })
      .withFailureHandler(function (err) {
        button.disabled = false;
        result.innerHTML = '<div class="error-text">' + escapeHtml(t('csvImport.error') + errorMessage(err)) + '</div>';
      })
      .api_importCuratedSourcesFromCsv(String(reader.result || ''));
  };
  reader.onerror = function () {
    button.disabled = false;
    result.innerHTML = '<div class="error-text">' + escapeHtml(t('csvImport.readError')) + '</div>';
  };
  reader.readAsText(file);
});

// ----------------------------------------------------------------------
// Threads \u2014 fils Gmail ing\xE9r\xE9s, en lecture seule. Gmail est l'unique
// r\xE9f\xE9rentiel de leurs labels (import\xE9s \xE0 chaque scan mail, voir
// mail/fetch.ts) : aucune \xE9dition possible c\xF4t\xE9 MyAssistant.
// ----------------------------------------------------------------------
var threadsLoaded = false;
var allThreads = [];

function threadLabelsHtml(thread) {
  return (thread.labelLabels || []).map(function (label) { return '<span class="pill pill-muted">' + escapeHtml(label) + '</span>'; }).join(' ');
}

function threadProjectsHtml(thread) {
  var labels = thread.projectLabels || (thread.projectLabel ? [thread.projectLabel] : []);
  return labels.length
    ? labels.map(function (label) { return '<span class="pill pill-muted">' + escapeHtml(label) + '</span>'; }).join(' ')
    : '<span class="empty-hint">\u2014</span>';
}

function renderThreadsTable(threads) {
  document.getElementById('threads-count').textContent = threads.length + t('threads.countSuffix');
  var tbody = document.getElementById('threads-tbody');
  var result = document.getElementById('threads-result');

  if (!threads.length) {
    tbody.innerHTML = '';
    result.innerHTML = '<div class="empty-hint">' + escapeHtml(t('threads.empty')) + '</div>';
    return;
  }
  result.innerHTML = '';
  tbody.innerHTML = threads.map(function (thread) {
    return '<tr>' +
      '<td>' + escapeHtml(thread.subject) + '</td>' +
      '<td class="tags-cell">' + threadProjectsHtml(thread) + '</td>' +
      '<td class="tags-cell">' + threadLabelsHtml(thread) + '</td>' +
      '<td>' + thread.messageCount + '</td>' +
      '<td>' + (thread.lastMessageDate ? escapeHtml(thread.lastMessageDate.slice(0, 10)) : '<span class="empty-hint">\u2014</span>') + '</td>' +
      '</tr>';
  }).join('');
}

function applyThreadFilters() {
  var search = document.getElementById('threads-search').value.trim().toLowerCase();
  var project = document.getElementById('threads-filter-project').value;

  var filtered = allThreads.filter(function (thread) {
    if (search && thread.subject.toLowerCase().indexOf(search) === -1) return false;
    var projectLabels = thread.projectLabels || (thread.projectLabel ? [thread.projectLabel] : []);
    if (project && projectLabels.indexOf(project) === -1) return false;
    return true;
  });
  renderThreadsTable(filtered);
}

function loadThreads() {
  if (threadsLoaded) return;
  threadsLoaded = true;
  document.getElementById('threads-result').innerHTML = '<div class="empty-hint">' + escapeHtml(t('common.loading')) + '</div>';

  google.script.run
    .withSuccessHandler(function (threads) {
      allThreads = threads;
      populateSelectOptions(
        document.getElementById('threads-filter-project'),
        threads.reduce(function (labels, thread) { return labels.concat(thread.projectLabels || (thread.projectLabel ? [thread.projectLabel] : [])); }, []),
        'documents.filter.allProjects'
      );
      applyThreadFilters();
    })
    .withFailureHandler(function (err) {
      threadsLoaded = false;
      document.getElementById('threads-result').innerHTML = '<div class="error-text">' + escapeHtml(t('threads.loadError') + errorMessage(err)) + '</div>';
    })
    .api_getThreads();
}

document.getElementById('threads-search').addEventListener('input', applyThreadFilters);
document.getElementById('threads-filter-project').addEventListener('change', applyThreadFilters);
document.getElementById('btn-threads-refresh').addEventListener('click', function () {
  threadsLoaded = false;
  loadThreads();
});

// ----------------------------------------------------------------------
// Projets (issue #9) \u2014 CRUD PROJECTS depuis la webapp, plut\xF4t qu'\xE0 la main
// dans la Sheet ou via un script Node (scripts/*.mjs demandent Node + un
// Client ID OAuth, hors de port\xE9e d'un poste d'entreprise verrouill\xE9). Un
// seul formulaire pour cr\xE9er et \xE9diter \u2014 comme la modale de t\xE2che de
// \`planner\` \u2014 plut\xF4t que deux \xE9crans qui divergeraient avec le temps.
// N'\xE9crit que les champs d'identit\xE9 ; les associations (classeur planning,
// label Gmail, jalons) viendront s'ajouter \xE0 la fiche projet plus tard,
// chacune ind\xE9pendante (voir issue #9).
// ----------------------------------------------------------------------
var projectsLoaded = false;
var allProjects = [];
var editingProjectCode = null; // null = mode cr\xE9ation, sinon code du projet en cours d'\xE9dition

function projectGmailBadgesHtml(names) {
  if (!names || !names.length) return '<span class="empty-hint">\u2014</span>';
  return names.map(function (name) { return '<span class="pill pill-muted">' + escapeHtml(name) + '</span>'; }).join(' ');
}

function projectStatusLabel(status) {
  var keys = {
    in_progress: 'projects.status.inProgress',
    paused: 'projects.status.paused',
    completed: 'projects.status.completed',
    cancelled: 'projects.status.cancelled'
  };
  return keys[status]
    ? t(keys[status])
    : t('projects.status.unknown') + (status ? ' (' + status + ')' : '');
}

function renderProjectsTable(projects) {
  document.getElementById('projects-count').textContent = projects.length + t('projects.countSuffix');
  var tbody = document.getElementById('projects-tbody');
  var result = document.getElementById('projects-result');

  if (!projects.length) {
    tbody.innerHTML = '';
    result.innerHTML = '<div class="empty-hint">' + escapeHtml(t('projects.empty')) + '</div>';
    return;
  }
  result.innerHTML = '';
  tbody.innerHTML = projects.map(function (p) {
    return '<tr>' +
      '<td>' + escapeHtml(p.code) + '</td>' +
      '<td>' + escapeHtml(p.label) + '</td>' +
      '<td>' + escapeHtml(p.scope) + '</td>' +
      '<td><span class="pill ' + (p.projectStatus === 'in_progress' ? 'pill-success' : 'pill-muted') + '">' + escapeHtml(projectStatusLabel(p.projectStatus)) + '</span></td>' +
      '<td class="tags-cell">' + projectGmailBadgesHtml(p.gmailLabelNames) + '</td>' +
      '<td>' + (p.spreadsheetId ? '<a href="' + escapeHtml(plannerWorkbookUrl(p.spreadsheetId)) + '" target="_blank" rel="noopener">' + escapeHtml(t('projects.planning.current')) + '</a>' : '<span class="empty-hint">\u2014</span>') + '</td>' +
      '<td><button type="button" class="btn-ghost btn-small project-edit-btn" data-code="' + escapeHtml(p.code) + '">' + escapeHtml(t('projects.table.edit')) + '</button></td>' +
      '</tr>';
  }).join('');
  tbody.querySelectorAll('.project-edit-btn').forEach(function (button) {
    button.addEventListener('click', function () { startEditProject(button.dataset.code); });
  });
}

function loadProjects() {
  if (projectsLoaded) return;
  projectsLoaded = true;
  document.getElementById('projects-result').innerHTML = '<div class="empty-hint">' + escapeHtml(t('common.loading')) + '</div>';
  google.script.run
    .withSuccessHandler(function (projects) {
      allProjects = projects;
      renderProjectsTable(projects);
      renderCuratedAddProjects();
      if (documentsLoaded) {
        populateDocumentFilters(allDocuments);
        applyDocumentFilters();
      }
    })
    .withFailureHandler(function (err) {
      projectsLoaded = false;
      document.getElementById('projects-result').innerHTML = '<div class="error-text">' + escapeHtml(t('projects.loadError') + errorMessage(err)) + '</div>';
    })
    .api_listProjects();
}

function startEditProject(code) {
  var project = allProjects.filter(function (p) { return p.code === code; })[0];
  if (!project) return;
  editingProjectCode = code;
  document.getElementById('projects-form-title').textContent = t('projects.formTitleEdit').replace('{code}', code);
  document.getElementById('projects-input-code').value = project.code;
  document.getElementById('projects-input-code').disabled = true;
  document.getElementById('projects-input-label').value = project.label || '';
  document.getElementById('projects-input-scope').value = project.scope || '';
  document.getElementById('projects-input-status').value = project.projectStatus || '';
  document.getElementById('projects-input-startDate').value = project.startDate || '';
  document.getElementById('projects-input-endDate').value = project.endDate || '';
  document.getElementById('projects-form-submit').textContent = t('projects.save');
  showProjectForm();

  document.getElementById('projects-gmail-section').hidden = false;
  document.getElementById('projects-gmail-filter').value = '';
  document.getElementById('projects-gmail-result').innerHTML = '';
  loadGmailLabelOptions(project);

  document.getElementById('projects-planning-section').hidden = false;
  document.getElementById('projects-planning-url').value = '';
  document.getElementById('projects-planning-result').innerHTML = '';
  renderPlanningAssociation(project);
}

/** N'affiche/masque pas la carte elle-m\xEAme (voir showProjectForm/hideProjectForm) \u2014 appel\xE9e aussi bien pour repartir sur un nouveau projet (carte qu'on va ouvrir) que pour annuler (carte qu'on va fermer). */
function resetProjectForm() {
  editingProjectCode = null;
  document.getElementById('projects-form').reset();
  document.getElementById('projects-input-status').value = 'in_progress';
  document.getElementById('projects-input-code').disabled = false;
  document.getElementById('projects-form-title').textContent = t('projects.formTitleNew');
  document.getElementById('projects-form-submit').textContent = t('projects.create');
  document.getElementById('projects-form-result').innerHTML = '';
  document.getElementById('projects-gmail-section').hidden = true;
  document.getElementById('projects-planning-section').hidden = true;
}

function showProjectForm() {
  var card = document.getElementById('projects-form-card');
  card.hidden = false;
  card.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function hideProjectForm() {
  document.getElementById('projects-form-card').hidden = true;
}

document.getElementById('btn-projects-new').addEventListener('click', function () {
  resetProjectForm();
  showProjectForm();
});

document.getElementById('projects-form-cancel').addEventListener('click', function () {
  resetProjectForm();
  hideProjectForm();
});

document.getElementById('btn-projects-refresh').addEventListener('click', function () {
  projectsLoaded = false;
  loadProjects();
});

document.getElementById('projects-form').addEventListener('submit', function (e) {
  e.preventDefault();
  var payload = {
    code: document.getElementById('projects-input-code').value,
    label: document.getElementById('projects-input-label').value,
    scope: document.getElementById('projects-input-scope').value,
    projectStatus: document.getElementById('projects-input-status').value,
    startDate: document.getElementById('projects-input-startDate').value,
    endDate: document.getElementById('projects-input-endDate').value
  };
  var isEdit = !!editingProjectCode;
  var submitBtn = document.getElementById('projects-form-submit');
  var result = document.getElementById('projects-form-result');
  submitBtn.disabled = true;
  result.innerHTML = '<div class="empty-hint">' + escapeHtml(t('common.saving')) + '</div>';

  var runner = google.script.run
    .withSuccessHandler(function (savedProject) {
      submitBtn.disabled = false;
      result.innerHTML = '<div class="pill pill-success">' + iconSvg('checkCircle') + ' ' + escapeHtml(t(isEdit ? 'projects.saved' : 'projects.created')) + '</div>';
      if (savedProject.projectStatus === 'cancelled') {
        result.innerHTML += '<div class="pill pill-warning" style="margin-top:8px;">' + iconSvg('alertTriangle') + ' ' + escapeHtml(t('projects.cancelledWarning')) + '</div>';
      }
      projectsLoaded = false;
      loadProjects();
      // Laisse le message de succ\xE8s visible un instant avant de refermer \u2014
      // loadProjects() \xE9crase #projects-result imm\xE9diatement (indicateur de
      // chargement), donc la confirmation reste sur #projects-form-result.
      if (savedProject.projectStatus !== 'cancelled') {
        setTimeout(function () {
          resetProjectForm();
          hideProjectForm();
        }, 900);
      }
    })
    .withFailureHandler(function (err) {
      submitBtn.disabled = false;
      result.innerHTML = '<div class="error-text">' + escapeHtml(t(isEdit ? 'projects.saveError' : 'projects.createError') + errorMessage(err)) + '</div>';
    });
  if (isEdit) runner.api_updateProject(payload); else runner.api_createProject(payload);
});

// ----------------------------------------------------------------------
// Association label Gmail (issue #9, \xE9tape 2 du parcours) \u2014 visible
// seulement en mode \xE9dition (startEditProject/resetProjectForm), un
// nouveau projet n'a pas encore de ligne \xE0 associer.
// ----------------------------------------------------------------------
var gmailLabelsLoaded = false;
var allGmailLabels = [];
var currentGmailProject = null; // dernier projet rendu \u2014 pour r\xE9-rendre les puces au filtre ou apr\xE8s une r\xE9ponse serveur

/** Puces cochables, une par label Gmail scann\xE9 \u2014 les d\xE9j\xE0 associ\xE9s restent toujours visibles en t\xEAte, m\xEAme filtr\xE9s. */
function renderGmailChips(project) {
  currentGmailProject = project;
  var container = document.getElementById('projects-gmail-chips');
  var associated = project.gmailLabelIds || [];
  var query = document.getElementById('projects-gmail-filter').value.trim().toLowerCase();

  var visible = allGmailLabels.filter(function (l) {
    return associated.indexOf(l.id) !== -1 || !query || l.name.toLowerCase().indexOf(query) !== -1;
  });
  visible.sort(function (a, b) {
    var aChecked = associated.indexOf(a.id) !== -1;
    var bChecked = associated.indexOf(b.id) !== -1;
    if (aChecked !== bChecked) return aChecked ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

  if (!visible.length) {
    container.innerHTML = '<div class="empty-hint">' + escapeHtml(t(allGmailLabels.length ? 'projects.gmail.noMatch' : 'projects.gmail.none')) + '</div>';
    return;
  }

  container.innerHTML = visible.map(function (label) {
    var checked = associated.indexOf(label.id) !== -1;
    return '<label class="chip' + (checked ? ' chip-checked' : '') + '" data-label-id="' + escapeHtml(label.id) + '">' +
      '<input type="checkbox"' + (checked ? ' checked' : '') + '>' + escapeHtml(label.name) + '</label>';
  }).join('');

  container.querySelectorAll('.chip').forEach(function (chip) {
    chip.querySelector('input').addEventListener('change', function (e) {
      var labelId = chip.dataset.labelId;
      var label = allGmailLabels.filter(function (l) { return l.id === labelId; })[0];
      if (!label) return;
      chip.classList.add('chip-pending');
      if (e.target.checked) {
        runGmailAction(function (runner) { runner.api_associateGmailLabel(editingProjectCode, label); }, 'projects.gmail.associated', 'projects.gmail.associateError');
      } else {
        runGmailAction(function (runner) { runner.api_removeGmailLabel(editingProjectCode, labelId); }, 'projects.gmail.removed', 'projects.gmail.removeError');
      }
    });
  });
}

function loadGmailLabelOptions(project) {
  if (gmailLabelsLoaded) { renderGmailChips(project); return; }
  gmailLabelsLoaded = true;
  document.getElementById('projects-gmail-chips').innerHTML = '<div class="empty-hint">' + escapeHtml(t('common.loading')) + '</div>';
  google.script.run
    .withSuccessHandler(function (labels) {
      allGmailLabels = labels;
      renderGmailChips(project);
    })
    .withFailureHandler(function (err) {
      gmailLabelsLoaded = false;
      document.getElementById('projects-gmail-result').innerHTML = '<div class="error-text">' + escapeHtml(t('projects.gmail.loadError') + errorMessage(err)) + '</div>';
    })
    .api_listGmailLabels();
}

/** Factorise le call/succ\xE8s/\xE9chec commun aux actions (cocher/d\xE9cocher/cr\xE9er) \u2014 seule la fonction qui d\xE9clenche l'appel serveur diff\xE8re. Sur \xE9chec, r\xE9-affiche les puces depuis le dernier \xE9tat connu \u2014 annule visuellement la case coch\xE9e/d\xE9coch\xE9e en trop. */
function runGmailAction(invoke, successKey, errorKey) {
  var result = document.getElementById('projects-gmail-result');
  result.innerHTML = '<div class="empty-hint">' + escapeHtml(t('common.saving')) + '</div>';
  var runner = google.script.run
    .withSuccessHandler(function (project) {
      // "Cr\xE9er un nouveau label" renvoie un ID/nom que le catalogue local ne conna\xEEt pas encore \u2014 on l'y ajoute pour que sa puce apparaisse.
      (project.gmailLabelIds || []).forEach(function (id, i) {
        if (!allGmailLabels.some(function (l) { return l.id === id; })) {
          allGmailLabels.push({ id: id, name: (project.gmailLabelNames || [])[i] || id });
        }
      });
      result.innerHTML = '<div class="pill pill-success">' + iconSvg('checkCircle') + ' ' + escapeHtml(t(successKey)) + '</div>';
      renderGmailChips(project);
      projectsLoaded = false;
      loadProjects();
    })
    .withFailureHandler(function (err) {
      result.innerHTML = '<div class="error-text">' + escapeHtml(t(errorKey) + errorMessage(err)) + '</div>';
      if (currentGmailProject) renderGmailChips(currentGmailProject);
    });
  invoke(runner);
}

document.getElementById('projects-gmail-filter').addEventListener('input', function () {
  if (currentGmailProject) renderGmailChips(currentGmailProject);
});

document.getElementById('projects-gmail-create-btn').addEventListener('click', function () {
  runGmailAction(function (runner) { runner.api_createAndAssociateGmailLabel(editingProjectCode); }, 'projects.gmail.associated', 'projects.gmail.createError');
});

// ----------------------------------------------------------------------
// Association classeur planner d\xE9di\xE9 (issue #9, \xE9tape 3 du parcours) \u2014
// m\xEAme principe que la section Gmail ci-dessus : visible seulement en
// mode \xE9dition, jamais destructif (dissocier ne supprime jamais le
// classeur lui-m\xEAme, voir admin/index.ts).
// ----------------------------------------------------------------------
function plannerWorkbookUrl(id) {
  return 'https://docs.google.com/spreadsheets/d/' + encodeURIComponent(id) + '/edit';
}

function renderPlanningAssociation(project) {
  var current = document.getElementById('projects-planning-current');
  if (!project.spreadsheetId) {
    current.innerHTML = '<div class="empty-hint">' + escapeHtml(t('projects.planning.none')) + '</div>';
    return;
  }
  current.innerHTML = '<div class="folder-selection-row"><span class="folder-selection-name">' + iconSvg('calendar') +
    '<a href="' + escapeHtml(plannerWorkbookUrl(project.spreadsheetId)) + '" target="_blank" rel="noopener">' + escapeHtml(t('projects.planning.current')) + '</a></span>' +
    '<button type="button" class="btn-ghost btn-icon" id="projects-planning-remove-btn" title="' + escapeHtml(t('projects.planning.remove')) + '">' + iconSvg('trash2') + '</button></div>';
  document.getElementById('projects-planning-remove-btn').addEventListener('click', function () {
    runPlanningAction(function (runner) { runner.api_removeProjectPlannerWorkbook(editingProjectCode); }, 'projects.planning.removed', 'projects.planning.removeError');
  });
}

/** Factorise le call/succ\xE8s/\xE9chec commun aux trois actions (cr\xE9er/associer/dissocier) \u2014 m\xEAme principe que runGmailAction. */
function runPlanningAction(invoke, successKey, errorKey) {
  var result = document.getElementById('projects-planning-result');
  result.innerHTML = '<div class="empty-hint">' + escapeHtml(t('common.saving')) + '</div>';
  var runner = google.script.run
    .withSuccessHandler(function (project) {
      result.innerHTML = '<div class="pill pill-success">' + iconSvg('checkCircle') + ' ' + escapeHtml(t(successKey)) + '</div>';
      renderPlanningAssociation(project);
      projectsLoaded = false;
      loadProjects();
    })
    .withFailureHandler(function (err) {
      result.innerHTML = '<div class="error-text">' + escapeHtml(t(errorKey) + errorMessage(err)) + '</div>';
    });
  invoke(runner);
}

document.getElementById('projects-planning-associate-btn').addEventListener('click', function () {
  var url = document.getElementById('projects-planning-url').value.trim();
  if (!url) return;
  runPlanningAction(function (runner) { runner.api_associateProjectPlannerWorkbook(editingProjectCode, url); }, 'projects.planning.associated', 'projects.planning.associateError');
});

document.getElementById('projects-planning-create-btn').addEventListener('click', function () {
  runPlanningAction(function (runner) { runner.api_createProjectPlannerWorkbook(editingProjectCode); }, 'projects.planning.associated', 'projects.planning.createError');
});

document.getElementById('btn-install').addEventListener('click', function () {
  var button = document.getElementById('btn-install');
  var result = document.getElementById('install-result');
  button.disabled = true;
  result.innerHTML = '<div class="empty-hint">' + escapeHtml(t('common.running')) + '</div>';

  google.script.run
    .withSuccessHandler(function () {
      button.disabled = false;
      result.innerHTML = '<div class="pill pill-success">' + iconSvg('checkCircle') + ' ' + escapeHtml(t('install.done')) + '</div>';
      configFormLoaded = false;
      loadConfigForm();
    })
    .withFailureHandler(function (err) {
      button.disabled = false;
      result.innerHTML = '<div class="error-text">' + escapeHtml(errorMessage(err)) + '</div>';
    })
    .api_installMyAssistant();
});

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
wireSettingsNav();

document.getElementById('folder-picker-close').addEventListener('click', closeFolderPicker);
document.getElementById('folder-picker-cancel').addEventListener('click', closeFolderPicker);
document.getElementById('folder-picker-select').addEventListener('click', selectCurrentPickerFolder);
document.getElementById('folder-picker-up').addEventListener('click', function () {
  if (folderPickerState.listing && folderPickerState.listing.parentId) loadFolderPickerLocation(folderPickerState.listing.parentId);
});
document.getElementById('folder-picker-search').addEventListener('input', renderFolderPickerFolders);
document.getElementById('folder-picker').addEventListener('click', function (event) {
  if (event.target.id === 'folder-picker') closeFolderPicker();
});

runAction('btn-drive-scan', 'api_triggerDriveScan', function (r, err) { renderDriveResult(r, err); refreshStatus(); });
runAction('btn-mail-scan', 'api_triggerMailScan', renderMailResult);
function renderCorpusVolume(v, err) {
  var el = document.getElementById('volume-result');
  if (err) { el.innerHTML = '<div class="error-text">' + escapeHtml(errorMessage(err)) + '</div>'; return; }

  var locale = currentLang === 'fr' ? 'fr-FR' : 'en-US';
  var pct = Math.min(v.budgetUsedPercent, 100);
  var tone = v.budgetUsedPercent >= 90 ? 'danger' : v.budgetUsedPercent >= 70 ? 'warn' : 'ok';

  var html = statRow('volume.estimated', v.contentTokens.toLocaleString(locale)) +
    '<div class="stat-row"><span class="stat-label">' + escapeHtml(t('stat.budget')) + '</span><span class="stat-value">' + v.budgetUsedPercent + '%</span></div>' +
    '<div class="progress-track"><div class="progress-fill ' + tone + '" style="width:' + pct + '%;"></div></div>';

  // Le chiffre EXACT du dernier rendu, \xE0 c\xF4t\xE9 de l'estimation : les deux se
  // compl\xE8tent, l'estimation \xE9tant structurellement inf\xE9rieure.
  var last = v.lastRender;
  html += statRow(
    'volume.lastRender',
    last ? last.estimatedTokens.toLocaleString(locale) + ' (' + last.budgetUsedPercent + '%) \u2014 ' + String(last.at).slice(0, 10) : t('volume.lastRenderNever'),
    last ? null : 'muted'
  );

  var overBudget = (v.heaviestSources || []).filter(function (s2) { return s2.overBudget; });
  if (overBudget.length) {
    html += '<div class="pill pill-warning" style="margin-top:8px;">' + iconSvg('alertTriangle') + ' ' +
      escapeHtml(t('volume.indexOnly').replace('{count}', overBudget.length)) + '</div>';
  }

  var projects = v.byProject || [];
  if (projects.length) {
    html += '<div class="stat-row" style="margin-top:8px;"><span class="stat-label">' + escapeHtml(t('volume.byProject')) + '</span></div>';
    html += '<ul class="quarantine-list">' + projects.map(function (p) {
      var counts = t('volume.projectLine').replace('{docs}', p.documents).replace('{threads}', p.threads);
      if (p.indexOnlySources) counts += ', ' + t('volume.overCap').replace('{count}', p.indexOnlySources);
      return '<li>' + escapeHtml(p.label) + ' \u2014 ' + escapeHtml(p.contentTokens.toLocaleString(locale)) +
        ' (' + escapeHtml(counts) + ')</li>';
    }).join('') + '</ul>';
  }

  html += '<p class="settings-hint" style="margin-top:8px;">' + escapeHtml(t('volume.approxNote')) + '</p>';
  el.innerHTML = html;
}

function refreshCorpusVolume() {
  google.script.run
    .withSuccessHandler(function (v) { renderCorpusVolume(v); })
    .withFailureHandler(function (err) { renderCorpusVolume(null, err); })
    .api_getCorpusVolume();
}

runAction('btn-render', 'api_triggerRenderMarkdown', function (r) {
  renderMarkdownResult(r);
  // Une g\xE9n\xE9ration vient de poser un nouveau \xAB dernier rendu \xBB : la jauge
  // doit le refl\xE9ter sans que l'utilisateur ait \xE0 la rafra\xEEchir.
  refreshCorpusVolume();
});
document.getElementById('btn-volume').addEventListener('click', refreshCorpusVolume);
document.getElementById('btn-status').addEventListener('click', refreshStatus);

refreshStatus();
// Le volume est lu \xE0 l'ouverture : c'est tout l'int\xE9r\xEAt, conna\xEEtre l'\xE9tat
// sans avoir \xE0 d\xE9clencher une g\xE9n\xE9ration.
refreshCorpusVolume();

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
  var DRIVE_JOB_BATCH_SIZE = 20;
  var DRIVE_JOB_MAX_RUNTIME_MS = 4.5 * 60 * 1e3;
  function driveJobHandler() {
    return {
      name: DRIVE_SCAN_JOB_NAME,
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
    return HtmlService.createHtmlOutput(page).setTitle("MyAssistant-Admin").addMetaTag("viewport", "width=device-width, initial-scale=1").setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  }
  function onScanDriveTrigger() {
    Logger_.runTrigger(operationalSpreadsheetId(), "rag.onScanDriveTrigger", getConfig().notifyEmail, () => {
      const result = JobRunner.run(driveJobHandler());
      Logger_.info("rag.onScanDriveTrigger", `processed=${result.processed} failed=${result.failed} remaining=${result.remaining}`);
      if (result.quarantined.length > 0) {
        const reasons = result.quarantineReasons || {};
        const detail = result.quarantined.map((key) => `${key}: ${reasons[key] || "(quarantined before reasons were recorded \u2014 clear quarantine and re-scan)"}`).join(" | ");
        Logger_.warn("rag.onScanDriveTrigger", `${result.quarantined.length} item(s) in quarantine`, detail);
      }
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
      Logger_.info(
        "rag.onRenderMarkdownTrigger",
        `filesWritten=${result.filesWritten.length} filesRetired=${result.filesRetired.length} estimatedTokens=${result.estimatedTokens} budgetUsedPercent=${result.budgetUsedPercent}`
      );
      if (result.indexOnlySources.length > 0) {
        Logger_.warn(
          "rag.onRenderMarkdownTrigger",
          `${result.indexOnlySources.length} source(s) en index seul \u2014 contenu non publi\xE9, au-del\xE0 du budget par source`,
          result.indexOnlySources.map((s) => `${s.id} "${s.title}" (${s.tokens} tokens)`).join(" | ")
        );
      }
      if (result.cancelledProjectCodes.length > 0) {
        Logger_.warn(
          "rag.onRenderMarkdownTrigger",
          "Cancelled project corpora require manual removal from their Gems",
          result.cancelledProjectCodes.join(", ")
        );
      }
    });
  }
  function listDriveFolders(parentId, includeSpreadsheets = false) {
    const current = parentId ? DriveApp.getFolderById(parentId) : DriveApp.getRootFolder();
    const parents = current.getParents();
    const folders = [];
    const iterator = current.getFolders();
    while (iterator.hasNext()) {
      const folder = iterator.next();
      folders.push({ id: folder.getId(), name: folder.getName(), url: folder.getUrl() });
    }
    const files = [];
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
      current: { id: current.getId(), name: current.getName() || "Mon Drive", url: current.getUrl() },
      parentId: parents.hasNext() ? parents.next().getId() : null,
      folders,
      files
    };
  }
  function resolveDriveFiles(ids) {
    return ids.map((id) => {
      try {
        const file = DriveApp.getFileById(id);
        return { id, name: file.getName(), url: file.getUrl() };
      } catch (_) {
        return { id, name: id, url: "" };
      }
    });
  }
  function resolveDriveFolders(ids) {
    return ids.map((id) => {
      try {
        const folder = DriveApp.getFolderById(id);
        return { id, name: folder.getName(), url: folder.getUrl() };
      } catch (_) {
        return { id, name: id, url: "" };
      }
    });
  }
  var api = {
    getStatus() {
      const props = PropertiesService.getScriptProperties();
      return {
        driveCursor: props.getProperty(`job:${DRIVE_SCAN_JOB_NAME}:cursor`) || "0",
        driveQuarantine: JSON.parse(props.getProperty(`job:${DRIVE_SCAN_JOB_NAME}:quarantine`) || "[]"),
        driveQuarantineReasons: JSON.parse(props.getProperty(`job:${DRIVE_SCAN_JOB_NAME}:quarantine_reasons`) || "{}")
      };
    },
    triggerDriveScan() {
      try {
        return JobRunner.run(driveJobHandler());
      } finally {
        Logger_.flush(operationalSpreadsheetId());
      }
    },
    triggerMailScan() {
      return fetchAndIngestMailThreads();
    },
    triggerRenderMarkdown() {
      return renderMarkdown();
    },
    /**
     * Volume courant du corpus, SANS régénérer : une jauge ne doit pas
     * republier les fichiers Drive pour se lire (§6.4). Sûr à appeler à
     * l'ouverture de l'écran et après chaque scan.
     */
    getCorpusVolume() {
      return estimateCorpusVolume();
    },
    clearDriveQuarantine() {
      JobRunner.clearQuarantine(DRIVE_SCAN_JOB_NAME);
    },
    getConfigFields() {
      return CONFIG_FIELDS.filter((f) => f.modules.includes("rag"));
    },
    getConfigValues() {
      return getConfigValues();
    },
    setConfigValues(values) {
      setConfigValues(values);
      const saved = getConfigValues();
      if (saved.REFERENTIEL_SPREADSHEET_ID && saved.INDEX_SPREADSHEET_ID) {
        DriveIndex.writeSharedConfig({
          referentielSpreadsheetId: saved.REFERENTIEL_SPREADSHEET_ID,
          indexSpreadsheetId: saved.INDEX_SPREADSHEET_ID
        });
      }
      return saved;
    },
    installMyAssistant() {
      return installMyAssistant();
    },
    listDriveFolders(parentId, includeSpreadsheets = false) {
      return listDriveFolders(parentId, includeSpreadsheets);
    },
    resolveDriveFolders(ids) {
      return resolveDriveFolders(ids);
    },
    resolveDriveFiles(ids) {
      return resolveDriveFiles(ids);
    },
    getAutomationSettings() {
      return getAutomationSettings();
    },
    setAutomationSettings(values) {
      return setAutomationSettings(values);
    },
    listCuratedSources() {
      return listCuratedSources();
    },
    addCuratedSource(urlOrId, kind, projectCodes, labelCodes) {
      return addCuratedSource(urlOrId, kind, projectCodes, labelCodes);
    },
    updateCuratedSourceAssignment(sourceIdOrShortcutId, kind, projectCodes, labelCodes) {
      return updateCuratedSourceAssignment(sourceIdOrShortcutId, kind, projectCodes, labelCodes);
    },
    removeCuratedSource(sourceIdOrShortcutId) {
      removeCuratedSource(sourceIdOrShortcutId);
    },
    importCuratedSourcesFromCsv(csvText) {
      return importCuratedSourcesFromCsv(csvText);
    },
    getDocuments() {
      return buildDocumentSummaries();
    },
    listLabels() {
      return Referentiel.labels();
    },
    importGmailLabels() {
      return importGmailLabelsAsClassificationLabels();
    },
    getThreads() {
      return buildThreadSummaries();
    },
    listProjects() {
      return listProjects();
    },
    createProject(input) {
      const project = createProject(input);
      JobRunner.resetCursor(DRIVE_SCAN_JOB_NAME);
      return project;
    },
    updateProject(input) {
      const project = updateProject(input);
      JobRunner.resetCursor(DRIVE_SCAN_JOB_NAME);
      return project;
    },
    listGmailLabels() {
      return listGmailLabels();
    },
    associateGmailLabel(code, label) {
      return associateGmailLabel(code, label);
    },
    createAndAssociateGmailLabel(code) {
      return createAndAssociateGmailLabel(code);
    },
    removeGmailLabel(code, labelId) {
      return removeGmailLabel(code, labelId);
    },
    createProjectPlannerWorkbook(code) {
      return createProjectPlannerWorkbook(code);
    },
    associateProjectPlannerWorkbook(code, urlOrId) {
      return associateProjectPlannerWorkbook(code, urlOrId);
    },
    removeProjectPlannerWorkbook(code) {
      return removeProjectPlannerWorkbook(code);
    },
    invalidateReferentielCache() {
      Referentiel.invalidateCache();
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
function api_getCorpusVolume() { return App.api.getCorpusVolume(); }
function api_clearDriveQuarantine() { return App.api.clearDriveQuarantine(); }
function api_getConfigFields() { return App.api.getConfigFields(); }
function api_getConfigValues() { return App.api.getConfigValues(); }
function api_setConfigValues(values) { return App.api.setConfigValues(values); }
function api_installMyAssistant() { return App.api.installMyAssistant(); }
function api_listDriveFolders(parentId, includeSpreadsheets) { return App.api.listDriveFolders(parentId, includeSpreadsheets); }
function api_resolveDriveFolders(ids) { return App.api.resolveDriveFolders(ids); }
function api_resolveDriveFiles(ids) { return App.api.resolveDriveFiles(ids); }
function api_getAutomationSettings() { return App.api.getAutomationSettings(); }
function api_setAutomationSettings(values) { return App.api.setAutomationSettings(values); }
function api_listCuratedSources() { return App.api.listCuratedSources(); }
function api_addCuratedSource(urlOrId, kind, projectCodes, labelCodes) { return App.api.addCuratedSource(urlOrId, kind, projectCodes, labelCodes); }
function api_updateCuratedSourceAssignment(sourceIdOrShortcutId, kind, projectCodes, labelCodes) { return App.api.updateCuratedSourceAssignment(sourceIdOrShortcutId, kind, projectCodes, labelCodes); }
function api_removeCuratedSource(sourceIdOrShortcutId) { return App.api.removeCuratedSource(sourceIdOrShortcutId); }
function api_importCuratedSourcesFromCsv(csvText) { return App.api.importCuratedSourcesFromCsv(csvText); }
function api_getDocuments() { return App.api.getDocuments(); }
function api_listLabels() { return App.api.listLabels(); }
function api_importGmailLabels() { return App.api.importGmailLabels(); }
function api_getThreads() { return App.api.getThreads(); }
function api_listProjects() { return App.api.listProjects(); }
function api_createProject(input) { return App.api.createProject(input); }
function api_updateProject(input) { return App.api.updateProject(input); }
function api_listGmailLabels() { return App.api.listGmailLabels(); }
function api_associateGmailLabel(code, label) { return App.api.associateGmailLabel(code, label); }
function api_createAndAssociateGmailLabel(code) { return App.api.createAndAssociateGmailLabel(code); }
function api_removeGmailLabel(code, labelId) { return App.api.removeGmailLabel(code, labelId); }
function api_createProjectPlannerWorkbook(code) { return App.api.createProjectPlannerWorkbook(code); }
function api_associateProjectPlannerWorkbook(code, urlOrId) { return App.api.associateProjectPlannerWorkbook(code, urlOrId); }
function api_removeProjectPlannerWorkbook(code) { return App.api.removeProjectPlannerWorkbook(code); }
function api_invalidateReferentielCache() { return App.api.invalidateReferentielCache(); }
function version() { return BUILD_INFO; }
