/**
 * PMO Backlog WebApp - Backend Code.gs
 * Support dynamique des colonnes Frequency & Nature
 */

const CONFIG = {
  SHEET_NAME: 'ACTIONS',
  CACHE_KEY: 'PMO_BACKLOG_ACTIONS_DATA_V7', // Réinitialisation du cache serveur
  CACHE_EXPIRATION: 900
};

/** Clé de cache isolée par Google Sheet active (voir ProjectConfig.gs). */
function namespacedCacheKey_() {
  const id = getActiveSpreadsheetId_();
  return CONFIG.CACHE_KEY + (id ? (':' + id) : '');
}

function getTargetSheet() {
  const id = getActiveSpreadsheetId_();
  if (!id) {
    throw new Error(
      "Aucune Google Sheet configurée. Depuis l'éditeur Apps Script, exécutez une fois " +
      "setSpreadsheetId('URL_OU_ID_DE_LA_FEUILLE')."
    );
  }

  let ss;
  try {
    ss = SpreadsheetApp.openById(id);
  } catch (e) {
    throw new Error('Impossible d\'ouvrir la Google Sheet configurée. Vérifiez vos droits d\'accès ou reconfigurez-la.');
  }

  const sheet = ss.getSheetByName(CONFIG.SHEET_NAME);
  if (!sheet) {
    throw new Error("Onglet '" + CONFIG.SHEET_NAME + "' introuvable dans le Google Sheet.");
  }
  return sheet;
}

function doGet(e) {
  return HtmlService.createTemplateFromFile('Index')
    .evaluate()
    .setTitle('PMO Backlog Actions')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1.0');
}

function normalizeStatus(rawStatus) {
  if (!rawStatus) return 'Non commencé';
  const status = String(rawStatus).trim().toLowerCase();

  if (['in progress', 'in-progress', 'en cours', 'ongoing', 'open'].includes(status)) {
    return 'En cours';
  }
  if (['waiting', 'en attente', 'on hold', 'pending'].includes(status)) {
    return 'En attente';
  }
  if (['blocked', 'bloqué', 'stuck'].includes(status)) {
    return 'Bloqué';
  }
  if (['closed', 'done', 'terminé', 'completed', 'finished', 'canceled', 'cancelled'].includes(status)) {
    return 'Terminé';
  }

  return 'Non commencé';
}

/**
 * Cartographie dynamique incluant Frequency & Nature
 */
function getColumnMapping(sheet) {
  const lastCol = sheet.getLastColumn();
  const headers = sheet
    .getRange(1, 1, 1, lastCol)
    .getDisplayValues()[0]
    .map(h => String(h).trim().toLowerCase());

  return {
    id: headers.findIndex(h => h.includes('id') || h === 'no' || h === 'n°'),
    projet: headers.findIndex(h => h.includes('project') || h.includes('projet')),
    description: headers.findIndex(h => h.includes('action') || h.includes('description') || h.includes('title') || h.includes('titre')),
    porteur: headers.findIndex(h => h.includes('owner') || h.includes('porteur') || h.includes('involved') || h.includes('resp')),
    statut: headers.findIndex(h => h.includes('status') || h.includes('statut') || h.includes('state')),
    echeance: headers.findIndex(h => h.includes('due') || h.includes('échéance') || h.includes('echeance') || h.includes('target date')),
    priorite: headers.findIndex(h => h.includes('prio')),
    frequency: headers.findIndex(h => h.includes('frequency') || h.includes('fréquence') || h.includes('recurren')),
    nature: headers.findIndex(h => h.includes('nature') || h.includes('type') || h.includes('category') || h.includes('categor')),
    notes: headers.findIndex(h => h.includes('note') || h.includes('comment'))
  };
}

function getActionsData() {
  const cache = CacheService.getScriptCache();
  const cachedData = cache.get(namespacedCacheKey_());

  if (cachedData) {
    try {
      return JSON.parse(cachedData);
    } catch (e) {}
  }

  return refreshAndGetCacheData();
}

