/**
 * DataService.gs
 * -----------------------------------------------------------------------
 * Couche d'accès aux données : lecture/écriture de la feuille "Tasks" et
 * synchronisation du cache. Contient les fonctions appelées directement
 * depuis le client via google.script.run :
 *   - getProjectData(forceRefresh)
 *   - createTask(taskFormData)
 *   - updateTask(taskFormData)
 *   - updateTaskSchedule(id, startISO, endISO)
 *   - deleteTask(id)
 *   - addDependency(fromId, toId)
 *   - removeDependency(fromId, toId)
 *
 * Stratégie de performance :
 *   - Les lectures passent par CacheStore (voir CacheStore.gs) pour éviter
 *     de relire toute la feuille à chaque requête.
 *   - Les écritures utilisent LockService pour éviter les collisions entre
 *     utilisateurs simultanés, puis mettent à jour le cache immédiatement
 *     (plutôt que de l'invalider et attendre une relecture), afin que la
 *     requête suivante reste rapide.
 *   - La localisation d'une ligne à partir d'un ID passe par un index
 *     {id -> numéro de ligne} lui-même caché, pour éviter un scan complet
 *     de la colonne ID à chaque mise à jour/suppression.
 * -----------------------------------------------------------------------
 */

/**
 * Point d'entrée principal appelé au chargement de l'application.
 * @param {boolean} forceRefresh Si true, contourne tous les caches.
 * @return {{schema:Object, tasks:Array, generatedAt:string}}
 */
function getProjectData(forceRefresh) {
  forceRefresh = !!forceRefresh;
  var schema = getSchema_(forceRefresh);
  var resources = getResourcesList_(forceRefresh);

  var tasks = forceRefresh ? null : cacheGet_(CACHE_KEYS.TASKS);
  if (!tasks) {
    tasks = readAllTasksFromSheet_(schema);
    cacheSet_(CACHE_KEYS.TASKS, tasks);
    rebuildIdRowMap_(schema);
  }

  return { schema: schema, tasks: tasks, resources: resources, generatedAt: new Date().toISOString() };
}

/**
 * Lit la liste de référence des ressources depuis l'onglet "Resources"
 * (une ressource par ligne, première colonne, ligne d'en-tête ignorée).
 * Cet onglet est facultatif : s'il n'existe pas, retourne une liste vide
 * plutôt que d'échouer — la colonne "Resource" des tâches reste alors
 * éditable en texte libre côté client.
 * @param {boolean} forceRefresh Si true, ignore le cache et relit l'onglet.
 * @return {string[]}
 */
function getResourcesList_(forceRefresh) {
  if (!forceRefresh) {
    var cached = cacheGet_(CACHE_KEYS.RESOURCES);
    if (cached) return cached;
  }

  var id = getActiveSpreadsheetId_();
  if (!id) return [];

  var ss = SpreadsheetApp.openById(id);
  var sheet = ss.getSheetByName(RESOURCES_SHEET_NAME);
  if (!sheet) return [];

  var lastRow = sheet.getLastRow();
  var names = [];
  if (lastRow >= 2) {
    var seen = {};
    sheet.getRange(2, 1, lastRow - 1, 1).getValues().forEach(function (row) {
      var name = String(row[0] || '').trim();
      if (name && !seen[name]) { seen[name] = true; names.push(name); }
    });
  }

  cacheSet_(CACHE_KEYS.RESOURCES, names, SCHEMA_CACHE_TTL_SECONDS);
  return names;
}

/**
 * Crée une nouvelle tâche (ajoute une ligne en fin de feuille).
 * @param {Object} taskFormData Données du formulaire (voir JavaScript.html).
 * @return {Object} La tâche créée, avec son ID généré côté serveur.
 */
function createTask(taskFormData) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var schema = getSchema_(false);
    validateTaskInput_(taskFormData);

    var sheet = getTasksSheet_();
    var tasks = cacheGet_(CACHE_KEYS.TASKS);
    if (!tasks) tasks = readAllTasksFromSheet_(schema);

    var task = normalizeIncomingTask_(taskFormData);
    task.id = generateTaskId_(tasks.map(function (t) { return t.id; }));
    if (!task.dependencies) task.dependencies = [];

    var nextRow = sheet.getLastRow() + 1;
    var rowArray = taskToRowArray_(task, schema);
    sheet.getRange(nextRow, 1, 1, schema.columnCount).setValues([rowArray]);
    task.row = nextRow;

    tasks.push(task);
    patchIdRowMap_(task.id, nextRow);

    // Si la tâche est créée avec des dépendances déjà choisies dans le
    // formulaire, on aligne immédiatement sa date de début sur celles-ci
    // (en conservant la durée saisie), plutôt que de garder les dates
    // par défaut du formulaire.
    var cascaded = cascadeSchedule_(tasks, schema, sheet, task.id, true);
    if (cascaded.length && cascaded[0].id === task.id) {
      task.start = cascaded[0].start;
      task.end = cascaded[0].end;
    }
    cacheSet_(CACHE_KEYS.TASKS, tasks);

    task.cascaded = cascaded;
    return task;
  } finally {
    lock.releaseLock();
  }
}

