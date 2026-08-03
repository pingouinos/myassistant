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
 * Devine le projet d'un compte-rendu à partir de son titre, en le
 * comparant au nom affiché / code / alias des projets du référentiel
 * (Registry.gs) plutôt qu'à une liste de mots-clés codée en dur. Retourne
 * 'Non classé' si le référentiel n'est pas configuré ou si rien ne
 * correspond.
 */
function guessProjectFromTitle_(docTitle) {
  const title = registryNormalize_(docTitle);
  let projects;
  try {
    projects = getProjectsRegistry_();
  } catch (e) {
    return 'Non classé'; // référentiel non configuré
  }

  for (let i = 0; i < projects.length; i++) {
    const p = projects[i];
    const candidates = [p.nom, p.code].concat(p.alias);
    for (let j = 0; j < candidates.length; j++) {
      const needle = registryNormalize_(candidates[j]);
      if (needle && title.includes(needle)) return p.nom;
    }
  }
  return 'Non classé';
}

/**
 * Extrait les tâches natives depuis un Google Doc de Note de Réunion
 * @param {string} documentUrlOrId - Lien ou ID du Google Doc
 * @return {{created:Array<Object>, skipped:Array<{projet:string, description:string, porteur:string}>}}
 */
function extractGoogleMeetingNotesActions(documentUrlOrId) {
  let docId = documentUrlOrId;
  if (documentUrlOrId.includes('/d/')) {
    docId = documentUrlOrId.split('/d/')[1].split('/')[0];
  }

  const doc = DocumentApp.openById(docId);
  const body = doc.getBody();

  const docTitle = doc.getName();
  const projectName = guessProjectFromTitle_(docTitle);

  // Index (projet + description normalisés — accents/casse/ponctuation
  // ignorés, voir registryNormalize_) des actions déjà connues, pour ne
  // jamais recréer une action déjà recensée (relance de l'extraction sur
  // le même CR, ou action déjà saisie à la main). Mis à jour au fil de
  // cette exécution aussi, pour ignorer les doublons internes au document
  // (deux puces identiques dans le même CR).
  const existingKeys = {};
  getActionsData().forEach(function (a) {
    existingKeys[registryNormalize_(a.projet) + '|' + registryNormalize_(a.description)] = true;
  });

  const createdActions = [];
  const skippedDuplicates = [];
  const numChildren = body.getNumChildren();
  let inTasksSection = false;

  for (let i = 0; i < numChildren; i++) {
    const element = body.getChild(i);
    const type = element.getType();

    // Repère le titre "Tâches" ou "Action items"
    if (type === DocumentApp.ElementType.PARAGRAPH || type === DocumentApp.ElementType.HEADING) {
      const text = element.getText().trim().toLowerCase();
      if (text.includes('tâches') || text.includes('action items') || text.includes('next steps')) {
        inTasksSection = true;
        continue;
      } else if (inTasksSection && text.length > 0 && !text.startsWith('-')) {
        // Sortie de la section si on rencontre un nouveau titre principal
        if (type === DocumentApp.ElementType.HEADING) {
          inTasksSection = false;
        }
      }
    }

    // Récupération des éléments d'une liste de tâches de Notes de Réunion Google Meet
    if (inTasksSection && (type === DocumentApp.ElementType.LIST_ITEM || type === DocumentApp.ElementType.PARAGRAPH)) {
      const lineText = element.getText().trim();

      // Ignore les lignes vides ou le titre lui-même
      if (!lineText || lineText.toLowerCase() === 'tâches') continue;

      // Nettoyage des symboles de puces / checkboxes
      let cleanDescription = lineText
        .replace(/^\[\s*\]\s*/, '')
        .replace(/^-\s*/, '')
        .trim();

      if (cleanDescription.length > 3) {
        // Extraction intelligente du porteur de l'action
        let owner = 'Non assigné';

        // Détection 1 : Recherche de crochets de type [Nom Prénom]
        const nameBracketMatch = cleanDescription.match(/\[(.*?)\]/);
        if (nameBracketMatch && !nameBracketMatch[1].includes('http')) {
          owner = nameBracketMatch[1].replace('mailto:', '').trim();
        }
        // Détection 2 : Mot-clé "par [Nom]" ou "avec [Nom]"
        else if (cleanDescription.toLowerCase().includes('par ')) {
          owner = cleanDescription.split(/par /i)[1].split(':')[0].split('(')[0].trim();
        } else if (cleanDescription.toLowerCase().includes('avec ')) {
          owner = cleanDescription.split(/avec /i)[1].split(':')[0].split('(')[0].trim();
        }

        const dedupKey = registryNormalize_(projectName) + '|' + registryNormalize_(cleanDescription);
        if (existingKeys[dedupKey]) {
          skippedDuplicates.push({ projet: projectName, description: cleanDescription, porteur: owner });
          continue;
        }
        existingKeys[dedupKey] = true;

        // Création de l'action dans le GSheet via la fonction existante
        const newAction = createAction({
          projet: projectName,
          description: cleanDescription,
          porteur: owner,
          dateEcheance: '',
          statut: 'Non commencé',
          priorite: 'Moyenne',
          frequency: 'Ponctuelle',
          nature: 'CR Réunion',
          commentaires: 'Extrait de : ' + docTitle
        });

        createdActions.push(newAction);
      }
    }
  }

  if (createdActions.length === 0 && skippedDuplicates.length === 0) {
    throw new Error("Aucune tâche trouvée sous la section 'Tâches' de ce document.");
  }

  return { created: createdActions, skipped: skippedDuplicates };
}
