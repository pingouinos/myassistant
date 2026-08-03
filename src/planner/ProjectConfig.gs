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
    'Invalid Google Sheet URL or ID. Paste the full sheet URL ' +
    '(e.g. https://docs.google.com/spreadsheets/d/xxxxxxxx/edit).'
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
  // Changer de feuille source affecte tout le monde utilisant ce
  // déploiement : si le projet actif a déjà une liste d'administrateurs,
  // seul un administrateur peut le faire (sinon n'importe quel visiteur
  // en lecture seule pourrait rediriger l'application vers sa propre
  // feuille, contournant toute la restriction).
  if (getActiveSpreadsheetId_() && getProjectAdmins_(false).length && !isCurrentUserAdmin_()) {
    throw new Error('You do not have edit access to this project. Ask a project admin for access.');
  }

  var id = extractSpreadsheetId_(urlOrId);

  var ss;
  try {
    ss = SpreadsheetApp.openById(id);
  } catch (e) {
    throw new Error('Could not open this Google Sheet. Check the URL and that you have access to it.');
  }

  PropertiesService.getScriptProperties().setProperty(ACTIVE_SHEET_PROPERTY, id);
  _activeSpreadsheetIdMemo = id;
  clearAllCaches_(); // les caches en mémoire appartiennent à l'ancien projet actif

  // isAdmin est réévalué contre la liste d'administrateurs de LA NOUVELLE
  // feuille (déjà active à ce stade) : basculer vers un projet qui a sa
  // propre liste ne garantit pas d'y être soi-même administrateur.
  return { id: id, name: ss.getName(), url: ss.getUrl(), isAdmin: isCurrentUserAdmin_(), currentUserEmail: getCurrentUserEmail_() };
}

/**
 * Équivalent de setActiveSpreadsheet, à exécuter manuellement depuis
 * l'éditeur Apps Script (sélectionner la fonction dans la liste
 * déroulante puis "Exécuter") pour un premier réglage sans passer par
 * l'interface web.
 */
function setSpreadsheetId(urlOrId) {
  var info = setActiveSpreadsheet(urlOrId);
  Logger.log('Active sheet: "' + info.name + '" (' + info.id + ')');
}

/**
 * Informations sur le projet actif, utilisées par le client au chargement
 * pour savoir s'il doit afficher l'écran de configuration ou le planning.
 * Inclut aussi le statut d'administrateur de l'utilisateur courant (voir
 * isCurrentUserAdmin_) : le client s'en sert pour basculer en lecture
 * seule (masquer/désactiver les contrôles d'édition) si ce n'est pas un
 * administrateur reconnu.
 * @return {{configured:boolean, id:?string, name:?string, url:?string, isAdmin:boolean, currentUserEmail:string}}
 */
function getActiveProjectInfo() {
  var id = getActiveSpreadsheetId_();
  if (!id) return { configured: false, id: null, name: null, url: null, isAdmin: true, currentUserEmail: getCurrentUserEmail_() };

  try {
    var ss = SpreadsheetApp.openById(id);
    return {
      configured: true, id: id, name: ss.getName(), url: ss.getUrl(),
      isAdmin: isCurrentUserAdmin_(),
      currentUserEmail: getCurrentUserEmail_()
    };
  } catch (e) {
    // La feuille configurée n'est plus accessible (supprimée, droits révoqués...).
    return { configured: false, id: null, name: null, url: null, isAdmin: true, currentUserEmail: getCurrentUserEmail_() };
  }
}

/**
 * E-mail du compte Google qui exécute la requête courante, ou '' s'il
 * n'est pas identifiable (déploiement en accès "Anyone, even anonymous" —
 * voir la note de sécurité en tête de fichier : la gestion d'administrateurs
 * ne peut fonctionner qu'avec un accès authentifié).
 */
function getCurrentUserEmail_() {
  try {
    return String(Session.getActiveUser().getEmail() || '').toLowerCase();
  } catch (e) {
    return '';
  }
}

/**
 * Point d'entrée appelé par le client (écran de configuration) pour
 * afficher la liste d'administrateurs actuelle. Volontairement accessible
 * à tout visiteur (pas seulement aux admins) : consulter la liste ne
 * révèle rien de sensible, et un non-admin doit pouvoir savoir qui
 * contacter pour demander l'accès. Seule la modification (setProjectAdmins)
 * est restreinte.
 * @return {string[]}
 */