function refreshAndGetCacheData() {
  const sheet = getTargetSheet();
  const lastRow = sheet.getLastRow();
  const lastCol = sheet.getLastColumn();

  if (lastRow <= 1) return [];

  const mapping = getColumnMapping(sheet);
  const values = sheet.getRange(2, 1, lastRow - 1, lastCol).getDisplayValues();

  const actions = values.map((row, index) => {
    const rowIndex = index + 2;

    const project = (mapping.projet !== -1 && row[mapping.projet]) ? row[mapping.projet] : 'Général';
    const description = (mapping.description !== -1 && row[mapping.description]) ? row[mapping.description] : 'Sans description';
    const owner = (mapping.porteur !== -1 && row[mapping.porteur]) ? row[mapping.porteur] : 'Non assigné';
    const rawStatus = (mapping.statut !== -1 && row[mapping.statut]) ? row[mapping.statut] : '';
    const dueDate = (mapping.echeance !== -1 && row[mapping.echeance]) ? row[mapping.echeance] : '';
    const priority = (mapping.priorite !== -1 && row[mapping.priorite]) ? row[mapping.priorite] : 'Moyenne';
    const frequency = (mapping.frequency !== -1 && row[mapping.frequency]) ? row[mapping.frequency] : '';
    const nature = (mapping.nature !== -1 && row[mapping.nature]) ? row[mapping.nature] : '';
    const notes = (mapping.notes !== -1 && row[mapping.notes]) ? row[mapping.notes] : '';

    const explicitId = (mapping.id !== -1 && row[mapping.id]) ? row[mapping.id] : null;
    const actionId = explicitId || ('ACT-' + rowIndex);

    return {
      rowIndex: rowIndex,
      id: actionId,
      projet: project,
      description: description,
      porteur: owner,
      dateEcheance: dueDate,
      statut: normalizeStatus(rawStatus),
      priorite: priority,
      frequency: frequency,
      nature: nature,
      commentaires: notes
    };
  });

  const cache = CacheService.getScriptCache();
  try {
    cache.put(namespacedCacheKey_(), JSON.stringify(actions), CONFIG.CACHE_EXPIRATION);
  } catch (err) {}

  return actions;
}

function invalidateCache() {
  const cache = CacheService.getScriptCache();
  cache.remove(namespacedCacheKey_());
}

function updateActionStatus(id, newStatus) {
  const sheet = getTargetSheet();
  const mapping = getColumnMapping(sheet);

  if (mapping.statut === -1) {
    throw new Error("Impossible de trouver la colonne 'Status' dans la feuille.");
  }

  const statusColIndex = mapping.statut + 1;
  let rowNum = null;

  if (String(id).startsWith('ACT-')) {
    rowNum = parseInt(String(id).replace('ACT-', ''), 10);
  } else if (mapping.id !== -1) {
    const idColValues = sheet
      .getRange(2, mapping.id + 1, sheet.getLastRow() - 1, 1)
      .getValues();
    for (let i = 0; i < idColValues.length; i++) {
      if (String(idColValues[i][0]) === String(id)) {
        rowNum = i + 2;
        break;
      }
    }
  }

  if (!rowNum || isNaN(rowNum) || rowNum < 2 || rowNum > sheet.getLastRow()) {
    throw new Error("Ligne d'action introuvable : " + id);
  }

  sheet.getRange(rowNum, statusColIndex).setValue(newStatus);
  invalidateCache();
  return { success: true, id: id, newStatus: newStatus };
}

/**
 * Résout un nom de projet texte libre vers son libellé canonique dans le
 * référentiel (Registry.gs), s'il y en a un de configuré et qu'une entrée
 * correspond (par code, nom affiché ou alias). Sinon, retourne la valeur
 * brute telle que saisie plutôt que de bloquer la création/mise à jour —
 * la gouvernance stricte (rejeter les projets non référencés) n'est pas
 * encore décidée.
 */
function resolveProjectDisplayName_(rawProjet) {
  const raw = String(rawProjet || '').trim();
  if (!raw) return raw;
  try {
    const match = resolveProject_(raw);
    return match ? match.nom : raw;
  } catch (e) {
    return raw; // référentiel non configuré
  }
}

