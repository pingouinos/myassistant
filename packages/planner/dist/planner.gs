/**
 * ⚠️ CODE GÉNÉRÉ — NE PAS MODIFIER DANS L'ÉDITEUR APPS SCRIPT
 * Source : github.com/pingouinos/myassistant (packages/planner)
 * Build   : e860384 — 2026-10-14T12:35:47.222Z
 */
var BUILD_INFO = { sha: 'e860384', date: '2026-10-14T12:35:47.222Z' };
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
    doGet: () => doGet
  });

  // src/scheduling/index.ts
  function isoToDate(iso) {
    const parts = String(iso).split("-");
    return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  }
  function daysBetweenIso(startIso, endIso) {
    const msPerDay = 24 * 60 * 60 * 1e3;
    return Math.round((isoToDate(endIso).getTime() - isoToDate(startIso).getTime()) / msPerDay);
  }
  function addDaysIso(iso, days) {
    const d = isoToDate(iso);
    d.setDate(d.getDate() + days);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }
  function cascadeSchedule(tasks, seedIds, includeSeedItself) {
    if (!seedIds.length) return [];
    const byId = {};
    tasks.forEach((t) => byId[t.id] = t);
    const hasChildrenIds = {};
    tasks.forEach((t) => {
      if (t.parent) hasChildrenIds[t.parent] = true;
    });
    const dependents = {};
    tasks.forEach((t) => {
      (t.dependencies || []).forEach((depId) => {
        if (!dependents[depId]) dependents[depId] = [];
        dependents[depId].push(t.id);
      });
    });
    const affected = {};
    const queue = includeSeedItself ? seedIds.slice() : [];
    if (!includeSeedItself) {
      seedIds.forEach((id) => (dependents[id] || []).forEach((d) => queue.push(d)));
    }
    while (queue.length) {
      const current = queue.shift();
      if (affected[current]) continue;
      affected[current] = true;
      (dependents[current] || []).forEach((d) => queue.push(d));
    }
    const affectedIds = Object.keys(affected);
    if (!affectedIds.length) return [];
    const indegree = {};
    affectedIds.forEach((id) => indegree[id] = 0);
    affectedIds.forEach((id) => {
      (byId[id].dependencies || []).forEach((depId) => {
        if (affected[depId]) indegree[id]++;
      });
    });
    const ready = affectedIds.filter((id) => indegree[id] === 0);
    const order = [];
    while (ready.length) {
      const id = ready.shift();
      order.push(id);
      (dependents[id] || []).forEach((nextId) => {
        if (affected[nextId]) {
          indegree[nextId]--;
          if (indegree[nextId] === 0) ready.push(nextId);
        }
      });
    }
    const updated = [];
    order.forEach((id) => {
      const t = byId[id];
      if (!t) return;
      if (hasChildrenIds[t.id]) return;
      if (t.locked) return;
      const deps = (t.dependencies || []).map((d) => byId[d]).filter(Boolean);
      if (!deps.length) return;
      let maxEnd = null;
      for (const d of deps) {
        if (!maxEnd || d.end > maxEnd) maxEnd = d.end;
      }
      if (!maxEnd || maxEnd <= t.start) return;
      const durationDays = daysBetweenIso(t.start, t.end);
      const newStart = maxEnd;
      const newEnd = addDaysIso(newStart, durationDays);
      if (newStart === t.start && newEnd === t.end) return;
      t.start = newStart;
      t.end = newEnd;
      updated.push({ id: t.id, start: newStart, end: newEnd });
    });
    return updated;
  }
  function computeTaskConflict(t, byId) {
    if (!t.locked) return false;
    let maxEnd = null;
    for (const depId of t.dependencies || []) {
      const d = byId[depId];
      if (d && (!maxEnd || d.end > maxEnd)) maxEnd = d.end;
    }
    return !!maxEnd && maxEnd > t.start;
  }
  function computeLockConflicts(tasks) {
    const byId = {};
    tasks.forEach((t) => byId[t.id] = t);
    const lockedStatus = [];
    tasks.forEach((t) => {
      t.conflict = computeTaskConflict(t, byId);
      if (t.locked) lockedStatus.push({ id: t.id, conflict: t.conflict });
    });
    return lockedStatus;
  }
  function computeCriticalPath(tasks) {
    const hasChildrenIds = {};
    tasks.forEach((t) => {
      if (t.parent) hasChildrenIds[t.parent] = true;
    });
    const leaves = tasks.filter((t) => !hasChildrenIds[t.id]);
    if (!leaves.length) return { criticalTaskIds: [], criticalLinks: [], projectEnd: null };
    const byId = {};
    leaves.forEach((t) => byId[t.id] = t);
    const durationById = {};
    leaves.forEach((t) => durationById[t.id] = Math.max(0, daysBetweenIso(t.start, t.end)));
    const dependents = {};
    leaves.forEach((t) => {
      (t.dependencies || []).forEach((depId) => {
        if (!byId[depId]) return;
        if (!dependents[depId]) dependents[depId] = [];
        dependents[depId].push(t.id);
      });
    });
    const indegree = {};
    leaves.forEach((t) => indegree[t.id] = 0);
    leaves.forEach((t) => (t.dependencies || []).forEach((depId) => {
      if (byId[depId]) indegree[t.id]++;
    }));
    const ready = leaves.filter((t) => indegree[t.id] === 0).map((t) => t.id);
    const order = [];
    while (ready.length) {
      const id = ready.shift();
      order.push(id);
      (dependents[id] || []).forEach((nextId) => {
        indegree[nextId]--;
        if (indegree[nextId] === 0) ready.push(nextId);
      });
    }
    const origin = leaves.reduce((min, t) => t.start < min ? t.start : min, leaves[0].start);
    const earliestStart = {};
    const earliestFinish = {};
    order.forEach((id) => {
      const deps = (byId[id].dependencies || []).filter((d) => byId[d]);
      const es = deps.length ? Math.max(...deps.map((d) => earliestFinish[d])) : daysBetweenIso(origin, byId[id].start);
      earliestStart[id] = es;
      earliestFinish[id] = es + durationById[id];
    });
    const projectEndOffset = order.length ? Math.max(...order.map((id) => earliestFinish[id])) : 0;
    const latestStart = {};
    for (let i = order.length - 1; i >= 0; i--) {
      const id = order[i];
      const succ = dependents[id] || [];
      const lf = succ.length ? Math.min(...succ.map((s) => latestStart[s])) : projectEndOffset;
      latestStart[id] = lf - durationById[id];
    }
    const criticalTaskIds = order.filter((id) => latestStart[id] - earliestStart[id] === 0);
    const isCritical = {};
    criticalTaskIds.forEach((id) => isCritical[id] = true);
    const criticalLinks = [];
    order.forEach((id) => {
      if (!isCritical[id]) return;
      (byId[id].dependencies || []).forEach((depId) => {
        if (isCritical[depId] && earliestFinish[depId] === earliestStart[id]) {
          criticalLinks.push({ source: depId, target: id });
        }
      });
    });
    const projectEnd = order.length ? addDaysIso(origin, projectEndOffset) : null;
    return { criticalTaskIds, criticalLinks, projectEnd };
  }
  function collectParentSeeds(tasks, ids) {
    const byId = {};
    tasks.forEach((t) => byId[t.id] = t);
    const seeds = [];
    ids.forEach((id) => {
      const t = byId[id];
      if (t && t.parent) seeds.push(t.parent);
    });
    return seeds;
  }
  function collectDescendantIds(tasks, rootId) {
    const childrenOf = {};
    tasks.forEach((t) => {
      if (t.parent) {
        if (!childrenOf[t.parent]) childrenOf[t.parent] = [];
        childrenOf[t.parent].push(t.id);
      }
    });
    const result = [rootId];
    const queue = [rootId];
    while (queue.length) {
      const current = queue.shift();
      (childrenOf[current] || []).forEach((childId) => {
        result.push(childId);
        queue.push(childId);
      });
    }
    return result;
  }
  function recomputeParentRollups(tasks, seedParentIds) {
    if (!seedParentIds.length) return [];
    const byId = {};
    tasks.forEach((t) => byId[t.id] = t);
    const childrenOf = {};
    tasks.forEach((t) => {
      if (t.parent && byId[t.parent]) {
        if (!childrenOf[t.parent]) childrenOf[t.parent] = [];
        childrenOf[t.parent].push(t.id);
      }
    });
    const toRecompute = {};
    const queue = seedParentIds.filter((id) => byId[id]);
    while (queue.length) {
      const pid = queue.shift();
      if (toRecompute[pid]) continue;
      toRecompute[pid] = true;
      const grandparent = byId[pid].parent;
      if (grandparent && byId[grandparent]) queue.push(grandparent);
    }
    const depthCache = {};
    function depthOf(id) {
      if (depthCache[id] !== void 0) return depthCache[id];
      const t = byId[id];
      const d = t && t.parent && byId[t.parent] ? depthOf(t.parent) + 1 : 0;
      depthCache[id] = d;
      return d;
    }
    const ordered = Object.keys(toRecompute).sort((a, b) => depthOf(b) - depthOf(a));
    const updated = [];
    ordered.forEach((id) => {
      const t = byId[id];
      const children = (childrenOf[id] || []).map((cid) => byId[cid]).filter(Boolean);
      if (!children.length) return;
      let minStart = null;
      let maxEnd = null;
      let weightedSum = 0;
      let weightTotal = 0;
      children.forEach((c) => {
        if (!minStart || c.start < minStart) minStart = c.start;
        if (!maxEnd || c.end > maxEnd) maxEnd = c.end;
        const weight = Math.max(daysBetweenIso(c.start, c.end), 1);
        weightedSum += weight * clamp(Number(c.progress) || 0, 0, 100);
        weightTotal += weight;
      });
      const newProgress = weightTotal > 0 ? Math.round(weightedSum / weightTotal) : 0;
      if (t.start === minStart && t.end === maxEnd && t.progress === newProgress) return;
      t.start = minStart;
      t.end = maxEnd;
      t.progress = newProgress;
      updated.push({ id: t.id, start: minStart, end: maxEnd, progress: newProgress });
    });
    return updated;
  }
  function applyCascadeAndRollup(tasks, seedIds, includeSeedItself, extraParentSeeds = []) {
    let allUpdates = [];
    let currentSeeds = seedIds.slice();
    let currentIncludeSeed = includeSeedItself;
    let pendingExtraSeeds = extraParentSeeds;
    for (let pass = 0; pass < 10; pass++) {
      const cascaded = currentSeeds.length ? cascadeSchedule(tasks, currentSeeds, currentIncludeSeed) : [];
      const changedIds = (currentIncludeSeed ? currentSeeds : []).concat(cascaded.map((c) => c.id));
      const parentSeeds = collectParentSeeds(tasks, changedIds).concat(pendingExtraSeeds);
      pendingExtraSeeds = [];
      const rollup = recomputeParentRollups(tasks, parentSeeds);
      allUpdates = allUpdates.concat(cascaded, rollup);
      if (!rollup.length) break;
      currentSeeds = rollup.map((r) => r.id);
      currentIncludeSeed = true;
    }
    const conflicts = computeLockConflicts(tasks);
    return { updates: allUpdates, conflicts };
  }
  function taskDependsOn(tasks, startId, targetId, visited = {}) {
    if (startId === targetId) return true;
    if (visited[startId]) return false;
    visited[startId] = true;
    const t = tasks.find((x) => x.id === startId);
    if (!t || !t.dependencies) return false;
    return t.dependencies.some((depId) => taskDependsOn(tasks, depId, targetId, visited));
  }
  function wouldCreateParentCycle(tasks, taskId, newParentId) {
    if (!newParentId) return false;
    if (newParentId === taskId) return true;
    const byId = {};
    tasks.forEach((t) => byId[t.id] = t);
    let current = byId[newParentId];
    const visited = {};
    while (current && current.parent) {
      if (current.parent === taskId) return true;
      if (visited[current.id]) break;
      visited[current.id] = true;
      current = byId[current.parent];
    }
    return false;
  }
  function clamp(num, min, max) {
    if (isNaN(num)) return min;
    return Math.max(min, Math.min(max, num));
  }

  // ../core/src/errors/index.ts
  var AppError = class extends Error {
    constructor(message) {
      super(message);
      this.name = this.constructor.name;
    }
  };
  var LockTimeoutError = class extends AppError {
  };
  var ExtractionError = class extends AppError {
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
  function partitionSheetName(base, writer) {
    return `${base}_${writer.toUpperCase()}`;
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
  var PLANNER_TASKS_HEADERS = ["ID", "Task", "Parent", "Start Date", "End Date", "Progress", "Dependencies", "Resource", "Tags", "Color", "Notes", "Locked"];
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

  // src/service/utils.ts
  var DIACRITIC_PATTERN = new RegExp("\\p{Diacritic}", "gu");
  function normalizeKey(str) {
    return String(str || "").normalize("NFD").replace(DIACRITIC_PATTERN, "").toLowerCase().replace(/[^a-z0-9]/g, "");
  }
  function formatDateForClient(cellValue) {
    if (!cellValue) return null;
    const tz = Session.getScriptTimeZone();
    if (Object.prototype.toString.call(cellValue) === "[object Date]") {
      const d = cellValue;
      if (isNaN(d.getTime())) return null;
      return Utilities.formatDate(d, tz, "yyyy-MM-dd");
    }
    const str = String(cellValue).trim();
    if (!str) return null;
    if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.substring(0, 10);
    const eu = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(str);
    if (eu) {
      const day = parseInt(eu[1], 10);
      const month = parseInt(eu[2], 10);
      const year = parseInt(eu[3], 10);
      if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
        const euDate = new Date(year, month - 1, day);
        if (!isNaN(euDate.getTime())) return Utilities.formatDate(euDate, tz, "yyyy-MM-dd");
      }
    }
    const parsed = new Date(str);
    if (!isNaN(parsed.getTime())) return Utilities.formatDate(parsed, tz, "yyyy-MM-dd");
    return null;
  }
  function formatDateForSheet(isoDateString) {
    if (!isoDateString) return "";
    const parts = String(isoDateString).split("-");
    if (parts.length !== 3) return "";
    const y = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10);
    const d = parseInt(parts[2], 10);
    if (!y || !m || !d) return "";
    return new Date(y, m - 1, d);
  }
  function parseDependencies(cellValue) {
    const str = String(cellValue || "").trim();
    if (!str) return [];
    return str.split(",").map((s) => s.trim()).filter((s) => s !== "");
  }
  function joinDependencies(depsArray) {
    if (!depsArray || !depsArray.length) return "";
    return depsArray.join(",");
  }
  function parseBoolean(cellValue) {
    if (typeof cellValue === "boolean") return cellValue;
    const s = String(cellValue || "").trim().toLowerCase();
    return s === "true" || s === "x" || s === "yes" || s === "oui" || s === "1";
  }
  function clamp2(num, min, max) {
    if (isNaN(num)) return min;
    return Math.max(min, Math.min(max, num));
  }

  // src/service/cache.ts
  var CACHE_CHUNK_SIZE = 4e4;
  var CACHE_TTL_SECONDS = 21600;
  var SCHEMA_CACHE_TTL_SECONDS = 300;
  var CACHE_KEYS = {
    SCHEMA: "planner_schema_v1",
    TASKS: "planner_tasks_v1",
    IDROWMAP: "planner_idrowmap_v1",
    RESOURCES: "planner_resources_v1",
    MEMBERS: "planner_members_v1",
    TAGS: "planner_tags_v1"
  };
  function namespacedCacheKey(key) {
    const id = getActiveSpreadsheetId();
    return id ? `${key}:${id}` : key;
  }
  function cacheSet(key, value, ttlSeconds) {
    const namespacedKey = namespacedCacheKey(key);
    const cache = CacheService.getScriptCache();
    const json = JSON.stringify(value);
    const chunkCount = Math.ceil(json.length / CACHE_CHUNK_SIZE) || 1;
    const payload = {};
    payload[namespacedKey + "__meta"] = String(chunkCount);
    for (let i = 0; i < chunkCount; i++) {
      payload[namespacedKey + "__" + i] = json.substring(i * CACHE_CHUNK_SIZE, (i + 1) * CACHE_CHUNK_SIZE);
    }
    cache.putAll(payload, ttlSeconds || CACHE_TTL_SECONDS);
  }
  function cacheGet(key) {
    const namespacedKey = namespacedCacheKey(key);
    const cache = CacheService.getScriptCache();
    const metaStr = cache.get(namespacedKey + "__meta");
    if (metaStr === null) return null;
    const chunkCount = parseInt(metaStr, 10);
    const chunkKeys = [];
    for (let i = 0; i < chunkCount; i++) chunkKeys.push(namespacedKey + "__" + i);
    const parts = cache.getAll(chunkKeys);
    let json = "";
    for (let j = 0; j < chunkCount; j++) {
      const part = parts[namespacedKey + "__" + j];
      if (part === void 0) return null;
      json += part;
    }
    try {
      return JSON.parse(json);
    } catch {
      return null;
    }
  }
  function cacheRemove(key) {
    const namespacedKey = namespacedCacheKey(key);
    const cache = CacheService.getScriptCache();
    const metaStr = cache.get(namespacedKey + "__meta");
    const keysToRemove = [namespacedKey + "__meta"];
    if (metaStr !== null) {
      const chunkCount = parseInt(metaStr, 10);
      for (let i = 0; i < chunkCount; i++) keysToRemove.push(namespacedKey + "__" + i);
    }
    cache.removeAll(keysToRemove);
  }
  function clearAllCaches() {
    cacheRemove(CACHE_KEYS.SCHEMA);
    cacheRemove(CACHE_KEYS.TASKS);
    cacheRemove(CACHE_KEYS.IDROWMAP);
    cacheRemove(CACHE_KEYS.RESOURCES);
    cacheRemove(CACHE_KEYS.MEMBERS);
    cacheRemove(CACHE_KEYS.TAGS);
  }

  // src/service/access.ts
  var PROJECT_ROLES = ["admin", "editor", "viewer"];
  function normalizeMemberEmail(value) {
    const email = String(value || "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+$/.test(email)) {
      throw new Error("Enter a valid email address.");
    }
    return email;
  }
  function normalizeProjectRole(value) {
    const role = String(value || "").trim().toLowerCase();
    if (PROJECT_ROLES.indexOf(role) === -1) {
      throw new Error(`Invalid project role "${role || String(value || "")}". Expected admin, editor or viewer.`);
    }
    return role;
  }
  function parseProjectMemberRows(rows, legacyAdmins = false) {
    const members = [];
    const seen = {};
    rows.forEach((row, index) => {
      const rawEmail = row[0];
      const rawRole = row[1];
      const hasAnyValue = row.some((value) => String(value || "").trim() !== "");
      if (!hasAnyValue) return;
      let email;
      try {
        email = normalizeMemberEmail(rawEmail);
      } catch {
        throw new Error(`Invalid email in project access row ${index + 2}.`);
      }
      if (seen[email]) throw new Error(`Duplicate project member "${email}".`);
      seen[email] = true;
      members.push({
        email,
        role: legacyAdmins ? "admin" : normalizeProjectRole(rawRole),
        updatedAt: String(row[2] || "").trim(),
        updatedBy: String(row[3] || "").trim().toLowerCase()
      });
    });
    return members;
  }
  function resolveProjectRole(mode, members, email) {
    if (mode === "open") return "admin";
    const normalized = String(email || "").trim().toLowerCase();
    const member = members.find((candidate) => candidate.email === normalized);
    return member ? member.role : "viewer";
  }
  function roleCanEdit(role) {
    return role === "admin" || role === "editor";
  }
  function roleCanAdminister(role) {
    return role === "admin";
  }
  function assertHasAdministrator(members) {
    if (!members.some((member) => member.role === "admin")) {
      throw new Error("The project must keep at least one administrator.");
    }
  }
  function upsertProjectMemberList(members, input, updatedAt, updatedBy) {
    const email = normalizeMemberEmail(input.email);
    const role = normalizeProjectRole(input.role);
    const next = members.map((member) => ({ ...member }));
    const index = next.findIndex((member) => member.email === email);
    const value = { email, role, updatedAt, updatedBy: String(updatedBy || "").trim().toLowerCase() };
    if (index >= 0) next[index] = value;
    else next.push(value);
    assertHasAdministrator(next);
    return next;
  }
  function deleteProjectMemberFromList(members, emailValue) {
    const email = normalizeMemberEmail(emailValue);
    if (!members.some((member) => member.email === email)) {
      throw new Error(`Project member "${email}" was not found.`);
    }
    const next = members.filter((member) => member.email !== email).map((member) => ({ ...member }));
    assertHasAdministrator(next);
    return next;
  }

  // src/service/config.ts
  var USERS_SHEET_NAME = "Users";
  var LEGACY_ADMINS_SHEET_NAME = "Admins";
  var USERS_HEADERS = ["Email", "Role", "Updated At", "Updated By"];
  function getActiveSpreadsheetId() {
    return getConfig().plannerSpreadsheetId || null;
  }
  function extractSpreadsheetId(urlOrId) {
    const str = String(urlOrId || "").trim();
    const match = /\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/.exec(str);
    if (match) return match[1];
    if (/^[a-zA-Z0-9-_]{20,}$/.test(str)) return str;
    throw new Error("Invalid Google Sheet URL or ID. Paste the full sheet URL (e.g. https://docs.google.com/spreadsheets/d/xxxxxxxx/edit).");
  }
  function setActiveSpreadsheet(urlOrId) {
    const currentId = getActiveSpreadsheetId();
    if (currentId) {
      let currentWorkbookIsAccessible = false;
      try {
        SpreadsheetApp.openById(currentId);
        currentWorkbookIsAccessible = true;
      } catch {
      }
      if (currentWorkbookIsAccessible) assertIsAdmin();
    }
    const id = extractSpreadsheetId(urlOrId);
    let ss;
    try {
      ss = SpreadsheetApp.openById(id);
    } catch {
      throw new Error("Could not open this Google Sheet. Check the URL and that you have access to it.");
    }
    setConfigValue("PLANNER_SPREADSHEET_ID", id);
    clearAllCaches();
    const role = getCurrentProjectRole(true);
    return {
      id,
      name: ss.getName(),
      url: ss.getUrl(),
      isAdmin: roleCanAdminister(role),
      canEdit: roleCanEdit(role),
      currentUserRole: role,
      currentUserEmail: getCurrentUserEmail()
    };
  }
  function getCurrentUserEmail() {
    try {
      return String(Session.getActiveUser().getEmail() || "").toLowerCase();
    } catch {
      return "";
    }
  }
  function getActiveProjectInfo() {
    const id = getActiveSpreadsheetId();
    if (!id) {
      return {
        configured: false,
        id: null,
        name: null,
        url: null,
        isAdmin: true,
        canEdit: true,
        currentUserRole: "admin",
        currentUserEmail: getCurrentUserEmail()
      };
    }
    let ss;
    try {
      ss = SpreadsheetApp.openById(id);
    } catch {
      return {
        configured: false,
        id: null,
        name: null,
        url: null,
        isAdmin: true,
        canEdit: true,
        currentUserRole: "admin",
        currentUserEmail: getCurrentUserEmail()
      };
    }
    const role = getCurrentProjectRole(false);
    return {
      configured: true,
      id,
      name: ss.getName(),
      url: ss.getUrl(),
      isAdmin: roleCanAdminister(role),
      canEdit: roleCanEdit(role),
      currentUserRole: role,
      currentUserEmail: getCurrentUserEmail()
    };
  }
  function getProjectAccessSnapshot(forceRefresh = false) {
    if (!forceRefresh) {
      const cached2 = cacheGet(CACHE_KEYS.MEMBERS);
      if (cached2) return cached2;
    }
    const id = getActiveSpreadsheetId();
    if (!id) return { mode: "open", source: "none", members: [] };
    const ss = SpreadsheetApp.openById(id);
    const usersSheet = ss.getSheetByName(USERS_SHEET_NAME);
    const legacySheet = ss.getSheetByName(LEGACY_ADMINS_SHEET_NAME);
    if (usersSheet && legacySheet) {
      throw new Error("Both Users and legacy Admins sheets exist. Resolve this ambiguous access configuration before continuing.");
    }
    let snapshot;
    if (usersSheet) {
      const lastRow = usersSheet.getLastRow();
      if (lastRow < 1) throw new Error("The Users sheet has no header row. Access is blocked until it is repaired.");
      const values = usersSheet.getRange(1, 1, lastRow, USERS_HEADERS.length).getValues();
      const headers = values[0].map((value) => String(value || "").trim().toLowerCase());
      const expected = USERS_HEADERS.map((value) => value.toLowerCase());
      if (expected.some((header, index) => headers[index] !== header)) {
        throw new Error(`Invalid Users sheet headers. Expected: ${USERS_HEADERS.join(", ")}.`);
      }
      const members = parseProjectMemberRows(values.slice(1), false);
      assertHasAdministrator(members);
      snapshot = { mode: "managed", source: "users", members };
    } else if (legacySheet) {
      const lastRow = legacySheet.getLastRow();
      const rows = lastRow >= 2 ? legacySheet.getRange(2, 1, lastRow - 1, 1).getValues() : [];
      const members = parseProjectMemberRows(rows, true);
      snapshot = members.length ? { mode: "managed", source: "legacy", members } : { mode: "open", source: "legacy", members: [] };
    } else {
      snapshot = { mode: "open", source: "none", members: [] };
    }
    cacheSet(CACHE_KEYS.MEMBERS, snapshot, 300);
    return snapshot;
  }
  function getCurrentProjectRole(forceRefresh = false) {
    const snapshot = getProjectAccessSnapshot(forceRefresh);
    return resolveProjectRole(snapshot.mode, snapshot.members, getCurrentUserEmail());
  }
  function accessInfo(snapshot) {
    const currentUserEmail = getCurrentUserEmail();
    const currentUserRole = resolveProjectRole(snapshot.mode, snapshot.members, currentUserEmail);
    return {
      accessMode: snapshot.mode,
      members: snapshot.members,
      currentUserEmail,
      currentUserRole,
      canEdit: roleCanEdit(currentUserRole),
      isAdmin: roleCanAdminister(currentUserRole)
    };
  }
  function getProjectMembers() {
    assertIsAdmin();
    return accessInfo(getProjectAccessSnapshot(false));
  }
  function isCurrentUserAdmin() {
    return roleCanAdminister(getCurrentProjectRole(false));
  }
  function canCurrentUserEdit() {
    return roleCanEdit(getCurrentProjectRole(false));
  }
  function assertIsAdmin() {
    if (!isCurrentUserAdmin()) {
      throw new Error("Administrator access is required for this operation.");
    }
  }
  function assertCanEdit() {
    if (!canCurrentUserEdit()) {
      throw new Error("Editor or administrator access is required for this operation.");
    }
  }
  function assertAdminForSnapshot(snapshot, email) {
    if (!roleCanAdminister(resolveProjectRole(snapshot.mode, snapshot.members, email))) {
      throw new Error("Administrator access is required for this operation.");
    }
  }
  function writeUsersHeader(sheet) {
    sheet.getRange(1, 1, 1, USERS_HEADERS.length).setValues([USERS_HEADERS]).setFontWeight("bold").setBackground("#f1f3f4");
    sheet.setFrozenRows(1);
  }
  function ensureCanonicalUsersSheet(ss, snapshot, actorEmail, timestamp) {
    let usersSheet = ss.getSheetByName(USERS_SHEET_NAME);
    const legacySheet = ss.getSheetByName(LEGACY_ADMINS_SHEET_NAME);
    if (usersSheet && legacySheet) {
      throw new Error("Both Users and legacy Admins sheets exist. Resolve this ambiguous access configuration before continuing.");
    }
    if (usersSheet) return { sheet: usersSheet, members: snapshot.members };
    if (!actorEmail) {
      throw new Error("Your Google account email is unavailable. Access control cannot be initialized safely.");
    }
    usersSheet = legacySheet || ss.insertSheet(USERS_SHEET_NAME);
    if (legacySheet) usersSheet.setName(USERS_SHEET_NAME);
    let members = snapshot.members.map((member) => ({
      ...member,
      updatedAt: member.updatedAt || timestamp,
      updatedBy: member.updatedBy || actorEmail
    }));
    if (!members.length) {
      members = [{ email: actorEmail, role: "admin", updatedAt: timestamp, updatedBy: actorEmail }];
    }
    assertHasAdministrator(members);
    usersSheet.clearContents();
    writeUsersHeader(usersSheet);
    usersSheet.getRange(2, 1, members.length, USERS_HEADERS.length).setValues(members.map((member) => [member.email, member.role, member.updatedAt, member.updatedBy]));
    usersSheet.autoResizeColumns(1, USERS_HEADERS.length);
    return { sheet: usersSheet, members };
  }
  function findMemberRow(sheet, email) {
    const lastRow = sheet.getLastRow();
    if (lastRow < 2) return null;
    const values = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    const index = values.findIndex((row) => String(row[0] || "").trim().toLowerCase() === email);
    return index >= 0 ? index + 2 : null;
  }
  function cacheManagedMembers(members) {
    const snapshot = { mode: "managed", source: "users", members };
    cacheSet(CACHE_KEYS.MEMBERS, snapshot, 300);
    return snapshot;
  }
  function upsertProjectMember(input) {
    const id = getActiveSpreadsheetId();
    if (!id) throw new Error("No active project configured.");
    const lock = LockService.getScriptLock();
    lock.waitLock(3e4);
    try {
      const actorEmail = getCurrentUserEmail();
      const before = getProjectAccessSnapshot(true);
      assertAdminForSnapshot(before, actorEmail);
      const timestamp = (/* @__PURE__ */ new Date()).toISOString();
      const ss = SpreadsheetApp.openById(id);
      const canonical = ensureCanonicalUsersSheet(ss, before, actorEmail, timestamp);
      const members = upsertProjectMemberList(canonical.members, input, timestamp, actorEmail);
      const email = normalizeMemberEmail(input.email);
      const member = members.find((candidate) => candidate.email === email);
      const row = findMemberRow(canonical.sheet, email) || canonical.sheet.getLastRow() + 1;
      canonical.sheet.getRange(row, 1, 1, USERS_HEADERS.length).setValues([[member.email, member.role, member.updatedAt, member.updatedBy]]);
      return accessInfo(cacheManagedMembers(members));
    } finally {
      lock.releaseLock();
    }
  }
  function deleteProjectMember(emailValue) {
    const id = getActiveSpreadsheetId();
    if (!id) throw new Error("No active project configured.");
    const lock = LockService.getScriptLock();
    lock.waitLock(3e4);
    try {
      const actorEmail = getCurrentUserEmail();
      const before = getProjectAccessSnapshot(true);
      assertAdminForSnapshot(before, actorEmail);
      const timestamp = (/* @__PURE__ */ new Date()).toISOString();
      const ss = SpreadsheetApp.openById(id);
      const canonical = ensureCanonicalUsersSheet(ss, before, actorEmail, timestamp);
      const email = normalizeMemberEmail(emailValue);
      const members = deleteProjectMemberFromList(canonical.members, email);
      const row = findMemberRow(canonical.sheet, email);
      if (row === null) throw new Error(`Project member "${email}" was not found.`);
      canonical.sheet.deleteRow(row);
      return accessInfo(cacheManagedMembers(members));
    } finally {
      lock.releaseLock();
    }
  }
  function getPlannerConfigFields() {
    return CONFIG_FIELDS.filter((f) => f.modules.includes("planner"));
  }
  function getSharedConfigValues() {
    assertIsAdmin();
    return getConfigValues();
  }
  function setSharedConfigValues(values) {
    assertIsAdmin();
    setConfigValues(values);
    return getConfigValues();
  }
  function discoverSharedConfig() {
    assertIsAdmin();
    return DriveIndex.discoverSharedConfig();
  }

  // src/service/schema.ts
  var SHEET_NAME = "Tasks";
  var RESOURCES_SHEET_NAME = "Resources";
  var REQUIRED_FIELDS = ["id", "name", "start", "end"];
  var FIELD_SYNONYMS = PLANNER_FIELD_SYNONYMS;
  function getTasksSheet() {
    const id = getActiveSpreadsheetId();
    if (!id) throw new Error('No source Google Sheet configured. Use the "\u2699\uFE0F" button to select one.');
    let ss;
    try {
      ss = SpreadsheetApp.openById(id);
    } catch {
      throw new Error("Could not open the configured Google Sheet. Check your access rights or switch to a different sheet.");
    }
    const sheet = ss.getSheetByName(SHEET_NAME);
    if (!sheet) {
      throw new Error(`Sheet "${SHEET_NAME}" not found in "${ss.getName()}". Use the "\u2795 Create sample" button on the configuration screen to generate it automatically.`);
    }
    return sheet;
  }
  function getSchema(forceRefresh = false) {
    if (!forceRefresh) {
      const cached2 = cacheGet(CACHE_KEYS.SCHEMA);
      if (cached2) return cached2;
    }
    const sheet = getTasksSheet();
    const lastCol = sheet.getLastColumn();
    if (lastCol === 0) {
      throw new Error(`Sheet "${SHEET_NAME}" is empty: add at least a header row on row 1.`);
    }
    const rawHeaders = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
    const map = {};
    const extra = [];
    rawHeaders.forEach((rawHeader, index) => {
      const header = String(rawHeader || "").trim();
      if (!header) return;
      const norm = normalizeKey(header);
      let matchedKey = null;
      for (const key in FIELD_SYNONYMS) {
        if (FIELD_SYNONYMS[key].indexOf(norm) !== -1) {
          matchedKey = key;
          break;
        }
      }
      if (matchedKey && !map[matchedKey]) {
        map[matchedKey] = { header, index };
      } else {
        extra.push({ header, index });
      }
    });
    const missing = REQUIRED_FIELDS.filter((f) => !map[f]);
    if (missing.length > 0) {
      throw new Error(`Required column(s) not found in sheet "${SHEET_NAME}": ${missing.join(", ")}. Check the header row (e.g. ID, Task, Start Date, End Date).`);
    }
    const schema = { map, extra, columnCount: lastCol };
    cacheSet(CACHE_KEYS.SCHEMA, schema, SCHEMA_CACHE_TTL_SECONDS);
    return schema;
  }
  function getResourcesList(forceRefresh = false) {
    if (!forceRefresh) {
      const cached2 = cacheGet(CACHE_KEYS.RESOURCES);
      if (cached2) return cached2;
    }
    const id = getActiveSpreadsheetId();
    if (!id) return [];
    const ss = SpreadsheetApp.openById(id);
    const sheet = ss.getSheetByName(RESOURCES_SHEET_NAME);
    if (!sheet) return [];
    const lastRow = sheet.getLastRow();
    const names = [];
    if (lastRow >= 2) {
      const seen = {};
      sheet.getRange(2, 1, lastRow - 1, 1).getValues().forEach((row) => {
        const name = String(row[0] || "").trim();
        if (name && !seen[name]) {
          seen[name] = true;
          names.push(name);
        }
      });
    }
    cacheSet(CACHE_KEYS.RESOURCES, names, SCHEMA_CACHE_TTL_SECONDS);
    return names;
  }

  // src/service/tags.ts
  var TAGS_SHEET_NAME = "Tags";
  var TAGS_HEADERS = ["Name", "Color"];
  var HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
  var AUTO_COLOR_PALETTE = ["#4f8cff", "#f5a623", "#7ed321", "#d0021b", "#9013fe", "#50e3c2", "#b8860b", "#ff6f91"];
  function normalizeTagName(name) {
    return String(name || "").trim();
  }
  function getTagsSheet(ss) {
    return ss.getSheetByName(TAGS_SHEET_NAME);
  }
  function ensureTagsSheet(ss) {
    let sheet = getTagsSheet(ss);
    if (!sheet) {
      sheet = ss.insertSheet(TAGS_SHEET_NAME);
      sheet.getRange(1, 1, 1, TAGS_HEADERS.length).setValues([TAGS_HEADERS]).setFontWeight("bold").setBackground("#f1f3f4");
      sheet.setFrozenRows(1);
    }
    return sheet;
  }
  function readTagsFromSheet(ss) {
    const sheet = getTagsSheet(ss);
    if (!sheet) return [];
    const lastRow = sheet.getLastRow();
    if (lastRow < 2) return [];
    const seen = {};
    const tags = [];
    sheet.getRange(2, 1, lastRow - 1, TAGS_HEADERS.length).getValues().forEach((row) => {
      const name = normalizeTagName(row[0]);
      const key = name.toLowerCase();
      if (!name || seen[key]) return;
      seen[key] = true;
      tags.push({ name, color: String(row[1] || "").trim() });
    });
    return tags.sort((a, b) => a.name.localeCompare(b.name));
  }
  function getTagsList(forceRefresh = false) {
    if (!forceRefresh) {
      const cached2 = cacheGet(CACHE_KEYS.TAGS);
      if (cached2) return cached2;
    }
    const id = getActiveSpreadsheetId();
    if (!id) return [];
    const tags = readTagsFromSheet(SpreadsheetApp.openById(id));
    cacheSet(CACHE_KEYS.TAGS, tags);
    return tags;
  }
  function ensureTagsRegistered(names) {
    const id = getActiveSpreadsheetId();
    if (!id || !names.length) return;
    const ss = SpreadsheetApp.openById(id);
    const existing = readTagsFromSheet(ss);
    const known = {};
    existing.forEach((tag) => {
      known[tag.name.toLowerCase()] = true;
    });
    const missing = [];
    names.forEach((name) => {
      const normalized = normalizeTagName(name);
      const key = normalized.toLowerCase();
      if (normalized && !known[key]) {
        known[key] = true;
        missing.push(normalized);
      }
    });
    if (!missing.length) return;
    const sheet = ensureTagsSheet(ss);
    const startRow = sheet.getLastRow() + 1;
    const rows = missing.map((name, i) => [name, AUTO_COLOR_PALETTE[(existing.length + i) % AUTO_COLOR_PALETTE.length]]);
    sheet.getRange(startRow, 1, rows.length, TAGS_HEADERS.length).setValues(rows);
    cacheSet(CACHE_KEYS.TAGS, readTagsFromSheet(ss));
  }
  function findTagRow(sheet, name) {
    const lastRow = sheet.getLastRow();
    if (lastRow < 2) return null;
    const values = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    const index = values.findIndex((row) => String(row[0] || "").trim().toLowerCase() === name.toLowerCase());
    return index >= 0 ? index + 2 : null;
  }
  function upsertTag(input) {
    const id = getActiveSpreadsheetId();
    if (!id) throw new Error("No active project configured.");
    assertIsAdmin();
    const name = normalizeTagName(input && input.name);
    if (!name) throw new Error("Tag name is required.");
    const color = String(input && input.color || "").trim();
    if (!HEX_COLOR_RE.test(color)) throw new Error("Color must be a hex value like #4f8cff.");
    const lock = LockService.getScriptLock();
    lock.waitLock(3e4);
    try {
      const ss = SpreadsheetApp.openById(id);
      const sheet = ensureTagsSheet(ss);
      const row = findTagRow(sheet, name);
      if (row) {
        sheet.getRange(row, 1, 1, TAGS_HEADERS.length).setValues([[name, color]]);
      } else {
        sheet.getRange(sheet.getLastRow() + 1, 1, 1, TAGS_HEADERS.length).setValues([[name, color]]);
      }
      const tags = readTagsFromSheet(ss);
      cacheSet(CACHE_KEYS.TAGS, tags);
      return tags;
    } finally {
      lock.releaseLock();
    }
  }
  function deleteTag(name) {
    const id = getActiveSpreadsheetId();
    if (!id) throw new Error("No active project configured.");
    assertIsAdmin();
    const normalized = normalizeTagName(name);
    const lock = LockService.getScriptLock();
    lock.waitLock(3e4);
    try {
      const ss = SpreadsheetApp.openById(id);
      const sheet = getTagsSheet(ss);
      const row = sheet ? findTagRow(sheet, normalized) : null;
      if (sheet && row) sheet.deleteRow(row);
      const tags = readTagsFromSheet(ss);
      cacheSet(CACHE_KEYS.TAGS, tags);
      return tags;
    } finally {
      lock.releaseLock();
    }
  }

  // src/service/tasks.ts
  function getProjectData(forceRefresh) {
    const schema = getSchema(forceRefresh);
    const resources = getResourcesList(forceRefresh);
    const tags = getTagsList(forceRefresh);
    let tasks = forceRefresh ? null : cacheGet(CACHE_KEYS.TASKS);
    if (!tasks) {
      tasks = readAllTasksFromSheet(schema);
      cacheSet(CACHE_KEYS.TASKS, tasks);
      rebuildIdRowMap(schema);
    }
    computeLockConflicts(tasks);
    return { schema, tasks, resources, tags, generatedAt: (/* @__PURE__ */ new Date()).toISOString() };
  }
  function getCriticalPath() {
    const schema = getSchema(false);
    let tasks = cacheGet(CACHE_KEYS.TASKS);
    if (!tasks) {
      tasks = readAllTasksFromSheet(schema);
      cacheSet(CACHE_KEYS.TASKS, tasks);
      rebuildIdRowMap(schema);
    }
    return computeCriticalPath(tasks);
  }
  function createTask(taskFormData) {
    const id = Ids.next("TSK");
    const lock = LockService.getScriptLock();
    lock.waitLock(3e4);
    try {
      assertCanEdit();
      const schema = getSchema(false);
      validateTaskInput(taskFormData);
      const sheet = getTasksSheet();
      let tasks = cacheGet(CACHE_KEYS.TASKS);
      if (!tasks) tasks = readAllTasksFromSheet(schema);
      const task = normalizeIncomingTask(taskFormData);
      task.id = id;
      if (!task.dependencies) task.dependencies = [];
      ensureTagsRegistered(task.tags || []);
      const nextRow = sheet.getLastRow() + 1;
      const rowArray = taskToRowArray(task, schema);
      sheet.getRange(nextRow, 1, 1, schema.columnCount).setValues([rowArray]);
      task.row = nextRow;
      tasks.push(task);
      patchIdRowMap(task.id, nextRow);
      const result = applyCascadeAndRollup(tasks, [task.id], true);
      persistScheduleUpdates(result.updates, schema, sheet);
      const selfUpdate = result.updates.find((u) => u.id === task.id);
      if (selfUpdate) {
        task.start = selfUpdate.start;
        task.end = selfUpdate.end;
      }
      cacheSet(CACHE_KEYS.TASKS, tasks);
      return Object.assign(task, { cascaded: result.updates, conflicts: result.conflicts });
    } finally {
      lock.releaseLock();
    }
  }
  function updateTask(taskFormData) {
    if (!taskFormData || !taskFormData.id) throw new Error("Missing task ID for update.");
    const lock = LockService.getScriptLock();
    lock.waitLock(3e4);
    try {
      assertCanEdit();
      const schema = getSchema(false);
      validateTaskInput(taskFormData);
      const sheet = getTasksSheet();
      let tasks = cacheGet(CACHE_KEYS.TASKS);
      if (!tasks) tasks = readAllTasksFromSheet(schema);
      const existing = tasks.find((t) => t.id === taskFormData.id);
      const task = normalizeIncomingTask(taskFormData);
      task.id = taskFormData.id;
      if (!task.dependencies) task.dependencies = existing ? existing.dependencies : [];
      ensureTagsRegistered(task.tags || []);
      const oldParent = existing ? existing.parent : "";
      task.dependencies.forEach((depId) => {
        if (depId === task.id) throw new Error("A task cannot depend on itself.");
        if (taskDependsOn(tasks, depId, task.id)) throw new Error(`Dependency on "${depId}" would create a circular loop.`);
      });
      if (task.parent && wouldCreateParentCycle(tasks, task.id, task.parent)) {
        throw new Error("This parent assignment would create a circular hierarchy.");
      }
      const previousDeps = existing ? existing.dependencies : [];
      const newlyAddedDeps = task.dependencies.filter((d) => previousDeps.indexOf(d) === -1);
      if (newlyAddedDeps.length && tasks.some((t) => t.parent === task.id)) {
        throw new Error(`Cannot add a dependency on "${task.name}": it has sub-tasks, so its schedule is derived from them. Link the dependency to the relevant sub-task(s) instead.`);
      }
      const row = resolveRow(task.id, schema);
      const rowArray = taskToRowArray(task, schema);
      sheet.getRange(row, 1, 1, schema.columnCount).setValues([rowArray]);
      task.row = row;
      const idx = tasks.findIndex((t) => t.id === task.id);
      if (idx >= 0) tasks[idx] = task;
      else tasks.push(task);
      const extraParentSeeds = [];
      if (task.parent) extraParentSeeds.push(task.parent);
      if (oldParent && oldParent !== task.parent) extraParentSeeds.push(oldParent);
      if (tasks.some((x) => x.parent === task.id)) extraParentSeeds.push(task.id);
      const result = applyCascadeAndRollup(tasks, [task.id], newlyAddedDeps.length > 0, extraParentSeeds);
      persistScheduleUpdates(result.updates, schema, sheet);
      cacheSet(CACHE_KEYS.TASKS, tasks);
      return Object.assign(task, { cascaded: result.updates, conflicts: result.conflicts });
    } finally {
      lock.releaseLock();
    }
  }
  function updateTaskSchedule(id, startISO, endISO) {
    if (!id || !startISO || !endISO) throw new Error("Invalid date parameters.");
    if (String(endISO) < String(startISO)) throw new Error("The end date must be on or after the start date.");
    const lock = LockService.getScriptLock();
    lock.waitLock(3e4);
    try {
      assertCanEdit();
      const schema = getSchema(false);
      if (!schema.map.start || !schema.map.end) throw new Error("Date columns not found in the sheet.");
      let tasks = cacheGet(CACHE_KEYS.TASKS);
      if (!tasks) tasks = readAllTasksFromSheet(schema);
      const t = tasks.find((x) => x.id === id);
      if (t && t.locked) {
        throw new Error("This task is locked: edit its dates manually via the task form instead of dragging it.");
      }
      const sheet = getTasksSheet();
      const row = resolveRow(id, schema);
      sheet.getRange(row, schema.map.start.index + 1).setValue(formatDateForSheet(startISO));
      sheet.getRange(row, schema.map.end.index + 1).setValue(formatDateForSheet(endISO));
      if (t) {
        t.start = startISO;
        t.end = endISO;
      }
      const extraParentSeeds = t && t.parent ? [t.parent] : [];
      const result = applyCascadeAndRollup(tasks, [id], false, extraParentSeeds);
      persistScheduleUpdates(result.updates, schema, sheet);
      cacheSet(CACHE_KEYS.TASKS, tasks);
      return { id, start: startISO, end: endISO, cascaded: result.updates, conflicts: result.conflicts };
    } finally {
      lock.releaseLock();
    }
  }
  function deleteTask(id) {
    const lock = LockService.getScriptLock();
    lock.waitLock(3e4);
    try {
      assertCanEdit();
      const schema = getSchema(false);
      const sheet = getTasksSheet();
      let tasks = cacheGet(CACHE_KEYS.TASKS);
      if (!tasks) tasks = readAllTasksFromSheet(schema);
      const deletedTask = tasks.find((t) => t.id === id);
      const formerParent = deletedTask ? deletedTask.parent : "";
      const idsToDelete = schema.map.parent ? collectDescendantIds(tasks, id) : [id];
      idsToDelete.forEach((deleteId) => {
        const row = resolveRow(deleteId, schema);
        sheet.deleteRow(row);
        rebuildIdRowMap(schema);
      });
      tasks = tasks.filter((t) => idsToDelete.indexOf(t.id) === -1);
      const affectedIds = [];
      if (schema.map.dependencies) {
        tasks.forEach((t) => {
          const remaining = t.dependencies.filter((d) => idsToDelete.indexOf(d) === -1);
          if (remaining.length !== t.dependencies.length) {
            t.dependencies = remaining;
            affectedIds.push(t.id);
            const r = resolveRow(t.id, schema);
            sheet.getRange(r, schema.map.dependencies.index + 1).setValue(joinDependencies(t.dependencies));
          }
        });
      }
      let result;
      if (formerParent) {
        result = applyCascadeAndRollup(tasks, [], false, [formerParent]);
        persistScheduleUpdates(result.updates, schema, sheet);
      } else {
        result = { updates: [], conflicts: computeLockConflicts(tasks) };
      }
      cacheSet(CACHE_KEYS.TASKS, tasks);
      return { id, deletedIds: idsToDelete, affected: affectedIds, cascaded: result.updates, conflicts: result.conflicts };
    } finally {
      lock.releaseLock();
    }
  }
  function addDependency(fromId, toId) {
    if (fromId === toId) throw new Error("A task cannot depend on itself.");
    const lock = LockService.getScriptLock();
    lock.waitLock(3e4);
    try {
      assertCanEdit();
      const schema = getSchema(false);
      if (!schema.map.dependencies) throw new Error('No "Dependencies" column found in the sheet.');
      let tasks = cacheGet(CACHE_KEYS.TASKS);
      if (!tasks) tasks = readAllTasksFromSheet(schema);
      const target = tasks.find((t) => t.id === toId);
      const source = tasks.find((t) => t.id === fromId);
      if (!target || !source) throw new Error("Source or target task not found.");
      if (tasks.some((t) => t.parent === toId)) {
        throw new Error(`Cannot add a dependency on "${target.name}": it has sub-tasks, so its schedule is derived from them. Link the dependency to the relevant sub-task(s) instead.`);
      }
      if (taskDependsOn(tasks, fromId, toId)) {
        throw new Error("This dependency would create a circular loop between tasks.");
      }
      if (target.dependencies.indexOf(fromId) === -1) target.dependencies.push(fromId);
      const sheet = getTasksSheet();
      const row = resolveRow(toId, schema);
      sheet.getRange(row, schema.map.dependencies.index + 1).setValue(joinDependencies(target.dependencies));
      const result = applyCascadeAndRollup(tasks, [toId], true);
      persistScheduleUpdates(result.updates, schema, sheet);
      cacheSet(CACHE_KEYS.TASKS, tasks);
      return { id: toId, dependencies: target.dependencies, cascaded: result.updates, conflicts: result.conflicts };
    } finally {
      lock.releaseLock();
    }
  }
  function removeDependency(fromId, toId) {
    const lock = LockService.getScriptLock();
    lock.waitLock(3e4);
    try {
      assertCanEdit();
      const schema = getSchema(false);
      if (!schema.map.dependencies) throw new Error('No "Dependencies" column found in the sheet.');
      let tasks = cacheGet(CACHE_KEYS.TASKS);
      if (!tasks) tasks = readAllTasksFromSheet(schema);
      const target = tasks.find((t) => t.id === toId);
      if (!target) throw new Error("Target task not found.");
      target.dependencies = target.dependencies.filter((d) => d !== fromId);
      const sheet = getTasksSheet();
      const row = resolveRow(toId, schema);
      sheet.getRange(row, schema.map.dependencies.index + 1).setValue(joinDependencies(target.dependencies));
      const conflicts = computeLockConflicts(tasks);
      cacheSet(CACHE_KEYS.TASKS, tasks);
      return { id: toId, dependencies: target.dependencies, conflicts };
    } finally {
      lock.releaseLock();
    }
  }
  function reorderTask(draggedId, targetId, insertBefore) {
    if (draggedId === targetId) return { moved: false };
    const lock = LockService.getScriptLock();
    lock.waitLock(3e4);
    try {
      assertCanEdit();
      const schema = getSchema(false);
      const sheet = getTasksSheet();
      let tasks = cacheGet(CACHE_KEYS.TASKS);
      if (!tasks) tasks = readAllTasksFromSheet(schema);
      const dragged = tasks.find((t) => t.id === draggedId);
      const target = tasks.find((t) => t.id === targetId);
      if (!dragged || !target) throw new Error("Task not found.");
      if (effectiveParent(dragged, tasks) !== effectiveParent(target, tasks)) {
        throw new Error("Tasks must have the same parent to be reordered this way.");
      }
      const sourceRow = resolveRow(draggedId, schema);
      const targetRow = resolveRow(targetId, schema);
      const rowValues = sheet.getRange(sourceRow, 1, 1, schema.columnCount).getValues();
      cacheRemove(CACHE_KEYS.IDROWMAP);
      sheet.deleteRow(sourceRow);
      const destinationRow = insertBefore ? targetRow > sourceRow ? targetRow - 1 : targetRow : targetRow > sourceRow ? targetRow : targetRow + 1;
      sheet.insertRowBefore(destinationRow);
      sheet.getRange(destinationRow, 1, 1, schema.columnCount).setValues(rowValues);
      rebuildIdRowMap(schema);
      cacheRemove(CACHE_KEYS.TASKS);
      return { moved: true };
    } finally {
      lock.releaseLock();
    }
  }
  function effectiveParent(task, tasks) {
    if (!task.parent || task.parent === task.id) return "";
    const parentTask = tasks.find((t) => t.id === task.parent);
    return parentTask && parentTask.start && parentTask.end ? task.parent : "";
  }
  function persistScheduleUpdates(updates, schema, sheet) {
    updates.forEach((u) => {
      const row = resolveRow(u.id, schema);
      if (schema.map.start) sheet.getRange(row, schema.map.start.index + 1).setValue(formatDateForSheet(u.start));
      if (schema.map.end) sheet.getRange(row, schema.map.end.index + 1).setValue(formatDateForSheet(u.end));
      if (u.progress !== void 0 && schema.map.progress) sheet.getRange(row, schema.map.progress.index + 1).setValue(u.progress);
    });
  }
  function readAllTasksFromSheet(schema) {
    const sheet = getTasksSheet();
    const lastRow = sheet.getLastRow();
    if (lastRow < 2) return [];
    const values = sheet.getRange(2, 1, lastRow - 1, schema.columnCount).getValues();
    const tasks = [];
    values.forEach((row, i) => {
      const idCell = schema.map.id ? row[schema.map.id.index] : "";
      if (idCell === "" || idCell === null || idCell === void 0) return;
      tasks.push(rowToTask(row, schema, i + 2));
    });
    return tasks;
  }
  function rowToTask(row, schema, rowNumber) {
    const get = (key) => schema.map[key] ? row[schema.map[key].index] : "";
    const task = {
      id: String(get("id")),
      name: String(get("name") || ""),
      start: formatDateForClient(get("start")) || "",
      end: formatDateForClient(get("end")) || "",
      progress: schema.map.progress ? clamp2(Number(get("progress")) || 0, 0, 100) : 0,
      dependencies: schema.map.dependencies ? parseDependencies(get("dependencies")) : [],
      resource: schema.map.resource ? String(get("resource") || "") : "",
      color: schema.map.color ? String(get("color") || "") : "",
      parent: schema.map.parent ? String(get("parent") || "") : "",
      locked: schema.map.locked ? parseBoolean(get("locked")) : false,
      conflict: false,
      // Même parseur que "Dependencies" : une liste séparée par des virgules
      // dans une seule cellule — la sémantique diffère (texte libre plutôt
      // qu'IDs de tâches) mais le format et le parsing sont identiques.
      tags: schema.map.tags ? parseDependencies(get("tags")) : [],
      extra: {},
      row: rowNumber
    };
    schema.extra.forEach((col) => {
      task.extra[col.header] = row[col.index];
    });
    return task;
  }
  function taskToRowArray(task, schema) {
    const row = new Array(schema.columnCount).fill("");
    if (schema.map.id) row[schema.map.id.index] = task.id;
    if (schema.map.name) row[schema.map.name.index] = task.name || "";
    if (schema.map.start) row[schema.map.start.index] = formatDateForSheet(task.start);
    if (schema.map.end) row[schema.map.end.index] = formatDateForSheet(task.end);
    if (schema.map.progress) row[schema.map.progress.index] = clamp2(Number(task.progress) || 0, 0, 100);
    if (schema.map.dependencies) row[schema.map.dependencies.index] = joinDependencies(task.dependencies || []);
    if (schema.map.resource) row[schema.map.resource.index] = task.resource || "";
    if (schema.map.color) row[schema.map.color.index] = task.color || "";
    if (schema.map.parent) row[schema.map.parent.index] = task.parent || "";
    if (schema.map.locked) row[schema.map.locked.index] = !!task.locked;
    if (schema.map.tags) row[schema.map.tags.index] = joinDependencies(task.tags || []);
    schema.extra.forEach((col) => {
      const hasValue = task.extra && Object.prototype.hasOwnProperty.call(task.extra, col.header);
      row[col.index] = hasValue ? task.extra[col.header] : "";
    });
    return row;
  }
  function validateTaskInput(data) {
    if (!data || typeof data !== "object") throw new Error("Invalid task data.");
    if (!data.name || !String(data.name).trim()) throw new Error("Task name is required.");
    if (!data.start || !data.end) throw new Error("Start and end dates are required.");
    if (String(data.end) < String(data.start)) throw new Error("The end date must be on or after the start date.");
  }
  function normalizeIncomingTask(data) {
    return {
      id: data.id || "",
      name: String(data.name).trim(),
      start: data.start,
      end: data.end,
      progress: clamp2(Number(data.progress) || 0, 0, 100),
      dependencies: Array.isArray(data.dependencies) ? data.dependencies.filter(Boolean) : void 0,
      resource: data.resource ? String(data.resource).trim() : "",
      color: data.color ? String(data.color).trim() : "",
      parent: data.parent ? String(data.parent).trim() : "",
      locked: !!data.locked,
      tags: Array.isArray(data.tags) ? data.tags.map((tag) => String(tag).trim()).filter(Boolean) : [],
      extra: data.extra && typeof data.extra === "object" ? data.extra : {}
    };
  }
  function resolveRow(id, schema) {
    let map = cacheGet(CACHE_KEYS.IDROWMAP);
    if (!map) map = rebuildIdRowMap(schema);
    const row = map[id];
    if (row) {
      const sheet = getTasksSheet();
      const cellId = String(sheet.getRange(row, schema.map.id.index + 1).getValue());
      if (cellId === id) return row;
    }
    map = rebuildIdRowMap(schema);
    const resolvedRow = map[id];
    if (!resolvedRow) {
      throw new Error(`Task not found (ID: ${id}). It may have been deleted by another user. Click "Refresh".`);
    }
    return resolvedRow;
  }
  function rebuildIdRowMap(schema) {
    const sheet = getTasksSheet();
    const lastRow = sheet.getLastRow();
    const map = {};
    if (lastRow >= 2 && schema.map.id) {
      const ids = sheet.getRange(2, schema.map.id.index + 1, lastRow - 1, 1).getValues();
      ids.forEach((r, i) => {
        const id = String(r[0]);
        if (id) map[id] = i + 2;
      });
    }
    cacheSet(CACHE_KEYS.IDROWMAP, map);
    return map;
  }
  function patchIdRowMap(id, row) {
    const map = cacheGet(CACHE_KEYS.IDROWMAP);
    if (!map) return;
    map[id] = row;
    cacheSet(CACHE_KEYS.IDROWMAP, map);
  }

  // src/service/setup.ts
  function setupSampleSheet(overwrite) {
    const id = getActiveSpreadsheetId();
    if (!id) throw new Error("No source Google Sheet configured.");
    assertIsAdmin();
    const ss = SpreadsheetApp.openById(id);
    let sheet = ss.getSheetByName(SHEET_NAME);
    const alreadyExisted = !!sheet;
    if (alreadyExisted && !overwrite) {
      return { created: false, alreadyExisted: true };
    }
    if (sheet) {
      sheet.clear();
    } else {
      sheet = ss.insertSheet(SHEET_NAME);
    }
    const headers = PLANNER_TASKS_HEADERS;
    const today = /* @__PURE__ */ new Date();
    const d = (offsetDays) => {
      const dt = new Date(today);
      dt.setDate(dt.getDate() + offsetDays);
      return dt;
    };
    const rows = [
      ["TSK-000001", "Phase 1 - Preparation", "", d(0), d(5), 63, "", "", "", "", "", false],
      ["TSK-000002", "Project scoping", "TSK-000001", d(0), d(2), 100, "", "Alice", "scoping", "#4f8cff", "", false],
      ["TSK-000003", "Requirements document", "TSK-000001", d(2), d(5), 60, "TSK-000002", "Alice", "docs", "#4f8cff", "", false],
      ["TSK-000004", "Client sign-off", "TSK-000001", d(5), d(5), 0, "TSK-000003", "Bob", "sign-off", "#4f8cff", "", false],
      ["TSK-000005", "Phase 2 - Design", "", d(5), d(9), 0, "", "", "", "", "", false],
      ["TSK-000006", "UI mockups", "TSK-000005", d(5), d(9), 0, "TSK-000004", "Chloe", "design", "#f5a623", "", false],
      ["TSK-000007", "Technical architecture", "TSK-000005", d(5), d(8), 0, "TSK-000004", "David", "design,architecture", "#f5a623", "", false],
      ["TSK-000008", "Phase 3 - Build", "", d(9), d(23), 0, "", "", "", "", "", false],
      ["TSK-000009", "Development", "TSK-000008", d(9), d(19), 0, "", "", "", "", "", false],
      ["TSK-000010", "Backend implementation", "TSK-000009", d(9), d(15), 0, "TSK-000006,TSK-000007", "David", "backend,dev", "#7ed321", "", false],
      ["TSK-000011", "Frontend implementation", "TSK-000009", d(9), d(19), 0, "TSK-000006,TSK-000007", "David", "frontend,dev", "#7ed321", "", false],
      ["TSK-000012", "Testing & QA", "TSK-000008", d(19), d(23), 0, "TSK-000009", "Bob, Chloe", "qa,testing", "#7ed321", "", false],
      ["TSK-000013", "Phase 4 - Launch", "", d(23), d(23), 0, "", "", "", "", "", false],
      ["TSK-000014", "Go live", "TSK-000013", d(23), d(23), 0, "TSK-000012", "Alice", "launch", "#d0021b", "", false]
    ];
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight("bold").setBackground("#f1f3f4");
    sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
    sheet.getRange(2, 4, rows.length, 2).setNumberFormat("yyyy-mm-dd");
    sheet.setFrozenRows(1);
    sheet.autoResizeColumns(1, headers.length);
    if (!ss.getSheetByName(RESOURCES_SHEET_NAME)) {
      const resourcesSheet = ss.insertSheet(RESOURCES_SHEET_NAME);
      resourcesSheet.getRange(1, 1, 1, 1).setValues([["Name"]]).setFontWeight("bold").setBackground("#f1f3f4");
      resourcesSheet.getRange(2, 1, 4, 1).setValues([["Alice"], ["Bob"], ["Chloe"], ["David"]]);
      resourcesSheet.setFrozenRows(1);
      resourcesSheet.autoResizeColumns(1, 1);
    }
    if (!ss.getSheetByName(TAGS_SHEET_NAME)) {
      const tagsSheet = ss.insertSheet(TAGS_SHEET_NAME);
      const tagRows = [
        ["scoping", "#4f8cff"],
        ["docs", "#f5a623"],
        ["sign-off", "#7ed321"],
        ["design", "#d0021b"],
        ["architecture", "#9013fe"],
        ["backend", "#50e3c2"],
        ["dev", "#b8860b"],
        ["frontend", "#ff6f91"],
        ["qa", "#4f8cff"],
        ["testing", "#f5a623"],
        ["launch", "#7ed321"]
      ];
      tagsSheet.getRange(1, 1, 1, 2).setValues([["Name", "Color"]]).setFontWeight("bold").setBackground("#f1f3f4");
      tagsSheet.getRange(2, 1, tagRows.length, 2).setValues(tagRows);
      tagsSheet.setFrozenRows(1);
      tagsSheet.autoResizeColumns(1, 2);
    }
    clearAllCaches();
    return { created: true, alreadyExisted };
  }

  // src/install/index.ts
  var PLANNER_WORKBOOK_TITLE = "MyAssistant_Planner";
  function installPlanner() {
    const info = getActiveProjectInfo();
    const alreadyConfigured = info.configured;
    if (alreadyConfigured) assertIsAdmin();
    const shared = DriveIndex.discoverSharedConfig();
    const parentFolderId = shared && shared.plannerFolderId ? shared.plannerFolderId : void 0;
    const plannerSpreadsheetId = ensureWorkbook(alreadyConfigured ? info.id : "", PLANNER_WORKBOOK_TITLE, [[SHEET_NAME, PLANNER_TASKS_HEADERS]], parentFolderId);
    if (!alreadyConfigured) {
      setConfigValue("PLANNER_SPREADSHEET_ID", plannerSpreadsheetId);
      setupSampleSheet(true);
    }
    DriveIndex.writeSharedConfig({ plannerSpreadsheetId });
    return { plannerSpreadsheetId, alreadyConfigured };
  }

  // src/ui/index.html
  var ui_default = `<base target="_top">
<!-- v10 : redimensionnement de colonnes natif (absent de la branche 9.x).
     En contrepartie, l'\xE9dition "MIT/Community" de la 10.0.0 a retir\xE9 le
     plugin marker gratuit \u2014 le trait "Today" est donc recr\xE9\xE9 \xE0 la main
     (voir refreshTodayMarker_ dans client.js) plut\xF4t que via gantt.addMarker.
     Repli sur unpkg si jsDelivr est bloqu\xE9 (bloqueur de script, r\xE9seau
     restrictif...). DHTMLX reste charg\xE9 depuis un CDN, jamais bundl\xE9 (\xA74.9). -->
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/dhtmlx-gantt@10/codebase/dhtmlxgantt.min.css"
      onerror="this.onerror=null;this.href='https://unpkg.com/dhtmlx-gantt@10/codebase/dhtmlxgantt.min.css';">
<style>/*__CSS__*/</style>

<header class="toolbar">
  <h1><span data-icon="calendar"></span> <span class="toolbar-title-text">MyAssistant-Planner</span></h1>
  <span id="activeProjectLabel" class="project-label" style="display:none;">
    <span data-icon="fileText"></span><span class="project-label-text"></span>
  </span>

  <div class="search-wrap">
    <span data-icon="search"></span>
    <input type="text" id="searchInput" class="search-input" data-i18n-placeholder="toolbar.searchPlaceholder" placeholder="Search tasks\u2026">
  </div>

  <div class="toolbar-sep"></div>

  <button id="btnNewTask" class="btn btn-primary" data-i18n-title="toolbar.newTaskTitle"><span data-icon="plus"></span> <span data-i18n="toolbar.newTask">New Task</span></button>

  <!-- Boutons de visibilit\xE9 : ic\xF4ne seule + tooltip (data-i18n-title) partout,
       pour ne plus m\xE9langer ic\xF4ne seule et ic\xF4ne+texte dans la m\xEAme barre
       (issue #87). Le libell\xE9 visible reste r\xE9serv\xE9 \xE0 btnNewTask, seule
       action principale de la barre. -->
  <div class="btn-cluster">
    <button id="btnToggleArrows" class="btn btn-icon active" data-i18n-title="toolbar.linksTitle" data-i18n-aria="toolbar.linksTitle"><span data-icon="eye"></span></button>
    <button id="btnToggleNotes" class="btn btn-icon" data-i18n-title="toolbar.notesTitle" data-i18n-aria="toolbar.notesTitle"><span data-icon="fileText"></span></button>
    <button id="btnToggleGrid" class="btn btn-icon active" data-i18n-title="toolbar.taskListTitle" data-i18n-aria="toolbar.taskListTitle"><span data-icon="sidebar"></span></button>
    <div class="dropdown">
      <button id="btnColumnsVisibility" class="btn btn-icon" data-i18n-title="toolbar.columnsTitle" data-i18n-aria="toolbar.columnsTitle"><span data-icon="columns"></span></button>
      <div id="columnsVisibilityPanel" class="dropdown-panel"></div>
    </div>
    <div class="dropdown">
      <button id="btnTagFilter" class="btn btn-icon detail-level-btn" data-i18n-title="toolbar.tagFilterTitle" data-i18n-aria="toolbar.tagFilterTitle"><span data-icon="tag"></span><span id="tagFilterBadge" class="detail-level-badge" hidden></span></button>
      <div id="tagFilterPanel" class="dropdown-panel"></div>
    </div>
  </div>

  <div class="dropdown">
    <button id="btnDetailLevel" class="btn btn-icon detail-level-btn" data-i18n-title="toolbar.detailTitle" data-i18n-aria="toolbar.detailTitle"><span data-icon="chevronsDown"></span><span class="detail-level-badge" hidden></span></button>
    <div id="detailLevelPanel" class="dropdown-panel detail-level-panel"></div>
  </div>

  <button id="btnToggleCriticalPath" class="btn btn-icon" data-i18n-title="toolbar.criticalPathTitle" data-i18n-aria="toolbar.criticalPathTitle"><span data-icon="flag"></span></button>
  <button id="btnVersions" class="btn btn-icon" data-i18n-title="toolbar.versionsTitle" data-i18n-aria="toolbar.versionsTitle"><span data-icon="clock"></span></button>

  <div class="toolbar-sep"></div>

  <div class="btn-cluster">
    <button id="btnZoomOut" class="btn btn-icon" data-i18n-title="toolbar.zoomOutTitle" data-i18n-aria="toolbar.zoomOutTitle"><span data-icon="minus"></span></button>
    <button id="btnZoomIn" class="btn btn-icon" data-i18n-title="toolbar.zoomInTitle" data-i18n-aria="toolbar.zoomInTitle"><span data-icon="plus"></span></button>
  </div>
  <button id="btnToday" class="btn btn-icon" data-i18n-title="toolbar.todayTitle" data-i18n-aria="toolbar.todayTitle"><span data-icon="target"></span></button>

  <div class="toolbar-spacer"></div>

  <span id="statusPill" class="status-pill"></span>
  <div class="lang-switch" id="lang-switch">
    <button type="button" class="lang-btn" data-lang="fr">FR</button>
    <button type="button" class="lang-btn" data-lang="en">EN</button>
  </div>
  <div class="btn-cluster">
    <button id="btnExportPng" class="btn btn-icon" data-i18n-title="toolbar.exportPngTitle" data-i18n-aria="toolbar.exportPngTitle"><span data-icon="download"></span></button>
    <button id="btnRefresh" class="btn btn-icon" data-i18n-title="toolbar.refreshTitle" data-i18n-aria="toolbar.refreshTitle"><span data-icon="refreshCw"></span></button>
    <button id="btnSwitchProject" class="btn btn-icon" data-i18n-title="toolbar.switchProjectTitle" data-i18n-aria="toolbar.switchProjectTitle" style="display:none;"><span data-icon="settings"></span></button>
  </div>
</header>
<!-- Comparaison active avec une version fig\xE9e (d\xE9rive). -->
<div id="driftBar" class="drift-bar" hidden>
  <span id="driftSummary"></span>
  <button id="btnDriftDetails" type="button" class="btn btn-ghost" data-i18n="drift.details">Details</button>
  <button id="btnDriftStop" type="button" class="btn btn-ghost" data-i18n="drift.stop">Stop comparing</button>
</div>

<main>
  <div id="plannerPage" class="planner-page">
    <div id="loadingOverlay" class="loading-overlay visible">
      <div class="spinner"></div>
      <span data-i18n="loading.plan">Loading plan\u2026</span>
    </div>
    <div id="timeline"></div>
  </div>

  <!-- Full-page administration view: project connection, members and shared settings. -->
  <section id="adminPage" class="admin-page" hidden>
    <div class="admin-shell">
      <div class="admin-page-header">
        <div>
          <div class="admin-eyebrow" data-i18n="admin.eyebrow">Planner administration</div>
          <h2 data-i18n="admin.title">Administration</h2>
          <p data-i18n="admin.desc">Manage the active project, user access and shared settings.</p>
        </div>
        <button id="btnAdminBack" class="btn btn-ghost" type="button">
          <span data-icon="arrowLeft"></span><span data-i18n="admin.back">Back to planning</span>
        </button>
      </div>

      <div class="admin-layout">
        <nav class="admin-nav" data-i18n-aria="admin.navLabel" aria-label="Administration sections">
          <button type="button" class="admin-nav-item active" data-admin-panel="project">
            <span data-icon="fileText"></span><span data-i18n="admin.navProject">Project</span>
          </button>
          <button type="button" class="admin-nav-item" data-admin-panel="users">
            <span data-icon="users"></span><span data-i18n="admin.navUsers">Users & access</span>
          </button>
          <button type="button" class="admin-nav-item" data-admin-panel="tags">
            <span data-icon="tag"></span><span data-i18n="admin.navTags">Tags</span>
          </button>
          <button type="button" class="admin-nav-item" data-admin-panel="shared">
            <span data-icon="settings"></span><span data-i18n="admin.navShared">Shared settings</span>
          </button>
        </nav>

        <div class="admin-content">
          <section id="adminPanelProject" class="admin-panel active" data-admin-panel-content="project">
            <div class="admin-card">
              <div class="admin-card-header">
                <div>
                  <h3 data-i18n="config.connectTitle">Connect to a Google Sheet</h3>
                  <p data-i18n="config.connectDesc">Paste the URL (or ID) of the Google Sheet to use as the data source for this plan.</p>
                </div>
                <a id="adminProjectLink" class="admin-project-link" href="#" target="_blank" hidden data-i18n="admin.openSheet">Open sheet</a>
              </div>
              <div id="adminProjectSummary" class="admin-project-summary" hidden></div>
              <div class="admin-inline-form">
                <input type="text" id="configSheetUrl" data-i18n-placeholder="config.sheetUrlPlaceholder" placeholder="https://docs.google.com/spreadsheets/d/\u2026">
                <button id="btnConfigConnect" class="btn btn-primary" type="button" data-i18n="config.connect">Connect</button>
              </div>
              <div id="configStatus" class="config-status"></div>
            </div>

            <div class="admin-card">
              <h3 data-i18n="install.title">Planner workbook</h3>
              <p data-i18n="install.desc">Don't have a sheet yet? Create one automatically, pre-filled with a sample plan.</p>
              <div class="config-actions left">
                <button id="btnInstallPlanner" class="btn btn-ghost" type="button"><span data-icon="folder"></span> <span data-i18n="install.run">Create a workbook for me</span></button>
              </div>
              <div id="installStatus" class="config-status"></div>
            </div>
          </section>

          <section id="adminPanelUsers" class="admin-panel" data-admin-panel-content="users">
            <div class="admin-card">
              <div class="admin-card-header">
                <div>
                  <h3 data-i18n="members.title">Users and access</h3>
                  <p data-i18n="members.desc">Assign a profile to each person who can use this planning.</p>
                </div>
              </div>
              <div id="accessModeBanner" class="access-mode-banner" hidden></div>

              <form id="memberAddForm" class="member-add-form">
                <div class="form-field">
                  <label for="memberEmail" data-i18n="members.email">Email</label>
                  <input type="email" id="memberEmail" autocomplete="email" data-i18n-placeholder="members.emailPlaceholder" placeholder="person@example.com" required>
                </div>
                <div class="form-field member-role-field">
                  <label for="memberRole" data-i18n="members.profile">Profile</label>
                  <select id="memberRole">
                    <option value="editor" data-i18n="members.roleEditor">Editor</option>
                    <option value="viewer" data-i18n="members.roleViewer">Viewer</option>
                    <option value="admin" data-i18n="members.roleAdmin">Administrator</option>
                  </select>
                </div>
                <button type="submit" class="btn btn-primary"><span data-icon="plus"></span> <span data-i18n="members.add">Add user</span></button>
              </form>

              <div class="members-table-wrap">
                <table class="members-table">
                  <thead>
                    <tr>
                      <th data-i18n="members.user">User</th>
                      <th data-i18n="members.profile">Profile</th>
                      <th class="member-actions-heading" data-i18n="members.actions">Actions</th>
                    </tr>
                  </thead>
                  <tbody id="membersTableBody"></tbody>
                </table>
                <div id="membersEmpty" class="members-empty" hidden data-i18n="members.empty">No managed users yet.</div>
              </div>
              <div id="membersStatus" class="config-status"></div>
            </div>

            <div class="role-guide">
              <div><strong data-i18n="members.roleAdmin">Administrator</strong><span data-i18n="members.roleAdminDesc">Planning, users and settings.</span></div>
              <div><strong data-i18n="members.roleEditor">Editor</strong><span data-i18n="members.roleEditorDesc">Can update tasks and dependencies.</span></div>
              <div><strong data-i18n="members.roleViewer">Viewer</strong><span data-i18n="members.roleViewerDesc">Read, filter and export only.</span></div>
            </div>
          </section>

          <section id="adminPanelTags" class="admin-panel" data-admin-panel-content="tags">
            <div class="admin-card">
              <div class="admin-card-header">
                <div>
                  <h3 data-i18n="tags.title">Tags</h3>
                  <p data-i18n="tags.desc">Give tags a color so they stand out as labels in the plan.</p>
                </div>
              </div>

              <form id="tagAddForm" class="member-add-form">
                <div class="form-field">
                  <label for="tagLabelInput" data-i18n="tags.name">Name</label>
                  <input type="text" id="tagLabelInput"data-i18n-placeholder="tags.namePlaceholder" placeholder="urgent" required>
                </div>
                <div class="form-field member-role-field">
                  <label for="tagColor" data-i18n="tags.color">Color</label>
                  <input type="color" id="tagColor" value="#4f8cff">
                </div>
                <button type="submit" class="btn btn-primary"><span data-icon="plus"></span> <span data-i18n="tags.add">Add tag</span></button>
              </form>

              <div class="members-table-wrap">
                <table class="members-table">
                  <thead>
                    <tr>
                      <th data-i18n="tags.name">Name</th>
                      <th data-i18n="tags.color">Color</th>
                      <th class="member-actions-heading" data-i18n="members.actions">Actions</th>
                    </tr>
                  </thead>
                  <tbody id="tagsTableBody"></tbody>
                </table>
                <div id="tagsEmpty" class="members-empty" hidden data-i18n="tags.empty">No tags yet.</div>
              </div>
              <div id="tagsStatus" class="config-status"></div>
            </div>
          </section>

          <section id="adminPanelShared" class="admin-panel" data-admin-panel-content="shared">
            <div class="admin-card">
              <h3 data-i18n="sharedConfig.title">Shared settings</h3>
              <p data-i18n="sharedConfig.desc">Script properties for this Apps Script project.</p>
              <div id="sharedConfigFields" class="shared-config-fields"></div>
              <div class="config-actions">
                <button type="button" class="btn btn-ghost" id="btnDiscoverSharedConfig"><span data-icon="search"></span> <span data-i18n="sharedConfig.discover">Discover shared config</span></button>
                <button type="button" class="btn btn-primary" id="btnSaveSharedConfig"><span data-icon="save"></span> <span data-i18n="sharedConfig.save">Save settings</span></button>
              </div>
              <div id="sharedConfigStatus" class="config-status"></div>
            </div>
          </section>
        </div>
      </div>
    </div>
  </section>
</main>

<!-- Task creation / edit modal -->
<div id="modalOverlay" class="modal-overlay">
  <div class="modal">
    <div class="modal-header">
      <h2 id="modalTitle" data-i18n="modal.taskTitle">Task</h2>
      <button id="modalClose" class="icon-btn" type="button" data-i18n-aria="modal.close" aria-label="Close"><span data-icon="x"></span></button>
    </div>
    <form id="taskForm" class="modal-body"></form>
    <div class="modal-footer">
      <button id="btnDeleteTask" type="button" class="btn btn-danger"><span data-icon="trash2"></span> <span data-i18n="action.delete">Delete</span></button>
      <div class="modal-footer-right">
        <button id="modalCancel" type="button" class="btn btn-ghost" data-i18n="action.cancel">Cancel</button>
        <button id="btnSaveTask" type="submit" form="taskForm" class="btn btn-primary"><span data-icon="save"></span> <span data-i18n="action.save">Save</span></button>
      </div>
    </div>
  </div>
</div>

<!-- Export as PNG: pick a date range independent from the current zoom/scroll
     (see openExportModal_ / exportChartAsPng_ in client.js). -->
<div id="exportOverlay" class="modal-overlay">
  <div class="modal" style="max-width:420px;">
    <div class="modal-header">
      <h2><span data-icon="download"></span> <span data-i18n="export.title">Export the chart</span></h2>
      <button id="exportModalClose" class="icon-btn" type="button" data-i18n-aria="modal.close" aria-label="Close"><span data-icon="x"></span></button>
    </div>
    <div class="modal-body">
      <div class="form-row">
        <div class="form-field half">
          <label data-i18n="export.from">From</label>
          <input type="date" id="exportFrom">
        </div>
        <div class="form-field half">
          <label data-i18n="export.to">To</label>
          <input type="date" id="exportTo">
        </div>
      </div>
      <div class="form-row">
        <div class="form-field">
          <label for="exportFormat" data-i18n="export.format">Format</label>
          <select id="exportFormat">
            <option value="png" data-i18n="export.formatPng">PNG image</option>
            <option value="pdf" data-i18n="export.formatPdf">PDF document</option>
          </select>
        </div>
      </div>
      <div class="form-row">
        <div class="form-field">
          <label for="exportDetail" data-i18n="export.detail">Meeting view</label>
          <select id="exportDetail">
            <option value="current" data-i18n="export.detailCurrent">Current view</option>
          </select>
          <div class="field-hint" data-i18n="export.detailHint">Executive and summary views temporarily collapse lower-level tasks without changing the working view.</div>
        </div>
      </div>
      <div class="field-hint" data-i18n="export.hint">Captures this date range at full width/height, regardless of the current zoom or scroll position.</div>
    </div>
    <div class="modal-footer">
      <div></div>
      <div class="modal-footer-right">
        <button id="exportModalCancel" type="button" class="btn btn-ghost" data-i18n="action.cancel">Cancel</button>
        <button id="btnExportConfirm" type="button" class="btn btn-primary"><span data-icon="download"></span> <span data-i18n="export.export">Export</span></button>
      </div>
    </div>
  </div>
</div>

<!-- Actions de backlog reli\xE9es \xE0 une t\xE2che (D-026), en lecture seule. -->
<div id="taskActionsOverlay" class="modal-overlay">
  <div class="modal" style="max-width:560px;">
    <div class="modal-header">
      <h2 id="taskActionsTitle"></h2>
      <button id="taskActionsClose" class="icon-btn" type="button" data-i18n-aria="modal.close" aria-label="Close"><span data-icon="x"></span></button>
    </div>
    <div class="modal-body" id="taskActionsBody"></div>
  </div>
</div>

<!-- Versions fig\xE9es du planning : figer, arbre, comparer. -->
<div id="versionsOverlay" class="modal-overlay">
  <div class="modal" style="max-width:620px;">
    <div class="modal-header">
      <h2 data-i18n="versions.title">Planning versions</h2>
      <button id="versionsClose" class="icon-btn" type="button" data-i18n-aria="modal.close" aria-label="Close"><span data-icon="x"></span></button>
    </div>
    <div class="modal-body">
      <form id="freezeForm" class="freeze-form">
        <p class="field-hint" data-i18n="versions.freezeHint"></p>
        <div class="freeze-row">
          <input type="text" id="freezeName" data-i18n-placeholder="versions.namePlaceholder" placeholder="Name">
          <button type="submit" id="btnFreeze" class="btn btn-primary"><span data-icon="save"></span> <span data-i18n="versions.freeze">Freeze</span></button>
        </div>
        <input type="text" id="freezeNote" data-i18n-placeholder="versions.notePlaceholder" placeholder="Note">
      </form>
      <div id="versionsTree" class="versions-tree"></div>
    </div>
  </div>
</div>

<!-- D\xE9tail de la d\xE9rive : t\xE2ches qui glissent et actions qui l'expliquent. -->
<div id="driftOverlay" class="modal-overlay">
  <div class="modal" style="max-width:620px;">
    <div class="modal-header">
      <h2 id="driftTitle"></h2>
      <button id="driftClose" class="icon-btn" type="button" data-i18n-aria="modal.close" aria-label="Close"><span data-icon="x"></span></button>
    </div>
    <div class="modal-body" id="driftBody"></div>
  </div>
</div>

<div id="toastContainer" class="toast-container"></div>

<!-- DHTMLX Gantt: purpose-built Gantt engine. -->
<script src="https://cdn.jsdelivr.net/npm/dhtmlx-gantt@10/codebase/dhtmlxgantt.min.js"><\/script>
<script>
  if (typeof gantt === 'undefined') {
    document.write('<script src="https://unpkg.com/dhtmlx-gantt@10/codebase/dhtmlxgantt.min.js"><\\/script>');
  }
<\/script>

<!-- html2canvas : capture 100% c\xF4t\xE9 navigateur (voir btnExportPng /
     renderChartToCanvas_ dans client.js) \u2014 aucune donn\xE9e du planning n'est
     envoy\xE9e \xE0 un service tiers. -->
<script src="https://cdn.jsdelivr.net/npm/html2canvas@1/dist/html2canvas.min.js"><\/script>
<script>
  if (typeof html2canvas === 'undefined') {
    document.write('<script src="https://unpkg.com/html2canvas@1/dist/html2canvas.min.js"><\\/script>');
  }
<\/script>

<!-- jsPDF : export PDF 100% c\xF4t\xE9 navigateur (voir downloadCanvasAsPdf_
     dans client.js), \xE0 partir du m\xEAme canvas que l'export PNG \u2014 aucune
     donn\xE9e du planning n'est envoy\xE9e \xE0 un service tiers. -->
<script src="https://cdn.jsdelivr.net/npm/jspdf@2/dist/jspdf.umd.min.js"><\/script>
<script>
  if (typeof jspdf === 'undefined') {
    document.write('<script src="https://unpkg.com/jspdf@2/dist/jspdf.umd.min.js"><\\/script>');
  }
<\/script>

<script>/*__JS__*/<\/script>
`;

  // src/ui/styles.css
  var styles_default = `:root {
  --color-bg: #f5f6f8;
  --color-panel: #ffffff;
  --color-border: #dcdfe4;
  --color-text: #1f2430;
  --color-text-muted: #6b7280;
  --color-primary: #4f8cff;
  --color-primary-dark: #3b6fd6;
  --color-danger: #d03b3b;
  --color-success: #0ca30c;
  --color-warning: #fab219;
  --radius: 8px;
  --toolbar-height: 56px;
  /* Cases \xE0 cocher et boutons radio aux couleurs de l'application (panneaux
     de la barre d'outils comme modales), pas au bleu par d\xE9faut du navigateur. */
  accent-color: var(--color-primary);
}

* { box-sizing: border-box; }

html, body {
  margin: 0;
  padding: 0;
  height: 100%;
  font-family: 'Segoe UI', Roboto, -apple-system, BlinkMacSystemFont, Arial, sans-serif;
  color: var(--color-text);
  background: var(--color-bg);
}

body {
  display: flex;
  flex-direction: column;
  height: 100vh;
  overflow: hidden;
}

button {
  font-family: inherit;
  cursor: pointer;
}

.toolbar {
  min-height: var(--toolbar-height);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  row-gap: 6px;
  padding: 8px 14px;
  background: var(--color-panel);
  border-bottom: 1px solid var(--color-border);
  box-shadow: 0 1px 3px rgba(0,0,0,0.04);
  z-index: 20;
}

/* \xC9crans \xE9troits (~14") : \`.toolbar\` seul (voir ci-dessus, flex-wrap) suffit
   \xE0 ne plus jamais couper de bouton \u2014 body{overflow:hidden} ne clippe alors
   plus qu'un d\xE9bordement qui ne peut plus se produire. Ce point de rupture
   r\xE9duit aussi le nombre de retours \xE0 la ligne n\xE9cessaires. */
@media (max-width: 980px) {
  .toolbar-title-text { display: none; }
  .search-input { width: 120px; }
}

.toolbar h1 {
  font-size: 15px;
  font-weight: 600;
  margin: 0 12px 0 0;
  white-space: nowrap;
}

.toolbar-sep {
  width: 1px;
  height: 24px;
  background: var(--color-border);
  margin: 0 4px;
}

/* Regroupe visuellement des ic\xF4nes de nature proche (visibilit\xE9, zoom,
   export/rafra\xEEchissement/r\xE9glages) avec un espacement plus serr\xE9 que le
   reste de la barre, sans fusionner leurs bordures \u2014 \xE9vite tout risque de
   \`overflow:hidden\` qui couperait un panneau d\xE9roulant contenu dedans
   (ex: btnColumnsVisibility). Voir issue #87. */
.btn-cluster { display: inline-flex; align-items: center; gap: 3px; }

.toolbar-spacer { flex: 1; }
/* Quand la barre d'outils passe \xE0 la ligne (\xE9cran \xE9troit), \`.toolbar-spacer\`
   ne pousse plus rien : il reste sur la ligne pr\xE9c\xE9dente. Cette marge auto
   sur le premier \xE9l\xE9ment du groupe de droite le garde align\xE9 \xE0 droite quelle
   que soit la ligne o\xF9 il atterrit \u2014 et ne change rien sur une seule ligne,
   les marges auto absorbant alors l'espace libre \xE0 la place du spacer. */
#statusPill { margin-left: auto; }

.search-wrap { position: relative; display: inline-flex; align-items: center; }
.search-wrap .icon {
  position: absolute;
  left: 9px;
  color: var(--color-text-muted);
  pointer-events: none;
}

.search-input {
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  padding: 7px 10px 7px 30px;
  font-size: 13px;
  width: 180px;
}
.search-input:focus { outline: 2px solid rgba(79,140,255,0.35); border-color: var(--color-primary); }

.dropdown { position: relative; }
.dropdown-panel {
  display: none;
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  min-width: 200px;
  max-height: 320px;
  overflow-y: auto;
  background: var(--color-panel);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  box-shadow: 0 12px 30px rgba(0,0,0,0.15);
  padding: 10px;
  font-size: 13px;
  z-index: 40;
}
.dropdown-panel.open { display: block; }

/* Intitul\xE9 de panneau (voir renderDetailLevelPanel_) : ce qui permet aux
   segments de ne porter qu'un chiffre. */
.dropdown-panel .panel-label {
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: .04em;
  color: var(--color-text-muted);
  margin-bottom: 8px;
}
/* Note explicative en pied de panneau : d\xE9tach\xE9e de ce qui la pr\xE9c\xE8de,
   contrairement au m\xEAme .field-hint coll\xE9 sous son champ dans une modale. */
.dropdown-panel .field-hint { margin-top: 10px; padding-top: 9px; border-top: 1px solid var(--color-border); }

/* Contr\xF4le segment\xE9 du panneau "D\xE9tail" : un seul segment s\xE9lectionn\xE9, le
   choix entier visible d'un coup \u2014 plus direct qu'une liste de boutons
   radio pour un r\xE9glage \xE0 trois ou quatre valeurs. */
/* Un peu plus large que le panneau "Colonnes" : la note de pied y tient en
   deux lignes plut\xF4t que quatre. */
.detail-level-panel { min-width: 240px; }

.level-choice {
  display: flex;
  flex-wrap: wrap;
  gap: 2px;
  padding: 2px;
  background: #eef1f5;
  border-radius: 7px;
}
.level-choice-btn {
  flex: 1;
  min-width: 34px;
  border: 0;
  background: transparent;
  border-radius: 5px;
  padding: 6px 8px;
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  color: var(--color-text-muted);
  transition: background .12s, color .12s;
}
.level-choice-btn:hover { background: rgba(255,255,255,0.65); color: var(--color-text); }
.level-choice-btn.is-selected {
  background: var(--color-panel);
  color: var(--color-primary);
  box-shadow: 0 1px 2px rgba(0,0,0,0.12);
}

/* Pastille du bouton "D\xE9tail" : rappelle le nombre de niveaux affich\xE9s
   sans \xE9largir le bouton (voir updateDetailLevelButtonState_). Elle
   n'appara\xEEt que lorsqu'un niveau est appliqu\xE9, donc toujours sur le
   bouton actif (fond bleu plein) \u2014 d'o\xF9 le contraste invers\xE9. */
.detail-level-btn { position: relative; }
.detail-level-badge {
  position: absolute;
  top: -5px;
  right: -5px;
  min-width: 16px;
  height: 16px;
  padding: 0 3px;
  border-radius: 999px;
  border: 1px solid var(--color-primary-dark);
  background: var(--color-panel);
  color: var(--color-primary);
  font-size: 10px;
  font-weight: 700;
  line-height: 14px;
  text-align: center;
}
.detail-level-badge[hidden] { display: none; }

.project-label {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  color: var(--color-text-muted);
  background: #eef1f5;
  padding: 5px 10px;
  border-radius: 999px;
  max-width: 220px;
}

.project-label .project-label-text {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 1px solid var(--color-border);
  background: var(--color-panel);
  color: var(--color-text);
  border-radius: var(--radius);
  padding: 7px 12px;
  font-size: 13px;
  font-weight: 500;
  white-space: nowrap;
  transition: background .12s, border-color .12s;
}
.btn:hover { background: #f0f2f5; }
.btn.active { background: var(--color-primary); color: #fff; border-color: var(--color-primary-dark); }
.btn-primary { background: var(--color-primary); color: #fff; border-color: var(--color-primary-dark); }
.btn-primary:hover { background: var(--color-primary-dark); }
.btn-danger { background: #fff; color: var(--color-danger); border-color: #f3c1c2; }
.btn-danger:hover { background: #fdecec; }
.btn-ghost { background: transparent; border-color: transparent; }
.btn-ghost:hover { background: #f0f2f5; }
.btn-icon { padding: 7px 9px; }

.status-pill {
  font-size: 12px;
  padding: 5px 10px;
  border-radius: 999px;
  background: #eef1f5;
  color: var(--color-text-muted);
  white-space: nowrap;
  transition: background .2s, color .2s;
}
.status-pill.saving { background: #fff6e0; color: var(--color-warning); }
.status-pill.saved { background: #e6f7ef; color: var(--color-success); }
.status-pill.error { background: #fdecec; color: var(--color-danger); }

/* \xC9tiquette color\xE9e d'un tag \u2014 couleur de fond fournie inline par tag
   (registre "Tags", voir tagColor_ dans client.js), le texte alterne
   noir/blanc selon le contraste (tagTextColor_). */
.tag-chip {
  display: inline-flex;
  align-items: center;
  margin: 1px 3px 1px 0;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  line-height: 1.6;
  white-space: nowrap;
}
.tags-chip-preview { margin-top: 6px; min-height: 20px; }

.lang-switch {
  display: inline-flex;
  flex-shrink: 0;
  border: 1px solid var(--color-border);
  border-radius: 999px;
  overflow: hidden;
  height: 30px;
}
.lang-btn {
  background: var(--color-panel);
  border: none;
  color: var(--color-text-muted);
  font-size: 11px;
  font-weight: 700;
  padding: 0 10px;
  cursor: pointer;
}
.lang-btn.active { background: var(--color-primary); color: #fff; }

main {
  position: relative;
  flex: 1;
  min-height: 0;
  background: var(--color-panel);
  overflow: hidden;
}

.planner-page { position: relative; width: 100%; height: 100%; }
#timeline {
  height: 100%;
  width: 100%;
}

.loading-overlay {
  position: absolute;
  inset: 0;
  display: none;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  background: rgba(255,255,255,0.85);
  z-index: 30;
  font-size: 13px;
  color: var(--color-text-muted);
}
.loading-overlay.visible { display: flex; }

.spinner {
  width: 28px;
  height: 28px;
  border: 3px solid var(--color-border);
  border-top-color: var(--color-primary);
  border-radius: 50%;
  animation: spin .8s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }

.icon {
  width: 15px;
  height: 15px;
  flex-shrink: 0;
  vertical-align: -3px;
}
h1 .icon { width: 18px; height: 18px; vertical-align: -4px; }
.project-label .icon { width: 13px; height: 13px; }
.config-box h2 .icon { width: 20px; height: 20px; vertical-align: -4px; }
.toast .icon { width: 14px; height: 14px; margin-right: 4px; }

.gantt_grid_scale, .gantt_task_scale { background: var(--color-panel); color: var(--color-text); }
.gantt_row.gantt_selected, .gantt_row.odd.gantt_selected { background: #eaf1ff; }
.gantt_task_row.gantt_selected { background: #eaf1ff; }
.gantt_task_line.gantt_project { border-color: rgba(0,0,0,0.35); }

/* Libell\xE9 de t\xE2che (issue #17) : le th\xE8me DHTMLX par d\xE9faut rend ce texte
   dans un gris trop peu contrast\xE9, surtout une fois export\xE9 en PNG
   (html2canvas capture le rendu r\xE9el, donc ce correctif s'applique aussi
   \xE0 l'export). Texte dans la barre : blanc + l\xE9ger liser\xE9 sombre, lisible
   m\xEAme sur les couleurs de COLOR_PRESETS les plus claires (ex: #eda100).
   Texte hors barre (rightside_text, jalons/t\xE2ches courtes) : couleur de
   texte standard mais en gras, pour rester visible sur le fond clair du
   planning sans d\xE9pendre du gris par d\xE9faut de DHTMLX. */
.gantt_task_content {
  color: #fff;
  font-weight: 600;
  text-shadow: 0 1px 1px rgba(0, 0, 0, 0.35);
}
.gantt_task_line .gantt_side_content {
  color: var(--color-text);
  font-weight: 600;
}

/* Trait plein orang\xE9 + halo, d\xE9coll\xE9 de la barre (outline-offset) pour rester
   lisible quel que soit le fond (barre color\xE9e, sommaire vert, etc.) \u2014
   distinct du conflit (rouge pointill\xE9, prioritaire si les deux s'appliquent,
   voir l'ordre des r\xE8gles). Un simple outline de 2px passait inaper\xE7u sur
   des barres satur\xE9es : \xE9paissi + halo pour qu'il se d\xE9tache vraiment. */
.gantt_task_line.gantt-critical {
  outline: 3px solid var(--color-warning);
  outline-offset: 2px;
  box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.35), 0 0 8px 1px rgba(250, 178, 25, 0.85);
}
.gantt_task_line.gantt-conflict { outline: 2px dashed var(--color-danger); outline-offset: 1px; }

/* Fl\xE8ches de d\xE9pendance appartenant au chemin critique (voir
   gantt.templates.link_class) : m\xEAme orange que gantt-critical, sur le
   segment de ligne ET la pointe de fl\xE8che (triangle CSS \xE0 4 orientations \u2014
   noms de classe stables de DHTMLX depuis la v6). */
.gantt_task_link.gantt-critical-link .gantt_line_wrapper div {
  background-color: var(--color-warning);
  box-shadow: 0 0 4px 1px rgba(250, 178, 25, 0.85);
}
.gantt_task_link.gantt-critical-link .gantt_link_arrow_right { border-left-color: var(--color-warning); }
.gantt_task_link.gantt-critical-link .gantt_link_arrow_left { border-right-color: var(--color-warning); }
.gantt_task_link.gantt-critical-link .gantt_link_arrow_top { border-bottom-color: var(--color-warning); }
.gantt_task_link.gantt-critical-link .gantt_link_arrow_bottom { border-top-color: var(--color-warning); }

.gantt-links-hidden .gantt_task_link { display: none !important; }

.gantt_task { cursor: grab; }
.gantt_task.gantt-panning { cursor: grabbing; }
.gantt_task_line { cursor: pointer; }

.gantt_marker.today-marker { background-color: var(--color-danger); width: 2px; }
.gantt_marker.today-marker .gantt_marker_content {
  background-color: var(--color-danger);
  color: #fff;
  font-size: 11px;
  line-height: 1;
  padding: 3px 6px;
  border-radius: 3px;
  white-space: nowrap;
}

.color-picker { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.color-swatch {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 2px solid transparent;
  cursor: pointer;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 15px;
  line-height: 1;
}
.color-swatch.selected { border-color: var(--color-text); box-shadow: 0 0 0 2px #fff inset; }
.color-swatch-custom { background: #e5e7eb; color: #6b7280; border-style: dashed; border-color: #9aa1ab; }
.color-custom-input {
  position: absolute;
  width: 1px; height: 1px;
  padding: 0; margin: -1px;
  overflow: hidden;
  clip: rect(0,0,0,0);
  white-space: nowrap;
  border: 0;
}

.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(20, 22, 30, 0.45);
  display: none;
  align-items: flex-start;
  justify-content: center;
  padding: 6vh 16px;
  z-index: 100;
}
.modal-overlay.open { display: flex; }

.modal {
  background: var(--color-panel);
  border-radius: 12px;
  width: 100%;
  max-width: 560px;
  max-height: 88vh;
  display: flex;
  flex-direction: column;
  box-shadow: 0 20px 60px rgba(0,0,0,0.25);
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid var(--color-border);
}
.modal-header h2 { margin: 0; font-size: 16px; }

.icon-btn {
  border: none;
  background: transparent;
  font-size: 16px;
  color: var(--color-text-muted);
  padding: 4px 8px;
  border-radius: 6px;
}
.icon-btn:hover { background: #f0f2f5; }

.quick-add-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  color: var(--color-text-muted);
  font-size: 14px;
  line-height: 1;
  cursor: pointer;
  user-select: none;
}
.quick-add-btn:hover { background: var(--color-primary); color: #fff; }

.modal-body {
  padding: 18px 20px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.form-section { border: 1px solid var(--color-border); border-radius: 8px; }
.form-section > summary { cursor: pointer; padding: 9px 12px; font-size: 13px; font-weight: 600; user-select: none; }
.form-section[open] > summary { border-bottom: 1px solid var(--color-border); }
.form-section-body { padding: 12px; display: flex; flex-direction: column; gap: 14px; }

.form-row { display: flex; gap: 12px; }
.form-field { display: flex; flex-direction: column; gap: 5px; flex: 1; }
.form-field.half { flex: 1; min-width: 0; }
.form-field label { font-size: 12px; font-weight: 600; color: var(--color-text-muted); }
.field-hint { font-size: 11px; color: var(--color-text-muted); margin-top: 2px; }
.field-hint-warning { color: var(--color-danger); display: flex; align-items: center; gap: 4px; }
.field-hint-warning .icon { width: 12px; height: 12px; flex-shrink: 0; }
.form-field input[type="text"],
.form-field input[type="date"],
.form-field input[type="number"],
.form-field select,
.form-field textarea {
  border: 1px solid var(--color-border);
  border-radius: 6px;
  padding: 8px 10px;
  font-size: 13px;
  font-family: inherit;
  color: var(--color-text);
  width: 100%;
  background: #fff;
}
.form-field textarea { resize: vertical; min-height: 70px; }
.form-field input:disabled,
.form-field select:disabled,
.form-field textarea:disabled {
  background: #f1f3f5;
  color: var(--color-text-muted);
  cursor: not-allowed;
}
.dep-option input:disabled { cursor: not-allowed; }
.dep-option:has(input:disabled) { color: var(--color-text-muted); cursor: not-allowed; }
.form-field input[type="color"] {
  width: 56px;
  height: 34px;
  border: 1px solid var(--color-border);
  border-radius: 6px;
  padding: 2px;
}
.form-field input:focus, .form-field select:focus, .form-field textarea:focus { outline: 2px solid rgba(79,140,255,0.35); border-color: var(--color-primary); }

.dep-box {
  max-height: 140px;
  overflow-y: auto;
  border: 1px solid var(--color-border);
  border-radius: 6px;
  padding: 8px 10px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 13px;
}
.dep-option { display: flex; align-items: center; gap: 6px; cursor: pointer; }

.modal-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 20px;
  border-top: 1px solid var(--color-border);
}
.modal-footer-right { display: flex; gap: 8px; }

.config-actions { display: flex; justify-content: flex-end; gap: 8px; }
.config-actions.left { justify-content: flex-start; }

.config-status { margin-top: 16px; font-size: 13px; }
.config-status .config-success { color: var(--color-success); margin-bottom: 10px; }
.config-status .config-error { color: var(--color-danger); margin-bottom: 10px; }
.config-status .config-buttons { display: flex; gap: 8px; flex-wrap: wrap; }

/* Page d'administration : une vraie vue de l'application, jamais un overlay.
   Le rail reste stable pendant que le contenu central d\xE9file. */
.admin-page {
  width: 100%;
  height: 100%;
  overflow-y: auto;
  background: var(--color-bg);
}
.admin-page[hidden] { display: none; }
.admin-shell { max-width: 1120px; margin: 0 auto; padding: 30px 28px 48px; }
.admin-page-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 24px;
  margin-bottom: 26px;
}
.admin-eyebrow {
  margin-bottom: 5px;
  color: var(--color-primary-dark);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: .08em;
  text-transform: uppercase;
}
.admin-page-header h2 { margin: 0; font-size: 26px; letter-spacing: -.02em; }
.admin-page-header p { margin: 7px 0 0; color: var(--color-text-muted); font-size: 14px; }
.admin-layout { display: grid; grid-template-columns: 210px minmax(0, 1fr); gap: 24px; align-items: start; }
.admin-nav {
  position: sticky;
  top: 24px;
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 6px;
  border: 1px solid var(--color-border);
  border-radius: 12px;
  background: var(--color-panel);
}
.admin-nav-item {
  display: flex;
  align-items: center;
  gap: 9px;
  width: 100%;
  padding: 10px 11px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--color-text-muted);
  font-size: 13px;
  font-weight: 600;
  text-align: left;
}
.admin-nav-item:hover:not(:disabled) { background: #f0f4fb; color: var(--color-text); }
.admin-nav-item.active { background: #eaf1ff; color: var(--color-primary-dark); }
.admin-nav-item:disabled { cursor: not-allowed; opacity: .45; }
.admin-panel { display: none; }
.admin-panel.active { display: block; }
.admin-card {
  padding: 22px;
  border: 1px solid var(--color-border);
  border-radius: 12px;
  background: var(--color-panel);
  box-shadow: 0 2px 8px rgba(31, 36, 48, .04);
}
.admin-card + .admin-card { margin-top: 18px; }
.admin-card h3 { margin: 0 0 7px; font-size: 17px; }
.admin-card p { margin: 0 0 18px; color: var(--color-text-muted); font-size: 13px; line-height: 1.5; }
.admin-card-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 18px; }
.admin-project-link { color: var(--color-primary-dark); font-size: 12px; font-weight: 600; white-space: nowrap; }
.admin-project-summary {
  margin: 0 0 16px;
  padding: 12px 14px;
  border: 1px solid #cfe0ff;
  border-radius: 8px;
  background: #f5f8ff;
  font-size: 13px;
}
.admin-project-summary strong { display: block; margin-bottom: 3px; }
.admin-project-summary span { color: var(--color-text-muted); font-size: 11px; word-break: break-all; }
.admin-inline-form { display: flex; gap: 10px; align-items: center; }
.admin-inline-form input { flex: 1; min-width: 0; }
.admin-page input[type="text"],
.admin-page input[type="email"],
.admin-page input[type="number"],
.admin-page select {
  width: 100%;
  border: 1px solid var(--color-border);
  border-radius: 7px;
  padding: 9px 11px;
  background: #fff;
  color: var(--color-text);
  font-family: inherit;
  font-size: 13px;
}
.admin-page input:focus,
.admin-page select:focus { outline: 2px solid rgba(79,140,255,0.28); border-color: var(--color-primary); }
.member-add-form {
  display: grid;
  grid-template-columns: minmax(220px, 1fr) 180px auto;
  gap: 12px;
  align-items: end;
  margin-bottom: 20px;
}
.member-add-form .btn { min-height: 37px; }
.access-mode-banner {
  margin: 0 0 18px;
  padding: 11px 13px;
  border: 1px solid #f1d58b;
  border-radius: 8px;
  background: #fff9e8;
  color: #725410;
  font-size: 12px;
  line-height: 1.45;
}
.access-mode-banner[hidden] { display: none; }
.members-table-wrap { border: 1px solid var(--color-border); border-radius: 9px; overflow: hidden; }
.members-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.members-table th {
  padding: 9px 12px;
  background: #f6f7f9;
  color: var(--color-text-muted);
  font-size: 11px;
  letter-spacing: .04em;
  text-align: left;
  text-transform: uppercase;
}
.members-table td { padding: 11px 12px; border-top: 1px solid var(--color-border); vertical-align: middle; }
.members-table tbody tr:hover { background: #fafbfc; }
.member-email { font-weight: 600; word-break: break-all; }
.member-current-badge {
  display: inline-block;
  margin-left: 7px;
  padding: 2px 6px;
  border-radius: 999px;
  background: #eaf1ff;
  color: var(--color-primary-dark);
  font-size: 10px;
  font-weight: 700;
}
.member-role-select { min-width: 145px; }
.member-actions-heading, .member-actions { width: 76px; text-align: right !important; }
.member-delete { padding: 6px 8px; }
.members-empty { padding: 24px; color: var(--color-text-muted); font-size: 13px; text-align: center; }
.members-empty[hidden] { display: none; }
.tag-color-input { min-width: 60px; height: 33px; padding: 2px 4px; cursor: pointer; }
.tag-name-cell { display: flex; align-items: center; gap: 8px; }
.role-guide { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-top: 16px; }
.role-guide > div { padding: 13px 14px; border: 1px solid var(--color-border); border-radius: 9px; background: var(--color-panel); }
.role-guide strong, .role-guide span { display: block; }
.role-guide strong { margin-bottom: 4px; font-size: 12px; }
.role-guide span { color: var(--color-text-muted); font-size: 11px; line-height: 1.4; }
.shared-config-fields { display: flex; flex-direction: column; gap: 13px; margin-bottom: 18px; }

@media (max-width: 760px) {
  .admin-shell { padding: 22px 16px 36px; }
  .admin-page-header, .admin-card-header { flex-direction: column; }
  .admin-layout { grid-template-columns: 1fr; }
  .admin-nav { position: static; flex-direction: row; overflow-x: auto; }
  .admin-nav-item { width: auto; flex: 0 0 auto; }
  .member-add-form { grid-template-columns: 1fr; }
  .role-guide { grid-template-columns: 1fr; }
  .members-table th:nth-child(3), .members-table td:nth-child(3) { width: 54px; }
}

.toast-container {
  position: fixed;
  bottom: 18px;
  right: 18px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  z-index: 200;
}
.toast {
  background: #212632;
  color: #fff;
  padding: 10px 14px;
  border-radius: 8px;
  font-size: 13px;
  box-shadow: 0 6px 20px rgba(0,0,0,0.25);
  max-width: 340px;
  animation: toast-in .15s ease-out;
}
.toast.error { background: #7a2226; }
.toast.info { background: #1f3a5f; }
@keyframes toast-in {
  from { opacity: 0; transform: translateY(6px); }
  to { opacity: 1; transform: translateY(0); }
}

/* ------------------------------------------------------------------------
   Th\xE8me inspir\xE9 de Trello, identique \xE0 celui du backlog (m\xEAme police, m\xEAme
   d\xE9grad\xE9, m\xEAme barre sombre translucide) pour que les deux modules forment
   un ensemble. Bloc ajout\xE9 en dernier : il ne fait que surcharger les r\xE8gles
   ci-dessus, le JS n'en d\xE9pend pas.
   ------------------------------------------------------------------------ */
:root {
  --trello-text: #172b4d;
  --trello-muted: #44546f;
  --trello-blue: #0c66e4;
  --trello-blue-dark: #0055cc;
  --color-text: var(--trello-text);
  --color-text-muted: var(--trello-muted);
  --color-primary: var(--trello-blue);
  --color-primary-dark: var(--trello-blue-dark);
  --color-border: #dcdfe4;
}

html, body {
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Noto Sans", Ubuntu, "Droid Sans", "Helvetica Neue", sans-serif;
  color: var(--trello-text);
  background: linear-gradient(135deg, #0c66e4 0%, #5e4db2 100%);
}

/* backdrop-filter cr\xE9e un contexte d'empilement : position + z-index gardent
   les panneaux d\xE9roulants au-dessus du Gantt. */
.toolbar {
  position: relative;
  z-index: 50;
  background: rgba(0, 0, 0, 0.32);
  -webkit-backdrop-filter: blur(6px);
  backdrop-filter: blur(6px);
  border-bottom: 0;
  box-shadow: none;
  color: #fff;
}
.toolbar h1 { font-size: 16px; font-weight: 700; color: #fff; }
.toolbar-sep { background: rgba(255, 255, 255, 0.28); }

/* Boutons de la barre (pas ceux des panneaux d\xE9roulants ni des modales). */
.toolbar > .btn,
.toolbar > .btn-cluster > .btn,
.toolbar > .dropdown > .btn,
.toolbar > .btn-cluster > .dropdown > .btn {
  background: rgba(255, 255, 255, 0.2);
  border-color: transparent;
  color: #fff;
  border-radius: 4px;
}
.toolbar > .btn:hover,
.toolbar > .btn-cluster > .btn:hover,
.toolbar > .dropdown > .btn:hover,
.toolbar > .btn-cluster > .dropdown > .btn:hover { background: rgba(255, 255, 255, 0.32); }
.toolbar > .btn.active,
.toolbar > .btn-cluster > .btn.active,
.toolbar > .dropdown > .btn.active,
.toolbar > .btn-cluster > .dropdown > .btn.active { background: #fff; color: var(--trello-blue); }
.toolbar > .btn-primary { background: #fff; color: var(--trello-text); font-weight: 600; }
.toolbar > .btn-primary:hover { background: #dfe1e6; }
.toolbar .detail-level-badge { border-color: var(--trello-blue); }

.search-wrap .icon { color: rgba(255, 255, 255, 0.85); }
.toolbar .search-input {
  background: rgba(255, 255, 255, 0.2);
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 4px;
  color: #fff;
  transition: background .12s;
}
.toolbar .search-input::placeholder { color: rgba(255, 255, 255, 0.8); }
.toolbar .search-input:focus {
  background: #fff;
  color: var(--trello-text);
  outline: 2px solid #85b8ff;
  border-color: transparent;
}
.search-wrap:focus-within .icon { color: var(--trello-muted); }

.project-label,
.status-pill { background: rgba(255, 255, 255, 0.2); color: #fff; }
.status-pill.saving { background: #fff6e0; color: #a54800; }
.status-pill.saved { background: #dcfff1; color: #216e4e; }
.status-pill.error { background: #ffeceb; color: #ae2e24; }

.lang-switch { border-color: rgba(255, 255, 255, 0.3); }
.lang-btn { background: rgba(255, 255, 255, 0.12); color: rgba(255, 255, 255, 0.85); }
.lang-btn.active { background: #fff; color: var(--trello-blue); }

/* Panneaux d\xE9roulants : cartes blanches comme le panneau de filtres du backlog. */
.toolbar .dropdown-panel {
  color: var(--trello-text);
  border: 0;
  border-radius: 8px;
  box-shadow: 0 8px 12px #091e4226, 0 0 1px #091e424f;
}

/* Le Gantt dans un grand panneau blanc arrondi pos\xE9 sur le d\xE9grad\xE9, comme
   une liste Trello. */
main {
  margin: 10px 12px 12px;
  border-radius: 12px;
  box-shadow: 0 1px 1px #091e4240, 0 0 1px #091e424f;
}
.admin-page { border-radius: 12px; }

.gantt_container,
.gantt_grid,
.gantt_task,
.gantt_tooltip {
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Noto Sans", Ubuntu, "Droid Sans", "Helvetica Neue", sans-serif;
  color: var(--trello-text);
}
.gantt_container { border: 0; }
.gantt_grid_scale, .gantt_task_scale { background: #f7f8f9; color: var(--trello-muted); font-weight: 600; }
.gantt_grid_head_cell { color: var(--trello-muted); font-weight: 600; }
.gantt_row.gantt_selected, .gantt_row.odd.gantt_selected,
.gantt_task_row.gantt_selected { background: #e9f2ff; }
.gantt_task_line { border-radius: 4px; }

.btn-primary { background: var(--trello-blue); border-color: var(--trello-blue); }
.btn-primary:hover { background: var(--trello-blue-dark); }

/* Colonne \xAB Actions \xBB (D-026) : pastille cliquable, liste en modale. */
.task-actions-badge {
  display: inline-block;
  min-width: 22px;
  padding: 1px 6px;
  border-radius: 10px;
  font-size: 12px;
  font-weight: 600;
  line-height: 18px;
  cursor: pointer;
  background: #e9edf2;
  color: #44546f;
}
.task-actions-badge.alert { background: #fdecec; color: #c9372c; }
.task-actions-badge.done { background: #e6f4ea; color: #1f845a; }
.task-actions-list { list-style: none; margin: 0; padding: 0; }
.task-actions-list li { padding: 8px 0; border-bottom: 1px solid #eef0f3; }
.task-actions-list li:last-child { border-bottom: none; }
.task-actions-list li.is-done .ta-main { color: #8590a2; text-decoration: line-through; }
.ta-meta { font-size: 12px; color: #626f86; margin-top: 2px; }
.ta-flag { font-size: 11px; font-weight: 600; padding: 0 6px; border-radius: 8px; }
.ta-flag.late { background: #fdecec; color: #c9372c; }
.ta-flag.blocked { background: #fff4e5; color: #a54800; }
.ta-flag.done { background: #e6f4ea; color: #1f845a; }

/* Versions fig\xE9es et d\xE9rive. */
.drift-bar { display: flex; align-items: center; gap: 10px; padding: 6px 16px; background: #e9f2ff; color: #0c66e4; font-size: 13px; border-bottom: 1px solid #cce0ff; }
.drift-bar[hidden] { display: none; }
.drift-bar.late { background: #fff3e0; color: #a54800; border-bottom-color: #fedec8; }
.drift-bar #driftSummary { flex: 1; }
.drift-badge { display: inline-block; padding: 1px 6px; border-radius: 10px; font-size: 11px; font-weight: 600; line-height: 16px; vertical-align: middle; }
.drift-badge.late { background: #fdecec; color: #c9372c; }
.drift-badge.early { background: #e6f4ea; color: #1f845a; }
.drift-badge.added { background: #f1f2f4; color: #626f86; }
.baseline-bar { position: absolute; height: 5px; border-radius: 3px; background: #8590a2; opacity: 0.55; pointer-events: none; z-index: 1; }
.freeze-form { display: flex; flex-direction: column; gap: 8px; margin-bottom: 16px; }
.freeze-row { display: flex; gap: 8px; }
.freeze-row input { flex: 1; }
.freeze-form input { padding: 8px 10px; border: 1px solid #dcdfe4; border-radius: 6px; font: inherit; }
.versions-tree { display: flex; flex-direction: column; gap: 6px; }
.version-node { display: flex; align-items: center; gap: 10px; padding: 8px 10px; border: 1px solid #dcdfe4; border-radius: 8px; background: #fff; }
.version-node.active { border-color: #0c66e4; background: #e9f2ff; }
.version-main { flex: 1; min-width: 0; }
.version-name { font-weight: 600; }
.version-meta, .version-note { font-size: 12px; color: #626f86; }
.drift-h { font-size: 13px; margin: 12px 0 6px; }
`;

  // src/ui/client.js
  var client_default = `/**
 * client.js \u2014 logique front-end de l'application (\xA74.9). Le mapping
 * TaskEntity <-> DhtmlxTask (buildGanttPayload_/applyCascadedUpdates_/
 * applyConflictUpdates_...) vit dans gantt-adapter.js, concat\xE9n\xE9 au m\xEAme
 * <script> \xE0 la compilation (voir main.ts) \u2014 les deux partagent donc le
 * m\xEAme scope global, function hoisting garantissant que l'ordre de
 * concat\xE9nation ne compte pas pour les appels crois\xE9s.
 *
 * S'appuie sur DHTMLX Gantt (global \`gantt\`), une librairie de Gantt
 * d\xE9di\xE9e (remplace vis-timeline + tout le code maison de mise en page/
 * d\xE9pendances/jalons qui allait avec) : d\xE9pendances, jalons, hi\xE9rarchie de
 * t\xE2ches repliable (\xE0 profondeur libre \u2014 une "phase" n'est qu'une t\xE2che
 * sans parent, comme dans MS Project) et r\xE9ordonnancement par
 * glisser-d\xE9poser sont natifs \xE0 la librairie.
 *
 * Strat\xE9gie de performance / cache c\xF4t\xE9 client :
 *   - "Stale-while-revalidate" : au chargement, on affiche imm\xE9diatement
 *     les derni\xE8res donn\xE9es connues (sessionStorage) pendant qu'une
 *     requ\xEAte serveur va chercher les donn\xE9es \xE0 jour en arri\xE8re-plan.
 *   - "Mises \xE0 jour optimistes" : toute action (cr\xE9er/modifier/d\xE9placer/
 *     supprimer/lier une t\xE2che) met \xE0 jour l'affichage imm\xE9diatement,
 *     puis persiste en arri\xE8re-plan via google.script.run. En cas
 *     d'\xE9chec, l'action est annul\xE9e visuellement et un message d'erreur
 *     s'affiche. Cela masque la latence r\xE9seau vers Google Sheets.
 *   - Les recalculs automatiques de planning (auto-scheduling, voir
 *     packages/planner/src/scheduling) ne sont eux pas optimistes : ils
 *     ne sont connus qu'une fois la r\xE9ponse serveur re\xE7ue (champ
 *     \`cascaded\` de la r\xE9ponse), puis appliqu\xE9s aux barres concern\xE9es.
 *
 * \`currentTasksById\` reste la source de v\xE9rit\xE9 c\xF4t\xE9 client : la vue
 * DHTMLX Gantt n'est qu'une PROJECTION reconstruite \xE0 partir de cet \xE9tat
 * (voir renderGanttFromState_ / buildGanttPayload_ dans gantt-adapter.js),
 * jamais l'inverse.
 */

// ----------------------------------------------------------------------
// i18n : dictionnaire FR/EN + s\xE9lecteur persistant (localStorage, par
// navigateur \u2014 pas une ScriptProperty, \xE7a n'a rien \xE0 voir avec la config
// partag\xE9e du d\xE9ploiement). data-i18n="cl\xE9" sur un \xE9l\xE9ment statique fixe
// son textContent ; le reste (modale de t\xE2che, toasts, colonnes DHTMLX,
// statut de sauvegarde...) est g\xE9n\xE9r\xE9 dynamiquement et appelle t()
// directement dans le code qui construit le HTML/message.
// ----------------------------------------------------------------------
var LANG_STORAGE_KEY = 'myassistant_lang';
var ganttInitialized_ = false; // voir setLang : ne retraduit le Gantt qu'une fois initGantt_ pass\xE9

var STRINGS = {
  fr: {
    'toolbar.newTaskTitle': 'Nouvelle t\xE2che',
    'toolbar.newTask': 'Nouvelle t\xE2che',
    'toolbar.linksTitle': 'Afficher/masquer les liens de d\xE9pendance',
    'toolbar.links': 'Liens',
    'toolbar.notesTitle': 'Afficher/masquer les notes',
    'toolbar.notes': 'Notes',
    'toolbar.taskListTitle': 'Afficher/masquer la liste des t\xE2ches',
    'toolbar.taskList': 'Liste des t\xE2ches',
    'toolbar.columnsTitle': 'Choisir les colonnes affich\xE9es',
    'columns.panelLabel': 'Colonnes affich\xE9es',
    'toolbar.tagFilterTitle': 'Filtrer par tag',
    'tagFilter.panelLabel': 'Filtrer par tag',
    'tagFilter.empty': 'Aucun tag utilis\xE9 sur ce projet.',
    'tagFilter.clear': 'Effacer le filtre',
    'toolbar.searchPlaceholder': 'Rechercher une t\xE2che ou un tag\u2026',
    'toolbar.detailTitle': 'Choisir le nombre de niveaux affich\xE9s \u2014 vue simplifi\xE9e pour un export vers des slides',
    'toolbar.criticalPathTitle': 'Afficher/masquer le chemin critique',
    'toolbar.criticalPath': 'Chemin critique',
    'toolbar.zoomOutTitle': 'Zoom arri\xE8re',
    'toolbar.zoomInTitle': 'Zoom avant',
    'toolbar.todayTitle': "Aller \xE0 aujourd'hui",
    'toolbar.today': "Aujourd'hui",
    'toolbar.exportPngTitle': 'Exporter le planning (PNG ou PDF)',
    'toolbar.refreshTitle': 'Rafra\xEEchir',
    'toolbar.switchProjectTitle': "Ouvrir l'administration",
    'loading.plan': 'Chargement du planning\u2026',
    'modal.taskTitle': 'T\xE2che',
    'modal.close': 'Fermer',
    'modal.detailsTitle': 'D\xE9tails de la t\xE2che',
    'modal.newTitle': 'Nouvelle t\xE2che',
    'modal.editTitle': '\xC9diter la t\xE2che',
    'section.general': 'G\xE9n\xE9ral',
    'section.assignment': 'Affectation',
    'section.links': 'Liens',
    'section.notes': 'Notes / description',
    'section.custom': 'Champs personnalis\xE9s',
    'action.delete': 'Supprimer',
    'action.cancel': 'Annuler',
    'action.save': 'Enregistrer',
    'admin.eyebrow': 'Administration Planner',
    'admin.title': 'Administration',
    'admin.desc': 'G\xE9rez le projet actif, les acc\xE8s utilisateurs et les r\xE9glages partag\xE9s.',
    'admin.back': 'Retour au planning',
    'admin.navLabel': "Sections d'administration",
    'admin.navProject': 'Projet',
    'admin.navUsers': 'Utilisateurs et acc\xE8s',
    'admin.navTags': 'Tags',
    'admin.navShared': 'R\xE9glages partag\xE9s',
    'admin.openSheet': 'Ouvrir la feuille',
    'admin.projectId': 'ID du classeur',
    'config.connectTitle': 'Se connecter \xE0 une Google Sheet',
    'config.connectDesc': "Collez l'URL (ou l'ID) de la Google Sheet \xE0 utiliser comme source de donn\xE9es pour ce planning. Vous pouvez changer de feuille \xE0 tout moment via le bouton de r\xE9glages dans la barre d'outils.",
    'config.sheetUrlPlaceholder': 'https://docs.google.com/spreadsheets/d/\u2026',
    'config.connect': 'Connecter',
    'config.connecting': 'Connexion\u2026',
    'config.connectedTo': 'Connect\xE9 \xE0 \xAB {name} \xBB.',
    'config.loadPlanBtn': 'Charger le planning',
    'config.createSampleBtn': 'Cr\xE9er un exemple ici',
    'config.confirmReplaceSheet': 'Une feuille "Tasks" existe d\xE9j\xE0 dans cette Google Sheet. La remplacer par les donn\xE9es d\\'exemple ?',
    'install.or': 'ou',
    'install.title': 'Classeur Planner',
    'install.desc': 'Pas encore de feuille ? Cr\xE9e-en une automatiquement, pr\xE9-remplie avec un exemple de planning.',
    'install.run': 'Cr\xE9er un classeur pour moi',
    'install.done': 'Classeur cr\xE9\xE9 \u2014 chargement du planning...',
    'install.alreadyDone': 'Un classeur est d\xE9j\xE0 configur\xE9 \u2014 chargement du planning...',
    'members.title': 'Utilisateurs et acc\xE8s',
    'members.desc': 'Attribuez un profil \xE0 chaque personne autoris\xE9e \xE0 utiliser ce planning.',
    'members.email': 'Adresse e-mail',
    'members.emailPlaceholder': 'personne@exemple.com',
    'members.profile': 'Profil',
    'members.add': 'Ajouter un utilisateur',
    'members.user': 'Utilisateur',
    'members.actions': 'Actions',
    'members.current': 'Vous',
    'members.empty': 'Aucun utilisateur g\xE9r\xE9 pour le moment.',
    'members.openMode': "Acc\xE8s historique ouvert : toute personne ayant acc\xE8s \xE0 la webapp peut actuellement administrer le planning. Le premier ajout cr\xE9e la liste contr\xF4l\xE9e et vous conserve comme administrateur.",
    'members.roleAdmin': 'Administrateur',
    'members.roleEditor': '\xC9diteur',
    'members.roleViewer': 'Lecteur',
    'members.roleAdminDesc': 'Planning, utilisateurs et r\xE9glages.',
    'members.roleEditorDesc': 'Peut modifier les t\xE2ches et d\xE9pendances.',
    'members.roleViewerDesc': 'Consultation, filtres et exports uniquement.',
    'members.confirmDelete': 'Supprimer l\u2019acc\xE8s de {email} ?',
    'members.saved': 'Acc\xE8s de {email} enregistr\xE9.',
    'members.deleted': 'Acc\xE8s de {email} supprim\xE9.',
    'members.selfRoleChanged': 'Votre profil a chang\xE9. Retour au planning.',
    'tags.title': 'Tags',
    'tags.desc': 'Attribuez une couleur aux tags pour les distinguer sous forme d\u2019\xE9tiquettes dans le planning.',
    'tags.name': 'Nom',
    'tags.namePlaceholder': 'urgent',
    'tags.color': 'Couleur',
    'tags.add': 'Ajouter un tag',
    'tags.empty': 'Aucun tag pour le moment.',
    'tags.confirmDelete': 'Supprimer le tag \xAB {name} \xBB ? Il restera sur les t\xE2ches concern\xE9es, mais sans couleur.',
    'tags.saved': 'Tag \xAB {name} \xBB enregistr\xE9.',
    'tags.deleted': 'Tag \xAB {name} \xBB supprim\xE9.',
    'sharedConfig.title': 'R\xE9glages partag\xE9s',
    'sharedConfig.desc': "Propri\xE9t\xE9s de script de ce projet Apps Script (feuille r\xE9f\xE9rentiel, e-mail d'alerte...). Affecte ce d\xE9ploiement pour tout le monde \u2014 m\xEAme principe que l'\xE9cran de r\xE9glages de rag/backlog.",
    'sharedConfig.save': 'Enregistrer les r\xE9glages',
    'sharedConfig.savedMsg': 'R\xE9glages enregistr\xE9s.',
    'sharedConfig.discover': 'D\xE9couvrir la config partag\xE9e',
    'sharedConfig.discoverNone': "Aucune config partag\xE9e trouv\xE9e \u2014 installe d'abord rag depuis ses r\xE9glages.",
    'sharedConfig.discoverApplied': 'Config partag\xE9e appliqu\xE9e au champ ci-dessus \u2014 v\xE9rifie puis enregistre.',
    'export.title': 'Exporter le planning',
    'export.from': 'Du',
    'export.to': 'Au',
    'export.format': 'Format',
    'export.formatPng': 'Image PNG',
    'export.formatPdf': 'Document PDF',
    'export.detail': 'Vue pour la r\xE9union',
    'export.detailCurrent': 'Vue actuelle',
    'export.detailExecutive': 'Vue ex\xE9cutive \u2014 1 niveau',
    'export.detailSummary': 'Vue synth\xE8se \u2014 {n} niveaux',
    'export.detailAll': 'Vue d\xE9taill\xE9e \u2014 tous les niveaux',
    'export.detailHint': 'Les vues ex\xE9cutive et synth\xE8se replient temporairement les sous-t\xE2ches. Le planning de travail est restaur\xE9 apr\xE8s la capture.',
    'export.hint': 'Capture cette plage de dates en pleine largeur/hauteur, quel que soit le zoom ou le d\xE9filement actuels.',
    'export.export': 'Exporter',
    'field.name': 'Nom *',
    'field.startDate': 'Date de d\xE9but *',
    'field.endDate': 'Date de fin *',
    'field.duration': 'Dur\xE9e (jours)',
    'field.locked': 'Verrouill\xE9e',
    'field.lockedCheckbox': 'Ne jamais d\xE9placer automatiquement cette t\xE2che (dates manuelles uniquement)',
    'field.progress': 'Avancement (%)',
    'field.resource': 'Ressource',
    'field.tags': 'Tags',
    'field.tagsPlaceholder': 'Nouveau tag...',
    'field.color': 'Couleur',
    'field.dependencies': 'D\xE9pendances (t\xE2ches pr\xE9d\xE9cesseurs)',
    'field.parentTask': 'T\xE2che parente',
    'field.parentNone': '\u2014 Aucune \u2014',
    'hint.summaryFieldsDisabled': 'Calcul\xE9 \xE0 partir des sous-t\xE2ches de cette t\xE2che',
    'hint.summaryTask': "Cette t\xE2che a des sous-t\xE2ches : ses dates et son avancement sont calcul\xE9s automatiquement et ne peuvent pas \xEAtre modifi\xE9s directement.",
    'hint.conflict': "Conflit : une d\xE9pendance se termine d\xE9sormais apr\xE8s la date de d\xE9but verrouill\xE9e de cette t\xE2che. Modifiez la d\xE9pendance, ou \xE9ditez/d\xE9verrouillez cette t\xE2che manuellement.",
    'hint.noOtherTasks': 'Aucune autre t\xE2che',
    'hint.summaryDependencies': "Cette t\xE2che a des sous-t\xE2ches : son planning est d\xE9riv\xE9 d'elles, elle ne peut donc pas d\xE9pendre directement d'une autre t\xE2che. Rattachez plut\xF4t la d\xE9pendance \xE0 la/aux sous-t\xE2che(s) concern\xE9e(s).",
    'hint.parentTask': "Fait de cette t\xE2che une sous-t\xE2che (ou laissez vide pour une t\xE2che/phase de premier niveau) : les dates/l'avancement du parent s\xE9lectionn\xE9 seront alors calcul\xE9s \xE0 partir de ses enfants.",
    'hint.tags': "Cochez un ou plusieurs tags existants dans la liste, ou tapez un nouveau nom ci-dessous pour cr\xE9er un tag.",
    'color.custom': 'Couleur personnalis\xE9e',
    'gantt.colId': 'ID',
    'gantt.colTask': 'T\xE2che',
    'gantt.colResource': 'Ressource',
    'gantt.colTags': 'Tags',
    'gantt.colActions': 'Actions',
    'section.actions': 'Actions li\xE9es ({n})',
    'toolbar.versionsTitle': 'Versions fig\xE9es du planning et d\xE9rive',
    'versions.title': 'Versions du planning',
    'versions.freezeHint': "Figer enregistre les dates et l'avancement de toutes les t\xE2ches dans l'onglet \xAB Versions \xBB du classeur. Comparez ensuite le planning \xE0 une version pour mesurer la d\xE9rive.",
    'versions.namePlaceholder': 'Nom de la version (ex. Baseline COPIL)',
    'versions.notePlaceholder': 'Note (facultatif)',
    'versions.freeze': 'Figer maintenant',
    'versions.none': 'Aucune version fig\xE9e pour l\\'instant.',
    'versions.compare': 'Comparer',
    'versions.comparing': 'Compar\xE9e',
    'versions.meta': '{id} \xB7 {date} \xB7 {by} \xB7 {count} t\xE2ches',
    'versions.frozen': 'Version {name} fig\xE9e ({count} t\xE2ches).',
    'versions.loadError': 'Versions illisibles : ',
    'drift.colDrift': '\xC9cart',
    'drift.summary': 'Compar\xE9 \xE0 \xAB {name} \xBB : fin du projet {shift} ({from} \u2192 {to}) \xB7 {slipped} t\xE2che(s) en retard \xB7 {added} ajout\xE9e(s) \xB7 {removed} supprim\xE9e(s)',
    'drift.details': 'D\xE9tails',
    'drift.stop': 'Arr\xEAter la comparaison',
    'drift.title': 'D\xE9rive par rapport \xE0 \xAB {name} \xBB',
    'drift.days': '{n} j',
    'drift.new': 'nouv.',
    'drift.newTitle': 'T\xE2che absente de la version',
    'drift.shiftTitle': 'Version : {start} \u2192 {end}',
    'drift.slippedHeader': 'T\xE2ches qui finissent plus tard',
    'drift.noSlip': 'Aucune t\xE2che ne finit plus tard que dans la version.',
    'drift.removedHeader': 'T\xE2ches supprim\xE9es depuis la version',
    'drift.actions': '{late} action(s) en retard, {blocked} bloqu\xE9e(s)',
    'drift.noActions': 'aucune action li\xE9e en retard ou bloqu\xE9e',
    'actions.badgeTitle': '{open} ouverte(s) \xB7 {late} en retard \xB7 {blocked} bloqu\xE9e(s) \xB7 {done} termin\xE9e(s)',
    'actions.title': 'Actions li\xE9es : {task}',
    'actions.none': 'Aucune action reli\xE9e \xE0 cette t\xE2che. Reliez-en une depuis le formulaire d\\'action de backlog (champ \xAB T\xE2che planning \xBB).',
    'actions.late': 'En retard',
    'actions.blocked': 'Bloqu\xE9e',
    'actions.done': 'Termin\xE9e',
    'actions.loadError': 'Actions de backlog illisibles : ',
    'gantt.colStart': 'D\xE9but',
    'gantt.colDays': 'Jours',
    'gantt.quickAddTitle': 'Ajouter une t\xE2che/sous-t\xE2che ici',
    'gantt.today': "Aujourd'hui",
    'gantt.todayTitlePrefix': "Aujourd'hui : ",
    'gantt.weekFormat': 'Semaine #%W',
    'gantt.quarterFormat': 'T{q} {yyyy}',
    'toast.endBeforeStart': 'La date de fin doit \xEAtre post\xE9rieure ou \xE9gale \xE0 la date de d\xE9but.',
    'toast.createFailed': '\xC9chec de la cr\xE9ation : ',
    'toast.updateFailed': '\xC9chec de la mise \xE0 jour : ',
    'toast.deleteFailed': '\xC9chec de la suppression : ',
    'toast.deleteConfirmMulti': 'Supprimer d\xE9finitivement cette t\xE2che ET ses {n} sous-t\xE2che(s) ? Les d\xE9pendances qui les pointent seront aussi nettoy\xE9es.',
    'toast.deleteConfirmSingle': 'Supprimer d\xE9finitivement cette t\xE2che ? Les d\xE9pendances qui la pointent seront aussi nettoy\xE9es.',
    'toast.invalidDateRange': 'Choisissez une plage de dates valide ("Au" doit \xEAtre post\xE9rieur ou \xE9gal \xE0 "Du").',
    'toast.generatingImage': "G\xE9n\xE9ration de l'image\u2026",
    'toast.html2canvasMissing': "Export impossible : la biblioth\xE8que html2canvas n'a pas pu se charger.",
    'toast.jspdfMissing': "Export PDF impossible : la biblioth\xE8que jsPDF n'a pas pu se charger.",
    'toast.generatingPdf': 'G\xE9n\xE9ration du PDF\u2026',
    'toast.pdfExported': 'PDF export\xE9.',
    'toast.exportFailed': "\xC9chec de l'export : ",
    'toast.imageExported': 'Image export\xE9e.',
    'toast.missingDates': 'Date de d\xE9but/fin manquante ou invalide, non affich\xE9e sur le planning : ',
    'toast.saveFailed': "\xC9chec de l'enregistrement : ",
    'toast.dependencyCreateFailed': 'Impossible de cr\xE9er la d\xE9pendance : ',
    'toast.dependencyRemoveFailed': 'Impossible de supprimer la d\xE9pendance : ',
    'toast.reorderFailed': 'Impossible de r\xE9ordonner les t\xE2ches : ',
    'toast.criticalPathFailed': 'Impossible de calculer le chemin critique : ',
    'toast.loadError': 'Erreur de chargement : ',
    'status.saving': 'Enregistrement\u2026',
    'status.saved': 'Enregistr\xE9',
    'status.ready': 'Pr\xEAt',
    'status.saveFailed': "\xC9chec de l'enregistrement",
    'common.loading': 'Chargement\u2026',
    'common.saving': 'Enregistrement\u2026',
    'common.error': 'Erreur : ',
    'common.unknownError': 'Erreur inconnue.',
    'detail.panelLabel': 'Niveaux affich\xE9s',
    'detail.all': 'Tous les niveaux',
    'detail.allShort': 'Tous',
    'detail.levelOne': '1 niveau',
    'detail.levelMany': '{n} niveaux',
    'detail.hint': "Les t\xE2ches plus profondes sont repli\xE9es dans leur parent. L'export PNG/PDF reprend exactement ce qui est affich\xE9.",
    'error.appLoad': "Erreur de chargement de l'application",
    'error.consoleHint': 'Ouvrez la console du navigateur (F12) pour plus de d\xE9tails.'
  },
  en: {
    'toolbar.newTaskTitle': 'New task',
    'toolbar.newTask': 'New Task',
    'toolbar.linksTitle': 'Show/hide dependency links',
    'toolbar.links': 'Links',
    'toolbar.notesTitle': 'Show/hide notes',
    'toolbar.notes': 'Notes',
    'toolbar.taskListTitle': 'Show/hide task list',
    'toolbar.taskList': 'Task List',
    'toolbar.columnsTitle': 'Choose displayed columns',
    'columns.panelLabel': 'Columns shown',
    'toolbar.tagFilterTitle': 'Filter by tag',
    'tagFilter.panelLabel': 'Filter by tag',
    'tagFilter.empty': 'No tags used on this project.',
    'tagFilter.clear': 'Clear filter',
    'toolbar.searchPlaceholder': 'Search tasks or tags\u2026',
    'toolbar.detailTitle': 'Choose how many levels are shown \u2014 a simplified view to export into slides',
    'toolbar.criticalPathTitle': 'Show/hide the critical path',
    'toolbar.criticalPath': 'Critical Path',
    'toolbar.zoomOutTitle': 'Zoom out',
    'toolbar.zoomInTitle': 'Zoom in',
    'toolbar.todayTitle': 'Jump to today',
    'toolbar.today': 'Today',
    'toolbar.exportPngTitle': 'Export the chart (PNG or PDF)',
    'toolbar.refreshTitle': 'Refresh',
    'toolbar.switchProjectTitle': 'Open administration',
    'loading.plan': 'Loading plan\u2026',
    'modal.taskTitle': 'Task',
    'modal.close': 'Close',
    'modal.detailsTitle': 'Task Details',
    'modal.newTitle': 'New Task',
    'modal.editTitle': 'Edit Task',
    'section.general': 'General',
    'section.assignment': 'Assignment',
    'section.links': 'Links',
    'section.notes': 'Notes / description',
    'section.custom': 'Custom fields',
    'action.delete': 'Delete',
    'action.cancel': 'Cancel',
    'action.save': 'Save',
    'admin.eyebrow': 'Planner administration',
    'admin.title': 'Administration',
    'admin.desc': 'Manage the active project, user access and shared settings.',
    'admin.back': 'Back to planning',
    'admin.navLabel': 'Administration sections',
    'admin.navProject': 'Project',
    'admin.navUsers': 'Users & access',
    'admin.navTags': 'Tags',
    'admin.navShared': 'Shared settings',
    'admin.openSheet': 'Open sheet',
    'admin.projectId': 'Spreadsheet ID',
    'config.connectTitle': 'Connect to a Google Sheet',
    'config.connectDesc': 'Paste the URL (or ID) of the Google Sheet to use as the data source for this plan. You can switch sheets at any time via the settings button in the toolbar.',
    'config.sheetUrlPlaceholder': 'https://docs.google.com/spreadsheets/d/\u2026',
    'config.connect': 'Connect',
    'config.connecting': 'Connecting\u2026',
    'config.connectedTo': 'Connected to "{name}".',
    'config.loadPlanBtn': 'Load Plan',
    'config.createSampleBtn': 'Create sample here',
    'config.confirmReplaceSheet': 'A "Tasks" sheet already exists in this Google Sheet. Replace it with the sample data?',
    'install.or': 'or',
    'install.title': 'Planner workbook',
    'install.desc': "Don't have a sheet yet? Create one automatically, pre-filled with a sample plan.",
    'install.run': 'Create a workbook for me',
    'install.done': 'Workbook created \u2014 loading the plan...',
    'install.alreadyDone': 'A workbook is already configured \u2014 loading the plan...',
    'members.title': 'Users and access',
    'members.desc': 'Assign a profile to each person authorized to use this planning.',
    'members.email': 'Email address',
    'members.emailPlaceholder': 'person@example.com',
    'members.profile': 'Profile',
    'members.add': 'Add user',
    'members.user': 'User',
    'members.actions': 'Actions',
    'members.current': 'You',
    'members.empty': 'No managed users yet.',
    'members.openMode': 'Legacy open access: anyone with access to the web app can currently administer the planning. Adding the first user creates the controlled list and keeps you as an administrator.',
    'members.roleAdmin': 'Administrator',
    'members.roleEditor': 'Editor',
    'members.roleViewer': 'Viewer',
    'members.roleAdminDesc': 'Planning, users and settings.',
    'members.roleEditorDesc': 'Can update tasks and dependencies.',
    'members.roleViewerDesc': 'Read, filter and export only.',
    'members.confirmDelete': 'Remove access for {email}?',
    'members.saved': 'Access for {email} saved.',
    'members.deleted': 'Access for {email} removed.',
    'members.selfRoleChanged': 'Your profile changed. Returning to the planning.',
    'tags.title': 'Tags',
    'tags.desc': 'Give tags a color so they stand out as labels in the plan.',
    'tags.name': 'Name',
    'tags.namePlaceholder': 'urgent',
    'tags.color': 'Color',
    'tags.add': 'Add tag',
    'tags.empty': 'No tags yet.',
    'tags.confirmDelete': 'Delete tag "{name}"? It stays on the tasks that use it, just without a color.',
    'tags.saved': 'Tag "{name}" saved.',
    'tags.deleted': 'Tag "{name}" deleted.',
    'sharedConfig.title': 'Shared settings',
    'sharedConfig.desc': 'Script properties for this Apps Script project (referentiel spreadsheet, alert e-mail...). Affects this deployment for everyone \u2014 same idea as the settings screen in rag/backlog.',
    'sharedConfig.save': 'Save settings',
    'sharedConfig.savedMsg': 'Settings saved.',
    'sharedConfig.discover': 'Discover shared config',
    'sharedConfig.discoverNone': 'No shared config found \u2014 install rag from its own settings first.',
    'sharedConfig.discoverApplied': 'Shared config applied to the field above \u2014 check, then save.',
    'export.title': 'Export the chart',
    'export.from': 'From',
    'export.to': 'To',
    'export.format': 'Format',
    'export.formatPng': 'PNG image',
    'export.formatPdf': 'PDF document',
    'export.detail': 'Meeting view',
    'export.detailCurrent': 'Current view',
    'export.detailExecutive': 'Executive view \u2014 1 level',
    'export.detailSummary': 'Summary view \u2014 {n} levels',
    'export.detailAll': 'Detailed view \u2014 all levels',
    'export.detailHint': 'Executive and summary views temporarily collapse lower-level tasks. The working view is restored after capture.',
    'export.hint': 'Captures this date range at full width/height, regardless of the current zoom or scroll position.',
    'export.export': 'Export',
    'field.name': 'Name *',
    'field.startDate': 'Start Date *',
    'field.endDate': 'End Date *',
    'field.duration': 'Duration (days)',
    'field.locked': 'Locked',
    'field.lockedCheckbox': 'Never move this task automatically (manual dates only)',
    'field.progress': 'Progress (%)',
    'field.resource': 'Resource',
    'field.tags': 'Tags',
    'field.tagsPlaceholder': 'New tag...',
    'field.color': 'Color',
    'field.dependencies': 'Dependencies (predecessor tasks)',
    'field.parentTask': 'Parent Task',
    'field.parentNone': '\u2014 None \u2014',
    'hint.summaryFieldsDisabled': "Computed from this task's own sub-tasks",
    'hint.summaryTask': "This task has sub-tasks: its dates and progress are computed automatically and can't be edited directly.",
    'hint.conflict': "Conflict: a dependency now ends after this task's locked start date. Update the dependency, or edit/unlock this task manually.",
    'hint.noOtherTasks': 'No other tasks',
    'hint.summaryDependencies': "This task has sub-tasks: its schedule is derived from them, so it can't depend on another task directly. Link the dependency to the relevant sub-task(s) instead.",
    'hint.parentTask': "Makes this a sub-task (or leave empty for a top-level task/phase): the selected parent's dates/progress will then be computed from its children.",
    'hint.tags': 'Check one or more existing tags in the list, or type a new name below to create a tag.',
    'color.custom': 'Custom color',
    'gantt.colId': 'ID',
    'gantt.colTask': 'Task',
    'gantt.colResource': 'Resource',
    'gantt.colTags': 'Tags',
    'gantt.colActions': 'Actions',
    'section.actions': 'Linked actions ({n})',
    'toolbar.versionsTitle': 'Frozen planning versions and drift',
    'versions.title': 'Planning versions',
    'versions.freezeHint': 'Freezing saves the dates and progress of every task in the workbook\\'s "Versions" tab. Then compare the planning with a version to measure drift.',
    'versions.namePlaceholder': 'Version name (e.g. Steering baseline)',
    'versions.notePlaceholder': 'Note (optional)',
    'versions.freeze': 'Freeze now',
    'versions.none': 'No frozen version yet.',
    'versions.compare': 'Compare',
    'versions.comparing': 'Compared',
    'versions.meta': '{id} \xB7 {date} \xB7 {by} \xB7 {count} tasks',
    'versions.frozen': 'Version {name} frozen ({count} tasks).',
    'versions.loadError': 'Could not read versions: ',
    'drift.colDrift': 'Drift',
    'drift.summary': 'Compared with "{name}": project end {shift} ({from} \u2192 {to}) \xB7 {slipped} task(s) late \xB7 {added} added \xB7 {removed} removed',
    'drift.details': 'Details',
    'drift.stop': 'Stop comparing',
    'drift.title': 'Drift from "{name}"',
    'drift.days': '{n} d',
    'drift.new': 'new',
    'drift.newTitle': 'Task not in the version',
    'drift.shiftTitle': 'Version: {start} \u2192 {end}',
    'drift.slippedHeader': 'Tasks finishing later',
    'drift.noSlip': 'No task finishes later than in the version.',
    'drift.removedHeader': 'Tasks removed since the version',
    'drift.actions': '{late} late action(s), {blocked} blocked',
    'drift.noActions': 'no late or blocked linked action',
    'actions.badgeTitle': '{open} open \xB7 {late} late \xB7 {blocked} blocked \xB7 {done} done',
    'actions.title': 'Linked actions: {task}',
    'actions.none': 'No action linked to this task. Link one from the backlog action form ("Planning task" field).',
    'actions.late': 'Late',
    'actions.blocked': 'Blocked',
    'actions.done': 'Done',
    'actions.loadError': 'Backlog actions unreadable: ',
    'gantt.colStart': 'Start',
    'gantt.colDays': 'Days',
    'gantt.quickAddTitle': 'Add a task/sub-task here',
    'gantt.today': 'Today',
    'gantt.todayTitlePrefix': 'Today: ',
    'gantt.weekFormat': 'Week #%W',
    'gantt.quarterFormat': 'Q{q} {yyyy}',
    'toast.endBeforeStart': 'The end date must be on or after the start date.',
    'toast.createFailed': 'Create failed: ',
    'toast.updateFailed': 'Update failed: ',
    'toast.deleteFailed': 'Delete failed: ',
    'toast.deleteConfirmMulti': 'Permanently delete this task AND its {n} sub-task(s)? Dependencies pointing to any of them will also be cleaned up.',
    'toast.deleteConfirmSingle': 'Permanently delete this task? Dependencies pointing to it will also be cleaned up.',
    'toast.invalidDateRange': 'Please choose a valid date range (To must be on or after From).',
    'toast.generatingImage': 'Generating image\u2026',
    'toast.html2canvasMissing': 'Could not export: the html2canvas library failed to load.',
    'toast.jspdfMissing': 'Could not export to PDF: the jsPDF library failed to load.',
    'toast.generatingPdf': 'Generating PDF\u2026',
    'toast.pdfExported': 'PDF exported.',
    'toast.exportFailed': 'Export failed: ',
    'toast.imageExported': 'Image exported.',
    'toast.missingDates': 'Missing/invalid start or end date, not shown on the timeline: ',
    'toast.saveFailed': 'Save failed: ',
    'toast.dependencyCreateFailed': 'Could not create dependency: ',
    'toast.dependencyRemoveFailed': 'Could not remove dependency: ',
    'toast.reorderFailed': 'Could not reorder tasks: ',
    'toast.criticalPathFailed': 'Could not compute the critical path: ',
    'toast.loadError': 'Load error: ',
    'status.saving': 'Saving\u2026',
    'status.saved': 'Saved',
    'status.ready': 'Ready',
    'status.saveFailed': 'Save failed',
    'common.loading': 'Loading\u2026',
    'common.saving': 'Saving\u2026',
    'common.error': 'Error: ',
    'common.unknownError': 'Unknown error.',
    'detail.panelLabel': 'Levels shown',
    'detail.all': 'All levels',
    'detail.allShort': 'All',
    'detail.levelOne': '1 level',
    'detail.levelMany': '{n} levels',
    'detail.hint': 'Deeper tasks are collapsed into their parent. The PNG/PDF export captures exactly what is displayed.',
    'error.appLoad': 'Error loading the application',
    'error.consoleHint': 'Open the browser console (F12) for more details.'
  }
};

var currentLang = localStorage.getItem(LANG_STORAGE_KEY) || (navigator.language && navigator.language.indexOf('fr') === 0 ? 'fr' : 'en');

function t(key, vars) {
  var str = (STRINGS[currentLang] && STRINGS[currentLang][key]) || STRINGS.en[key] || key;
  if (vars) {
    Object.keys(vars).forEach(function (k) { str = str.replace('{' + k + '}', vars[k]); });
  }
  return str;
}

function applyTranslations() {
  document.querySelectorAll('[data-i18n]').forEach(function (el) { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(function (el) { el.placeholder = t(el.dataset.i18nPlaceholder); });
  document.querySelectorAll('[data-i18n-title]').forEach(function (el) { el.title = t(el.dataset.i18nTitle); });
  document.querySelectorAll('[data-i18n-aria]').forEach(function (el) { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
  document.querySelectorAll('.lang-btn').forEach(function (btn) { btn.classList.toggle('active', btn.dataset.lang === currentLang); });
  document.documentElement.lang = currentLang;
  var adminPage = document.getElementById('adminPage');
  if (adminPage && !adminPage.hidden) {
    renderAdminProjectSummary_();
    renderMembersTable_();
    renderTagsTable_();
    var banner = document.getElementById('accessModeBanner');
    if (banner && !banner.hidden) banner.textContent = t('members.openMode');
  }
}

/**
 * Construit gantt.config.columns \u2014 factoris\xE9 hors de initGantt_ pour \xEAtre
 * r\xE9-appelable depuis applyColumnVisibility_ (panneau "Columns") : DHTMLX a
 * besoin d'un nouveau tableau pour ajouter/retirer une colonne (contrairement
 * \xE0 applyGanttColumnLabels_, qui ne fait que changer des libell\xE9s en place
 * sur des colonnes d\xE9j\xE0 pr\xE9sentes).
 */
function buildGanttColumns_() {
  // La colonne arbre (tree:true \u2014 indentation + triangles natifs d'expand/
  // collapse, dont d\xE9pendent collapsedTasks_/onTaskClosed/onTaskOpened) doit
  // toujours vivre quelque part, m\xEAme si "Task" est masqu\xE9e via le panneau
  // "Columns" : sans ELLE, la hi\xE9rarchie n'est plus ni visible ni repliable.
  // On la porte donc dynamiquement par la premi\xE8re colonne encore visible
  // dans cet ordre de priorit\xE9, plut\xF4t que de la coder en dur sur "text".
  var treeColumnName = ['text', 'id', 'resource', 'start_date', 'duration']
    .filter(function (name) { return !hiddenColumns_[name]; })[0];

  return [
    // Toutes les colonnes ci-dessous sont individuellement masquables via
    // le panneau "Columns" (voir hiddenColumns_/wireColumnsVisibilityEvents_)
    // \u2014 pratique sur un \xE9cran \xE9troit sans devoir tout masquer d'un coup
    // (bouton "Task List", qui masque lui tout le panneau de gauche).
    hiddenColumns_.id ? null : { name: 'id', label: t('gantt.colId'), tree: treeColumnName === 'id', align: 'center', width: 46, resize: true },
    hiddenColumns_.text ? null : { name: 'text', label: t('gantt.colTask'), tree: treeColumnName === 'text', width: '*', resize: true },
    // Colonne "+" faite maison (pas la colonne sp\xE9ciale native \`{name:"add"}\`
    // de DHTMLX : son bouton cr\xE9e r\xE9ellement une t\xE2che c\xF4t\xE9 client \u2014 nom par
    // d\xE9faut "New task" \u2014 sans passer de fa\xE7on fiable par onBeforeTaskAdd,
    // donc impossible \xE0 intercepter proprement pour ouvrir notre modale \xE0 la
    // place). Le clic est c\xE2bl\xE9 une fois pour toutes dans wireQuickAddButton_.
    // Masqu\xE9e en mode lecture seule (voir isReadOnly_) \u2014 jamais via "Columns".
    // Pas de suppression ici : elle ne se fait que depuis la modale d'\xE9dition.
    isReadOnly_ ? null : { name: 'quickAdd', label: '', width: 44, template: function (task) {
        return '<span class="quick-add-btn" data-task-id="' + attr_(task.id) + '" title="' + attr_(t('gantt.quickAddTitle')) + '">+</span>';
      } },
    // Actions de backlog reli\xE9es (D-026) : colonne pr\xE9sente seulement quand
    // au moins une t\xE2che du planning en a, pour ne rien ajouter sinon.
    hiddenColumns_.actions || !hasTaskActions_() ? null : { name: 'actions', label: t('gantt.colActions'), width: 64, align: 'center', resize: true,
      template: taskActionsBadge_ },
    // \xC9cart avec la version compar\xE9e : pr\xE9sent seulement pendant une comparaison.
    hiddenColumns_.drift || !activeDrift_ ? null : { name: 'drift', label: t('drift.colDrift'), width: 64, align: 'center', resize: true,
      template: driftCell_ },
    hiddenColumns_.resource ? null : { name: 'resource', label: t('gantt.colResource'), tree: treeColumnName === 'resource', width: 130, align: 'center', resize: true,
      template: function (task) { return task.resource ? '@' + task.resource : ''; } },
    hiddenColumns_.tags ? null : { name: 'tags', label: t('gantt.colTags'), width: 130, align: 'center', resize: true,
      template: function (task) { return (task.tags || []).map(tagChipHtml_).join(''); } },
    // sort: true active le tri au clic sur l'en-t\xEAte \u2014 DHTMLX trie les
    // fr\xE8res et s\u0153urs \xE0 chaque niveau de la hi\xE9rarchie (sans la casser),
    // c'est un tri d'affichage uniquement : l'ordre des lignes de la
    // feuille (utilis\xE9 par reorderTask) ne change pas tant qu'on ne
    // glisse-d\xE9pose pas une t\xE2che apr\xE8s avoir tri\xE9.
    hiddenColumns_.start_date ? null : { name: 'start_date', label: t('gantt.colStart'), tree: treeColumnName === 'start_date', align: 'center', width: 90, resize: true, sort: true },
    hiddenColumns_.duration ? null : { name: 'duration', label: t('gantt.colDays'), tree: treeColumnName === 'duration', align: 'center', width: 55 }
  ].filter(Boolean);
}

/** R\xE9applique les libell\xE9s des colonnes natives DHTMLX (voir gantt.config.columns dans initGantt_). */
function applyGanttColumnLabels_() {
  if (!gantt.config || !gantt.config.columns) return;
  var labelKeys = { id: 'gantt.colId', text: 'gantt.colTask', actions: 'gantt.colActions', drift: 'drift.colDrift', resource: 'gantt.colResource', tags: 'gantt.colTags', start_date: 'gantt.colStart', duration: 'gantt.colDays' };
  gantt.config.columns.forEach(function (col) {
    if (labelKeys[col.name]) col.label = t(labelKeys[col.name]);
  });
}

function setLang(lang) {
  currentLang = lang;
  localStorage.setItem(LANG_STORAGE_KEY, lang);
  applyTranslations();
  if (ganttInitialized_) {
    updateDetailLevelButtonState_(); // libell\xE9 dynamique (niveau actif), hors de port\xE9e de applyTranslations
    applyGanttColumnLabels_();
    applyZoom_(); // les \xE9chelles "week"/"month" embarquent des libell\xE9s (voir gantt.weekFormat)
    // gantt.render() (plut\xF4t qu'une reconstruction compl\xE8te via
    // renderGanttFromState_, qui perdrait le zoom/d\xE9filement courant)
    // suffit : le marqueur "Today" et les boutons "+" (quickAdd) sont
    // tous deux r\xE9g\xE9n\xE9r\xE9s par des templates qui appellent t() \xE0 chaque
    // rendu plut\xF4t qu'une fois pour toutes.
    gantt.render();
  }
}

function wireLangSwitch() {
  document.querySelectorAll('.lang-btn').forEach(function (btn) {
    btn.addEventListener('click', function () { setLang(btn.dataset.lang); });
  });
}

// ----------------------------------------------------------------------
// \xC9tat global
// ----------------------------------------------------------------------
var SESSION_CACHE_PREFIX = 'ganttPlannerCache_v1';
var SESSION_CACHE_MAX_AGE_MS = 5 * 60 * 1000; // 5 minutes

var currentSchema = null;
var currentResourcesList = []; // liste de r\xE9f\xE9rence lue depuis l'onglet "Resources" (facultatif)
var currentTagsList_ = []; // registre nom -> couleur lu depuis l'onglet "Tags" (facultatif), voir tagColor_
var currentTasksById = {}; // id -> t\xE2che (source de v\xE9rit\xE9 c\xF4t\xE9 client)
var currentProjectInfo = null; // projet actif (= la Google Sheet source courante)

// Acc\xE8s courant : admin et editor peuvent modifier le Gantt, viewer reste
// en lecture seule. Seul admin voit la page d'administration. Ces drapeaux
// pilotent l'UI ; les m\xEAmes r\xE8gles sont r\xE9appliqu\xE9es par le serveur sur
// chaque endpoint de mutation.
var isReadOnly_ = false;
var canAdminister_ = true;
var currentUserRole_ = 'admin';
var currentUserEmail_ = '';
var currentProjectMembers_ = [];

var searchQuery = ''; // recherche par nom de t\xE2che OU par tag (minuscules) \u2014 voir onBeforeTaskDisplay
var activeTagFilter_ = {}; // nom de tag (minuscules) -> true si coch\xE9 dans le panneau "Filtrer par tag" (voir onBeforeTaskDisplay) ; vide = pas de filtre
var linksVisible = true; // affichage des fl\xE8ches de d\xE9pendances (bouton "Links")
var notesVisible = false; // affichage du texte de la colonne "Notes" sur les barres (bouton "Notes")
var gridVisible = true; // affichage du panneau de gauche (Task/Resource/Start/Days, bouton "Task List")
var criticalPathVisible = false; // affichage du chemin critique (bouton "Chemin critique")
var criticalTaskIds_ = {}; // ids en surbrillance quand criticalPathVisible \u2014 recalcul\xE9 c\xF4t\xE9 serveur \xE0 chaque activation, jamais mis en cache c\xF4t\xE9 client
var criticalLinkKeys_ = {}; // cl\xE9s "sourceId|targetId" des d\xE9pendances du chemin critique, m\xEAme origine que criticalTaskIds_

// true pendant un gantt.parse() programmatique (voir renderGanttFromState_) :
// les \xE9v\xE9nements onAfterTaskMove/onAfterTaskDrag d\xE9clench\xE9s pendant cette
// fen\xEAtre sont des effets de bord du rendu, pas des actions de
// l'utilisateur, et doivent \xEAtre ignor\xE9s pour \xE9viter qu'un rendu en
// d\xE9clenche un autre en cascade (voir handleTaskReorder_).
var isRebuildingGantt_ = false;

// taskId -> true si la t\xE2che (sommaire, ayant des enfants) est repli\xE9e sur
// le planning \u2014 pilot\xE9 par le clic natif sur le triangle DHTMLX. Persiste
// entre les reconstructions (renderGanttFromState_ appelle gantt.parse() \xE0
// chaque changement, qui sans \xE7a r\xE9afficherait tout en d\xE9pli\xE9).
var collapsedTasks_ = {};

// Niveau de d\xE9tail uniforme choisi dans le panneau "D\xE9tail" (voir
// applyDetailLevel_) : 1 = ne montrer que les t\xE2ches de premier niveau
// (les "phases"), 2 = elles + leurs enfants directs, etc. ; 0 = tous les
// niveaux d\xE9pli\xE9s ; null = "personnalis\xE9", c'est-\xE0-dire que l'utilisateur
// a repli\xE9/d\xE9pli\xE9 des t\xE2ches une \xE0 une (triangles natifs) et qu'aucun
// niveau uniforme ne d\xE9crit plus l'affichage \u2014 dans ce cas
// syncDetailLevelToCollapsedState_ ne touche plus \xE0 collapsedTasks_.
var currentDetailLevel_ = null;

// true le temps qu'applyDetailLevel_ pilote gantt.open/close : les
// \xE9v\xE9nements onTaskOpened/onTaskClosed qui en d\xE9coulent ne sont pas des
// clics de l'utilisateur et ne doivent donc pas faire retomber
// currentDetailLevel_ sur "personnalis\xE9" (voir rememberTaskCollapse_).
var isApplyingDetailLevel_ = false;

// nom de colonne DHTMLX (resource/start_date/duration) -> true si masqu\xE9e
// via le panneau "Columns" (voir buildGanttColumns_/wireColumnsVisibilityEvents_).
// Pr\xE9f\xE9rence d'affichage, pas une donn\xE9e de projet : contrairement \xE0
// collapsedTasks_/currentDetailLevel_, volontairement PAS remise \xE0 z\xE9ro
// dans onProjectReady_ \u2014 un changement de projet ne doit pas r\xE9afficher
// des colonnes qu'on venait de masquer.
var hiddenColumns_ = {};

// ----------------------------------------------------------------------
// Ic\xF4nes (Feather Icons, MIT \u2014 https://feathericons.com), embarqu\xE9es en
// SVG inline plut\xF4t que charg\xE9es depuis un CDN d'ic\xF4nes ou une police
// d'ic\xF4nes : rendu monochrome coh\xE9rent partout (contrairement aux emoji,
// dont l'apparence varie selon l'OS/la police), pas de d\xE9pendance r\xE9seau
// suppl\xE9mentaire ni de risque de chargement (cf. les d\xE9boires avec des
// librairies tierces plus haut dans ce projet).
// ----------------------------------------------------------------------
var ICON_PATHS = {
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line>',
  plus: '<line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line>',
  minus: '<line x1="5" y1="12" x2="19" y2="12"></line>',
  eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle>',
  folder: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path>',
  target: '<circle cx="12" cy="12" r="10"></circle><circle cx="12" cy="12" r="6"></circle><circle cx="12" cy="12" r="2"></circle>',
  refreshCw: '<polyline points="23 4 23 10 17 10"></polyline><polyline points="1 20 1 14 7 14"></polyline><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>',
  settings: '<circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>',
  link2: '<path d="M15 7h3a5 5 0 0 1 5 5 5 5 0 0 1-5 5h-3m-6 0H6a5 5 0 0 1-5-5 5 5 0 0 1 5-5h3"></path><line x1="8" y1="12" x2="16" y2="12"></line>',
  checkCircle: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline>',
  trash2: '<polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line>',
  save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path><polyline points="17 21 17 13 7 13 7 21"></polyline><polyline points="7 3 7 8 15 8"></polyline>',
  x: '<line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line>',
  alertTriangle: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line>',
  check: '<polyline points="20 6 9 17 4 12"></polyline>',
  clock: '<circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline>',
  fileText: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline>',
  search: '<circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line>',
  sidebar: '<rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="9" y1="3" x2="9" y2="21"></line>',
  columns: '<rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="9" y1="3" x2="9" y2="21"></line><line x1="15" y1="3" x2="15" y2="21"></line>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line>',
  flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"></path><line x1="4" y1="22" x2="4" y2="15"></line>',
  chevronsDown: '<polyline points="7 13 12 18 17 13"></polyline><polyline points="7 6 12 11 17 6"></polyline>',
  arrowLeft: '<line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline>',
  users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path>',
  tag: '<path d="M20.59 13.41L11 3.83A2 2 0 0 0 9.59 3.24H4a1 1 0 0 0-1 1v5.59a2 2 0 0 0 .59 1.41l9.58 9.59a2 2 0 0 0 2.82 0l4.6-4.6a2 2 0 0 0 0-2.82z"></path><line x1="7" y1="7.5" x2="7.01" y2="7.5"></line>'
};

/** Construit le balisage SVG d'une ic\xF4ne (voir ICON_PATHS). */
function iconSvg_(name) {
  var inner = ICON_PATHS[name];
  if (!inner) return '';
  return '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
         'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + '</svg>';
}

/** Injecte les ic\xF4nes dans tous les emplacements statiques \`data-icon="nom"\` d'Index.html. */
function applyStaticIcons_() {
  document.querySelectorAll('[data-icon]').forEach(function (el) {
    el.insertAdjacentHTML('afterbegin', iconSvg_(el.dataset.icon));
  });
}

// ----------------------------------------------------------------------
// Initialisation
// ----------------------------------------------------------------------
document.addEventListener('DOMContentLoaded', function () {
  // Toute erreur ici (ex: une librairie externe qui n'a pas pu se charger)
  // est affich\xE9e explicitement au lieu de laisser l'\xE9cran de chargement
  // tourner ind\xE9finiment sans explication.
  try {
    applyTranslations();
    wireLangSwitch();
    applyStaticIcons_();
    wireModalEvents_();
    wireConfigEvents_();
    wireEscapeKey_();
    // initGantt_/wireToolbarEvents_ sont diff\xE9r\xE9s jusqu'\xE0 ce qu'on connaisse
    // le statut administrateur de l'utilisateur courant (voir isReadOnly_
    // et bootstrapProject_), pour construire directement la bonne interface
    // (colonnes/mode lecture seule) sans avoir \xE0 la corriger apr\xE8s coup.
    bootstrapProject_();
  } catch (e) {
    reportFatalError_(e);
  }
});

/** Affiche une erreur bloquante de fa\xE7on visible, \xE0 la place de l'\xE9cran de chargement. */
function reportFatalError_(e) {
  if (window.console) console.error(e);
  var overlay = document.getElementById('loadingOverlay');
  overlay.classList.add('visible');
  overlay.innerHTML =
    '<div style="max-width:420px;text-align:center;padding:0 20px;">' +
      '<strong>' + iconSvg_('alertTriangle') + ' ' + escapeHtml_(t('error.appLoad')) + '</strong><br><br>' +
      escapeHtml_(e && e.message ? e.message : String(e)) +
      '<br><br><span style="font-size:12px;">' + escapeHtml_(t('error.consoleHint')) + '</span>' +
    '</div>';
}

/**
 * Configure et initialise DHTMLX Gantt. D\xE9pendances (glisser depuis le
 * bord d'une barre), r\xE9ordonnancement par glisser-d\xE9poser au sein d'un
 * m\xEAme parent, jalons et hi\xE9rarchie repliable (\xE0 profondeur libre \u2014 une
 * "phase" n'est qu'une t\xE2che sans parent, comme dans MS Project) sont
 * tous natifs \u2014 voir setupGanttEvents_ pour la persistance vers le serveur.
 */
function initGantt_() {
  if (typeof gantt === 'undefined') {
    throw new Error('The DHTMLX Gantt library failed to load (network issue or script blocker?).');
  }

  gantt.config.date_format = '%Y-%m-%d';
  gantt.config.row_height = 32;
  gantt.config.scale_height = 50;
  gantt.config.drag_links = true;       // cr\xE9er une d\xE9pendance en glissant depuis le bord d'une barre
  gantt.config.order_branch = true;     // r\xE9ordonner les t\xE2ches par glisser-d\xE9poser
  gantt.config.order_branch_free = false; // ...mais seulement au sein de la m\xEAme phase (\xE9tape 1)
  gantt.config.details_on_dblclick = false; // d\xE9sactive le d\xE9clencheur "double-clic" de la lightbox native...
  gantt.showLightbox = function () {}; // ...et on d\xE9sactive la m\xE9thode elle-m\xEAme par s\xE9curit\xE9 (d'autres
                                        // chemins internes \xE0 DHTMLX peuvent l'invoquer sans respecter ce
                                        // r\xE9glage). On utilise exclusivement notre propre modale (openTaskModal_)
                                        // partout, y compris pour la cr\xE9ation (voir wireQuickAddButton_).
  gantt.config.show_progress = true;
  gantt.config.show_grid = gridVisible; // panneau de gauche (Task/Resource/Start/Days), voir toggleGridVisible_
  gantt.config.readonly = isReadOnly_; // d\xE9sactive nativement glisser-d\xE9poser/lightbox/add-delete (voir isReadOnly_)

  gantt.config.columns = buildGanttColumns_();

  // Comme MS Project : le libell\xE9 (nom, + note si affich\xE9e \u2014 voir bouton
  // "Notes") reste centr\xE9 dans la barre s'il y tient, sinon il est bascul\xE9
  // \xE0 droite de la barre plut\xF4t que d'\xEAtre coup\xE9/d\xE9bordant en silence
  // (utile pour les t\xE2ches courtes/jalons \xE0 fort zoom). Un seul des deux
  // templates doit rendre le texte \xE0 la fois.
  gantt.templates.task_text = function (start, end, task) {
    var label = buildTaskLabel_(task);
    return taskLabelFitsInsideBar_(start, end, label) ? label : '';
  };
  gantt.templates.rightside_text = function (start, end, task) {
    var label = buildTaskLabel_(task);
    return taskLabelFitsInsideBar_(start, end, label) ? '' : label;
  };
  // Contour pointill\xE9 rouge sur une t\xE2che verrouill\xE9e en conflit (voir
  // computeLockConflicts_ c\xF4t\xE9 serveur, task.conflict c\xF4t\xE9 client, et le
  // \u26A0\uFE0F ajout\xE9 dans le libell\xE9 par buildTaskLabel_) ; contour plein orang\xE9
  // sur les t\xE2ches du chemin critique quand le bouton est activ\xE9 (voir
  // toggleCriticalPathVisible_) \u2014 les deux peuvent coexister, le CSS donne
  // la priorit\xE9 visuelle au conflit (plus urgent).
  gantt.templates.task_class = function (start, end, task) {
    var classes = [];
    if (task.conflict) classes.push('gantt-conflict');
    if (criticalPathVisible && criticalTaskIds_[task.id]) classes.push('gantt-critical');
    return classes.join(' ');
  };
  // M\xEAme principe pour les fl\xE8ches de d\xE9pendance qui composent le chemin
  // critique (voir criticalLinkKeys_, aliment\xE9 par getCriticalPath).
  gantt.templates.link_class = function (link) {
    return criticalPathVisible && criticalLinkKeys_[link.source + '|' + link.target] ? 'gantt-critical-link' : '';
  };

  // Unit\xE9 "quarter" (trimestre) : pas native \xE0 DHTMLX (day/week/month/year
  // seulement) \u2014 on l'enregistre nous-m\xEAmes pour que l'\xE9chelle s'aligne sur
  // de vrais trimestres calendaires (janv-mars, avril-juin...) plut\xF4t que
  // sur des blocs de 3 mois cal\xE9s sur le d\xE9but de la vue affich\xE9e.
  gantt.date.quarter_start = function (date) {
    var month = date.getMonth() - (date.getMonth() % 3);
    return new Date(date.getFullYear(), month, 1);
  };
  gantt.date.add_quarter = function (date, inc) {
    return gantt.date.add(date, inc * 3, 'month');
  };

  // Unit\xE9 "quarter" (trimestre) : pas native \xE0 DHTMLX (day/week/month/year
  // seulement) \u2014 on l'enregistre nous-m\xEAmes pour que l'\xE9chelle s'aligne sur
  // de vrais trimestres calendaires (janv-mars, avril-juin...) plut\xF4t que
  // sur des blocs de 3 mois cal\xE9s sur le d\xE9but de la vue affich\xE9e.
  gantt.date.quarter_start = function (date) {
    var month = date.getMonth() - (date.getMonth() % 3);
    return new Date(date.getFullYear(), month, 1);
  };
  gantt.date.add_quarter = function (date, inc) {
    return gantt.date.add(date, inc * 3, 'month');
  };

  applyZoom_();
  setupGanttEvents_();

  gantt.init('timeline');
  gantt.attachEvent('onGanttRender', drawBaselines_);
  gantt.attachEvent('onDataRender', drawBaselines_);
  gantt.attachEvent('onGanttRender', refreshTodayMarker_); // reste align\xE9 apr\xE8s un zoom/rendu
  wireGanttNavigation_();
  wireQuickAddButton_();
  refreshTodayMarker_();
  ganttInitialized_ = true; // \xE0 partir d'ici, setLang() peut retraduire les colonnes/le marqueur "Today"
}

/**
 * C\xE2ble le bouton "+" fait maison (colonne "quickAdd", voir
 * gantt.config.columns) sur un seul \xE9couteur d\xE9l\xE9gu\xE9 \xE0 \`#timeline\` \u2014 plus
 * fiable qu'un \xE9couteur pos\xE9 sur \`.gantt_grid\` ou par ligne : DHTMLX recr\xE9e
 * le DOM des lignes \xE0 chaque rendu (zoom, filtre, cr\xE9ation/suppression...),
 * et peut m\xEAme recr\xE9er \`.gantt_grid\` lui-m\xEAme si on masque puis r\xE9affiche
 * le panneau de gauche (bouton "Task List") ; \`#timeline\` seul est garanti
 * stable, pos\xE9 une fois dans Index.html et jamais recr\xE9\xE9 par la librairie.
 */
function wireQuickAddButton_() {
  var timeline = document.getElementById('timeline');
  if (!timeline) return;

  timeline.addEventListener('click', function (e) {
    var badge = e.target.closest('.task-actions-badge');
    if (badge) {
      e.stopPropagation();
      openTaskActions_(badge.dataset.taskId);
      return;
    }
    var btn = e.target.closest('.quick-add-btn');
    if (!btn) return;
    e.stopPropagation();

    var clickedId = btn.dataset.taskId;
    openTaskModal_(null, currentTasksById[clickedId] ? { parent: clickedId } : {});
  });
}

/**
 * Trait vertical marquant la date du jour sur le planning. Recr\xE9\xE9 \xE0 la main
 * (au lieu du plugin natif "marker") : la version 10 de DHTMLX Gantt en a
 * retir\xE9 le JS de son \xE9dition gratuite MIT/Community, alors que le
 * redimensionnement de colonnes (voir gantt.config.columns plus haut) n'est
 * lui disponible qu'\xE0 partir de cette m\xEAme version 10 \u2014 il fallait choisir.
 * Le CSS du plugin (classes gantt_marker / gantt_marker_area) est en
 * revanche toujours livr\xE9 avec la lib, donc r\xE9utilis\xE9 tel quel ici.
 * Rappel\xE9 via l'event onGanttRender (zoom, reconstruction du planning) et
 * au clic sur "Today", pour rester \xE0 jour m\xEAme si la page reste ouverte
 * au-del\xE0 de minuit.
 */
function refreshTodayMarker_() {
  if (!gantt.$task_data) return;

  var area = gantt.$task_data.querySelector('.gantt_marker_area');
  if (!area) {
    area = document.createElement('div');
    area.className = 'gantt_marker_area';
    gantt.$task_data.appendChild(area);
  }

  var marker = area.querySelector('.today-marker');
  if (!marker) {
    marker = document.createElement('div');
    marker.className = 'gantt_marker today-marker';
    area.appendChild(marker);
  }
  marker.innerHTML = '<div class="gantt_marker_content">' + escapeHtml_(t('gantt.today')) + '</div>';

  var today = new Date();
  var startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  marker.title = t('gantt.todayTitlePrefix') + toIsoDate_(today);
  marker.style.left = gantt.posFromDate(startOfDay) + 'px';
  marker.style.height = Math.max(gantt.getRowTop(gantt.getVisibleTaskCount()), 0) + 'px';
}

/**
 * Navigation fa\xE7on "carte" sur le planning, comme l'ancienne vis-timeline
 * (Ctrl/Cmd + molette = zoom, molette seule = d\xE9filement natif,
 * cliquer-glisser = d\xE9placement) : DHTMLX Gantt ne fournit nativement que
 * des boutons de zoom et des barres de d\xE9filement.
 */
function wireGanttNavigation_() {
  var chartEl = document.querySelector('#timeline .gantt_task');
  if (!chartEl) return;

  var lastWheelZoom = 0;
  chartEl.addEventListener('wheel', function (e) {
    if (e.target.closest('.gantt_hor_scroll, .gantt_ver_scroll')) return;
    // Molette seule : d\xE9filement natif (g\xE9r\xE9 par le navigateur/DHTMLX).
    // Ctrl/Cmd + molette (aussi ce que le navigateur signale pour un
    // pincement sur trackpad) : zoom, comme les cartes ou \xE9diteurs de code.
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    var now = Date.now();
    if (now - lastWheelZoom < 220) return; // un "cran" de molette = un niveau de zoom
    lastWheelZoom = now;
    changeZoom_(e.deltaY > 0 ? 1 : -1);
  }, { passive: false });

  var panState = null;
  chartEl.addEventListener('mousedown', function (e) {
    if (e.button !== 0) return;
    if (e.target.closest('.gantt_task_line, .gantt_link_arrow, .gantt_hor_scroll, .gantt_ver_scroll')) return;
    var scroll = gantt.getScrollState();
    panState = { x: e.clientX, y: e.clientY, scrollX: scroll.x, scrollY: scroll.y };
    chartEl.classList.add('gantt-panning');
    e.preventDefault();
  });

  document.addEventListener('mousemove', function (e) {
    if (!panState) return;
    gantt.scrollTo(panState.scrollX + (panState.x - e.clientX), panState.scrollY + (panState.y - e.clientY));
  });

  document.addEventListener('mouseup', function () {
    if (!panState) return;
    panState = null;
    chartEl.classList.remove('gantt-panning');
  });
}

/**
 * C\xE2ble les \xE9v\xE9nements DHTMLX vers nos actions serveur. La plupart des
 * interactions (glisser une barre, cr\xE9er un lien, r\xE9ordonner) sont d\xE9j\xE0
 * appliqu\xE9es visuellement par DHTMLX lui-m\xEAme avant que notre handler ne
 * s'ex\xE9cute : notre r\xF4le est uniquement de persister (et, en cas
 * d'\xE9chec, de d\xE9faire ce que l'utilisateur vient de faire).
 */
function setupGanttEvents_() {
  gantt.attachEvent('onBeforeTaskDrag', function (id, mode) {
    // Une t\xE2che verrouill\xE9e ne bouge jamais par glisser-d\xE9poser (move/
    // resize) \u2014 seule une \xE9dition manuelle du formulaire peut changer sa
    // date (voir cascadeSchedule_ c\xF4t\xE9 serveur, qui applique la m\xEAme
    // r\xE8gle pour la cascade automatique). L'avancement (mode "progress")
    // reste libre : le verrouillage prot\xE8ge la date, pas le % compl\xE9t\xE9.
    if (mode === 'progress') return true;
    var task = currentTasksById[id];
    return !(task && task.locked);
  });

  gantt.attachEvent('onAfterTaskDrag', function (id, mode) {
    // isRebuildingGantt_ : ignore tout \xE9v\xE9nement d\xE9clench\xE9 par notre propre
    // gantt.parse() (voir renderGanttFromState_), pas par une action r\xE9elle
    // de l'utilisateur \u2014 sinon un rendu programmatique peut en cascader
    // d'autres et inonder le serveur d'appels concurrents (voir
    // handleTaskReorder_ pour le m\xEAme souci c\xF4t\xE9 r\xE9ordonnancement).
    if (isRebuildingGantt_ || taskHasChildren_(id)) return; // t\xE2che sommaire : dates d\xE9riv\xE9es, non d\xE9pla\xE7able directement
    handleTaskDrag_(id, mode);
  });

  gantt.attachEvent('onBeforeTaskMove', function (id, parent) {
    if (taskHasChildren_(id)) return false;
    var task = currentTasksById[id];
    if (!task) return true;
    return parent === resolveGanttParentId_(task);
  });

  gantt.attachEvent('onAfterTaskMove', function (id) {
    if (isRebuildingGantt_) return;
    handleTaskReorder_(id);
  });

  gantt.attachEvent('onBeforeTaskAdd', function () { return false; }); // cr\xE9ation via notre bouton "+" (voir wireQuickAddButton_) uniquement
  gantt.attachEvent('onBeforeTaskDelete', function () { return false; }); // suppression via notre modale uniquement

  gantt.attachEvent('onTaskDblClick', function (id) {
    var task = currentTasksById[id];
    if (task) openTaskModal_(task);
    return false; // emp\xEAche la lightbox native de s'ouvrir aussi
  });

  gantt.attachEvent('onAfterLinkAdd', function (id, link) {
    if (!currentTasksById[link.source] || !currentTasksById[link.target]) return;
    createDependencyOptimistic_(link.source, link.target, id);
  });

  gantt.attachEvent('onAfterLinkDelete', function (id, link) {
    removeDependencyOptimistic_(link.source, link.target);
  });

  gantt.attachEvent('onTaskClosed', function (id) { rememberTaskCollapse_(id, true); });
  gantt.attachEvent('onTaskOpened', function (id) { rememberTaskCollapse_(id, false); });

  gantt.attachEvent('onBeforeTaskDisplay', function (id, task) {
    var t = currentTasksById[id];
    // Une t\xE2che sommaire reste toujours visible (pour que ses enfants
    // restent atteignables), m\xEAme si son propre nom/ses tags ne
    // correspondent ni \xE0 la recherche ni au filtre \u2014 seules les t\xE2ches
    // "feuilles" sont filtr\xE9es.
    if (taskHasChildren_(id)) return true;
    if (!t) return false;
    if (searchQuery) {
      var matchesSearch = t.name.toLowerCase().indexOf(searchQuery) !== -1 ||
        (t.tags || []).some(function (tag) { return tag.toLowerCase().indexOf(searchQuery) !== -1; });
      if (!matchesSearch) return false;
    }
    return taskMatchesTagFilter_(t);
  });
}

/** Vrai si au moins une t\xE2che a \`id\` comme parent (voir colonne "Parent") \u2014 une t\xE2che sommaire dont les dates sont d\xE9riv\xE9es. */
function taskHasChildren_(id) {
  return Object.keys(currentTasksById).some(function (k) { return currentTasksById[k].parent === id; });
}

/**
 * Profondeur d'une t\xE2che dans la hi\xE9rarchie : 0 pour une t\xE2che de premier
 * niveau (une "phase"), 1 pour ses enfants directs, etc. M\xEAme remont\xE9e \u2014
 * et m\xEAme garde-fou anti-cycle \u2014 que rootAncestorId_ (gantt-adapter.js),
 * qui s'arr\xEAte lui \xE0 la racine au lieu de compter les sauts.
 */
function taskDepth_(task) {
  var depth = 0;
  var current = task;
  var visited = {};
  while (current && current.parent && current.parent !== current.id && currentTasksById[current.parent] && !visited[current.id]) {
    visited[current.id] = true;
    current = currentTasksById[current.parent];
    depth++;
  }
  return depth;
}

/** ID du parent DHTMLX actuel d'une t\xE2che : sa t\xE2che parente si elle est valide, sinon la racine (0). */
function resolveGanttParentId_(task) {
  return (task.parent && task.parent !== task.id && currentTasksById[task.parent])
    ? task.parent
    : 0;
}

/**
 * Vrai si candidateId est un descendant (direct ou indirect) de
 * ancestorId \u2014 sert \xE0 exclure ces t\xE2ches de la liste "Parent Task" du
 * formulaire (les proposer cr\xE9erait un cycle). M\xEAme logique que
 * wouldCreateParentCycle_ c\xF4t\xE9 serveur (DataService.gs).
 */
function isDescendantOfTask_(candidateId, ancestorId) {
  var current = currentTasksById[candidateId];
  var visited = {};
  while (current && current.parent) {
    if (current.parent === ancestorId) return true;
    if (visited[current.id]) break;
    visited[current.id] = true;
    current = currentTasksById[current.parent];
  }
  return false;
}

/** IDs de id et de toute sa descendance (sous-t\xE2ches, r\xE9cursivement) \u2014 m\xEAme logique que collectDescendantIds_ (DataService.gs). */
function collectDescendantIdsClient_(id) {
  var childrenOf = {};
  Object.keys(currentTasksById).forEach(function (tid) {
    var p = currentTasksById[tid].parent;
    if (p) {
      if (!childrenOf[p]) childrenOf[p] = [];
      childrenOf[p].push(tid);
    }
  });
  var result = [id];
  var queue = [id];
  while (queue.length) {
    var current = queue.shift();
    (childrenOf[current] || []).forEach(function (cid) { result.push(cid); queue.push(cid); });
  }
  return result;
}

function rememberTaskCollapse_(id, collapsed) {
  collapsedTasks_[id] = collapsed;
  // Un clic sur un triangle natif sort du niveau de d\xE9tail uniforme choisi
  // dans le panneau "D\xE9tail" : l'affichage devient "personnalis\xE9" et ne
  // doit plus \xEAtre r\xE9align\xE9 sur ce niveau au prochain rendu (voir
  // syncDetailLevelToCollapsedState_). Les replis que nous provoquons
  // nous-m\xEAmes \u2014 applyDetailLevel_, ou un gantt.parse() de reconstruction \u2014
  // ne comptent \xE9videmment pas comme une action de l'utilisateur.
  if (!isApplyingDetailLevel_ && !isRebuildingGantt_) {
    currentDetailLevel_ = null;
    updateDetailLevelButtonState_();
  }
}

// ----------------------------------------------------------------------
// Glisser-d\xE9poser : dates (d\xE9placer/redimensionner/avancement) et
// r\xE9ordonnancement (au sein d'une m\xEAme t\xE2che parente, natif via order_branch).
// ----------------------------------------------------------------------
function handleTaskDrag_(id, mode) {
  var task = currentTasksById[id];
  var gt = gantt.getTask(id);
  if (!task || !gt) return;

  if (mode === 'progress') {
    var newProgress = Math.round((gt.progress || 0) * 100);
    persistTaskFieldUpdate_(task, { progress: newProgress });
    return;
  }

  var newStart = toIsoDate_(gt.start_date);
  var newEnd = (task.start === task.end) ? newStart : toIsoDate_(gt.end_date);
  if (newEnd < newStart) newEnd = newStart;

  var prevStart = task.start;
  var prevEnd = task.end;
  task.start = newStart;
  task.end = newEnd;

  setSaveStatus_('saving');
  google.script.run
    .withSuccessHandler(function (res) {
      applyCascadedUpdates_(res && res.cascaded);
      applyConflictUpdates_(res && res.conflicts);
      setSaveStatus_('saved');
    })
    .withFailureHandler(function (err) {
      task.start = prevStart;
      task.end = prevEnd;
      gt.start_date = isoToDateObj_(prevStart);
      gt.end_date = isoToDateObj_(prevEnd);
      gantt.updateTask(id);
      setSaveStatus_('error');
      showToast_(t('toast.saveFailed') + errorMessage_(err), 'error');
    })
    .updateTaskSchedule(id, newStart, newEnd);
}

/** Persiste un changement ponctuel de champ (ex: avancement gliss\xE9) via updateTask. */
function persistTaskFieldUpdate_(task, changes) {
  var previous = Object.assign({}, task);
  Object.assign(task, changes);

  // Envoie explicitement parent/locked/tags malgr\xE9 qu'ils ne changent pas
  // ici : updateTask (c\xF4t\xE9 serveur) les remet \xE0 '' / false / [] si absents
  // du payload, ce qui aurait silencieusement d\xE9-parent\xE9, d\xE9verrouill\xE9 ou
  // d\xE9tagg\xE9 la t\xE2che \xE0 chaque gliss\xE9 d'avancement.
  var payload = {
    id: task.id, name: task.name, start: task.start, end: task.end,
    progress: task.progress, resource: task.resource, color: task.color,
    parent: task.parent, locked: task.locked, tags: task.tags,
    dependencies: task.dependencies, extra: task.extra
  };

  setSaveStatus_('saving');
  google.script.run
    .withSuccessHandler(function (updated) {
      currentTasksById[updated.id] = updated;
      applyCascadedUpdates_(updated.cascaded);
      applyConflictUpdates_(updated.conflicts);
      setSaveStatus_('saved');
    })
    .withFailureHandler(function (err) {
      currentTasksById[previous.id] = previous;
      var gt = gantt.getTask(task.id);
      if (gt) { gt.progress = clampNumber_(previous.progress, 0, 100) / 100; gantt.updateTask(task.id); }
      setSaveStatus_('error');
      showToast_(t('toast.updateFailed') + errorMessage_(err), 'error');
    })
    .updateTask(payload);
}

/**
 * R\xE9ordonnancement au sein d'une m\xEAme phase (ou d'une m\xEAme t\xE2che parente) :
 * DHTMLX a d\xE9j\xE0 d\xE9plac\xE9 la ligne visuellement (order_branch), on retrouve
 * simplement sa nouvelle position parmi ses fr\xE8res et s\u0153urs pour retomber
 * sur l'API de r\xE9ordonnancement d\xE9j\xE0 expos\xE9e c\xF4t\xE9 serveur (reorderTask).
 */
function handleTaskReorder_(id) {
  var task = currentTasksById[id];
  if (!task) return;
  var parentId = resolveGanttParentId_(task);

  // Garde-fou : si le parent DHTMLX r\xE9el de la t\xE2che ne correspond plus \xE0
  // son parent connu (tentative de la d\xE9placer vers une autre t\xE2che/phase,
  // pas un simple r\xE9ordonnancement de fr\xE8res et s\u0153urs), onBeforeTaskMove
  // \xE9tait cens\xE9 refuser le d\xE9placement \u2014 mais DHTMLX ne respecte pas
  // toujours cette annulation de fa\xE7on fiable. On resynchronise alors
  // l'affichage SANS jamais appeler le serveur avec des donn\xE9es
  // incoh\xE9rentes (ce qui, sinon, peut cascader en rafale d'appels
  // concurrents et saturer le verrou c\xF4t\xE9 serveur).
  if (gantt.getParent(id) !== parentId) {
    renderGanttFromState_();
    return;
  }

  var siblings = gantt.getChildren(parentId);
  var idx = siblings.indexOf(String(id));
  if (idx === -1) idx = siblings.indexOf(id);
  if (idx === -1 || siblings.length < 2) return;

  var targetId, insertBefore;
  if (idx > 0) { targetId = siblings[idx - 1]; insertBefore = false; }
  else { targetId = siblings[1]; insertBefore = true; }

  setSaveStatus_('saving');
  google.script.run
    .withSuccessHandler(function () {
      // currentTasksById[x]._order pilote le tri de buildGanttPayload_ ; sans
      // le mettre \xE0 jour ici, le nouvel ordre ne survit que tant que DHTMLX
      // garde son propre \xE9tat interne \u2014 le prochain renderGanttFromState_
      // (reconstruction compl\xE8te : autre CRUD, changement de projet, cache de
      // session expir\xE9) repartirait de l'ancien ordre et la t\xE2che semblerait
      // revenir toute seule \xE0 sa position d'origine. On r\xE9assigne aux
      // fr\xE8res et s\u0153urs, dans leur nouvel ordre, le m\xEAme ENSEMBLE de valeurs
      // _order qu'ils avaient d\xE9j\xE0 (juste tri\xE9es puis redistribu\xE9es) : \xE7a
      // encode le nouveau rang relatif sans jamais entrer en collision avec
      // les _order d'une autre fratrie.
      var orderValues = siblings
        .map(function (sid) { var st = currentTasksById[sid]; return st ? st._order : undefined; })
        .filter(function (v) { return v !== undefined; })
        .sort(function (a, b) { return a - b; });
      siblings.forEach(function (sid, i) {
        var st = currentTasksById[sid];
        if (st && orderValues[i] !== undefined) st._order = orderValues[i];
      });
      setSaveStatus_('saved');
    })
    .withFailureHandler(function (err) {
      setSaveStatus_('error');
      showToast_(t('toast.reorderFailed') + errorMessage_(err), 'error');
      renderGanttFromState_(); // resynchronise l'affichage avec l'ordre connu du serveur
    })
    .reorderTask(id, targetId, insertBefore);
}

// ----------------------------------------------------------------------
// D\xE9pendances : cr\xE9\xE9es/supprim\xE9es nativement (glisser depuis le bord
// d'une barre, ou s\xE9lectionner puis supprimer une fl\xE8che) ; on se
// contente de persister, et de d\xE9faire en cas d'\xE9chec.
// ----------------------------------------------------------------------
function createDependencyOptimistic_(fromId, toId, linkId) {
  var target = currentTasksById[toId];
  if (!target) return;
  if (target.dependencies.indexOf(fromId) === -1) target.dependencies.push(fromId);

  setSaveStatus_('saving');
  google.script.run
    .withSuccessHandler(function (res) {
      target.dependencies = res.dependencies;
      applyCascadedUpdates_(res.cascaded);
      applyConflictUpdates_(res.conflicts);
      setSaveStatus_('saved');
    })
    .withFailureHandler(function (err) {
      target.dependencies = target.dependencies.filter(function (d) { return d !== fromId; });
      if (gantt.isLinkExists(linkId)) gantt.deleteLink(linkId);
      setSaveStatus_('error');
      showToast_(t('toast.dependencyCreateFailed') + errorMessage_(err), 'error');
    })
    .addDependency(fromId, toId);
}

function removeDependencyOptimistic_(fromId, toId) {
  var target = currentTasksById[toId];
  if (!target) return;
  var hadIt = target.dependencies.indexOf(fromId) !== -1;
  target.dependencies = target.dependencies.filter(function (d) { return d !== fromId; });

  setSaveStatus_('saving');
  google.script.run
    .withSuccessHandler(function (res) {
      target.dependencies = res.dependencies;
      applyConflictUpdates_(res.conflicts);
      setSaveStatus_('saved');
    })
    .withFailureHandler(function (err) {
      if (hadIt) target.dependencies.push(fromId);
      if (!gantt.isLinkExists(fromId + '__' + toId)) {
        gantt.addLink({ id: fromId + '__' + toId, source: fromId, target: toId, type: '0' });
      }
      setSaveStatus_('error');
      showToast_(t('toast.dependencyRemoveFailed') + errorMessage_(err), 'error');
    })
    .removeDependency(fromId, toId);
}

// ----------------------------------------------------------------------
// S\xE9lection du projet actif ("mode admin") : ce d\xE9ploiement unique peut
// servir plusieurs Google Sheets. Au chargement, on v\xE9rifie qu'une
// feuille source est configur\xE9e ; sinon on affiche l'\xE9cran de
// configuration avant tout chargement de planning.
// ----------------------------------------------------------------------
function applyAccessInfo_(info) {
  currentUserRole_ = info && info.currentUserRole
    ? info.currentUserRole
    : (info && info.isAdmin === false ? 'viewer' : 'admin');
  currentUserEmail_ = (info && info.currentUserEmail) || currentUserEmail_;
  canAdminister_ = currentUserRole_ === 'admin';
  isReadOnly_ = info && typeof info.canEdit === 'boolean'
    ? !info.canEdit
    : currentUserRole_ === 'viewer';
}

function bootstrapProject_() {
  google.script.run
    .withSuccessHandler(function (info) {
      applyAccessInfo_(info);
      initGantt_();
      wireToolbarEvents_();
      if (info.configured) {
        onProjectReady_(info);
      } else {
        showAdminPage_(false, 'project');
      }
    })
    .withFailureHandler(function (err) {
      initGantt_();
      wireToolbarEvents_();
      showToast_(t('common.error') + errorMessage_(err), 'error');
      showAdminPage_(false, 'project');
    })
    .getActiveProjectInfo();
}

/** Appel\xE9e une fois qu'un projet (Google Sheet) est confirm\xE9 actif : bascule sur le planning. */
function onProjectReady_(info) {
  currentProjectInfo = info;
  applyAccessInfo_(info);
  applyReadOnlyMode_();

  var label = document.getElementById('activeProjectLabel');
  var labelText = label.querySelector('.project-label-text');
  if (labelText) labelText.textContent = info.name;
  label.title = info.url;
  label.style.display = '';

  hideAdminPage_();

  // On repart d'un planning vide : \xE9vite d'afficher un instant les
  // barres de l'ancien projet si l'utilisateur vient de changer de feuille.
  currentTasksById = {};
  collapsedTasks_ = {};
  currentDetailLevel_ = null;
  rootColorAssignment_ = {};
  nextPaletteIndex = 0;
  searchQuery = '';
  document.getElementById('searchInput').value = '';
  activeTagFilter_ = {};
  updateTagFilterButtonState_();
  gantt.clearAll();

  initFromCacheThenLoad_();
}

function sessionCacheKey_() {
  return SESSION_CACHE_PREFIX + ':' + (currentProjectInfo ? currentProjectInfo.id : 'none');
}

// ----------------------------------------------------------------------
// Chargement des donn\xE9es (cache client + appel serveur)
// ----------------------------------------------------------------------
function initFromCacheThenLoad_() {
  var raw = null;
  try { raw = sessionStorage.getItem(sessionCacheKey_()); } catch (e) { /* stockage indisponible, ignor\xE9 */ }

  if (raw) {
    try {
      var parsed = JSON.parse(raw);
      if (parsed && parsed.data && (Date.now() - parsed.ts) < SESSION_CACHE_MAX_AGE_MS) {
        renderProject_(parsed.data);
        setLoading_(false);
      }
    } catch (e) { /* cache local corrompu, ignor\xE9 */ }
  }

  // On revalide toujours aupr\xE8s du serveur, m\xEAme si un affichage
  // instantan\xE9 a d\xE9j\xE0 eu lieu depuis le cache local.
  loadProjectData_(false);
}

function loadProjectData_(forceRefresh) {
  setLoading_(true);
  google.script.run
    .withSuccessHandler(function (data) {
      renderProject_(data);
      loadTaskActions_();
      refreshDrift_();
      try {
        sessionStorage.setItem(sessionCacheKey_(), JSON.stringify({ data: data, ts: Date.now() }));
      } catch (e) { /* stockage indisponible, ignor\xE9 */ }
      setLoading_(false);
      setSaveStatus_('saved');
    })
    .withFailureHandler(function (err) {
      setLoading_(false);
      showToast_(t('toast.loadError') + errorMessage_(err), 'error');
    })
    .getProjectData(!!forceRefresh);
}

// ----------------------------------------------------------------------
// Page d'administration : projet, utilisateurs et r\xE9glages partag\xE9s
// ----------------------------------------------------------------------
function wireConfigEvents_() {
  document.getElementById('btnSwitchProject').addEventListener('click', function () {
    if (!canAdminister_) return;
    document.getElementById('configSheetUrl').value = currentProjectInfo ? currentProjectInfo.url : '';
    document.getElementById('configStatus').innerHTML = '';
    showAdminPage_(true, 'project');
  });
  document.getElementById('btnAdminBack').addEventListener('click', hideAdminPage_);
  document.querySelectorAll('.admin-nav-item').forEach(function (button) {
    button.addEventListener('click', function () {
      if (!button.disabled) selectAdminPanel_(button.dataset.adminPanel);
    });
  });
  document.getElementById('btnConfigConnect').addEventListener('click', handleConfigConnect_);
  document.getElementById('btnInstallPlanner').addEventListener('click', handleInstallPlanner_);
  document.getElementById('configSheetUrl').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); handleConfigConnect_(); }
  });
  document.getElementById('memberAddForm').addEventListener('submit', handleAddMember_);
  document.getElementById('membersTableBody').addEventListener('change', handleMemberRoleChange_);
  document.getElementById('membersTableBody').addEventListener('click', handleMemberDelete_);
  document.getElementById('tagAddForm').addEventListener('submit', handleAddTag_);
  document.getElementById('tagsTableBody').addEventListener('change', handleTagColorChange_);
  document.getElementById('tagsTableBody').addEventListener('click', handleTagDelete_);
  document.getElementById('btnSaveSharedConfig').addEventListener('click', handleSaveSharedConfig_);
  document.getElementById('btnDiscoverSharedConfig').addEventListener('click', handleDiscoverSharedConfig_);
}

function selectAdminPanel_(name) {
  if (!currentProjectInfo && name !== 'project') name = 'project';
  document.querySelectorAll('.admin-nav-item').forEach(function (button) {
    button.classList.toggle('active', button.dataset.adminPanel === name);
  });
  document.querySelectorAll('.admin-panel').forEach(function (panel) {
    panel.classList.toggle('active', panel.dataset.adminPanelContent === name);
  });
  if (name === 'users') renderMembersSection_();
  if (name === 'tags') renderTagsSection_();
  if (name === 'shared') renderSharedConfigSection_();
}

function renderAdminProjectSummary_() {
  var summary = document.getElementById('adminProjectSummary');
  var link = document.getElementById('adminProjectLink');
  if (!currentProjectInfo) {
    summary.hidden = true;
    link.hidden = true;
    return;
  }
  summary.innerHTML = '<strong>' + escapeHtml_(currentProjectInfo.name || '') + '</strong>' +
    '<span>' + escapeHtml_(t('admin.projectId')) + ': ' + escapeHtml_(currentProjectInfo.id || '') + '</span>';
  summary.hidden = false;
  link.href = currentProjectInfo.url || '#';
  link.hidden = !currentProjectInfo.url;
}

function renderMembersSection_() {
  if (!currentProjectInfo || !canAdminister_) return;
  var statusEl = document.getElementById('membersStatus');
  statusEl.innerHTML = '<em>' + escapeHtml_(t('common.loading')) + '</em>';

  google.script.run
    .withSuccessHandler(function (access) {
      applyMemberAccessResult_(access, false);
      statusEl.innerHTML = '';
    })
    .withFailureHandler(function (err) {
      statusEl.innerHTML =
        '<div class="config-error">' + iconSvg_('alertTriangle') + ' ' + escapeHtml_(errorMessage_(err)) + '</div>';
    })
    .getProjectMembers();
}

function roleLabel_(role) {
  var keys = { admin: 'members.roleAdmin', editor: 'members.roleEditor', viewer: 'members.roleViewer' };
  return t(keys[role] || role);
}

function roleOptionsHtml_(selectedRole) {
  return ['admin', 'editor', 'viewer'].map(function (role) {
    return '<option value="' + role + '"' + (role === selectedRole ? ' selected' : '') + '>' +
      escapeHtml_(roleLabel_(role)) + '</option>';
  }).join('');
}

function renderMembersTable_() {
  var body = document.getElementById('membersTableBody');
  var empty = document.getElementById('membersEmpty');
  if (!body || !empty) return;
  body.innerHTML = currentProjectMembers_.map(function (member) {
    var isCurrent = member.email === currentUserEmail_;
    return '<tr>' +
      '<td><span class="member-email">' + escapeHtml_(member.email) + '</span>' +
        (isCurrent ? '<span class="member-current-badge">' + escapeHtml_(t('members.current')) + '</span>' : '') + '</td>' +
      '<td><select class="member-role-select" data-member-email="' + attr_(member.email) + '" ' +
        'aria-label="' + attr_(t('members.profile') + ' \u2014 ' + member.email) + '">' + roleOptionsHtml_(member.role) + '</select></td>' +
      '<td class="member-actions"><button type="button" class="btn btn-danger btn-icon member-delete" ' +
        'data-member-email="' + attr_(member.email) + '" title="' + attr_(t('action.delete')) + '" aria-label="' +
        attr_(t('action.delete') + ' ' + member.email) + '">' + iconSvg_('trash2') + '</button></td>' +
      '</tr>';
  }).join('');
  empty.hidden = currentProjectMembers_.length > 0;
}

function applyMemberAccessResult_(access, leaveAdminIfNeeded) {
  currentProjectMembers_ = access.members || [];
  applyAccessInfo_(access);
  if (currentProjectInfo) {
    currentProjectInfo.isAdmin = access.isAdmin;
    currentProjectInfo.canEdit = access.canEdit;
    currentProjectInfo.currentUserRole = access.currentUserRole;
  }
  var banner = document.getElementById('accessModeBanner');
  banner.hidden = access.accessMode !== 'open';
  banner.textContent = access.accessMode === 'open' ? t('members.openMode') : '';
  renderMembersTable_();
  applyReadOnlyMode_();
  if (leaveAdminIfNeeded && !canAdminister_) {
    hideAdminPage_();
    showToast_(t('members.selfRoleChanged'), 'info');
  }
}

function handleAddMember_(event) {
  event.preventDefault();
  var emailInput = document.getElementById('memberEmail');
  var roleInput = document.getElementById('memberRole');
  saveMember_({ email: emailInput.value, role: roleInput.value }, function () {
    emailInput.value = '';
  });
}

function handleMemberRoleChange_(event) {
  var select = event.target.closest('.member-role-select');
  if (!select) return;
  saveMember_({ email: select.dataset.memberEmail, role: select.value });
}

function saveMember_(payload, onSuccess) {
  var statusEl = document.getElementById('membersStatus');
  statusEl.innerHTML = '<em>' + escapeHtml_(t('common.saving')) + '</em>';

  google.script.run
    .withSuccessHandler(function (access) {
      applyMemberAccessResult_(access, payload.email.toLowerCase() === currentUserEmail_);
      statusEl.innerHTML = '<div class="config-success">' + iconSvg_('checkCircle') + ' ' +
        escapeHtml_(t('members.saved', { email: payload.email })) + '</div>';
      if (onSuccess) onSuccess();
    })
    .withFailureHandler(function (err) {
      statusEl.innerHTML = '<div class="config-error">' + iconSvg_('alertTriangle') + ' ' + escapeHtml_(errorMessage_(err)) + '</div>';
      renderMembersTable_();
    })
    .upsertProjectMember(payload);
}

function handleMemberDelete_(event) {
  var button = event.target.closest('.member-delete');
  if (!button) return;
  var email = button.dataset.memberEmail;
  if (!confirm(t('members.confirmDelete', { email: email }))) return;
  var statusEl = document.getElementById('membersStatus');
  statusEl.innerHTML = '<em>' + escapeHtml_(t('common.saving')) + '</em>';

  google.script.run
    .withSuccessHandler(function (access) {
      applyMemberAccessResult_(access, email === currentUserEmail_);
      statusEl.innerHTML = '<div class="config-success">' + iconSvg_('checkCircle') + ' ' +
        escapeHtml_(t('members.deleted', { email: email })) + '</div>';
    })
    .withFailureHandler(function (err) {
      statusEl.innerHTML = '<div class="config-error">' + iconSvg_('alertTriangle') + ' ' + escapeHtml_(errorMessage_(err)) + '</div>';
    })
    .deleteProjectMember(email);
}

// ----------------------------------------------------------------------
// Panneau d'administration "Tags" \u2014 m\xEAme structure que "Users" ci-dessus
// (formulaire d'ajout + tableau), voir tagColor_/tagChipHtml_ pour le
// rendu des \xE9tiquettes color\xE9es c\xF4t\xE9 planning.
// ----------------------------------------------------------------------
function renderTagsSection_() {
  if (!currentProjectInfo || !canAdminister_) return;
  var statusEl = document.getElementById('tagsStatus');
  statusEl.innerHTML = '<em>' + escapeHtml_(t('common.loading')) + '</em>';

  google.script.run
    .withSuccessHandler(function (tags) {
      currentTagsList_ = tags || [];
      renderTagsTable_();
      statusEl.innerHTML = '';
    })
    .withFailureHandler(function (err) {
      statusEl.innerHTML = '<div class="config-error">' + iconSvg_('alertTriangle') + ' ' + escapeHtml_(errorMessage_(err)) + '</div>';
    })
    .getTags(false);
}

function renderTagsTable_() {
  var body = document.getElementById('tagsTableBody');
  var empty = document.getElementById('tagsEmpty');
  if (!body || !empty) return;
  body.innerHTML = currentTagsList_.map(function (tag) {
    return '<tr>' +
      '<td><div class="tag-name-cell">' + tagChipHtml_(tag.name) + '</div></td>' +
      '<td><input type="color" class="tag-color-input" data-tag-name="' + attr_(tag.name) + '" value="' + attr_(tag.color || DEFAULT_TAG_COLOR_) + '" ' +
        'aria-label="' + attr_(t('tags.color') + ' \u2014 ' + tag.name) + '"></td>' +
      '<td class="member-actions"><button type="button" class="btn btn-danger btn-icon tag-delete" ' +
        'data-tag-name="' + attr_(tag.name) + '" title="' + attr_(t('action.delete')) + '" aria-label="' +
        attr_(t('action.delete') + ' ' + tag.name) + '">' + iconSvg_('trash2') + '</button></td>' +
      '</tr>';
  }).join('');
  empty.hidden = currentTagsList_.length > 0;
}

function handleAddTag_(event) {
  event.preventDefault();
  // Not id="tagName": on a <form>, a child with that id shadows form.tagName
  // and breaks html2canvas ("tagName.indexOf is not a function") on PNG export.
  var nameInput = document.getElementById('tagLabelInput');
  var colorInput = document.getElementById('tagColor');
  saveTag_({ name: nameInput.value, color: colorInput.value }, function () {
    nameInput.value = '';
  });
}

function handleTagColorChange_(event) {
  var input = event.target.closest('.tag-color-input');
  if (!input) return;
  saveTag_({ name: input.dataset.tagName, color: input.value });
}

function saveTag_(payload, onSuccess) {
  var statusEl = document.getElementById('tagsStatus');
  statusEl.innerHTML = '<em>' + escapeHtml_(t('common.saving')) + '</em>';

  google.script.run
    .withSuccessHandler(function (tags) {
      currentTagsList_ = tags || [];
      renderTagsTable_();
      statusEl.innerHTML = '<div class="config-success">' + iconSvg_('checkCircle') + ' ' +
        escapeHtml_(t('tags.saved', { name: payload.name })) + '</div>';
      if (onSuccess) onSuccess();
    })
    .withFailureHandler(function (err) {
      statusEl.innerHTML = '<div class="config-error">' + iconSvg_('alertTriangle') + ' ' + escapeHtml_(errorMessage_(err)) + '</div>';
      renderTagsTable_();
    })
    .upsertTag(payload);
}

function handleTagDelete_(event) {
  var button = event.target.closest('.tag-delete');
  if (!button) return;
  var name = button.dataset.tagName;
  if (!confirm(t('tags.confirmDelete', { name: name }))) return;
  var statusEl = document.getElementById('tagsStatus');
  statusEl.innerHTML = '<em>' + escapeHtml_(t('common.saving')) + '</em>';

  google.script.run
    .withSuccessHandler(function (tags) {
      currentTagsList_ = tags || [];
      renderTagsTable_();
      statusEl.innerHTML = '<div class="config-success">' + iconSvg_('checkCircle') + ' ' +
        escapeHtml_(t('tags.deleted', { name: name })) + '</div>';
    })
    .withFailureHandler(function (err) {
      statusEl.innerHTML = '<div class="config-error">' + iconSvg_('alertTriangle') + ' ' + escapeHtml_(errorMessage_(err)) + '</div>';
    })
    .deleteTag(name);
}

/**
 * Affiche/masque et alimente la section "Shared settings" : m\xEAmes r\xE8gles
 * de visibilit\xE9 que "Utilisateurs et acc\xE8s" (admin courant + projet actif).
 * Construit le formulaire dynamiquement \xE0 partir de getPlannerConfigFields()
 * (description des champs, voir core/config CONFIG_FIELDS) plut\xF4t que de
 * coder les champs en dur ici \u2014 coh\xE9rent avec le principe d\xE9j\xE0 appliqu\xE9 au
 * formulaire de t\xE2che (buildFormFieldsHtml_).
 */
function renderSharedConfigSection_() {
  if (!canAdminister_ || !currentProjectInfo) return;
  var statusEl = document.getElementById('sharedConfigStatus');
  var fieldsContainer = document.getElementById('sharedConfigFields');
  statusEl.innerHTML = '<em>' + escapeHtml_(t('common.loading')) + '</em>';
  fieldsContainer.innerHTML = '';

  google.script.run
    .withSuccessHandler(function (fields) {
      google.script.run
        .withSuccessHandler(function (values) {
          fieldsContainer.innerHTML = fields.map(function (f) {
            var value = values[f.key] || '';
            var inputType = f.type === 'number' ? 'number' : 'text';
            var label = (currentLang === 'en' && f.labelEn) ? f.labelEn : f.label;
            var description = (currentLang === 'en' && f.descriptionEn) ? f.descriptionEn : f.description;
            return '<div class="form-field">' +
              '<label>' + escapeHtml_(label) + (f.required ? ' *' : '') + '</label>' +
              '<input type="' + inputType + '" class="shared-config-field" data-key="' + attr_(f.key) + '" value="' + attr_(value) + '">' +
              '<div class="field-hint">' + escapeHtml_(description) + '</div>' +
              '</div>';
          }).join('');
          statusEl.innerHTML = '';
        })
        .withFailureHandler(function (err) {
          statusEl.innerHTML = '<div class="config-error">' + iconSvg_('alertTriangle') + ' ' + escapeHtml_(errorMessage_(err)) + '</div>';
        })
        .getSharedConfigValues();
    })
    .withFailureHandler(function (err) {
      statusEl.innerHTML = '<div class="config-error">' + iconSvg_('alertTriangle') + ' ' + escapeHtml_(errorMessage_(err)) + '</div>';
    })
    .getPlannerConfigFields();
}

/**
 * Retrouve les IDs de classeurs publi\xE9s par l'installation de rag (voir
 * DriveIndex.discoverSharedConfig, ARCHITECTURE.md \xA73.8) et les applique
 * au champ REFERENTIEL_SPREADSHEET_ID d\xE9j\xE0 rendu \u2014 seul champ partag\xE9
 * pertinent pour planner aujourd'hui (INDEX_SPREADSHEET_ID ne fait pas
 * partie de ses CONFIG_FIELDS). N'enregistre rien : geste explicite via
 * "Enregistrer les r\xE9glages" ensuite.
 */
function handleDiscoverSharedConfig_() {
  var statusEl = document.getElementById('sharedConfigStatus');
  statusEl.innerHTML = '<em>' + escapeHtml_(t('common.loading')) + '</em>';

  google.script.run
    .withSuccessHandler(function (shared) {
      if (!shared || !shared.referentielSpreadsheetId) {
        statusEl.innerHTML = '<div class="config-error">' + escapeHtml_(t('sharedConfig.discoverNone')) + '</div>';
        return;
      }
      var input = document.querySelector('.shared-config-field[data-key="REFERENTIEL_SPREADSHEET_ID"]');
      if (input) input.value = shared.referentielSpreadsheetId;
      statusEl.innerHTML = '<div class="config-success">' + iconSvg_('checkCircle') + ' ' + escapeHtml_(t('sharedConfig.discoverApplied')) + '</div>';
    })
    .withFailureHandler(function (err) {
      statusEl.innerHTML = '<div class="config-error">' + iconSvg_('alertTriangle') + ' ' + escapeHtml_(errorMessage_(err)) + '</div>';
    })
    .discoverSharedConfig();
}

/** Enregistre tous les champs du formulaire de r\xE9glages partag\xE9s en un seul appel serveur. */
function handleSaveSharedConfig_() {
  var statusEl = document.getElementById('sharedConfigStatus');
  var values = {};
  document.querySelectorAll('.shared-config-field').forEach(function (el) {
    values[el.dataset.key] = el.value;
  });
  statusEl.innerHTML = '<em>' + escapeHtml_(t('common.saving')) + '</em>';

  google.script.run
    .withSuccessHandler(function () {
      statusEl.innerHTML = '<div class="config-success">' + iconSvg_('checkCircle') + ' ' + escapeHtml_(t('sharedConfig.savedMsg')) + '</div>';
    })
    .withFailureHandler(function (err) {
      statusEl.innerHTML = '<div class="config-error">' + iconSvg_('alertTriangle') + ' ' + escapeHtml_(errorMessage_(err)) + '</div>';
    })
    .setSharedConfigValues(values);
}

function showAdminPage_(cancelable, panelName) {
  document.getElementById('loadingOverlay').classList.remove('visible');
  document.getElementById('plannerPage').hidden = true;
  document.getElementById('adminPage').hidden = false;
  document.body.classList.add('admin-mode');
  document.getElementById('btnAdminBack').style.display = cancelable ? '' : 'none';
  document.querySelectorAll('.admin-nav-item').forEach(function (button) {
    button.disabled = !currentProjectInfo && button.dataset.adminPanel !== 'project';
  });
  renderAdminProjectSummary_();
  selectAdminPanel_(panelName || 'project');
  document.getElementById('configSheetUrl').focus();
}

function hideAdminPage_() {
  if (!currentProjectInfo) return;
  document.getElementById('adminPage').hidden = true;
  document.getElementById('plannerPage').hidden = false;
  document.body.classList.remove('admin-mode');
  gantt.setSizes();
}

function handleConfigConnect_() {
  var url = document.getElementById('configSheetUrl').value.trim();
  var statusEl = document.getElementById('configStatus');
  if (!url) return;

  statusEl.innerHTML = '<em>' + escapeHtml_(t('config.connecting')) + '</em>';

  google.script.run
    .withSuccessHandler(function (info) {
      statusEl.innerHTML =
        '<div class="config-success">' + iconSvg_('checkCircle') + ' ' + escapeHtml_(t('config.connectedTo', { name: info.name })) + '</div>' +
        '<div class="config-buttons">' +
          '<button type="button" class="btn btn-primary" id="btnConfigLoad">' + iconSvg_('fileText') + ' ' + escapeHtml_(t('config.loadPlanBtn')) + '</button>' +
          '<button type="button" class="btn" id="btnConfigSeed">' + iconSvg_('plus') + ' ' + escapeHtml_(t('config.createSampleBtn')) + '</button>' +
        '</div>';

      document.getElementById('btnConfigLoad').addEventListener('click', function () {
        onProjectReady_(info);
      });
      document.getElementById('btnConfigSeed').addEventListener('click', function () {
        seedThenLoad_(info, false);
      });
    })
    .withFailureHandler(function (err) {
      statusEl.innerHTML = '<div class="config-error">' + iconSvg_('alertTriangle') + ' ' + escapeHtml_(errorMessage_(err)) + '</div>';
    })
    .setActiveSpreadsheet(url);
}

/**
 * Alternative \xE0 "Connecter" pour un utilisateur sans Google Sheet existante :
 * cr\xE9e MyAssistant_Planner (une fois, jamais destructif \u2014 voir
 * packages/planner/src/install/index.ts), l'enregistre comme classeur actif
 * c\xF4t\xE9 serveur, puis recharge les infos du projet actif pour encha\xEEner
 * exactement comme apr\xE8s une connexion r\xE9ussie (onProjectReady_).
 */
function handleInstallPlanner_() {
  var button = document.getElementById('btnInstallPlanner');
  var statusEl = document.getElementById('installStatus');
  button.disabled = true;
  statusEl.innerHTML = '<em>' + escapeHtml_(t('common.loading')) + '</em>';

  google.script.run
    .withSuccessHandler(function (r) {
      statusEl.innerHTML = '<div class="config-success">' + iconSvg_('checkCircle') + ' ' +
        escapeHtml_(t(r.alreadyConfigured ? 'install.alreadyDone' : 'install.done')) + '</div>';

      google.script.run
        .withSuccessHandler(function (info) {
          button.disabled = false;
          if (info.configured) onProjectReady_(info);
        })
        .withFailureHandler(function (err) {
          button.disabled = false;
          statusEl.innerHTML = '<div class="config-error">' + iconSvg_('alertTriangle') + ' ' + escapeHtml_(errorMessage_(err)) + '</div>';
        })
        .getActiveProjectInfo();
    })
    .withFailureHandler(function (err) {
      button.disabled = false;
      statusEl.innerHTML = '<div class="config-error">' + iconSvg_('alertTriangle') + ' ' + escapeHtml_(errorMessage_(err)) + '</div>';
    })
    .installPlanner();
}

function seedThenLoad_(info, overwrite) {
  var statusEl = document.getElementById('configStatus');
  google.script.run
    .withSuccessHandler(function (result) {
      if (result.alreadyExisted && !overwrite) {
        if (confirm(t('config.confirmReplaceSheet'))) {
          seedThenLoad_(info, true);
        }
        return;
      }
      onProjectReady_(info);
    })
    .withFailureHandler(function (err) {
      statusEl.innerHTML += '<div class="config-error">' + iconSvg_('alertTriangle') + ' ' + escapeHtml_(errorMessage_(err)) + '</div>';
    })
    .setupSampleSheet(overwrite);
}

// ----------------------------------------------------------------------
// Rendu du planning
// ----------------------------------------------------------------------

/** Re\xE7oit les donn\xE9es serveur, alimente currentTasksById, puis d\xE9l\xE8gue le rendu. */
function renderProject_(data) {
  currentSchema = data.schema;
  currentResourcesList = data.resources || [];
  currentTagsList_ = data.tags || [];
  currentTasksById = {};
  var skippedTaskNames = [];

  data.tasks.forEach(function (task, idx) {
    task._order = idx;
    if (task.start && task.end) {
      currentTasksById[task.id] = task;
    } else {
      skippedTaskNames.push(task.name || task.id);
    }
  });

  if (skippedTaskNames.length) {
    showToast_(
      t('toast.missingDates') + skippedTaskNames.join(', '),
      'error'
    );
  }

  renderGanttFromState_();
}

/**
 * (Re)construit enti\xE8rement la vue DHTMLX Gantt \xE0 partir de
 * currentTasksById (la source de v\xE9rit\xE9). Appel\xE9e au chargement initial
 * et apr\xE8s toute op\xE9ration CRUD pass\xE9e par notre modale (cr\xE9er/modifier/
 * supprimer) \u2014 les interactions directes de glisser-d\xE9poser (dates,
 * r\xE9ordonnancement, d\xE9pendances) s'appliquent elles de fa\xE7on plus l\xE9g\xE8re,
 * sans reconstruction compl\xE8te, pour rester fluides (voir plus haut).
 */
function renderGanttFromState_() {
  syncDetailLevelToCollapsedState_(); // avant buildGanttPayload_, qui lit collapsedTasks_
  var payload = buildGanttPayload_();
  applyGanttDateRange_();
  isRebuildingGantt_ = true;
  try {
    gantt.clearAll();
    gantt.parse(payload);
  } finally {
    isRebuildingGantt_ = false;
  }
  refreshTodayMarker_();
  updateDetailLevelButtonState_();
}

/**
 * Sans configuration explicite, DHTMLX borne l'\xE9chelle du planning stricte-
 * ment aux dates des t\xE2ches charg\xE9es : si "aujourd'hui" tombe en dehors de
 * cette plage, il n'y a tout simplement aucune colonne \xE0 faire d\xE9filer
 * jusqu'\xE0 elle (le bouton "Today" et le glisser-d\xE9poser semblent alors ne
 * rien faire). On \xE9tend donc toujours la plage visible pour inclure
 * aujourd'hui, avec une marge de chaque c\xF4t\xE9 pour permettre de naviguer
 * librement au-del\xE0 des t\xE2ches existantes.
 */
function applyGanttDateRange_() {
  var PADDING_DAYS = 30;
  var today = new Date();
  var minStart = today;
  var maxEnd = today;

  Object.keys(currentTasksById).forEach(function (id) {
    var task = currentTasksById[id];
    var s = isoToDateObj_(task.start);
    var e = isoToDateObj_(task.end || task.start);
    if (s < minStart) minStart = s;
    if (e > maxEnd) maxEnd = e;
  });

  gantt.config.start_date = addDays_(minStart, -PADDING_DAYS);
  gantt.config.end_date = addDays_(maxEnd, PADDING_DAYS);
}

// ----------------------------------------------------------------------
// Recherche par nom de t\xE2che
// ----------------------------------------------------------------------
function wireSearchInput_() {
  document.getElementById('searchInput').addEventListener('input', function (e) {
    searchQuery = e.target.value.trim().toLowerCase();
    gantt.render();
  });
}

// ----------------------------------------------------------------------
// Filtre par tag (panneau "Filtrer par tag", m\xEAme patron que le panneau
// "Columns" \u2014 voir wireColumnsVisibilityEvents_) : coche un ou plusieurs
// tags parmi ceux d\xE9j\xE0 utilis\xE9s sur le projet (computeKnownTags_) pour ne
// garder que les t\xE2ches en portant au moins un (logique OR, comme la
// recherche texte ci-dessus).
// ----------------------------------------------------------------------
function taskMatchesTagFilter_(task) {
  var filterKeys = Object.keys(activeTagFilter_);
  if (!filterKeys.length) return true;
  return (task.tags || []).some(function (tag) { return activeTagFilter_[tag.toLowerCase()]; });
}

function wireTagFilterEvents_() {
  var btn = document.getElementById('btnTagFilter');
  var panel = document.getElementById('tagFilterPanel');

  btn.addEventListener('click', function (e) {
    e.stopPropagation();
    renderTagFilterPanel_();
    panel.classList.toggle('open');
  });
  document.addEventListener('click', function (e) {
    if (!panel.contains(e.target) && e.target !== btn) panel.classList.remove('open');
  });

  updateTagFilterButtonState_();
}

function renderTagFilterPanel_() {
  var panel = document.getElementById('tagFilterPanel');
  var tags = computeKnownTags_();

  if (!tags.length) {
    panel.innerHTML = '<div class="panel-label">' + escapeHtml_(t('tagFilter.panelLabel')) + '</div>' +
      '<div class="field-hint">' + escapeHtml_(t('tagFilter.empty')) + '</div>';
    return;
  }

  panel.innerHTML =
    '<div class="panel-label">' + escapeHtml_(t('tagFilter.panelLabel')) + '</div>' +
    tags.map(function (tag) {
      var checked = activeTagFilter_[tag.toLowerCase()] ? ' checked' : '';
      return '<label class="dep-option"><input type="checkbox" class="tag-filter-checkbox" value="' + attr_(tag) + '"' + checked + '> ' + tagChipHtml_(tag) + '</label>';
    }).join('') +
    (Object.keys(activeTagFilter_).length
      ? '<div class="field-hint"><button type="button" class="btn btn-ghost" id="btnClearTagFilter">' + escapeHtml_(t('tagFilter.clear')) + '</button></div>'
      : '');

  panel.querySelectorAll('.tag-filter-checkbox').forEach(function (cb) {
    cb.addEventListener('change', function () {
      var key = cb.value.toLowerCase();
      if (cb.checked) activeTagFilter_[key] = true; else delete activeTagFilter_[key];
      applyTagFilter_();
      renderTagFilterPanel_();
    });
  });

  var clearBtn = panel.querySelector('#btnClearTagFilter');
  if (clearBtn) {
    clearBtn.addEventListener('click', function () {
      activeTagFilter_ = {};
      applyTagFilter_();
      renderTagFilterPanel_();
    });
  }
}

function applyTagFilter_() {
  gantt.render();
  updateTagFilterButtonState_();
}

/** Allume le bouton "Filtrer par tag" et affiche le nombre de tags coch\xE9s d\xE8s qu'un filtre est actif \u2014 m\xEAme patron que le bouton "D\xE9tail" (detail-level-badge). */
function updateTagFilterButtonState_() {
  var count = Object.keys(activeTagFilter_).length;
  document.getElementById('btnTagFilter').classList.toggle('active', count > 0);
  var badge = document.getElementById('tagFilterBadge');
  badge.hidden = count === 0;
  badge.textContent = String(count);
}

// ----------------------------------------------------------------------
// Niveau de d\xE9tail : ne garder que les N premiers niveaux de la
// hi\xE9rarchie, tout ce qui est plus profond \xE9tant repli\xE9 dans son parent
// (1 niveau = les seules t\xE2ches sans parent, 2 = elles + leurs enfants
// directs, etc.). C'est le levier pr\xE9vu pour pr\xE9parer un export "slides" :
// une vue simplifi\xE9e, dont les t\xE2ches sommaires portent les barres
// agr\xE9g\xE9es de toute leur descendance, sans avoir \xE0 replier chaque branche
// \xE0 la main. Remplace un panneau "Phases" qui masquait des t\xE2ches de
// premier niveau enti\xE8res : il retirait de l'information au lieu de la
// r\xE9sumer, et parlait de "phases" alors qu'il n'existe pas d'objet phase
// dans le mod\xE8le \u2014 seulement des t\xE2ches et leurs regroupements
// (ARCHITECTURE.md \xA75.4, "une phase n'est qu'une t\xE2che sans parent").
// L'export PNG/PDF capture ce qui est affich\xE9 : r\xE9gler le niveau ici
// suffit \xE0 changer le rendu export\xE9.
// ----------------------------------------------------------------------

/** Libell\xE9 d'un nombre de niveaux ("1 niveau" / "3 niveaux"), la forme sous laquelle le choix est pr\xE9sent\xE9 et rappel\xE9 sur le bouton. */
function detailLevelLabel_(level) {
  return level === 1 ? t('detail.levelOne') : t('detail.levelMany', { n: level });
}

/** Niveau (1-based) le plus profond pr\xE9sent dans le planning : 1 si aucune t\xE2che n'a de sous-t\xE2che. */
function maxTaskLevel_() {
  var max = 0;
  Object.keys(currentTasksById).forEach(function (id) {
    var level = taskDepth_(currentTasksById[id]) + 1;
    if (level > max) max = level;
  });
  return max;
}

/**
 * Reporte currentDetailLevel_ sur collapsedTasks_ (la source de v\xE9rit\xE9 du
 * repli, relue par buildGanttPayload_ \xE0 chaque gantt.parse()) sans toucher
 * \xE0 DHTMLX. Appel\xE9e avant chaque reconstruction pour que les t\xE2ches
 * apparues depuis \u2014 une sous-t\xE2che cr\xE9\xE9e sous un parent repli\xE9, ou un
 * rechargement complet des donn\xE9es \u2014 adoptent elles aussi le niveau choisi
 * au lieu de s'afficher d\xE9pli\xE9es.
 */
function syncDetailLevelToCollapsedState_() {
  if (currentDetailLevel_ === null) return; // affichage "personnalis\xE9" : on ne r\xE9aligne rien
  Object.keys(currentTasksById).forEach(function (id) {
    if (!taskHasChildren_(id)) return;
    collapsedTasks_[id] = currentDetailLevel_ > 0 &&
      taskDepth_(currentTasksById[id]) >= currentDetailLevel_ - 1;
  });
}

/**
 * Applique un niveau de d\xE9tail (0 = tout d\xE9plier) \xE0 l'affichage courant.
 * Passe par gantt.open/close plut\xF4t que par renderGanttFromState_ : c'est
 * un pur changement de vue, qui n'a aucune raison de rejouer un
 * gantt.parse() complet (lequel perdrait le d\xE9filement courant).
 */
function applyDetailLevel_(level) {
  currentDetailLevel_ = level;
  syncDetailLevelToCollapsedState_();
  isApplyingDetailLevel_ = true;
  try {
    Object.keys(currentTasksById).forEach(function (id) {
      if (!taskHasChildren_(id) || !gantt.isTaskExists(id)) return;
      if (collapsedTasks_[id]) gantt.close(id);
      else gantt.open(id);
    });
  } finally {
    isApplyingDetailLevel_ = false;
  }
  updateDetailLevelButtonState_();
}

/**
 * Panneau "D\xE9tail" : un contr\xF4le segment\xE9 (un seul segment s\xE9lectionn\xE9 \xE0
 * la fois), et non les cases \xE0 cocher ind\xE9pendantes du panneau "Colonnes"
 * \u2014 un nombre de niveaux affich\xE9s est par nature exclusif. Les segments
 * ne portent qu'un chiffre, l'intitul\xE9 du panneau disant de quoi il
 * s'agit ; leur aria-label reste la formulation compl\xE8te ("2 niveaux").
 */
function wireDetailLevelEvents_() {
  var btn = document.getElementById('btnDetailLevel');
  var panel = document.getElementById('detailLevelPanel');

  btn.addEventListener('click', function (e) {
    e.stopPropagation();
    renderDetailLevelPanel_();
    panel.classList.toggle('open');
  });
  document.addEventListener('click', function (e) {
    if (!panel.contains(e.target) && e.target !== btn) panel.classList.remove('open');
  });
}

function renderDetailLevelPanel_() {
  var panel = document.getElementById('detailLevelPanel');
  var maxLevel = maxTaskLevel_();

  // Le nombre de niveaux le plus profond n'est pas propos\xE9 : tout garder
  // revient exactement \xE0 tout d\xE9plier, d\xE9j\xE0 offert par "Tous".
  var options = [{ value: 0, text: t('detail.allShort'), aria: t('detail.all') }];
  for (var level = 1; level < maxLevel; level++) {
    options.push({ value: level, text: String(level), aria: detailLevelLabel_(level) });
  }

  panel.innerHTML =
    '<div class="panel-label">' + escapeHtml_(t('detail.panelLabel')) + '</div>' +
    '<div class="level-choice" role="group" aria-label="' + attr_(t('detail.panelLabel')) + '">' +
      options.map(function (opt) {
        return '<button type="button" class="level-choice-btn" data-level="' + opt.value + '" ' +
               'aria-label="' + attr_(opt.aria) + '" title="' + attr_(opt.aria) + '">' + escapeHtml_(opt.text) + '</button>';
      }).join('') +
    '</div>' +
    '<div class="field-hint">' + escapeHtml_(t('detail.hint')) + '</div>';

  selectDetailLevelSegment_(panel);

  panel.querySelectorAll('.level-choice-btn').forEach(function (segment) {
    segment.addEventListener('click', function () {
      applyDetailLevel_(parseInt(segment.dataset.level, 10));
      // Le panneau reste ouvert pour encha\xEEner les essais avant un export.
      // On repeint la s\xE9lection en place plut\xF4t que de r\xE9g\xE9n\xE9rer le
      // panneau : r\xE9g\xE9n\xE9rer d\xE9tacherait le bouton cliqu\xE9 du DOM, et le
      // gestionnaire de fermeture global (qui teste panel.contains(cible))
      // refermerait alors le panneau sur ce m\xEAme clic.
      selectDetailLevelSegment_(panel);
    });
  });
}

/** Marque le segment correspondant au niveau courant (aucun si l'affichage est "personnalis\xE9"). */
function selectDetailLevelSegment_(panel) {
  panel.querySelectorAll('.level-choice-btn').forEach(function (segment) {
    var isSelected = parseInt(segment.dataset.level, 10) === currentDetailLevel_;
    segment.classList.toggle('is-selected', isSelected);
    segment.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
  });
}

/**
 * Masque le bouton "D\xE9tail" sur un planning enti\xE8rement plat (rien \xE0
 * replier). Sinon, une pastille chiffr\xE9e rappelle le nombre de niveaux
 * affich\xE9s : l'information compte au moment de pr\xE9parer un export, o\xF9 l'on
 * veut savoir d'un coup d'\u0153il \xE0 quel point la vue est r\xE9sum\xE9e \u2014 et une
 * pastille en coin, contrairement \xE0 un libell\xE9, ne change pas la largeur
 * du bouton (donc ne d\xE9cale pas le reste de la barre d'outils).
 */
function updateDetailLevelButtonState_() {
  var btn = document.getElementById('btnDetailLevel');
  var isCapped = currentDetailLevel_ !== null && currentDetailLevel_ > 0;
  btn.parentElement.style.display = maxTaskLevel_() > 1 ? '' : 'none';
  btn.classList.toggle('active', isCapped);
  var badge = btn.querySelector('.detail-level-badge');
  if (badge) {
    badge.textContent = isCapped ? String(currentDetailLevel_) : '';
    badge.hidden = !isCapped;
    badge.title = isCapped ? detailLevelLabel_(currentDetailLevel_) : '';
  }
}

// Colonnes propos\xE9es dans le panneau "Columns" \u2014 quickAdd (la colonne "+")
// n'y figure pas : elle est structurelle (cr\xE9ation rapide) et d\xE9j\xE0 pilot\xE9e
// par isReadOnly_, pas par une pr\xE9f\xE9rence d'affichage. id/text PEUVENT \xEAtre
// masqu\xE9es : buildGanttColumns_ reporte alors tree:true sur la premi\xE8re
// colonne encore visible, donc l'arbre des t\xE2ches (indentation, triangles
// d'expand/collapse) ne dispara\xEEt jamais compl\xE8tement.
var TOGGLEABLE_COLUMNS_ = [
  { name: 'id', labelKey: 'gantt.colId' },
  { name: 'text', labelKey: 'gantt.colTask' },
  { name: 'actions', labelKey: 'gantt.colActions' },
  { name: 'drift', labelKey: 'drift.colDrift' },
  { name: 'resource', labelKey: 'gantt.colResource' },
  { name: 'tags', labelKey: 'gantt.colTags' },
  { name: 'start_date', labelKey: 'gantt.colStart' },
  { name: 'duration', labelKey: 'gantt.colDays' }
];

/**
 * Panneau "Columns" : \xE0 cocher/d\xE9cocher individuellement, contrairement au
 * bouton "Task List" qui masque tout le panneau de gauche d'un coup \u2014 utile
 * sur un \xE9cran \xE9troit pour ne garder que l'essentiel (voir aussi le panneau
 * "D\xE9tail", m\xEAme patron d'impl\xE9mentation).
 */
function wireColumnsVisibilityEvents_() {
  var btn = document.getElementById('btnColumnsVisibility');
  var panel = document.getElementById('columnsVisibilityPanel');

  btn.addEventListener('click', function (e) {
    e.stopPropagation();
    renderColumnsVisibilityPanel_();
    panel.classList.toggle('open');
  });
  document.addEventListener('click', function (e) {
    if (!panel.contains(e.target) && e.target !== btn) panel.classList.remove('open');
  });

  // hiddenColumns_ n'est volontairement pas remis \xE0 z\xE9ro d'un projet \xE0
  // l'autre (voir sa d\xE9claration) : l'\xE9tat du bouton se calcule donc d\xE8s
  // le c\xE2blage, pas seulement au premier changement.
  updateColumnsVisibilityButtonState_();
}

function renderColumnsVisibilityPanel_() {
  var panel = document.getElementById('columnsVisibilityPanel');
  // Intitul\xE9 indispensable depuis que le bouton est r\xE9duit \xE0 son ic\xF4ne :
  // c'est lui qui dit de quoi ce panneau est le r\xE9glage (m\xEAme patron que
  // le panneau "D\xE9tail").
  panel.innerHTML =
    '<div class="panel-label">' + escapeHtml_(t('columns.panelLabel')) + '</div>' +
    TOGGLEABLE_COLUMNS_.map(function (col) {
      var checked = hiddenColumns_[col.name] ? '' : ' checked';
      return '<label class="dep-option"><input type="checkbox" class="column-visibility-checkbox" value="' + col.name + '"' + checked + '> ' + escapeHtml_(t(col.labelKey)) + '</label>';
    }).join('');

  panel.querySelectorAll('.column-visibility-checkbox').forEach(function (cb) {
    cb.addEventListener('change', function () {
      hiddenColumns_[cb.value] = !cb.checked;
      applyColumnVisibility_();
    });
  });
}

/** Reconstruit gantt.config.columns apr\xE8s un changement dans le panneau "Columns" (voir buildGanttColumns_). */
function applyColumnVisibility_() {
  gantt.config.columns = buildGanttColumns_();
  gantt.render();
  updateColumnsVisibilityButtonState_();
}

/**
 * Allume le bouton "Colonnes" d\xE8s qu'au moins une colonne est masqu\xE9e \u2014
 * m\xEAme r\xF4le que l'\xE9tat actif du bouton "D\xE9tail" : un bouton r\xE9duit \xE0 son
 * ic\xF4ne ne dirait sinon rien du fait que la vue (et donc l'export) est
 * amput\xE9e d'une colonne.
 */
function updateColumnsVisibilityButtonState_() {
  var anyHidden = TOGGLEABLE_COLUMNS_.some(function (col) { return !!hiddenColumns_[col.name]; });
  document.getElementById('btnColumnsVisibility').classList.toggle('active', anyHidden);
}

function toggleArrowsVisible_() {
  linksVisible = !linksVisible;
  document.getElementById('btnToggleArrows').classList.toggle('active', linksVisible);
  document.getElementById('timeline').classList.toggle('gantt-links-hidden', !linksVisible);
}

/**
 * Affiche/masque le contenu de la colonne "Notes" \xE0 c\xF4t\xE9 du nom de chaque
 * t\xE2che sur le planning (voir buildTaskLabel_ / getTaskNoteValue_). Contrai-
 * rement aux liens (masqu\xE9s en CSS), le texte des barres est r\xE9g\xE9n\xE9r\xE9 par
 * les templates DHTMLX : un gantt.render() est n\xE9cessaire pour les rappeler.
 */
function toggleNotesVisible_() {
  notesVisible = !notesVisible;
  document.getElementById('btnToggleNotes').classList.toggle('active', notesVisible);
  gantt.render();
}

/**
 * Affiche/masque le chemin critique (scheduling.computeCriticalPath c\xF4t\xE9
 * serveur \u2014 voir gantt.templates.task_class/link_class pour les classes CSS
 * appliqu\xE9es aux t\xE2ches et aux fl\xE8ches de d\xE9pendance). Recalcul\xE9 \xE0 chaque
 * activation plut\xF4t que mis en cache c\xF4t\xE9 client : le planning a pu changer
 * depuis la derni\xE8re fois, et le calcul est bon march\xE9 (fait d\xE9j\xE0 partie de
 * ce que getProjectData charge en m\xE9moire).
 */
function toggleCriticalPathVisible_() {
  criticalPathVisible = !criticalPathVisible;
  var btn = document.getElementById('btnToggleCriticalPath');
  btn.classList.toggle('active', criticalPathVisible);

  if (!criticalPathVisible) {
    gantt.render();
    return;
  }

  btn.disabled = true;
  google.script.run
    .withSuccessHandler(function (res) {
      btn.disabled = false;
      criticalTaskIds_ = {};
      (res.criticalTaskIds || []).forEach(function (id) { criticalTaskIds_[id] = true; });
      criticalLinkKeys_ = {};
      (res.criticalLinks || []).forEach(function (link) { criticalLinkKeys_[link.source + '|' + link.target] = true; });
      gantt.render();
    })
    .withFailureHandler(function (err) {
      btn.disabled = false;
      criticalPathVisible = false;
      btn.classList.remove('active');
      showToast_(t('toast.criticalPathFailed') + errorMessage_(err), 'error');
    })
    .getCriticalPath();
}

/**
 * Affiche/masque tout le panneau de gauche (colonnes Task/Resource/Start/
 * Days d\xE9finies dans gantt.config.columns) pour lib\xE9rer toute la largeur
 * au profit du planning \u2014 option native DHTMLX (config.show_grid), pas
 * besoin de reconstruire un panneau maison.
 */
function toggleGridVisible_() {
  gridVisible = !gridVisible;
  document.getElementById('btnToggleGrid').classList.toggle('active', gridVisible);
  gantt.config.show_grid = gridVisible;
  gantt.render();
}

// ----------------------------------------------------------------------
// Modale de cr\xE9ation / \xE9dition de t\xE2che
// ----------------------------------------------------------------------
function wireModalEvents_() {
  document.getElementById('modalClose').addEventListener('click', closeTaskModal_);
  document.getElementById('modalCancel').addEventListener('click', closeTaskModal_);
  // Volontairement PAS de fermeture au clic sur l'overlay : un clic
  // accidentel en dehors de la modale fermait toute la saisie en cours
  // sans confirmation. On ne ferme plus que via "Annuler"/"X"/Enregistrer.
  document.getElementById('taskForm').addEventListener('submit', handleFormSubmit_);
  document.getElementById('btnDeleteTask').addEventListener('click', handleDeleteClick_);
}

/**
 * \xC9chap ferme la modale/l'\xE9cran actuellement ouvert \u2014 utile notamment sur
 * l'\xE9cran de configuration, dont la bo\xEEte peut d\xE9passer la hauteur de
 * l'\xE9cran (voir .config-box, overflow-y) et rendre le bouton "Annuler"
 * moins imm\xE9diatement visible. Ne ferme pas l'\xE9cran de configuration s'il
 * n'est pas annulable (premier r\xE9glage obligatoire d'un projet).
 */
function wireEscapeKey_() {
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (document.getElementById('modalOverlay').classList.contains('open')) {
      closeTaskModal_();
    } else if (document.getElementById('exportOverlay').classList.contains('open')) {
      closeExportModal_();
    } else if (document.getElementById('taskActionsOverlay').classList.contains('open')) {
      closeTaskActions_();
    } else if (document.getElementById('driftOverlay').classList.contains('open')) {
      document.getElementById('driftOverlay').classList.remove('open');
    } else if (document.getElementById('versionsOverlay').classList.contains('open')) {
      document.getElementById('versionsOverlay').classList.remove('open');
    } else if (!document.getElementById('adminPage').hidden &&
               document.getElementById('btnAdminBack').style.display !== 'none') {
      hideAdminPage_();
    }
  });
}

/**
 * @param {Object=} task T\xE2che \xE0 \xE9diter, ou omis pour une cr\xE9ation.
 * @param {Object=} presetDefaults Valeurs pr\xE9-remplies pour une cr\xE9ation
 *   (ex: { parent } depuis le "+" de la colonne quickAdd \u2014 voir
 *   wireQuickAddButton_). Ignor\xE9 si \`task\` est fourni.
 */
function openTaskModal_(task, presetDefaults) {
  if (isReadOnly_ && !task) return; // pas de cr\xE9ation en lecture seule (le bouton est d\xE9j\xE0 masqu\xE9, garde-fou)
  var isNew = !task;
  // Nomm\xE9e \`tk\` (pas \`t\`) : \`t\` est la fonction globale de traduction (voir
  // bloc i18n en t\xEAte de fichier) \u2014 un nom de variable local \`t\` la
  // masquerait pour tout le reste de cette fonction.
  var tk = task
    ? Object.assign({}, task, { dependencies: (task.dependencies || []).slice(), tags: (task.tags || []).slice(), extra: Object.assign({}, task.extra) })
    : Object.assign({
        id: '', name: '', start: toIsoDate_(new Date()), end: toIsoDate_(addDays_(new Date(), 1)),
        progress: 0, dependencies: [], resource: '', tags: [], color: '', parent: '', locked: false, conflict: false, extra: {}
      }, presetDefaults || {});

  document.getElementById('modalTitle').textContent = isReadOnly_ ? t('modal.detailsTitle') : (isNew ? t('modal.newTitle') : t('modal.editTitle'));
  var form = document.getElementById('taskForm');
  form.innerHTML = buildFormFieldsHtml_(currentSchema, tk);
  form.dataset.taskId = tk.id;
  document.getElementById('btnDeleteTask').style.display = (isNew || isReadOnly_) ? 'none' : 'inline-flex';
  document.getElementById('btnSaveTask').style.display = isReadOnly_ ? 'none' : '';
  wireColorPicker_(form);
  wireResourcePicker_(form);
  wireTagsPicker_(form);
  wireDurationSync_(form);

  // Lecture seule : verrouille tout le formulaire d'un coup plut\xF4t que de
  // propager un flag \xE0 chaque champ un par un \u2014 plus simple, et couvre
  // aussi les champs personnalis\xE9s g\xE9n\xE9r\xE9s dynamiquement.
  if (isReadOnly_) {
    form.querySelectorAll('input, select, textarea, button').forEach(function (el) { el.disabled = true; });
  }

  document.getElementById('modalOverlay').classList.add('open');
  document.getElementById('inputName').focus();
}

function closeTaskModal_() {
  document.getElementById('modalOverlay').classList.remove('open');
}

/**
 * Construit dynamiquement les champs du formulaire \xE0 partir du sch\xE9ma
 * d\xE9tect\xE9 c\xF4t\xE9 serveur : seuls les champs correspondant \xE0 une colonne
 * r\xE9ellement pr\xE9sente dans la feuille sont affich\xE9s, et toute colonne
 * "personnalis\xE9e" (extra) g\xE9n\xE8re automatiquement un champ texte.
 */
// \`tk\` (pas \`t\`) : \`t\` est la fonction globale de traduction (voir bloc i18n
// en t\xEAte de fichier) \u2014 un param\xE8tre local \`t\` la masquerait pour toute
// cette fonction, qui a justement besoin d'appeler t() partout.
function buildFormFieldsHtml_(schema, tk) {
  // Champs regroup\xE9s en sections repliables (<details>) pour \xE9viter de
  // scroller dans la modale : voir section_().
  var html = '';
  var secAssign = '', secLinks = '', secNotes = '', secCustom = '';

  html += field_(t('field.name'), '<input type="text" id="inputName" name="name" value="' + attr_(tk.name) + '" required>');

  // Une t\xE2che ayant d\xE9j\xE0 des sous-t\xE2ches est "sommaire" : ses dates et son
  // avancement sont d\xE9riv\xE9s de ses enfants (voir recomputeParentRollups_
  // c\xF4t\xE9 serveur) et seraient de toute fa\xE7on \xE9cras\xE9s \xE0 l'enregistrement \u2014
  // les champs restent visibles pour information, mais non \xE9ditables.
  var isSummary = !!(tk.id && taskHasChildren_(tk.id));
  var lockedAttr = isSummary ? ' disabled title="' + attr_(t('hint.summaryFieldsDisabled')) + '"' : '';

  html += '<div class="form-row">' +
            field_(t('field.startDate'), '<input type="date" id="inputStart" name="start" value="' + attr_(tk.start) + '" required' + lockedAttr + '>', true) +
            field_(t('field.endDate'), '<input type="date" id="inputEnd" name="end" value="' + attr_(tk.end) + '" required' + lockedAttr + '>', true) +
            field_(t('field.duration'), '<input type="number" id="inputDuration" min="0" step="1" value="' + attr_(daysBetween_(tk.start, tk.end)) + '"' + lockedAttr + '>', true) +
          '</div>';
  if (isSummary) {
    html += '<div class="field-hint">' + escapeHtml_(t('hint.summaryTask')) + '</div>';
  }

  if (schema.map.locked) {
    // Une t\xE2che verrouill\xE9e n'est jamais d\xE9plac\xE9e par la cascade de
    // d\xE9pendances (voir cascadeSchedule_ c\xF4t\xE9 serveur) \u2014 utile pour une
    // \xE9ch\xE9ance externe fixe. Si une d\xE9pendance la viole malgr\xE9 tout, le
    // conflit est signal\xE9 ici plut\xF4t qu'ignor\xE9 en silence (voir
    // computeLockConflicts_/tk.conflict).
    html += field_(
      t('field.locked'),
      '<label class="dep-option"><input type="checkbox" id="inputLocked" name="locked"' + (tk.locked ? ' checked' : '') + (isSummary ? ' disabled' : '') + '> ' + escapeHtml_(t('field.lockedCheckbox')) + '</label>' +
      (tk.conflict ? '<div class="field-hint field-hint-warning">' + iconSvg_('alertTriangle') + ' ' + escapeHtml_(t('hint.conflict')) + '</div>' : '')
    );
  }

  if (schema.map.progress) {
    html += field_(t('field.progress'), '<input type="number" id="inputProgress" name="progress" min="0" max="100" step="5" value="' + attr_(tk.progress || 0) + '"' + lockedAttr + '>');
  }
  if (schema.map.resource) {
    secAssign += field_(t('field.resource'), buildResourcePickerHtml_(tk.resource));
  }
  if (schema.map.tags) {
    secAssign += field_(t('field.tags'), buildTagsPickerHtml_(tk.tags));
  }
  if (schema.map.color) {
    secAssign += field_(t('field.color'), buildColorPickerHtml_(tk.color));
  }

  if (schema.map.dependencies) {
    var others = Object.keys(currentTasksById)
      .map(function (id) { return currentTasksById[id]; })
      .filter(function (o) { return o.id !== tk.id; });

    // Une t\xE2che sommaire ne peut pas d\xE9pendre directement d'une autre t\xE2che
    // (voir addDependency/updateTask dans DataService.gs) : ses dates sont
    // exclusivement d\xE9riv\xE9es de ses enfants. On d\xE9sactive les cases plut\xF4t
    // que de laisser l'utilisateur cocher quelque chose qui \xE9chouera au
    // Save \u2014 les cases d\xE9j\xE0 coch\xE9es (donn\xE9es ant\xE9rieures) restent visibles.
    var depsDisabledAttr = isSummary ? ' disabled' : '';
    var options = others.map(function (o) {
      var checked = tk.dependencies.indexOf(o.id) !== -1 ? ' checked' : '';
      return '<label class="dep-option"><input type="checkbox" value="' + attr_(o.id) + '"' + checked + depsDisabledAttr + '> ' +
             escapeHtml_(o.id) + ' \u2014 ' + escapeHtml_(o.name) + '</label>';
    }).join('');

    secLinks += field_(
      t('field.dependencies'),
      '<div id="dependenciesBox" class="dep-box">' + (options || '<em>' + escapeHtml_(t('hint.noOtherTasks')) + '</em>') + '</div>' +
      (isSummary ? '<div class="field-hint">' + escapeHtml_(t('hint.summaryDependencies')) + '</div>' : '')
    );
  }

  if (schema.map.parent) {
    var parentCandidates = Object.keys(currentTasksById)
      .map(function (id) { return currentTasksById[id]; })
      .filter(function (o) { return o.id !== tk.id && !isDescendantOfTask_(o.id, tk.id); });

    var parentOptionsHtml = '<option value="">' + escapeHtml_(t('field.parentNone')) + '</option>' + parentCandidates.map(function (o) {
      var selected = tk.parent === o.id ? ' selected' : '';
      return '<option value="' + attr_(o.id) + '"' + selected + '>' + escapeHtml_(o.id) + ' \u2014 ' + escapeHtml_(o.name) + '</option>';
    }).join('');

    secLinks += field_(
      t('field.parentTask'),
      '<select id="inputParent">' + parentOptionsHtml + '</select>' +
      '<div class="field-hint">' + escapeHtml_(t('hint.parentTask')) + '</div>'
    );
  }

  var notesHeader = findNotesHeader_(schema);
  (schema.extra || []).forEach(function (col) {
    var val = tk.extra && tk.extra[col.header] !== undefined ? tk.extra[col.header] : '';
    // La colonne "Notes" (voir NOTES_HEADER_SYNONYMS) re\xE7oit un textarea plus
    // spacieux plut\xF4t qu'un simple champ texte : c'est le seul champ
    // personnalis\xE9 destin\xE9 \xE0 du texte libre potentiellement long.
    var inputHtml = col.header === notesHeader
      ? '<textarea class="extra-field" data-header="' + attr_(col.header) + '" rows="4">' + escapeHtml_(val) + '</textarea>'
      : '<input type="text" class="extra-field" data-header="' + attr_(col.header) + '" value="' + attr_(val) + '">';
    if (col.header === notesHeader) secNotes += field_(escapeHtml_(col.header), inputHtml);
    else secCustom += field_(escapeHtml_(col.header), inputHtml);
  });

  // G\xE9n\xE9ral et Notes ouverts par d\xE9faut (nom/dates et description sont les
  // champs les plus \xE9dit\xE9s) ; le reste est repli\xE9.
  var out = section_(t('section.general'), html, true);
  // Actions de backlog reli\xE9es (D-026), en lecture seule : ouverte s'il y en a.
  var linkedActions = tk.id ? (taskActions_[tk.id] || []) : [];
  if (tk.id && hasTaskActions_()) {
    out += section_(t('section.actions', { n: linkedActions.length }), taskActionsListHtml_(linkedActions), linkedActions.length > 0);
  }
  if (secAssign) out += section_(t('section.assignment'), secAssign, false);
  if (secLinks) out += section_(t('section.links'), secLinks, false);
  if (secNotes) out += section_(t('section.notes'), secNotes, true);
  if (secCustom) out += section_(t('section.custom'), secCustom, false);
  return out;
}

/** Section repliable de la modale de t\xE2che (accord\xE9on natif <details>/<summary>). */
function section_(title, bodyHtml, open) {
  return '<details class="form-section"' + (open ? ' open' : '') + '><summary>' + escapeHtml_(title) + '</summary>' +
         '<div class="form-section-body">' + bodyHtml + '</div></details>';
}

function field_(label, inputHtml, half) {
  return '<div class="form-field' + (half ? ' half' : '') + '"><label>' + label + '</label>' + inputHtml + '</div>';
}

/** D\xE9coupe une liste s\xE9par\xE9e par des virgules ("Alice, Bob") en tableau ['Alice','Bob'] \u2014 Resource et Tags partagent le m\xEAme format de cellule. */
function splitCommaList_(str) {
  return String(str || '').split(',')
    .map(function (s) { return s.trim(); })
    .filter(function (s) { return s !== ''; });
}

/**
 * S\xE9lecteur de ressource(s) assign\xE9e(s) \xE0 la t\xE2che : une case \xE0 cocher
 * par ressource connue (lue depuis l'onglet "Resources", voir
 * getResourcesList_ c\xF4t\xE9 serveur), pour permettre 1 \xE0 n ressources par
 * t\xE2che. Si aucun onglet "Resources" n'a \xE9t\xE9 trouv\xE9, retombe sur un
 * simple champ texte libre plut\xF4t que d'imposer une liste vide.
 */
function buildResourcePickerHtml_(currentValue) {
  if (!currentResourcesList.length) {
    return '<input type="text" id="inputResource" name="resource" value="' + attr_(currentValue) + '">';
  }

  var selected = splitCommaList_(currentValue);
  var options = currentResourcesList.map(function (name) {
    var checked = selected.indexOf(name) !== -1 ? ' checked' : '';
    return '<label class="dep-option"><input type="checkbox" class="resource-checkbox" value="' + attr_(name) + '"' + checked + '> ' + escapeHtml_(name) + '</label>';
  }).join('');

  return '<div class="dep-box">' + options + '</div>' +
         '<input type="hidden" id="inputResource" value="' + attr_(currentValue) + '">';
}

var DEFAULT_TAG_COLOR_ = '#eef1f5';

/** Couleur enregistr\xE9e pour ce tag (onglet "Tags", voir currentTagsList_) \u2014 gris neutre si le tag n'a pas encore de couleur assign\xE9e. */
function tagColor_(name) {
  var key = String(name || '').toLowerCase();
  for (var i = 0; i < currentTagsList_.length; i++) {
    if (currentTagsList_[i].name.toLowerCase() === key) return currentTagsList_[i].color || DEFAULT_TAG_COLOR_;
  }
  return DEFAULT_TAG_COLOR_;
}

/** Noir ou blanc selon la luminance per\xE7ue du fond \u2014 garde le texte de l'\xE9tiquette lisible quelle que soit la couleur choisie. */
function tagTextColor_(hexColor) {
  var hex = String(hexColor || '').replace('#', '');
  if (hex.length !== 6) return '#1f2937';
  var r = parseInt(hex.substring(0, 2), 16);
  var g = parseInt(hex.substring(2, 4), 16);
  var b = parseInt(hex.substring(4, 6), 16);
  var luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6 ? '#1f2937' : '#ffffff';
}

/** \xC9tiquette color\xE9e d'un tag (grille Gantt, aper\xE7u de la modale) \u2014 voir .tag-chip dans styles.css. */
function tagChipHtml_(name) {
  var color = tagColor_(name);
  return '<span class="tag-chip" style="background:' + attr_(color) + ';color:' + attr_(tagTextColor_(color)) + ';">' +
    escapeHtml_(name) + '</span>';
}

/** Tags d\xE9j\xE0 utilis\xE9s sur au moins une t\xE2che du projet courant, tri\xE9s \u2014 sert de base au panneau "Filtrer par tag" (filtrer sur un tag inutilis\xE9 ne donnerait jamais de r\xE9sultat). */
function computeKnownTags_() {
  var seen = {};
  var tags = [];
  Object.keys(currentTasksById).forEach(function (id) {
    (currentTasksById[id].tags || []).forEach(function (tag) {
      var key = tag.toLowerCase();
      if (!seen[key]) { seen[key] = true; tags.push(tag); }
    });
  });
  return tags.sort(function (a, b) { return a.localeCompare(b); });
}

/**
 * Tags propos\xE9s en suggestion dans le champ de la modale de t\xE2che : le
 * registre "Tags" (currentTagsList_, aliment\xE9 par l'\xE9cran d'administration
 * et par ensureTagsRegistered c\xF4t\xE9 serveur) compl\xE9t\xE9 par computeKnownTags_
 * en garde-fou. Sans currentTagsList_, un tag cr\xE9\xE9 depuis l'\xE9cran "Tags"
 * mais pas encore pos\xE9 sur une t\xE2che n'apparaissait jamais dans la liste
 * (issue #102) \u2014 seuls les tags d\xE9j\xE0 pr\xE9sents sur une t\xE2che charg\xE9e
 * ressortaient de computeKnownTags_.
 */
function computeTagSuggestions_() {
  var seen = {};
  var tags = [];
  currentTagsList_.forEach(function (tagDef) {
    var key = tagDef.name.toLowerCase();
    if (!seen[key]) { seen[key] = true; tags.push(tagDef.name); }
  });
  computeKnownTags_().forEach(function (tag) {
    var key = tag.toLowerCase();
    if (!seen[key]) { seen[key] = true; tags.push(tag); }
  });
  return tags.sort(function (a, b) { return a.localeCompare(b); });
}

/**
 * S\xE9lecteur de tags : une case \xE0 cocher par tag existant (registre "Tags"
 * + tags d\xE9j\xE0 pos\xE9s ailleurs dans le projet, voir computeTagSuggestions_),
 * \xE0 la mani\xE8re de buildResourcePickerHtml_ \u2014 un vrai menu listant tous les
 * tags existants (issue #104), plut\xF4t qu'un champ texte dont
 * l'autocompl\xE9tion <datalist> ne se d\xE9clenchait qu'apr\xE8s une virgule et
 * n'affichait donc jamais la liste compl\xE8te. Un champ texte libre en
 * compl\xE9ment permet de cr\xE9er un nouveau tag \xE0 la vol\xE9e (issue #91), coch\xE9
 * automatiquement dans la liste une fois ajout\xE9.
 */
function buildTagsPickerHtml_(currentTags) {
  var selected = currentTags || [];
  var suggestions = computeTagSuggestions_();
  var seen = {};
  suggestions.forEach(function (tag) { seen[tag.toLowerCase()] = true; });
  selected.forEach(function (tag) {
    if (!seen[tag.toLowerCase()]) { seen[tag.toLowerCase()] = true; suggestions.push(tag); }
  });
  suggestions.sort(function (a, b) { return a.localeCompare(b); });

  var selectedKeys = {};
  selected.forEach(function (tag) { selectedKeys[tag.toLowerCase()] = true; });

  var options = suggestions.map(function (tag) {
    var checked = selectedKeys[tag.toLowerCase()] ? ' checked' : '';
    return '<label class="dep-option"><input type="checkbox" class="tag-checkbox" value="' + attr_(tag) + '"' + checked + '> ' + tagChipHtml_(tag) + '</label>';
  }).join('');

  return '<div class="dep-box" id="tagsCheckboxBox">' + options + '</div>' +
         '<input type="text" id="inputNewTag" placeholder="' + attr_(t('field.tagsPlaceholder')) + '">' +
         '<input type="hidden" id="inputTags" name="tags" value="' + attr_(selected.join(', ')) + '">' +
         '<div id="tagsChipPreview" class="tags-chip-preview">' + selected.map(tagChipHtml_).join('') + '</div>' +
         '<div class="field-hint">' + escapeHtml_(t('hint.tags')) + '</div>';
}

/**
 * C\xE2ble le s\xE9lecteur de tags (buildTagsPickerHtml_) : chaque case coch\xE9e/
 * d\xE9coch\xE9e met \xE0 jour le champ cach\xE9 #inputTags (lu par handleFormSubmit_
 * comme les autres champs) et l'aper\xE7u #tagsChipPreview, qui garde sa
 * couleur si le tag est d\xE9j\xE0 connu (currentTagsList_), sinon la couleur
 * par d\xE9faut jusqu'\xE0 l'enregistrement (auto-assign\xE9e c\xF4t\xE9 serveur, voir
 * ensureTagsRegistered).
 *
 * #inputNewTag permet de cr\xE9er un tag \xE0 la vol\xE9e (issue #91) : Entr\xE9e ou
 * perte de focus l'ajoute \u2014 coch\xE9 \u2014 \xE0 la liste de cases existante si le
 * nom correspond d\xE9j\xE0 \xE0 un tag connu (comparaison insensible \xE0 la casse),
 * sinon une nouvelle case est ajout\xE9e dynamiquement au #tagsCheckboxBox.
 */
function wireTagsPicker_(form) {
  var input = form.querySelector('#inputTags');
  var preview = form.querySelector('#tagsChipPreview');
  var box = form.querySelector('#tagsCheckboxBox');
  var newTagInput = form.querySelector('#inputNewTag');
  if (!input || !preview) return;

  function checkboxes() {
    return box ? box.querySelectorAll('.tag-checkbox') : [];
  }

  function findCheckbox(name) {
    var key = name.toLowerCase();
    var cbs = checkboxes();
    for (var i = 0; i < cbs.length; i++) {
      if (cbs[i].value.toLowerCase() === key) return cbs[i];
    }
    return null;
  }

  function commit() {
    var tags = [];
    checkboxes().forEach(function (cb) { if (cb.checked) tags.push(cb.value); });
    input.value = tags.join(', ');
    preview.innerHTML = tags.map(tagChipHtml_).join('');
  }

  checkboxes().forEach(function (cb) { cb.addEventListener('change', commit); });

  function addNewTag() {
    var name = newTagInput.value.trim();
    if (!name) return;
    newTagInput.value = '';
    var existing = findCheckbox(name);
    if (existing) {
      existing.checked = true;
    } else if (box) {
      box.insertAdjacentHTML('beforeend', '<label class="dep-option"><input type="checkbox" class="tag-checkbox" value="' + attr_(name) + '" checked> ' + tagChipHtml_(name) + '</label>');
      var added = findCheckbox(name);
      if (added) added.addEventListener('change', commit);
    }
    commit();
  }

  if (newTagInput) {
    newTagInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); addNewTag(); }
    });
    newTagInput.addEventListener('blur', addNewTag);
  }
}

/**
 * Synchronise Start/End/Duration dans le formulaire : modifier l'un des
 * trois recalcule automatiquement un des deux autres. La dur\xE9e n'est
 * qu'un champ de confort c\xF4t\xE9 client \u2014 elle n'est jamais envoy\xE9e au
 * serveur (voir handleFormSubmit_) ; "end - start" reste la seule source
 * de v\xE9rit\xE9, comme partout ailleurs dans l'app (cascadeSchedule_ c\xF4t\xE9
 * serveur calcule et pr\xE9serve la dur\xE9e de la m\xEAme fa\xE7on).
 */
function wireDurationSync_(form) {
  var start = form.querySelector('#inputStart');
  var end = form.querySelector('#inputEnd');
  var duration = form.querySelector('#inputDuration');
  if (!start || !end || !duration) return;

  start.addEventListener('change', function () {
    if (!start.value) return;
    if (duration.value !== '') {
      end.value = toIsoDate_(addDays_(isoToDateObj_(start.value), Number(duration.value) || 0));
    } else if (end.value) {
      duration.value = Math.max(0, daysBetween_(start.value, end.value));
    }
  });

  end.addEventListener('change', function () {
    if (!start.value || !end.value) return;
    duration.value = Math.max(0, daysBetween_(start.value, end.value));
  });

  duration.addEventListener('change', function () {
    if (!start.value || duration.value === '') return;
    var days = Math.max(0, Number(duration.value) || 0);
    duration.value = days;
    end.value = toIsoDate_(addDays_(isoToDateObj_(start.value), days));
  });
}

/** C\xE2ble les cases \xE0 cocher du s\xE9lecteur de ressources pour synchroniser le champ cach\xE9 #inputResource. */
function wireResourcePicker_(form) {
  var hidden = form.querySelector('#inputResource');
  var checkboxes = form.querySelectorAll('.resource-checkbox');
  if (!hidden || !checkboxes.length) return; // pas de liste "Resources" : champ texte libre, rien \xE0 c\xE2bler

  function sync() {
    var values = [];
    checkboxes.forEach(function (cb) { if (cb.checked) values.push(cb.value); });
    hidden.value = values.join(', ');
  }
  checkboxes.forEach(function (cb) { cb.addEventListener('change', sync); });
}

/** Palette de couleurs pr\xE9d\xE9finies + option personnalis\xE9e (voir wireColorPicker_). */
function buildColorPickerHtml_(currentColor) {
  var isPreset = COLOR_PRESETS.indexOf(currentColor) !== -1;
  var swatches = COLOR_PRESETS.map(function (c) {
    var selected = currentColor === c ? ' selected' : '';
    return '<button type="button" class="color-swatch' + selected + '" data-color="' + c + '" style="background:' + c + ';" title="' + c + '"></button>';
  }).join('');

  var customIsSelected = !!currentColor && !isPreset;
  var customStyle = customIsSelected ? ' style="background:' + attr_(currentColor) + ';"' : '';

  return '<div class="color-picker" id="colorPicker">' +
           swatches +
           '<button type="button" class="color-swatch color-swatch-custom' + (customIsSelected ? ' selected' : '') + '" id="colorCustomSwatch" title="' + attr_(t('color.custom')) + '"' + customStyle + '>' +
             (customIsSelected ? '' : '+') +
           '</button>' +
           '<input type="color" id="colorCustomInput" class="color-custom-input" tabindex="-1" value="' + attr_(currentColor || '#4f8cff') + '">' +
         '</div>' +
         '<input type="hidden" id="inputColor" value="' + attr_(currentColor || '') + '">';
}

/** C\xE2ble les interactions du s\xE9lecteur de couleur ins\xE9r\xE9 par buildColorPickerHtml_. */
function wireColorPicker_(form) {
  var picker = form.querySelector('#colorPicker');
  if (!picker) return;
  var hidden = form.querySelector('#inputColor');
  var customInput = form.querySelector('#colorCustomInput');
  var customBtn = form.querySelector('#colorCustomSwatch');

  picker.querySelectorAll('.color-swatch:not(.color-swatch-custom)').forEach(function (btn) {
    btn.addEventListener('click', function () {
      picker.querySelectorAll('.color-swatch').forEach(function (b) { b.classList.remove('selected'); });
      btn.classList.add('selected');
      hidden.value = btn.dataset.color;
      customBtn.style.background = '';
      customBtn.textContent = '+';
    });
  });

  customBtn.addEventListener('click', function () { customInput.click(); });
  customInput.addEventListener('input', function () {
    picker.querySelectorAll('.color-swatch').forEach(function (b) { b.classList.remove('selected'); });
    customBtn.classList.add('selected');
    customBtn.style.background = customInput.value;
    customBtn.textContent = '';
    hidden.value = customInput.value;
  });
}

function handleFormSubmit_(e) {
  e.preventDefault();
  if (isReadOnly_) return; // garde-fou : le bouton Save est d\xE9j\xE0 masqu\xE9/d\xE9sactiv\xE9 en lecture seule
  var form = e.target;
  var id = form.dataset.taskId || '';

  var extra = {};
  form.querySelectorAll('.extra-field').forEach(function (el) { extra[el.dataset.header] = el.value; });

  var dependencies = [];
  form.querySelectorAll('#dependenciesBox input[type="checkbox"]:checked').forEach(function (el) {
    dependencies.push(el.value);
  });

  var byId = function (elId) { return document.getElementById(elId); };
  var payload = {
    id: id,
    name: byId('inputName').value,
    start: byId('inputStart').value,
    end: byId('inputEnd').value,
    progress: byId('inputProgress') ? Number(byId('inputProgress').value) : 0,
    resource: byId('inputResource') ? byId('inputResource').value : '',
    tags: byId('inputTags') ? splitCommaList_(byId('inputTags').value) : [],
    color: byId('inputColor') ? byId('inputColor').value : '',
    parent: byId('inputParent') ? byId('inputParent').value : '',
    locked: byId('inputLocked') ? byId('inputLocked').checked : false,
    dependencies: dependencies,
    extra: extra
  };

  if (payload.end < payload.start) {
    showToast_(t('toast.endBeforeStart'), 'error');
    return;
  }

  saveTaskOptimistic_(payload, !id);
}

/**
 * Cr\xE9er/modifier passent par notre modale (pas d'interaction directe sur
 * le Gantt) : on peut se permettre une reconstruction compl\xE8te de la vue
 * apr\xE8s chaque changement (renderGanttFromState_), plus simple et plus
 * s\xFBre qu'un correctif incr\xE9mental \u2014 la hi\xE9rarchie peut changer (une
 * t\xE2che d\xE9plac\xE9e vers un nouveau parent), ce qui se g\xE8re naturellement
 * lors d'une reconstruction compl\xE8te.
 */
function saveTaskOptimistic_(payload, isNew) {
  closeTaskModal_();
  setSaveStatus_('saving');

  if (isNew) {
    var tempId = '__temp_' + Date.now();
    var optimisticTask = Object.assign({ dependencies: payload.dependencies || [] }, payload, { id: tempId, _order: Object.keys(currentTasksById).length });
    currentTasksById[tempId] = optimisticTask;
    renderGanttFromState_();

    google.script.run
      .withSuccessHandler(function (created) {
        delete currentTasksById[tempId];
        created._order = optimisticTask._order;
        currentTasksById[created.id] = created;
        renderGanttFromState_();
        applyCascadedUpdates_(created.cascaded);
        applyConflictUpdates_(created.conflicts);
        setSaveStatus_('saved');
      })
      .withFailureHandler(function (err) {
        delete currentTasksById[tempId];
        renderGanttFromState_();
        setSaveStatus_('error');
        showToast_(t('toast.createFailed') + errorMessage_(err), 'error');
      })
      .createTask(payload);
  } else {
    var previous = Object.assign({}, currentTasksById[payload.id]);
    var optimistic = Object.assign({}, previous, payload);
    currentTasksById[payload.id] = optimistic;
    renderGanttFromState_();

    google.script.run
      .withSuccessHandler(function (updated) {
        updated._order = previous._order;
        currentTasksById[updated.id] = updated;
        renderGanttFromState_();
        applyCascadedUpdates_(updated.cascaded);
        applyConflictUpdates_(updated.conflicts);
        setSaveStatus_('saved');
      })
      .withFailureHandler(function (err) {
        currentTasksById[previous.id] = previous;
        renderGanttFromState_();
        setSaveStatus_('error');
        showToast_(t('toast.updateFailed') + errorMessage_(err), 'error');
      })
      .updateTask(payload);
  }
}

function handleDeleteClick_() {
  var id = document.getElementById('taskForm').dataset.taskId;
  if (id) deleteTaskWithConfirm_(id);
}

/** Suppression depuis la modale, la corbeille de la grille ou la touche Suppr. */
function deleteTaskWithConfirm_(id) {
  if (isReadOnly_) return; // garde-fou : boutons masqu\xE9s et touche ignor\xE9e en lecture seule
  if (!id || !currentTasksById[id]) return;

  // La suppression est en cascade c\xF4t\xE9 serveur (sous-t\xE2ches, r\xE9cursivement
  // \u2014 voir deleteTask dans DataService.gs) : on pr\xE9vient l'utilisateur et
  // on retire tout de suite tout le sous-arbre optimiste, pas seulement
  // la t\xE2che cliqu\xE9e.
  var idsToDelete = collectDescendantIdsClient_(id);
  var message = idsToDelete.length > 1
    ? t('toast.deleteConfirmMulti', { n: idsToDelete.length - 1 })
    : t('toast.deleteConfirmSingle');
  if (!confirm(message)) return;

  closeTaskModal_();
  var backup = {};
  idsToDelete.forEach(function (deleteId) {
    backup[deleteId] = currentTasksById[deleteId];
    delete currentTasksById[deleteId];
  });
  renderGanttFromState_();
  setSaveStatus_('saving');

  google.script.run
    .withSuccessHandler(function (result) {
      applyCascadedUpdates_(result && result.cascaded); // rollup de l'ancien parent, s'il y en avait un
      applyConflictUpdates_(result && result.conflicts);
      setSaveStatus_('saved');
    })
    .withFailureHandler(function (err) {
      Object.keys(backup).forEach(function (deleteId) { currentTasksById[deleteId] = backup[deleteId]; });
      renderGanttFromState_();
      setSaveStatus_('error');
      showToast_(t('toast.deleteFailed') + errorMessage_(err), 'error');
    })
    .deleteTask(id);
}

// ----------------------------------------------------------------------
// Barre d'outils
// ----------------------------------------------------------------------
function wireToolbarEvents_() {
  // Mode lecture seule : pas de cr\xE9ation de t\xE2che, pas de changement de
  // feuille source (action "admin" qui affecterait tout le monde) \u2014 le
  // reste (recherche, zoom, notes, export, niveau de d\xE9tail...) reste
  // utilisable,
  // ce sont de pures vues, sans \xE9criture. isReadOnly_ est relu au clic
  // (pas seulement ici, au c\xE2blage) car son statut peut changer apr\xE8s un
  // changement de projet (voir applyReadOnlyMode_/onProjectReady_).
  document.getElementById('btnNewTask').addEventListener('click', function () {
    if (!isReadOnly_) openTaskModal_(null);
  });
  applyReadOnlyMode_();
  document.getElementById('btnToggleArrows').addEventListener('click', toggleArrowsVisible_);
  document.getElementById('btnToggleNotes').addEventListener('click', toggleNotesVisible_);
  document.getElementById('btnToggleCriticalPath').addEventListener('click', toggleCriticalPathVisible_);
  document.getElementById('btnToggleGrid').addEventListener('click', toggleGridVisible_);
  document.getElementById('btnZoomIn').addEventListener('click', function () { changeZoom_(-1); });
  document.getElementById('btnZoomOut').addEventListener('click', function () { changeZoom_(1); });
  document.getElementById('btnToday').addEventListener('click', function () {
    refreshTodayMarker_();
    gantt.showDate(new Date());
  });
  document.getElementById('btnRefresh').addEventListener('click', function () { loadProjectData_(true); });
  document.getElementById('btnExportPng').addEventListener('click', openExportModal_);
  wireSearchInput_();
  wireTagFilterEvents_();
  wireDetailLevelEvents_();
  wireColumnsVisibilityEvents_();
  wireExportModalEvents_();
  wireTaskActionsEvents_();
  wireVersionsEvents_();
}

/**
 * Applique le profil courant : admin/editor peuvent \xE9diter le Gantt, seul
 * admin ouvre l'administration, viewer reste strictement en lecture seule.
 */
function applyReadOnlyMode_() {
  gantt.config.readonly = isReadOnly_;
  document.getElementById('btnNewTask').style.display = isReadOnly_ ? 'none' : '';
  document.getElementById('btnSwitchProject').style.display = (canAdminister_ && currentProjectInfo) ? '' : 'none';
  gantt.config.columns = buildGanttColumns_();
  gantt.render();
}

// ----------------------------------------------------------------------
// Export du planning en image PNG (voir btnExportPng) : capture 100% c\xF4t\xE9
// navigateur (html2canvas), rien n'est envoy\xE9 \xE0 un service tiers \u2014 \xE0 la
// diff\xE9rence de l'API d'export cloud native de DHTMLX. L'utilisateur choisit
// une plage de dates ind\xE9pendante du zoom/d\xE9filement courant \xE0 l'\xE9cran (le
// niveau de zoom affich\xE9 n'est pas forc\xE9ment celui qu'on veut pour l'export) :
// on bascule temporairement gantt.config.start_date/end_date sur cette plage,
// on agrandit #timeline pour qu'elle tienne enti\xE8re sans aucun d\xE9filement
// (DHTMLX redimensionne alors tout seul son rendu interne pour remplir ce nouvel
// espace, via son propre ResizeObserver), on capture, puis on restaure tout.
// ----------------------------------------------------------------------
// ----------------------------------------------------------------------
// Actions de backlog reli\xE9es aux t\xE2ches (D-026) : lues dans MyAssistant_Data
// apr\xE8s le planning (jamais bloquantes), affich\xE9es en colonne \xAB Actions \xBB
// et en liste au clic. Lecture seule : on les modifie dans backlog.
// ----------------------------------------------------------------------
var taskActions_ = {};

function hasTaskActions_() {
  return Object.keys(taskActions_).length > 0;
}

function loadTaskActions_() {
  google.script.run
    .withSuccessHandler(function (res) {
      var had = hasTaskActions_();
      taskActions_ = (res && res.byTask) || {};
      if (res && res.error) showToast_(t('actions.loadError') + res.error, 'error');
      // La colonne appara\xEEt ou dispara\xEEt : il faut reconstruire les colonnes ; sinon un rendu suffit.
      if (had !== hasTaskActions_()) {
        gantt.config.columns = buildGanttColumns_();
      }
      gantt.render();
    })
    .withFailureHandler(function () { /* ancien d\xE9ploiement sans getTaskActions : rien \xE0 montrer */ })
    .getTaskActions();
}

function taskActionStats_(list) {
  var stats = { open: 0, late: 0, blocked: 0, done: 0 };
  list.forEach(function (a) {
    if (a.done) stats.done++; else stats.open++;
    if (a.late) stats.late++;
    if (a.blocked) stats.blocked++;
  });
  return stats;
}

/** Pastille de la colonne \xAB Actions \xBB : nombre d'actions ouvertes, rouge si l'une est en retard ou bloqu\xE9e. */
function taskActionsBadge_(task) {
  var list = taskActions_[task.id];
  if (!list || !list.length) return '';
  var s = taskActionStats_(list);
  var cls = s.late || s.blocked ? 'alert' : (s.open ? 'open' : 'done');
  return '<span class="task-actions-badge ' + cls + '" data-task-id="' + attr_(task.id) + '" title="' + attr_(t('actions.badgeTitle', s)) + '">' +
    (s.open ? s.open : '\u2713') + (s.late || s.blocked ? ' !' : '') + '</span>';
}

function openTaskActions_(taskId) {
  var task = currentTasksById[taskId];
  var list = taskActions_[taskId] || [];
  document.getElementById('taskActionsTitle').textContent = t('actions.title', { task: task ? task.name : taskId });
  document.getElementById('taskActionsBody').innerHTML = taskActionsListHtml_(list);
  document.getElementById('taskActionsOverlay').classList.add('open');
}

/** Liste des actions li\xE9es (modale du badge et section du formulaire de t\xE2che). */
function taskActionsListHtml_(list) {
  return list.length
    ? '<ul class="task-actions-list">' + list.map(function (a) {
        var flags = [];
        if (a.late) flags.push('<span class="ta-flag late">' + escapeHtml_(t('actions.late')) + '</span>');
        if (a.blocked) flags.push('<span class="ta-flag blocked">' + escapeHtml_(t('actions.blocked')) + '</span>');
        if (a.done) flags.push('<span class="ta-flag done">' + escapeHtml_(t('actions.done')) + '</span>');
        return '<li class="' + (a.done ? 'is-done' : '') + '">' +
          '<div class="ta-main">' + escapeHtml_(a.description) + ' ' + flags.join(' ') + '</div>' +
          '<div class="ta-meta">' + [a.id, a.priority, a.status, a.owner, a.dueDate].filter(Boolean).map(escapeHtml_).join(' \xB7 ') + '</div>' +
          '</li>';
      }).join('') + '</ul>'
    : '<p class="field-hint">' + escapeHtml_(t('actions.none')) + '</p>';
}

function closeTaskActions_() {
  document.getElementById('taskActionsOverlay').classList.remove('open');
}

function wireTaskActionsEvents_() {
  document.getElementById('taskActionsClose').addEventListener('click', closeTaskActions_);
  document.getElementById('taskActionsOverlay').addEventListener('click', function (e) {
    if (e.target === this) closeTaskActions_();
  });
}

// ----------------------------------------------------------------------
// Versions fig\xE9es (figeage) et d\xE9rive : le serveur enregistre l'\xE9tat des
// t\xE2ches dans l'onglet \xAB Versions \xBB ; comparer \xE0 une version ajoute la
// colonne \xAB \xC9cart \xBB, une barre grise par t\xE2che aux dates de la version et
// un bandeau de synth\xE8se. Les actions de backlog li\xE9es en retard ou
// bloqu\xE9es expliquent ce qui glisse.
// ----------------------------------------------------------------------
var versions_ = [];
var activeDrift_ = null;

function formatShortDate_(iso) {
  var m = /^(\\d{4})-(\\d{2})-(\\d{2})/.exec(iso || '');
  return m ? m[3] + '/' + m[2] + '/' + m[1] : '';
}

function signedDays_(n) {
  return t('drift.days', { n: (n > 0 ? '+' : n < 0 ? '\u2212' : '') + Math.abs(n) });
}

function driftCell_(task) {
  var d = activeDrift_ && activeDrift_.byTask[task.id];
  if (!d) return '';
  if (d.status === 'added') return '<span class="drift-badge added" title="' + attr_(t('drift.newTitle')) + '">' + escapeHtml_(t('drift.new')) + '</span>';
  if (!d.endShift) return '';
  return '<span class="drift-badge ' + (d.endShift > 0 ? 'late' : 'early') + '" title="' +
    attr_(t('drift.shiftTitle', { start: formatShortDate_(d.baseStart), end: formatShortDate_(d.baseEnd) })) + '">' + escapeHtml_(signedDays_(d.endShift)) + '</span>';
}

/**
 * Barre grise sous chaque t\xE2che, aux dates de la version compar\xE9e. Dessin\xE9e
 * \xE0 la main dans la zone des barres : addTaskLayer n'existe pas dans
 * l'\xE9dition gratuite de DHTMLX. Redessin\xE9e \xE0 chaque rendu du Gantt.
 */
function drawBaselines_() {
  var container = gantt.$task_bars || gantt.$task_data;
  if (!container) return;
  Array.prototype.slice.call(container.querySelectorAll('.baseline-bar')).forEach(function (el) { el.parentNode.removeChild(el); });
  if (!activeDrift_) return;
  var fragment = document.createDocumentFragment();
  gantt.eachTask(function (task) {
    var d = activeDrift_.byTask[task.id];
    if (!d || !d.baseStart || !d.baseEnd || !gantt.isTaskVisible(task.id)) return;
    var start = isoToDateObj_(d.baseStart);
    var end = gantt.date.add(isoToDateObj_(d.baseEnd), 1, 'day');
    var pos = gantt.getTaskPosition(task, start, end);
    var el = document.createElement('div');
    el.className = 'baseline-bar';
    el.style.left = pos.left + 'px';
    el.style.width = Math.max(pos.width, 4) + 'px';
    el.style.top = (pos.top + (pos.rowHeight || gantt.config.row_height) - 6) + 'px';
    fragment.appendChild(el);
  });
  container.appendChild(fragment);
}

function applyDrift_(drift) {
  var had = !!activeDrift_;
  activeDrift_ = drift;
  if (had !== !!activeDrift_) gantt.config.columns = buildGanttColumns_();
  renderDriftBar_();
  gantt.render();
}

function renderDriftBar_() {
  var bar = document.getElementById('driftBar');
  if (!activeDrift_) { bar.hidden = true; return; }
  var s = activeDrift_.summary;
  document.getElementById('driftSummary').textContent = t('drift.summary', {
    name: activeDrift_.version.name,
    shift: signedDays_(s.endShift),
    from: formatShortDate_(s.baselineEnd),
    to: formatShortDate_(s.currentEnd),
    slipped: s.slipped,
    added: s.added,
    removed: s.removed
  });
  bar.classList.toggle('late', s.endShift > 0);
  bar.hidden = false;
}

function compareWithVersion_(versionId) {
  google.script.run
    .withSuccessHandler(function (drift) {
      applyDrift_(drift);
      renderVersionsTree_();
    })
    .withFailureHandler(function (err) { showToast_(t('versions.loadError') + (err && err.message || err), 'error'); })
    .getVersionDrift(versionId);
}

/** Apr\xE8s un rechargement du planning, la comparaison en cours est recalcul\xE9e. */
function refreshDrift_() {
  if (activeDrift_) compareWithVersion_(activeDrift_.version.id);
}

function loadVersions_() {
  google.script.run
    .withSuccessHandler(function (list) {
      versions_ = list || [];
      renderVersionsTree_();
    })
    .withFailureHandler(function (err) { showToast_(t('versions.loadError') + (err && err.message || err), 'error'); })
    .listVersions();
}

/** Versions en arbre : chaque version sous sa parente, dans l'ordre de figeage. */
function renderVersionsTree_() {
  var box = document.getElementById('versionsTree');
  if (!versions_.length) {
    box.innerHTML = '<p class="field-hint">' + escapeHtml_(t('versions.none')) + '</p>';
    return;
  }
  var known = {};
  versions_.forEach(function (v) { known[v.id] = true; });
  var children = {};
  versions_.forEach(function (v) {
    var key = v.parentId && known[v.parentId] ? v.parentId : '';
    (children[key] = children[key] || []).push(v);
  });
  var activeId = activeDrift_ ? activeDrift_.version.id : '';
  function render(parentId, depth) {
    return (children[parentId] || []).map(function (v) {
      var active = v.id === activeId;
      return '<div class="version-node' + (active ? ' active' : '') + '" style="margin-left:' + (depth * 22) + 'px">' +
        '<div class="version-main">' +
          '<div class="version-name">' + (depth ? '\u2514 ' : '') + escapeHtml_(v.name) + '</div>' +
          '<div class="version-meta">' + escapeHtml_(t('versions.meta', { id: v.id, date: formatShortDate_(v.frozenAt), by: (v.frozenBy || '').split('@')[0], count: v.taskCount })) + '</div>' +
          (v.note ? '<div class="version-note">' + escapeHtml_(v.note) + '</div>' : '') +
        '</div>' +
        '<button type="button" class="btn ' + (active ? 'btn-primary' : 'btn-ghost') + ' version-compare" data-version-id="' + attr_(v.id) + '">' +
          escapeHtml_(t(active ? 'versions.comparing' : 'versions.compare')) + '</button>' +
        '</div>' + render(v.id, depth + 1);
    }).join('');
  }
  box.innerHTML = render('', 0);
}

function openVersions_() {
  document.getElementById('freezeForm').style.display = isReadOnly_ ? 'none' : '';
  renderVersionsTree_();
  loadVersions_();
  document.getElementById('versionsOverlay').classList.add('open');
}

function handleFreeze_(e) {
  e.preventDefault();
  var btn = document.getElementById('btnFreeze');
  btn.disabled = true;
  google.script.run
    .withSuccessHandler(function (v) {
      btn.disabled = false;
      document.getElementById('freezeName').value = '';
      document.getElementById('freezeNote').value = '';
      showToast_(t('versions.frozen', { name: v.name, count: v.taskCount }), 'success');
      loadVersions_();
    })
    .withFailureHandler(function (err) {
      btn.disabled = false;
      showToast_(t('versions.loadError') + (err && err.message || err), 'error');
    })
    .freezeVersion({ name: document.getElementById('freezeName').value, note: document.getElementById('freezeNote').value });
}

/** D\xE9tail : t\xE2ches qui finissent plus tard, de la plus en retard \xE0 la moins, avec leurs actions en retard ou bloqu\xE9es. */
function openDriftDetails_() {
  if (!activeDrift_) return;
  var rows = Object.keys(activeDrift_.byTask)
    .map(function (id) { return { id: id, d: activeDrift_.byTask[id] }; })
    .filter(function (r) { return r.d.endShift > 0; })
    .sort(function (a, b) { return b.d.endShift - a.d.endShift; });
  var html = '<h3 class="drift-h">' + escapeHtml_(t('drift.slippedHeader')) + '</h3>';
  html += rows.length ? '<ul class="task-actions-list">' + rows.map(function (r) {
    var task = currentTasksById[r.id];
    var s = taskActionStats_(taskActions_[r.id] || []);
    var why = s.late || s.blocked
      ? '<a href="#" class="drift-why" data-task-id="' + attr_(r.id) + '">' + escapeHtml_(t('drift.actions', s)) + '</a>'
      : escapeHtml_(t('drift.noActions'));
    return '<li><div class="ta-main">' + escapeHtml_(task ? task.name : r.id) + ' <span class="drift-badge late">' + escapeHtml_(signedDays_(r.d.endShift)) + '</span></div>' +
      '<div class="ta-meta">' + escapeHtml_(formatShortDate_(r.d.baseEnd) + ' \u2192 ' + formatShortDate_(task ? task.end : '')) + ' \xB7 ' + why + '</div></li>';
  }).join('') + '</ul>' : '<p class="field-hint">' + escapeHtml_(t('drift.noSlip')) + '</p>';
  if (activeDrift_.removed.length) {
    html += '<h3 class="drift-h">' + escapeHtml_(t('drift.removedHeader')) + '</h3><ul class="task-actions-list">' +
      activeDrift_.removed.map(function (b) { return '<li><div class="ta-main">' + escapeHtml_(b.name) + '</div><div class="ta-meta">' + escapeHtml_(formatShortDate_(b.start) + ' \u2192 ' + formatShortDate_(b.end)) + '</div></li>'; }).join('') + '</ul>';
  }
  document.getElementById('driftTitle').textContent = t('drift.title', { name: activeDrift_.version.name });
  document.getElementById('driftBody').innerHTML = html;
  document.getElementById('driftOverlay').classList.add('open');
}

function wireVersionsEvents_() {
  var overlay = document.getElementById('versionsOverlay');
  var driftOverlay = document.getElementById('driftOverlay');
  document.getElementById('btnVersions').addEventListener('click', openVersions_);
  document.getElementById('versionsClose').addEventListener('click', function () { overlay.classList.remove('open'); });
  overlay.addEventListener('click', function (e) { if (e.target === this) overlay.classList.remove('open'); });
  document.getElementById('freezeForm').addEventListener('submit', handleFreeze_);
  document.getElementById('versionsTree').addEventListener('click', function (e) {
    var btn = e.target.closest('.version-compare');
    if (!btn) return;
    var id = btn.getAttribute('data-version-id');
    if (activeDrift_ && activeDrift_.version.id === id) { applyDrift_(null); renderVersionsTree_(); return; }
    compareWithVersion_(id);
  });
  document.getElementById('btnDriftStop').addEventListener('click', function () { applyDrift_(null); });
  document.getElementById('btnDriftDetails').addEventListener('click', openDriftDetails_);
  document.getElementById('driftClose').addEventListener('click', function () { driftOverlay.classList.remove('open'); });
  driftOverlay.addEventListener('click', function (e) { if (e.target === this) driftOverlay.classList.remove('open'); });
  document.getElementById('driftBody').addEventListener('click', function (e) {
    var link = e.target.closest('.drift-why');
    if (!link) return;
    e.preventDefault();
    driftOverlay.classList.remove('open');
    openTaskActions_(link.getAttribute('data-task-id'));
  });
}

function wireExportModalEvents_() {
  document.getElementById('exportModalClose').addEventListener('click', closeExportModal_);
  document.getElementById('exportModalCancel').addEventListener('click', closeExportModal_);
  document.getElementById('exportOverlay').addEventListener('click', function (e) {
    if (e.target === this) closeExportModal_();
  });
  document.getElementById('btnExportConfirm').addEventListener('click', handleExportConfirm_);
}

/**
 * Ouvre la modale d'export, pr\xE9-remplie avec la plage couvrant tout le
 * planning \u2014 y compris les t\xE2ches repli\xE9es par le panneau "D\xE9tail" : elles
 * restent repr\xE9sent\xE9es \xE0 l'\xE9cran par la barre agr\xE9g\xE9e de leur parent, donc
 * leurs dates comptent toujours dans la plage \xE0 capturer.
 */
function openExportModal_() {
  var minStart = null, maxEnd = null;
  Object.keys(currentTasksById).forEach(function (id) {
    var task = currentTasksById[id];
    if (!minStart || task.start < minStart) minStart = task.start;
    if (!maxEnd || task.end > maxEnd) maxEnd = task.end;
  });
  document.getElementById('exportFrom').value = minStart || toIsoDate_(new Date());
  document.getElementById('exportTo').value = maxEnd || toIsoDate_(addDays_(new Date(), 30));
  renderExportDetailOptions_();
  document.getElementById('exportOverlay').classList.add('open');
}

/**
 * Propose les niveaux r\xE9ellement utiles pour ce planning. Le dernier niveau
 * n'est pas list\xE9 s\xE9par\xE9ment : il \xE9quivaut \xE0 \xAB tous les niveaux \xBB.
 * \xAB Vue actuelle \xBB conserve aussi les replis manuels branche par branche.
 */
function renderExportDetailOptions_() {
  var select = document.getElementById('exportDetail');
  var maxLevel = maxTaskLevel_();
  var options = [{ value: 'current', label: t('export.detailCurrent') }];

  // M\xEAme sur un planning plat, garder l'option ex\xE9cutive rend le mode
  // explicite ; elle produit naturellement le m\xEAme r\xE9sultat que la vue
  // compl\xE8te puisqu'il n'existe alors aucune sous-t\xE2che \xE0 replier.
  options.push({ value: '1', label: t('export.detailExecutive') });
  for (var level = 2; level < maxLevel; level++) {
    options.push({ value: String(level), label: t('export.detailSummary', { n: level }) });
  }
  options.push({ value: 'all', label: t('export.detailAll') });

  select.innerHTML = options.map(function (option) {
    return '<option value="' + attr_(option.value) + '">' + escapeHtml_(option.label) + '</option>';
  }).join('');
  select.value = 'current';
}

function closeExportModal_() {
  document.getElementById('exportOverlay').classList.remove('open');
}

function handleExportConfirm_() {
  var from = document.getElementById('exportFrom').value;
  var to = document.getElementById('exportTo').value;
  if (!from || !to || to < from) {
    showToast_(t('toast.invalidDateRange'), 'error');
    return;
  }
  var formatEl = document.getElementById('exportFormat');
  var detailEl = document.getElementById('exportDetail');
  var detailValue = detailEl ? detailEl.value : 'current';
  var detailLevel;
  if (detailValue === 'all') detailLevel = 0;
  else if (detailValue !== 'current') detailLevel = parseInt(detailValue, 10);
  closeExportModal_();
  exportChart_(from, to, formatEl ? formatEl.value : 'png', detailLevel);
}

// Facteur de sur\xE9chantillonnage de la capture : le canvas est rendu \xE0 2x la
// taille CSS pour rester net \xE0 l'impression/au zoom. Toute conversion depuis
// les pixels du canvas vers des unit\xE9s \xE9cran ou PDF doit repasser par lui
// (voir downloadCanvasAsPdf_), d'o\xF9 une constante plut\xF4t qu'un 2 en dur.
var EXPORT_SCALE = 2;

/**
 * Redessine le losange des jalons (milestones) directement sur le canvas
 * captur\xE9. DHTMLX rend le losange avec un parent \`visibility:hidden\` dont
 * seul l'enfant \`.gantt_task_content\` est remis en \`visibility:visible\`,
 * tourn\xE9 de 45\xB0 ; html2canvas ignore tout ce sous-arbre (il s'arr\xEAte au
 * parent cach\xE9), d'o\xF9 un blanc \xE0 la place du losange (issue #83) alors que
 * l'affichage \xE9cran est correct. On retrace donc le losange nous-m\xEAmes.
 *
 * Deux pi\xE8ges v\xE9rifi\xE9s en environnement r\xE9el (Chromium + dhtmlx-gantt@10 +
 * html2canvas@1), tous deux invisibles en relecture de code :
 *  - html2canvas laisse SA propre transformation (\`scale(scale)\`) active sur
 *    le contexte 2D du canvas qu'il retourne. Dessiner \xE0 des coordonn\xE9es
 *    d\xE9j\xE0 multipli\xE9es par \`scale\` les multiplie une seconde fois et sort du
 *    canvas. On repasse donc en transformation identit\xE9 le temps du trac\xE9.
 *  - la bo\xEEte du losange est celle de \`.gantt_task_content\` (rotation
 *    comprise, soit \u221A2 \xD7 la taille du parent), pas celle du parent.
 */
function drawMilestoneDiamonds_(canvas, timeline, scale) {
  var ctx = canvas.getContext('2d');
  var timelineRect = timeline.getBoundingClientRect();
  var previousTransform = ctx.getTransform();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  try {
    // On part du DOM rendu plut\xF4t que de currentTasksById : la g\xE9om\xE9trie et
    // la couleur effectives (couleur propre, th\xE8me, chemin critique...) sont
    // d\xE9j\xE0 r\xE9solues par DHTMLX, et les jalons hors plage export\xE9e ou masqu\xE9s
    // sont simplement absents.
    var contents = timeline.querySelectorAll('.gantt_task_line.gantt_milestone .gantt_task_content');
    for (var i = 0; i < contents.length; i++) {
      var box = contents[i].getBoundingClientRect();
      if (!box.width || !box.height) continue;
      var cx = (box.left - timelineRect.left + box.width / 2) * scale;
      var cy = (box.top - timelineRect.top + box.height / 2) * scale;
      var half = Math.min(box.width, box.height) / 2 * scale;
      ctx.beginPath();
      ctx.moveTo(cx, cy - half);
      ctx.lineTo(cx + half, cy);
      ctx.lineTo(cx, cy + half);
      ctx.lineTo(cx - half, cy);
      ctx.closePath();
      ctx.fillStyle = window.getComputedStyle(contents[i]).backgroundColor;
      ctx.fill();
    }
  } finally {
    ctx.setTransform(previousTransform);
  }
}

/**
 * Rend le planning sur un <canvas> pour la plage [fromIso, toIso], quel que
 * soit le zoom/d\xE9filement affich\xE9 \xE0 l'\xE9cran, et restaure ensuite l'\xE9tat de
 * la vue. Socle commun des exports PNG et PDF.
 */
function renderChartToCanvas_(fromIso, toIso, detailLevel) {
  var timeline = document.getElementById('timeline');
  var prevStart = gantt.config.start_date;
  var prevEnd = gantt.config.end_date;
  var prevBodyOverflow = document.body.style.overflow;
  var prevWidth = timeline.style.width;
  var prevHeight = timeline.style.height;
  var prevCollapsedTasks = Object.assign({}, collapsedTasks_);
  var hasTemporaryDetail = typeof detailLevel === 'number' && !isNaN(detailLevel);

  if (hasTemporaryDetail) {
    // Appliquer le repli directement aux t\xE2ches DHTMLX, sans modifier
    // currentDetailLevel_ ni la pastille \xAB D\xE9tail \xBB : il s'agit d'un \xE9tat
    // d'export transitoire, pas d'une pr\xE9f\xE9rence de travail.
    Object.keys(currentTasksById).forEach(function (id) {
      if (!taskHasChildren_(id) || !gantt.isTaskExists(id)) return;
      collapsedTasks_[id] = detailLevel > 0 &&
        taskDepth_(currentTasksById[id]) >= detailLevel - 1;
      gantt.getTask(id).open = !collapsedTasks_[id];
    });
  }

  gantt.config.start_date = isoToDateObj_(fromIso);
  gantt.config.end_date = addDays_(isoToDateObj_(toIso), 1); // borne de fin exclusive c\xF4t\xE9 DHTMLX
  gantt.render();

  var chartWidth = gantt.posFromDate(gantt.config.end_date) - gantt.posFromDate(gantt.config.start_date);
  var totalWidth = (gantt.config.grid_width || 0) + chartWidth + 20;
  var totalHeight = gantt.config.scale_height + gantt.getRowTop(gantt.getVisibleTaskCount()) + gantt.config.row_height;

  document.body.style.overflow = 'visible'; // \xE9vite que le body (overflow:hidden) ne rogne #timeline agrandi
  timeline.style.width = totalWidth + 'px';
  timeline.style.height = totalHeight + 'px';
  gantt.render();

  function restore() {
    document.body.style.overflow = prevBodyOverflow;
    timeline.style.width = prevWidth;
    timeline.style.height = prevHeight;
    gantt.config.start_date = prevStart;
    gantt.config.end_date = prevEnd;
    if (hasTemporaryDetail) {
      collapsedTasks_ = prevCollapsedTasks;
      Object.keys(currentTasksById).forEach(function (id) {
        if (!taskHasChildren_(id) || !gantt.isTaskExists(id)) return;
        gantt.getTask(id).open = !collapsedTasks_[id];
      });
    }
    gantt.render();
    refreshTodayMarker_();
  }

  // Laisse DHTMLX finir de redessiner son layout interne (ResizeObserver
  // asynchrone) avant de capturer, sinon la capture peut arriver trop t\xF4t.
  return new Promise(function (resolve) { setTimeout(resolve, 80); })
    .then(function () {
      return html2canvas(timeline, { backgroundColor: '#ffffff', scale: EXPORT_SCALE });
    })
    .then(function (canvas) {
      drawMilestoneDiamonds_(canvas, timeline, EXPORT_SCALE);
      restore();
      return canvas;
    })
    .catch(function (err) {
      restore();
      throw err;
    });
}

/** G\xE9n\xE8re et t\xE9l\xE9charge le planning pour la plage [fromIso, toIso], en PNG ou en PDF. */
function exportChart_(fromIso, toIso, format, detailLevel) {
  if (typeof html2canvas === 'undefined') {
    showToast_(t('toast.html2canvasMissing'), 'error');
    return;
  }
  if (format === 'pdf' && !jsPdfConstructor_()) {
    showToast_(t('toast.jspdfMissing'), 'error');
    return;
  }

  showToast_(format === 'pdf' ? t('toast.generatingPdf') : t('toast.generatingImage'), 'info');

  renderChartToCanvas_(fromIso, toIso, detailLevel)
    .then(function (canvas) {
      var name = 'gantt_' + fromIso + '_' + toIso;
      if (format === 'pdf') downloadCanvasAsPdf_(canvas, name + '.pdf');
      else downloadCanvasAsPng_(canvas, name + '.png');
    })
    .catch(function (err) {
      showToast_(t('toast.exportFailed') + errorMessage_(err), 'error');
    });
}

/** Constructeur jsPDF si la biblioth\xE8que a pu se charger (voir index.html), sinon null. */
function jsPdfConstructor_() {
  return (window.jspdf && window.jspdf.jsPDF) || null;
}

/**
 * D\xE9clenche le t\xE9l\xE9chargement d'un <canvas> en PDF, sur une page unique
 * dont le format \xE9pouse exactement les proportions du planning : un Gantt
 * large tient ainsi d'un seul tenant, sans d\xE9coupe arbitraire en A4.
 */
function downloadCanvasAsPdf_(canvas, filename) {
  var JsPdf = jsPdfConstructor_();
  if (!JsPdf) {
    showToast_(t('toast.jspdfMissing'), 'error');
    return;
  }
  // Le canvas est rendu \xE0 EXPORT_SCALE pour la nettet\xE9 : on repasse en points
  // PDF \xE0 la taille CSS d'origine, sinon la page ferait EXPORT_SCALE fois
  // trop grande (l'image, elle, garde toute sa r\xE9solution).
  var widthPt = canvas.width / EXPORT_SCALE;
  var heightPt = canvas.height / EXPORT_SCALE;
  var pdf = new JsPdf({
    orientation: widthPt >= heightPt ? 'landscape' : 'portrait',
    unit: 'pt',
    format: [widthPt, heightPt],
    compress: true
  });
  pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, widthPt, heightPt);
  pdf.save(filename);
  showToast_(t('toast.pdfExported'), 'info');
}

/** D\xE9clenche le t\xE9l\xE9chargement d'un <canvas> en PNG. */
function downloadCanvasAsPng_(canvas, filename) {
  canvas.toBlob(function (blob) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast_(t('toast.imageExported'), 'info');
  }, 'image/png');
}

// ----------------------------------------------------------------------
// \xC9chelle de temps / zoom : quelques niveaux pr\xE9d\xE9finis (jour, semaine,
// mois, trimestre, ann\xE9e), plus simples et pr\xE9visibles qu'un zoom continu
// pour ce cas d'usage.
// ----------------------------------------------------------------------
var ZOOM_LEVELS = ['day', 'week', 'month', 'quarter', 'year'];
// Vue "year" par d\xE9faut \xE0 l'ouverture (niveau le plus macro disponible) :
// une vue d'ensemble du planning plut\xF4t qu'un niveau jour illisible sur un
// programme couvrant plusieurs ann\xE9es (voir issue #95).
var currentZoomIndex = ZOOM_LEVELS.length - 1;

function changeZoom_(delta) {
  currentZoomIndex = clampNumber_(currentZoomIndex + delta, 0, ZOOM_LEVELS.length - 1);
  applyZoom_();
  gantt.render();
}

function applyZoom_() {
  var unit = ZOOM_LEVELS[currentZoomIndex];
  if (unit === 'day') {
    gantt.config.scales = [
      { unit: 'month', step: 1, format: '%F %Y' },
      { unit: 'day', step: 1, format: '%d' }
    ];
  } else if (unit === 'week') {
    gantt.config.scales = [
      { unit: 'month', step: 1, format: '%F %Y' },
      { unit: 'week', step: 1, format: t('gantt.weekFormat') }
    ];
  } else if (unit === 'month') {
    gantt.config.scales = [
      { unit: 'year', step: 1, format: '%Y' },
      { unit: 'month', step: 1, format: '%M' }
    ];
  } else if (unit === 'quarter') {
    // "quarter" : vue interm\xE9diaire pour un programme trop long pour tenir
    // lisiblement au mois. Voir l'enregistrement de gantt.date.quarter_start
    // / add_quarter dans initGantt_ \u2014 sans lui l'\xE9chelle "month" \xE0 step:3
    // se recalerait sur le d\xE9but de la vue affich\xE9e au lieu de trimestres
    // calendaires r\xE9els.
    gantt.config.scales = [
      { unit: 'year', step: 1, format: '%Y' },
      { unit: 'quarter', step: 1, template: function (date) {
          return t('gantt.quarterFormat', { q: Math.floor(date.getMonth() / 3) + 1, yyyy: date.getFullYear() });
        } }
    ];
  } else {
    // "year" : une seule ligne d'\xE9chelle, sans subdivision trimestrielle.
    // Chaque cellule couvre une ann\xE9e civile compl\xE8te et n'affiche que son
    // libell\xE9 num\xE9rique, ind\xE9pendamment de la langue active.
    gantt.config.scales = [
      { unit: 'year', step: 1, format: '%Y' }
    ];
  }
}

// ----------------------------------------------------------------------
// Petites aides UI (statut, toasts, chargement)
// ----------------------------------------------------------------------
var saveStatusResetTimer = null;

function setSaveStatus_(state) {
  var pill = document.getElementById('statusPill');
  pill.classList.remove('saving', 'saved', 'error');
  clearTimeout(saveStatusResetTimer);

  if (state === 'saving') {
    // Ic\xF4ne + libell\xE9 plut\xF4t que la couleur seule : le jaune "warning" de
    // la palette de statut n'a volontairement pas un contraste suffisant
    // pour porter le sens \xE0 lui seul sur fond clair (voir dataviz skill).
    pill.innerHTML = iconSvg_('clock') + ' ' + escapeHtml_(t('status.saving'));
    pill.classList.add('saving');
  } else if (state === 'saved') {
    pill.innerHTML = iconSvg_('check') + ' ' + escapeHtml_(t('status.saved'));
    pill.classList.add('saved');
    saveStatusResetTimer = setTimeout(function () { pill.textContent = t('status.ready'); pill.classList.remove('saved'); }, 2500);
  } else if (state === 'error') {
    pill.innerHTML = iconSvg_('alertTriangle') + ' ' + escapeHtml_(t('status.saveFailed'));
    pill.classList.add('error');
  }
}

function setLoading_(isLoading) {
  var overlay = document.getElementById('loadingOverlay');
  // On n'affiche l'\xE9cran de chargement que si rien n'est encore rendu,
  // pour ne pas masquer un planning d\xE9j\xE0 visible lors d'un rafra\xEEchissement.
  if (isLoading && !Object.keys(currentTasksById).length) {
    overlay.classList.add('visible');
  } else {
    overlay.classList.remove('visible');
  }
}

function showToast_(message, type) {
  var container = document.getElementById('toastContainer');
  var toast = document.createElement('div');
  toast.className = 'toast' + (type ? ' ' + type : '');
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(function () {
    toast.remove();
  }, 4500);
}

// ----------------------------------------------------------------------
// Fonctions utilitaires g\xE9n\xE9riques
// ----------------------------------------------------------------------
function toIsoDate_(d) {
  var dt = (d instanceof Date) ? d : new Date(d);
  var y = dt.getFullYear();
  var m = String(dt.getMonth() + 1).padStart(2, '0');
  var day = String(dt.getDate()).padStart(2, '0');
  return y + '-' + m + '-' + day;
}

/** Convertit une cha\xEEne 'YYYY-MM-DD' en objet Date (fuseau local du navigateur). */
function isoToDateObj_(iso) {
  var parts = String(iso).split('-');
  return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
}

function addDays_(date, n) {
  var d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

/** Nombre de jours entre deux dates 'YYYY-MM-DD' (\xE9quivalent client de daysBetweenIso_ dans Utils.gs). */
function daysBetween_(startIso, endIso) {
  var ms = isoToDateObj_(endIso).getTime() - isoToDateObj_(startIso).getTime();
  return Math.round(ms / (24 * 60 * 60 * 1000));
}

function clampNumber_(num, min, max) {
  num = Number(num);
  if (isNaN(num)) return min;
  return Math.max(min, Math.min(max, num));
}

function escapeHtml_(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Alias s\xE9mantique : \xE9chappement destin\xE9 \xE0 un attribut HTML (value="...").
function attr_(v) { return escapeHtml_(v); }

function errorMessage_(err) {
  if (!err) return t('common.unknownError');
  return err.message || String(err);
}
`;

  // src/ui/gantt-adapter.js
  var gantt_adapter_default = `// Mapper explicite TaskEntity (currentTasksById, notre source de v\xE9rit\xE9)
// <-> DhtmlxTask (le mod\xE8le de pr\xE9sentation de la librairie Gantt) \u2014
// ARCHITECTURE.md \xA75.4 : "ne jamais persister le format brut [DHTMLX]".
// Port\xE9 depuis l'ancien JavaScript.html, extrait dans son propre fichier
// pour isoler ce mapping du reste de la logique UI (voir client.js).
//
// D\xE9pend de l'\xE9tat global d\xE9fini dans client.js (currentTasksById,
// currentSchema, collapsedTasks_, gantt) : les d\xE9clarations \`function\`
// \xE9tant hoist\xE9es, l'ordre de concat\xE9nation des deux fichiers (voir
// main.ts) n'a pas d'importance \u2014 seul l'ordre d'EX\xC9CUTION compte, et ces
// fonctions ne sont jamais appel\xE9es avant DOMContentLoaded.

var NOTES_HEADER_SYNONYMS = ['notes', 'note', 'commentaire', 'commentaires', 'remarque', 'remarques'];

var COLOR_PRESETS = ['#2a78d6', '#eb6834', '#1baf7a', '#eda100', '#e87ba4', '#008300', '#4a3aa7', '#e34948'];
var rootColorAssignment_ = {};
var nextPaletteIndex = 0;

/** Nom de la t\xE2che, \xE9ventuellement suivi de sa note (voir getTaskNoteValue_), pr\xE9c\xE9d\xE9 de \u26A0\uFE0F en cas de conflit de verrouillage. */
function buildTaskLabel_(task) {
  var label = (notesVisible && task.note) ? (task.text + ' \u2014 ' + task.note) : task.text;
  return task.conflict ? ('\u26A0\uFE0F ' + label) : label;
}

var _taskTextMeasureCtx_ = null;
function taskLabelFitsInsideBar_(start, end, label) {
  if (!label) return true;
  if (!_taskTextMeasureCtx_) {
    _taskTextMeasureCtx_ = document.createElement('canvas').getContext('2d');
    _taskTextMeasureCtx_.font = '13px Arial, sans-serif';
  }
  var barWidth = gantt.posFromDate(end) - gantt.posFromDate(start);
  var textWidth = _taskTextMeasureCtx_.measureText(label).width;
  return textWidth + 12 <= barWidth;
}

/**
 * Applique les recalculs automatiques de planning renvoy\xE9s par le serveur
 * (auto-scheduling + rollup, voir applyCascadeAndRollup c\xF4t\xE9
 * packages/planner/src/scheduling) aux t\xE2ches DHTMLX correspondantes.
 */
function applyCascadedUpdates_(cascaded) {
  if (!cascaded || !cascaded.length) return;
  cascaded.forEach(function (c) {
    var t = currentTasksById[c.id];
    if (!t) return;
    t.start = c.start;
    t.end = c.end;
    if (c.progress !== undefined) t.progress = c.progress;
    if (!gantt.isTaskExists(c.id)) return;

    var gt = gantt.getTask(c.id);
    var isSummary = gt.type === gantt.config.types.project;
    gt.start_date = isoToDateObj_(c.start);
    if (!isSummary && c.start === c.end) {
      gt.type = gantt.config.types.milestone;
      gt.end_date = undefined;
      gt.duration = 0;
    } else {
      if (!isSummary) gt.type = gantt.config.types.task;
      gt.end_date = isoToDateObj_(c.end);
    }
    if (c.progress !== undefined) gt.progress = clampNumber_(c.progress, 0, 100) / 100;
    gantt.updateTask(c.id);
  });
}

/** Met \xE0 jour l'indicateur visuel de conflit (\u26A0\uFE0F + contour) des t\xE2ches verrouill\xE9es concern\xE9es, sans toucher \xE0 leurs dates. */
function applyConflictUpdates_(conflicts) {
  if (!conflicts || !conflicts.length) return;
  conflicts.forEach(function (c) {
    var t = currentTasksById[c.id];
    if (t) t.conflict = !!c.conflict;
    if (!gantt.isTaskExists(c.id)) return;
    var gt = gantt.getTask(c.id);
    gt.conflict = !!c.conflict;
    gantt.updateTask(c.id);
  });
}

/** Projette currentTasksById vers le format attendu par gantt.parse(). Une "phase" est une t\xE2che sans parent comme une autre. */
function buildGanttPayload_() {
  var data = [];

  var taskIds = Object.keys(currentTasksById).sort(function (a, b) {
    return (currentTasksById[a]._order || 0) - (currentTasksById[b]._order || 0);
  });

  var childTaskIds = {};
  taskIds.forEach(function (id) {
    var p = currentTasksById[id].parent;
    if (p && p !== id && currentTasksById[p]) {
      if (!childTaskIds[p]) childTaskIds[p] = [];
      childTaskIds[p].push(id);
    }
  });

  taskIds.forEach(function (id) {
    var task = currentTasksById[id];
    var hasChildren = !!(childTaskIds[id] && childTaskIds[id].length);
    var isMilestone = !hasChildren && task.start === task.end;
    var rootId = rootAncestorId_(task);
    var color = /^#([0-9a-f]{3}){1,2}$/i.test(task.color || '') ? task.color : colorForRootAncestor_(rootId);
    var validParentTaskId = (task.parent && task.parent !== id && currentTasksById[task.parent]) ? task.parent : null;

    var ganttTask = {
      id: task.id,
      text: task.name,
      type: hasChildren ? gantt.config.types.project : (isMilestone ? gantt.config.types.milestone : gantt.config.types.task),
      start_date: isoToDateObj_(task.start),
      progress: clampNumber_(task.progress, 0, 100) / 100,
      parent: validParentTaskId || 0,
      color: color,
      resource: task.resource || '',
      tags: task.tags || [],
      note: getTaskNoteValue_(task),
      conflict: !!task.conflict
    };
    if (hasChildren) ganttTask.open = !collapsedTasks_[id];
    if (!isMilestone) ganttTask.end_date = isoToDateObj_(task.end);
    data.push(ganttTask);
  });

  var links = [];
  taskIds.forEach(function (id) {
    var task = currentTasksById[id];
    (task.dependencies || []).forEach(function (depId) {
      if (currentTasksById[depId]) {
        links.push({ id: depId + '__' + id, source: depId, target: id, type: '0' });
      }
    });
  });

  return { data: data, links: links };
}

/** Retrouve, parmi schema.extra, l'en-t\xEAte qui correspond \xE0 "Notes" (voir NOTES_HEADER_SYNONYMS). */
function findNotesHeader_(schema) {
  if (!schema || !schema.extra) return null;
  for (var i = 0; i < schema.extra.length; i++) {
    var header = schema.extra[i].header;
    var norm = String(header || '').normalize('NFD').replace(new RegExp('\\\\p{Diacritic}', 'gu'), '').toLowerCase().trim();
    if (NOTES_HEADER_SYNONYMS.indexOf(norm) !== -1) return header;
  }
  return null;
}

/** Valeur de la colonne "Notes" pour une t\xE2che (via task.extra), ou '' si absente/non configur\xE9e. */
function getTaskNoteValue_(task) {
  var header = findNotesHeader_(currentSchema);
  if (!header || !task.extra) return '';
  return task.extra[header] || '';
}

/** Remonte la cha\xEEne des t\xE2ches parentes jusqu'\xE0 la racine (t\xE2che sans parent, ou parent invalide/cyclique) et retourne son ID. */
function rootAncestorId_(task) {
  var current = task;
  var visited = {};
  while (current && current.parent && current.parent !== current.id && currentTasksById[current.parent] && !visited[current.id]) {
    visited[current.id] = true;
    current = currentTasksById[current.parent];
  }
  return current.id;
}

/** Couleur par d\xE9faut d\xE9duite de la t\xE2che racine, assign\xE9e en ordre fixe de premi\xE8re rencontre (jamais par hachage). */
function colorForRootAncestor_(rootId) {
  if (!rootColorAssignment_[rootId]) {
    rootColorAssignment_[rootId] = COLOR_PRESETS[nextPaletteIndex % COLOR_PRESETS.length];
    nextPaletteIndex++;
  }
  return rootColorAssignment_[rootId];
}
`;

  // src/service/actions.ts
  var DONE = /^(done|termin|clos|closed|fait)/i;
  var BLOCKED = /^(blocked|bloqu)/i;
  function groupActionsByTask(values, workbookId, today) {
    const out = {};
    if (!values.length || !workbookId) return out;
    const col = {};
    values[0].forEach((h, i) => {
      col[String(h || "").trim()] = i;
    });
    if (col.planningTaskRef === void 0) return out;
    const cell = (row, name) => {
      var _a;
      return col[name] === void 0 ? "" : String((_a = row[col[name]]) != null ? _a : "").trim();
    };
    const prefix = workbookId + ":";
    values.slice(1).forEach((row) => {
      const ref = cell(row, "planningTaskRef");
      if (ref.indexOf(prefix) !== 0 || cell(row, "status") === "deleted") return;
      const taskId = ref.slice(prefix.length);
      const status = cell(row, "statusCode");
      const dueDate = /^\d{4}-\d{2}-\d{2}/.test(cell(row, "dueDate")) ? cell(row, "dueDate").slice(0, 10) : "";
      const done = DONE.test(status);
      (out[taskId] = out[taskId] || []).push({
        id: cell(row, "id"),
        description: cell(row, "description"),
        owner: cell(row, "owner"),
        dueDate,
        status,
        priority: cell(row, "priority"),
        done,
        blocked: !done && BLOCKED.test(status),
        late: !done && !!dueDate && dueDate < today
      });
    });
    Object.keys(out).forEach((id) => {
      out[id].sort((a, b) => Number(a.done) - Number(b.done) || (a.dueDate || "9999").localeCompare(b.dueDate || "9999"));
    });
    return out;
  }
  function getTaskActions() {
    const dataId = getConfig().dataSpreadsheetId;
    const workbookId = getActiveSpreadsheetId();
    if (!dataId || !workbookId) return { configured: false, byTask: {} };
    try {
      const sheet = SpreadsheetApp.openById(dataId).getSheetByName("ACTIONS");
      if (!sheet || sheet.getLastRow() < 2) return { configured: true, byTask: {} };
      const tz = Session.getScriptTimeZone();
      const values = sheet.getRange(1, 1, sheet.getLastRow(), sheet.getLastColumn()).getValues().map((row) => row.map((v) => v instanceof Date ? Utilities.formatDate(v, tz, "yyyy-MM-dd") : v));
      const today = Utilities.formatDate(/* @__PURE__ */ new Date(), tz, "yyyy-MM-dd");
      return { configured: true, byTask: groupActionsByTask(values, workbookId, today) };
    } catch (e) {
      return { configured: true, error: String(e.message || e), byTask: {} };
    }
  }

  // src/service/versions.ts
  var VERSIONS_SHEET_NAME = "Versions";
  var VERSION_HEADERS = [
    "versionId",
    "versionName",
    "parentId",
    "frozenAt",
    "frozenBy",
    "note",
    "taskId",
    "taskName",
    "taskParent",
    "start",
    "end",
    "progress",
    "resource"
  ];
  var DAY_MS = 864e5;
  function dayNumber(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || "");
    return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) / DAY_MS : null;
  }
  function daysBetween(before, after) {
    const a = dayNumber(before);
    const b = dayNumber(after);
    return a === null || b === null ? 0 : b - a;
  }
  function nextVersionId(existing) {
    const max = existing.reduce((acc, id) => {
      const m = /^V(\d+)$/.exec(id || "");
      return m ? Math.max(acc, +m[1]) : acc;
    }, 0);
    return "V" + (max + 1);
  }
  function buildVersionRows(version, tasks) {
    return tasks.map((t) => [
      version.id,
      version.name,
      version.parentId,
      version.frozenAt,
      version.frozenBy,
      version.note,
      t.id,
      t.name,
      t.parent || "",
      t.start || "",
      t.end || "",
      t.progress || 0,
      t.resource || ""
    ]);
  }
  function parseVersions(values) {
    const versions = [];
    const tasksByVersion = {};
    if (!values.length) return { versions, tasksByVersion };
    const col = {};
    values[0].forEach((h, i) => {
      col[String(h || "").trim()] = i;
    });
    const cell = (row, name) => {
      var _a;
      return col[name] === void 0 ? "" : String((_a = row[col[name]]) != null ? _a : "").trim();
    };
    const byId = {};
    values.slice(1).forEach((row) => {
      const id = cell(row, "versionId");
      if (!id) return;
      if (!byId[id]) {
        byId[id] = {
          id,
          name: cell(row, "versionName") || id,
          parentId: cell(row, "parentId"),
          frozenAt: cell(row, "frozenAt"),
          frozenBy: cell(row, "frozenBy"),
          note: cell(row, "note"),
          taskCount: 0
        };
        versions.push(byId[id]);
        tasksByVersion[id] = [];
      }
      const taskId = cell(row, "taskId");
      if (!taskId) return;
      byId[id].taskCount++;
      tasksByVersion[id].push({
        id: taskId,
        name: cell(row, "taskName"),
        parent: cell(row, "taskParent"),
        start: cell(row, "start").slice(0, 10),
        end: cell(row, "end").slice(0, 10),
        progress: Number(cell(row, "progress")) || 0,
        resource: cell(row, "resource")
      });
    });
    return { versions, tasksByVersion };
  }
  function latestEnd(dates) {
    return dates.filter((d) => dayNumber(d) !== null).sort().pop() || "";
  }
  function computeDrift(version, current, baseline) {
    const base = {};
    baseline.forEach((b) => {
      base[b.id] = b;
    });
    const byTask = {};
    let slipped = 0;
    let advanced = 0;
    let added = 0;
    current.forEach((t) => {
      const b = base[t.id];
      if (!b) {
        added++;
        byTask[t.id] = { baseStart: "", baseEnd: "", startShift: 0, endShift: 0, status: "added" };
        return;
      }
      const startShift = daysBetween(b.start, t.start);
      const endShift = daysBetween(b.end, t.end);
      if (endShift > 0) slipped++;
      if (endShift < 0) advanced++;
      byTask[t.id] = { baseStart: b.start, baseEnd: b.end, startShift, endShift, status: startShift || endShift ? "moved" : "same" };
    });
    const currentIds = {};
    current.forEach((t) => {
      currentIds[t.id] = true;
    });
    const removed = baseline.filter((b) => !currentIds[b.id]);
    const baselineEnd = latestEnd(baseline.map((b) => b.end));
    const currentEnd = latestEnd(current.map((t) => t.end));
    return {
      version,
      byTask,
      removed,
      summary: { baselineEnd, currentEnd, endShift: daysBetween(baselineEnd, currentEnd), slipped, advanced, added, removed: removed.length }
    };
  }
  function versionsSheet(create) {
    const id = getActiveSpreadsheetId();
    if (!id) throw new Error("No source Google Sheet configured.");
    const ss = SpreadsheetApp.openById(id);
    let sheet = ss.getSheetByName(VERSIONS_SHEET_NAME);
    if (!sheet && create) {
      sheet = ss.insertSheet(VERSIONS_SHEET_NAME);
      sheet.getRange(1, 1, 1, VERSION_HEADERS.length).setValues([VERSION_HEADERS]).setFontWeight("bold");
      sheet.setFrozenRows(1);
    }
    return sheet;
  }
  function readVersions() {
    const sheet = versionsSheet(false);
    if (!sheet || sheet.getLastRow() < 1) return { versions: [], tasksByVersion: {} };
    const tz = Session.getScriptTimeZone();
    const values = sheet.getRange(1, 1, sheet.getLastRow(), sheet.getLastColumn()).getValues().map((row) => row.map((v) => v instanceof Date ? Utilities.formatDate(v, tz, "yyyy-MM-dd'T'HH:mm:ss") : v));
    return parseVersions(values);
  }
  function listVersions() {
    return readVersions().versions;
  }
  function freezeVersion(input) {
    const lock = LockService.getScriptLock();
    lock.waitLock(3e4);
    try {
      assertCanEdit();
      const tasks = getProjectData(true).tasks;
      if (!tasks.length) throw new Error("Nothing to freeze: the planning has no task.");
      const { versions } = readVersions();
      const id = nextVersionId(versions.map((v) => v.id));
      const tz = Session.getScriptTimeZone();
      const now = /* @__PURE__ */ new Date();
      const last = versions[versions.length - 1];
      const parentId = input && input.parentId !== void 0 ? input.parentId : last ? last.id : "";
      const version = {
        id,
        name: (input && input.name || "").trim() || id + " \u2014 " + Utilities.formatDate(now, tz, "yyyy-MM-dd"),
        parentId,
        frozenAt: Utilities.formatDate(now, tz, "yyyy-MM-dd'T'HH:mm:ss"),
        frozenBy: Session.getActiveUser().getEmail(),
        note: (input && input.note || "").trim()
      };
      const rows = buildVersionRows(version, tasks);
      const sheet = versionsSheet(true);
      const start = sheet.getLastRow() + 1;
      const range = sheet.getRange(start, 1, rows.length, VERSION_HEADERS.length);
      range.setNumberFormat("@");
      range.setValues(rows.map((r) => r.map((v) => String(v))));
      return Object.assign(version, { taskCount: rows.length });
    } finally {
      lock.releaseLock();
    }
  }
  function getVersionDrift(versionId) {
    const { versions, tasksByVersion } = readVersions();
    const version = versions.find((v) => v.id === versionId);
    if (!version) throw new Error(`Version ${versionId} not found.`);
    return computeDrift(version, getProjectData(false).tasks, tasksByVersion[versionId] || []);
  }

  // src/main.ts
  function doGet() {
    const combinedJs = String(client_default) + "\n" + String(gantt_adapter_default);
    const page = String(ui_default).replace("/*__CSS__*/", String(styles_default)).replace("/*__JS__*/", combinedJs);
    return HtmlService.createHtmlOutput(page).setTitle("MyAssistant-Planner").addMetaTag("viewport", "width=device-width, initial-scale=1").setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  }
  var api = {
    getActiveProjectInfo,
    setActiveSpreadsheet,
    getProjectMembers,
    upsertProjectMember: (payload) => upsertProjectMember(payload),
    deleteProjectMember,
    getPlannerConfigFields,
    getSharedConfigValues,
    setSharedConfigValues: (values) => setSharedConfigValues(values),
    discoverSharedConfig,
    getTags: (forceRefresh) => getTagsList(!!forceRefresh),
    upsertTag: (payload) => upsertTag(payload),
    deleteTag,
    setupSampleSheet,
    installPlanner: () => installPlanner(),
    getProjectData,
    getCriticalPath,
    createTask: (payload) => createTask(payload),
    updateTask: (payload) => updateTask(payload),
    updateTaskSchedule,
    deleteTask,
    addDependency,
    removeDependency,
    reorderTask,
    /** Actions de backlog reliées aux tâches du planning actif (D-026), en lecture seule. */
    getTaskActions,
    /** Versions figées du planning et dérive par rapport à l'une d'elles. */
    listVersions,
    freezeVersion: (input) => freezeVersion(input),
    getVersionDrift
  };
  return __toCommonJS(main_exports);
})();
function doGet(e) { return App.doGet(e); }
function getActiveProjectInfo() { return App.api.getActiveProjectInfo(); }
function setActiveSpreadsheet(urlOrId) { return App.api.setActiveSpreadsheet(urlOrId); }
function getProjectMembers() { return App.api.getProjectMembers(); }
function upsertProjectMember(payload) { return App.api.upsertProjectMember(payload); }
function deleteProjectMember(email) { return App.api.deleteProjectMember(email); }
function getPlannerConfigFields() { return App.api.getPlannerConfigFields(); }
function getSharedConfigValues() { return App.api.getSharedConfigValues(); }
function setSharedConfigValues(values) { return App.api.setSharedConfigValues(values); }
function discoverSharedConfig() { return App.api.discoverSharedConfig(); }
function getTags(forceRefresh) { return App.api.getTags(forceRefresh); }
function upsertTag(payload) { return App.api.upsertTag(payload); }
function deleteTag(name) { return App.api.deleteTag(name); }
function setupSampleSheet(overwrite) { return App.api.setupSampleSheet(overwrite); }
function installPlanner() { return App.api.installPlanner(); }
function getProjectData(forceRefresh) { return App.api.getProjectData(forceRefresh); }
function getCriticalPath() { return App.api.getCriticalPath(); }
function createTask(payload) { return App.api.createTask(payload); }
function updateTask(payload) { return App.api.updateTask(payload); }
function updateTaskSchedule(id, startISO, endISO) { return App.api.updateTaskSchedule(id, startISO, endISO); }
function deleteTask(id) { return App.api.deleteTask(id); }
function addDependency(fromId, toId) { return App.api.addDependency(fromId, toId); }
function removeDependency(fromId, toId) { return App.api.removeDependency(fromId, toId); }
function reorderTask(draggedId, targetId, insertBefore) { return App.api.reorderTask(draggedId, targetId, insertBefore); }
function getTaskActions() { return App.api.getTaskActions(); }
function listVersions() { return App.api.listVersions(); }
function freezeVersion(input) { return App.api.freezeVersion(input); }
function getVersionDrift(versionId) { return App.api.getVersionDrift(versionId); }
function version() { return BUILD_INFO; }
