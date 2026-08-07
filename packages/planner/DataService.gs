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
  computeLockConflicts_(tasks); // toujours recalculé, même en cache (coût négligeable, pas d'appel Sheets)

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
  lock.waitLock(20000);
  try {
    assertIsAdmin_();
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

    // Si la tâche est créée avec des dépendances et/ou un parent déjà
    // choisis dans le formulaire, on aligne immédiatement sa date de début
    // sur ses dépendances (en conservant la durée saisie), et on recalcule
    // le rollup de sa tâche parente le cas échéant (voir applyCascadeAndRollup_).
    var result = applyCascadeAndRollup_(tasks, schema, sheet, task.id, true);
    var selfUpdate = result.updates.filter(function (u) { return u.id === task.id; })[0];
    if (selfUpdate) {
      task.start = selfUpdate.start;
      task.end = selfUpdate.end;
    }
    cacheSet_(CACHE_KEYS.TASKS, tasks);

    task.cascaded = result.updates;
    task.conflicts = result.conflicts;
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
  lock.waitLock(20000);
  try {
    assertIsAdmin_();
    var schema = getSchema_(false);
    validateTaskInput_(taskFormData);

    var sheet = getTasksSheet_();
    var tasks = cacheGet_(CACHE_KEYS.TASKS);
    if (!tasks) tasks = readAllTasksFromSheet_(schema);
    var existing = tasks.filter(function (t) { return t.id === taskFormData.id; })[0];

    var task = normalizeIncomingTask_(taskFormData);
    task.id = taskFormData.id;
    if (!task.dependencies) task.dependencies = existing ? existing.dependencies : [];
    var oldParent = existing ? existing.parent : '';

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

    // Même logique pour la hiérarchie parent/sous-tâche : une tâche ne peut
    // pas devenir sa propre ancêtre.
    if (task.parent && wouldCreateParentCycle_(tasks, task.id, task.parent)) {
      throw new Error('This parent assignment would create a circular hierarchy.');
    }

    // Une tâche sommaire ne peut pas dépendre directement d'une autre tâche
    // (voir addDependency) : on ne bloque que l'AJOUT d'une nouvelle
    // dépendance, pas la resauvegarde d'une tâche qui en avait déjà une
    // avant de devenir sommaire (autrement, tout autre champ deviendrait
    // impossible à modifier sans avoir d'abord nettoyé ses dépendances).
    var previousDeps = existing ? existing.dependencies : [];
    var newlyAddedDeps = task.dependencies.filter(function (d) { return previousDeps.indexOf(d) === -1; });
    if (newlyAddedDeps.length && tasks.some(function (t) { return t.parent === task.id; })) {
      throw new Error('Cannot add a dependency on "' + task.name + '": it has sub-tasks, so its schedule is derived from them. Link the dependency to the relevant sub-task(s) instead.');
    }

    var row = resolveRow_(task.id, schema);
    var rowArray = taskToRowArray_(task, schema);
    sheet.getRange(row, 1, 1, schema.columnCount).setValues([rowArray]);
    task.row = row;

    var idx = -1;
    for (var i = 0; i < tasks.length; i++) if (tasks[i].id === task.id) { idx = i; break; }
    if (idx >= 0) tasks[idx] = task; else tasks.push(task);

    // Répercute le changement sur les tâches en aval qui dépendent de
    // celle-ci (auto-scheduling). Par défaut, on ne touche jamais à la
    // tâche éditée elle-même (l'utilisateur vient de la positionner
    // volontairement) — SAUF si une nouvelle dépendance vient d'être
    // cochée dans le formulaire : dans ce cas précis, la contrainte doit
    // être appliquée immédiatement à la tâche elle-même (includeSeedItself),
    // sinon cocher une dépendance n'aurait silencieusement aucun effet sur
    // son propre planning tant qu'aucune autre modification ne redéclenche
    // le recalcul (voir addDependency, qui fait déjà ça pour les liens
    // créés par glisser-déposer). Recalcule aussi le rollup de son
    // (nouveau) parent, de l'ancien parent s'il vient de perdre cette
    // tâche comme enfant, et — si la tâche éditée a elle-même des enfants
    // — le sien propre : ses dates/avancement viennent d'être écrits
    // (rowArray ci-dessus) avec ce que contenait le formulaire, on ne veut
    // jamais laisser une valeur saisie à la main "coller" sur une tâche
    // sommaire (voir applyCascadeAndRollup_).
    var extraParentSeeds = [];
    if (task.parent) extraParentSeeds.push(task.parent);
    if (oldParent && oldParent !== task.parent) extraParentSeeds.push(oldParent);
    if (tasks.some(function (x) { return x.parent === task.id; })) extraParentSeeds.push(task.id);

    var result = applyCascadeAndRollup_(tasks, schema, sheet, task.id, newlyAddedDeps.length > 0, extraParentSeeds);
    cacheSet_(CACHE_KEYS.TASKS, tasks);

    task.cascaded = result.updates;
    task.conflicts = result.conflicts;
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
  lock.waitLock(20000);
  try {
    assertIsAdmin_();
    var schema = getSchema_(false);
    if (!schema.map.start || !schema.map.end) {
      throw new Error('Date columns not found in the sheet.');
    }
    var tasks = cacheGet_(CACHE_KEYS.TASKS);
    if (!tasks) tasks = readAllTasksFromSheet_(schema);
    var t = tasks.filter(function (x) { return x.id === id; })[0];
    // Le client empêche déjà ce glisser-déposer (voir onBeforeTaskDrag dans
    // JavaScript.html) ; ce garde-fou serveur couvre le cas d'un appel
    // direct contournant l'interface (même logique que assertIsAdmin_).
    if (t && t.locked) {
      throw new Error('This task is locked: edit its dates manually via the task form instead of dragging it.');
    }

    var sheet = getTasksSheet_();
    var row = resolveRow_(id, schema);

    sheet.getRange(row, schema.map.start.index + 1).setValue(formatDateForSheet_(startISO));
    sheet.getRange(row, schema.map.end.index + 1).setValue(formatDateForSheet_(endISO));

    if (t) { t.start = startISO; t.end = endISO; }

    // Auto-scheduling : répercute le déplacement sur les tâches en aval,
    // et le rollup sur sa tâche parente (voir applyCascadeAndRollup_).
    var extraParentSeeds = t && t.parent ? [t.parent] : [];
    var result = applyCascadeAndRollup_(tasks, schema, sheet, id, false, extraParentSeeds);
    cacheSet_(CACHE_KEYS.TASKS, tasks);

    return { id: id, start: startISO, end: endISO, cascaded: result.updates, conflicts: result.conflicts };
  } finally {
    lock.releaseLock();
  }
}

/**
 * Supprime une tâche, TOUTE sa descendance (sous-tâches, récursivement —
 * comportement volontaire, aligné sur celui de la librairie DHTMLX), et
 * nettoie les dépendances des autres tâches qui pointaient vers l'une des
 * tâches supprimées (sinon le diagramme tenterait de dessiner des flèches
 * vers des éléments qui n'existent plus). Si la tâche supprimée avait
 * elle-même un parent, son rollup est recalculé (elle vient de perdre un
 * enfant).
 */
function deleteTask(id) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    assertIsAdmin_();
    var schema = getSchema_(false);
    var sheet = getTasksSheet_();

    var tasks = cacheGet_(CACHE_KEYS.TASKS);
    if (!tasks) tasks = readAllTasksFromSheet_(schema);

    var deletedTask = tasks.filter(function (t) { return t.id === id; })[0];
    var formerParent = deletedTask ? deletedTask.parent : '';

    var idsToDelete = schema.map.parent ? collectDescendantIds_(tasks, id) : [id];

    // Chaque suppression décale les lignes suivantes : on reconstruit
    // l'index {id -> ligne} après chacune plutôt que de tenter un
    // correctif partiel.
    idsToDelete.forEach(function (deleteId) {
      var row = resolveRow_(deleteId, schema);
      sheet.deleteRow(row);
      rebuildIdRowMap_(schema);
    });

    tasks = tasks.filter(function (t) { return idsToDelete.indexOf(t.id) === -1; });

    var affectedIds = [];
    if (schema.map.dependencies) {
      tasks.forEach(function (t) {
        var remaining = t.dependencies.filter(function (d) { return idsToDelete.indexOf(d) === -1; });
        if (remaining.length !== t.dependencies.length) {
          t.dependencies = remaining;
          affectedIds.push(t.id);
          var r = resolveRow_(t.id, schema);
          sheet.getRange(r, schema.map.dependencies.index + 1).setValue(joinDependencies_(t.dependencies));
        }
      });
    }

    // La suppression ne déplace rien directement (pas de seed de cascade),
    // mais si l'ancien parent perd son dernier enfant restant, son rollup
    // change — ce qui peut à son tour affecter d'éventuels successeurs
    // (une autre tâche dépendant de ce parent) : applyCascadeAndRollup_
    // gère cet enchaînement.
    var result = formerParent
      ? applyCascadeAndRollup_(tasks, schema, sheet, [], false, [formerParent])
      : { updates: [], conflicts: computeLockConflicts_(tasks) }; // les dépendances des survivants ont pu changer ci-dessus

    cacheSet_(CACHE_KEYS.TASKS, tasks);
    return { id: id, deletedIds: idsToDelete, affected: affectedIds, cascaded: result.updates, conflicts: result.conflicts };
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
  lock.waitLock(20000);
  try {
    assertIsAdmin_();
    var schema = getSchema_(false);
    if (!schema.map.dependencies) throw new Error('No "Dependencies" column found in the sheet.');

    var tasks = cacheGet_(CACHE_KEYS.TASKS);
    if (!tasks) tasks = readAllTasksFromSheet_(schema);

    var target = tasks.filter(function (t) { return t.id === toId; })[0];
    var source = tasks.filter(function (t) { return t.id === fromId; })[0];
    if (!target || !source) throw new Error('Source or target task not found.');

    // Une tâche sommaire (qui a des sous-tâches) ne peut pas dépendre
    // directement d'une autre tâche : ses dates sont exclusivement dérivées
    // de ses enfants (voir cascadeSchedule_), donc un tel lien n'aurait
    // silencieusement aucun effet. On préfère refuser explicitement plutôt
    // que de laisser l'utilisateur croire que la contrainte est respectée.
    if (tasks.some(function (t) { return t.parent === toId; })) {
      throw new Error('Cannot add a dependency on "' + target.name + '": it has sub-tasks, so its schedule is derived from them. Link the dependency to the relevant sub-task(s) instead.');
    }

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
    // elle est donc elle-même candidate au recalcul, puis ses successeurs
    // et le rollup de la/les tâche(s) parente(s) concernée(s).
    var result = applyCascadeAndRollup_(tasks, schema, sheet, toId, true);
    cacheSet_(CACHE_KEYS.TASKS, tasks);

    return { id: toId, dependencies: target.dependencies, cascaded: result.updates, conflicts: result.conflicts };
  } finally {
    lock.releaseLock();
  }
}

