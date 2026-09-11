// Mapper explicite TaskEntity (currentTasksById, notre source de vérité)
// <-> DhtmlxTask (le modèle de présentation de la librairie Gantt) —
// ARCHITECTURE.md §5.4 : "ne jamais persister le format brut [DHTMLX]".
// Porté depuis l'ancien JavaScript.html, extrait dans son propre fichier
// pour isoler ce mapping du reste de la logique UI (voir client.js).
//
// Dépend de l'état global défini dans client.js (currentTasksById,
// currentSchema, collapsedTasks_, gantt) : les déclarations `function`
// étant hoistées, l'ordre de concaténation des deux fichiers (voir
// main.ts) n'a pas d'importance — seul l'ordre d'EXÉCUTION compte, et ces
// fonctions ne sont jamais appelées avant DOMContentLoaded.

var NOTES_HEADER_SYNONYMS = ['notes', 'note', 'commentaire', 'commentaires', 'remarque', 'remarques'];

var COLOR_PRESETS = ['#2a78d6', '#eb6834', '#1baf7a', '#eda100', '#e87ba4', '#008300', '#4a3aa7', '#e34948'];
var rootColorAssignment_ = {};
var nextPaletteIndex = 0;

/** Nom de la tâche, éventuellement suivi de sa note (voir getTaskNoteValue_), précédé de ⚠️ en cas de conflit de verrouillage. */
function buildTaskLabel_(task) {
  var label = (notesVisible && task.note) ? (task.text + ' — ' + task.note) : task.text;
  return task.conflict ? ('⚠️ ' + label) : label;
}

var _taskTextMeasureCtx_ = null;
function taskLabelFitsInsideBar_(start, end, label) {
  if (!label) return true;
  if (!_taskTextMeasureCtx_) {
    _taskTextMeasureCtx_ = document.createElement('canvas').getContext('2d');
    _taskTextMeasureCtx_.font = '13px Arial, sans-serif';
  }
  var barWidth = gantt.posFromDate(end) - gantt.posFromDate(start);
  var textWidth = _taskTextMeasureCtx_.measureText(label).width;
  return textWidth + 12 <= barWidth;
}

/**
 * Applique les recalculs automatiques de planning renvoyés par le serveur
 * (auto-scheduling + rollup, voir applyCascadeAndRollup côté
 * packages/planner/src/scheduling) aux tâches DHTMLX correspondantes.
 */
function applyCascadedUpdates_(cascaded) {
  if (!cascaded || !cascaded.length) return;
  cascaded.forEach(function (c) {
    var t = currentTasksById[c.id];
    if (!t) return;
    t.start = c.start;
    t.end = c.end;
    if (c.progress !== undefined) t.progress = c.progress;
    if (!gantt.isTaskExists(c.id)) return;

    var gt = gantt.getTask(c.id);
    var isSummary = gt.type === gantt.config.types.project;
    gt.start_date = isoToDateObj_(c.start);
    if (!isSummary && c.start === c.end) {
      gt.type = gantt.config.types.milestone;
      gt.end_date = undefined;
      gt.duration = 0;
    } else {
      if (!isSummary) gt.type = gantt.config.types.task;
      gt.end_date = isoToDateObj_(c.end);
    }
    if (c.progress !== undefined) gt.progress = clampNumber_(c.progress, 0, 100) / 100;
    gantt.updateTask(c.id);
  });
}

/** Met à jour l'indicateur visuel de conflit (⚠️ + contour) des tâches verrouillées concernées, sans toucher à leurs dates. */
function applyConflictUpdates_(conflicts) {
  if (!conflicts || !conflicts.length) return;
  conflicts.forEach(function (c) {
    var t = currentTasksById[c.id];
    if (t) t.conflict = !!c.conflict;
    if (!gantt.isTaskExists(c.id)) return;
    var gt = gantt.getTask(c.id);
    gt.conflict = !!c.conflict;
    gantt.updateTask(c.id);
  });
}