function updateAction(actionData) {
  const sheet = getTargetSheet();
  const mapping = getColumnMapping(sheet);

  let rowNum = null;

  if (String(actionData.id).startsWith('ACT-')) {
    rowNum = parseInt(String(actionData.id).replace('ACT-', ''), 10);
  } else if (mapping.id !== -1) {
    const idColValues = sheet
      .getRange(2, mapping.id + 1, sheet.getLastRow() - 1, 1)
      .getValues();
    for (let i = 0; i < idColValues.length; i++) {
      if (String(idColValues[i][0]) === String(actionData.id)) {
        rowNum = i + 2;
        break;
      }
    }
  }

  if (!rowNum || isNaN(rowNum) || rowNum < 2 || rowNum > sheet.getLastRow()) {
    throw new Error("Ligne d'action introuvable : " + actionData.id);
  }

  const resolvedProjet = resolveProjectDisplayName_(actionData.projet);

  if (mapping.projet !== -1) sheet.getRange(rowNum, mapping.projet + 1).setValue(resolvedProjet);
  if (mapping.description !== -1) sheet.getRange(rowNum, mapping.description + 1).setValue(actionData.description);
  if (mapping.porteur !== -1) sheet.getRange(rowNum, mapping.porteur + 1).setValue(actionData.porteur);
  if (mapping.statut !== -1) sheet.getRange(rowNum, mapping.statut + 1).setValue(actionData.statut);
  if (mapping.echeance !== -1) sheet.getRange(rowNum, mapping.echeance + 1).setValue(actionData.dateEcheance);
  if (mapping.priorite !== -1) sheet.getRange(rowNum, mapping.priorite + 1).setValue(actionData.priorite);
  if (mapping.frequency !== -1) sheet.getRange(rowNum, mapping.frequency + 1).setValue(actionData.frequency || '');
  if (mapping.nature !== -1) sheet.getRange(rowNum, mapping.nature + 1).setValue(actionData.nature || '');
  if (mapping.notes !== -1) sheet.getRange(rowNum, mapping.notes + 1).setValue(actionData.commentaires || '');

  invalidateCache();

  return {
    rowIndex: rowNum,
    id: actionData.id,
    projet: resolvedProjet,
    description: actionData.description,
    porteur: actionData.porteur,
    dateEcheance: actionData.dateEcheance,
    statut: normalizeStatus(actionData.statut),
    priorite: actionData.priorite,
    frequency: actionData.frequency || '',
    nature: actionData.nature || '',
    commentaires: actionData.commentaires || ''
  };
}

function createAction(actionData) {
  const sheet = getTargetSheet();
  const lastCol = sheet.getLastColumn();
  const mapping = getColumnMapping(sheet);

  const newRow = new Array(lastCol).fill('');
  const resolvedProjet = resolveProjectDisplayName_(actionData.projet);

  if (mapping.projet !== -1) newRow[mapping.projet] = resolvedProjet;
  if (mapping.description !== -1) newRow[mapping.description] = actionData.description;
  if (mapping.porteur !== -1) newRow[mapping.porteur] = actionData.porteur;
  if (mapping.statut !== -1) newRow[mapping.statut] = actionData.statut;
  if (mapping.echeance !== -1) newRow[mapping.echeance] = actionData.dateEcheance;
  if (mapping.priorite !== -1) newRow[mapping.priorite] = actionData.priorite;
  if (mapping.frequency !== -1) newRow[mapping.frequency] = actionData.frequency || '';
  if (mapping.nature !== -1) newRow[mapping.nature] = actionData.nature || '';
  if (mapping.notes !== -1) newRow[mapping.notes] = actionData.commentaires || '';

  sheet.appendRow(newRow);
  invalidateCache();

  const createdRowIndex = sheet.getLastRow();

  return {
    rowIndex: createdRowIndex,
    id: 'ACT-' + createdRowIndex,
    projet: resolvedProjet,
    description: actionData.description,
    porteur: actionData.porteur,
    dateEcheance: actionData.dateEcheance,
    statut: normalizeStatus(actionData.statut),
    priorite: actionData.priorite,
    frequency: actionData.frequency || '',
    nature: actionData.nature || '',
    commentaires: actionData.commentaires || ''
  };
}

