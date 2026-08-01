/**
 * Registry.gs
 * -----------------------------------------------------------------------
 * Référentiel partagé "Projets" / "Themes" (voir README racine, section
 * "Référentiel de projets") : résout un nom de projet en texte libre vers
 * une entrée canonique (code stable, nom affiché, alias) au lieu de
 * laisser chaque module dupliquer sa propre variante du nom.
 *
 * Ce fichier est dupliqué à l'identique dans backlog/ et rag/ : Apps
 * Script ne permet pas de partager du code entre projets indépendants
 * sans passer par une Library (étape de publication manuelle) — dupliquer
 * ce fichier est le choix le plus simple pour l'instant. En cas de
 * modification, reportez-la dans l'autre copie.
 * -----------------------------------------------------------------------
 */

var REGISTRY_SHEET_PROPERTY = 'REGISTRY_SPREADSHEET_ID';
var REGISTRY_PROJECTS_TAB = 'Projets';
var REGISTRY_THEMES_TAB = 'Themes';
var REGISTRY_CACHE_TTL_SECONDS = 300;

var _registrySpreadsheetIdMemo;

/** Retourne l'ID du référentiel actif, ou null si aucun n'est configuré. */
function getRegistrySpreadsheetId_() {
  if (_registrySpreadsheetIdMemo === undefined) {
    _registrySpreadsheetIdMemo = PropertiesService.getScriptProperties().getProperty(REGISTRY_SHEET_PROPERTY) || null;
  }
  return _registrySpreadsheetIdMemo;
}

function extractRegistrySpreadsheetId_(urlOrId) {
  var str = String(urlOrId || '').trim();
  var match = /\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/.exec(str);
  if (match) return match[1];
  if (/^[a-zA-Z0-9-_]{20,}$/.test(str)) return str;
  throw new Error(
    'URL ou ID de référentiel invalide. Utilisez l\'URL complète ' +
    '(ex: https://docs.google.com/spreadsheets/d/xxxxxxxx/edit).'
  );
}

/**
 * Connecte ce module à un référentiel existant. À exécuter une fois depuis
 * l'éditeur Apps Script, avec le même ID dans les autres modules pour
 * qu'ils partagent la même source de vérité.
 */
function setRegistrySpreadsheetId(urlOrId) {
  var id = extractRegistrySpreadsheetId_(urlOrId);
  var ss;
  try {
    ss = SpreadsheetApp.openById(id);
  } catch (e) {
    throw new Error('Impossible d\'ouvrir le référentiel. Vérifiez l\'URL et vos droits d\'accès.');
  }
  PropertiesService.getScriptProperties().setProperty(REGISTRY_SHEET_PROPERTY, id);
  _registrySpreadsheetIdMemo = id;
  clearRegistryCache_();
  Logger.log('Référentiel actif : "' + ss.getName() + '" (' + id + ')');
}

function getRegistrySpreadsheet_() {
  var id = getRegistrySpreadsheetId_();
  if (!id) {
    throw new Error(
      "Aucun référentiel configuré. Exécutez setRegistrySpreadsheetId('URL_OU_ID') depuis " +
      "l'éditeur Apps Script (ou createRegistrySpreadsheet() pour en créer un nouveau)."
    );
  }
  try {
    return SpreadsheetApp.openById(id);
  } catch (e) {
    throw new Error('Impossible d\'ouvrir le référentiel configuré. Vérifiez vos droits d\'accès.');
  }
}

/**
 * Crée une nouvelle Google Sheet référentiel avec les onglets "Projets" et
 * "Themes" attendus, et la configure comme référentiel actif de CE module.
 * À exécuter une seule fois (depuis l'éditeur Apps Script, dans n'importe
 * lequel des trois modules), puis à répéter avec
 * setRegistrySpreadsheetId(id) dans les deux autres pour qu'ils pointent
 * vers le même référentiel.
 * @return {{id:string, name:string, url:string}}
 */
function createRegistrySpreadsheet(name) {
  var ss = SpreadsheetApp.create(name || 'Référentiel Projets — MyAssistant');

  var projets = ss.getSheets()[0].setName(REGISTRY_PROJECTS_TAB);
  var projetsHeaders = ['Code projet', 'Nom affiché', 'Programme', 'Sheet ID planner', 'Alias', 'Labels Gmail', 'Actif'];
  projets.getRange(1, 1, 1, projetsHeaders.length).setValues([projetsHeaders]).setFontWeight('bold').setBackground('#f1f3f4');
  projets.setFrozenRows(1);
  projets.autoResizeColumns(1, projetsHeaders.length);

  var themes = ss.insertSheet(REGISTRY_THEMES_TAB);
  var themesHeaders = ['Thème', 'Sous-thème'];
  themes.getRange(1, 1, 1, themesHeaders.length).setValues([themesHeaders]).setFontWeight('bold').setBackground('#f1f3f4');
  themes.setFrozenRows(1);
  themes.autoResizeColumns(1, themesHeaders.length);

  PropertiesService.getScriptProperties().setProperty(REGISTRY_SHEET_PROPERTY, ss.getId());
  _registrySpreadsheetIdMemo = ss.getId();

  Logger.log('Référentiel créé : ' + ss.getUrl());
  return { id: ss.getId(), name: ss.getName(), url: ss.getUrl() };
}

