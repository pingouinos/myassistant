/**
 * ProjectConfig.gs
 * -----------------------------------------------------------------------
 * Gère la Google Sheet "active" utilisée comme source des actions PMO,
 * sur le même principe que ProjectConfig.gs du module planner : l'ID de
 * la feuille n'est jamais codé en dur dans le code versionné, mais stocké
 * dans les propriétés de script — modifiable sans redéployer, et sans
 * exposer d'identifiant de feuille privé dans le dépôt Git.
 *
 * Ce module n'a pas (encore) d'écran de configuration dans l'interface :
 * pour connecter une Google Sheet, exécutez une fois setSpreadsheetId(...)
 * depuis l'éditeur Apps Script (sélectionner la fonction puis "Exécuter").
 * -----------------------------------------------------------------------
 */

var ACTIVE_SHEET_PROPERTY = 'BACKLOG_ACTIVE_SPREADSHEET_ID';

// Mémorise l'ID actif le temps d'une exécution de script (une requête).
var _activeSpreadsheetIdMemo;

/** Retourne l'ID de la feuille active, ou null si aucune n'est configurée. */
function getActiveSpreadsheetId_() {
  if (_activeSpreadsheetIdMemo === undefined) {
    _activeSpreadsheetIdMemo = PropertiesService.getScriptProperties().getProperty(ACTIVE_SHEET_PROPERTY) || null;
  }
  return _activeSpreadsheetIdMemo;
}

/**
 * Extrait un identifiant de feuille à partir d'une URL Google Sheets
 * complète, ou retourne la chaîne telle quelle si elle ressemble déjà à
 * un identifiant brut.
 */
function extractSpreadsheetId_(urlOrId) {
  var str = String(urlOrId || '').trim();
  var match = /\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/.exec(str);
  if (match) return match[1];
  if (/^[a-zA-Z0-9-_]{20,}$/.test(str)) return str;
  throw new Error(
    'URL ou ID de Google Sheet invalide. Utilisez l\'URL complète ' +
    '(ex: https://docs.google.com/spreadsheets/d/xxxxxxxx/edit).'
  );
}

/**
 * Définit la Google Sheet utilisée comme source des actions PMO. Vérifie
 * que la feuille est accessible avant d'enregistrer le changement.
 * @param {string} urlOrId URL complète ou identifiant de la Google Sheet.
 * @return {{id:string, name:string, url:string}}
 */
function setActiveSpreadsheet(urlOrId) {
  var id = extractSpreadsheetId_(urlOrId);

  var ss;
  try {
    ss = SpreadsheetApp.openById(id);
  } catch (e) {
    throw new Error('Impossible d\'ouvrir cette Google Sheet. Vérifiez l\'URL et vos droits d\'accès.');
  }

  PropertiesService.getScriptProperties().setProperty(ACTIVE_SHEET_PROPERTY, id);
  _activeSpreadsheetIdMemo = id;
  invalidateCache(); // le cache en mémoire appartenait à l'ancienne feuille active

  return { id: id, name: ss.getName(), url: ss.getUrl() };
}

/**
 * Équivalent de setActiveSpreadsheet, à exécuter manuellement depuis
 * l'éditeur Apps Script pour un premier réglage sans écran de config.
 */
function setSpreadsheetId(urlOrId) {
  var info = setActiveSpreadsheet(urlOrId);
  Logger.log('Google Sheet active : "' + info.name + '" (' + info.id + ')');
}

/** Informations sur le projet actif (utilisable par un futur écran de configuration). */
function getActiveProjectInfo() {
  var id = getActiveSpreadsheetId_();
  if (!id) return { configured: false, id: null, name: null, url: null };

  try {
    var ss = SpreadsheetApp.openById(id);
    return { configured: true, id: id, name: ss.getName(), url: ss.getUrl() };
  } catch (e) {
    return { configured: false, id: null, name: null, url: null };
  }
}
