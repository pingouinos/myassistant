/**
 * RegistryValidation.gs
 * -----------------------------------------------------------------------
 * Pose une validation de données (listes déroulantes) sur les colonnes
 * Projet/Thème/Sous-thème de l'onglet Documents, à partir du référentiel
 * (Registry.gs) — voir issue GitHub #6. Même mécanique que la copie de ce
 * fichier dans backlog/ (voir son en-tête) : Google Sheets ne permet pas
 * de validation de liste pointant directement vers un autre classeur, d'où
 * la copie locale dans un onglet caché (`_RegistryValidation`) plutôt que
 * de viser le référentiel directement. `setAllowInvalid(true)` pour ne
 * jamais rejeter rétroactivement une valeur déjà en place.
 *
 * À relancer manuellement (menu "🔽 Mettre à jour les listes déroulantes")
 * après toute modification du référentiel : la copie locale n'est pas
 * synchronisée en direct.
 * -----------------------------------------------------------------------
 */

var VALIDATION_HELPER_TAB = '_RegistryValidation';
var VALIDATION_ROW_BUFFER = 500;

/** Point d'entrée menu (voir onOpen dans Code.gs). */
function refreshRegistryValidationUI() {
  var result = refreshRegistryValidation();
  SpreadsheetApp.getUi().alert(
    'Listes déroulantes mises à jour',
    result.projets + ' projet(s), ' + result.themes + ' thème(s), ' + result.sousThemes + ' sous-thème(s) distinct(s).',
    SpreadsheetApp.getUi().ButtonSet.OK
  );
}

function refreshRegistryValidation() {
  var projects = getProjectsRegistry_(true);
  var themes = getThemesRegistry_(true);

  var noms = uniqueNonEmpty_(projects.map(function (p) { return p.nom; }));
  var themeValues = uniqueNonEmpty_(themes.map(function (t) { return t.theme; }));
  var sousThemeValues = uniqueNonEmpty_(themes.map(function (t) { return t.sousTheme; }));

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var helper = ss.getSheetByName(VALIDATION_HELPER_TAB) || ss.insertSheet(VALIDATION_HELPER_TAB);
  helper.clear();
  writeHelperColumn_(helper, 1, 'Projets (miroir référentiel, généré — ne pas éditer)', noms);
  writeHelperColumn_(helper, 2, 'Thèmes', themeValues);
  writeHelperColumn_(helper, 3, 'Sous-thèmes', sousThemeValues);
  helper.hideSheet();

  var docsSheet = ss.getSheetByName(CONFIG.ONGLET_DOCS);
  if (!docsSheet) throw new Error("Onglet '" + CONFIG.ONGLET_DOCS + "' introuvable.");
  var headers = getHeaderMap(docsSheet);
  var colProjet = headers['project name'] ?? headers['project'] ?? headers['projet'];
  var colTheme = headers['theme'] ?? headers['thème'];
  var colSousTheme = headers['sub theme'] ?? headers['subtheme'] ?? headers['sous-thème'] ?? headers['sous theme'];

  var numRows = Math.max(docsSheet.getLastRow() + VALIDATION_ROW_BUFFER, VALIDATION_ROW_BUFFER);
  applyOrClearValidation_(docsSheet, colProjet, numRows, helper, 1, noms.length);
  applyOrClearValidation_(docsSheet, colTheme, numRows, helper, 2, themeValues.length);
  applyOrClearValidation_(docsSheet, colSousTheme, numRows, helper, 3, sousThemeValues.length);

  return { projets: noms.length, themes: themeValues.length, sousThemes: sousThemeValues.length };
}

function writeHelperColumn_(helper, colIndex, label, values) {
  helper.getRange(1, colIndex).setValue(label);
  if (values.length > 0) {
    helper.getRange(2, colIndex, values.length, 1).setValues(values.map(function (v) { return [v]; }));
  }
}

function applyOrClearValidation_(targetSheet, colIndex, numRows, helper, helperCol, valueCount) {
  if (colIndex === undefined) return; // colonne absente de cet onglet, rien à faire
  var targetRange = targetSheet.getRange(2, colIndex + 1, numRows, 1);
  if (valueCount === 0) {
    targetRange.clearDataValidations();
    return;
  }
  var rule = SpreadsheetApp.newDataValidation()
    .requireValueInRange(helper.getRange(2, helperCol, valueCount, 1), true)
    .setAllowInvalid(true)
    .build();
  targetRange.setDataValidation(rule);
}

/** Normalise/dédoublonne une liste de valeurs (ordre conservé, vides ignorées). */
function uniqueNonEmpty_(values) {
  var seen = {};
  var out = [];
  values.forEach(function (v) {
    var trimmed = String(v || '').trim();
    if (!trimmed || seen[trimmed]) return;
    seen[trimmed] = true;
    out.push(trimmed);
  });
  return out;
}
