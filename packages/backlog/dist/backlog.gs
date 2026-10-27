/**
 * ⚠️ CODE GÉNÉRÉ — NE PAS MODIFIER DANS L'ÉDITEUR APPS SCRIPT
 * Source : github.com/pingouinos/myassistant (packages/backlog)
 * Build   : 1acb276 — 2026-10-27T12:06:34.524Z
 */
var BUILD_INFO = { sha: '1acb276', date: '2026-10-27T12:06:34.524Z' };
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
    onSyncGoogleTasks: () => onSyncGoogleTasks
  });

  // src/service/links.ts
  var SEPARATOR = " | ";
  function isUrl(value) {
    return /^https?:\/\/\S+$/i.test(value);
  }
  function parseLinks(cell) {
    return String(cell != null ? cell : "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean).map((line) => {
      if (isUrl(line)) return { title: "", url: line };
      const at = line.lastIndexOf(SEPARATOR.trim());
      if (at > 0) {
        const url = line.slice(at + 1).trim();
        if (isUrl(url)) return { title: line.slice(0, at).trim(), url };
      }
      return { title: line, url: "" };
    });
  }
  function formatLinks(links) {
    const seen = {};
    return (links || []).map((l) => ({ title: String(l.title || "").replace(/\s*\|\s*/g, " ").replace(/\s+/g, " ").trim(), url: String(l.url || "").trim() })).filter((l) => {
      if (l.url && !isUrl(l.url)) {
        l.title = l.title || l.url;
        l.url = "";
      }
      if (!l.title && !l.url) return false;
      if (!l.url) return true;
      if (seen[l.url]) return false;
      seen[l.url] = true;
      return true;
    }).map((l) => !l.url ? l.title : l.title ? l.title + SEPARATOR + l.url : l.url).join("\n");
  }
  function driveFileId(url) {
    const m = /docs\.google\.com\/(?:document|spreadsheets|presentation|forms|drawings)\/d\/([\w-]{20,})/.exec(url) || /drive\.google\.com\/(?:file\/d\/|drive\/(?:u\/\d+\/)?folders\/|open\?id=)([\w-]{20,})/.exec(url);
    return m ? m[1] : "";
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
    projetLabelId: { column: "projetLabelId", type: "string", autoCreate: true },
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

  // ../core/src/planner-workbook/index.ts
  var PLANNER_FIELD_SYNONYMS = {
    id: ["id", "identifiant", "code"],
    name: ["tache", "nom", "name", "task", "titre", "libelle"],
    start: ["datedebut", "debut", "startdate", "start", "ddebut"],
    end: ["datefin", "fin", "enddate", "end", "dfin"],
    progress: ["avancement", "progress", "pourcentage", "percent", "avancementpourcent"],
    dependencies: ["dependances", "dependencies", "deps", "predecesseurs", "predecessors"],
    resource: ["ressource", "resource", "assigne", "responsable", "owner", "assignee"],
    color: ["couleur", "color", "couleurhex", "hexcolor"],
    parent: ["parent", "tacheparent", "tacheparente", "parenttask", "soustachede", "phaseparente"],
    locked: ["locked", "verrouille", "verrouillee", "verrou", "lock", "fige", "figee"],
    tags: ["tags", "tag", "etiquette", "etiquettes", "label", "labels"]
  };
  function plannerHeaderKey(header) {
    return String(header || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
  }
  function plannerFieldOf(header) {
    const key = plannerHeaderKey(header);
    for (const field in PLANNER_FIELD_SYNONYMS) {
      if (PLANNER_FIELD_SYNONYMS[field].indexOf(key) !== -1) return field;
    }
    return null;
  }
  function planningTaskRef(workbookId, taskId) {
    return `${workbookId}:${taskId}`;
  }
  function parsePlanningTasks(workbookId, values) {
    if (!values.length) return [];
    const col = {};
    values[0].forEach((header, index) => {
      const field = plannerFieldOf(header);
      if (field && col[field] === void 0) col[field] = index;
    });
    if (col.id === void 0 || col.name === void 0) return [];
    const rows = values.slice(1).map((row) => {
      var _a, _b, _c;
      return {
        id: String((_a = row[col.id]) != null ? _a : "").trim(),
        name: String((_b = row[col.name]) != null ? _b : "").trim(),
        parent: col.parent === void 0 ? "" : String((_c = row[col.parent]) != null ? _c : "").trim()
      };
    }).filter((r) => r.id && r.name);
    const byId = {};
    rows.forEach((r) => {
      byId[r.id] = r;
    });
    const pathOf = (id) => {
      const names = [];
      const seen = {};
      for (let cur = id; byId[cur] && !seen[cur]; cur = byId[cur].parent) {
        seen[cur] = true;
        names.unshift(byId[cur].name);
      }
      return names.join(" \u203A ");
    };
    return rows.map((r) => ({ ref: planningTaskRef(workbookId, r.id), id: r.id, name: r.name, path: pathOf(r.id) }));
  }
  function readPlanningTasks(workbookId) {
    const ss = SpreadsheetApp.openById(workbookId);
    const sheet = ss.getSheetByName("Tasks");
    if (!sheet || sheet.getLastRow() < 1) return { workbookName: ss.getName(), tasks: [] };
    const values = sheet.getRange(1, 1, sheet.getLastRow(), sheet.getLastColumn()).getValues();
    return { workbookName: ss.getName(), tasks: parsePlanningTasks(workbookId, values) };
  }

  // ../core/src/gmail-labels/index.ts
  function userLabels(labels) {
    const byName = {};
    labels.forEach((l) => {
      const name = (l.name || "").trim();
      if (l.type !== "user" || !name || !l.id || byName[name]) return;
      const label = { id: l.id, name };
      if (l.color && l.color.backgroundColor) {
        label.backgroundColor = l.color.backgroundColor;
        label.textColor = l.color.textColor || "";
      }
      byName[name] = label;
    });
    return Object.keys(byName).sort((a, b) => a.localeCompare(b, "fr", { sensitivity: "base" })).map((name) => byName[name]);
  }
  function gmailErrorHint(message) {
    if (/Gmail is not defined|Gmail n'est pas défini/i.test(message)) {
      return "Le service Gmail n'est pas activ\xE9 dans ce projet Apps Script : recopie appsscript.json depuis le d\xE9p\xF4t, enregistre, puis rouvre l'application et accepte l'autorisation \xAB labels Gmail \xBB.";
    }
    if (/permission|insufficient|scope|autoris/i.test(message)) {
      return "L'autorisation de lire tes labels Gmail manque : recopie appsscript.json, puis rouvre l'application et accepte la nouvelle autorisation.";
    }
    if (/has not been used|is disabled|not enabled|admin/i.test(message)) {
      return "L'API Gmail est d\xE9sactiv\xE9e pour ce compte ou par l'administrateur de ton domaine : " + message;
    }
    return "Labels Gmail illisibles : " + message;
  }
  function loadGmailLabels() {
    try {
      return { labels: userLabels(Gmail.Users.Labels.list("me").labels || []), error: "" };
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      Logger_.warn("gmail-labels", "Labels Gmail illisibles", message);
      return { labels: null, error: gmailErrorHint(message) };
    }
  }
  function readGmailLabels() {
    return loadGmailLabels().labels;
  }

  // src/service/projects.ts
  function listProjectOptions(labels) {
    return labels.map((l) => ({
      code: l.name,
      label: l.name,
      labelId: l.id,
      backgroundColor: l.backgroundColor || "",
      textColor: l.textColor || ""
    }));
  }
  function indexLabels(labels) {
    const byId = {};
    const byName = {};
    labels.forEach((l) => {
      byId[l.id] = l;
      byName[l.name] = l;
    });
    return { byId, byName };
  }
  function refreshRef(ref, index) {
    const name = (ref.name || "").trim();
    if (ref.labelId) {
      const label = index.byId[ref.labelId];
      return label && label.name !== name ? { name: label.name, labelId: label.id } : null;
    }
    return name && index.byName[name] ? { name, labelId: index.byName[name].id } : null;
  }
  function planProjectRefresh(rows, labels) {
    const index = indexLabels(labels);
    const patches = [];
    rows.forEach((row) => {
      const fresh = refreshRef(row, index);
      if (fresh) patches.push({ id: row.id, ...fresh });
    });
    return patches;
  }
  function planLabelsRefresh(rows, labels) {
    const index = indexLabels(labels);
    const patches = [];
    rows.forEach((row) => {
      let changed = false;
      const refs = row.names.map((name, i) => {
        const ref = { name, labelId: row.ids[i] || "" };
        const fresh = refreshRef(ref, index);
        if (fresh) changed = true;
        return fresh || ref;
      });
      if (changed) patches.push({ id: row.id, names: refs.map((r) => r.name), ids: refs.map((r) => r.labelId) });
    });
    return patches;
  }
  function notALabel(name) {
    return new Error(`\xAB ${name} \xBB n'est pas un de tes labels Gmail. Choisis un label existant, ou cr\xE9e-le d'abord dans Gmail.`);
  }
  function resolveProjectRef(value, current, labels) {
    const name = (value || "").trim();
    if (!name) return { name: "", labelId: "" };
    const label = labels.find((l) => l.name === name);
    if (label) return { name: label.name, labelId: label.id };
    if (current && current.name === name) return current;
    throw notALabel(name);
  }
  function resolveLabelRefs(values, current, labels) {
    const result = { names: [], ids: [] };
    (values || []).forEach((value) => {
      const name = (value || "").trim();
      if (!name || result.names.indexOf(name) !== -1) return;
      const i = current ? current.names.indexOf(name) : -1;
      const ref = resolveProjectRef(name, i === -1 ? null : { name, labelId: current.ids[i] || "" }, labels);
      result.names.push(ref.name);
      result.ids.push(ref.labelId);
    });
    return result;
  }

  // src/service/choices.ts
  var CHOICE_VALUES = {
    frequency: ["One-off", "Daily", "Weekly", "Monthly"],
    type: ["Email", "Meeting", "Presentation", "Files update"],
    priority: ["P0", "P1", "P2", "P3"]
  };
  var DEFAULT_PRIORITY = "P2";
  var SYNONYMS = {
    frequency: {
      "One-off": ["one off", "once", "ponctuelle", "ponctuel", "unique"],
      Daily: ["quotidienne", "quotidien", "journaliere", "journalier"],
      Weekly: ["hebdo", "hebdomadaire"],
      Monthly: ["mensuelle", "mensuel"]
    },
    type: {
      Email: ["e-mail", "mail", "courriel"],
      Meeting: ["reunion", "point"],
      Presentation: ["pres", "slides"],
      "Files update": ["file update", "files", "mise a jour fichiers", "mise a jour des fichiers"]
    },
    priority: {
      P0: ["critical", "critique", "urgent", "urgente", "bloquant", "blocker"],
      P1: ["high", "haute", "elevee", "eleve", "important"],
      P2: ["medium", "moyenne", "moyen", "normal", "normale"],
      P3: ["low", "basse", "bas", "faible"]
    }
  };
  var NOT_A_TYPE = ["google tasks"];
  var DROPPED_FREQUENCIES = ["recurring", "recurrente", "recurrent"];
  var fold = (value) => value.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  function normalizeOne(field, value) {
    const text = value.trim();
    if (!text) return "";
    const key = fold(text);
    for (const canonical of CHOICE_VALUES[field]) {
      if (fold(canonical) === key || SYNONYMS[field][canonical].includes(key)) return canonical;
    }
    return text;
  }
  function normalizeChoice(field, value) {
    const text = String(value || "");
    if (field === "frequency" && DROPPED_FREQUENCIES.includes(fold(text))) return "";
    if (field !== "type") return normalizeOne(field, text);
    const seen = /* @__PURE__ */ new Set();
    return text.split(",").map((v) => normalizeOne(field, v)).filter((v) => {
      const key = v.toLowerCase();
      if (!v || seen.has(key) || NOT_A_TYPE.includes(key)) return false;
      seen.add(key);
      return true;
    }).join(", ");
  }

  // src/service/dates.ts
  var MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  var pad = (n) => String(n).padStart(2, "0");
  function isoDate(year, month, day) {
    const d = new Date(Date.UTC(year, month - 1, day));
    if (d.getUTCFullYear() !== year || d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) return "";
    return `${year}-${pad(month)}-${pad(day)}`;
  }
  function normalizeDueDate(value) {
    const text = String(value != null ? value : "").trim();
    if (!text) return "";
    let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(text);
    if (m) return isoDate(+m[1], +m[2], +m[3]) || text;
    m = /^(\d{1,2})[/.](\d{1,2})[/.](\d{4})$/.exec(text);
    if (m) return isoDate(+m[3], +m[2], +m[1]) || text;
    m = /^[A-Za-z]{3} ([A-Za-z]{3}) (\d{1,2}) (\d{4})/.exec(text);
    if (m) {
      const month = MONTHS.indexOf(m[1].toLowerCase()) + 1;
      if (month) return isoDate(+m[3], month, +m[2]) || text;
    }
    return text;
  }

  // src/gtasks/plan.ts
  var GTASK_PREFIX = "GTASK:";
  function gtaskSourceUrl(task) {
    const email = (task.links || []).find((l) => l.type === "email" && l.link);
    if (email) return email.link;
    const assigned = task.assignmentInfo && task.assignmentInfo.linkToTask;
    return assigned || task.webViewLink || "";
  }
  function gtaskSourceId(listId, taskId) {
    return `${GTASK_PREFIX}${listId}:${taskId}`;
  }
  function gtaskDueDate(due) {
    return /^\d{4}-\d{2}-\d{2}/.test(due || "") ? due.slice(0, 10) : "";
  }
  function ownsLinkedTask(tasksAccount, currentAccount2) {
    const owner = String(tasksAccount || "").trim().toLowerCase();
    return !owner || owner === String(currentAccount2 || "").trim().toLowerCase();
  }
  function timeOf(value) {
    const time = value instanceof Date ? value.getTime() : new Date(value || 0).getTime();
    return isNaN(time) ? 0 : time;
  }
  function legacyKey(value) {
    const raw = String(value || "").trim();
    return raw.split(/[:/=]/).pop() || "";
  }
  function planTasksSync(tasks, actions) {
    const bySource = {};
    const byLegacy = {};
    const removed = {};
    actions.forEach((action) => {
      if (action.deleted) {
        if (action.sourceId) removed[action.sourceId] = true;
        return;
      }
      if (action.sourceId && action.sourceId.indexOf(GTASK_PREFIX) === 0) bySource[action.sourceId] = action;
      const key = legacyKey(action.legacyTaskId);
      if (key && !byLegacy[key]) byLegacy[key] = action;
    });
    const plan = { toCreate: [], backlogUpdates: [], googleUpdates: [], urlUpdates: [], linkUpdates: [], duplicates: [], accountUpdates: [] };
    tasks.forEach((task) => {
      if (!task.title || !task.title.trim()) return;
      const sourceId = gtaskSourceId(task.listId, task.id);
      const linked = bySource[sourceId];
      const legacy = byLegacy[task.id];
      let action = linked;
      if (legacy && legacy !== linked) {
        if (linked) plan.duplicates.push(linked.id);
        plan.linkUpdates.push({ actionId: legacy.id, sourceId });
        action = legacy;
      }
      if (!action) {
        if (!task.completed && !removed[sourceId]) plan.toCreate.push(task);
        return;
      }
      if (!String(action.tasksAccount || "").trim()) plan.accountUpdates.push(action.id);
      if (task.sourceUrl && task.sourceUrl !== action.sourceUrl) plan.urlUpdates.push({ actionId: action.id, sourceUrl: task.sourceUrl });
      if (action.done === task.completed) return;
      if (timeOf(task.updated) >= timeOf(action.updatedAt)) {
        plan.backlogUpdates.push({ actionId: action.id, done: task.completed });
      } else {
        plan.googleUpdates.push({ listId: task.listId, taskId: task.id, done: action.done });
      }
    });
    return plan;
  }

  // src/service/owners.ts
  function cleanOwners(people) {
    const seen = /* @__PURE__ */ new Set();
    const out = [];
    (people || []).forEach((p) => {
      const name = String(p && p.name || "").trim();
      const email = String(p && p.email || "").trim();
      const key = (email || name).toLowerCase();
      if (!name && !email) return;
      if (seen.has(key)) return;
      seen.add(key);
      out.push({ name: name || email, email });
    });
    return out;
  }
  function ownersFromText(text) {
    return String(text || "").split(/[,;]/).map((v) => v.trim()).filter(Boolean).map((name) => ({ name, email: "" }));
  }
  function ownerText(people) {
    return people.map((p) => p.name).join(", ");
  }
  function chipCell(people) {
    if (!people.some((p) => p.email)) return null;
    let text = "";
    const runs = [];
    people.forEach((p, i) => {
      if (i) text += ", ";
      if (p.email) {
        runs.push({ startIndex: text.length, email: p.email });
        text += "@";
      } else {
        text += p.name;
      }
    });
    return { text, runs };
  }
  var sameEmails = (a, b) => a.length === b.length && a.every((e, i) => e.toLowerCase() === b[i].toLowerCase());
  function planOwnerChips(rows) {
    const plan = { write: [], adopt: [] };
    rows.forEach((row) => {
      const stored = row.people.filter((p) => p.email).map((p) => p.email);
      if (row.chipEmails.length) {
        if (sameEmails(stored, row.chipEmails)) return;
        const people = row.chipEmails.map((email) => row.people.find((p) => p.email.toLowerCase() === email.toLowerCase()) || { name: email, email });
        plan.adopt.push({ id: row.id, people });
      } else if (stored.length) {
        plan.write.push({ id: row.id, people: row.people });
      }
    });
    return plan;
  }
  function locate(spreadsheetId, sheetName) {
    const sheet = SpreadsheetApp.openById(spreadsheetId).getSheetByName(sheetName);
    if (!sheet || sheet.getLastRow() < 2) return null;
    const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map((h) => String(h).trim());
    const idCol = headers.indexOf("id");
    const ownerCol = headers.findIndex((h) => ["owner", "Owner/ Involved Persons", "Owner"].indexOf(h) !== -1);
    if (idCol === -1 || ownerCol === -1) return null;
    const ids = sheet.getRange(2, idCol + 1, sheet.getLastRow() - 1, 1).getValues();
    const rows = /* @__PURE__ */ new Map();
    ids.forEach((r, i) => {
      if (r[0]) rows.set(String(r[0]), i + 2);
    });
    return { sheetId: sheet.getSheetId(), column: ownerCol, rows };
  }
  function columnLetter(index) {
    let n = index + 1;
    let s = "";
    while (n > 0) {
      const m = (n - 1) % 26;
      s = String.fromCharCode(65 + m) + s;
      n = Math.floor((n - 1) / 26);
    }
    return s;
  }
  function writeOwnerChips(spreadsheetId, sheetName, entries) {
    const cells = entries.map((e) => ({ id: e.id, cell: chipCell(e.people) })).filter((e) => e.cell);
    if (!cells.length) return;
    try {
      const where = locate(spreadsheetId, sheetName);
      if (!where) return;
      const requests = cells.filter((c) => where.rows.has(c.id)).map((c) => {
        const row = where.rows.get(c.id) - 1;
        return {
          updateCells: {
            range: { sheetId: where.sheetId, startRowIndex: row, endRowIndex: row + 1, startColumnIndex: where.column, endColumnIndex: where.column + 1 },
            rows: [{ values: [{
              userEnteredValue: { stringValue: c.cell.text },
              chipRuns: c.cell.runs.map((r) => ({ startIndex: r.startIndex, chip: { personProperties: { email: r.email } } }))
            }] }],
            fields: "userEnteredValue,chipRuns"
          }
        };
      });
      if (requests.length) Sheets.Spreadsheets.batchUpdate({ requests }, spreadsheetId);
    } catch (e) {
      Logger_.warn("backlog.owners", "Chips porteurs non \xE9crits", e instanceof Error ? e.message : String(e));
    }
  }
  function readOwnerChipEmails(spreadsheetId, sheetName) {
    var _a;
    try {
      const where = locate(spreadsheetId, sheetName);
      if (!where) return null;
      const letter = columnLetter(where.column);
      const res = Sheets.Spreadsheets.get(spreadsheetId, {
        ranges: [`'${sheetName.replace(/'/g, "''")}'!${letter}2:${letter}`],
        fields: "sheets.data.rowData.values.chipRuns"
      });
      const rowData = ((_a = (((res.sheets || [])[0] || {}).data || [])[0]) == null ? void 0 : _a.rowData) || [];
      const byRow = /* @__PURE__ */ new Map();
      rowData.forEach((r, i) => {
        const value = (r.values || [])[0];
        const emails = (value && value.chipRuns || []).map((c) => {
          var _a2, _b;
          return ((_b = (_a2 = c.chip) == null ? void 0 : _a2.personProperties) == null ? void 0 : _b.email) || "";
        }).filter(Boolean);
        if (emails.length) byRow.set(i + 2, emails);
      });
      const out = /* @__PURE__ */ new Map();
      where.rows.forEach((row, id) => out.set(id, byRow.get(row) || []));
      return out;
    } catch (e) {
      Logger_.warn("backlog.owners", "Chips porteurs illisibles", e instanceof Error ? e.message : String(e));
      return null;
    }
  }
  var foldName = (value) => value.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ");
  function ownerNameKey(name) {
    return foldName(String(name || ""));
  }
  function pickDirectoryMatch(name, results) {
    const withEmail = results.filter((p) => p.email);
    if (withEmail.length === 1) return withEmail[0];
    const key = ownerNameKey(name);
    const same = withEmail.filter((p) => ownerNameKey(p.name) === key);
    return same.length === 1 ? same[0] : null;
  }
  function planOwnerResolution(actions, found) {
    const out = [];
    actions.forEach((a) => {
      let changed = false;
      const people = a.people.map((p) => {
        if (p.email) return p;
        const match = found.get(ownerNameKey(p.name));
        if (!match) return p;
        changed = true;
        return { name: match.name, email: match.email };
      });
      if (changed) out.push({ id: a.id, people: cleanOwners(people) });
    });
    return out;
  }
  function ownersWithoutEmail(actions) {
    const seen = /* @__PURE__ */ new Map();
    actions.forEach((a) => a.people.forEach((p) => {
      if (!p.email && p.name && !seen.has(ownerNameKey(p.name))) seen.set(ownerNameKey(p.name), p.name);
    }));
    return Array.from(seen.values());
  }

  // src/service/people.ts
  var MAX_RESULTS = 10;
  function primary(items) {
    return (items || []).find((i) => i.metadata && i.metadata.primary) || (items || [])[0];
  }
  function toDirectoryPeople(raw) {
    const seen = /* @__PURE__ */ new Set();
    const people = [];
    (raw || []).forEach((p) => {
      var _a, _b;
      const email = String(((_a = primary(p.emailAddresses)) == null ? void 0 : _a.value) || "").trim();
      const name = String(((_b = primary(p.names)) == null ? void 0 : _b.displayName) || "").trim() || email;
      const key = (email || name).toLowerCase();
      if (!name || seen.has(key)) return;
      seen.add(key);
      people.push({ name, email });
    });
    return people.slice(0, MAX_RESULTS);
  }
  function directoryErrorHint(message) {
    if (/permission|insufficient|scope|autoris/i.test(message)) {
      return "L'autorisation de lire l'annuaire manque : recopie appsscript.json, puis lance une fonction depuis l'\xE9diteur pour accepter la nouvelle autorisation.";
    }
    if (/has not been used|is disabled|not enabled/i.test(message)) {
      return "L'API People n'est pas activ\xE9e pour ce projet : ajoute le service People API dans l'\xE9diteur Apps Script. " + message;
    }
    return "Annuaire illisible : " + message;
  }
  function searchDirectory(query) {
    const q = String(query || "").trim();
    if (q.length < 2) return { people: [], error: "" };
    try {
      const response = People.People.searchDirectoryPeople({
        query: q,
        readMask: "names,emailAddresses",
        sources: ["DIRECTORY_SOURCE_TYPE_DOMAIN_PROFILE", "DIRECTORY_SOURCE_TYPE_DOMAIN_CONTACT"],
        pageSize: MAX_RESULTS
      });
      return { people: toDirectoryPeople(response.people), error: "" };
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      Logger_.warn("backlog.people", "Annuaire illisible", message);
      return { people: [], error: directoryErrorHint(message) };
    }
  }
  function toCurrentUser(email, raw) {
    var _a;
    const wanted = String(email || "").trim().toLowerCase();
    const person = (raw || []).find((p) => (p.emailAddresses || []).some((e) => String(e.value || "").trim().toLowerCase() === wanted));
    const name = String(((_a = primary(person == null ? void 0 : person.names)) == null ? void 0 : _a.displayName) || "").trim() || wanted;
    const photo = primary(person == null ? void 0 : person.photos);
    return { email: wanted, name, photoUrl: photo && !photo.default ? String(photo.url || "") : "" };
  }
  var CURRENT_USER_CACHE_SECONDS = 6 * 60 * 60;
  function currentUser() {
    const email = String(Session.getActiveUser().getEmail() || "").trim().toLowerCase();
    if (!email) return { email: "", name: "", photoUrl: "" };
    const cache = CacheService.getUserCache();
    const key = "currentUser:" + email;
    const cached2 = cache ? cache.get(key) : null;
    if (cached2) return JSON.parse(cached2);
    let user = { email, name: email, photoUrl: "" };
    try {
      const response = People.People.searchDirectoryPeople({
        query: email,
        readMask: "names,emailAddresses,photos",
        sources: ["DIRECTORY_SOURCE_TYPE_DOMAIN_PROFILE"],
        pageSize: 5
      });
      user = toCurrentUser(email, response.people);
    } catch (e) {
      Logger_.warn("backlog.people", "Photo de l'utilisateur illisible", e instanceof Error ? e.message : String(e));
    }
    if (cache) cache.put(key, JSON.stringify(user), CURRENT_USER_CACHE_SECONDS);
    return user;
  }

  // src/service/recurrence.ts
  var STEPS = ["Daily", "Weekly", "Monthly"];
  var pad2 = (n) => String(n).padStart(2, "0");
  function parse(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
    return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : null;
  }
  function format(d) {
    return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
  }
  function addDays(d, days) {
    return new Date(d.getTime() + days * 864e5);
  }
  function addMonths(base, k) {
    const year = base.getUTCFullYear();
    const month = base.getUTCMonth() + k;
    const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    return new Date(Date.UTC(year, month, Math.min(base.getUTCDate(), last)));
  }
  function nextWorkingDay(d) {
    let next = addDays(d, 1);
    while (next.getUTCDay() === 0 || next.getUTCDay() === 6) next = addDays(next, 1);
    return next;
  }
  function recurrenceStep(frequency) {
    return STEPS.find((s) => s === (frequency || "").trim()) || null;
  }
  function nextDueDate(frequency, dueDate, today) {
    const step = recurrenceStep(frequency);
    const now = parse(today);
    if (!step || !now) return "";
    const base = parse(normalizeDueDate(dueDate)) || now;
    let next = base;
    for (let k = 1; next.getTime() <= now.getTime(); k++) {
      if (step === "Daily") next = nextWorkingDay(next);
      else if (step === "Weekly") next = addDays(base, 7 * k);
      else next = addMonths(base, k);
    }
    return format(next);
  }
  function planNextOccurrences(done, all, today) {
    const key = (a, due) => `${(a.projectCode || "").trim().toLowerCase()}|${(a.description || "").trim().toLowerCase()}|${due}`;
    const open = new Set(all.filter((a) => !a.done).map((a) => key(a, normalizeDueDate(a.dueDate))));
    const out = [];
    done.forEach((a) => {
      const dueDate = nextDueDate(a.frequency, a.dueDate, today);
      if (!dueDate) return;
      const k = key(a, dueDate);
      if (open.has(k)) return;
      open.add(k);
      out.push({ fromId: a.id, dueDate });
    });
    return out;
  }

  // src/service/index.ts
  var ACTIONS_SHEET_NAME = "ACTIONS";
  var ACTIONS_SCHEMA = {
    // Alias = en-têtes d'une feuille saisie à la main (Project, Action, Due Date...). Un `Task ID` Google Tasks n'est volontairement PAS un alias de `id`.
    id: { column: "id", type: "string", autoCreate: true },
    // Le lien projet est facultatif : une feuille sans colonne projet reste valide (la colonne est créée à la volée, vide).
    projectCode: { column: "projectCode", type: "string", aliases: ["Project"], autoCreate: true },
    projectLabelId: { column: "projectLabelId", type: "string", autoCreate: true },
    labels: { column: "labels", type: "stringArray", autoCreate: true },
    labelIds: { column: "labelIds", type: "stringArray", autoCreate: true },
    description: { column: "description", type: "string", aliases: ["Action"] },
    owner: { column: "owner", type: "string", aliases: ["Owner/ Involved Persons", "Owner"] },
    ownerPeople: { column: "ownerPeople", type: "json", autoCreate: true },
    dueDate: { column: "dueDate", type: "string", aliases: ["Due Date"] },
    statusCode: { column: "statusCode", type: "string", aliases: ["Status"] },
    priority: { column: "priority", type: "string", aliases: ["Priority"] },
    frequency: { column: "frequency", type: "string", aliases: ["Frequency"] },
    type: { column: "type", type: "string", aliases: ["Action Type", "Nature"] },
    comments: { column: "comments", type: "string", aliases: ["Notes"] },
    file: { column: "file", type: "string", aliases: ["File"], autoCreate: true },
    sourceId: { column: "sourceId", type: "string", autoCreate: true },
    sourceUrl: { column: "sourceUrl", type: "string", autoCreate: true },
    tasksAccount: { column: "tasksAccount", type: "string", autoCreate: true },
    source: { column: "source", type: "string", aliases: ["Source"], autoCreate: true },
    planningTaskRef: { column: "planningTaskRef", type: "string", autoCreate: true },
    planningTask: { column: "planningTask", type: "string", autoCreate: true },
    legacyTaskId: { column: "Task ID", type: "string", aliases: ["Task ID", "TaskID", "Google Task ID"], optional: true },
    createdAt: { column: "createdAt", type: "date", autoCreate: true },
    updatedAt: { column: "updatedAt", type: "date", autoCreate: true },
    status: { column: "status", type: "string", autoCreate: true }
  };
  function actionsRepo() {
    return new SheetRepository(getConfig().dataSpreadsheetId, ACTIONS_SHEET_NAME, ACTIONS_SCHEMA, () => Ids.next("ACT"));
  }
  var GOOGLE_TASKS_SOURCE = "Google Tasks";
  function isFromGoogleTasks(a) {
    return (a.sourceId || "").indexOf("GTASK:") === 0 || /(^|,)\s*google tasks\s*(,|$)/i.test(a.type || "");
  }
  function ownersOf(entity) {
    const people = cleanOwners(entity.ownerPeople || []);
    return people.length ? people : ownersFromText(entity.owner);
  }
  function ownersFor(payload) {
    return payload.owners ? cleanOwners(payload.owners) : ownersFromText(payload.owner);
  }
  function withDriveTitles(links) {
    return links.map((l) => {
      const id = !l.title && l.url ? driveFileId(l.url) : "";
      if (!id) return l;
      try {
        return { title: DriveApp.getFileById(id).getName(), url: l.url };
      } catch (e) {
        try {
          return { title: DriveApp.getFolderById(id).getName(), url: l.url };
        } catch (e2) {
          return l;
        }
      }
    });
  }
  function fileCellFor(payload) {
    if (payload.links) return formatLinks(withDriveTitles(payload.links));
    return payload.file === void 0 ? void 0 : payload.file.trim();
  }
  function toPayload(entity) {
    const project = Referentiel.projects().find((p) => p.code === entity.projectCode);
    const status = Referentiel.statuses("action").find((s) => s.code === entity.statusCode);
    return {
      id: entity.id,
      project: (project == null ? void 0 : project.label) || entity.projectCode,
      labels: entity.labels || [],
      description: entity.description,
      owner: ownerText(ownersOf(entity)),
      owners: ownersOf(entity),
      dueDate: normalizeDueDate(entity.dueDate),
      status: (status == null ? void 0 : status.label) || entity.statusCode,
      priority: entity.priority,
      frequency: entity.frequency,
      type: entity.type,
      comments: entity.comments,
      file: entity.file || "",
      links: parseLinks(entity.file),
      planningTaskRef: entity.planningTaskRef || "",
      planningTask: entity.planningTask || "",
      sourceUrl: entity.sourceUrl || "",
      source: entity.source || "",
      googleTaskLinked: /^GTASK:/.test(entity.sourceId || ""),
      tasksAccount: /^GTASK:/.test(entity.sourceId || "") ? entity.tasksAccount || "" : ""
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
  function projectRefFor(value, current, labels = readGmailLabels()) {
    if (labels) return resolveProjectRef(value, current, labels);
    const name = resolveProjectCode(value);
    return { name, labelId: current && current.name === name ? current.labelId : "" };
  }
  function currentRef(entity) {
    return { name: entity.projectCode, labelId: entity.projectLabelId || "" };
  }
  function currentLabels(entity) {
    return { names: entity.labels || [], ids: entity.labelIds || [] };
  }
  function labelRefsFor(values, current, labels) {
    if (labels) return resolveLabelRefs(values || [], current, labels);
    const names = (values || []).map((v) => (v || "").trim()).filter(Boolean);
    return { names, ids: names.map((n) => current && current.ids[current.names.indexOf(n)] || "") };
  }
  function listActions() {
    const repo = actionsRepo();
    repo.backfillMissingIds();
    const actions = repo.findAll();
    const patches = {};
    const patchOf = (id) => patches[id] = patches[id] || { id };
    actions.forEach((a) => {
      if (!a.source && isFromGoogleTasks(a)) patchOf(a.id).source = GOOGLE_TASKS_SOURCE;
      const frequency = normalizeChoice("frequency", a.frequency);
      const type = normalizeChoice("type", a.type);
      if (frequency !== (a.frequency || "")) patchOf(a.id).frequency = frequency;
      if (type !== (a.type || "")) patchOf(a.id).type = type;
      const priority = normalizeChoice("priority", a.priority);
      if (priority !== (a.priority || "")) patchOf(a.id).priority = priority;
    });
    const labels = readGmailLabels();
    if (labels) {
      planProjectRefresh(actions.map((a) => ({ id: a.id, ...currentRef(a) })), labels).forEach((p) => {
        Object.assign(patchOf(p.id), { projectCode: p.name, projectLabelId: p.labelId });
      });
      planLabelsRefresh(actions.map((a) => ({ id: a.id, ...currentLabels(a) })), labels).forEach((p) => {
        Object.assign(patchOf(p.id), { labels: p.names, labelIds: p.ids });
      });
    }
    const spreadsheetId = getConfig().dataSpreadsheetId;
    const chips = readOwnerChipEmails(spreadsheetId, ACTIONS_SHEET_NAME);
    const chipPlan = chips ? planOwnerChips(actions.map((a) => ({ id: a.id, people: ownersOf(a), chipEmails: chips.get(a.id) || [] }))) : { write: [], adopt: [] };
    chipPlan.adopt.forEach((a) => Object.assign(patchOf(a.id), { ownerPeople: a.people, owner: ownerText(a.people) }));
    const list = Object.keys(patches).map((id) => patches[id]);
    if (list.length) {
      repo.updateMany(list);
      actions.forEach((a) => {
        if (patches[a.id]) Object.assign(a, patches[a.id]);
      });
    }
    if (chips) {
      writeOwnerChips(spreadsheetId, ACTIONS_SHEET_NAME, list.length ? actions.map((a) => ({ id: a.id, people: ownersOf(a) })) : chipPlan.write);
    }
    return actions.map(toPayload);
  }
  function createAction(payload) {
    var _a;
    const labels = readGmailLabels();
    const project = projectRefFor(payload.project, null, labels);
    const extra = labelRefsFor(payload.labels, null, labels);
    const entity = actionsRepo().insert({
      projectCode: project.name,
      projectLabelId: project.labelId,
      labels: extra.names,
      labelIds: extra.ids,
      description: payload.description,
      owner: ownerText(ownersFor(payload)),
      ownerPeople: ownersFor(payload),
      dueDate: payload.dueDate || "",
      statusCode: resolveStatusCode(payload.status || "Not started"),
      priority: normalizeChoice("priority", payload.priority) || DEFAULT_PRIORITY,
      frequency: normalizeChoice("frequency", payload.frequency),
      type: normalizeChoice("type", payload.type),
      comments: payload.comments || "",
      file: (_a = fileCellFor(payload)) != null ? _a : "",
      planningTaskRef: payload.planningTaskRef || "",
      planningTask: payload.planningTaskRef ? payload.planningTask || "" : "",
      sourceId: ""
    });
    writeOwnerChips(getConfig().dataSpreadsheetId, ACTIONS_SHEET_NAME, [{ id: entity.id, people: ownersOf(entity) }]);
    return toPayload(entity);
  }
  function updateAction(payload) {
    if (!payload.id) throw new Error("Missing action id for update.");
    const repo = actionsRepo();
    const current = repo.findById(payload.id);
    const labels = readGmailLabels();
    const project = projectRefFor(payload.project, current ? currentRef(current) : null, labels);
    const extra = payload.labels === void 0 && current ? currentLabels(current) : labelRefsFor(payload.labels, current ? currentLabels(current) : null, labels);
    const fileCell = fileCellFor(payload);
    const entity = repo.update(payload.id, {
      projectCode: project.name,
      projectLabelId: project.labelId,
      labels: extra.names,
      labelIds: extra.ids,
      description: payload.description,
      owner: ownerText(ownersFor(payload)),
      ownerPeople: ownersFor(payload),
      dueDate: payload.dueDate || "",
      statusCode: resolveStatusCode(payload.status),
      priority: normalizeChoice("priority", payload.priority),
      frequency: normalizeChoice("frequency", payload.frequency),
      type: normalizeChoice("type", payload.type),
      comments: payload.comments || "",
      ...fileCell === void 0 ? {} : { file: fileCell },
      ...payload.planningTaskRef === void 0 ? {} : {
        planningTaskRef: payload.planningTaskRef,
        planningTask: payload.planningTaskRef ? payload.planningTask || "" : ""
      }
    });
    writeOwnerChips(getConfig().dataSpreadsheetId, ACTIONS_SHEET_NAME, [{ id: entity.id, people: ownersOf(entity) }]);
    if (current) pushDoneStateToGoogle(current, entity);
    if (current && !isDoneCode(current.statusCode) && isDoneCode(entity.statusCode)) createNextOccurrences([entity.id]);
    return toPayload(entity);
  }
  function updateActionStatus(id, newStatus) {
    const repo = actionsRepo();
    const before = repo.findById(id);
    const entity = repo.update(id, { statusCode: resolveStatusCode(newStatus) });
    writeOwnerChips(getConfig().dataSpreadsheetId, ACTIONS_SHEET_NAME, [{ id, people: ownersOf(entity) }]);
    if (before) pushDoneStateToGoogle(before, entity);
    const next = before && !isDoneCode(before.statusCode) && isDoneCode(entity.statusCode) ? createNextOccurrences([id]) : [];
    return next.length ? { id, status: newStatus, next: toPayload(next[0]) } : { id, status: newStatus };
  }
  function deleteAction(id) {
    const repo = actionsRepo();
    const current = repo.findById(id);
    if (!current) throw new Error(`Action ${id} introuvable.`);
    repo.softDelete(id);
    const m = /^GTASK:([^:]+):(.+)$/.exec(current.sourceId || "");
    if (!m) return { id, googleTask: "none" };
    if (!ownsLinkedTask(current.tasksAccount, currentAccount())) return { id, googleTask: "failed" };
    try {
      Tasks.Tasks.remove(m[1], m[2]);
      return { id, googleTask: "deleted" };
    } catch (e) {
      console.warn(`Google Task non supprim\xE9e pour ${id} : ${e}`);
      return { id, googleTask: "failed" };
    }
  }
  function isDoneCode(statusCode) {
    return (statusCode || "").toLowerCase() === resolveStatusCode("Done").toLowerCase();
  }
  function pushDoneStateToGoogle(before, after) {
    const done = isDoneCode(after.statusCode);
    if (done === isDoneCode(before.statusCode)) return;
    const m = /^GTASK:([^:]+):(.+)$/.exec(after.sourceId || "");
    if (!m) return;
    if (!ownsLinkedTask(after.tasksAccount, currentAccount())) return;
    try {
      const patch = done ? { status: "completed" } : { status: "needsAction", completed: null };
      Tasks.Tasks.patch(patch, m[1], m[2]);
    } catch (e) {
      console.warn(`Google Task non mise \xE0 jour pour ${after.id} : ${e}`);
    }
  }
  function currentAccount() {
    return String(Session.getEffectiveUser().getEmail() || "").trim().toLowerCase();
  }
  function linkedTaskList(sourceId) {
    const m = /^GTASK:([^:]+):/.exec(sourceId || "");
    return m ? m[1] : null;
  }
  function createNextOccurrences(doneIds) {
    const repo = actionsRepo();
    const all = repo.findAll();
    const byId = {};
    all.forEach((a) => {
      byId[a.id] = a;
    });
    const lite = (a) => ({
      id: a.id,
      projectCode: a.projectCode,
      description: a.description,
      frequency: a.frequency,
      dueDate: a.dueDate,
      done: isDoneCode(a.statusCode)
    });
    const done = doneIds.map((id) => byId[id]).filter((a) => a && recurrenceStep(a.frequency));
    if (!done.length) return [];
    const today = Utilities.formatDate(/* @__PURE__ */ new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd");
    const plan = planNextOccurrences(done.map(lite), all.map(lite), today);
    if (!plan.length) return [];
    const notStarted = resolveStatusCode("Not started");
    const ids = Ids.nextBatch("ACT", plan.length);
    const created = repo.insertManyWithId(plan.map((p, i) => {
      const from = byId[p.fromId];
      let sourceId = "";
      let tasksAccount = "";
      const listId = ownsLinkedTask(from.tasksAccount, currentAccount()) ? linkedTaskList(from.sourceId) : null;
      if (listId) {
        try {
          const task = Tasks.Tasks.insert({ title: from.description, notes: from.comments || "", due: `${p.dueDate}T00:00:00.000Z` }, listId);
          sourceId = `GTASK:${listId}:${task.id}`;
          tasksAccount = currentAccount();
        } catch (e) {
          console.warn(`Google Task non cr\xE9\xE9e pour l'occurrence suivante de ${from.id} : ${e}`);
        }
      }
      return {
        id: ids[i],
        projectCode: from.projectCode,
        projectLabelId: from.projectLabelId || "",
        labels: from.labels || [],
        labelIds: from.labelIds || [],
        description: from.description,
        owner: from.owner,
        ownerPeople: ownersOf(from),
        dueDate: p.dueDate,
        statusCode: notStarted,
        priority: from.priority,
        frequency: from.frequency,
        type: from.type,
        comments: from.comments,
        file: from.file || "",
        planningTaskRef: from.planningTaskRef || "",
        planningTask: from.planningTask || "",
        sourceId,
        sourceUrl: from.sourceUrl || "",
        source: from.source || "",
        tasksAccount,
        status: "active"
      };
    }));
    writeOwnerChips(getConfig().dataSpreadsheetId, ACTIONS_SHEET_NAME, created.map((a) => ({ id: a.id, people: ownersOf(a) })));
    return created;
  }
  var MAX_NAMES_PER_RUN = 60;
  function resolveOwnerEmails() {
    const repo = actionsRepo();
    const actions = repo.findAll();
    const current = actions.map((a) => ({ id: a.id, people: ownersOf(a) }));
    const names = ownersWithoutEmail(current).slice(0, MAX_NAMES_PER_RUN);
    const found = /* @__PURE__ */ new Map();
    const unresolved = [];
    names.forEach((name) => {
      const search = searchDirectory(name);
      if (search.error) throw new Error(search.error);
      const match = pickDirectoryMatch(name, search.people);
      if (match) found.set(ownerNameKey(name), match);
      else unresolved.push(name);
    });
    const plan = planOwnerResolution(current, found);
    if (plan.length) {
      repo.updateMany(plan.map((p) => ({ id: p.id, ownerPeople: p.people, owner: ownerText(p.people) })));
      writeOwnerChips(getConfig().dataSpreadsheetId, ACTIONS_SHEET_NAME, plan);
    }
    return { names: names.length, found: found.size, actions: plan.length, unresolved };
  }

  // src/service/decisions.ts
  function dataId() {
    return pmoSpreadsheetId();
  }
  function supersededIdOf(id) {
    const edge = LinkGraph.neighbors(dataId(), id, "supersedes")[0];
    return edge ? edge.id : "";
  }
  function toPayload2(entity, supersedes = "") {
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
      confidentiality: entity.confidentiality,
      supersedes
    };
  }
  function createDecisionCandidate(input) {
    if (!input.objet || !input.objet.trim()) throw new Error("Une d\xE9cision exige un objet.");
    if (!input.decision || !input.decision.trim()) throw new Error("Une d\xE9cision exige son \xE9nonc\xE9.");
    const project = projectRefFor(input.projetPrincipal || "", null);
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
      projetPrincipal: project.name,
      projetLabelId: project.labelId,
      confidentiality: input.confidentiality || "restricted"
    });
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
    const safePatch = { ...patch };
    delete safePatch.projetLabelId;
    if (patch.projetPrincipal !== void 0) {
      const project = projectRefFor(patch.projetPrincipal, projectRefOf(current));
      safePatch.projetPrincipal = project.name;
      safePatch.projetLabelId = project.labelId;
    }
    return toPayload2(decisionsRepo().update(id, safePatch), supersededIdOf(id));
  }
  function confirmDecision(id) {
    const current = decisionsRepo().findById(id);
    if (!current) throw new Error(`D\xE9cision introuvable : ${id}`);
    if (!isAllowedDecisionTransition(current.statut, "confirmed")) {
      throw new Error(`Transition interdite : ${current.statut} vers confirmed.`);
    }
    const repo = decisionsRepo();
    const confirmed = repo.update(id, { statut: "confirmed" });
    const toSupersede = LinkGraph.neighbors(dataId(), id, "supersedes").map(({ id: supersededId }) => repo.findById(supersededId)).filter((row) => !!row && isAllowedDecisionTransition(row.statut, "superseded")).map((row) => ({ id: row.id, statut: "superseded" }));
    if (toSupersede.length) repo.updateMany(toSupersede);
    return toPayload2(confirmed, supersededIdOf(id));
  }
  function supersedeDecision(supersededId, input) {
    const superseded = decisionsRepo().findById(supersededId);
    if (!superseded) throw new Error(`D\xE9cision introuvable : ${supersededId}`);
    const replacement = createDecisionCandidate(input);
    LinkGraph.link(dataId(), "backlog", replacement.id, supersededId, "supersedes", "backlog.decisions");
    return { ...replacement, supersedes: supersededId };
  }
  function revokeDecision(id) {
    const current = decisionsRepo().findById(id);
    if (!current) throw new Error(`D\xE9cision introuvable : ${id}`);
    if (!isAllowedDecisionTransition(current.statut, "revoked")) {
      throw new Error(`Transition interdite : ${current.statut} vers revoked.`);
    }
    return toPayload2(decisionsRepo().update(id, { statut: "revoked" }), supersededIdOf(id));
  }
  function toPayloads(entities) {
    if (!entities.length) return [];
    const supersededBy = {};
    LinkGraph.list(dataId()).forEach((link) => {
      if (link.relation === "supersedes") supersededBy[link.sourceId] = link.targetId;
    });
    return entities.map((entity) => toPayload2(entity, supersededBy[entity.id] || ""));
  }
  function projectRefOf(entity) {
    return { name: entity.projetPrincipal, labelId: entity.projetLabelId || "" };
  }
  function refreshDecisionProjects() {
    const labels = readGmailLabels();
    if (!labels) return;
    const all = Referentiel.decisions();
    const patches = planProjectRefresh(all.map((d) => ({ id: d.id, ...projectRefOf(d) })), labels);
    if (patches.length) decisionsRepo().updateMany(patches.map((p) => ({ id: p.id, projetPrincipal: p.name, projetLabelId: p.labelId })));
  }
  function listDecisions(filter) {
    refreshDecisionProjects();
    return toPayloads(Referentiel.decisions(filter));
  }
  function listDecisionRefData() {
    const read = loadGmailLabels();
    return { projects: listProjectOptions(read.labels || []), gmailError: read.error, gmailAccount: gmailAccount() };
  }
  function gmailAccount() {
    try {
      return Session.getEffectiveUser().getEmail();
    } catch (e) {
      return "";
    }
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
  function matchesDecisionQuery(decision, query) {
    if (query.statut && decision.statut !== query.statut) return false;
    if (query.projetPrincipal && decision.projetPrincipal !== query.projetPrincipal) return false;
    if (query.text && query.text.trim()) {
      const needle = normalize(query.text.trim());
      const haystack = normalize([decision.objet, decision.decision, decision.motif, decision.alternativesEcartees].join("  "));
      if (haystack.indexOf(needle) === -1) return false;
    }
    return true;
  }
  function searchDecisions(query) {
    return toPayloads(Referentiel.decisions().filter((decision) => matchesDecisionQuery(decision, query)));
  }

  // src/install/index.ts
  var DATA_WORKBOOK_TITLE = "MyAssistant_Data";
  var DATA_SHEETS = [
    [ACTIONS_SHEET_NAME, schemaColumns(ACTIONS_SCHEMA)],
    [DECISIONS_SHEET_NAME, schemaColumns(DECISIONS_SCHEMA)]
  ];
  function installBacklog() {
    const config = getConfig();
    const alreadyConfigured = !!config.dataSpreadsheetId;
    const dataSpreadsheetId = ensureWorkbook(config.dataSpreadsheetId, DATA_WORKBOOK_TITLE, DATA_SHEETS);
    if (!alreadyConfigured) setConfigValue("DATA_SPREADSHEET_ID", dataSpreadsheetId);
    Referentiel.invalidateCache();
    return { dataSpreadsheetId, alreadyConfigured };
  }
  function checkBacklogSetup() {
    const dataSpreadsheetId = getConfig().dataSpreadsheetId;
    if (!dataSpreadsheetId) return { dataSpreadsheetId: "", sheets: [] };
    return { dataSpreadsheetId, sheets: describeSheets(dataSpreadsheetId, DATA_SHEETS) };
  }

  // src/gtasks/index.ts
  var TRIGGER_HANDLER = "onSyncGoogleTasks";
  var AUTO_SYNC_MINUTES = 15;
  function readAllTasks_() {
    const out = [];
    let listToken;
    do {
      const lists = Tasks.Tasklists.list({ maxResults: 100, pageToken: listToken });
      (lists.items || []).forEach((list) => {
        let taskToken;
        do {
          const options = { maxResults: 100, pageToken: taskToken, showCompleted: true, showHidden: true, showAssigned: true };
          const page = Tasks.Tasks.list(list.id, options);
          (page.items || []).forEach((item) => {
            if (item.deleted) return;
            out.push({
              listId: list.id,
              listTitle: list.title || "",
              id: item.id,
              title: item.title || "",
              notes: item.notes || "",
              due: item.due || "",
              completed: item.status === "completed",
              updated: item.updated || "",
              // `webViewLink` et `assignmentInfo` ne sont pas encore dans les types Apps Script.
              sourceUrl: gtaskSourceUrl(item)
            });
          });
          taskToken = page.nextPageToken;
        } while (taskToken);
      });
      listToken = lists.nextPageToken;
    } while (listToken);
    return out;
  }
  function countLists_(tasks) {
    const seen = {};
    tasks.forEach((t) => {
      seen[t.listId] = true;
    });
    return Object.keys(seen).length;
  }
  function syncGoogleTasks() {
    const lock = LockService.getScriptLock();
    lock.waitLock(3e4);
    try {
      const tasks = readAllTasks_();
      const repo = actionsRepo();
      const everything = repo.findAll(true);
      const doneCode = resolveStatusCode("Done").toLowerCase();
      const isDone = (a) => (a.statusCode || "").toLowerCase() === doneCode;
      const plan = planTasksSync(tasks, everything.map((a) => ({ id: a.id, sourceId: a.sourceId, done: isDone(a), updatedAt: a.updatedAt, sourceUrl: a.sourceUrl || "", legacyTaskId: a.legacyTaskId || "", deleted: a.status === "deleted", tasksAccount: a.tasksAccount || "" })));
      const labels = readGmailLabels();
      const projects = Referentiel.projects();
      const projectOf = (listTitle) => {
        if (labels) {
          const label = labels.find((l) => l.name === listTitle.trim());
          return { projectCode: label ? label.name : "", projectLabelId: label ? label.id : "" };
        }
        const code = matchCode(listTitle, projects);
        return { projectCode: projects.some((p) => p.code === code) ? code : "", projectLabelId: "" };
      };
      const owner = Session.getEffectiveUser().getEmail();
      const account = currentAccount();
      const notStarted = resolveStatusCode("Not started");
      const ids = Ids.nextBatch("ACT", plan.toCreate.length);
      repo.insertManyWithId(plan.toCreate.map((task, i) => ({
        id: ids[i],
        ...projectOf(task.listTitle),
        description: task.title.trim(),
        owner,
        dueDate: gtaskDueDate(task.due),
        statusCode: notStarted,
        priority: DEFAULT_PRIORITY,
        frequency: "",
        // Le type dit quoi faire ; la provenance est déjà portée par sourceId / sourceUrl.
        type: "",
        source: GOOGLE_TASKS_SOURCE,
        comments: task.notes,
        sourceId: gtaskSourceId(task.listId, task.id),
        sourceUrl: task.sourceUrl,
        tasksAccount: account,
        status: "active"
      })));
      const doneStatus = resolveStatusCode("Done");
      const patches = {};
      const patchOf = (id) => patches[id] = patches[id] || { id };
      plan.backlogUpdates.forEach((u) => {
        patchOf(u.actionId).statusCode = u.done ? doneStatus : notStarted;
      });
      plan.urlUpdates.forEach((u) => {
        patchOf(u.actionId).sourceUrl = u.sourceUrl;
      });
      plan.linkUpdates.forEach((u) => {
        const p = patchOf(u.actionId);
        p.sourceId = u.sourceId;
        p.tasksAccount = account;
      });
      plan.accountUpdates.forEach((id) => {
        patchOf(id).tasksAccount = account;
      });
      plan.duplicates.forEach((id) => {
        patchOf(id).status = "deleted";
      });
      repo.updateMany(Object.keys(patches).map((id) => patches[id]));
      const recurring = createNextOccurrences(plan.backlogUpdates.filter((u) => u.done).map((u) => u.actionId));
      plan.googleUpdates.forEach((u) => {
        const patch = u.done ? { status: "completed" } : { status: "needsAction", completed: null };
        Tasks.Tasks.patch(patch, u.listId, u.taskId);
      });
      return {
        lists: countLists_(tasks),
        created: plan.toCreate.length,
        closedInBacklog: plan.backlogUpdates.filter((u) => u.done).length,
        reopenedInBacklog: plan.backlogUpdates.filter((u) => !u.done).length,
        closedInGoogle: plan.googleUpdates.filter((u) => u.done).length,
        reopenedInGoogle: plan.googleUpdates.filter((u) => !u.done).length,
        linked: plan.linkUpdates.length,
        duplicatesRemoved: plan.duplicates.length,
        nextOccurrences: recurring.length
      };
    } finally {
      lock.releaseLock();
    }
  }
  function syncGoogleTasksTrigger() {
    Logger_.runTrigger(getConfig().dataSpreadsheetId, "backlog.syncGoogleTasks", Session.getEffectiveUser().getEmail(), () => {
      syncGoogleTasks();
    });
  }
  function isAutoSyncEnabled() {
    return ScriptApp.getProjectTriggers().some((t) => t.getHandlerFunction() === TRIGGER_HANDLER);
  }
  function setAutoSync(enabled) {
    ScriptApp.getProjectTriggers().filter((t) => t.getHandlerFunction() === TRIGGER_HANDLER).forEach((t) => ScriptApp.deleteTrigger(t));
    if (enabled) ScriptApp.newTrigger(TRIGGER_HANDLER).timeBased().everyMinutes(AUTO_SYNC_MINUTES).create();
    return isAutoSyncEnabled();
  }

  // src/ui/index.html
  var ui_default = `<base target="_top">
<style>/*__CSS__*/</style>

<header>
  <div class="logo-area">
    <h1><svg class="logo-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"></rect><path d="M8 7v7"></path><path d="M12 7v4"></path><path d="M16 7v9"></path></svg><span>MyAssistant-Backlog</span></h1>
  </div>

  <div class="filters-area">
    <!-- Deux entit\xE9s distinctes, deux jeux de filtres : \`display:contents\`
         sur les conteneurs pour qu'ils restent transparents au flex parent. -->
    <div class="mode-switch">
      <button id="btnModeActions" class="active" onclick="switchMode('actions')" data-i18n="mode.actions"></button>
      <button id="btnModeDecisions" onclick="switchMode('decisions')" data-i18n="mode.decisions"></button>
    </div>

    <div id="actionsFilters" class="mode-pane">
      <div class="search-box">
        <span class="search-icon">\u2315</span>
        <input type="text" id="filterSearch" class="search-input" data-i18n-placeholder="filter.searchPlaceholder" oninput="applyFilters()">
      </div>
      <div class="filter-anchor">
        <button type="button" class="btn-filter" onclick="toggleFilterPanel('actionsFilterPanel', event)">
          <span class="filter-icon">\u2630</span><span data-i18n="filter.button"></span><span class="filter-count" id="actionsFilterCount"></span>
        </button>
        <div class="filter-panel" id="actionsFilterPanel">
          <div class="filter-panel-head">
            <span data-i18n="filter.button"></span>
            <button type="button" class="link-btn" onclick="clearFilters('actions')" data-i18n="filter.clear"></button>
          </div>
          <div class="filter-section">
            <div class="filter-section-title"><span data-i18n="filter.projects"></span><span class="filter-summary" id="projectBtnLabel"></span></div>
            <div class="filter-list" id="projectMenu"></div>
          </div>
          <div class="filter-section">
            <div class="filter-section-title"><span data-i18n="filter.statuses"></span><span class="filter-summary" id="statusBtnLabel"></span></div>
            <div class="filter-list" id="statusMenu"></div>
          </div>
          <div class="filter-section">
            <div class="filter-section-title"><span data-i18n="filter.labels"></span><span class="filter-summary" id="labelBtnLabel"></span></div>
            <div class="filter-list" id="labelMenu"></div>
          </div>
          <div class="filter-section">
            <div class="filter-section-title"><span data-i18n="filter.priority"></span><span class="filter-summary" id="priorityBtnLabel"></span></div>
            <div class="filter-list" id="priorityMenu"></div>
          </div>
          <div class="filter-section">
            <div class="filter-section-title"><span data-i18n="filter.frequency"></span><span class="filter-summary" id="frequencyBtnLabel"></span></div>
            <div class="filter-list" id="frequencyMenu"></div>
          </div>
          <div class="filter-section">
            <div class="filter-section-title"><span data-i18n="filter.nature"></span><span class="filter-summary" id="typeBtnLabel"></span></div>
            <div class="filter-list" id="typeMenu"></div>
          </div>
        </div>
      </div>

      <select id="sortSelect" class="sort-select" onchange="onSortChange()" data-i18n-title="sort.title">
        <option value="priority" data-i18n="sort.priority"></option>
        <option value="due" data-i18n="sort.due"></option>
        <option value="sheet" data-i18n="sort.sheet"></option>
      </select>

      <div class="view-toggle">
        <button id="btnKanbanView" class="active" onclick="switchView('kanban')">Kanban</button>
        <button id="btnTableView" onclick="switchView('table')" data-i18n="view.table"></button>
      </div>

      <button class="btn-primary" onclick="openModalForCreate()" data-i18n="action.newAction"></button>
    </div>

    <div id="decisionsFilters" class="mode-pane" style="display:none;">
      <div class="search-box">
        <span class="search-icon">\u2315</span>
        <input type="text" id="decFilterSearch" class="search-input" data-i18n-placeholder="filter.decSearchPlaceholder" oninput="applyDecisionFilters()">
      </div>
      <div class="filter-anchor">
        <button type="button" class="btn-filter" onclick="toggleFilterPanel('decisionsFilterPanel', event)">
          <span class="filter-icon">\u2630</span><span data-i18n="filter.button"></span><span class="filter-count" id="decisionsFilterCount"></span>
        </button>
        <div class="filter-panel" id="decisionsFilterPanel">
          <div class="filter-panel-head">
            <span data-i18n="filter.button"></span>
            <button type="button" class="link-btn" onclick="clearFilters('decisions')" data-i18n="filter.clear"></button>
          </div>
          <div class="filter-section">
            <div class="filter-section-title"><span data-i18n="filter.projects"></span><span class="filter-summary" id="decProjectBtnLabel"></span></div>
            <div class="filter-list" id="decProjectMenu"></div>
          </div>
          <div class="filter-section">
            <div class="filter-section-title"><span data-i18n="filter.statuses"></span><span class="filter-summary" id="decStatusBtnLabel"></span></div>
            <div class="filter-list" id="decStatusMenu"></div>
          </div>
        </div>
      </div>

      <button class="btn-primary" onclick="openDecisionModalForCreate()" data-i18n="decision.new"></button>
    </div>
    <div class="lang-switch" id="lang-switch">
      <button type="button" class="lang-btn" data-lang="fr">FR</button>
      <button type="button" class="lang-btn" data-lang="en">EN</button>
    </div>
    <a id="adminLink" class="btn-icon admin-link" href="#" target="_top" data-i18n-title="admin.tooltip" hidden>\u{1F465}</a>
    <button type="button" class="btn-icon" onclick="openSettingsModal()" data-i18n-title="settings.tooltip">\u2699\uFE0F</button>
    <span id="userBadge" class="user-badge" hidden></span>
  </div>
</header>

<main>
  <div id="loadingOverlay" class="loading-overlay" role="status">
    <div class="spinner"></div>
    <span data-i18n="toast.loadingData"></span>
  </div>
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
    <div class="table-container">
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th data-i18n="table.objet"></th>
            <th data-i18n="table.decision"></th>
            <th data-i18n="table.project"></th>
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
  <div class="modal modal-wide">
    <div class="modal-header">
      <div>
        <h3 id="modalTitle" data-i18n="modal.newActionTitle"></h3>
        <a id="actionSourceLink" class="source-link-row" target="_blank" rel="noopener" style="display:none"></a>
      </div>
      <button type="button" class="modal-close" onclick="closeModal()">&times;</button>
    </div>
    <div id="actionForm" class="modal-body">
      <input type="hidden" id="editActionId" value="">

      <div class="form-group">
        <label for="inputDescription" data-i18n="form.description"></label>
        <textarea id="inputDescription" rows="3" maxlength="2000" required data-i18n-placeholder="placeholder.description"></textarea>
      </div>

      <div class="form-group">
        <label data-i18n="form.project"></label>
        <input type="hidden" id="inputProject">
        <div id="inputProjectPicker" class="chip-picker"></div>
      </div>

      <div class="form-group">
        <label data-i18n="form.labels"></label>
        <div id="inputLabelsPicker" class="chip-picker"></div>
      </div>

      <div class="form-row form-row-3">
        <div class="form-group">
          <label data-i18n="form.owner"></label>
          <div id="inputOwnerPicker" class="chip-picker owner-picker"></div>
        </div>
        <div class="form-group">
          <label for="inputDueDate" data-i18n="form.dueDate"></label>
          <input type="date" id="inputDueDate">
        </div>
        <div class="form-group">
          <label for="inputPriority" data-i18n="form.priority"></label>
          <select id="inputPriority">
            <option value="P0">P0</option>
            <option value="P1">P1</option>
            <option value="P2" selected>P2</option>
            <option value="P3">P3</option>
          </select>
        </div>
      </div>

      <div class="form-row form-row-3">
        <div class="form-group">
          <label for="inputStatus" data-i18n="form.status"></label>
          <select id="inputStatus">
            <option value="Not started" data-i18n="status.notStarted">Not started</option>
            <option value="In progress" data-i18n="status.inProgress">In progress</option>
            <option value="Waiting" data-i18n="status.waiting">Waiting</option>
            <option value="Blocked" data-i18n="status.blocked">Blocked</option>
            <option value="Done" data-i18n="status.done">Done</option>
          </select>
        </div>
        <div class="form-group">
          <label for="inputFrequency" data-i18n="form.frequency"></label>
          <select id="inputFrequency"></select>
        </div>
        <div class="form-group">
          <label data-i18n="form.nature"></label>
          <div id="inputTypePicker" class="chip-picker"></div>
        </div>
      </div>

      <div class="form-group" id="planningTaskGroup" style="display:none;">
        <label for="inputPlanningTask" data-i18n="form.planningTask"></label>
        <select id="inputPlanningTask"></select>
      </div>

      <div class="form-group">
        <label><span data-i18n="form.links"></span> <span id="linksCount"></span></label>
        <div id="linksGrid" class="links-grid"></div>
        <div id="linkAddForm" class="link-add-form" hidden>
          <input type="url" id="inputLinkUrl" data-i18n-placeholder="links.urlPlaceholder" onkeydown="onLinkAddKey(event)">
          <input type="text" id="inputLinkTitle" data-i18n-placeholder="links.titlePlaceholder" onkeydown="onLinkAddKey(event)">
          <button type="button" class="btn-primary" onclick="addLinkFromForm()" data-i18n="links.addButton"></button>
        </div>
      </div>

      <div class="form-group">
        <label for="inputComments" data-i18n="form.notes"></label>
        <textarea id="inputComments" rows="4" data-i18n-placeholder="placeholder.notes"></textarea>
      </div>
    </div>
    <div class="modal-footer">
      <button type="button" class="btn-danger" id="btnDeleteAction" onclick="handleDeleteFromModal()" data-i18n="action.delete" style="display:none;"></button>
      <button type="button" class="btn-secondary" onclick="closeModal()" data-i18n="action.cancel"></button>
      <button type="button" class="btn-primary" id="btnSubmitForm" onclick="handleFormSubmit()" data-i18n="action.save"></button>
    </div>
  </div>
</div>

<!-- D\xE9cision : cr\xE9ation d'un candidat, \xE9dition tant qu'il l'est, et
     consultation fig\xE9e ensuite. Le formulaire passe en lecture seule d\xE8s
     que la d\xE9cision est confirm\xE9e (D-014) \u2014 le serveur refuse de toute
     fa\xE7on, mais griser les champs vaut mieux qu'une erreur apr\xE8s coup. -->
<div class="modal-overlay" id="decisionModal">
  <div class="modal modal-wide">
    <div class="modal-header">
      <h3 id="decisionModalTitle" data-i18n="decision.newTitle"></h3>
      <button type="button" class="modal-close" onclick="closeDecisionModal()">&times;</button>
    </div>
    <div id="decisionForm" class="modal-body">
      <input type="hidden" id="editDecisionId" value="">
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

      <div class="form-group">
        <label data-i18n="form.projetPrincipal"></label>
        <input type="hidden" id="inputProjetPrincipal">
        <div id="inputProjetPrincipalPicker" class="chip-picker"></div>
      </div>

      <div class="form-group">
        <label for="inputDecideurs" data-i18n="form.decideurs"></label>
        <input type="text" id="inputDecideurs" data-i18n-placeholder="placeholder.decideurs">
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
          <select id="inputConfidentiality">
            <option value="restricted">restricted</option>
            <option value="normal">normal</option>
          </select>
        </div>
      </div>

      <div class="modal-footer">
        <button type="button" class="btn-secondary" onclick="closeDecisionModal()" data-i18n="action.cancel"></button>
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
      <strong data-i18n="gtasks.title"></strong>
      <p class="settings-hint" data-i18n="gtasks.desc"></p>
      <button type="button" onclick="handleSyncGoogleTasks()" data-i18n="gtasks.run"></button>
      <label style="display:block; margin-top:6px;">
        <input type="checkbox" id="gtasksAuto" onchange="handleToggleTasksAutoSync()"> <span data-i18n="gtasks.auto"></span>
      </label>
      <div id="gtasksReport" class="setup-report"></div>
    </div>
    <div class="settings-install-row">
      <strong data-i18n="owners.title"></strong>
      <p class="settings-hint" data-i18n="owners.desc"></p>
      <button type="button" onclick="handleResolveOwnerEmails()" data-i18n="owners.run"></button>
      <div id="ownersReport" class="setup-report"></div>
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
  flex-shrink: 0;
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

.search-input { height: 34px; width: 150px; }

/* \xC9crans \xE9troits (~14") : header/.filters-area passent d\xE9j\xE0 \xE0 la ligne
   (flex-wrap ci-dessus) \u2014 on r\xE9duit juste la recherche pour limiter le
   nombre de retours \xE0 la ligne n\xE9cessaires. */
@media (max-width: 900px) {
  .search-input { width: 110px; }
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

.prio-P0 {
  border-left-color: #7f1d1d;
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

.settings-install-row {
  margin-bottom: 14px;
  padding: 10px 12px;
  background: #f8fafc;
  border: 1px solid var(--border-color);
  border-radius: 6px;
}
.settings-install-row strong { display: block; font-size: 0.85rem; margin-bottom: 3px; }

.settings-hint {
  color: var(--text-muted);
  font-size: 0.75rem;
  margin: 0 0 8px;
}

.setup-report { margin-top: 8px; font-size: 0.78rem; }
.setup-report ul { margin: 4px 0 0; padding-left: 18px; }
.setup-report .ok { color: #15803d; }
.setup-report .ko { color: #b91c1c; }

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

.form-group textarea {
  resize: vertical;
  min-height: 80px;
  line-height: 1.45;
  font-family: inherit;
}

.form-group {
  margin-bottom: 10px;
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

/* ----------------------------------------------------------------------
   D\xE9cisions (\xA77, D-014). \`display: contents\` sur les conteneurs de mode :
   ils groupent les filtres sans s'interposer dans le flex de .filters-area,
   qui continue donc d'aligner les .filter-group comme avant.
   ---------------------------------------------------------------------- */
.mode-pane { display: contents; }
.mode-pane[style*="none"] { display: none !important; }

.mode-switch { display: flex; gap: 4px; margin-right: 12px; }
.mode-switch button {
  padding: 6px 14px; border: 1px solid #d1d5db; background: #fff;
  border-radius: 6px; cursor: pointer; font-size: 0.85rem;
}
.mode-switch button.active { background: #1f2937; color: #fff; border-color: #1f2937; }

/* Statuts de d\xE9cision : couleurs porteuses de sens, pas d\xE9coratives \u2014
   \`superseded\` et \`revoked\` doivent se distinguer d'un coup d'oeil d'une
   d\xE9cision en vigueur. */
.dec-candidate { background: #eff6ff; color: #1d4ed8; }
.dec-confirmed { background: #ecfdf5; color: #047857; }
.dec-superseded { background: #f3f4f6; color: #6b7280; text-decoration: line-through; }
.dec-revoked { background: #fef2f2; color: #b91c1c; text-decoration: line-through; }

.frozen-banner {
  margin: 0 20px 12px; padding: 8px 12px; border-radius: 6px;
  background: #f3f4f6; color: #374151; font-size: 0.8rem; border-left: 3px solid #9ca3af;
}

.source-link {
  text-decoration: none;
  margin-left: 4px;
}

.source-link-row {
  display: inline-block;
  margin-bottom: 8px;
  font-size: 0.8rem;
  color: #2563eb;
}

/* ----------------------------------------------------------------------
   Formulaires d'\xE9dition (actions, d\xE9cisions) : une seule apparence pour
   tous les champs, textes longs compris.
   ---------------------------------------------------------------------- */
.modal.modal-wide {
  max-width: 760px;
  padding: 0;
  display: flex;
  flex-direction: column;
  max-height: calc(100vh - 40px);
  border-radius: 12px;
}

.modal-wide .modal-header {
  padding: 18px 22px 12px;
  margin: 0;
  border-bottom: 1px solid #eef0f3;
  align-items: flex-start;
}

.modal-wide .modal-header h3 {
  font-size: 1.05rem;
}

.modal-close {
  border: none;
  background: none;
  cursor: pointer;
  font-size: 1.4rem;
  line-height: 1;
  color: var(--text-muted);
  padding: 2px 6px;
}
.modal-close:hover { color: var(--text-main); }

.modal-body {
  padding: 16px 22px;
  overflow-y: auto;
}

.modal-wide > .modal-footer {
  margin: 0;
  padding: 12px 22px;
  border-top: 1px solid #eef0f3;
  background: #fafbfc;
  border-radius: 0 0 12px 12px;
}

.modal-body .form-group {
  margin-bottom: 14px;
}

.modal-body .form-group > label {
  font-size: 0.68rem;
  letter-spacing: 0.03em;
  margin-bottom: 5px;
}

.modal-body input[type="text"],
.modal-body input[type="date"],
.modal-body select,
.modal-body textarea {
  width: 100%;
  padding: 8px 10px;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  background: #fff;
  color: var(--text-main);
  font-size: 0.875rem;
  font-family: inherit;
  line-height: 1.4;
  outline: none;
  transition: border-color 0.15s, box-shadow 0.15s;
}

.modal-body input[type="text"],
.modal-body input[type="date"],
.modal-body select {
  height: 38px;
}

.modal-body textarea {
  min-height: 0;
  resize: vertical;
}

.modal-body input[type="text"]:focus,
.modal-body input[type="date"]:focus,
.modal-body select:focus,
.modal-body textarea:focus {
  border-color: var(--primary-color);
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15);
}

.modal-body input:disabled,
.modal-body select:disabled,
.modal-body textarea:disabled {
  background: #f3f4f6;
  color: var(--text-muted);
}

.form-row.form-row-3 {
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}

@media (max-width: 640px) {
  .form-row, .form-row.form-row-3 { grid-template-columns: 1fr; }
}

.btn-secondary {
  background: #fff;
  border: 1px solid var(--border-color);
  height: 34px;
  cursor: pointer;
  font-weight: 500;
}
.btn-secondary:hover { background: #f3f4f6; }

.source-link-row {
  display: inline-block;
  margin-top: 4px;
  font-size: 0.8rem;
  color: var(--primary-color);
  text-decoration: none;
}
.source-link-row:hover { text-decoration: underline; }

/* Pastilles de labels Gmail : couleur d'origine du label quand il en a une. */
.chip {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  max-width: 100%;
  padding: 3px 10px;
  border-radius: 999px;
  border: 1px solid #e5e7eb;
  background: #f3f4f6;
  color: #374151;
  font-size: 0.78rem;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.chip-sm {
  padding: 1px 7px;
  font-size: 0.68rem;
}

.chip-project {
  font-weight: 700;
}

.chip-picker {
  position: relative;
}

.chip-picker .tag-input {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  min-height: 38px;
  padding: 4px 8px;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  background: #fff;
  cursor: text;
  transition: border-color 0.15s, box-shadow 0.15s;
}

.chip-picker .tag-input:focus-within {
  border-color: var(--primary-color);
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15);
}

.chip-picker .tag-selected {
  display: contents;
}

.modal-body .chip-picker input.tag-typed {
  flex: 1;
  min-width: 140px;
  width: auto;
  height: 28px;
  padding: 0 2px;
  border: none;
  box-shadow: none;
  background: transparent;
}

.chip-picker .chip-remove {
  border: none;
  background: transparent;
  color: inherit;
  cursor: pointer;
  font-size: 0.95rem;
  line-height: 1;
  padding: 0 0 0 4px;
  height: auto;
  opacity: 0.75;
}
.chip-picker .chip-remove:hover { opacity: 1; }

.chip-picker .chip.outside {
  border-style: dashed;
  background: #fff;
}

.chip-picker .tag-suggest {
  display: none;
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  right: 0;
  z-index: 30;
  max-height: 260px;
  overflow-y: auto;
  padding: 4px;
  background: #fff;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.12);
}

.chip-picker .tag-option {
  padding: 5px 8px;
  border-radius: 6px;
  cursor: pointer;
}
.chip-picker .tag-option:hover,
.chip-picker .tag-option.active {
  background: #eef2ff;
}

.chip-picker .tag-empty {
  padding: 6px 8px;
  font-size: 0.8rem;
  color: var(--text-muted);
}

.chip-picker.disabled .tag-input {
  background: #f3f4f6;
  cursor: default;
}

.chip-notice:empty { display: none; }
.chip-notice { margin-top: 4px; }

.chip-empty {
  font-size: 0.8rem;
  color: var(--text-muted);
}
.chip-empty.error {
  display: block;
  width: 100%;
  margin-top: 4px;
  padding: 6px 8px;
  border-radius: 6px;
  background: #fef2f2;
  color: #b91c1c;
}

.chip-account {
  margin-top: 6px;
  padding: 0 4px;
  font-size: 0.72rem;
  color: var(--text-muted);
}

/* Owner : suggestions de l'annuaire sous le champ (\xAB @\u2026 \xBB). */
.owner-picker .tag-option {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
}

.owner-picker .owner-email {
  color: var(--text-muted);
  font-size: 0.75rem;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.owner-picker .tag-empty.error {
  color: #b91c1c;
}

.owner-picker .tag-suggest {
  right: auto;
  min-width: 100%;
  width: max-content;
  max-width: 420px;
}

/* Porteurs : chip \xAB personne \xBB, comme dans Google Sheets / Docs. */
.chip.person-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 8px 2px 2px;
  background: #e8f0fe;
  border-color: #d2e3fc;
  color: #174ea6;
  border-radius: 999px;
}

.chip.person-chip.no-email {
  background: #f1f3f4;
  border-color: #e0e0e0;
  color: var(--text-main);
}

.person-avatar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #1a73e8;
  color: #fff;
  font-size: 0.7rem;
  font-weight: 600;
}

.person-chip.no-email .person-avatar {
  background: #9aa0a6;
}

.person-inline {
  white-space: nowrap;
}

/* ===========================================================================
   Th\xE8me \xAB Trello \xBB : fond de tableau color\xE9, en-t\xEAte translucide, colonnes
   grises arrondies, cartes blanches plates, un seul bouton Filtres.
   =========================================================================== */
:root {
  --trello-text: #172b4d;
  --trello-subtle: #44546f;
  --trello-list: #f1f2f4;
  --trello-blue: #0c66e4;
  --text-main: #172b4d;
  --text-muted: #626f86;
  --primary-color: #0c66e4;
  --primary-hover: #0055cc;
}

* {
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Roboto", "Noto Sans", "Ubuntu", "Droid Sans", "Helvetica Neue", sans-serif;
}

body {
  background: linear-gradient(135deg, #0c66e4 0%, #5e4db2 100%);
  color: var(--trello-text);
  font-size: 14px;
}

header {
  background: rgba(0, 0, 0, 0.32);
  border-bottom: none;
  padding: 8px 16px;
  backdrop-filter: blur(6px);
  /* Le flou cr\xE9e un contexte d'empilement : sans z-index, le panneau Filtres passerait sous le tableau. */
  position: relative;
  z-index: 50;
}

.logo-area h1 {
  color: #fff;
  font-size: 18px;
  font-weight: 700;
  letter-spacing: -0.01em;
}

.filters-area {
  align-items: center;
  gap: 6px;
}

.mode-pane {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

header button,
header .view-toggle {
  height: 32px;
}

.mode-switch button,
.view-toggle button,
.btn-filter,
.btn-icon,
.lang-btn {
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
  border: none;
  font-weight: 500;
  cursor: pointer;
}

.mode-switch button:hover,
.view-toggle button:hover,
.btn-filter:hover,
.btn-icon:hover,
.lang-btn:hover {
  background: rgba(255, 255, 255, 0.32);
}

.mode-switch button.active,
.view-toggle button.active,
.lang-btn.active {
  background: #fff;
  color: var(--trello-text);
  font-weight: 600;
}

.view-toggle,
.lang-switch {
  border: none;
  border-radius: 4px;
  gap: 2px;
  background: transparent;
}

.lang-switch { height: 32px; border-radius: 4px; }

.view-toggle button { border-radius: 4px; }

.btn-primary {
  background: #fff;
  color: var(--trello-text);
  border-radius: 4px;
  height: 32px;
  padding: 0 12px;
}

.btn-primary:hover { background: #dcdfe4; }

/* Recherche unique, toujours visible. */
.search-box {
  position: relative;
  display: flex;
  align-items: center;
}

.search-icon {
  position: absolute;
  left: 9px;
  color: rgba(255, 255, 255, 0.8);
  font-size: 15px;
  pointer-events: none;
}

.search-box .search-input {
  height: 32px;
  width: 220px;
  padding-left: 28px;
  background: rgba(255, 255, 255, 0.2);
  border: 1px solid rgba(255, 255, 255, 0.35);
  border-radius: 4px;
  color: #fff;
  font-size: 14px;
  transition: background 0.15s, width 0.15s;
}

.search-box .search-input::placeholder { color: rgba(255, 255, 255, 0.8); }

.search-box .search-input:focus {
  background: #fff;
  color: var(--trello-text);
  width: 280px;
  border-color: #fff;
}

.search-box:focus-within .search-icon { color: var(--trello-subtle); }

@media (max-width: 900px) {
  .search-box .search-input, .search-box .search-input:focus { width: 150px; }
}

/* Bouton et panneau \xAB Filtres \xBB. */
.filter-anchor { position: relative; }

.btn-filter {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0 10px;
  border-radius: 4px;
}

.btn-filter.active { background: #fff; color: var(--trello-text); }

.filter-count {
  display: none;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 9px;
  background: var(--trello-blue);
  color: #fff;
  font-size: 11px;
  font-weight: 700;
}

.filter-panel {
  display: none;
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  z-index: 1000;
  width: 320px;
  max-height: 70vh;
  overflow-y: auto;
  padding: 12px;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 8px 12px #091e4226, 0 0 1px #091e424f;
  color: var(--trello-text);
}

.filter-panel.show { display: block; }

.filter-panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-weight: 600;
  font-size: 14px;
  color: var(--trello-subtle);
  padding-bottom: 8px;
  margin-bottom: 4px;
  border-bottom: 1px solid #dcdfe4;
}

.link-btn {
  background: none;
  border: none;
  color: var(--trello-blue);
  font-size: 12px;
  cursor: pointer;
  padding: 2px 4px;
  height: auto;
}

.link-btn:hover { text-decoration: underline; }

.filter-section { padding: 8px 0 4px; }

.filter-section-title {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  font-weight: 600;
  color: var(--trello-subtle);
  margin-bottom: 4px;
}

.filter-summary { font-weight: 400; color: var(--text-muted); }

.filter-list {
  display: flex;
  flex-direction: column;
  max-height: 180px;
  overflow-y: auto;
}

.filter-list .dropdown-item {
  font-size: 14px;
  padding: 4px 6px;
  color: var(--trello-text);
}

/* Colonnes. */
main { padding: 12px 12px 0; }

.kanban-board {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  overflow-x: auto;
  padding-bottom: 12px;
}

.kanban-col {
  flex: 0 0 272px;
  max-height: 100%;
  height: auto;
  background: var(--trello-list);
  border-radius: 12px;
  padding: 8px 8px 4px;
  box-shadow: 0 1px 1px #091e4240, 0 0 1px #091e424f;
}

.kanban-col.drag-over {
  background: #e9f2ff;
  border: none;
  box-shadow: 0 0 0 2px var(--trello-blue);
}

.kanban-col-header {
  font-size: 14px;
  font-weight: 600;
  color: var(--trello-text);
  padding: 4px 8px 8px;
  margin: 0;
}

.kanban-col-count {
  background: transparent;
  color: var(--trello-subtle);
  font-weight: 400;
  font-size: 12px;
}

.kanban-cards {
  gap: 8px;
  padding: 0 0 4px;
}

/* Cartes. */
.card {
  border-left: none;
  border-radius: 8px;
  padding: 8px 12px 6px;
  box-shadow: 0 1px 1px #091e4240, 0 0 1px #091e424f;
  cursor: pointer;
  outline: 2px solid transparent;
  transition: outline-color 0.1s;
}

.card:hover {
  transform: none;
  box-shadow: 0 1px 1px #091e4240, 0 0 1px #091e424f;
  outline-color: var(--trello-blue);
}

.card-labels {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-bottom: 6px;
  padding-right: 22px;
}

.card-labels .chip {
  border-radius: 4px;
  font-size: 12px;
  font-weight: 500;
  line-height: 16px;
  padding: 0 8px;
  min-height: 16px;
}

.card-title {
  font-size: 14px;
  font-weight: 400;
  line-height: 20px;
  margin: 0 0 4px;
  color: var(--trello-text);
  padding-right: 18px;
}

.card-footer {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 6px;
}

.card-badges {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px 8px;
  min-height: 22px;
  font-size: 12px;
  color: var(--trello-subtle);
}

.badge-item {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 1px 4px;
  border-radius: 3px;
  line-height: 18px;
}

.badge-item.due-late { background: #c9372c; color: #fff; }
.badge-item.due-soon { background: #f5cd47; color: var(--trello-text); }
.badge-item.due-done { background: #1f845a; color: #fff; }
.badge-item.prio-high { color: #c9372c; font-weight: 600; }

.card-badges .source-link { text-decoration: none; font-size: 12px; }

.card-members {
  display: flex;
  flex-shrink: 0;
}

.member {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  margin-left: -4px;
  border-radius: 50%;
  border: 2px solid #fff;
  background: var(--trello-blue);
  color: #fff;
  font-size: 10px;
  font-weight: 700;
}

.member.no-email { background: #8590a2; }

.btn-edit-card {
  top: 6px;
  right: 6px;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: #f1f2f4;
  color: var(--trello-subtle);
  font-size: 13px;
  opacity: 0;
  padding: 0;
}

.card:hover .btn-edit-card { opacity: 1; }
.btn-edit-card:hover { background: #dcdfe4; }

/* Supprimer \xE0 gauche du pied de la modale, loin d'Enregistrer. */
.btn-danger {
  margin-right: auto;
  padding: 8px 14px;
  border: 1px solid #f87168;
  border-radius: 6px;
  background: #fff;
  color: #ae2e24;
  font-weight: 600;
  cursor: pointer;
}
.btn-danger:hover { background: #ffeceb; }

/* Vue tableau sur le fond color\xE9. */
.table-container { border: none; border-radius: 12px; }
th { color: var(--trello-subtle); font-size: 12px; text-transform: uppercase; letter-spacing: 0.02em; }
td { color: var(--trello-text); }

/* Logo devant le titre, comme le planner. */
.logo-area h1 { display: inline-flex; align-items: center; gap: 8px; }
.logo-icon { width: 20px; height: 20px; flex-shrink: 0; }

/* Premier chargement sans liste en cache : voile et spinner sur le tableau. */
main { position: relative; }
.loading-overlay {
  position: absolute;
  inset: 0;
  display: none;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  color: #fff;
  font-size: 14px;
  font-weight: 500;
  z-index: 20;
}
.loading-overlay.visible { display: flex; }
.spinner {
  width: 32px;
  height: 32px;
  border: 3px solid rgba(255, 255, 255, 0.35);
  border-top-color: #fff;
  border-radius: 50%;
  animation: backlog-spin .8s linear infinite;
}
@keyframes backlog-spin { to { transform: rotate(360deg); } }

/* Liens de la carte : mini-vignettes cliquables sans ouvrir la carte. */
.card-links { display: flex; gap: 4px; margin-top: 8px; align-items: center; }
.mini-link {
  width: 44px; height: 30px; border-radius: 5px; border: 1px solid #e5e7eb;
  display: inline-flex; align-items: center; justify-content: center;
  font-size: 15px; text-decoration: none;
}
a.mini-link:hover { border-color: var(--primary-color); }
.mini-more { font-size: 11px; color: var(--text-muted); margin-left: 2px; }

/* Fiche : grille de vignettes, ajout par URL. */
.links-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px; }
.link-tile { position: relative; border: 1px solid #e5e7eb; border-radius: 10px; overflow: hidden; background: #fff; }
.link-tile:hover { box-shadow: 0 0 0 2px var(--primary-color); }
.link-tile > a { display: block; color: inherit; text-decoration: none; }
.link-thumb { position: relative; height: 70px; display: flex; align-items: center; justify-content: center; font-size: 28px; }
.link-tag { position: absolute; left: 8px; bottom: 6px; font-size: 10px; font-weight: 700; color: #fff; padding: 1px 6px; border-radius: 4px; }
.link-cap { display: block; padding: 7px 9px; min-width: 0; }
.link-cap b { display: block; font-size: 12.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.link-cap span { font-size: 11px; color: var(--text-muted); }
.link-cap .link-rename { width: 100%; font-size: 12.5px; padding: 2px 4px; }
.link-acts { position: absolute; top: 6px; right: 6px; display: none; gap: 4px; z-index: 1; }
.link-tile:hover .link-acts, .link-tile:focus-within .link-acts { display: flex; }
.link-acts button {
  width: 24px; height: 24px; border: none; border-radius: 6px; background: #fff; cursor: pointer;
  font-size: 12px; box-shadow: 0 1px 3px rgba(0, 0, 0, .25); padding: 0;
}
.link-add-tile {
  min-height: 110px; border: 2px dashed #cbd5e1; border-radius: 10px; background: none; cursor: pointer;
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px;
  color: var(--primary-color); font-weight: 600; font-size: 13px;
}
.link-add-tile:hover { border-color: var(--primary-color); }
.link-add-form { display: flex; gap: 8px; margin-top: 10px; padding: 10px; border: 1px solid #bfdbfe; background: #eff6ff; border-radius: 10px; flex-wrap: wrap; }
.link-add-form input { flex: 1 1 200px; min-width: 0; }
.link-add-form input#inputLinkTitle { flex: .7 1 140px; }

/* Tri des cartes : m\xEAme habillage que le bouton \xAB Filtres \xBB. */
.sort-select {
  height: 32px;
  padding: 0 8px;
  border: none;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
  font: inherit;
  font-weight: 500;
  cursor: pointer;
}
.sort-select:hover { background: rgba(255, 255, 255, 0.32); }
.sort-select option { color: var(--trello-text); background: #fff; }

/* Utilisateur connect\xE9, en haut \xE0 droite apr\xE8s les r\xE9glages : photo Google ou initiales. */
.user-badge {
  width: 32px; height: 32px; border-radius: 50%; flex-shrink: 0;
  display: inline-flex; align-items: center; justify-content: center;
  background: #0079bf; color: #fff; font-size: 12px; font-weight: 600;
  overflow: hidden; cursor: default; box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.7);
}
.user-badge[hidden] { display: none; }
.user-badge img { width: 100%; height: 100%; object-fit: cover; }
.admin-link { text-decoration: none; display: inline-flex; align-items: center; justify-content: center; }
.admin-link[hidden] { display: none; }
`;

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
    'filter.labels': 'Labels',
    'filter.priority': 'Priorit\xE9',
    'sort.title': 'Ordre des cartes',
    'sort.priority': '\u2195 Priorit\xE9, puis \xE9ch\xE9ance',
    'sort.due': '\u2195 \xC9ch\xE9ance, puis priorit\xE9',
    'sort.sheet': '\u2195 Ordre du Sheet',
    'filter.search': 'Recherche',
    'filter.button': 'Filtres',
    'filter.clear': 'Tout effacer',
    'filter.searchPlaceholder': 'Rechercher des cartes\u2026',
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
    'admin.tooltip': 'Administration : utilisateurs et membres des projets',
    'settings.title': 'R\xE9glages',
    'install.title': 'Installation',
    'install.desc': 'Cr\xE9e MyAssistant_Data, le seul classeur de backlog (onglets PROJECTS, ACTIONS, DECISIONS). Relan\xE7able sans risque : seuls les onglets manquants sont ajout\xE9s.',
    'install.run': 'Installer / mettre \xE0 jour',
    'install.done': 'MyAssistant_Data pr\xEAt et enregistr\xE9.',
    'install.alreadyDone': 'MyAssistant_Data d\xE9j\xE0 configur\xE9.',
    'gtasks.title': 'Google Tasks',
    'gtasks.desc': 'Importe tes t\xE2ches Google ouvertes comme actions, puis garde leur \xE9tat align\xE9 : terminer d\\'un c\xF4t\xE9 termine de l\\'autre. Une liste qui porte le nom d\\'un label Gmail range ses t\xE2ches dans ce projet.',
    'gtasks.run': 'Synchroniser maintenant',
    'owners.title': 'Porteurs sans email',
    'owners.desc': 'Cherche dans l\\'annuaire les porteurs saisis \xE0 la main (nom seul) et enregistre leur email quand une seule personne correspond, pour les relances et notifications. Les noms ambigus restent tels quels.',
    'owners.run': 'Retrouver les emails',
    'owners.done': '{found} nom(s) retrouv\xE9(s) sur {names}, {actions} action(s) mise(s) \xE0 jour.',
    'owners.unresolved': ' Non trouv\xE9s : {list}.',
    'form.file': 'Fichier',
    'form.links': 'Liens',
    'links.add': 'Ajouter un lien',
    'links.urlPlaceholder': 'Colle une URL (Drive, Docs, SharePoint, web\u2026)',
    'links.titlePlaceholder': 'Titre (optionnel)',
    'links.addButton': 'Ajouter',
    'links.rename': 'Renommer',
    'links.remove': 'Retirer',
    'links.invalid': 'Colle une adresse qui commence par http:// ou https://',
    'links.more': '{n} autre(s) lien(s)',
    'links.noUrl': 'Nom de fichier, sans lien',
    'form.planningTask': 'T\xE2che planning',
    'planning.none': '\u2014 Aucune \u2014',
    'planning.loading': 'Chargement des plannings\u2026',
    'planning.unreadable': '(illisible)',
    'tooltip.planningTask': 'T\xE2che planning reli\xE9e',
    'gtasks.auto': 'Synchroniser automatiquement toutes les 15 minutes',
    'gtasks.done': '{created} t\xE2che(s) import\xE9e(s), {closedInBacklog} action(s) termin\xE9e(s) et {reopenedInBacklog} rouverte(s) ici, {closedInGoogle} t\xE2che(s) termin\xE9e(s) et {reopenedInGoogle} rouverte(s) dans Google ({lists} liste(s) lue(s)).',
    'gtasks.linked': ' {linked} action(s) reconnue(s) par leur \xAB Task ID \xBB, {duplicatesRemoved} doublon(s) supprim\xE9(s).',
    'gtasks.next': ' {nextOccurrences} occurrence(s) suivante(s) cr\xE9\xE9e(s) pour des actions r\xE9currentes.',
    'toast.nextOccurrence': 'Prochaine occurrence cr\xE9\xE9e pour le {date}',
    'gtasks.autoOn': 'Synchro automatique activ\xE9e.',
    'gtasks.autoOff': 'Synchro automatique d\xE9sactiv\xE9e.',
    'check.run': 'V\xE9rifier l\\'installation',
    'check.noData': 'MyAssistant_Data n\\'est pas configur\xE9 : clique sur \xAB Installer / mettre \xE0 jour \xBB.',
    'check.allOk': 'Tout est en place.',
    'check.ok': '{sheet} : OK ({rows} lignes)',
    'check.missing': '{sheet} : onglet manquant',
    'check.columns': '{sheet} : colonnes manquantes ({list})',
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
    'form.labels': 'Autres labels Gmail',
    'labels.none': 'Aucun label Gmail disponible.',
    'source.open': 'Ouvrir l\\'origine (mail, document ou t\xE2che Google)',
    'source.link': '\u{1F517} Ouvrir l\\'origine de cette t\xE2che',
    'source.tasksOf': 'Tasks de {name}',
    'source.account': 'T\xE2che Google de {email}',
    'form.owner': 'Porteur',
    'form.description': 'Description',
    'form.frequency': 'Fr\xE9quence',
    'form.nature': 'Nature',
    'form.dueDate': 'Date \xC9ch\xE9ance',
    'form.priority': 'Priorit\xE9',
    'form.status': 'Statut',
    'form.notes': 'Notes / Commentaires',
    'picker.search': 'Tape le nom d\\'un label Gmail\u2026',
    'picker.account': 'Labels du compte Gmail {email}',
    'picker.noMatch': 'Aucun label ne correspond.',
    'project.outsideGmail': '{name} (hors Gmail)',
    'placeholder.owner': 'Tape un nom : recherche dans l\\'annuaire',
    'owner.noEmail': 'Saisi en texte libre, pas dans l\\'annuaire',
    'owner.searching': 'Recherche dans l\\'annuaire\u2026',
    'owner.noMatch': 'Personne ne correspond.',
    'placeholder.description': "Description d\xE9taill\xE9e de l'action...",
    'picker.searchType': 'Email, Meeting\u2026 (Entr\xE9e ajoute une nouvelle valeur)',
    'placeholder.notes': 'Notes additionnelles ou d\xE9tails techniques...',
    'priority.p0': 'P0 \xB7 Critique',
    'priority.p1': 'P1 \xB7 Haute',
    'priority.p2': 'P2 \xB7 Moyenne',
    'priority.p3': 'P3 \xB7 Basse',
    'status.notStarted': 'Non commenc\xE9',
    'status.inProgress': 'En cours',
    'status.waiting': 'En attente',
    'status.blocked': 'Bloqu\xE9',
    'status.done': 'Termin\xE9',
    'tooltip.editAction': "\xC9diter l'action",
    'action.delete': 'Supprimer',
    'confirm.deleteAction': 'Supprimer l\\'action {id} \xAB {title} \xBB ?',
    'confirm.deleteActionGtask': '\\nSa t\xE2che Google Tasks sera supprim\xE9e aussi.',
    'toast.actionDeleted': 'Action {id} supprim\xE9e.',
    'toast.gtaskNotDeleted': 'Action {id} supprim\xE9e, mais pas sa t\xE2che Google Tasks.',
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
    'validation.required': 'Porteur et description sont obligatoires.',
    'common.loading': 'Chargement...',
    'common.saving': 'Enregistrement...',
    'common.error': 'Erreur : ',
    'mode.actions': 'Actions',
    'mode.decisions': 'D\xE9cisions',
    'filter.decSearchPlaceholder': 'Objet / d\xE9cision / motif...',
    'table.objet': 'Objet',
    'table.decision': 'D\xE9cision',
    'table.dateEffet': "Date d'effet",
    'decision.new': '+ D\xE9cision',
    'decision.newTitle': 'Nouvelle d\xE9cision (candidate)',
    'decision.editTitle': 'D\xE9cision {id}',
    'decision.confirm': 'Confirmer',
    'decision.revoke': 'R\xE9voquer',
    'decision.supersede': 'Remplacer',
    'decision.frozenBanner': 'D\xE9cision confirm\xE9e : son contenu est fig\xE9. Pour la corriger, cr\xE9ez une d\xE9cision qui la remplace.',
    'decision.confirmed': 'D\xE9cision {id} confirm\xE9e.',
    'decision.revoked': 'D\xE9cision {id} r\xE9voqu\xE9e.',
    'decision.saved': 'D\xE9cision {id} enregistr\xE9e.',
    'decision.supersedePrompt': 'La nouvelle d\xE9cision remplacera {id} une fois confirm\xE9e.',
    'decision.replaces': 'Remplace la d\xE9cision {id}.',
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
    'placeholder.objet': "Ex. Format d'\xE9change CATIA vers Capital",
    'placeholder.decision': 'Ex. Passer par STEP AP242',
    'placeholder.motif': 'Pourquoi cet arbitrage a \xE9t\xE9 rendu',
    'placeholder.alternatives': 'Ex. IGES, export natif',
    'placeholder.decideurs': 'Codes s\xE9par\xE9s par des virgules',
    'placeholder.date': 'AAAA-MM-JJ',
  },
  en: {
    'filter.projects': 'Projects',
    'filter.statuses': 'Statuses',
    'filter.frequency': 'Frequency',
    'filter.nature': 'Type',
    'filter.labels': 'Labels',
    'filter.priority': 'Priority',
    'sort.title': 'Card order',
    'sort.priority': '\u2195 Priority, then due date',
    'sort.due': '\u2195 Due date, then priority',
    'sort.sheet': '\u2195 Sheet order',
    'filter.search': 'Search',
    'filter.button': 'Filters',
    'filter.clear': 'Clear all',
    'filter.searchPlaceholder': 'Search cards\u2026',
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
    'admin.tooltip': 'Administration: users and project members',
    'settings.title': 'Settings',
    'install.title': 'Installation',
    'install.desc': 'Creates MyAssistant_Data, backlog\\'s only workbook (tabs PROJECTS, ACTIONS, DECISIONS). Safe to run again: only missing tabs are added.',
    'install.run': 'Install / update',
    'install.done': 'MyAssistant_Data ready and saved.',
    'install.alreadyDone': 'MyAssistant_Data already configured.',
    'gtasks.title': 'Google Tasks',
    'gtasks.desc': 'Imports your open Google tasks as actions, then keeps their state aligned: completing on one side completes on the other. A list named after a Gmail label files its tasks under that project.',
    'gtasks.run': 'Sync now',
    'owners.title': 'Owners without email',
    'owners.desc': 'Looks up hand-typed owners (name only) in the directory and stores their email when exactly one person matches, for reminders and notifications. Ambiguous names are left as they are.',
    'owners.run': 'Find emails',
    'owners.done': '{found} of {names} name(s) found, {actions} action(s) updated.',
    'owners.unresolved': ' Not found: {list}.',
    'form.file': 'File',
    'form.links': 'Links',
    'links.add': 'Add a link',
    'links.urlPlaceholder': 'Paste a URL (Drive, Docs, SharePoint, web\u2026)',
    'links.titlePlaceholder': 'Title (optional)',
    'links.addButton': 'Add',
    'links.rename': 'Rename',
    'links.remove': 'Remove',
    'links.invalid': 'Paste an address starting with http:// or https://',
    'links.more': '{n} more link(s)',
    'links.noUrl': 'File name, no link',
    'form.planningTask': 'Planning task',
    'planning.none': '\u2014 None \u2014',
    'planning.loading': 'Loading plannings\u2026',
    'planning.unreadable': '(unreadable)',
    'tooltip.planningTask': 'Linked planning task',
    'gtasks.auto': 'Sync automatically every 15 minutes',
    'gtasks.done': '{created} task(s) imported, {closedInBacklog} action(s) completed and {reopenedInBacklog} reopened here, {closedInGoogle} task(s) completed and {reopenedInGoogle} reopened in Google ({lists} list(s) read).',
    'gtasks.linked': ' {linked} action(s) matched by their "Task ID", {duplicatesRemoved} duplicate(s) removed.',
    'gtasks.next': ' {nextOccurrences} next occurrence(s) created for recurring actions.',
    'toast.nextOccurrence': 'Next occurrence created for {date}',
    'gtasks.autoOn': 'Automatic sync on.',
    'gtasks.autoOff': 'Automatic sync off.',
    'check.run': 'Check installation',
    'check.noData': 'MyAssistant_Data is not configured: click "Install / update".',
    'check.allOk': 'Everything is in place.',
    'check.ok': '{sheet}: OK ({rows} rows)',
    'check.missing': '{sheet}: tab missing',
    'check.columns': '{sheet}: missing columns ({list})',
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
    'form.labels': 'Other Gmail labels',
    'labels.none': 'No Gmail label available.',
    'source.open': 'Open the origin (email, document or Google task)',
    'source.link': '\u{1F517} Open where this task came from',
    'source.tasksOf': '{name}\\'s Tasks',
    'source.account': 'Google task of {email}',
    'form.owner': 'Owner',
    'form.description': 'Description',
    'form.frequency': 'Frequency',
    'form.nature': 'Type',
    'form.dueDate': 'Due date',
    'form.priority': 'Priority',
    'form.status': 'Status',
    'form.notes': 'Notes / Comments',
    'picker.search': 'Type a Gmail label name\u2026',
    'picker.account': 'Labels of Gmail account {email}',
    'picker.noMatch': 'No label matches.',
    'project.outsideGmail': '{name} (not in Gmail)',
    'placeholder.owner': 'Type a name to search the directory',
    'owner.noEmail': 'Typed as free text, not from the directory',
    'owner.searching': 'Searching the directory\u2026',
    'owner.noMatch': 'Nobody matches.',
    'placeholder.description': 'Detailed description of the action...',
    'picker.searchType': 'Email, Meeting\u2026 (Enter adds a new value)',
    'placeholder.notes': 'Additional notes or technical details...',
    'priority.p0': 'P0 \xB7 Critical',
    'priority.p1': 'P1 \xB7 High',
    'priority.p2': 'P2 \xB7 Medium',
    'priority.p3': 'P3 \xB7 Low',
    'status.notStarted': 'Not started',
    'status.inProgress': 'In progress',
    'status.waiting': 'Waiting',
    'status.blocked': 'Blocked',
    'status.done': 'Done',
    'tooltip.editAction': 'Edit action',
    'action.delete': 'Delete',
    'confirm.deleteAction': 'Delete action {id} "{title}"?',
    'confirm.deleteActionGtask': '\\nIts Google Tasks task will be deleted too.',
    'toast.actionDeleted': 'Action {id} deleted.',
    'toast.gtaskNotDeleted': 'Action {id} deleted, but not its Google Tasks task.',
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
    'validation.required': 'Owner and description are required.',
    'common.loading': 'Loading...',
    'common.saving': 'Saving...',
    'common.error': 'Error: ',
    'mode.actions': 'Actions',
    'mode.decisions': 'Decisions',
    'filter.decSearchPlaceholder': 'Subject / decision / rationale...',
    'table.objet': 'Subject',
    'table.decision': 'Decision',
    'table.dateEffet': 'Effective date',
    'decision.new': '+ Decision',
    'decision.newTitle': 'New decision (candidate)',
    'decision.editTitle': 'Decision {id}',
    'decision.confirm': 'Confirm',
    'decision.revoke': 'Revoke',
    'decision.supersede': 'Supersede',
    'decision.frozenBanner': 'Confirmed decision: its content is frozen. To correct it, create a decision that supersedes it.',
    'decision.confirmed': 'Decision {id} confirmed.',
    'decision.revoked': 'Decision {id} revoked.',
    'decision.saved': 'Decision {id} saved.',
    'decision.supersedePrompt': 'The new decision will supersede {id} once confirmed.',
    'decision.replaces': 'Supersedes decision {id}.',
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
    'placeholder.objet': 'e.g. CATIA to Capital exchange format',
    'placeholder.decision': 'e.g. Use STEP AP242',
    'placeholder.motif': 'Why this call was made',
    'placeholder.alternatives': 'e.g. IGES, native export',
    'placeholder.decideurs': 'Comma-separated codes',
    'placeholder.date': 'YYYY-MM-DD',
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
  'P0': 'priority.p0',
  'P1': 'priority.p1',
  'P2': 'priority.p2',
  'P3': 'priority.p3'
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
  initPriorityDropdown();
  populateDynamicDropdowns();
  render();
  if (rawDecisionsData.length || decisionRefData.projects.length) {
    populateDecisionDropdowns();
    renderDecisions();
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
let selectedLabels = [];
let selectedPriorities = [];

// Ordre des cartes (Kanban et Table), retenu dans le navigateur ; le Sheet n'est jamais r\xE9ordonn\xE9.
const SORT_STORAGE_KEY = 'myassistant.backlog.sort';
let currentSort = 'priority';
try { currentSort = localStorage.getItem(SORT_STORAGE_KEY) || 'priority'; } catch (e) { /* stockage indisponible */ }

function onSortChange() {
  currentSort = document.getElementById('sortSelect').value;
  try { localStorage.setItem(SORT_STORAGE_KEY, currentSort); } catch (e) { /* stockage indisponible */ }
  applyFilters();
}

const PRIORITY_RANK = { P0: 0, P1: 1, P2: 2, P3: 3 };

/** Rang de priorit\xE9 (inconnue ou vide en dernier) et \xE9ch\xE9ance AAAA-MM-JJ (vide en dernier). */
function priorityRank(a) {
  return a.priority in PRIORITY_RANK ? PRIORITY_RANK[a.priority] : 9;
}
function dueKey(a) {
  return /^\\d{4}-\\d{2}-\\d{2}/.test(a.dueDate || '') ? a.dueDate.slice(0, 10) : '9999-99-99';
}

function sortActions(list) {
  if (currentSort === 'sheet') return list;
  const byPriority = (a, b) => priorityRank(a) - priorityRank(b);
  const byDue = (a, b) => dueKey(a).localeCompare(dueKey(b));
  const first = currentSort === 'due' ? byDue : byPriority;
  const second = currentSort === 'due' ? byPriority : byDue;
  // Tri stable : \xE0 \xE9galit\xE9, l'ordre du Sheet est conserv\xE9.
  return list.slice().sort((a, b) => first(a, b) || second(a, b));
}

window.addEventListener('DOMContentLoaded', () => {
  applyTranslations();
  wireLangSwitch();
  initStatusDropdown();
  initPriorityDropdown();
  document.getElementById('sortSelect').value = currentSort;
  const cached = readCachedActions();
  if (cached) showActions(cached);
  else setLoading(true);
  fetchServerData();
  google.script.run
    .withSuccessHandler(onLabelsLoaded)
    .withFailureHandler(() => {})
    .api_getDecisionRefData();
  google.script.run
    .withSuccessHandler(showUserBadge)
    .withFailureHandler(() => {})
    .api_getCurrentUser();
  google.script.run
    .withSuccessHandler(showAdminLink)
    .withFailureHandler(() => {})
    .api_getAdminAccess();

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.filter-group')) {
      document.querySelectorAll('.custom-dropdown-menu').forEach(m => m.classList.remove('show'));
    }
    if (!e.target.closest('.filter-anchor')) {
      document.querySelectorAll('.filter-panel').forEach(m => m.classList.remove('show'));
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

// Un seul bouton \xAB Filtres \xBB (comme Trello) : toutes les listes \xE0 cocher dans un panneau.
function toggleFilterPanel(id, event) {
  if (event) event.stopPropagation();
  document.getElementById(id).classList.toggle('show');
}

function clearFilters(mode) {
  const panel = document.getElementById(mode === 'actions' ? 'actionsFilterPanel' : 'decisionsFilterPanel');
  panel.querySelectorAll('input[type="checkbox"]:checked').forEach(cb => { cb.checked = false; });
  if (mode === 'actions') {
    onProjectCheckChange(); onStatusCheckChange(); onLabelCheckChange(); onPriorityCheckChange(); onFrequencyCheckChange(); onTypeCheckChange();
  } else {
    onDecProjectChange(); onDecStatusChange();
  }
}

function setFilterCount(id, n) {
  const badge = document.getElementById(id);
  badge.textContent = n ? String(n) : '';
  badge.style.display = n ? 'inline-flex' : 'none';
  badge.closest('.btn-filter').classList.toggle('active', !!n);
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

function initPriorityDropdown() {
  const container = document.getElementById('priorityMenu');
  container.innerHTML = '';
  Object.keys(PRIORITY_LABEL_KEYS).forEach(p => {
    const item = document.createElement('label');
    item.className = 'dropdown-item';
    const checked = selectedPriorities.includes(p.toLowerCase()) ? ' checked' : '';
    item.innerHTML = \`<input type="checkbox" value="\${p}"\${checked}> <span>\${escapeHtml(priorityLabel(p))}</span>\`;
    item.querySelector('input').addEventListener('change', onPriorityCheckChange);
    container.appendChild(item);
  });
}

function renderLabelMenu() {
  // Labels : ceux port\xE9s par au moins une action, cases d\xE9j\xE0 coch\xE9es conserv\xE9es.
  const labelContainer = document.getElementById('labelMenu');
  labelContainer.innerHTML = '';
  const labels = [...new Set(rawActionsData.flatMap(a => a.labels || []).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  labels.forEach(l => {
    const item = document.createElement('label');
    item.className = 'dropdown-item';
    const checked = selectedLabels.includes(l.toLowerCase()) ? ' checked' : '';
    item.innerHTML = \`<input type="checkbox" value="\${escapeHtml(l)}"\${checked}> \${labelChip(l)}\`;
    item.querySelector('input').addEventListener('change', onLabelCheckChange);
    labelContainer.appendChild(item);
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

  renderLabelMenu();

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
  const types = typeOptions().sort((a, b) => a.localeCompare(b));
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

function onLabelCheckChange() {
  const checkboxes = document.querySelectorAll('#labelMenu input[type="checkbox"]:checked');
  selectedLabels = Array.from(checkboxes).map(cb => cb.value.toLowerCase());
  updateLabel('labelBtnLabel', selectedLabels, checkboxes, t('filter.all'));
  applyFilters();
}

function onPriorityCheckChange() {
  const checkboxes = document.querySelectorAll('#priorityMenu input[type="checkbox"]:checked');
  selectedPriorities = Array.from(checkboxes).map(cb => cb.value.toLowerCase());
  updateLabel('priorityBtnLabel', selectedPriorities, checkboxes, t('filter.allFem'), priorityLabel);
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
  if (selectedArray.length === 0) label.textContent = '';
  else if (selectedArray.length === 1) label.textContent = labelFn ? labelFn(checkboxes[0].value) : checkboxes[0].value;
  else label.textContent = t('filter.selected', { n: selectedArray.length });
}

// Derni\xE8re liste re\xE7ue, gard\xE9e dans le navigateur : \xE0 l'ouverture, le tableau
// s'affiche tout de suite avec elle pendant que le serveur renvoie la version \xE0 jour.
const ACTIONS_CACHE_KEY = 'myassistant.backlog.actions.v1';

function readCachedActions() {
  try {
    const data = JSON.parse(localStorage.getItem(ACTIONS_CACHE_KEY) || 'null');
    return Array.isArray(data) ? data : null;
  } catch (e) {
    return null;
  }
}

function writeCachedActions(data) {
  try { localStorage.setItem(ACTIONS_CACHE_KEY, JSON.stringify(data)); } catch (e) { /* stockage plein ou indisponible */ }
}

function setLoading(visible) {
  document.getElementById('loadingOverlay').classList.toggle('visible', visible);
}

function showActions(data) {
  rawActionsData = data;
  populateDynamicDropdowns();
  applyFilters();
}

function fetchServerData() {
  showToast(t('toast.loadingData'));
  google.script.run
    .withSuccessHandler(data => {
      showActions(data);
      writeCachedActions(data);
      setLoading(false);
      showToast(t('toast.dataUpToDate'));
    })
    .withFailureHandler(err => {
      setLoading(false);
      showToast(t('toast.loadError') + err.message, true);
    })
    .api_getActionsData();
}

/** Labels Gmail arriv\xE9s : les pastilles d\xE9j\xE0 affich\xE9es prennent leurs couleurs, un s\xE9lecteur ouvert sa liste. */
function onLabelsLoaded(data) {
  decisionRefData = data;
  renderLabelMenu();
  render();
  Object.keys(pickers).forEach(id => {
    if (document.getElementById(pickers[id].containerId).querySelector('.tag-input')) renderPicker(id);
  });
}

function applyFilters() {
  setFilterCount('actionsFilterCount', selectedProjects.length + selectedStatuses.length + selectedLabels.length + selectedPriorities.length + selectedFrequencies.length + selectedTypes.length);
  const searchFilter = document.getElementById('filterSearch').value.toLowerCase();

  filteredActionsData = rawActionsData.filter(item => {
    const matchProject = selectedProjects.length === 0 ||
      (item.project && selectedProjects.includes(item.project.toLowerCase()));
    const matchStatus = selectedStatuses.length === 0 ||
      (item.status && selectedStatuses.includes(item.status.toLowerCase()));
    const matchLabel = selectedLabels.length === 0 ||
      (item.labels || []).some(l => selectedLabels.includes(String(l).toLowerCase()));
    const matchPriority = selectedPriorities.length === 0 ||
      (item.priority && selectedPriorities.includes(item.priority.toLowerCase()));
    const matchFrequency = selectedFrequencies.length === 0 ||
      (item.frequency && selectedFrequencies.includes(item.frequency.toLowerCase()));
    const matchType = selectedTypes.length === 0 ||
      splitTypes(item.type).some(v => selectedTypes.includes(v.toLowerCase()));

    const matchSearch = !searchFilter ||
      (item.description && item.description.toLowerCase().includes(searchFilter)) ||
      (item.owner && item.owner.toLowerCase().includes(searchFilter)) ||
      (item.id && item.id.toLowerCase().includes(searchFilter)) ||
      (item.comments && item.comments.toLowerCase().includes(searchFilter));

    return matchProject && matchStatus && matchLabel && matchPriority && matchFrequency && matchType && matchSearch;
  });
  filteredActionsData = sortActions(filteredActionsData);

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

      card.title = action.id;
      card.innerHTML = \`
        <button class="btn-edit-card" title="\${escapeHtml(t('tooltip.editAction'))}">\u270E</button>
        \${(action.project || (action.labels || []).length) ? \`<div class="card-labels">
          \${action.project ? labelChip(action.project, 'chip-sm chip-project') : ''}\${labelTags(action)}
        </div>\` : ''}
        <div class="card-title">\${escapeHtml(action.description)}</div>
        <div class="card-footer">
          <div class="card-badges">
            \${dueBadge(action)}
            \${priorityBadge(action)}
            \${action.frequency ? \`<span class="badge-item" title="\${escapeHtml(t('form.frequency'))}">\u21BB \${escapeHtml(action.frequency)}</span>\` : ''}
            \${splitTypes(action.type).map(v => \`<span class="badge-item" title="\${escapeHtml(t('form.nature'))}">\${escapeHtml(v)}</span>\`).join('')}
            \${action.comments ? \`<span class="badge-item" title="\${escapeHtml(t('tooltip.hasNotes'))}">\u2261</span>\` : ''}
            \${planningBadge(action)}
            \${sourceLink(action)}
          </div>
          <div class="card-members">\${ownerAvatars(action)}</div>
        </div>
        \${cardLinksHtml(action)}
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
      <td>\${action.project ? labelChip(action.project, 'chip-sm') : ''}</td>
      <td>
        \${escapeHtml(action.description)}
        \${action.comments ? \`<span class="tooltip-icon" data-tooltip="\${escapeHtml(action.comments)}">\u{1F4DD}</span>\` : ''}
        \${(action.labels || []).length ? \`<div class="card-tags">\${labelTags(action)}</div>\` : ''}
        \${sourceLink(action)}
      </td>
      <td>\${ownerTags(action)}</td>
      <td><span class="tag tag-freq">\${escapeHtml(action.frequency || '-')}</span></td>
      <td><span class="tag tag-nature">\${escapeHtml(action.type || '-')}</span></td>
      <td>\${escapeHtml(formatDueDate(action.dueDate))}</td>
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
    .withSuccessHandler(result => {
      // Action r\xE9currente termin\xE9e : le serveur a cr\xE9\xE9 l'occurrence suivante.
      if (result && result.next) {
        rawActionsData.push(result.next);
        applyFilters();
        showToast(t('toast.nextOccurrence', { date: result.next.dueDate }));
      }
    })
    .withFailureHandler(err => {
      targetAction.status = oldStatus;
      applyFilters();
      showToast(t('toast.syncError'), true);
    })
    .api_updateActionStatus(id, newStatus);
}

/**
 * Suppression apr\xE8s confirmation : la carte dispara\xEEt tout de suite, le serveur
 * la passe en \`deleted\` (r\xE9versible depuis la feuille). Retourne false si annul\xE9e.
 */
function deleteActionConfirmed(id) {
  const index = rawActionsData.findIndex(a => String(a.id) === String(id));
  if (index < 0) return false;
  const action = rawActionsData[index];
  const linked = !!action.googleTaskLinked;
  const message = t('confirm.deleteAction', { id, title: action.description || '' }) + (linked ? t('confirm.deleteActionGtask') : '');
  if (!confirm(message)) return false;

  rawActionsData.splice(index, 1);
  writeCachedActions(rawActionsData);
  applyFilters();
  google.script.run
    .withSuccessHandler(result => {
      showToast(t(result && result.googleTask === 'failed' ? 'toast.gtaskNotDeleted' : 'toast.actionDeleted', { id }));
    })
    .withFailureHandler(() => {
      rawActionsData.splice(index, 0, action);
      writeCachedActions(rawActionsData);
      applyFilters();
      showToast(t('toast.syncError'), true);
    })
    .api_deleteAction(id);
  return true;
}

function handleDeleteFromModal() {
  const id = document.getElementById('editActionId').value;
  if (id && deleteActionConfirmed(id)) closeModal();
}

function handleFormSubmit() {
  const editId = document.getElementById('editActionId').value;
  // Texte tap\xE9 sans Entr\xE9e dans un champ \xE0 pastilles : on le garde quand m\xEAme.
  ['inputOwner', 'inputType'].forEach(id => {
    const typed = document.getElementById(pickers[id].containerId).querySelector('.tag-typed');
    if (typed && typed.value.trim()) choosePickerValue(id, typed.value);
  });
  const formData = {
    id: editId,
    project: document.getElementById('inputProject').value,
    labels: pickers.inputLabels.selected.slice(),
    description: document.getElementById('inputDescription').value,
    owners: selectedOwners(),
    owner: selectedOwners().map(p => p.name).join(', '),
    frequency: document.getElementById('inputFrequency').value,
    type: pickers.inputType.selected.join(', '),
    dueDate: dueDateValue(),
    priority: document.getElementById('inputPriority').value,
    status: document.getElementById('inputStatus').value,
    comments: document.getElementById('inputComments').value,
    links: formLinks.map(l => ({ title: l.title, url: l.url })),
    ...planningTaskValue()
  };

  if (!formData.owner || !formData.description) {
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

// ----------------------------------------------------------------------
// S\xE9lecteur de labels Gmail (D-024) : projet (un seul) et autres labels
// (plusieurs), pour les actions comme pour les d\xE9cisions. Jamais de texte
// libre, Gmail est ma\xEEtre des noms ; chaque label garde sa couleur Gmail.
// Un label historique hors Gmail reste affich\xE9 pour qu'on puisse
// r\xE9enregistrer l'\xE9l\xE9ment sans le perdre.
// ----------------------------------------------------------------------
const pickers = {
  inputProject: { containerId: 'inputProjectPicker', multiple: false, showAccount: true },
  inputLabels: { containerId: 'inputLabelsPicker', multiple: true },
  // Nature : plusieurs valeurs libres (pas des labels Gmail), Entr\xE9e en cr\xE9e une nouvelle.
  // Porteurs : chips \xAB personne \xBB ; la saisie cherche dans l'annuaire Google Workspace.
  inputOwner: { containerId: 'inputOwnerPicker', multiple: true, plain: true, allowNew: true, options: ownerOptions, placeholder: 'placeholder.owner',
    onQuery: searchOwners, suggest: ownerSuggestionNames, renderOption: ownerOptionHtml, chipHtml: ownerChipHtml, status: ownerStatusHtml },
  inputType: { containerId: 'inputTypePicker', multiple: true, plain: true, allowNew: true, options: typeOptions, placeholder: 'picker.searchType' },
  inputProjetPrincipal: { containerId: 'inputProjetPrincipalPicker', multiple: false, showAccount: true }
};

function gmailLabelNames() {
  return decisionRefData.projects.map(p => p.code).filter(Boolean);
}

/** Style inline d'une pastille : la couleur du label dans Gmail, sinon le gris neutre. */
function labelChipStyle(name) {
  const label = decisionRefData.projects.find(p => p.code === name);
  if (!label || !label.backgroundColor) return '';
  return \`background:\${label.backgroundColor};color:\${label.textColor || '#000'};border-color:\${label.backgroundColor};\`;
}

function labelChip(name, extraClass) {
  return \`<span class="chip \${extraClass || ''}" style="\${escapeHtml(labelChipStyle(name))}">\${escapeHtml(name)}</span>\`;
}

// Champ \xE0 saisie : on tape quelques lettres, les labels correspondants
// s'affichent dessous (fl\xE8ches + Entr\xE9e, ou clic). Les labels choisis
// apparaissent en pastilles dans le champ, \xD7 pour les retirer.
const PICKER_MAX_SUGGESTIONS = 12;

function setPicker(id, values) {
  const state = pickers[id];
  state.selected = (values || []).filter(Boolean);
  state.query = '';
  state.active = 0;
  state.open = false;
  state.disabled = false;
  const box = document.getElementById(state.containerId);
  box.innerHTML = \`
    <div class="tag-input">
      <span class="tag-selected"></span>
      <input type="text" class="tag-typed" autocomplete="off" placeholder="\${escapeHtml(pickerPlaceholder(id))}">
    </div>
    <div class="tag-suggest" role="listbox"></div>
    <div class="chip-notice"></div>\`;
  const input = box.querySelector('.tag-typed');
  input.addEventListener('input', () => {
    state.query = input.value;
    state.active = 0;
    state.open = true;
    if (state.onQuery) state.onQuery(id);
    renderPicker(id);
  });
  input.addEventListener('focus', () => { state.open = true; renderPicker(id); });
  // Un clic dans la liste (mousedown) passe avant la perte de focus : on referme apr\xE8s.
  input.addEventListener('blur', () => setTimeout(() => { state.open = false; renderPicker(id); }, 150));
  input.addEventListener('keydown', e => onPickerKey(id, e));
  box.querySelector('.tag-input').addEventListener('click', e => {
    const remove = e.target.closest('.chip-remove');
    if (remove && !state.disabled) {
      togglePickerValue(id, remove.getAttribute('data-name'));
      return;
    }
    if (!state.disabled) input.focus();
  });
  box.querySelector('.tag-suggest').addEventListener('mousedown', e => {
    const item = e.target.closest('.tag-option');
    if (!item) return;
    e.preventDefault();
    choosePickerValue(id, item.getAttribute('data-name'));
  });
  renderPicker(id);
}

function pickerOptions(id) {
  return pickers[id].options ? pickers[id].options() : gmailLabelNames();
}

function pickerPlaceholder(id) {
  return t(pickers[id].placeholder || 'picker.search');
}

function pickerSuggestions(id) {
  const state = pickers[id];
  if (state.suggest) return state.suggest(id).filter(n => state.selected.indexOf(n) === -1).slice(0, PICKER_MAX_SUGGESTIONS);
  const needle = (state.query || '').trim().toLowerCase();
  return pickerOptions(id)
    .filter(n => state.selected.indexOf(n) === -1)
    .filter(n => !needle || n.toLowerCase().indexOf(needle) !== -1)
    // Les noms qui commencent par la saisie d'abord, puis ceux qui la contiennent.
    .sort((a, b) => (needle && a.toLowerCase().indexOf(needle) === 0 ? 0 : 1) - (needle && b.toLowerCase().indexOf(needle) === 0 ? 0 : 1))
    .slice(0, PICKER_MAX_SUGGESTIONS);
}

function onPickerKey(id, e) {
  const state = pickers[id];
  const suggestions = pickerSuggestions(id);
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    if (!suggestions.length) return;
    state.open = true;
    state.active = (state.active + (e.key === 'ArrowDown' ? 1 : -1) + suggestions.length) % suggestions.length;
    renderPicker(id);
  } else if (e.key === 'Enter') {
    e.preventDefault();
    if (state.open && suggestions[state.active]) choosePickerValue(id, suggestions[state.active]);
    else if (state.allowNew && e.target.value.trim()) choosePickerValue(id, e.target.value.trim());
  } else if (e.key === 'Escape') {
    state.open = false;
    renderPicker(id);
  } else if (e.key === 'Backspace' && !e.target.value && state.selected.length) {
    state.selected.pop();
    renderPicker(id);
  }
}

function choosePickerValue(id, name) {
  const state = pickers[id];
  name = String(name).replace(/^@+/, '').trim();
  if (!name) return;
  const known = pickerOptions(id).find(n => n.toLowerCase() === name.toLowerCase());
  if (known) name = known;
  if (state.multiple) {
    if (state.selected.indexOf(name) === -1) state.selected.push(name);
  } else {
    state.selected = [name];
  }
  state.query = '';
  state.active = 0;
  state.open = state.multiple;
  const input = document.getElementById(state.containerId).querySelector('.tag-typed');
  input.value = '';
  if (!state.multiple) input.blur();
  renderPicker(id);
}

function togglePickerValue(id, name) {
  const state = pickers[id];
  const i = state.selected.indexOf(name);
  if (i !== -1) state.selected.splice(i, 1);
  else choosePickerValue(id, name);
  renderPicker(id);
}

function setPickerDisabled(id, disabled) {
  const state = pickers[id];
  state.disabled = disabled;
  const box = document.getElementById(state.containerId);
  box.classList.toggle('disabled', disabled);
  box.querySelector('.tag-typed').disabled = disabled;
  renderPicker(id);
}

function renderPicker(id) {
  const state = pickers[id];
  const box = document.getElementById(state.containerId);
  if (!state.multiple) document.getElementById(id).value = state.selected[0] || '';
  const names = pickerOptions(id);

  // Pastilles choisies, dans le champ.
  box.querySelector('.tag-selected').innerHTML = state.selected.map(n => {
    if (state.chipHtml) return state.chipHtml(n, state.disabled);
    const outside = !state.plain && names.indexOf(n) === -1;
    const text = outside ? t('project.outsideGmail', { name: n }) : n;
    return \`<span class="chip\${outside ? ' outside' : ''}" style="\${escapeHtml(outside ? '' : labelChipStyle(n))}">\${escapeHtml(text)}\` +
      (state.disabled ? '' : \`<button type="button" class="chip-remove" data-name="\${escapeHtml(n)}" aria-label="\xD7">\xD7</button>\`) + '</span>';
  }).join('');
  const input = box.querySelector('.tag-typed');
  input.placeholder = state.selected.length && !state.multiple ? '' : pickerPlaceholder(id);

  // Suggestions sous le champ, seulement pendant la saisie.
  const suggest = box.querySelector('.tag-suggest');
  const suggestions = pickerSuggestions(id);
  const status = state.status ? state.status(id) : '';
  if (state.open && !state.disabled && (status || (names.length && (suggestions.length || !state.allowNew)))) {
    suggest.innerHTML = (suggestions.length
      ? suggestions.map((n, i) => \`<div class="tag-option\${i === state.active ? ' active' : ''}" role="option" data-name="\${escapeHtml(n)}">\` +
          (state.renderOption ? state.renderOption(n) : \`<span class="chip chip-sm" style="\${escapeHtml(labelChipStyle(n))}">\${escapeHtml(n)}</span>\`) + '</div>').join('')
      : (status ? '' : \`<div class="tag-empty">\${escapeHtml(t('picker.noMatch'))}</div>\`)) + status;
    suggest.style.display = 'block';
  } else {
    suggest.innerHTML = '';
    suggest.style.display = 'none';
  }

  // Sous le champ : pourquoi la liste est vide, et de quel compte viennent les labels.
  const notice = [];
  if (state.plain) { box.querySelector('.chip-notice').innerHTML = ''; return; }
  if (decisionRefData.gmailError) notice.push(\`<div class="chip-empty error">\${escapeHtml(decisionRefData.gmailError)}</div>\`);
  else if (!names.length) notice.push(\`<div class="chip-empty">\${escapeHtml(t('labels.none'))}</div>\`);
  if (state.showAccount && decisionRefData.gmailAccount) {
    notice.push(\`<div class="chip-account">\${escapeHtml(t('picker.account', { email: decisionRefData.gmailAccount }))}</div>\`);
  }
  box.querySelector('.chip-notice').innerHTML = notice.join('');
}

/**
 * S\xE9lectionne \`value\` dans un <select> fixe (priorit\xE9, statut). Une valeur
 * import\xE9e d'un ancien fichier (\xAB high \xBB, \xAB Haute \xBB...) est rapproch\xE9e sans
 * tenir compte de la casse ; sinon elle est ajout\xE9e telle quelle plut\xF4t
 * que de laisser un champ vide qui l'effacerait \xE0 l'enregistrement.
 */
// Fr\xE9quence/Nature : valeurs anglaises (m\xEAme liste que CHOICE_VALUES dans service/choices.ts,
// le serveur y ram\xE8ne les anciennes saisies) plus toute autre valeur d\xE9j\xE0 utilis\xE9e dans le Sheet.
const CHOICE_DEFAULTS = {
  frequency: ['One-off', 'Daily', 'Weekly', 'Monthly'],
  type: ['Email', 'Meeting', 'Presentation', 'Files update'],
};

/** \xAB Email, Meeting \xBB \u2192 ['Email', 'Meeting']. */
function splitTypes(value) {
  return String(value || '').split(',').map(v => v.trim()).filter(Boolean);
}

/** Natures propos\xE9es : la liste de base plus chaque valeur d\xE9j\xE0 utilis\xE9e (une par une, pas les combinaisons). */
function typeOptions() {
  const seen = new Map();
  [...CHOICE_DEFAULTS.type, ...rawActionsData.flatMap(a => splitTypes(a.type))].forEach(v => {
    if (!seen.has(v.toLowerCase())) seen.set(v.toLowerCase(), v);
  });
  return [...seen.values()];
}

// \xC9ch\xE9ance : s\xE9lecteur de date (AAAA-MM-JJ). Une ancienne saisie illisible
// n'y appara\xEEt pas ; on la renvoie telle quelle si le champ n'a pas \xE9t\xE9 rempli.
function setDueDate(value) {
  const input = document.getElementById('inputDueDate');
  const iso = /^\\d{4}-\\d{2}-\\d{2}$/.test(value || '');
  input.value = iso ? value : '';
  input.dataset.original = iso ? '' : (value || '');
}

function dueDateValue() {
  const input = document.getElementById('inputDueDate');
  return input.value || input.dataset.original || '';
}

/** \`2026-10-27\` \u2192 \xAB 27 oct. 2026 \xBB (ou \xAB Oct 27, 2026 \xBB) ; autre texte affich\xE9 tel quel. */
function formatDueDate(value) {
  const m = /^(\\d{4})-(\\d{2})-(\\d{2})$/.exec(value || '');
  if (!m) return value || '';
  const d = new Date(+m[1], +m[2] - 1, +m[3]);
  return d.toLocaleDateString(currentLang === 'fr' ? 'fr-FR' : 'en-US', { day: 'numeric', month: 'short', year: 'numeric' });
}

function fillChoiceSelect(id, field, value) {
  const seen = new Map();
  [...CHOICE_DEFAULTS[field], ...rawActionsData.map(a => a[field])].forEach(v => {
    const text = String(v || '').trim();
    if (text && !seen.has(text.toLowerCase())) seen.set(text.toLowerCase(), text);
  });
  const select = document.getElementById(id);
  select.innerHTML = '<option value="">\u2014</option>' + [...seen.values()]
    .map(v => \`<option value="\${escapeHtml(v)}">\${escapeHtml(v)}</option>\`).join('');
  setSelectValue(id, value, '');
}

function setSelectValue(id, value, fallback) {
  const select = document.getElementById(id);
  select.querySelectorAll('option.legacy').forEach(o => o.remove());
  const wanted = String(value || '').trim();
  if (!wanted) { select.value = fallback; return; }
  const needle = wanted.toLowerCase();
  const match = [...select.options].find(o => o.value.toLowerCase() === needle || o.textContent.trim().toLowerCase() === needle);
  if (match) { select.value = match.value; return; }
  const extra = document.createElement('option');
  extra.className = 'legacy';
  extra.value = wanted;
  extra.textContent = wanted;
  select.appendChild(extra);
  select.value = wanted;
}

// Porteurs : nom affich\xE9 \u2192 email (annuaire, ou chips d\xE9j\xE0 enregistr\xE9s).
// Un nom sans email reste un porteur en texte libre.
const ownerEmails = new Map();
const ownerSearch = { query: '', people: [], error: '', loading: false, timer: null, seq: 0 };

function splitOwners(value) {
  return String(value || '').split(/[,;]/).map(v => v.trim()).filter(Boolean);
}

function actionOwners(action) {
  const people = (action.owners && action.owners.length) ? action.owners : splitOwners(action.owner).map(name => ({ name, email: '' }));
  people.forEach(p => { if (p.email) ownerEmails.set(p.name, p.email); });
  return people;
}

function ownerOptions() {
  const seen = new Set();
  const names = [];
  rawActionsData.forEach(a => actionOwners(a).forEach(p => {
    if (!seen.has(p.name.toLowerCase())) { seen.add(p.name.toLowerCase()); names.push(p.name); }
  }));
  return names;
}

function ownerSuggestionNames(id) {
  const needle = String(pickers[id].query || '').replace(/^@+/, '').trim().toLowerCase();
  if (!needle) return [];
  const names = ownerSearch.people.map(p => p.name);
  ownerOptions().forEach(n => {
    if (n.toLowerCase().indexOf(needle) !== -1 && !names.some(m => m.toLowerCase() === n.toLowerCase())) names.push(n);
  });
  return names;
}

function searchOwners(id) {
  const query = String(pickers[id].query || '').replace(/^@+/, '').trim();
  clearTimeout(ownerSearch.timer);
  const seq = ++ownerSearch.seq;
  ownerSearch.people = [];
  ownerSearch.error = '';
  ownerSearch.loading = query.length >= 2;
  if (!ownerSearch.loading) return;
  ownerSearch.timer = setTimeout(() => {
    google.script.run
      .withSuccessHandler(res => {
        if (seq !== ownerSearch.seq) return;
        ownerSearch.loading = false;
        ownerSearch.people = (res && res.people) || [];
        ownerSearch.error = (res && res.error) || '';
        ownerSearch.people.forEach(p => { if (p.email) ownerEmails.set(p.name, p.email); });
        renderPicker(id);
      })
      .withFailureHandler(err => {
        if (seq !== ownerSearch.seq) return;
        ownerSearch.loading = false;
        ownerSearch.error = err.message;
        renderPicker(id);
      })
      .api_searchPeople(query);
  }, 250);
}

function ownerOptionHtml(name) {
  const email = ownerEmails.get(name);
  return \`<span class="owner-name">\${escapeHtml(name)}</span>\${email ? \`<span class="owner-email">\${escapeHtml(email)}</span>\` : ''}\`;
}

function ownerChipHtml(name, disabled) {
  const email = ownerEmails.get(name);
  return \`<span class="chip person-chip\${email ? '' : ' no-email'}" title="\${escapeHtml(email || t('owner.noEmail'))}">\` +
    \`<span class="person-avatar">\${escapeHtml(name.charAt(0).toUpperCase())}</span>\${escapeHtml(name)}\` +
    (disabled ? '' : \`<button type="button" class="chip-remove" data-name="\${escapeHtml(name)}" aria-label="\xD7">\xD7</button>\`) + '</span>';
}

function ownerStatusHtml(id) {
  const query = String(pickers[id].query || '').replace(/^@+/, '').trim();
  if (query.length < 2) return '';
  if (ownerSearch.loading) return \`<div class="tag-empty">\${escapeHtml(t('owner.searching'))}</div>\`;
  if (ownerSearch.error) return \`<div class="tag-empty error">\${escapeHtml(ownerSearch.error)}</div>\`;
  if (!ownerSuggestionNames(id).length) return \`<div class="tag-empty">\${escapeHtml(t('owner.noMatch'))}</div>\`;
  return '';
}

function selectedOwners() {
  return pickers.inputOwner.selected.map(name => ({ name, email: ownerEmails.get(name) || '' }));
}

/** \xC9ch\xE9ance fa\xE7on Trello : rouge si d\xE9pass\xE9e, orange sous 2 jours, vert si termin\xE9e. */
function dueBadge(action) {
  if (!action.dueDate) return '';
  const label = formatDueDate(action.dueDate);
  let cls = '';
  const m = /^(\\d{4})-(\\d{2})-(\\d{2})$/.exec(action.dueDate);
  if (action.status === 'Done') cls = ' due-done';
  else if (m) {
    const days = (new Date(+m[1], +m[2] - 1, +m[3]) - new Date(new Date().toDateString())) / 86400000;
    if (days < 0) cls = ' due-late';
    else if (days <= 2) cls = ' due-soon';
  }
  return \`<span class="badge-item due\${cls}" title="\${escapeHtml(t('form.dueDate'))}">\u25F7 \${escapeHtml(label)}</span>\`;
}

function priorityBadge(action) {
  const p = String(action.priority || '').toLowerCase();
  if (['p0', 'p1'].indexOf(p) === -1) return '';
  // Sur la carte, le code seul (P0/P1) suffit : le libell\xE9 complet est dans l'infobulle.
  return \`<span class="badge-item prio-high" title="\${escapeHtml(t('form.priority') + ' : ' + priorityLabel(action.priority))}">\u25B2 \${escapeHtml(action.priority)}</span>\`;
}

/** Porteurs d'une carte : pastilles rondes \xE0 initiales (survol = nom et email). */
function ownerAvatars(action) {
  return actionOwners(action).map(p => \`<span class="member\${p.email ? '' : ' no-email'}" title="\${escapeHtml(p.name + (p.email ? ' \xB7 ' + p.email : ''))}">\${escapeHtml(initials(p.name))}</span>\`).join('');
}

/** Bouton Administration : seulement pour un administrateur de l'app ou d'un projet. */
function showAdminLink(access) {
  const link = document.getElementById('adminLink');
  if (!link || !access || !access.managesProjects || typeof APP_URL !== 'string' || !APP_URL) return;
  link.href = APP_URL + (APP_URL.indexOf('?') >= 0 ? '&' : '?') + 'page=admin';
  link.hidden = false;
}

/** Pastille de l'utilisateur connect\xE9 : photo Google, sinon initiales (survol = nom et email). */
function showUserBadge(user) {
  const badge = document.getElementById('userBadge');
  if (!badge || !user || !user.email) return;
  badge.title = user.name && user.name !== user.email ? user.name + ' \xB7 ' + user.email : user.email;
  badge.textContent = initials(user.name && user.name !== user.email ? user.name : user.email.split('@')[0].replace(/[._-]+/g, ' '));
  if (user.photoUrl) {
    const img = document.createElement('img');
    img.alt = '';
    img.referrerPolicy = 'no-referrer';
    img.onload = () => { badge.textContent = ''; badge.appendChild(img); };
    img.src = user.photoUrl;
  }
  badge.hidden = false;
}

function initials(name) {
  const parts = String(name || '').trim().split(/\\s+/).filter(Boolean);
  return ((parts[0] || '').charAt(0) + (parts.length > 1 ? parts[parts.length - 1].charAt(0) : '')).toUpperCase();
}

/** Porteurs d'une carte : chips personne (survol = email). */
function ownerTags(action) {
  return actionOwners(action).map(p => \`<span class="person-inline" title="\${escapeHtml(p.email || '')}">\u{1F464} \${escapeHtml(p.name)}</span>\`).join(' ');
}

// Compatibilit\xE9 avec les appels existants : un seul projet.
function fillProjectSelect(id, current) {
  setPicker(id, current ? [current] : []);
}

function fillLabelPicker(current) {
  setPicker('inputLabels', current || []);
}

function labelTags(action) {
  return (action.labels || []).map(l => labelChip(l, 'chip-sm')).join('');
}

// Tra\xE7abilit\xE9 (D-023) : lien vers le mail, le document ou la t\xE2che Google
// d'o\xF9 vient l'action. Seuls les liens http(s) sont rendus cliquables.
function safeUrl(url) {
  return /^https?:\\/\\//i.test(url || '') ? url : '';
}

// T\xE2ches planning (D-026) : charg\xE9es une fois, \xE0 la premi\xE8re ouverture du
// formulaire ; null tant que la liste n'est pas arriv\xE9e.
let planningWorkbooks = null;
let planningLoading = false;

function planningTaskByRef(ref) {
  if (!ref || !planningWorkbooks) return null;
  for (const wb of planningWorkbooks) {
    const task = wb.tasks.find(t => t.ref === ref);
    if (task) return task;
  }
  return null;
}

/** Badge de la t\xE2che planning : nom \xE0 jour si le planning est charg\xE9, sinon celui enregistr\xE9. */
function planningBadge(action) {
  if (!action.planningTaskRef) return '';
  const task = planningTaskByRef(action.planningTaskRef);
  const name = task ? task.name : (action.planningTask || action.planningTaskRef);
  const title = t('tooltip.planningTask') + ' : ' + (task ? task.path : name);
  return \`<span class="badge-item planning-link" title="\${escapeHtml(title)}">\u{1F4C5} \${escapeHtml(name.length > 28 ? name.slice(0, 28) + '\u2026' : name)}</span>\`;
}

/** Liste \xAB T\xE2che planning \xBB du formulaire, group\xE9e par classeur ; la t\xE2che d\xE9j\xE0 reli\xE9e reste choisie m\xEAme hors liste. */
function fillPlanningSelect(currentRef, currentName) {
  const group = document.getElementById('planningTaskGroup');
  const select = document.getElementById('inputPlanningTask');
  const hasWorkbooks = planningWorkbooks && planningWorkbooks.length;
  group.style.display = hasWorkbooks || currentRef ? '' : 'none';
  let html = \`<option value="">\${escapeHtml(t('planning.none'))}</option>\`;
  let found = false;
  (planningWorkbooks || []).forEach(wb => {
    const label = wb.error ? wb.name + ' ' + t('planning.unreadable') : wb.name;
    html += \`<optgroup label="\${escapeHtml(label)}">\` + wb.tasks.map(task => {
      if (task.ref === currentRef) found = true;
      return \`<option value="\${escapeHtml(task.ref)}">\${escapeHtml(task.path)}</option>\`;
    }).join('') + '</optgroup>';
  });
  if (currentRef && !found) html += \`<option value="\${escapeHtml(currentRef)}">\${escapeHtml(currentName || currentRef)}</option>\`;
  if (planningWorkbooks === null) html += \`<option value="" disabled>\${escapeHtml(t('planning.loading'))}</option>\`;
  select.innerHTML = html;
  select.value = currentRef || '';
}

function loadPlanningTasks(onLoaded) {
  if (planningWorkbooks !== null || planningLoading) return;
  planningLoading = true;
  google.script.run
    .withSuccessHandler(data => {
      planningWorkbooks = data || [];
      planningLoading = false;
      onLoaded();
      render();
    })
    .withFailureHandler(() => { planningWorkbooks = []; planningLoading = false; onLoaded(); })
    .api_getPlanningTasks();
}

/** Ref et nom de la t\xE2che choisie, pour l'enregistrement. */
function planningTaskValue() {
  const ref = document.getElementById('inputPlanningTask').value;
  const task = planningTaskByRef(ref);
  const select = document.getElementById('inputPlanningTask');
  const name = task ? task.name : (ref && select.selectedOptions[0] ? select.selectedOptions[0].textContent : '');
  return { planningTaskRef: ref, planningTask: name };
}

/** Le formulaire s'ouvre tout de suite ; la liste des t\xE2ches s'y ajoute d\xE8s qu'elle arrive. */
function preparePlanningField(currentRef, currentName) {
  fillPlanningSelect(currentRef, currentName);
  loadPlanningTasks(() => {
    const select = document.getElementById('inputPlanningTask');
    const editId = document.getElementById('editActionId').value;
    const action = editId && rawActionsData.find(a => String(a.id) === String(editId));
    fillPlanningSelect(select.value || (action ? action.planningTaskRef : '') || '', action ? action.planningTask : '');
  });
}

// ----------------------------------------------------------------------
// Liens de la carte (colonne \`file\`, un par ligne) : vignettes cliquables.
// ----------------------------------------------------------------------

/** Type d'un lien, pour son ic\xF4ne et sa couleur. */
function linkKind(url) {
  const u = String(url || '').toLowerCase();
  if (!u) return 'text';
  if (u.indexOf('docs.google.com/document') !== -1) return 'docs';
  if (u.indexOf('docs.google.com/spreadsheets') !== -1) return 'sheets';
  if (u.indexOf('docs.google.com/presentation') !== -1) return 'slides';
  if (u.indexOf('docs.google.com/forms') !== -1) return 'forms';
  if (/drive\\.google\\.com\\/drive\\/.*folders/.test(u)) return 'folder';
  if (/\\.pdf($|[?#])/.test(u)) return 'pdf';
  if (u.indexOf('drive.google.com') !== -1) return 'drive';
  if (/sharepoint\\.com|onedrive|office\\.com|\\.(docx?|xlsx?|pptx?)($|[?#])/.test(u)) return 'office';
  return 'web';
}

const LINK_KINDS = {
  docs: { icon: '\u{1F4C4}', label: 'Docs', bg: '#e8f0fe', tag: '#4285f4' },
  sheets: { icon: '\u{1F4CA}', label: 'Sheets', bg: '#e6f4ea', tag: '#0f9d58' },
  slides: { icon: '\u{1F4FD}\uFE0F', label: 'Slides', bg: '#fef7e0', tag: '#e8a600' },
  forms: { icon: '\u{1F4DD}', label: 'Forms', bg: '#f3e8fd', tag: '#7248b9' },
  folder: { icon: '\u{1F4C1}', label: 'Drive', bg: '#f1f3f4', tag: '#5f6368' },
  drive: { icon: '\u{1F5C2}\uFE0F', label: 'Drive', bg: '#f1f3f4', tag: '#5f6368' },
  pdf: { icon: '\u{1F4D5}', label: 'PDF', bg: '#fce8e6', tag: '#db4437' },
  office: { icon: '\u{1F4D8}', label: 'Office', bg: '#e7effa', tag: '#185abd' },
  web: { icon: '\u{1F310}', label: 'Web', bg: '#eef2ff', tag: '#6366f1' },
  text: { icon: '\u{1F4CE}', label: '', bg: '#f3f4f6', tag: '#6b7280' }
};

function linkHost(url) {
  const m = /^https?:\\/\\/([^/?#]+)/i.exec(url || '');
  return m ? m[1].replace(/^www\\./, '') : '';
}

/** Titre affich\xE9 : celui saisi, sinon d\xE9duit de l'URL. */
function linkLabel(link) {
  if (link.title) return link.title;
  const kind = linkKind(link.url);
  if (kind !== 'web' && kind !== 'office' && kind !== 'pdf' && LINK_KINDS[kind].label) return LINK_KINDS[kind].label;
  const path = String(link.url || '').replace(/[?#].*$/, '').split('/').filter(Boolean);
  const last = path.length > 2 ? decodeURIComponent(path[path.length - 1]) : '';
  return last || linkHost(link.url) || link.url;
}

function actionLinks(action) {
  if (Array.isArray(action.links)) return action.links;
  return String(action.file || '').split(/\\r?\\n/).map(v => v.trim()).filter(Boolean)
    .map(v => (safeUrl(v) ? { title: '', url: v } : { title: v, url: '' }));
}

/** Carte : les 3 premiers liens en mini-vignettes, puis \xAB +N \xBB. */
function cardLinksHtml(action) {
  const links = actionLinks(action);
  if (!links.length) return '';
  const minis = links.slice(0, 3).map(l => {
    const k = LINK_KINDS[linkKind(l.url)];
    const tip = escapeHtml(linkLabel(l) + (l.url ? '' : ' \u2014 ' + t('links.noUrl')));
    const url = safeUrl(l.url);
    return url
      ? \`<a class="mini-link" style="background:\${k.bg}" href="\${escapeHtml(url)}" target="_blank" rel="noopener" title="\${tip}" onclick="event.stopPropagation()" draggable="false">\${k.icon}</a>\`
      : \`<span class="mini-link" style="background:\${k.bg}" title="\${tip}">\${k.icon}</span>\`;
  }).join('');
  const more = links.length > 3 ? \`<span class="mini-more" title="\${escapeHtml(t('links.more', { n: links.length - 3 }))}">+\${links.length - 3}</span>\` : '';
  return \`<div class="card-links">\${minis}\${more}</div>\`;
}

// Fiche : liste de travail, enregistr\xE9e avec le reste du formulaire.
let formLinks = [];
let renamingLink = -1;

function setFormLinks(links) {
  formLinks = (links || []).map(l => ({ title: l.title || '', url: l.url || '' }));
  renamingLink = -1;
  hideLinkAddForm();
  renderLinkTiles();
}

function renderLinkTiles() {
  const grid = document.getElementById('linksGrid');
  document.getElementById('linksCount').textContent = formLinks.length ? \`(\${formLinks.length})\` : '';
  const readonly = typeof CAN_EDIT !== 'undefined' && !CAN_EDIT;
  grid.innerHTML = formLinks.map((l, i) => {
    const k = LINK_KINDS[linkKind(l.url)];
    const url = safeUrl(l.url);
    const caption = renamingLink === i
      ? \`<input type="text" class="link-rename" id="linkRename\${i}" value="\${escapeHtml(l.title || linkLabel(l))}">\`
      : \`<b title="\${escapeHtml(linkLabel(l))}">\${escapeHtml(linkLabel(l))}</b>\`;
    const tag = k.label ? \`<span class="link-tag" style="background:\${k.tag}">\${k.label}</span>\` : '';
    const acts = readonly ? '' : \`<span class="link-acts">
        <button type="button" title="\${escapeHtml(t('links.rename'))}" onclick="startRenameLink(\${i}, event)">\u270E</button>
        <button type="button" title="\${escapeHtml(t('links.remove'))}" onclick="removeLink(\${i}, event)">\u2715</button>
      </span>\`;
    const thumb = \`<span class="link-thumb" style="background:\${k.bg}">\${k.icon}\${tag}</span>\`;
    const body = \`\${thumb}<span class="link-cap">\${caption}<span>\${escapeHtml(url ? linkHost(url) : t('links.noUrl'))}</span></span>\`;
    return url && renamingLink !== i
      ? \`<div class="link-tile">\${acts}<a href="\${escapeHtml(url)}" target="_blank" rel="noopener">\${body}</a></div>\`
      : \`<div class="link-tile">\${acts}\${body}</div>\`;
  }).join('') + (readonly ? '' : \`<button type="button" class="link-add-tile" onclick="showLinkAddForm()"><span>\uFF0B</span>\${escapeHtml(t('links.add'))}</button>\`);
  if (renamingLink >= 0) {
    const input = document.getElementById('linkRename' + renamingLink);
    input.focus();
    input.select();
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); input.blur(); }
      if (e.key === 'Escape') { e.preventDefault(); renamingLink = -1; renderLinkTiles(); }
    });
    input.addEventListener('blur', () => {
      if (renamingLink < 0) return;
      formLinks[renamingLink].title = input.value.trim();
      renamingLink = -1;
      renderLinkTiles();
    });
  }
}

function startRenameLink(i, e) {
  e.stopPropagation();
  renamingLink = i;
  renderLinkTiles();
}

function removeLink(i, e) {
  e.stopPropagation();
  formLinks.splice(i, 1);
  renamingLink = -1;
  renderLinkTiles();
}

function showLinkAddForm() {
  document.getElementById('linkAddForm').hidden = false;
  document.getElementById('inputLinkUrl').focus();
}

function hideLinkAddForm() {
  document.getElementById('linkAddForm').hidden = true;
  document.getElementById('inputLinkUrl').value = '';
  document.getElementById('inputLinkTitle').value = '';
}

function addLinkFromForm() {
  const url = document.getElementById('inputLinkUrl').value.trim();
  const title = document.getElementById('inputLinkTitle').value.trim();
  if (!safeUrl(url)) {
    showToast(t('links.invalid'), true);
    return;
  }
  formLinks.push({ title, url });
  hideLinkAddForm();
  renderLinkTiles();
}

function onLinkAddKey(e) {
  if (e.key === 'Enter') { e.preventDefault(); addLinkFromForm(); }
  if (e.key === 'Escape') { e.preventDefault(); hideLinkAddForm(); }
}

/** Provenance de la carte (\xAB Google Tasks \xBB), cliquable vers l'\xE9l\xE9ment d'origine quand le lien est connu. */
function sourceLink(action) {
  const url = safeUrl(action.sourceUrl);
  const text = sourceText(action);
  const label = text ? \`\u{1F517} \${escapeHtml(text)}\` : '\u{1F517}';
  const title = [action.tasksAccount ? t('source.account', { email: action.tasksAccount }) : '', url ? t('source.open') : ''].filter(Boolean).join(' \xB7 ');
  if (url) return \`<a class="source-link" href="\${escapeHtml(url)}" target="_blank" rel="noopener" title="\${escapeHtml(title)}" onclick="event.stopPropagation()">\${label}</a>\`;
  return text ? \`<span class="badge-item source-link" title="\${escapeHtml(title)}">\${escapeHtml(text)}</span>\` : '';
}

/** \xAB Tasks de Paul \xBB quand le compte Google de la t\xE2che li\xE9e est connu, sinon la provenance brute. */
function sourceText(action) {
  if (!action.tasksAccount) return action.source || '';
  const first = String(action.tasksAccount).split('@')[0].split(/[._-]+/)[0] || action.tasksAccount;
  return t('source.tasksOf', { name: first.charAt(0).toUpperCase() + first.slice(1) });
}

function showActionSource(action) {
  const link = document.getElementById('actionSourceLink');
  const url = safeUrl(action && action.sourceUrl);
  link.style.display = url ? '' : 'none';
  link.href = url || '#';
  link.textContent = t('source.link') + (action && action.tasksAccount ? ' \xB7 ' + sourceText(action) : '');
  link.title = action && action.tasksAccount ? t('source.account', { email: action.tasksAccount }) : '';
}

function openModalForCreate() {
  fillProjectSelect('inputProject', '');
  fillLabelPicker([]);
  document.getElementById('editActionId').value = '';
  showActionSource(null);
  setPicker('inputOwner', []);
  document.getElementById('inputDescription').value = '';
  fillChoiceSelect('inputFrequency', 'frequency', '');
  setPicker('inputType', []);
  setDueDate('');
  setSelectValue('inputPriority', '', 'P2');
  setSelectValue('inputStatus', '', 'Not started');
  document.getElementById('inputComments').value = '';
  setFormLinks([]);
  preparePlanningField('', '');
  document.getElementById('modalTitle').textContent = t('modal.newActionTitle');
  document.getElementById('btnSubmitForm').textContent = t('action.createAction');
  document.getElementById('btnDeleteAction').style.display = 'none';
  document.getElementById('actionModal').classList.add('active');
}

function openModalForEdit(id) {
  const action = rawActionsData.find(a => String(a.id) === String(id));
  if (!action) return;

  fillProjectSelect('inputProject', action.project || '');
  fillLabelPicker(action.labels || []);
  document.getElementById('editActionId').value = action.id;
  showActionSource(action);
  setPicker('inputOwner', actionOwners(action).map(p => p.name));
  document.getElementById('inputDescription').value = action.description || '';
  fillChoiceSelect('inputFrequency', 'frequency', action.frequency);
  setPicker('inputType', splitTypes(action.type));
  setDueDate(action.dueDate);
  setSelectValue('inputPriority', action.priority, 'P2');
  setSelectValue('inputStatus', action.status, 'Not started');
  document.getElementById('inputComments').value = action.comments || '';
  setFormLinks(actionLinks(action));
  preparePlanningField(action.planningTaskRef || '', action.planningTask || '');

  document.getElementById('modalTitle').textContent = t('modal.editActionTitle', { id: action.id });
  document.getElementById('btnSubmitForm').textContent = t('action.updateAction');
  document.getElementById('btnDeleteAction').style.display = '';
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
  document.getElementById('gtasksReport').innerHTML = '';
  document.getElementById('settingsModal').classList.add('active');

  google.script.run
    .withSuccessHandler(function (enabled) { document.getElementById('gtasksAuto').checked = !!enabled; })
    .withFailureHandler(function () {})
    .api_getTasksAutoSync();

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
 * packages/backlog/src/install/index.ts) et enregistre directement son ID :
 * pas besoin de cliquer "Enregistrer" apr\xE8s.
 */
function handleInstall() {
  var status = document.getElementById('settingsStatus');
  status.textContent = t('common.loading');

  google.script.run
    .withSuccessHandler(function (r) {
      // openSettingsModal() efface settingsStatus \xE0 la fin de son chargement :
      // le compte rendu d'installation passe donc en t\xEAte du rapport de v\xE9rification.
      openSettingsModal();
      handleCheckSetup(r.alreadyConfigured ? t('install.alreadyDone') : t('install.done'));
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
      if (!r.dataSpreadsheetId) {
        report.innerHTML = head + '<div class="ko">' + escapeHtml(t('check.noData')) + '</div>';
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
      report.innerHTML = head + summary + '<ul>' + items + '</ul>';
    })
    .withFailureHandler(function (err) {
      report.textContent = t('common.error') + err.message;
    })
    .api_checkSetup();
}

/** Synchro Google Tasks \u2194 actions (voir packages/backlog/src/gtasks/). */
function handleSyncGoogleTasks() {
  var report = document.getElementById('gtasksReport');
  report.textContent = t('common.loading');
  google.script.run
    .withSuccessHandler(function (r) {
      report.innerHTML = '<div class="ok">' + escapeHtml(t('gtasks.done', r) + (r.linked || r.duplicatesRemoved ? t('gtasks.linked', r) : '') + (r.nextOccurrences ? t('gtasks.next', r) : '')) + '</div>';
      fetchServerData();
    })
    .withFailureHandler(function (err) {
      report.innerHTML = '<div class="ko">' + escapeHtml(t('common.error') + err.message) + '</div>';
    })
    .api_syncGoogleTasks();
}

function handleResolveOwnerEmails() {
  var report = document.getElementById('ownersReport');
  report.textContent = t('common.loading');
  google.script.run
    .withSuccessHandler(function (r) {
      var text = t('owners.done', r) + (r.unresolved.length ? t('owners.unresolved', { list: r.unresolved.join(', ') }) : '');
      report.innerHTML = '<div class="ok">' + escapeHtml(text) + '</div>';
      fetchServerData();
    })
    .withFailureHandler(function (err) {
      report.innerHTML = '<div class="ko">' + escapeHtml(t('common.error') + err.message) + '</div>';
    })
    .api_resolveOwnerEmails();
}

function handleToggleTasksAutoSync() {
  var box = document.getElementById('gtasksAuto');
  var report = document.getElementById('gtasksReport');
  report.textContent = t('common.saving');
  google.script.run
    .withSuccessHandler(function (enabled) {
      box.checked = !!enabled;
      report.textContent = t(enabled ? 'gtasks.autoOn' : 'gtasks.autoOff');
    })
    .withFailureHandler(function (err) {
      box.checked = !box.checked;
      report.innerHTML = '<div class="ko">' + escapeHtml(t('common.error') + err.message) + '</div>';
    })
    .api_setTasksAutoSync(box.checked);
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
let decisionRefData = { projects: [] };

let selectedDecProjects = [];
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
    .withSuccessHandler(data => { onLabelsLoaded(data); populateDecisionDropdowns(); })
    .withFailureHandler(() => {})
    .api_getDecisionRefData();
}

function populateDecisionDropdowns() {
  // Les projets viennent des labels Gmail, pas des d\xE9cisions existantes : on
  // doit pouvoir filtrer sur un projet qu'aucune d\xE9cision ne porte encore.
  fillCheckboxMenu('decProjectMenu', decisionRefData.projects.map(p => p.code), onDecProjectChange);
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

function onDecStatusChange() {
  const boxes = document.querySelectorAll('#decStatusMenu input:checked');
  selectedDecStatuses = Array.prototype.slice.call(boxes).map(cb => cb.value);
  updateLabel('decStatusBtnLabel', selectedDecStatuses, boxes, t('filter.all'), decisionStatusLabel);
  applyDecisionFilters();
}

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
  setFilterCount('decisionsFilterCount', selectedDecProjects.length + selectedDecStatuses.length);
  const search = foldAccents(document.getElementById('decFilterSearch').value);

  filteredDecisionsData = rawDecisionsData.filter(d => {
    const matchProject = selectedDecProjects.length === 0 ||
      selectedDecProjects.indexOf(d.projetPrincipal) !== -1;
    const matchStatus = selectedDecStatuses.length === 0 || selectedDecStatuses.indexOf(d.statut) !== -1;
    const matchSearch = !search ||
      [d.id, d.objet, d.decision, d.motif, d.alternativesEcartees]
        .some(field => field && foldAccents(field).indexOf(search) !== -1);

    return matchProject && matchStatus && matchSearch;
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
      <td>\${escapeHtml(d.dateEffet || '-')}</td>
      <td><span class="badge dec-\${escapeHtml(d.statut)}">\${escapeHtml(decisionStatusLabel(d.statut))}</span></td>
      <td><button class="btn-edit-row" style="cursor:pointer; border:none; background:none;">\u{1F50D}</button></td>
    \`;
    tr.querySelector('.btn-edit-row').addEventListener('click', () => openDecisionModalForEdit(d.id));
    tbody.appendChild(tr);
  });
}

// ----------------------------------------------------------------------
// Modal d\xE9cision. Les gardes serveur (immuabilit\xE9, transitions) restent
// la seule autorit\xE9 \u2014 l'UI se contente
// de ne pas proposer ce qui sera refus\xE9, et d'afficher le motif quand \xE7a
// l'est quand m\xEAme.
// ----------------------------------------------------------------------

const DECISION_FIELD_IDS = [
  'inputObjet', 'inputDecision', 'inputMotif', 'inputAlternatives',
  'inputProjetPrincipal', 'inputDecideurs', 'inputDateDecision',
  'inputDateEffet', 'inputDateRevue', 'inputConfidentiality'
];

function setDecisionFormReadonly(readonly) {
  DECISION_FIELD_IDS.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.disabled = readonly;
  });
  setPickerDisabled('inputProjetPrincipal', readonly);
  document.getElementById('decisionFrozenBanner').style.display = readonly ? 'block' : 'none';
  document.getElementById('btnSaveDecision').style.display = readonly ? 'none' : '';
}

function openDecisionModalForCreate(source) {
  document.getElementById('decisionModalTitle').textContent = t('decision.newTitle');
  document.getElementById('editDecisionId').value = '';
  document.getElementById('supersedesId').value = '';
  document.getElementById('decisionStatus').textContent = '';

  DECISION_FIELD_IDS.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = id === 'inputConfidentiality' ? 'restricted' : '';
  });
  fillProjectSelect('inputProjetPrincipal', '');

  // Pr\xE9-remplissage depuis la d\xE9cision remplac\xE9e (handleSupersedeDecision).
  if (source) {
    document.getElementById('inputObjet').value = source.subject || '';
    fillProjectSelect('inputProjetPrincipal', source.projectCode || '');
  }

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
  document.getElementById('decisionStatus').textContent = d.supersedes ? t('decision.replaces', { id: d.supersedes }) : '';

  document.getElementById('inputObjet').value = d.objet || '';
  document.getElementById('inputDecision').value = d.decision || '';
  document.getElementById('inputMotif').value = d.motif || '';
  document.getElementById('inputAlternatives').value = d.alternativesEcartees || '';
  fillProjectSelect('inputProjetPrincipal', d.projetPrincipal || '');
  document.getElementById('inputDecideurs').value = (d.decideurs || []).join(', ');
  document.getElementById('inputDateDecision').value = d.dateDecision || '';
  document.getElementById('inputDateEffet').value = d.dateEffet || '';
  document.getElementById('inputDateRevue').value = d.dateRevue || '';
  document.getElementById('inputConfidentiality').value = d.confidentiality || 'restricted';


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
    confidentiality: document.getElementById('inputConfidentiality').value
  };
}

function decisionFailure(err) {
  document.getElementById('decisionStatus').textContent = t('common.error') + err.message;
  showToast(err.message, true);
}

function handleDecisionSubmit() {
  const id = document.getElementById('editDecisionId').value;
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
      .withSuccessHandler(created => afterDecisionWrite(t('decision.saved', { id: created.id })))
      .withFailureHandler(decisionFailure);

    if (supersedes) runner.api_supersedeDecision(supersedes, input);
    else runner.api_createDecisionCandidate(input);
    return;
  }

  google.script.run
    .withSuccessHandler(() => afterDecisionWrite(t('decision.saved', { id })))
    .withFailureHandler(decisionFailure)
    .api_updateDecision(id, input);
}

function handleConfirmDecision() {
  const id = document.getElementById('editDecisionId').value;
  if (!id) return;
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
  openDecisionModalForCreate({
    subject: previous.objet,
    projectCode: previous.projetPrincipal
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

  // src/service/planning.ts
  function listPlanningTasks() {
    return getConfig().planningSpreadsheetIds.map((id) => {
      try {
        const { workbookName, tasks } = readPlanningTasks(id);
        return { id, name: workbookName, tasks };
      } catch (e) {
        return { id, name: id, tasks: [], error: String(e.message || e) };
      }
    });
  }

  // src/service/admin-model.ts
  var GLOBAL_ROLES = ["admin", "member"];
  var PROJECT_ROLES = ["admin", "editor", "viewer"];
  var USERS_SHEET = "Users";
  var USERS_HEADERS = ["Email", "Name", "Role", "Active", "Updated At", "Updated By"];
  var MEMBERS_SHEET = "ProjectMembers";
  var MEMBERS_HEADERS = ["Project Label ID", "Project", "Email", "Role", "Updated At", "Updated By"];
  function normalizeEmail(value) {
    const email = String(value || "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Adresse email invalide.");
    return email;
  }
  function oneOf(value, allowed, what) {
    const v = String(value || "").trim().toLowerCase();
    if (allowed.indexOf(v) === -1) throw new Error(`${what} inconnu : \xAB ${String(value || "")} \xBB.`);
    return v;
  }
  function isActive(value) {
    if (typeof value === "boolean") return value;
    return !/^(false|faux|non|no|0|inactif|inactive)$/i.test(String(value === void 0 || value === null ? "" : value).trim());
  }
  function parseUsers(rows) {
    const seen = {};
    const users = [];
    rows.forEach((row, i) => {
      if (!row.some((v) => String(v === void 0 || v === null ? "" : v).trim() !== "")) return;
      let email;
      try {
        email = normalizeEmail(row[0]);
      } catch {
        throw new Error(`Users, ligne ${i + 2} : adresse invalide.`);
      }
      if (seen[email]) throw new Error(`Users : \xAB ${email} \xBB appara\xEEt deux fois.`);
      seen[email] = true;
      users.push({
        email,
        name: String(row[1] || "").trim(),
        role: oneOf(row[2] || "member", GLOBAL_ROLES, "R\xF4le"),
        active: isActive(row[3] === "" || row[3] === void 0 ? true : row[3]),
        updatedAt: String(row[4] || ""),
        updatedBy: String(row[5] || "").trim().toLowerCase()
      });
    });
    return users;
  }
  function parseMembers(rows) {
    const seen = {};
    const members = [];
    rows.forEach((row, i) => {
      if (!row.some((v) => String(v === void 0 || v === null ? "" : v).trim() !== "")) return;
      const projectLabelId = String(row[0] || "").trim();
      if (!projectLabelId) throw new Error(`ProjectMembers, ligne ${i + 2} : projet manquant.`);
      let email;
      try {
        email = normalizeEmail(row[2]);
      } catch {
        throw new Error(`ProjectMembers, ligne ${i + 2} : adresse invalide.`);
      }
      const key = projectLabelId + "|" + email;
      if (seen[key]) throw new Error(`ProjectMembers : \xAB ${email} \xBB appara\xEEt deux fois dans le m\xEAme projet.`);
      seen[key] = true;
      members.push({
        projectLabelId,
        project: String(row[1] || "").trim(),
        email,
        role: oneOf(row[3], PROJECT_ROLES, "R\xF4le projet"),
        updatedAt: String(row[4] || ""),
        updatedBy: String(row[5] || "").trim().toLowerCase()
      });
    });
    return members;
  }
  function userRow(u) {
    return [u.email, u.name, u.role, u.active, u.updatedAt, u.updatedBy];
  }
  function memberRow(m) {
    return [m.projectLabelId, m.project, m.email, m.role, m.updatedAt, m.updatedBy];
  }
  function globalRoleOf(email, deployer2, users) {
    const e = String(email || "").trim().toLowerCase();
    if (!e) return "none";
    if (e === String(deployer2 || "").trim().toLowerCase()) return "admin";
    const user = users.find((u) => u.email === e);
    return user && user.active ? user.role : "none";
  }
  function projectRoleOf(email, deployer2, users, members, projectLabelId) {
    const global = globalRoleOf(email, deployer2, users);
    if (global === "admin") return "admin";
    if (global === "none") return "none";
    const e = String(email || "").trim().toLowerCase();
    const member = members.find((m) => m.projectLabelId === projectLabelId && m.email === e);
    return member ? member.role : "none";
  }
  function upsertUser(users, input, deployer2, now, by) {
    const email = normalizeEmail(input.email);
    const role = oneOf(input.role, GLOBAL_ROLES, "R\xF4le");
    const active = input.active === void 0 ? true : isActive(input.active);
    if (email === String(deployer2 || "").trim().toLowerCase() && (role !== "admin" || !active)) {
      throw new Error("Le compte qui a d\xE9ploy\xE9 l'application reste administrateur actif.");
    }
    const value = { email, name: String(input.name || "").trim(), role, active, updatedAt: now, updatedBy: String(by || "").trim().toLowerCase() };
    const next = users.map((u) => ({ ...u }));
    const i = next.findIndex((u) => u.email === email);
    if (i >= 0) next[i] = { ...value, name: value.name || next[i].name };
    else next.push(value);
    return next;
  }
  function removeUser(users, members, emailValue, deployer2) {
    const email = normalizeEmail(emailValue);
    if (email === String(deployer2 || "").trim().toLowerCase()) throw new Error("Le compte qui a d\xE9ploy\xE9 l'application ne peut pas \xEAtre retir\xE9.");
    if (!users.some((u) => u.email === email)) throw new Error(`Utilisateur \xAB ${email} \xBB introuvable.`);
    return { users: users.filter((u) => u.email !== email), members: members.filter((m) => m.email !== email) };
  }
  function upsertMember(members, users, input, deployer2, now, by) {
    const projectLabelId = String(input.projectLabelId || "").trim();
    if (!projectLabelId) throw new Error("Projet manquant.");
    const email = normalizeEmail(input.email);
    if (email !== String(deployer2 || "").trim().toLowerCase() && !users.some((u) => u.email === email)) {
      throw new Error(`\xAB ${email} \xBB n'est pas encore un utilisateur : ajoute-le d'abord dans Utilisateurs.`);
    }
    const value = {
      projectLabelId,
      project: String(input.project || "").trim(),
      email,
      role: oneOf(input.role, PROJECT_ROLES, "R\xF4le projet"),
      updatedAt: now,
      updatedBy: String(by || "").trim().toLowerCase()
    };
    const next = members.map((m) => ({ ...m }));
    const i = next.findIndex((m) => m.projectLabelId === projectLabelId && m.email === email);
    if (i >= 0) next[i] = value;
    else next.push(value);
    return next;
  }
  function removeMember(members, projectLabelId, emailValue) {
    const id = String(projectLabelId || "").trim();
    const email = normalizeEmail(emailValue);
    if (!members.some((m) => m.projectLabelId === id && m.email === email)) throw new Error(`\xAB ${email} \xBB n'est pas membre de ce projet.`);
    return members.filter((m) => !(m.projectLabelId === id && m.email === email));
  }

  // src/service/admin.ts
  function deployer() {
    return String(Session.getEffectiveUser().getEmail() || "").trim().toLowerCase();
  }
  function me() {
    return String(Session.getActiveUser().getEmail() || "").trim().toLowerCase();
  }
  function spreadsheet() {
    const id = getConfig().dataSpreadsheetId;
    if (!id) throw new Error("MyAssistant_Data n'est pas configur\xE9 : lance l'installation dans les R\xE9glages.");
    return SpreadsheetApp.openById(id);
  }
  function readRows(name, width) {
    const sheet = spreadsheet().getSheetByName(name);
    if (!sheet || sheet.getLastRow() < 2) return [];
    return sheet.getRange(2, 1, sheet.getLastRow() - 1, width).getValues();
  }
  function writeRows(name, headers, rows) {
    const ss = spreadsheet();
    const sheet = ss.getSheetByName(name) || ss.insertSheet(name);
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight("bold");
    sheet.setFrozenRows(1);
    const last = sheet.getLastRow();
    if (last > 1) sheet.getRange(2, 1, last - 1, headers.length).clearContent();
    if (rows.length) sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
  }
  function readUsers() {
    return parseUsers(readRows(USERS_SHEET, USERS_HEADERS.length));
  }
  function readMembers() {
    return parseMembers(readRows(MEMBERS_SHEET, MEMBERS_HEADERS.length));
  }
  function withLock(fn) {
    const lock = LockService.getScriptLock();
    lock.waitLock(3e4);
    try {
      return fn();
    } finally {
      lock.releaseLock();
    }
  }
  function assertGlobalAdmin(users) {
    if (globalRoleOf(me(), deployer(), users) !== "admin") throw new Error("R\xE9serv\xE9 aux administrateurs de l'application.");
  }
  function visibleMembers(users, members) {
    const email = me();
    const dep = deployer();
    if (globalRoleOf(email, dep, users) === "admin") return members;
    return members.filter((m) => projectRoleOf(email, dep, users, members, m.projectLabelId) === "admin");
  }
  function assertCanManage(users, members, projectLabelId) {
    if (projectRoleOf(me(), deployer(), users, members, projectLabelId) !== "admin") {
      throw new Error("R\xE9serv\xE9 aux administrateurs de l'application ou de ce projet.");
    }
  }
  function adminAccess() {
    const email = me();
    const users = readUsers();
    const globalRole = globalRoleOf(email, deployer(), users);
    const managesProjects = globalRole === "admin" || globalRole === "member" && readMembers().some((m) => m.email === email && m.role === "admin");
    return { email, globalRole, managesProjects };
  }
  function getAdminData() {
    const users = readUsers();
    const allMembers = readMembers();
    const email = me();
    const dep = deployer();
    const globalRole = globalRoleOf(email, dep, users);
    const canManage = (id) => projectRoleOf(email, dep, users, allMembers, id) === "admin";
    const managed = allMembers.filter((m) => canManage(m.projectLabelId)).map((m) => m.projectLabelId);
    if (globalRole !== "admin" && !managed.length) throw new Error("R\xE9serv\xE9 aux administrateurs de l'application ou d'un projet.");
    const visible = globalRole === "admin" ? allMembers : allMembers.filter((m) => managed.indexOf(m.projectLabelId) >= 0);
    const read = loadGmailLabels();
    const labels = read.labels || [];
    const projects = labels.filter((l) => globalRole === "admin" || canManage(l.id)).map((l) => ({ id: l.id, name: l.name, backgroundColor: l.backgroundColor, textColor: l.textColor }));
    visible.forEach((m) => {
      if (!projects.some((p) => p.id === m.projectLabelId)) projects.push({ id: m.projectLabelId, name: m.project || m.projectLabelId });
    });
    return {
      me: { email, globalRole },
      deployer: dep,
      // Un admin de projet voit les utilisateurs pour choisir les membres, sans pouvoir les modifier.
      users,
      members: visible.map((m) => {
        const label = labels.find((l) => l.id === m.projectLabelId);
        return label ? { ...m, project: label.name } : m;
      }),
      projects,
      projectsError: read.error
    };
  }
  function saveUser(input) {
    return withLock(() => {
      const users = readUsers();
      assertGlobalAdmin(users);
      const next = upsertUser(users, input, deployer(), (/* @__PURE__ */ new Date()).toISOString(), me());
      writeRows(USERS_SHEET, USERS_HEADERS, next.map(userRow));
      return next;
    });
  }
  function deleteUser(email) {
    return withLock(() => {
      const users = readUsers();
      assertGlobalAdmin(users);
      const next = removeUser(users, readMembers(), email, deployer());
      writeRows(USERS_SHEET, USERS_HEADERS, next.users.map(userRow));
      writeRows(MEMBERS_SHEET, MEMBERS_HEADERS, next.members.map(memberRow));
      return next;
    });
  }
  function saveProjectMember(input) {
    return withLock(() => {
      const users = readUsers();
      const members = readMembers();
      assertCanManage(users, members, String(input.projectLabelId || ""));
      const next = upsertMember(members, users, input, deployer(), (/* @__PURE__ */ new Date()).toISOString(), me());
      writeRows(MEMBERS_SHEET, MEMBERS_HEADERS, next.map(memberRow));
      return visibleMembers(users, next);
    });
  }
  function deleteProjectMember(projectLabelId, email) {
    return withLock(() => {
      const users = readUsers();
      const members = readMembers();
      assertCanManage(users, members, projectLabelId);
      const next = removeMember(members, projectLabelId, email);
      writeRows(MEMBERS_SHEET, MEMBERS_HEADERS, next.map(memberRow));
      return visibleMembers(users, next);
    });
  }

  // src/ui/admin.html
  var admin_default = '<base target="_top">\n<style>/*__CSS__*/</style>\n<style>/*__ADMIN_CSS__*/</style>\n\n<header>\n  <div class="logo-area">\n    <h1><svg class="logo-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"></rect><path d="M8 7v7"></path><path d="M12 7v4"></path><path d="M16 7v9"></path></svg><span>MyAssistant-Backlog</span></h1>\n    <span class="admin-title" data-i18n="admin.title"></span>\n  </div>\n  <div class="filters-area">\n    <a id="backLink" class="btn-secondary admin-back" href="#" data-i18n="admin.back"></a>\n  </div>\n</header>\n\n<main class="admin-main">\n  <div id="adminError" class="admin-error" hidden></div>\n\n  <section id="usersPanel" class="admin-panel" hidden>\n    <div class="admin-panel-head">\n      <h2 data-i18n="admin.users"></h2>\n      <span class="admin-hint" data-i18n="admin.usersHint"></span>\n    </div>\n    <table class="admin-table">\n      <thead><tr><th data-i18n="admin.email"></th><th data-i18n="admin.name"></th><th data-i18n="admin.role"></th><th data-i18n="admin.active"></th><th></th></tr></thead>\n      <tbody id="usersBody"></tbody>\n    </table>\n    <form class="admin-form" onsubmit="addUser(event)">\n      <input id="newUserEmail" type="email" required data-i18n-placeholder="admin.emailPlaceholder" list="directoryList" oninput="searchDirectory(this.value)" autocomplete="off">\n      <input id="newUserName" type="text" data-i18n-placeholder="admin.namePlaceholder">\n      <select id="newUserRole"><option value="member" data-i18n="role.member"></option><option value="admin" data-i18n="role.admin"></option></select>\n      <button type="submit" class="btn-primary" data-i18n="admin.addUser"></button>\n    </form>\n    <datalist id="directoryList"></datalist>\n  </section>\n\n  <section id="membersPanel" class="admin-panel" hidden>\n    <div class="admin-panel-head">\n      <h2 data-i18n="admin.members"></h2>\n      <span class="admin-hint" data-i18n="admin.membersHint"></span>\n    </div>\n    <div class="admin-project-pick">\n      <input id="projectFilter" type="text" data-i18n-placeholder="admin.projectFilter" oninput="renderProjects()">\n      <div id="projectList" class="admin-project-list"></div>\n    </div>\n    <div id="projectMembers" class="admin-project-members"></div>\n  </section>\n</main>\n\n<div id="toast"></div>\n\n<script>/*__ADMIN_JS__*/<\/script>\n';

  // src/ui/admin.css
  var admin_default2 = "/* Page Administration : m\xEAmes en-t\xEAte et boutons que le tableau, contenu en panneaux blancs. */\nbody { overflow-y: auto; }\n.admin-title { color: #fff; font-weight: 600; opacity: 0.85; margin-left: 4px; }\n.admin-back { text-decoration: none; display: inline-flex; align-items: center; height: 32px; padding: 0 12px; border-radius: 6px; background: rgba(255, 255, 255, 0.2); color: #fff; border: none; font-size: 14px; font-weight: 500; }\n.admin-back:hover { background: rgba(255, 255, 255, 0.3); }\n.admin-panel .btn-primary { background: #0c66e4; color: #fff; border: none; border-radius: 6px; height: 30px; padding: 0 14px; font-weight: 600; cursor: pointer; }\n.admin-panel .btn-primary:hover { background: #0055cc; }\n.admin-main { max-width: 1100px; margin: 0 auto; padding: 20px 16px 40px; display: grid; gap: 20px; }\n.admin-panel { background: #fff; border-radius: 12px; padding: 16px 20px; box-shadow: 0 1px 2px rgba(9, 30, 66, 0.25); color: var(--trello-text, #172b4d); }\n.admin-panel-head { display: flex; align-items: baseline; gap: 12px; flex-wrap: wrap; margin-bottom: 10px; }\n.admin-panel-head h2 { font-size: 16px; margin: 0; }\n.admin-hint { color: #626f86; font-size: 12px; }\n.admin-error { background: #ffeceb; color: #ae2e24; border-radius: 8px; padding: 10px 14px; }\n.admin-table { width: 100%; border-collapse: collapse; font-size: 13px; }\n.admin-table th { text-align: left; color: #626f86; font-weight: 600; padding: 6px 8px; border-bottom: 1px solid #dcdfe4; }\n.admin-table td { padding: 6px 8px; border-bottom: 1px solid #f1f2f4; vertical-align: middle; }\n.admin-table select, .admin-form input, .admin-form select, .admin-project-pick input, .member-form select {\n  height: 30px; border: 1px solid #c1c7d0; border-radius: 6px; padding: 0 8px; font-size: 13px; background: #fff;\n}\n.admin-form, .member-form { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 12px; }\n.admin-form input[type=email] { flex: 1 1 220px; }\n.admin-form input[type=text] { flex: 1 1 160px; }\n.admin-fixed { color: #626f86; font-size: 12px; }\n.link-danger { background: none; border: none; color: #ae2e24; cursor: pointer; font-size: 12px; }\n.link-danger:hover { text-decoration: underline; }\n.admin-project-pick { display: flex; flex-direction: column; gap: 8px; }\n.admin-project-list { display: flex; flex-wrap: wrap; gap: 6px; max-height: 120px; overflow-y: auto; }\n.project-chip { border: none; border-radius: 4px; padding: 4px 10px; font-size: 12px; cursor: pointer; background: #dfe1e6; color: #172b4d; }\n.project-chip.selected { outline: 2px solid #0c66e4; outline-offset: 1px; }\n.project-chip .count { opacity: 0.7; margin-left: 4px; }\n.admin-project-members { margin-top: 14px; }\n.admin-project-members h3 { font-size: 14px; margin: 0 0 6px; }\n.admin-empty { color: #626f86; font-size: 13px; }\n.inactive td { color: #8590a2; }\n";

  // src/ui/admin.js
  var admin_default3 = "// Page Administration de backlog : utilisateurs de l'application et membres\n// de chaque projet (service/admin.ts). `APP_URL` est inject\xE9 par doGet.\n\nconst LANG_STORAGE_KEY = 'myassistant_lang';\nconst STRINGS = {\n  fr: {\n    'admin.title': 'Administration',\n    'admin.back': '\u2190 Retour au backlog',\n    'admin.users': 'Utilisateurs',\n    'admin.usersHint': 'Les personnes qui peuvent utiliser l\\'application. Un administrateur g\xE8re tout ; un membre n\\'acc\xE8de qu\\'aux projets o\xF9 il est inscrit.',\n    'admin.email': 'Email',\n    'admin.name': 'Nom',\n    'admin.role': 'R\xF4le',\n    'admin.active': 'Actif',\n    'admin.emailPlaceholder': 'adresse@domaine.com (ou un nom, pour chercher)',\n    'admin.namePlaceholder': 'Nom (facultatif)',\n    'admin.addUser': 'Ajouter',\n    'admin.remove': 'Retirer',\n    'admin.deployer': 'Propri\xE9taire de l\\'app, toujours administrateur',\n    'admin.members': 'Membres des projets',\n    'admin.membersHint': 'Choisis un projet (label Gmail), puis inscris des utilisateurs avec leur r\xF4le sur ce projet.',\n    'admin.projectFilter': 'Filtrer les projets\u2026',\n    'admin.pickProject': 'Choisis un projet ci-dessus.',\n    'admin.noMembers': 'Aucun membre pour l\\'instant.',\n    'admin.addMember': 'Inscrire',\n    'admin.pickUser': 'Utilisateur\u2026',\n    'admin.confirmRemoveUser': 'Retirer {email} de l\\'application et de tous ses projets ?',\n    'admin.saved': 'Enregistr\xE9',\n    'admin.loading': 'Chargement\u2026',\n    'role.admin': 'Administrateur',\n    'role.member': 'Membre',\n    'prole.admin': 'Chef de projet (admin)',\n    'prole.editor': '\xC9diteur',\n    'prole.viewer': 'Lecteur',\n    'yes': 'Oui',\n    'no': 'Non'\n  },\n  en: {\n    'admin.title': 'Administration',\n    'admin.back': '\u2190 Back to backlog',\n    'admin.users': 'Users',\n    'admin.usersHint': 'People who can use the app. An administrator manages everything; a member only reaches the projects they belong to.',\n    'admin.email': 'Email',\n    'admin.name': 'Name',\n    'admin.role': 'Role',\n    'admin.active': 'Active',\n    'admin.emailPlaceholder': 'name@domain.com (or a name, to search)',\n    'admin.namePlaceholder': 'Name (optional)',\n    'admin.addUser': 'Add',\n    'admin.remove': 'Remove',\n    'admin.deployer': 'App owner, always administrator',\n    'admin.members': 'Project members',\n    'admin.membersHint': 'Pick a project (Gmail label), then add users with their role on that project.',\n    'admin.projectFilter': 'Filter projects\u2026',\n    'admin.pickProject': 'Pick a project above.',\n    'admin.noMembers': 'No members yet.',\n    'admin.addMember': 'Add',\n    'admin.pickUser': 'User\u2026',\n    'admin.confirmRemoveUser': 'Remove {email} from the app and all their projects?',\n    'admin.saved': 'Saved',\n    'admin.loading': 'Loading\u2026',\n    'role.admin': 'Administrator',\n    'role.member': 'Member',\n    'prole.admin': 'Project manager (admin)',\n    'prole.editor': 'Editor',\n    'prole.viewer': 'Viewer',\n    'yes': 'Yes',\n    'no': 'No'\n  }\n};\n\nlet currentLang = 'fr';\ntry { currentLang = localStorage.getItem(LANG_STORAGE_KEY) || (navigator.language && navigator.language.indexOf('fr') === 0 ? 'fr' : 'en'); } catch (e) { /* stockage indisponible */ }\n\nfunction t(key, vars) {\n  let str = (STRINGS[currentLang] && STRINGS[currentLang][key]) || STRINGS.fr[key] || key;\n  if (vars) Object.keys(vars).forEach(k => { str = str.replace('{' + k + '}', vars[k]); });\n  return str;\n}\n\nfunction applyTranslations() {\n  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });\n  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => { el.placeholder = t(el.dataset.i18nPlaceholder); });\n}\n\nfunction escapeHtml(str) {\n  if (str === undefined || str === null) return '';\n  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\"/g, '&quot;');\n}\n\nfunction showToast(message, isError) {\n  const toast = document.getElementById('toast');\n  toast.textContent = message;\n  toast.style.background = isError ? '#dc2626' : '#1f2937';\n  toast.style.display = 'block';\n  setTimeout(() => { toast.style.display = 'none'; }, 3000);\n}\n\nfunction call(name, ...args) {\n  return new Promise((resolve, reject) => {\n    google.script.run.withSuccessHandler(resolve).withFailureHandler(e => reject(e))[name](...args);\n  });\n}\n\nfunction fail(e) {\n  showToast((e && e.message) || String(e), true);\n}\n\nlet data = null;\nlet selectedProjectId = '';\n\nwindow.addEventListener('DOMContentLoaded', () => {\n  applyTranslations();\n  document.getElementById('backLink').href = typeof APP_URL === 'string' && APP_URL ? APP_URL : '#';\n  load();\n});\n\nfunction load() {\n  call('api_getAdminData').then(d => {\n    data = d;\n    render();\n  }).catch(e => {\n    const box = document.getElementById('adminError');\n    box.textContent = (e && e.message) || String(e);\n    box.hidden = false;\n  });\n}\n\nfunction render() {\n  const isAdmin = data.me.globalRole === 'admin';\n  document.getElementById('usersPanel').hidden = !isAdmin;\n  document.getElementById('membersPanel').hidden = false;\n  if (data.projectsError) {\n    const box = document.getElementById('adminError');\n    box.textContent = data.projectsError;\n    box.hidden = false;\n  }\n  if (isAdmin) renderUsers();\n  renderProjects();\n  renderMembers();\n}\n\nfunction userName(email) {\n  const u = data.users.find(x => x.email === email);\n  return u && u.name ? u.name : '';\n}\n\nfunction renderUsers() {\n  const rows = [];\n  if (!data.users.some(u => u.email === data.deployer)) {\n    rows.push(`<tr><td>${escapeHtml(data.deployer)}</td><td></td><td>${t('role.admin')}</td><td>${t('yes')}</td><td class=\"admin-fixed\">${t('admin.deployer')}</td></tr>`);\n  }\n  data.users.forEach(u => {\n    const fixed = u.email === data.deployer;\n    const enc = encodeURIComponent(u.email);\n    rows.push(`<tr class=\"${u.active ? '' : 'inactive'}\">\n      <td>${escapeHtml(u.email)}</td>\n      <td>${escapeHtml(u.name)}</td>\n      <td>${fixed ? t('role.admin') : `<select onchange=\"updateUser('${enc}', { role: this.value })\">\n        <option value=\"member\"${u.role === 'member' ? ' selected' : ''}>${t('role.member')}</option>\n        <option value=\"admin\"${u.role === 'admin' ? ' selected' : ''}>${t('role.admin')}</option></select>`}</td>\n      <td>${fixed ? t('yes') : `<input type=\"checkbox\"${u.active ? ' checked' : ''} onchange=\"updateUser('${enc}', { active: this.checked })\">`}</td>\n      <td>${fixed ? `<span class=\"admin-fixed\">${t('admin.deployer')}</span>` : `<button class=\"link-danger\" onclick=\"deleteUser('${enc}')\">${t('admin.remove')}</button>`}</td>\n    </tr>`);\n  });\n  document.getElementById('usersBody').innerHTML = rows.join('');\n}\n\nlet directoryTimer = null;\nfunction searchDirectory(value) {\n  clearTimeout(directoryTimer);\n  const q = String(value || '').trim();\n  if (q.length < 2 || q.indexOf('@') > 0) return;\n  directoryTimer = setTimeout(() => {\n    call('api_searchPeople', q).then(res => {\n      peopleFound = res.people || [];\n      document.getElementById('directoryList').innerHTML = peopleFound\n        .filter(p => p.email)\n        .map(p => `<option value=\"${escapeHtml(p.email)}\">${escapeHtml(p.name)}</option>`).join('');\n    }).catch(() => {});\n  }, 300);\n}\nlet peopleFound = [];\n\nfunction addUser(event) {\n  event.preventDefault();\n  const email = document.getElementById('newUserEmail').value.trim();\n  const found = peopleFound.find(p => p.email && p.email.toLowerCase() === email.toLowerCase());\n  const name = document.getElementById('newUserName').value.trim() || (found ? found.name : '');\n  const role = document.getElementById('newUserRole').value;\n  call('api_saveUser', { email, name, role, active: true }).then(users => {\n    data.users = users;\n    document.getElementById('newUserEmail').value = '';\n    document.getElementById('newUserName').value = '';\n    renderUsers();\n    renderMembers();\n    showToast(t('admin.saved'));\n  }).catch(fail);\n}\n\nfunction updateUser(encEmail, patch) {\n  const email = decodeURIComponent(encEmail);\n  const u = data.users.find(x => x.email === email);\n  if (!u) return;\n  call('api_saveUser', Object.assign({ email: u.email, name: u.name, role: u.role, active: u.active }, patch)).then(users => {\n    data.users = users;\n    renderUsers();\n    showToast(t('admin.saved'));\n  }).catch(e => { fail(e); renderUsers(); });\n}\n\nfunction deleteUser(encEmail) {\n  const email = decodeURIComponent(encEmail);\n  if (!confirm(t('admin.confirmRemoveUser', { email }))) return;\n  call('api_deleteUser', email).then(res => {\n    data.users = res.users;\n    data.members = res.members;\n    renderUsers();\n    renderProjects();\n    renderMembers();\n  }).catch(fail);\n}\n\nfunction renderProjects() {\n  const filter = document.getElementById('projectFilter').value.trim().toLowerCase();\n  const counts = {};\n  data.members.forEach(m => { counts[m.projectLabelId] = (counts[m.projectLabelId] || 0) + 1; });\n  const projects = data.projects\n    .filter(p => !filter || p.name.toLowerCase().indexOf(filter) >= 0)\n    // Les projets qui ont d\xE9j\xE0 des membres d'abord.\n    .sort((a, b) => ((counts[b.id] ? 1 : 0) - (counts[a.id] ? 1 : 0)) || a.name.localeCompare(b.name));\n  document.getElementById('projectList').innerHTML = projects.map(p => {\n    const style = p.backgroundColor ? ` style=\"background:${escapeHtml(p.backgroundColor)};color:${escapeHtml(p.textColor || '#000')}\"` : '';\n    return `<button type=\"button\" class=\"project-chip${p.id === selectedProjectId ? ' selected' : ''}\"${style} onclick=\"selectProject('${encodeURIComponent(p.id)}')\">${escapeHtml(p.name)}${counts[p.id] ? `<span class=\"count\">\xB7 ${counts[p.id]}</span>` : ''}</button>`;\n  }).join('');\n}\n\nfunction selectProject(encId) {\n  selectedProjectId = decodeURIComponent(encId);\n  renderProjects();\n  renderMembers();\n}\n\nfunction roleOptions(selected) {\n  return ['admin', 'editor', 'viewer'].map(r => `<option value=\"${r}\"${r === selected ? ' selected' : ''}>${t('prole.' + r)}</option>`).join('');\n}\n\nfunction renderMembers() {\n  const box = document.getElementById('projectMembers');\n  const project = data.projects.find(p => p.id === selectedProjectId);\n  if (!project) { box.innerHTML = `<p class=\"admin-empty\">${t('admin.pickProject')}</p>`; return; }\n  const members = data.members.filter(m => m.projectLabelId === project.id);\n  const pid = encodeURIComponent(project.id);\n  const rows = members.map(m => {\n    const enc = encodeURIComponent(m.email);\n    return `<tr><td>${escapeHtml(m.email)}</td><td>${escapeHtml(userName(m.email))}</td>\n      <td><select onchange=\"saveMember('${pid}', '${enc}', this.value)\">${roleOptions(m.role)}</select></td>\n      <td><button class=\"link-danger\" onclick=\"deleteMember('${pid}', '${enc}')\">${t('admin.remove')}</button></td></tr>`;\n  }).join('');\n  const candidates = [data.deployer].concat(data.users.filter(u => u.active).map(u => u.email))\n    .filter((e, i, all) => all.indexOf(e) === i && !members.some(m => m.email === e));\n  box.innerHTML = `<h3>${escapeHtml(project.name)}</h3>\n    ${members.length ? `<table class=\"admin-table\"><thead><tr><th>${t('admin.email')}</th><th>${t('admin.name')}</th><th>${t('admin.role')}</th><th></th></tr></thead><tbody>${rows}</tbody></table>` : `<p class=\"admin-empty\">${t('admin.noMembers')}</p>`}\n    <form class=\"member-form\" onsubmit=\"addMember(event)\">\n      <select id=\"newMemberEmail\" required><option value=\"\">${t('admin.pickUser')}</option>${candidates.map(e => `<option value=\"${escapeHtml(e)}\">${escapeHtml(userName(e) ? userName(e) + ' \xB7 ' + e : e)}</option>`).join('')}</select>\n      <select id=\"newMemberRole\">${roleOptions('editor')}</select>\n      <button type=\"submit\" class=\"btn-primary\">${t('admin.addMember')}</button>\n    </form>`;\n}\n\nfunction addMember(event) {\n  event.preventDefault();\n  const email = document.getElementById('newMemberEmail').value;\n  if (!email) return;\n  saveMember(encodeURIComponent(selectedProjectId), encodeURIComponent(email), document.getElementById('newMemberRole').value);\n}\n\nfunction saveMember(encProject, encEmail, role) {\n  const projectLabelId = decodeURIComponent(encProject);\n  const project = data.projects.find(p => p.id === projectLabelId);\n  call('api_saveProjectMember', { projectLabelId, project: project ? project.name : '', email: decodeURIComponent(encEmail), role }).then(members => {\n    data.members = mergeMembers(members);\n    renderProjects();\n    renderMembers();\n    showToast(t('admin.saved'));\n  }).catch(e => { fail(e); renderMembers(); });\n}\n\nfunction deleteMember(encProject, encEmail) {\n  call('api_deleteProjectMember', decodeURIComponent(encProject), decodeURIComponent(encEmail)).then(members => {\n    data.members = mergeMembers(members);\n    renderProjects();\n    renderMembers();\n  }).catch(fail);\n}\n\n/** Le serveur renvoie toute la liste ; un admin de projet ne garde que celle des projets qu'il g\xE8re. */\nfunction mergeMembers(all) {\n  if (data.me.globalRole === 'admin') return all;\n  const ids = data.projects.map(p => p.id);\n  return all.filter(m => ids.indexOf(m.projectLabelId) >= 0);\n}\n";

  // src/main.ts
  function doGet(e) {
    const appUrl = JSON.stringify(ScriptApp.getService().getUrl() || "").replace(/</g, "\\u003c");
    const admin = !!(e && e.parameter && e.parameter.page === "admin");
    const page = admin ? String(admin_default).replace("/*__CSS__*/", () => String(styles_default)).replace("/*__ADMIN_CSS__*/", () => String(admin_default2)).replace("/*__ADMIN_JS__*/", () => `var APP_URL = ${appUrl};
` + String(admin_default3)) : String(ui_default).replace("/*__CSS__*/", () => String(styles_default)).replace("/*__JS__*/", () => `var APP_URL = ${appUrl};
` + String(client_default));
    return HtmlService.createHtmlOutput(page).setTitle(admin ? "MyAssistant-Backlog \xB7 Administration" : "MyAssistant-Backlog").addMetaTag("viewport", "width=device-width, initial-scale=1").setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  }
  function onSyncGoogleTasks() {
    syncGoogleTasksTrigger();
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
    deleteAction(id) {
      return deleteAction(id);
    },
    updateActionStatus(id, newStatus) {
      return updateActionStatus(id, newStatus);
    },
    // --- DECISIONS (§7, D-014, D-022) --------------------------------------------
    getDecisionsData() {
      return listDecisions();
    },
    /** Recherche déterministe par projet, statut et texte, sans IA ni index. */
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
    getDecisionRefData() {
      return listDecisionRefData();
    },
    /** Champ Owner : « @dia » cherche dans l'annuaire Google Workspace. */
    resolveOwnerEmails() {
      return resolveOwnerEmails();
    },
    /** Tâches des classeurs planning du réglage « Plannings », pour relier une action (D-026). */
    getPlanningTasks() {
      return listPlanningTasks();
    },
    searchPeople(query) {
      return searchDirectory(query);
    },
    /** Pastille de l'en-tête : nom, email et photo de l'utilisateur connecté. */
    getCurrentUser() {
      return currentUser();
    },
    // --- Administration : utilisateurs et membres des projets ---------------------
    getAdminAccess() {
      return adminAccess();
    },
    getAdminData() {
      return getAdminData();
    },
    saveUser(input) {
      return saveUser(input);
    },
    deleteUser(email) {
      return deleteUser(email);
    },
    saveProjectMember(input) {
      return saveProjectMember(input);
    },
    deleteProjectMember(projectLabelId, email) {
      return deleteProjectMember(projectLabelId, email);
    },
    /** Un seul réglage (D-022) : l'ID de MyAssistant_Data, le seul classeur que backlog lit. */
    getConfigFields() {
      return CONFIG_FIELDS.filter((f) => f.key === "DATA_SPREADSHEET_ID" || f.key === "PLANNING_SPREADSHEET_IDS");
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
    /** « Vérifier l'installation » : onglets présents, manquants ou incomplets dans MyAssistant_Data. */
    checkSetup() {
      return checkBacklogSetup();
    },
    // --- Google Tasks (D-023) ----------------------------------------------------
    syncGoogleTasks() {
      return syncGoogleTasks();
    },
    getTasksAutoSync() {
      return isAutoSyncEnabled();
    },
    setTasksAutoSync(enabled) {
      return setAutoSync(enabled);
    }
  };
  return __toCommonJS(main_exports);
})();
function doGet(e) { return App.doGet(e); }
function api_getActionsData() { return App.api.getActionsData(); }
function api_createAction(p) { return App.api.createAction(p); }
function api_updateAction(p) { return App.api.updateAction(p); }
function api_updateActionStatus(id, status) { return App.api.updateActionStatus(id, status); }
function api_deleteAction(id) { return App.api.deleteAction(id); }
function api_getDecisionsData() { return App.api.getDecisionsData(); }
function api_searchDecisions(q) { return App.api.searchDecisions(q); }
function api_createDecisionCandidate(input) { return App.api.createDecisionCandidate(input); }
function api_updateDecision(id, patch) { return App.api.updateDecision(id, patch); }
function api_confirmDecision(id) { return App.api.confirmDecision(id); }
function api_supersedeDecision(id, input) { return App.api.supersedeDecision(id, input); }
function api_revokeDecision(id) { return App.api.revokeDecision(id); }
function api_getDecisionRefData() { return App.api.getDecisionRefData(); }
function api_searchPeople(q) { return App.api.searchPeople(q); }
function api_getCurrentUser() { return App.api.getCurrentUser(); }
function api_getAdminAccess() { return App.api.getAdminAccess(); }
function api_getAdminData() { return App.api.getAdminData(); }
function api_saveUser(input) { return App.api.saveUser(input); }
function api_deleteUser(email) { return App.api.deleteUser(email); }
function api_saveProjectMember(input) { return App.api.saveProjectMember(input); }
function api_deleteProjectMember(projectId, email) { return App.api.deleteProjectMember(projectId, email); }
function api_getPlanningTasks() { return App.api.getPlanningTasks(); }
function api_resolveOwnerEmails() { return App.api.resolveOwnerEmails(); }
function api_getConfigFields() { return App.api.getConfigFields(); }
function api_getConfigValues() { return App.api.getConfigValues(); }
function api_setConfigValues(values) { return App.api.setConfigValues(values); }
function api_installBacklog() { return App.api.installBacklog(); }
function api_checkSetup() { return App.api.checkSetup(); }
function onSyncGoogleTasks() { return App.onSyncGoogleTasks(); }
function api_syncGoogleTasks() { return App.api.syncGoogleTasks(); }
function api_getTasksAutoSync() { return App.api.getTasksAutoSync(); }
function api_setTasksAutoSync(enabled) { return App.api.setTasksAutoSync(enabled); }
function version() { return BUILD_INFO; }