/** Normalise une chaîne pour la comparaison (minuscule, sans accents, sans espaces/ponctuation). */
function registryNormalize_(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

/**
 * Lit l'onglet "Projets" du référentiel (avec cache).
 * @return {Array<{code:string, nom:string, programme:string, sheetIdPlanner:string, alias:string[], labelsGmail:string[], actif:boolean}>}
 */
function getProjectsRegistry_(forceRefresh) {
  var cacheKey = 'registry_projects_v1';
  var cache = CacheService.getScriptCache();
  if (!forceRefresh) {
    var cached = cache.get(cacheKey);
    if (cached) {
      try { return JSON.parse(cached); } catch (e) {}
    }
  }

  var ss = getRegistrySpreadsheet_();
  var sheet = ss.getSheetByName(REGISTRY_PROJECTS_TAB);
  if (!sheet) throw new Error("Onglet '" + REGISTRY_PROJECTS_TAB + "' introuvable dans le référentiel.");

  var lastRow = sheet.getLastRow();
  var projects = lastRow < 2 ? [] : sheet.getRange(2, 1, lastRow - 1, 7).getValues()
    .filter(function (row) { return String(row[0] || '').trim() !== ''; })
    .map(function (row) {
      return {
        code: String(row[0]).trim(),
        nom: String(row[1] || '').trim(),
        programme: String(row[2] || '').trim(),
        sheetIdPlanner: String(row[3] || '').trim(),
        alias: String(row[4] || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean),
        labelsGmail: String(row[5] || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean),
        actif: ['non', 'false', '0'].indexOf(String(row[6] || '').trim().toLowerCase()) === -1
      };
    });

  cache.put(cacheKey, JSON.stringify(projects), REGISTRY_CACHE_TTL_SECONDS);
  return projects;
}

/**
 * Lit l'onglet "Themes" du référentiel (avec cache).
 * @return {Array<{theme:string, sousTheme:string}>}
 */
function getThemesRegistry_(forceRefresh) {
  var cacheKey = 'registry_themes_v1';
  var cache = CacheService.getScriptCache();
  if (!forceRefresh) {
    var cached = cache.get(cacheKey);
    if (cached) {
      try { return JSON.parse(cached); } catch (e) {}
    }
  }

  var ss = getRegistrySpreadsheet_();
  var sheet = ss.getSheetByName(REGISTRY_THEMES_TAB);
  if (!sheet) throw new Error("Onglet '" + REGISTRY_THEMES_TAB + "' introuvable dans le référentiel.");

  var lastRow = sheet.getLastRow();
  var themes = lastRow < 2 ? [] : sheet.getRange(2, 1, lastRow - 1, 2).getValues()
    .filter(function (row) { return String(row[0] || '').trim() !== ''; })
    .map(function (row) {
      return { theme: String(row[0]).trim(), sousTheme: String(row[1] || '').trim() };
    });

  cache.put(cacheKey, JSON.stringify(themes), REGISTRY_CACHE_TTL_SECONDS);
  return themes;
}

/** Vide le cache du référentiel (à appeler après une modification manuelle des onglets). */
function clearRegistryCache_() {
  var cache = CacheService.getScriptCache();
  cache.remove('registry_projects_v1');
  cache.remove('registry_themes_v1');
}

/**
 * Résout un nom de projet en texte libre (nom affiché, alias, ou déjà un
 * code) vers l'entrée canonique du référentiel. Ne lève jamais d'erreur
 * pour une valeur non référencée : retourne null, à l'appelant de décider
 * quoi faire (garder la valeur brute, signaler, etc.) — la gouvernance
 * stricte/souple n'est pas encore tranchée (voir README).
 * @param {string} rawNameOrCode
 * @return {?{code:string, nom:string, programme:string, sheetIdPlanner:string, alias:string[], actif:boolean}}
 */
function resolveProject_(rawNameOrCode) {
  var needle = registryNormalize_(rawNameOrCode);
  if (!needle) return null;

  var projects = getProjectsRegistry_();
  for (var i = 0; i < projects.length; i++) {
    if (registryNormalize_(projects[i].code) === needle) return projects[i];
  }
  for (var j = 0; j < projects.length; j++) {
    var p = projects[j];
    if (registryNormalize_(p.nom) === needle) return p;
    for (var k = 0; k < p.alias.length; k++) {
      if (registryNormalize_(p.alias[k]) === needle) return p;
    }
  }
  return null;
}
