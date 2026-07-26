/**
 * Setup.gs
 * -----------------------------------------------------------------------
 * Initialisation des données de démonstration dans la feuille "Tasks"
 * du projet actuellement actif (voir ProjectConfig.gs). Appelée depuis
 * l'écran de configuration de l'application ("➕ Créer un exemple").
 * -----------------------------------------------------------------------
 */

/**
 * Crée la feuille "Tasks" avec des en-têtes standard et un exemple de
 * planning sur 4 phases, dans le projet actif. Si la feuille existe déjà
 * et que `overwrite` n'est pas true, ne fait rien et le signale (pour
 * laisser le client demander confirmation avant d'écraser des données).
 * @param {boolean=} overwrite Si true, efface une feuille "Tasks" existante.
 * @return {{created:boolean, alreadyExisted:boolean}}
 */
function setupSampleSheet(overwrite) {
  var id = getActiveSpreadsheetId_();
  if (!id) throw new Error('Aucune Google Sheet source configurée.');

  var ss = SpreadsheetApp.openById(id);
  var sheet = ss.getSheetByName(SHEET_NAME);
  var alreadyExisted = !!sheet;

  if (alreadyExisted && !overwrite) {
    return { created: false, alreadyExisted: true };
  }

  if (sheet) {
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
  return { created: true, alreadyExisted: alreadyExisted };
}

/** Vide tous les caches serveur du projet actif (utile après une modification manuelle de la feuille). */
function clearAllCaches_() {
  cacheRemove_(CACHE_KEYS.SCHEMA);
  cacheRemove_(CACHE_KEYS.TASKS);
  cacheRemove_(CACHE_KEYS.IDROWMAP);
}