/**
 * Filtre `candidates` ({projet, description, porteur, ...}) pour ne garder
 * que ceux qui ne sont pas déjà dans la feuille (même projet + même
 * description, comparaison insensible aux accents/casse/ponctuation — voir
 * registryNormalize_), puis crée immédiatement les candidats retenus via
 * createAction (qui résout au passage le nom de projet via le référentiel).
 * Point d'entrée unique de dédoublonnage — utilisé par doPost (voir
 * l'extraction de notes de réunion désormais côté rag/MeetingActions.gs).
 * @return {{created:Array<Object>, skipped:Array<Object>}}
 */
function createActionsDeduped_(candidates) {
  const existingKeys = {};
  getActionsData().forEach(function (a) {
    existingKeys[registryNormalize_(a.projet) + '|' + registryNormalize_(a.description)] = true;
  });

  const created = [];
  const skipped = [];
  candidates.forEach(function (candidate) {
    const dedupKey = registryNormalize_(candidate.projet) + '|' + registryNormalize_(candidate.description);
    if (existingKeys[dedupKey]) {
      skipped.push(candidate);
      return;
    }
    existingKeys[dedupKey] = true;
    created.push(createAction(candidate));
  });
  return { created: created, skipped: skipped };
}

/**
 * Jeton partagé attendu dans le corps de chaque requête doPost (voir
 * setBacklogApiToken côté rag) — seule protection de l'endpoint, puisque
 * l'accès web app "MYSELF" ne s'applique qu'aux appels de navigateur
 * authentifiés, pas aux appels serveur-à-serveur d'UrlFetchApp. À générer
 * une fois depuis l'éditeur Apps Script (exécuter generateApiToken, lire le
 * résultat dans les journaux d'exécution) puis coller la même valeur dans
 * rag via setBacklogApiToken('...').
 */
function getOrCreateApiToken_() {
  const props = PropertiesService.getScriptProperties();
  let token = props.getProperty('API_TOKEN');
  if (!token) {
    token = Utilities.getUuid();
    props.setProperty('API_TOKEN', token);
  }
  return token;
}

/** À exécuter une fois depuis l'éditeur Apps Script pour obtenir le jeton à copier dans rag (setBacklogApiToken). */
function generateApiToken() {
  Logger.log('Jeton API backlog (à copier dans rag via setBacklogApiToken) : ' + getOrCreateApiToken_());
}

/**
 * Point d'entrée API appelé par rag (UrlFetchApp) pour créer des actions
 * extraites de comptes-rendus de réunion — voir src/rag/MeetingActions.gs.
 * Corps attendu : {token: string, actions: [{projet, description, porteur, sourceDocTitle}, ...]}.
 */
function doPost(e) {
  let payload;
  try {
    payload = JSON.parse(e.postData.contents);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ error: 'Corps JSON invalide.' }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  if (payload.token !== getOrCreateApiToken_()) {
    return ContentService.createTextOutput(JSON.stringify({ error: 'Jeton invalide.' }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  const candidates = (payload.actions || []).map(function (a) {
    return {
      projet: a.projet || 'Non classé',
      description: a.description,
      porteur: a.porteur || 'Non assigné',
      dateEcheance: '',
      statut: 'Non commencé',
      priorite: 'Moyenne',
      frequency: 'Ponctuelle',
      nature: 'CR Réunion',
      commentaires: a.sourceDocTitle ? ('Extrait de : ' + a.sourceDocTitle) : ''
    };
  });

  let result;
  try {
    result = createActionsDeduped_(candidates);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ error: err.message }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  return ContentService.createTextOutput(JSON.stringify(result))
    .setMimeType(ContentService.MimeType.JSON);
}
