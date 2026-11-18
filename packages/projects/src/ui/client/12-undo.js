// --- Annuler (Ctrl+Z) -------------------------------------------------------------
// Les écritures annulables passent par `runTracked` : le serveur (service/undo.ts)
// renvoie, avec leur résultat, ce qu'elles ont changé (cascades comprises). Chaque
// étape va sur une pile propre au projet et à l'espace ouverts, pour la session.
// Une fiche enregistrée fait plusieurs écritures : `beginUndo`/`endUndo` en font
// une seule étape. Une suppression s'annule par la corbeille. L'annulation
// n'écrit rien si une des cartes a été modifiée depuis (par quelqu'un d'autre ou
// ailleurs) : elle le dit.

const UNDO_MAX = 20;
/** { code, space, label, items } ou { code, space, label, restore } ; la plus récente en dernier. */
let undoStack = [];
/** Étape en cours de constitution (une fiche qui fait plusieurs écritures). */
let undoGroup = null;
let undoBusy = false;
let undoPending = 0;
/** L'étape que la dernière écriture annulable a posée (null : rien changé, ou étape groupée). */
let lastUndoStep = null;

/** Libellé d'une étape sur une carte du tableau : « {title} » modifiée, déplacée… */
function undoLabel(key, id) {
  const task = tree && tree.byId.get(id);
  return t(key, { title: task ? task.title : '' });
}

/** Comme run(name, …args) pour updateTask, updateTasks, moveTask, setInPlanning, mais annulable. */
function runTracked(label, name) {
  const args = Array.prototype.slice.call(arguments, 2);
  const code = args[0];
  const where = space();
  undoPending++;
  return run('tracked', name, args).then(res => {
    undoPending--;
    if (undoGroup) {
      undoGroup.items = mergeUndo(undoGroup.items, res.undo || []);
      lastUndoStep = null;
    } else lastUndoStep = pushUndo({ code, space: where, label, items: res.undo || [] });
    return res.result;
  }, err => { undoPending--; throw err; });
}

/** Les écritures qui suivent, jusqu'à `endUndo`, ne font qu'une étape. */
function beginUndo(label) {
  undoGroup = { code: currentCode, space: space(), label, items: [] };
}

function endUndo() {
  const group = undoGroup;
  undoGroup = null;
  if (group) pushUndo(group);
  return group;
}

/** Une suppression : `restore` la fait revenir de la corbeille. */
function pushUndoRestore(label, restore) {
  return pushUndo({ code: currentCode, space: space(), label, restore });
}

function pushUndo(step) {
  if (!step.restore && !(step.items && step.items.length)) return null;
  undoStack.push(step);
  if (undoStack.length > UNDO_MAX * 3) undoStack.shift();
  // Une pile par projet et par espace : au-delà de UNDO_MAX, la plus ancienne du même projet sort.
  const mine = undoStack.filter(s => s.code === step.code && s.space === step.space);
  if (mine.length > UNDO_MAX) undoStack.splice(undoStack.indexOf(mine[0]), 1);
  updateUndoButton();
  return step;
}

/**
 * Deux écritures d'une même étape : pour chaque tâche, les valeurs d'avant la
 * première qui l'a touchée, et la date de la dernière.
 */
function mergeUndo(first, then) {
  const out = first.map(i => Object.assign({}, i, { before: Object.assign({}, i.before) }));
  then.forEach(i => {
    const prev = out.find(x => x.id === i.id);
    if (!prev) { out.push(Object.assign({}, i, { before: Object.assign({}, i.before) })); return; }
    Object.keys(i.before).forEach(k => { if (!Object.prototype.hasOwnProperty.call(prev.before, k)) prev.before[k] = i.before[k]; });
    prev.at = i.at;
  });
  return out;
}

/**
 * Après une annulation, une étape plus ancienne sur les mêmes tâches attendait
 * la date d'avant l'étape annulée : elle attend désormais celle que
 * l'annulation vient d'écrire (sinon elle se croirait en conflit).
 */
function rebaseUndo(older, undone, written) {
  return older.map(i => {
    const u = undone.find(x => x.id === i.id);
    if (!u || !written[i.id] || u.from !== i.at) return i;
    return Object.assign({}, i, { at: written[i.id] });
  });
}

function currentUndo() {
  for (let i = undoStack.length - 1; i >= 0; i--) {
    const s = undoStack[i];
    if (s.code === currentCode && s.space === space()) return s;
  }
  return null;
}

/** Lien « Annuler » d'un message de confirmation : annule cette étape-là. */
function undoAction(step) {
  return step ? { label: t('task.undo'), run: () => undoStep(step) } : null;
}

function undoLast() {
  if (!canEdit()) return;
  const step = currentUndo();
  if (!step) { showToast(t('undo.nothing')); return; }
  undoStep(step);
}

async function undoStep(step) {
  if (undoBusy) return;
  if (undoPending || undoGroup) { showToast(t('undo.wait')); return; }
  const at = undoStack.indexOf(step);
  if (at < 0 || step.code !== currentCode || step.space !== space()) return;
  undoBusy = true;
  undoStack.splice(at, 1);
  updateUndoButton();
  try {
    if (step.restore) {
      await step.restore();
      return;
    }
    const res = await run('undo', step.code, step.items, step.space);
    if (!res.done) {
      showToast(undoConflictText(res.conflicts || []), true);
      return;
    }
    undoStack.forEach(s => { if (s.items && s.code === step.code && s.space === step.space) s.items = rebaseUndo(s.items, step.items, res.written || {}); });
    showToast(t('undo.done', { label: step.label }));
  } catch (err) {
    failure(err);
  } finally {
    undoBusy = false;
    updateUndoButton();
    if (step.code === currentCode) loadBoard(false);
  }
}

function undoConflictText(conflicts) {
  const c = conflicts[0];
  if (!c || !c.title) return t('undo.gone');
  const key = c.by && c.by === me ? 'undo.conflictSelf' : 'undo.conflict';
  const more = conflicts.length > 1 ? ' ' + t('undo.conflictMore', { n: conflicts.length - 1 }) : '';
  return t(key, { title: c.title, who: personName(c.by, true) }) + more;
}

function updateUndoButton() {
  const btn = document.getElementById('btnUndo');
  if (!btn) return;
  btn.hidden = !canEdit();
  const step = currentUndo();
  btn.disabled = !step || undoBusy;
  btn.title = step ? t('undo.tooltip', { label: step.label }) : t('undo.empty');
}

function isTyping(el) {
  if (!el) return false;
  const tag = (el.tagName || '').toLowerCase();
  return tag === 'input' || tag === 'textarea' || tag === 'select' || !!el.isContentEditable;
}

function wireUndo() {
  document.getElementById('btnUndo').addEventListener('click', undoLast);
  document.addEventListener('keydown', e => {
    if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || String(e.key).toLowerCase() !== 'z') return;
    // Dans un champ, Ctrl+Z reste celui du navigateur ; une fenêtre ouverte (fiche…) garde la main.
    if (isTyping(e.target) || document.querySelector('.active[id$="Modal"]')) return;
    e.preventDefault();
    undoLast();
  });
}