/**
 * Met à jour une tâche existante (réécrit toute sa ligne en une seule
 * opération). Utilisée par le formulaire d'édition.
 * @param {Object} taskFormData Doit contenir un champ "id" existant.
 * @return {Object} La tâche mise à jour.
 */
function updateTask(taskFormData) {
  if (!taskFormData || !taskFormData.id) {
    throw new Error('Missing task ID for update.');
  }
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var schema = getSchema_(false);
    validateTaskInput_(taskFormData);

    var sheet = getTasksSheet_();
    var tasks = cacheGet_(CACHE_KEYS.TASKS);
    if (!tasks) tasks = readAllTasksFromSheet_(schema);
    var existing = tasks.filter(function (t) { return t.id === taskFormData.id; })[0];

    var task = normalizeIncomingTask_(taskFormData);
    task.id = taskFormData.id;
    if (!task.dependencies) task.dependencies = existing ? existing.dependencies : [];

    // Empêche la création de dépendances circulaires (ex: A dépend de B
    // qui dépend déjà, directement ou indirectement, de A).
    task.dependencies.forEach(function (depId) {
      if (depId === task.id) {
        throw new Error('A task cannot depend on itself.');
      }
      if (taskDependsOn_(tasks, depId, task.id)) {
        throw new Error('Dependency on "' + depId + '" would create a circular loop.');
      }
    });

    var row = resolveRow_(task.id, schema);
    var rowArray = taskToRowArray_(task, schema);
    sheet.getRange(row, 1, 1, schema.columnCount).setValues([rowArray]);
    task.row = row;

    var idx = -1;
    for (var i = 0; i < tasks.length; i++) if (tasks[i].id === task.id) { idx = i; break; }
    if (idx >= 0) tasks[idx] = task; else tasks.push(task);

    // Répercute le changement sur les tâches en aval qui dépendent de
    // celle-ci (auto-scheduling), sans jamais toucher à la tâche éditée
    // elle-même (l'utilisateur vient de la positionner volontairement).
    var cascaded = cascadeSchedule_(tasks, schema, sheet, task.id, false);
    cacheSet_(CACHE_KEYS.TASKS, tasks);

    task.cascaded = cascaded;
    return task;
  } finally {
    lock.releaseLock();
  }
}

/**
 * Mise à jour légère des dates uniquement (utilisée lors d'un
 * glisser-déposer ou d'un redimensionnement dans le diagramme de Gantt).
 * N'écrit que 2 cellules pour rester rapide même sur de gros plannings.
 */
function updateTaskSchedule(id, startISO, endISO) {
  if (!id || !startISO || !endISO) throw new Error('Invalid date parameters.');
  if (String(endISO) < String(startISO)) throw new Error('The end date must be on or after the start date.');

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var schema = getSchema_(false);
    if (!schema.map.start || !schema.map.end) {
      throw new Error('Date columns not found in the sheet.');
    }
    var sheet = getTasksSheet_();
    var row = resolveRow_(id, schema);

    sheet.getRange(row, schema.map.start.index + 1).setValue(formatDateForSheet_(startISO));
    sheet.getRange(row, schema.map.end.index + 1).setValue(formatDateForSheet_(endISO));

    var tasks = cacheGet_(CACHE_KEYS.TASKS);
    if (!tasks) tasks = readAllTasksFromSheet_(schema);
    var t = tasks.filter(function (x) { return x.id === id; })[0];
    if (t) { t.start = startISO; t.end = endISO; }

    // Auto-scheduling : répercute le déplacement sur les tâches en aval.
    var cascaded = cascadeSchedule_(tasks, schema, sheet, id, false);
    cacheSet_(CACHE_KEYS.TASKS, tasks);

    return { id: id, start: startISO, end: endISO, cascaded: cascaded };
  } finally {
    lock.releaseLock();
  }
}

