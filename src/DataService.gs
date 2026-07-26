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

  var tasks = forceRefresh ? null : cacheGet_(CACHE_KEYS.TASKS);
  if (!tasks) {
    tasks = readAllTasksFromSheet_(schema);
    cacheSet_(CACHE_KEYS.TASKS, tasks);
    rebuildIdRowMap_(schema);
  }

  return { schema: schema, tasks: tasks, generatedAt: new Date().toISOString() };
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
    cacheSet_(CACHE_KEYS.TASKS, tasks);
    patchIdRowMap_(task.id, nextRow);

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
    throw new Error('ID de tâche manquant pour la mise à jour.');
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
        throw new Error('Une tâche ne peut pas dépendre d\'elle-même.');
      }
      if (taskDependsOn_(tasks, depId, task.id)) {
        throw new Error('La dépendance vers "' + depId + '" créerait une boucle circulaire.');
      }
    });

    var row = resolveRow_(task.id, schema);
    var rowArray = taskToRowArray_(task, schema);
    sheet.getRange(row, 1, 1, schema.columnCount).setValues([rowArray]);
    task.row = row;

    var idx = -1;
    for (var i = 0; i < tasks.length; i++) if (tasks[i].id === task.id) { idx = i; break; }
    if (idx >= 0) tasks[idx] = task; else tasks.push(task);
    cacheSet_(CACHE_KEYS.TASKS, tasks);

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
  if (!id || !startISO || !endISO) throw new Error('Paramètres de date invalides.');
  if (String(endISO) < String(startISO)) throw new Error('La date de fin doit être postérieure ou égale à la date de début.');

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var schema = getSchema_(false);
    if (!schema.map.start || !schema.map.end) {
      throw new Error('Colonnes de dates introuvables dans la feuille.');
    }
    var sheet = getTasksSheet_();
    var row = resolveRow_(id, schema);

    sheet.getRange(row, schema.map.start.index + 1).setValue(formatDateForSheet_(startISO));
    sheet.getRange(row, schema.map.end.index + 1).setValue(formatDateForSheet_(endISO));

    var tasks = cacheGet_(CACHE_KEYS.TASKS);
    if (tasks) {
      var t = tasks.filter(function (x) { return x.id === id; })[0];
      if (t) {
        t.start = startISO;
        t.end = endISO;
        cacheSet_(CACHE_KEYS.TASKS, tasks);
      }
    }

    return { id: id, start: startISO, end: endISO };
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
  if (fromId === toId) throw new Error('Une tâche ne peut pas dépendre d\'elle-même.');

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var schema = getSchema_(false);
    if (!schema.map.dependencies) throw new Error('Aucune colonne "Dépendances" trouvée dans la feuille.');

    var tasks = cacheGet_(CACHE_KEYS.TASKS);
    if (!tasks) tasks = readAllTasksFromSheet_(schema);

    var target = tasks.filter(function (t) { return t.id === toId; })[0];
    var source = tasks.filter(function (t) { return t.id === fromId; })[0];
    if (!target || !source) throw new Error('Tâche source ou cible introuvable.');

    if (taskDependsOn_(tasks, fromId, toId)) {
      throw new Error('Cette dépendance créerait une boucle circulaire entre les tâches.');
    }

    if (target.dependencies.indexOf(fromId) === -1) {
      target.dependencies.push(fromId);
    }

    var sheet = getTasksSheet_();
    var row = resolveRow_(toId, schema);
    sheet.getRange(row, schema.map.dependencies.index + 1).setValue(joinDependencies_(target.dependencies));

    cacheSet_(CACHE_KEYS.TASKS, tasks);
    return { id: toId, dependencies: target.dependencies };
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
    if (!schema.map.dependencies) throw new Error('Aucune colonne "Dépendances" trouvée dans la feuille.');

    var tasks = cacheGet_(CACHE_KEYS.TASKS);
    if (!tasks) tasks = readAllTasksFromSheet_(schema);

    var target = tasks.filter(function (t) { return t.id === toId; })[0];
    if (!target) throw new Error('Tâche cible introuvable.');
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
    group: schema.map.group ? String(get('group') || 'Sans groupe') : 'Sans groupe',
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
  if (!data || typeof data !== 'object') throw new Error('Données de tâche invalides.');
  if (!data.name || !String(data.name).trim()) throw new Error('Le nom de la tâche est requis.');
  if (!data.start || !data.end) throw new Error('Les dates de début et de fin sont requises.');
  if (String(data.end) < String(data.start)) throw new Error('La date de fin doit être postérieure ou égale à la date de début.');
}

/** Nettoie/normalise les données brutes reçues du formulaire client. */
function normalizeIncomingTask_(data) {
  return {
    id: data.id || '',
    name: String(data.name).trim(),
    group: data.group ? String(data.group).trim() : 'Sans groupe',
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
    throw new Error('Tâche introuvable (ID: ' + id + '). Elle a peut-être été supprimée par un autre utilisateur. Cliquez sur "Actualiser".');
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