/** Retire une dépendance précédemment créée par addDependency. */
function removeDependency(fromId, toId) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    assertIsAdmin_();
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

    // Retirer une dépendance ne déplace jamais rien, mais peut résoudre un
    // conflit de verrouillage (voir computeLockConflicts_) si `target` (ou
    // un de ses dépendants) était verrouillée et bloquée par ce lien.
    var conflicts = computeLockConflicts_(tasks);

    cacheSet_(CACHE_KEYS.TASKS, tasks);
    return { id: toId, dependencies: target.dependencies, conflicts: conflicts };
  } finally {
    lock.releaseLock();
  }
}

/**
 * Réordonne une tâche par glisser-déposer, en la déplaçant physiquement
 * juste avant/après une autre tâche AYANT LE MÊME PARENT dans la feuille
 * (deux tâches racines - sans parent - comptent comme "même parent").
 * L'ordre d'affichage est entièrement dérivé de l'ordre des lignes de la
 * feuille (il n'existe pas de colonne "Ordre" dédiée) : on déplace donc
 * réellement la ligne, plutôt que de s'appuyer sur `Sheet.moveRows` (dont
 * le comportement exact insertion/écrasement n'est pas assez documenté
 * pour l'utiliser sans risque sur les données) — on lit la ligne source,
 * on la supprime, puis on insère une ligne vide à la position cible et on
 * y réécrit les valeurs : chaque étape est sans ambiguïté.
 *
 * Étape 1 : ne gère que le réordonnancement au sein d'un même parent ; le
 * changement de parent par glisser-déposer sera géré séparément.
 *
 * @param {string} draggedId Tâche déplacée.
 * @param {string} targetId Tâche de référence (doit avoir le même parent).
 * @param {boolean} insertBefore Si true, insère avant targetId, sinon après.
 * @return {{moved:boolean}}
 */