/** Projette currentTasksById vers le format attendu par gantt.parse(). Une "phase" est une tâche sans parent comme une autre. */
function buildGanttPayload_() {
  var data = [];

  var taskIds = Object.keys(currentTasksById).sort(function (a, b) {
    return (currentTasksById[a]._order || 0) - (currentTasksById[b]._order || 0);
  });

  var childTaskIds = {};
  taskIds.forEach(function (id) {
    var p = currentTasksById[id].parent;
    if (p && p !== id && currentTasksById[p]) {
      if (!childTaskIds[p]) childTaskIds[p] = [];
      childTaskIds[p].push(id);
    }
  });

  taskIds.forEach(function (id) {
    var task = currentTasksById[id];
    var hasChildren = !!(childTaskIds[id] && childTaskIds[id].length);
    var isMilestone = !hasChildren && task.start === task.end;
    var rootId = rootAncestorId_(task);
    var color = /^#([0-9a-f]{3}){1,2}$/i.test(task.color || '') ? task.color : colorForRootAncestor_(rootId);
    var validParentTaskId = (task.parent && task.parent !== id && currentTasksById[task.parent]) ? task.parent : null;

    var ganttTask = {
      id: task.id,
      text: task.name,
      type: hasChildren ? gantt.config.types.project : (isMilestone ? gantt.config.types.milestone : gantt.config.types.task),
      start_date: isoToDateObj_(task.start),
      progress: clampNumber_(task.progress, 0, 100) / 100,
      parent: validParentTaskId || 0,
      color: color,
      resource: task.resource || '',
      tags: task.tags || [],
      note: getTaskNoteValue_(task),
      conflict: !!task.conflict
    };
    if (hasChildren) ganttTask.open = !collapsedTasks_[id];
    if (!isMilestone) ganttTask.end_date = isoToDateObj_(task.end);
    data.push(ganttTask);
  });

  var links = [];
  taskIds.forEach(function (id) {
    var task = currentTasksById[id];
    (task.dependencies || []).forEach(function (depId) {
      if (currentTasksById[depId]) {
        links.push({ id: depId + '__' + id, source: depId, target: id, type: '0' });
      }
    });
  });

  return { data: data, links: links };
}

/** Retrouve, parmi schema.extra, l'en-tête qui correspond à "Notes" (voir NOTES_HEADER_SYNONYMS). */
function findNotesHeader_(schema) {
  if (!schema || !schema.extra) return null;
  for (var i = 0; i < schema.extra.length; i++) {
    var header = schema.extra[i].header;
    var norm = String(header || '').normalize('NFD').replace(new RegExp('\\p{Diacritic}', 'gu'), '').toLowerCase().trim();
    if (NOTES_HEADER_SYNONYMS.indexOf(norm) !== -1) return header;
  }
  return null;
}

/** Valeur de la colonne "Notes" pour une tâche (via task.extra), ou '' si absente/non configurée. */
function getTaskNoteValue_(task) {
  var header = findNotesHeader_(currentSchema);
  if (!header || !task.extra) return '';
  return task.extra[header] || '';
}

/** Remonte la chaîne des tâches parentes jusqu'à la racine (tâche sans parent, ou parent invalide/cyclique) et retourne son ID. */
function rootAncestorId_(task) {
  var current = task;
  var visited = {};
  while (current && current.parent && current.parent !== current.id && currentTasksById[current.parent] && !visited[current.id]) {
    visited[current.id] = true;
    current = currentTasksById[current.parent];
  }
  return current.id;
}

/** Couleur par défaut déduite de la tâche racine, assignée en ordre fixe de première rencontre (jamais par hachage). */
function colorForRootAncestor_(rootId) {
  if (!rootColorAssignment_[rootId]) {
    rootColorAssignment_[rootId] = COLOR_PRESETS[nextPaletteIndex % COLOR_PRESETS.length];
    nextPaletteIndex++;
  }
  return rootColorAssignment_[rootId];
}