/**
 * Supprime une tâche et nettoie les dépendances des autres tâches qui
 * pointaient vers elle (sinon le diagramme tenterait de dessiner des
 * flèches vers un élément qui n'existe plus).
 */
function deleteTask(id) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var schema = getSchema_(false);
    var sheet = getTasksSheet_();
    var row = resolveRow_(id, schema);

    sheet.deleteRow(row);
    // La suppression décale toutes les lignes suivantes : on reconstruit
    // l'index {id -> ligne} plutôt que de tenter un correctif partiel.
    rebuildIdRowMap_(schema);

    var tasks = cacheGet_(CACHE_KEYS.TASKS);
    if (!tasks) tasks = readAllTasksFromSheet_(schema);
    tasks = tasks.filter(function (t) { return t.id !== id; });

    var affectedIds = [];
    if (schema.map.dependencies) {
      tasks.forEach(function (t) {
        if (t.dependencies.indexOf(id) !== -1) {
          t.dependencies = t.dependencies.filter(function (d) { return d !== id; });
          affectedIds.push(t.id);
          var r = resolveRow_(t.id, schema);
          sheet.getRange(r, schema.map.dependencies.index + 1).setValue(joinDependencies_(t.dependencies));
        }
      });
    }

    cacheSet_(CACHE_KEYS.TASKS, tasks);
    return { id: id, affected: affectedIds };
  } finally {
    lock.releaseLock();
  }
}

/**
 * Ajoute une dépendance : la tâche `toId` dépendra désormais de `fromId`
 * (une flèche sera dessinée de fromId vers toId). Utilisée par le mode
 * "lier deux tâches" du diagramme.
 */
function addDependency(fromId, toId) {
  if (fromId === toId) throw new Error('A task cannot depend on itself.');

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var schema = getSchema_(false);
    if (!schema.map.dependencies) throw new Error('No "Dependencies" column found in the sheet.');

    var tasks = cacheGet_(CACHE_KEYS.TASKS);
    if (!tasks) tasks = readAllTasksFromSheet_(schema);

    var target = tasks.filter(function (t) { return t.id === toId; })[0];
    var source = tasks.filter(function (t) { return t.id === fromId; })[0];
    if (!target || !source) throw new Error('Source or target task not found.');

    if (taskDependsOn_(tasks, fromId, toId)) {
      throw new Error('This dependency would create a circular loop between tasks.');
    }

    if (target.dependencies.indexOf(fromId) === -1) {
      target.dependencies.push(fromId);
    }

    var sheet = getTasksSheet_();
    var row = resolveRow_(toId, schema);
    sheet.getRange(row, schema.map.dependencies.index + 1).setValue(joinDependencies_(target.dependencies));

    // Auto-scheduling : la tâche cible vient de gagner une contrainte,
    // elle est donc elle-même candidate au recalcul, puis ses successeurs.
    var cascaded = cascadeSchedule_(tasks, schema, sheet, toId, true);
    cacheSet_(CACHE_KEYS.TASKS, tasks);

    return { id: toId, dependencies: target.dependencies, cascaded: cascaded };
  } finally {
    lock.releaseLock();
  }
}

/** Retire une dépendance précédemment créée par addDependency. */
function removeDependency(fromId, toId) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var schema = getSchema_(false);
    if (!schema.map.dependencies) throw new Error('No "Dependencies" column found in the sheet.');

    var tasks = cacheGet_(CACHE_KEYS.TASKS);
    if (!tasks) tasks = readAllTasksFromSheet_(schema);

    var target = tasks.filter(function (t) { return t.id === toId; })[0];
    if (!target) throw new Error('Target task not found.');
    target.dependencies = target.dependencies.filter(function (d) { return d !== fromId; });

    var sheet = getTasksSheet_();
    var row = resolveRow_(toId, schema);
    sheet.getRange(row, schema.map.dependencies.index + 1).setValue(joinDependencies_(target.dependencies));

    cacheSet_(CACHE_KEYS.TASKS, tasks);
    return { id: toId, dependencies: target.dependencies };
  } finally {
    lock.releaseLock();
  }
}

