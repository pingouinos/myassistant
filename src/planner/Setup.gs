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
 * planning sur 4 phases, dans le projet actif. Une "phase" est ici une
 * tâche comme une autre (sans Parent) — il n'existe qu'un seul mécanisme
 * de hiérarchie, la colonne "Parent" (comme dans MS Project : une phase
 * n'est qu'une tâche récapitulative de plus haut niveau). L'exemple
 * démontre aussi une sous-tâche imbriquée sur deux niveaux ("Development"
 * a lui-même deux enfants) pour illustrer que la profondeur est libre.
 * Si la feuille existe déjà et que `overwrite` n'est pas true, ne fait
 * rien et le signale (pour laisser le client demander confirmation avant
 * d'écraser des données).
 * @param {boolean=} overwrite Si true, efface une feuille "Tasks" existante.
 * @return {{created:boolean, alreadyExisted:boolean}}
 */
function setupSampleSheet(overwrite) {
  var id = getActiveSpreadsheetId_();
  if (!id) throw new Error('No source Google Sheet configured.');
  assertIsAdmin_(); // écrase potentiellement des données existantes (voir `overwrite`) : réservé aux administrateurs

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

  var headers = ['ID', 'Task', 'Parent', 'Start Date', 'End Date', 'Progress', 'Dependencies', 'Resource', 'Color', 'Notes'];

  var today = new Date();
  function d(offsetDays) {
    var dt = new Date(today);
    dt.setDate(dt.getDate() + offsetDays);
    return dt;
  }

  // Dates enchaînées de façon cohérente avec la règle d'auto-scheduling
  // (le début d'une tâche = la fin la plus tardive de ses dépendances) et
  // avec le rollup des tâches parentes (dates min/max + avancement moyen
  // pondéré par la durée des enfants) — voir recomputeParentRollups_ dans
  // DataService.gs — pour que l'exemple n'auto-décale rien au premier
  // chargement et affiche déjà les bonnes valeurs sur les phases.
  var rows = [
    // Phase 1 - Preparation : rollup de T2/T3/T4 -> d(0)-d(5), avancement
    // pondéré (2j*100 + 3j*60 + 1j*0) / 6j ≈ 63.
    ['T1', 'Phase 1 - Preparation', '', d(0), d(5), 63, '', '', '', ''],
    ['T2', 'Project scoping', 'T1', d(0), d(2), 100, '', 'Alice', '#4f8cff', ''],
    ['T3', 'Requirements document', 'T1', d(2), d(5), 60, 'T2', 'Alice', '#4f8cff', ''],
    ['T4', 'Client sign-off', 'T1', d(5), d(5), 0, 'T3', 'Bob', '#4f8cff', ''], // jalon (durée nulle)

    // Phase 2 - Design : rollup de T6/T7 -> d(5)-d(9).
    ['T5', 'Phase 2 - Design', '', d(5), d(9), 0, '', '', '', ''],
    ['T6', 'UI mockups', 'T5', d(5), d(9), 0, 'T4', 'Chloe', '#f5a623', ''],
    ['T7', 'Technical architecture', 'T5', d(5), d(8), 0, 'T4', 'David', '#f5a623', ''],

    // Phase 3 - Build : rollup de T9/T12 -> d(9)-d(23). "Development" (T9)
    // est elle-même une tâche parente de T10/T11 (sous-tâches sur 2 niveaux).
    ['T8', 'Phase 3 - Build', '', d(9), d(23), 0, '', '', '', ''],
    ['T9', 'Development', 'T8', d(9), d(19), 0, '', '', '', ''],
    ['T10', 'Backend implementation', 'T9', d(9), d(15), 0, 'T6,T7', 'David', '#7ed321', ''],
    ['T11', 'Frontend implementation', 'T9', d(9), d(19), 0, 'T6,T7', 'David', '#7ed321', ''],
    ['T12', 'Testing & QA', 'T8', d(19), d(23), 0, 'T9', 'Bob, Chloe', '#7ed321', ''], // dépend de la tâche parente T9

    // Phase 4 - Launch : rollup de T14 -> d(23)-d(23).
    ['T13', 'Phase 4 - Launch', '', d(23), d(23), 0, '', '', '', ''],
    ['T14', 'Go live', 'T13', d(23), d(23), 0, 'T12', 'Alice', '#d0021b', ''] // jalon (durée nulle)
  ];

  sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold').setBackground('#f1f3f4');
  sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
  sheet.getRange(2, 4, rows.length, 2).setNumberFormat('yyyy-mm-dd');
  sheet.setFrozenRows(1);
  sheet.autoResizeColumns(1, headers.length);

  // Onglet de référence "Resources" (facultatif), créé seulement s'il
  // n'existe pas déjà — on ne l'écrase jamais automatiquement, même en
  // mode `overwrite`, pour ne pas perdre une liste que l'utilisateur
  // aurait déjà personnalisée.
  if (!ss.getSheetByName(RESOURCES_SHEET_NAME)) {
    var resourcesSheet = ss.insertSheet(RESOURCES_SHEET_NAME);
    resourcesSheet.getRange(1, 1, 1, 1).setValues([['Name']]).setFontWeight('bold').setBackground('#f1f3f4');
    resourcesSheet.getRange(2, 1, 4, 1).setValues([['Alice'], ['Bob'], ['Chloe'], ['David']]);
    resourcesSheet.setFrozenRows(1);
    resourcesSheet.autoResizeColumns(1, 1);
  }

  clearAllCaches_();
  return { created: true, alreadyExisted: alreadyExisted };
}

/** Vide tous les caches serveur du projet actif (utile après une modification manuelle de la feuille). */
function clearAllCaches_() {
  cacheRemove_(CACHE_KEYS.SCHEMA);
  cacheRemove_(CACHE_KEYS.TASKS);
  cacheRemove_(CACHE_KEYS.IDROWMAP);
  cacheRemove_(CACHE_KEYS.RESOURCES);
  cacheRemove_(CACHE_KEYS.ADMINS);
}
