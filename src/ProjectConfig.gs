/**
 * ProjectConfig.gs
 * -----------------------------------------------------------------------
 * Gère la Google Sheet "active" (la source de données courante), de
 * façon à ce qu'un seul et même déploiement de cette application puisse
 * servir plusieurs projets/plannings : au lieu d'un identifiant figé
 * dans le code, l'ID de la feuille active est stocké dans les
 * propriétés de script et peut être changé depuis l'application elle-même
 * (bouton ⚙️ "Changer de feuille source" = le "mode admin").
 *
 * ⚠️ Sécurité : ce réglage est global au déploiement (partagé par tous
 * les visiteurs) et n'importe quel visiteur ayant accès à la web app
 * peut potentiellement le changer. Si votre web app est déployée avec
 * un accès large ("Tout le monde"), restreignez plutôt l'accès (ex:
 * "Uniquement moi" ou votre domaine) dans le déploiement — voir README.
 * -----------------------------------------------------------------------
 */

var ACTIVE_SHEET_PROPERTY = 'ACTIVE_SPREADSHEET_ID';

// Mémorise l'ID actif le temps d'une exécution de script (une requête)
// pour éviter de relire PropertiesService à chaque accès au cache.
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
    'URL ou identifiant de Google Sheet invalide. Collez l\'URL complète de la feuille ' +
    '(ex: https://docs.google.com/spreadsheets/d/xxxxxxxx/edit).'
  );
}

/**
 * Définit la Google Sheet utilisée comme source de données. Vérifie que
 * la feuille est accessible avant d'enregistrer le changement. Appelée
 * par le client depuis l'écran de configuration ("mode admin").
 * @param {string} urlOrId URL complète ou identifiant de la Google Sheet.
 * @return {{id:string, name:string, url:string}}
 */
function setActiveSpreadsheet(urlOrId) {
  var id = extractSpreadsheetId_(urlOrId);

  var ss;
  try {
    ss = SpreadsheetApp.openById(id);
  } catch (e) {
    throw new Error('Impossible d\'ouvrir cette Google Sheet. Vérifiez l\'URL et que vous y avez bien accès.');
  }

  PropertiesService.getScriptProperties().setProperty(ACTIVE_SHEET_PROPERTY, id);
  _activeSpreadsheetIdMemo = id;
  clearAllCaches_(); // les caches en mémoire appartiennent à l'ancien projet actif

  return { id: id, name: ss.getName(), url: ss.getUrl() };
}

/**
 * Équivalent de setActiveSpreadsheet, à exécuter manuellement depuis
 * l'éditeur Apps Script (sélectionner la fonction dans la liste
 * déroulante puis "Exécuter") pour un premier réglage sans passer par
 * l'interface web.
 */
function setSpreadsheetId(urlOrId) {
  var info = setActiveSpreadsheet(urlOrId);
  Logger.log('Feuille active : "' + info.name + '" (' + info.id + ')');
}

/**
 * Informations sur le projet actif, utilisées par le client au chargement
 * pour savoir s'il doit afficher l'écran de configuration ou le planning.
 * @return {{configured:boolean, id:?string, name:?string, url:?string}}
 */
function getActiveProjectInfo() {
  var id = getActiveSpreadsheetId_();
  if (!id) return { configured: false, id: null, name: null, url: null };

  try {
    var ss = SpreadsheetApp.openById(id);
    return { configured: true, id: id, name: ss.getName(), url: ss.getUrl() };
  } catch (e) {
    // La feuille configurée n'est plus accessible (supprimée, droits révoqués...).
    return { configured: false, id: null, name: null, url: null };
  }
}