/**
 * Réordonne une tâche par glisser-déposer, en la déplaçant physiquement
 * juste avant/après une autre tâche DE LA MÊME PHASE dans la feuille.
 * L'ordre d'affichage est entièrement dérivé de l'ordre des lignes de la
 * feuille (il n'existe pas de colonne "Ordre" dédiée) : on déplace donc
 * réellement la ligne, plutôt que de s'appuyer sur `Sheet.moveRows` (dont
 * le comportement exact insertion/écrasement n'est pas assez documenté
 * pour l'utiliser sans risque sur les données) — on lit la ligne source,
 * on la supprime, puis on insère une ligne vide à la position cible et on
 * y réécrit les valeurs : chaque étape est sans ambiguïté.
 *
 * Étape 1 : ne gère que le réordonnancement au sein d'une même phase ; le
 * changement de phase par glisser-déposer sera géré séparément.
 *
 * @param {string} draggedId Tâche déplacée.
 * @param {string} targetId Tâche de référence (doit être dans la même phase).
 * @param {boolean} insertBefore Si true, insère avant targetId, sinon après.
 * @return {{moved:boolean}}
 */
function reorderTask(draggedId, targetId, insertBefore) {
  if (draggedId === targetId) return { moved: false };

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var schema = getSchema_(false);
    var sheet = getTasksSheet_();

    var tasks = cacheGet_(CACHE_KEYS.TASKS);
    if (!tasks) tasks = readAllTasksFromSheet_(schema);

    var dragged = tasks.filter(function (t) { return t.id === draggedId; })[0];
    var target = tasks.filter(function (t) { return t.id === targetId; })[0];
    if (!dragged || !target) throw new Error('Task not found.');
    if (dragged.group !== target.group) {
      throw new Error('Tasks must belong to the same phase to be reordered this way.');
    }

    var sourceRow = resolveRow_(draggedId, schema);
    var rowValues = sheet.getRange(sourceRow, 1, 1, schema.columnCount).getValues();

    sheet.deleteRow(sourceRow);
    rebuildIdRowMap_(schema); // les lignes ont décalé : resynchronise avant de localiser la cible

    var targetRow = resolveRow_(targetId, schema);
    var destinationRow = insertBefore ? targetRow : targetRow + 1;

    sheet.insertRowBefore(destinationRow);
    sheet.getRange(destinationRow, 1, 1, schema.columnCount).setValues(rowValues);

    rebuildIdRowMap_(schema); // nouvelle insertion : resynchronise à nouveau

    // L'ordre affiché dépend de la position des lignes : on invalide le
    // cache des tâches plutôt que de tenter un correctif partiel, pour
    // qu'une prochaine lecture complète reflète le nouvel ordre physique.
    cacheRemove_(CACHE_KEYS.TASKS);

    return { moved: true };
  } finally {
    lock.releaseLock();
  }
}

/**
 * Recalcule automatiquement les dates des tâches en aval (successeurs,
 * directs ou indirects) d'une ou plusieurs tâches modifiées, en suivant
 * la règle "fin -> début" classique des enchaînements de type Gantt : la
 * date de début d'une tâche dépendante devient la plus tardive des dates
 * de fin de ses dépendances, sa durée d'origine étant conservée. Les
 * tâches sans dépendance ne sont jamais déplacées automatiquement (elles
 * servent d'ancres du planning).
 *
 * @param {Array} tasks Liste des tâches en mémoire (déjà à jour avec le
 *   changement qui déclenche la cascade).
 * @param {Object} schema Schéma courant (colonnes Date Début/Date Fin).
 * @param {Sheet} sheet Feuille de calcul cible.
 * @param {string|Array<string>} seedIds Tâche(s) à l'origine du recalcul.
 * @param {boolean} includeSeedItself Si true, la tâche seed elle-même est
 *   recalculée (cas d'une nouvelle dépendance ajoutée) ; sinon seuls ses
 *   successeurs le sont (cas d'une tâche que l'utilisateur vient de
 *   positionner manuellement, dont on ne veut pas écraser la date).
 * @return {Array<{id:string, start:string, end:string}>} tâches déplacées.
 */