function reorderTask(draggedId, targetId, insertBefore) {
  if (draggedId === targetId) return { moved: false };

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    assertIsAdmin_();
    var schema = getSchema_(false);
    var sheet = getTasksSheet_();

    var tasks = cacheGet_(CACHE_KEYS.TASKS);
    if (!tasks) tasks = readAllTasksFromSheet_(schema);

    var dragged = tasks.filter(function (t) { return t.id === draggedId; })[0];
    var target = tasks.filter(function (t) { return t.id === targetId; })[0];
    if (!dragged || !target) throw new Error('Task not found.');
    if ((dragged.parent || '') !== (target.parent || '')) {
      throw new Error('Tasks must have the same parent to be reordered this way.');
    }

    var sourceRow = resolveRow_(draggedId, schema);
    var rowValues = sheet.getRange(sourceRow, 1, 1, schema.columnCount).getValues();

    sheet.deleteRow(sourceRow);

    // Décale la copie en mémoire de l'index {id -> ligne} plutôt que de la
    // reconstruire entièrement (un scan complet de la colonne ID) : sur un
    // planning avec beaucoup de tâches, ce scan à répétition allongeait
    // sensiblement la durée pendant laquelle le verrou est retenu, ce qui
    // provoquait des "Expiration de la demande de verrouillage" en cas
    // d'usage intensif (plusieurs réordonnancements rapprochés). resolveRow_
    // valide quand même la cible contre la cellule réelle et reconstruit
    // l'index si elle est incohérente (édition manuelle concurrente).
    var map = cacheGet_(CACHE_KEYS.IDROWMAP) || rebuildIdRowMap_(schema);
    delete map[draggedId];
    Object.keys(map).forEach(function (id) { if (map[id] > sourceRow) map[id]--; });
    cacheSet_(CACHE_KEYS.IDROWMAP, map);

    var targetRow = resolveRow_(targetId, schema);
    var destinationRow = insertBefore ? targetRow : targetRow + 1;

    sheet.insertRowBefore(destinationRow);
    sheet.getRange(destinationRow, 1, 1, schema.columnCount).setValues(rowValues);

    map = cacheGet_(CACHE_KEYS.IDROWMAP) || rebuildIdRowMap_(schema); // resolveRow_ peut l'avoir reconstruit ci-dessus
    Object.keys(map).forEach(function (id) { if (map[id] >= destinationRow) map[id]++; });
    map[draggedId] = destinationRow;
    cacheSet_(CACHE_KEYS.IDROWMAP, map);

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

  // Tâches "sommaires" (qui ont au moins un enfant, voir colonne "Parent") :
  // leurs dates ne sont jamais déplacées par la cascade, exactement comme le
  // formulaire les refuse en édition manuelle — elles restent à 100% dérivées
  // de leurs enfants (recomputeParentRollups_), sinon une dépendance ciblant
  // une tâche sommaire écrirait une date incohérente avec ses propres enfants.
  var hasChildrenIds = {};
  tasks.forEach(function (t) { if (t.parent) hasChildrenIds[t.parent] = true; });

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
    if (hasChildrenIds[t.id]) return; // tâche sommaire : dates dérivées de ses enfants, jamais de la cascade
    if (t.locked) return; // tâche verrouillée : jamais déplacée automatiquement, voir computeLockConflicts_
    var deps = (t.dependencies || []).map(function (d) { return byId[d]; }).filter(Boolean);
    if (!deps.length) return; // pas de dépendance connue : reste une ancre manuelle

    var maxEnd = null;
    deps.forEach(function (d) { if (!maxEnd || d.end > maxEnd) maxEnd = d.end; });
    // maxEnd <= t.start : la tâche démarre déjà à temps (éventuellement avec
    // de la marge) — ne surtout pas la faire reculer pour coller exactement
    // à la fin de sa dépendance. Seul maxEnd > t.start est une vraie
    // violation de la contrainte, à corriger en avançant la tâche.
    if (!maxEnd || maxEnd <= t.start) return;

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

/**
 * Vrai si `t` (verrouillée) est en conflit avec ses dépendances, c-à-d si
 * l'une d'elles finit après son propre début — puisqu'une tâche verrouillée
 * n'est jamais déplacée automatiquement (voir cascadeSchedule_), une telle
 * situation ne se résorbe jamais seule et doit être signalée plutôt
 * qu'ignorée en silence.
 */
function computeTaskConflict_(t, byId) {
  if (!t.locked) return false;
  var maxEnd = null;
  (t.dependencies || []).forEach(function (depId) {
    var d = byId[depId];
    if (d && (!maxEnd || d.end > maxEnd)) maxEnd = d.end;
  });
  return !!maxEnd && maxEnd > t.start;
}

/**
 * Recalcule `task.conflict` pour toutes les tâches verrouillées (propriété
 * dérivée, jamais persistée dans la feuille — voir rowToTask_). Appelée
 * après chaque lecture/écriture pour toujours refléter l'état courant des
 * dépendances, même quand rien n'a directement bougé (ex: on vient tout
 * juste de cocher "Locked").
 * @return {Array<{id:string, conflict:boolean}>} Uniquement les tâches verrouillées.
 */
function computeLockConflicts_(tasks) {
  var byId = {};
  tasks.forEach(function (t) { byId[t.id] = t; });
  var lockedStatus = [];
  tasks.forEach(function (t) {
    t.conflict = computeTaskConflict_(t, byId);
    if (t.locked) lockedStatus.push({ id: t.id, conflict: t.conflict });
  });
  return lockedStatus;
}

/**
 * Enchaîne cascadeSchedule_ (auto-scheduling par dépendances) et
 * recomputeParentRollups_ (rollup des tâches parentes) jusqu'à stabilité :
 * comme une tâche parente peut elle-même avoir des dépendants (une autre
 * tâche dépendant explicitement d'une phase, par exemple), un rollup peut
 * à son tour déclencher un nouveau tour de cascade, qui peut lui-même
 * affecter un autre parent, etc. Le plafond de 10 tours n'est qu'un
 * garde-fou (la détection de cycles empêche déjà toute boucle infinie
 * réelle) — en pratique, la hiérarchie/les dépendances d'un planning ne
 * sont jamais assez profondes pour l'atteindre.
 *
 * @param {Array} tasks Liste des tâches en mémoire, à jour.
 * @param {Object} schema Schéma courant.
 * @param {Sheet} sheet Feuille cible.
 * @param {string|Array<string>} seedIds Tâche(s) à l'origine du recalcul
 *   (transmis à cascadeSchedule_ ; peut être un tableau vide si seul un
 *   rollup direct est nécessaire, voir deleteTask).
 * @param {boolean} includeSeedItself Voir cascadeSchedule_.
 * @param {Array<string>=} extraParentSeeds Tâches parentes à recalculer dès
 *   le premier tour, en plus de celles déduites de seedIds (ex: un ancien
 *   parent qui vient de perdre un enfant).
 * @return {{updates:Array<{id:string, start:string, end:string, progress:number=}>, conflicts:Array<{id:string, conflict:boolean}>}}
 */
function applyCascadeAndRollup_(tasks, schema, sheet, seedIds, includeSeedItself, extraParentSeeds) {
  var allUpdates = [];
  var currentSeeds = seedIds ? (Array.isArray(seedIds) ? seedIds.slice() : [seedIds]) : [];
  var currentIncludeSeed = includeSeedItself;
  var pendingExtraSeeds = extraParentSeeds || [];

  for (var pass = 0; pass < 10; pass++) {
    var cascaded = currentSeeds.length ? cascadeSchedule_(tasks, schema, sheet, currentSeeds, currentIncludeSeed) : [];
    var changedIds = (currentIncludeSeed ? currentSeeds : []).concat(cascaded.map(function (c) { return c.id; }));
    var parentSeeds = collectParentSeeds_(tasks, changedIds).concat(pendingExtraSeeds);
    pendingExtraSeeds = []; // uniquement au premier tour

    var rollup = recomputeParentRollups_(tasks, schema, sheet, parentSeeds);
    allUpdates = allUpdates.concat(cascaded, rollup);

    if (!rollup.length) break; // plus rien à propager

    // Les tâches parentes qui viennent de changer via rollup peuvent avoir
    // elles-mêmes des dépendants : nouveau tour de cascade à partir d'elles.
    currentSeeds = rollup.map(function (r) { return r.id; });
    currentIncludeSeed = true;
  }

  // Recalcule aussi les conflits de verrouillage (voir computeLockConflicts_)
  // sur l'ensemble des tâches : pas seulement celles déplacées ci-dessus,
  // car verrouiller/déverrouiller une tâche ou changer ses dépendances ne
  // déclenche pas forcément de déplacement, mais peut quand même changer
  // son statut de conflit.
  var conflicts = computeLockConflicts_(tasks);

  return { updates: allUpdates, conflicts: conflicts };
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
    start: formatDateForClient_(get('start')),
    end: formatDateForClient_(get('end')),
    progress: schema.map.progress ? clamp_(Number(get('progress')) || 0, 0, 100) : 0,
    dependencies: schema.map.dependencies ? parseDependencies_(get('dependencies')) : [],
    resource: schema.map.resource ? String(get('resource') || '') : '',
    color: schema.map.color ? String(get('color') || '') : '',
    parent: schema.map.parent ? String(get('parent') || '') : '',
    locked: schema.map.locked ? parseBoolean_(get('locked')) : false,
    conflict: false, // dérivé, jamais stocké — voir computeLockConflicts_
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
  if (schema.map.start) row[schema.map.start.index] = formatDateForSheet_(task.start);
  if (schema.map.end) row[schema.map.end.index] = formatDateForSheet_(task.end);
  if (schema.map.progress) row[schema.map.progress.index] = clamp_(Number(task.progress) || 0, 0, 100);
  if (schema.map.dependencies) row[schema.map.dependencies.index] = joinDependencies_(task.dependencies || []);
  if (schema.map.resource) row[schema.map.resource.index] = task.resource || '';
  if (schema.map.color) row[schema.map.color.index] = task.color || '';
  if (schema.map.parent) row[schema.map.parent.index] = task.parent || '';
  if (schema.map.locked) row[schema.map.locked.index] = !!task.locked;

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
    start: data.start,
    end: data.end,
    progress: clamp_(Number(data.progress) || 0, 0, 100),
    dependencies: Array.isArray(data.dependencies)
      ? data.dependencies.filter(function (d) { return !!d; })
      : undefined,
    resource: data.resource ? String(data.resource).trim() : '',
    color: data.color ? String(data.color).trim() : '',
    parent: data.parent ? String(data.parent).trim() : '',
    locked: !!data.locked,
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
 * Indique si assigner `newParentId` comme parent de `taskId` créerait un
 * cycle, c-à-d si `newParentId` est déjà (directement ou indirectement)
 * un descendant de `taskId` — dans ce cas, taskId deviendrait son propre
 * ancêtre. Remonte la chaîne des parents à partir de newParentId.
 */
function wouldCreateParentCycle_(tasks, taskId, newParentId) {
  if (!newParentId) return false;
  if (newParentId === taskId) return true;

  var byId = {};
  tasks.forEach(function (t) { byId[t.id] = t; });

  var current = byId[newParentId];
  var visited = {};
  while (current && current.parent) {
    if (current.parent === taskId) return true;
    if (visited[current.id]) break; // cycle préexistant ailleurs : pas notre souci ici
    visited[current.id] = true;
    current = byId[current.parent];
  }
  return false;
}

/** IDs des tâches parentes (directes) des tâches listées — alimente recomputeParentRollups_. */
function collectParentSeeds_(tasks, ids) {
  var byId = {};
  tasks.forEach(function (t) { byId[t.id] = t; });
  var seeds = [];
  ids.forEach(function (id) {
    var t = byId[id];
    if (t && t.parent) seeds.push(t.parent);
  });
  return seeds;
}

/** IDs de rootId et de toute sa descendance (sous-tâches, récursivement) — utilisé par deleteTask pour la suppression en cascade. */
function collectDescendantIds_(tasks, rootId) {
  var childrenOf = {};
  tasks.forEach(function (t) {
    if (t.parent) {
      if (!childrenOf[t.parent]) childrenOf[t.parent] = [];
      childrenOf[t.parent].push(t.id);
    }
  });

  var result = [rootId];
  var queue = [rootId];
  while (queue.length) {
    var current = queue.shift();
    (childrenOf[current] || []).forEach(function (childId) {
      result.push(childId);
      queue.push(childId);
    });
  }
  return result;
}

/**
 * Recalcule et persiste les dates (min/max des enfants) et l'avancement
 * (moyenne pondérée par la durée) des tâches "parentes" (tâches sommaires),
 * en remontant la hiérarchie aussi loin que nécessaire — une tâche parente
 * peut elle-même être l'enfant d'une autre. `seedParentIds` liste les
 * tâches parentes potentiellement affectées (typiquement : le parent
 * direct d'une tâche qui vient de changer, plus son ancien parent en cas
 * de ré-affectation) ; leurs propres ancêtres sont déduits automatiquement.
 * Une tâche parente qui n'a (plus) aucun enfant garde ses dernières
 * valeurs connues plutôt que d'être réinitialisée.
 * @return {Array<{id:string, start:string, end:string, progress:number}>}
 */
function recomputeParentRollups_(tasks, schema, sheet, seedParentIds) {
  if (!schema.map.parent || !seedParentIds || !seedParentIds.length) return [];

  var byId = {};
  tasks.forEach(function (t) { byId[t.id] = t; });

  var childrenOf = {};
  tasks.forEach(function (t) {
    if (t.parent && byId[t.parent]) {
      if (!childrenOf[t.parent]) childrenOf[t.parent] = [];
      childrenOf[t.parent].push(t.id);
    }
  });

  var toRecompute = {};
  var queue = seedParentIds.filter(function (id) { return byId[id]; });
  while (queue.length) {
    var pid = queue.shift();
    if (toRecompute[pid]) continue;
    toRecompute[pid] = true;
    var grandparent = byId[pid].parent;
    if (grandparent && byId[grandparent]) queue.push(grandparent);
  }

  var depthCache = {};
  function depthOf(id) {
    if (depthCache[id] !== undefined) return depthCache[id];
    var t = byId[id];
    var d = (t && t.parent && byId[t.parent]) ? depthOf(t.parent) + 1 : 0;
    depthCache[id] = d;
    return d;
  }
  // Du plus profond au moins profond : un niveau doit lire ses propres
  // enfants (déjà recalculés s'il s'agit eux-mêmes de tâches parentes)
  // avant que son propre parent ne soit à son tour recalculé.
  var ordered = Object.keys(toRecompute).sort(function (a, b) { return depthOf(b) - depthOf(a); });

  var updated = [];
  ordered.forEach(function (id) {
    var t = byId[id];
    var children = (childrenOf[id] || []).map(function (cid) { return byId[cid]; }).filter(Boolean);
    if (!children.length) return; // plus aucun enfant : on laisse ses dernières valeurs connues

    var minStart = null, maxEnd = null, weightedSum = 0, weightTotal = 0;
    children.forEach(function (c) {
      if (!minStart || c.start < minStart) minStart = c.start;
      if (!maxEnd || c.end > maxEnd) maxEnd = c.end;
      var weight = Math.max(daysBetweenIso_(c.start, c.end), 1); // jalon (durée 0) pondéré comme 1 jour
      weightedSum += weight * clamp_(Number(c.progress) || 0, 0, 100);
      weightTotal += weight;
    });
    var newProgress = weightTotal > 0 ? Math.round(weightedSum / weightTotal) : 0;

    if (t.start === minStart && t.end === maxEnd && t.progress === newProgress) return;

    t.start = minStart;
    t.end = maxEnd;
    t.progress = newProgress;

    var row = resolveRow_(t.id, schema);
    if (schema.map.start) sheet.getRange(row, schema.map.start.index + 1).setValue(formatDateForSheet_(minStart));
    if (schema.map.end) sheet.getRange(row, schema.map.end.index + 1).setValue(formatDateForSheet_(maxEnd));
    if (schema.map.progress) sheet.getRange(row, schema.map.progress.index + 1).setValue(newProgress);

    updated.push({ id: t.id, start: minStart, end: maxEnd, progress: newProgress });
  });

  return updated;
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
