/**
 * RegistryValidation.gs
 * -----------------------------------------------------------------------
 * Pose une validation de données (liste déroulante) sur la colonne Projet
 * de l'onglet ACTIONS, à partir des noms du référentiel (Registry.gs) —
 * voir issue GitHub #6. Google Sheets ne permet pas de validation de liste
 * pointant directement vers un autre classeur : on recopie donc les noms
 * dans un onglet caché de CETTE feuille (`_RegistryValidation`) plutôt que
 * de viser le référentiel directement.
 *
 * `setAllowInvalid(true)` est volontaire : le but est de limiter les
 * fautes de frappe à la *saisie* (liste déroulante proposée), pas de
 * rejeter rétroactivement les valeurs déjà en place qui ne
 * correspondraient pas exactement au référentiel — la résolution
 * insensible aux accents/casse (`resolveProject_`) reste la seule
 * validation stricte.
 *
 * À relancer manuellement (refreshRegistryValidation() depuis l'éditeur
 * Apps Script) après toute modification du référentiel : la copie locale
 * n'est pas synchronisée en direct.
 * -----------------------------------------------------------------------
 */

var VALIDATION_HELPER_TAB = '_RegistryValidation';
var VALIDATION_ROW_BUFFER = 500;

function refreshRegistryValidation() {
  var projects = getProjectsRegistry_(true);
  var noms = uniqueNonEmpty_(projects.map(function (p) { return p.nom; }));

  var sheet = getTargetSheet();
  var ss = sheet.getParent();
  var helper = ss.getSheetByName(VALIDATION_HELPER_TAB) || ss.insertSheet(VALIDATION_HELPER_TAB);
  helper.clear();
  helper.getRange(1, 1).setValue('Projets (miroir du référentiel, généré — ne pas éditer)');
  if (noms.length > 0) {
    helper.getRange(2, 1, noms.length, 1).setValues(noms.map(function (n) { return [n]; }));
  }
  helper.hideSheet();

  var mapping = getColumnMapping(sheet);
  if (mapping.projet === -1) {
    throw new Error("Colonne 'Projet' introuvable dans l'onglet " + CONFIG.SHEET_NAME + ".");
  }

  var numRows = Math.max(sheet.getLastRow() + VALIDATION_ROW_BUFFER, VALIDATION_ROW_BUFFER);
  var targetRange = sheet.getRange(2, mapping.projet + 1, numRows, 1);

  if (noms.length === 0) {
    targetRange.clearDataValidations();
    Logger.log('Référentiel sans projet : validation retirée (liste vide).');
    return { projets: 0 };
  }

  var rule = SpreadsheetApp.newDataValidation()
    .requireValueInRange(helper.getRange(2, 1, noms.length, 1), true)
    .setAllowInvalid(true)
    .build();
  targetRange.setDataValidation(rule);

  Logger.log('Validation Projet posée sur ' + numRows + ' lignes, ' + noms.length + ' projet(s) dans la liste.');
  return { projets: noms.length };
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