function cascadeSchedule_(tasks, schema, sheet, seedIds, includeSeedItself) {
  if (!schema.map.start || !schema.map.end) return [];
  seedIds = Array.isArray(seedIds) ? seedIds : [seedIds];
  if (!seedIds.length) return [];

  var byId = {};
  tasks.forEach(function (t) { byId[t.id] = t; });

  // Index inverse : pour chaque tâche, qui en dépend (ses successeurs directs).
  var dependents = {};
  tasks.forEach(function (t) {
    (t.dependencies || []).forEach(function (depId) {
      if (!dependents[depId]) dependents[depId] = [];
      dependents[depId].push(t.id);
    });
  });

  // Parcours en largeur pour trouver toutes les tâches potentiellement affectées.
  var affected = {};
  var queue = includeSeedItself ? seedIds.slice() : [];
  if (!includeSeedItself) {
    seedIds.forEach(function (id) {
      (dependents[id] || []).forEach(function (d) { queue.push(d); });
    });
  }
  while (queue.length) {
    var current = queue.shift();
    if (affected[current]) continue;
    affected[current] = true;
    (dependents[current] || []).forEach(function (d) { queue.push(d); });
  }

  var affectedIds = Object.keys(affected);
  if (!affectedIds.length) return [];

  // Tri topologique (Kahn) du sous-graphe affecté : une tâche n'est
  // recalculée qu'une fois que toutes ses dépendances (elles-mêmes
  // affectées) l'ont déjà été.
  var indegree = {};
  affectedIds.forEach(function (id) { indegree[id] = 0; });
  affectedIds.forEach(function (id) {
    (byId[id].dependencies || []).forEach(function (depId) {
      if (affected[depId]) indegree[id]++;
    });
  });
  var ready = affectedIds.filter(function (id) { return indegree[id] === 0; });
  var order = [];
  while (ready.length) {
    var id = ready.shift();
    order.push(id);
    (dependents[id] || []).forEach(function (nextId) {
      if (affected[nextId]) {
        indegree[nextId]--;
        if (indegree[nextId] === 0) ready.push(nextId);
      }
    });
  }

  var updated = [];
  order.forEach(function (id) {
    var t = byId[id];
    if (!t) return;
    var deps = (t.dependencies || []).map(function (d) { return byId[d]; }).filter(Boolean);
    if (!deps.length) return; // pas de dépendance connue : reste une ancre manuelle

    var maxEnd = null;
    deps.forEach(function (d) { if (!maxEnd || d.end > maxEnd) maxEnd = d.end; });
    if (!maxEnd || maxEnd === t.start) return; // déjà correctement enchaînée

    var durationDays = daysBetweenIso_(t.start, t.end);
    var newStart = maxEnd;
    var newEnd = addDaysIso_(newStart, durationDays);
    if (newStart === t.start && newEnd === t.end) return;

    t.start = newStart;
    t.end = newEnd;

    var row = resolveRow_(t.id, schema);
    sheet.getRange(row, schema.map.start.index + 1).setValue(formatDateForSheet_(newStart));
    sheet.getRange(row, schema.map.end.index + 1).setValue(formatDateForSheet_(newEnd));

    updated.push({ id: t.id, start: newStart, end: newEnd });
  });

  return updated;
}

// -------------------------------------------------------------------
// Fonctions internes
// -------------------------------------------------------------------

/** Lit toutes les lignes de données et les convertit en objets tâche. */
function readAllTasksFromSheet_(schema) {
  var sheet = getTasksSheet_();
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];

  var values = sheet.getRange(2, 1, lastRow - 1, schema.columnCount).getValues();
  var tasks = [];
  values.forEach(function (row, i) {
    var idCell = schema.map.id ? row[schema.map.id.index] : '';
    if (idCell === '' || idCell === null || idCell === undefined) return; // ligne vide ignorée
    tasks.push(rowToTask_(row, schema, i + 2));
  });
  return tasks;
}

/** Convertit une ligne brute de la feuille en objet tâche exploitable côté client. */
function rowToTask_(row, schema, rowNumber) {
  function get(key) {
    return schema.map[key] ? row[schema.map[key].index] : '';
  }

  var task = {
    id: String(get('id')),
    name: String(get('name') || ''),
    group: schema.map.group ? String(get('group') || 'No group') : 'No group',
    start: formatDateForClient_(get('start')),
    end: formatDateForClient_(get('end')),
    progress: schema.map.progress ? clamp_(Number(get('progress')) || 0, 0, 100) : 0,
    dependencies: schema.map.dependencies ? parseDependencies_(get('dependencies')) : [],
    resource: schema.map.resource ? String(get('resource') || '') : '',
    color: schema.map.color ? String(get('color') || '') : '',
    extra: {},
    row: rowNumber
  };

  schema.extra.forEach(function (col) {
    task.extra[col.header] = row[col.index];
  });

  return task;
}

