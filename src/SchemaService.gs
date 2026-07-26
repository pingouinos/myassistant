/**
 * SchemaService.gs
 * -----------------------------------------------------------------------
 * Détermine dynamiquement la structure de la feuille "Tasks" en lisant
 * sa ligne d'en-têtes, sans jamais coder en dur des numéros de colonnes.
 *
 * C'est ce mécanisme qui permet d'ajouter, renommer ou réordonner des
 * colonnes dans la Google Sheet sans casser l'application : les colonnes
 * reconnues (voir FIELD_SYNONYMS dans Config.gs) alimentent les champs
 * "métier" du planning, et toute colonne non reconnue devient
 * automatiquement un champ personnalisé affiché dans le formulaire.
 * -----------------------------------------------------------------------
 */

/**
 * Retourne le schéma courant de la feuille Tasks :
 * {
 *   map: { id: {header, index}, name: {...}, start: {...}, ... },
 *   extra: [ {header, index}, ... ],
 *   columnCount: number
 * }
 * @param {boolean} forceRefresh Si true, ignore le cache et relit la feuille.
 */
function getSchema_(forceRefresh) {
  if (!forceRefresh) {
    var cached = cacheGet_(CACHE_KEYS.SCHEMA);
    if (cached) return cached;
  }

  var sheet = getTasksSheet_();
  var lastCol = sheet.getLastColumn();
  if (lastCol === 0) {
    throw new Error('La feuille "' + SHEET_NAME + '" est vide : ajoutez au moins une ligne d\'en-têtes en première ligne.');
  }

  var rawHeaders = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  var map = {};
  var extra = [];

  rawHeaders.forEach(function (rawHeader, index) {
    var header = String(rawHeader || '').trim();
    if (!header) return; // colonne sans en-tête : ignorée

    var norm = normalizeKey_(header);
    var matchedKey = null;
    for (var key in FIELD_SYNONYMS) {
      if (FIELD_SYNONYMS[key].indexOf(norm) !== -1) {
        matchedKey = key;
        break;
      }
    }

    if (matchedKey && !map[matchedKey]) {
      map[matchedKey] = { header: header, index: index };
    } else {
      extra.push({ header: header, index: index });
    }
  });

  var missing = REQUIRED_FIELDS.filter(function (f) { return !map[f]; });
  if (missing.length > 0) {
    throw new Error(
      'Colonnes requises introuvables dans la feuille "' + SHEET_NAME + '" : ' + missing.join(', ') +
      '. Vérifiez les en-têtes de la ligne 1 (ex: ID, Tâche, Date Début, Date Fin).'
    );
  }

  var schema = { map: map, extra: extra, columnCount: lastCol };
  cacheSet_(CACHE_KEYS.SCHEMA, schema, SCHEMA_CACHE_TTL_SECONDS);
  return schema;
}

/**
 * Raccourci utilitaire pour récupérer l'objet Sheet des tâches, dans la
 * Google Sheet actuellement configurée comme projet actif (voir
 * ProjectConfig.gs). Contrairement à un script lié à une feuille, ce
 * script est autonome : la feuille cible n'est jamais déduite du
 * contexte d'exécution, toujours résolue explicitement par ID.
 */
function getTasksSheet_() {
  var id = getActiveSpreadsheetId_();
  if (!id) {
    throw new Error('Aucune Google Sheet source configurée. Utilisez le bouton "⚙️" pour en sélectionner une.');
  }

  var ss;
  try {
    ss = SpreadsheetApp.openById(id);
  } catch (e) {
    throw new Error('Impossible d\'ouvrir la Google Sheet configurée. Vérifiez vos droits d\'accès ou changez de feuille source.');
  }

  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    throw new Error(
      'Feuille "' + SHEET_NAME + '" introuvable dans "' + ss.getName() + '". ' +
      'Utilisez le bouton "➕ Créer un exemple" dans l\'écran de configuration pour la générer automatiquement.'
    );
  }
  return sheet;
}
