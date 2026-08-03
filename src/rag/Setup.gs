/**
 * Setup.gs
 * -----------------------------------------------------------------------
 * Création des onglets Documents/Emails/Agenda attendus par Code.gs
 * (CONFIG.ONGLET_DOCS/ONGLET_EMAILS/ONGLET_AGENDA) dans la Google Sheet
 * active — rag étant un script "container-bound", c'est la feuille à
 * laquelle ce script est lié (Extensions > Apps Script). À exécuter une
 * seule fois, via le menu "🤖 Parsing PMO > Créer les onglets manquants"
 * (ou directement setupRagSheets() depuis l'éditeur Apps Script).
 * -----------------------------------------------------------------------
 */

/** Point d'entrée du menu (voir onOpen dans Code.gs) : lance la création et affiche un résumé. */
function setupRagSheetsUI() {
  var result = setupRagSheets();
  var lines = [];
  if (result.created.length) lines.push('Onglets créés : ' + result.created.join(', '));
  if (result.alreadyExisted.length) lines.push('Déjà présents (inchangés) : ' + result.alreadyExisted.join(', '));
  SpreadsheetApp.getUi().alert(lines.join('\n') || 'Rien à faire.');
}

/**
 * Crée les 3 onglets Documents/Emails/Agenda avec les en-têtes attendus,
 * uniquement s'ils n'existent pas déjà — ne touche jamais un onglet déjà
 * présent, pour ne jamais écraser des données existantes.
 * @return {{created:string[], alreadyExisted:string[]}}
 */
function setupRagSheets() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var created = [];
  var alreadyExisted = [];

  // "Parsing Mode", "URL Fichier", "Nom du fichier", "Content" : noms
  // choisis pour correspondre exactement à l'un des synonymes reconnus par
  // getHeaderMap() dans Code.gs (comparaison insensible à la casse mais PAS
  // aux accents/espaces, contrairement à SchemaService.gs dans planner) —
  // "Thème"/"Sous-thème"/"Logiciel" ne sont eux jamais lus par le script,
  // ce sont de simples métadonnées de classement saisies à la main.
  createTabIfMissing_(ss, CONFIG.ONGLET_DOCS, [
    'Projet', 'Thème', 'Sous-thème', 'Logiciel', 'Parsing Mode',
    'URL Fichier', 'Nom du fichier', 'Content', 'Statut'
  ], created, alreadyExisted);

  createTabIfMissing_(ss, CONFIG.ONGLET_EMAILS, [
    'Thread ID', 'Projet', 'Dernier message', 'Expéditeur', 'Objet',
    'Contenu', 'Lien', 'Statut'
  ], created, alreadyExisted);

  createTabIfMissing_(ss, CONFIG.ONGLET_AGENDA, [
    'Projet', 'Actif'
  ], created, alreadyExisted);

  return { created: created, alreadyExisted: alreadyExisted };
}

/** Crée un onglet avec ces en-têtes s'il n'existe pas déjà (sinon ne fait rien). */
function createTabIfMissing_(ss, tabName, headers, created, alreadyExisted) {
  if (ss.getSheetByName(tabName)) {
    alreadyExisted.push(tabName);
    return;
  }
  var sheet = ss.insertSheet(tabName);
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold').setBackground('#f1f3f4');
  sheet.setFrozenRows(1);
  sheet.autoResizeColumns(1, headers.length);
  created.push(tabName);
}
