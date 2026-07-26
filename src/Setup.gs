/**
 * Setup.gs
 * -----------------------------------------------------------------------
 * Menu personnalisé dans Google Sheets pour initialiser la feuille de
 * données et faciliter la prise en main de l'application.
 * -----------------------------------------------------------------------
 */

/** Ajoute le menu "📅 Planning" à l'ouverture de la feuille de calcul. */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('📅 Planning')
    .addItem('Initialiser la feuille "Tasks"', 'setupSampleSheet')
    .addItem('Ouvrir l\'application (aperçu)', 'showAppDialog_')
    .addSeparator()
    .addItem('Vider le cache serveur', 'clearAllCaches_')
    .addToUi();
}

/**
 * Crée (ou réinitialise) la feuille "Tasks" avec des en-têtes standard et
 * un exemple de planning sur 4 phases. Point de départ recommandé pour
 * découvrir l'application : les colonnes utilisées ici correspondent aux
 * synonymes déclarés dans FIELD_SYNONYMS (Config.gs).
 */
function setupSampleSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var ui = SpreadsheetApp.getUi();
  var sheet = ss.getSheetByName(SHEET_NAME);

  if (sheet) {
    var response = ui.alert(
      'La feuille "' + SHEET_NAME + '" existe déjà',
      'Voulez-vous la remplacer par un jeu de données d\'exemple ? Son contenu actuel sera effacé.',
      ui.ButtonSet.YES_NO
    );
    if (response !== ui.Button.YES) return;
    sheet.clear();
  } else {
    sheet = ss.insertSheet(SHEET_NAME);
  }

  var headers = ['ID', 'Tâche', 'Groupe', 'Date Début', 'Date Fin', 'Avancement', 'Dépendances', 'Ressource', 'Couleur', 'Notes'];

  var today = new Date();
  function d(offsetDays) {
    var dt = new Date(today);
    dt.setDate(dt.getDate() + offsetDays);
    return dt;
  }

  var rows = [
    ['T1', 'Cadrage du projet', 'Phase 1 - Préparation', d(0), d(2), 100, '', 'Alice', '#4f8cff', ''],
    ['T2', 'Rédaction du cahier des charges', 'Phase 1 - Préparation', d(2), d(5), 60, 'T1', 'Alice', '#4f8cff', ''],
    ['T3', 'Validation client', 'Phase 1 - Préparation', d(5), d(6), 0, 'T2', 'Bob', '#4f8cff', ''],
    ['T4', 'Maquettes UI', 'Phase 2 - Conception', d(6), d(10), 0, 'T3', 'Chloé', '#f5a623', ''],
    ['T5', 'Architecture technique', 'Phase 2 - Conception', d(6), d(9), 0, 'T3', 'David', '#f5a623', ''],
    ['T6', 'Développement', 'Phase 3 - Réalisation', d(10), d(20), 0, 'T4,T5', 'David', '#7ed321', ''],
    ['T7', 'Tests & recette', 'Phase 3 - Réalisation', d(20), d(24), 0, 'T6', 'Bob', '#7ed321', ''],
    ['T8', 'Mise en production', 'Phase 4 - Livraison', d(24), d(25), 0, 'T7', 'Alice', '#d0021b', '']
  ];

  sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold').setBackground('#f1f3f4');
  sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
  sheet.getRange(2, 4, rows.length, 2).setNumberFormat('yyyy-mm-dd');
  sheet.setFrozenRows(1);
  sheet.autoResizeColumns(1, headers.length);

  clearAllCaches_();
  ui.alert('La feuille "' + SHEET_NAME + '" est prête avec un exemple de planning. Vous pouvez maintenant déployer/ouvrir l\'application web.');
}

/** Vide tous les caches serveur de l'application (utile après une modification manuelle de la feuille). */
function clearAllCaches_() {
  cacheRemove_(CACHE_KEYS.SCHEMA);
  cacheRemove_(CACHE_KEYS.TASKS);
  cacheRemove_(CACHE_KEYS.IDROWMAP);
}

/** Ouvre l'application dans une boîte de dialogue modale, pratique pour tester sans déployer de web app. */
function showAppDialog_() {
  var html = HtmlService.createTemplateFromFile('Index').evaluate().setWidth(1300).setHeight(820);
  SpreadsheetApp.getUi().showModalDialog(html, 'Planning de projet');
}