/** Construit le tableau de valeurs à écrire dans une ligne de la feuille. */
function taskToRowArray_(task, schema) {
  var row = new Array(schema.columnCount).fill('');

  if (schema.map.id) row[schema.map.id.index] = task.id;
  if (schema.map.name) row[schema.map.name.index] = task.name || '';
  if (schema.map.group) row[schema.map.group.index] = task.group || '';
  if (schema.map.start) row[schema.map.start.index] = formatDateForSheet_(task.start);
  if (schema.map.end) row[schema.map.end.index] = formatDateForSheet_(task.end);
  if (schema.map.progress) row[schema.map.progress.index] = clamp_(Number(task.progress) || 0, 0, 100);
  if (schema.map.dependencies) row[schema.map.dependencies.index] = joinDependencies_(task.dependencies || []);
  if (schema.map.resource) row[schema.map.resource.index] = task.resource || '';
  if (schema.map.color) row[schema.map.color.index] = task.color || '';

  schema.extra.forEach(function (col) {
    var hasValue = task.extra && Object.prototype.hasOwnProperty.call(task.extra, col.header);
    row[col.index] = hasValue ? task.extra[col.header] : '';
  });

  return row;
}

/** Valide les champs obligatoires envoyés par le formulaire client. */
function validateTaskInput_(data) {
  if (!data || typeof data !== 'object') throw new Error('Invalid task data.');
  if (!data.name || !String(data.name).trim()) throw new Error('Task name is required.');
  if (!data.start || !data.end) throw new Error('Start and end dates are required.');
  if (String(data.end) < String(data.start)) throw new Error('The end date must be on or after the start date.');
}

/** Nettoie/normalise les données brutes reçues du formulaire client. */
function normalizeIncomingTask_(data) {
  return {
    id: data.id || '',
    name: String(data.name).trim(),
    group: data.group ? String(data.group).trim() : 'No group',
    start: data.start,
    end: data.end,
    progress: clamp_(Number(data.progress) || 0, 0, 100),
    dependencies: Array.isArray(data.dependencies)
      ? data.dependencies.filter(function (d) { return !!d; })
      : undefined,
    resource: data.resource ? String(data.resource).trim() : '',
    color: data.color ? String(data.color).trim() : '',
    extra: data.extra && typeof data.extra === 'object' ? data.extra : {}
  };
}

/**
 * Indique si `startId` dépend, directement ou indirectement, de `targetId`
 * (parcours en profondeur du graphe de dépendances). Sert à détecter les
 * cycles avant de les créer.
 */
function taskDependsOn_(tasks, startId, targetId, visited) {
  visited = visited || {};
  if (startId === targetId) return true;
  if (visited[startId]) return false;
  visited[startId] = true;

  var t = tasks.filter(function (x) { return x.id === startId; })[0];
  if (!t || !t.dependencies) return false;
  return t.dependencies.some(function (depId) {
    return taskDependsOn_(tasks, depId, targetId, visited);
  });
}

/**
 * Résout le numéro de ligne d'une tâche à partir de son ID, en utilisant
 * l'index caché {id -> ligne}. Vérifie la cohérence avant de faire
 * confiance au cache (une case peut avoir bougé suite à une action
 * extérieure à l'application, ex: édition manuelle de la feuille) et
 * reconstruit l'index si besoin.
 */
function resolveRow_(id, schema) {
  var map = cacheGet_(CACHE_KEYS.IDROWMAP);
  if (!map) map = rebuildIdRowMap_(schema);

  var row = map[id];
  if (row) {
    var sheet = getTasksSheet_();
    var cellId = String(sheet.getRange(row, schema.map.id.index + 1).getValue());
    if (cellId === id) return row;
  }

  map = rebuildIdRowMap_(schema);
  row = map[id];
  if (!row) {
    throw new Error('Task not found (ID: ' + id + '). It may have been deleted by another user. Click "Refresh".');
  }
  return row;
}

/** Reconstruit entièrement l'index {id -> numéro de ligne} depuis la feuille. */
function rebuildIdRowMap_(schema) {
  var sheet = getTasksSheet_();
  var lastRow = sheet.getLastRow();
  var map = {};

  if (lastRow >= 2 && schema.map.id) {
    var ids = sheet.getRange(2, schema.map.id.index + 1, lastRow - 1, 1).getValues();
    ids.forEach(function (r, i) {
      var id = String(r[0]);
      if (id) map[id] = i + 2;
    });
  }

  cacheSet_(CACHE_KEYS.IDROWMAP, map);
  return map;
}

/** Ajoute une entrée à l'index {id -> ligne} sans le reconstruire entièrement. */
function patchIdRowMap_(id, row) {
  var map = cacheGet_(CACHE_KEYS.IDROWMAP);
  if (!map) return; // sera reconstruit à la prochaine résolution
  map[id] = row;
  cacheSet_(CACHE_KEYS.IDROWMAP, map);
}