function getProjectAdmins() {
  return getProjectAdmins_(false);
}

/**
 * Lit la liste des administrateurs du projet actif depuis l'onglet
 * "Admins" (une adresse par ligne, voir ADMINS_SHEET_NAME dans Config.gs).
 * Onglet facultatif : s'il n'existe pas ou est vide, retourne une liste
 * vide — traitée comme "pas de restriction" par isCurrentUserAdmin_.
 * @param {boolean=} forceRefresh Si true, ignore le cache et relit l'onglet.
 * @return {string[]} Adresses e-mail en minuscules.
 */
function getProjectAdmins_(forceRefresh) {
  if (!forceRefresh) {
    var cached = cacheGet_(CACHE_KEYS.ADMINS);
    if (cached) return cached;
  }

  var id = getActiveSpreadsheetId_();
  if (!id) return [];

  var ss = SpreadsheetApp.openById(id);
  var sheet = ss.getSheetByName(ADMINS_SHEET_NAME);
  if (!sheet) return [];

  var lastRow = sheet.getLastRow();
  var emails = [];
  if (lastRow >= 2) {
    var seen = {};
    sheet.getRange(2, 1, lastRow - 1, 1).getValues().forEach(function (row) {
      var email = String(row[0] || '').trim().toLowerCase();
      if (email && !seen[email]) { seen[email] = true; emails.push(email); }
    });
  }

  cacheSet_(CACHE_KEYS.ADMINS, emails, SCHEMA_CACHE_TTL_SECONDS);
  return emails;
}

/**
 * Vrai si l'utilisateur courant peut administrer le projet actif (créer/
 * modifier/supprimer des tâches, changer la feuille source...) : soit la
 * liste d'administrateurs est vide (aucune restriction configurée), soit
 * son e-mail y figure. Si le déploiement est en accès anonyme (e-mail non
 * identifiable) ET qu'une liste d'administrateurs existe, l'utilisateur
 * est traité comme non-admin (lecture seule) par sécurité.
 */
function isCurrentUserAdmin_() {
  var admins = getProjectAdmins_(false);
  if (!admins.length) return true;
  var email = getCurrentUserEmail_();
  return !!email && admins.indexOf(email) !== -1;
}

/** Lève une erreur explicite si l'utilisateur courant n'est pas administrateur du projet actif. Sert de garde-fou côté serveur pour toutes les écritures (voir DataService.gs). */
function assertIsAdmin_() {
  if (!isCurrentUserAdmin_()) {
    throw new Error('You do not have edit access to this project. Ask a project admin for access.');
  }
}

/**
 * Remplace la liste des administrateurs du projet actif. Réservé aux
 * administrateurs existants — sauf si la liste actuelle est vide (aucune
 * restriction encore configurée), pour permettre le tout premier réglage
 * sans se verrouiller soi-même dehors. Appelée depuis l'écran de
 * configuration.
 * @param {string[]} emails
 * @return {string[]} La liste effectivement enregistrée (normalisée).
 */
function setProjectAdmins(emails) {
  var id = getActiveSpreadsheetId_();
  if (!id) throw new Error('No active project configured.');

  var currentAdmins = getProjectAdmins_(false);
  if (currentAdmins.length && !isCurrentUserAdmin_()) {
    throw new Error('You do not have edit access to this project. Ask a project admin for access.');
  }

  var normalized = (Array.isArray(emails) ? emails : [])
    .map(function (e) { return String(e || '').trim().toLowerCase(); })
    .filter(function (e, idx, arr) { return e && arr.indexOf(e) === idx; });

  var ss = SpreadsheetApp.openById(id);
  var sheet = ss.getSheetByName(ADMINS_SHEET_NAME);
  if (sheet) {
    sheet.clear();
  } else {
    sheet = ss.insertSheet(ADMINS_SHEET_NAME);
  }
  sheet.getRange(1, 1, 1, 1).setValues([['Email']]).setFontWeight('bold').setBackground('#f1f3f4');
  if (normalized.length) {
    sheet.getRange(2, 1, normalized.length, 1).setValues(normalized.map(function (e) { return [e]; }));
  }
  sheet.setFrozenRows(1);

  cacheSet_(CACHE_KEYS.ADMINS, normalized, SCHEMA_CACHE_TTL_SECONDS);
  return normalized;
}
