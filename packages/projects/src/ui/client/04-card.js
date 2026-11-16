// --- Fiche d'une carte ----------------------------------------------------------

/** Carte ouverte ; `null` pour une création. */
let currentTask = null;
let createContext = { parentId: '', origin: 'kanban' };
let activityItems = [];

function fillStateSelect() {
  const select = document.getElementById('inputState');
  const value = select.value;
  select.innerHTML = STATES.map(s => `<option value="${s}">${escapeHtml(t('state.' + s))}</option>`).join('');
  if (value) select.value = value;
  const prio = document.getElementById('inputPriority');
  const pv = prio.value || 'P2';
  prio.innerHTML = PRIORITIES.map(p => `<option value="${p}">${escapeHtml(t('priority.' + p))}</option>`).join('');
  prio.value = pv;
}

/** Carte vierge sous `parentId` : tags du parent, « Au planning » selon l'endroit où elle est créée. */
function newTaskDraft(parentId) {
  const parent = parentId ? tree.byId.get(parentId) : null;
  const inPlanning = createContext.origin === 'gantt' || !!(parent && parent.inPlanning);
  return {
    id: '', parentId, title: '', description: '', state: 'Not started', priority: 'P2', owners: [], watchers: [],
    tags: parent ? parent.tags || [] : [], inPlanning, start: '', end: '', due: '', progress: 0, milestone: false, locked: false,
    type: '', frequency: '', series: null, occurrence: null, links: []
  };
}

function openTaskForCreate(ctx) {
  if (!canEdit()) return;
  currentTask = null;
  createContext = Object.assign({ parentId: '', origin: currentView === 'gantt' ? 'gantt' : 'kanban' }, ctx || {});
  fillTaskForm(newTaskDraft(createContext.parentId));
  fillTemplatePick(false);
  document.getElementById('btnSaveTask').textContent = t('action.create');
  document.getElementById('taskModal').classList.add('active');
  document.getElementById('inputTitle').focus();
  renderAlsoOpen();
}

/** opts.deps : déplie la rubrique Dépendances (clic sur une flèche du graphe). */
function openTask(id, opts) {
  const task = tree.byId.get(id);
  if (!task) return;
  currentTask = task;
  fillTaskForm(task);
  fillTemplatePick(true);
  document.getElementById('btnSaveTask').textContent = t('action.save');
  document.getElementById('taskModal').classList.add('active');
  loadActivity(task.id);
  if (opts && opts.deps) revealSection('deps');
  renderAlsoOpen();
  nudgePresence();
}

function fillTaskForm(task) {
  const editing = !!task.id;
  closeDatePop();
  resetSections();
  const ro = !canEdit();
  document.getElementById('editTaskId').value = task.id;
  document.getElementById('inputTitle').value = task.title;
  renderBreadcrumb(task);
  showSource(editing ? task : null);
  document.getElementById('inputState').value = task.state || 'Not started';
  setSelectValue('inputPriority', task.priority, 'P2');
  document.getElementById('inputDue').value = task.due || '';
  setPicker('inputOwner', (task.owners || []).map(p => p.name));
  (task.watchers || []).forEach(p => { if (p.email) ownerEmails.set(p.name, p.email); });
  setPicker('inputWatchers', (task.watchers || []).map(p => p.name));
  setPicker('inputTags', task.tags || []);
  setPicker('inputType', splitTypes(task.type));
  fillParentSelect(task);
  fillRecurrence(task);
  document.getElementById('inputInPlanning').checked = !!task.inPlanning;
  document.getElementById('inputStart').value = task.start || '';
  document.getElementById('inputEnd').value = task.end || '';
  document.getElementById('inputMilestone').checked = !!task.milestone;
  syncDuration();
  document.getElementById('inputProgress').value = task.progress || 0;
  document.getElementById('inputLocked').checked = !!task.locked;
  document.getElementById('inputDescription').value = task.description || '';
  setFormLinks(task.links || []);
  renderCustomFields(task);
  setFormDeps(task);
  fillEffort(task);
  document.getElementById('btnDeleteTask').hidden = !editing || ro;
  renderTaskMenu(task);
  // Une tâche venue de Google Tasks qui n'a rien à faire dans ce projet : on la retire sans la supprimer dans Google.
  document.getElementById('btnRemoveTask').hidden = !editing || ro || !task.googleTaskLinked || descendantsOf(task.id).length > 0;
  document.getElementById('btnSaveTask').hidden = ro;
  document.getElementById('inputComment').value = '';
  document.querySelector('.comment-box').hidden = !editing || ro;
  if (!editing) {
    activityItems = [];
    renderActivityTabs();
    document.getElementById('activityList').innerHTML = `<li class="activity-empty">${escapeHtml(t('activity.saveFirst'))}</li>`;
  }
  // Lecteur : tout est grisé, rien n'est envoyé.
  document.querySelectorAll('#taskModal .task-main input, #taskModal .task-main select, #taskModal .task-main textarea, #inputTitle')
    .forEach(el => { el.disabled = ro; });
  ['inputOwner', 'inputWatchers', 'inputTags', 'inputType'].forEach(id => setPickerDisabled(id, ro));
  // Après le grisage des lecteurs : ces deux blocs désactivent aussi des champs pour un éditeur
  // (dates calculées d'un parent, sous-tâche au dernier niveau).
  renderPlanningBox();
  renderSubtasks();
}

const CF_ICONS = { text: 'Aa', number: '#', date: '📅', select: '▾', checkbox: '☑' };

/** Valeurs montrées dans la section, gardées pour la redessiner sans perdre la saisie. */
let cfValues = {};
/** Champs affichés sur la carte ouverte (ids), null = tous ; repris d'un modèle ou retirés à la main. */
let cfActive = null;

const cfEmpty = v => v === undefined || v === null || v === '' || v === false;

function canManageProject() {
  return !!(board && board.project && board.project.role === 'admin');
}

/**
 * Champs personnalisés du projet dans la fiche, à la manière de ClickUp : une
 * ligne par champ (icône du type et nom, puis la valeur), section repliable,
 * vides masquables, et « + » pour qu'un admin du projet crée un champ sur place.
 * `keep` : un champ montré même vide (celui qu'on vient de créer).
 */
function renderCustomFields(task, keep) {
  const defs = (board && board.fields) || [];
  const values = cfValues = Object.assign({}, task.fields || {});
  if (keep === undefined) cfActive = task.activeFields && task.activeFields.length ? new Set(task.activeFields) : null;
  else if (cfActive && keep) cfActive.add(keep);
  const admin = canManageProject() && canEdit();
  const box = document.getElementById('customFieldsBox');
  box.open = !prefs.cfClosed;
  box.classList.toggle('hide-empty', !!prefs.cfHideEmpty);
  document.getElementById('btnCfAdd').hidden = !admin;
  document.getElementById('cfEmpty').hidden = defs.length > 0;
  document.getElementById('cfAddRow').hidden = true;
  document.getElementById('inputCfType').innerHTML = Object.keys(CF_ICONS)
    .map(x => `<option value="${x}">${CF_ICONS[x]} ${escapeHtml(t('ftype.' + x))}</option>`).join('');
  syncCfTypeOptions();
  document.getElementById('customFieldsGrid').innerHTML = defs.map(f => {
    const v = cfEmpty(values[f.id]) ? '' : values[f.id];
    const attrs = `id="cf-${escapeHtml(f.id)}" data-cf="${escapeHtml(f.id)}"`;
    let control;
    if (f.type === 'checkbox') {
      control = `<input type="checkbox" ${attrs}${v ? ' checked' : ''}>`;
    } else if (f.type === 'select') {
      // Une valeur retirée de la liste depuis reste affichée, pour ne pas la perdre à l'enregistrement.
      const options = v && f.options.indexOf(v) < 0 ? f.options.concat([v]) : f.options;
      control = `<select ${attrs}><option value=""></option>${options.map(o => `<option value="${escapeHtml(o)}"${o === v ? ' selected' : ''}>${escapeHtml(o)}</option>`).join('')}</select>`;
    } else {
      const type = f.type === 'number' ? 'number" step="any' : f.type === 'date' ? 'date' : 'text';
      control = `<input type="${type}" ${attrs} value="${escapeHtml(String(v))}">`;
    }
    const empty = v === '' && f.id !== keep;
    const off = cfActive && !cfActive.has(f.id);
    return `<div class="cf-row${empty ? ' is-empty' : ''}${off ? ' is-off' : ''}" data-row="${escapeHtml(f.id)}"><label for="cf-${escapeHtml(f.id)}" title="${escapeHtml(t('ftype.' + f.type))}">`
      + `<span class="cf-icon">${CF_ICONS[f.type] || ''}</span>${escapeHtml(f.name)}</label>${control}`
      + (canEdit() ? `<button type="button" class="cf-off" data-off="${escapeHtml(f.id)}" title="${escapeHtml(t('cf.off'))}" aria-label="×">×</button>` : '') + '</div>';
  }).join('');
  document.querySelectorAll('#customFieldsGrid .cf-off').forEach(b => b.addEventListener('click', () => setFieldActive(b.dataset.off, false)));
  syncCustomFieldsHead();
}

/** Compteur « remplis/total » et libellé du bouton des vides. */
function syncCustomFieldsHead() {
  const defs = (board && board.fields) || [];
  const typed = readCustomFields() || {};
  const shown = defs.filter(f => !cfActive || cfActive.has(f.id));
  const filled = shown.filter(f => !cfEmpty(typed[f.id])).length;
  document.getElementById('cfCount').textContent = shown.length ? `${filled}/${shown.length}` : '';
  // Champs retirés de cette carte : une liste pour en remettre un.
  const pick = document.getElementById('inputCfShow');
  const hiddenDefs = defs.filter(f => cfActive && !cfActive.has(f.id));
  pick.hidden = !hiddenDefs.length || !canEdit();
  pick.innerHTML = `<option value="">${escapeHtml(t('cf.showFieldPick'))}</option>` +
    hiddenDefs.map(f => `<option value="${escapeHtml(f.id)}">${escapeHtml(f.name)}</option>`).join('');
  const btn = document.getElementById('btnCfHideEmpty');
  const hidden = document.querySelectorAll('#customFieldsGrid .cf-row.is-empty').length;
  btn.hidden = !defs.length;
  btn.textContent = prefs.cfHideEmpty ? t('cf.showEmpty', { count: hidden }) : t('cf.hideEmpty');
}

/** Affiche ou retire un champ de la carte ouverte ; un champ retiré perd sa valeur. */
function setFieldActive(id, on) {
  const defs = (board && board.fields) || [];
  if (!cfActive) cfActive = new Set(defs.map(f => f.id));
  const row = document.querySelector(`#customFieldsGrid .cf-row[data-row="${CSS.escape(id)}"]`);
  if (!row) return;
  if (on) {
    cfActive.add(id);
    row.classList.remove('is-off', 'is-empty');
    const el = row.querySelector('[data-cf]');
    if (el) el.focus();
  } else {
    cfActive.delete(id);
    const el = row.querySelector('[data-cf]');
    if (el) { if (el.type === 'checkbox') el.checked = false; else el.value = ''; }
    row.classList.add('is-off');
  }
  syncCustomFieldsHead();
}

/** Ce que la carte enregistre : [] = tous les champs (un nouveau champ du projet y apparaîtra). */
function readActiveFields() {
  const defs = (board && board.fields) || [];
  if (!cfActive || defs.every(f => cfActive.has(f.id))) return [];
  return defs.filter(f => cfActive.has(f.id)).map(f => f.id);
}

function toggleCfHideEmpty(e) {
  e.preventDefault();
  prefs.cfHideEmpty = !prefs.cfHideEmpty;
  savePrefs();
  // Les lignes vidées depuis l'ouverture de la fiche rejoignent les vides au prochain basculement.
  const typed = readCustomFields() || {};
  document.querySelectorAll('#customFieldsGrid .cf-row').forEach(row => {
    const el = row.querySelector('[data-cf]');
    row.classList.toggle('is-empty', cfEmpty(el.type === 'checkbox' ? el.checked : typed[el.dataset.cf]));
  });
  document.getElementById('customFieldsBox').classList.toggle('hide-empty', prefs.cfHideEmpty);
  syncCustomFieldsHead();
}

function toggleCfAddRow(e) {
  e.preventDefault();
  const box = document.getElementById('customFieldsBox');
  const row = document.getElementById('cfAddRow');
  box.open = true;
  row.hidden = !row.hidden;
  if (!row.hidden) document.getElementById('inputCfName').focus();
}

function syncCfTypeOptions() {
  document.getElementById('inputCfOptions').hidden = document.getElementById('inputCfType').value !== 'select';
}

/** Crée le champ dans le projet (admins, revérifié côté serveur) et le montre aussitôt dans la fiche. */
function createCustomField() {
  const name = document.getElementById('inputCfName').value.trim();
  const type = document.getElementById('inputCfType').value;
  const options = document.getElementById('inputCfOptions').value;
  const btn = document.getElementById('btnCfCreate');
  const before = new Set(((board && board.fields) || []).map(f => f.id));
  setBusy(btn, true);
  run('saveField', board.project.code, { name, type, options }).then(fields => {
    setBusy(btn, false);
    const typed = readCustomFields() || {};
    board.fields = fields;
    const added = fields.find(f => !before.has(f.id));
    ['inputCfName', 'inputCfOptions'].forEach(id => { document.getElementById(id).value = ''; });
    renderCustomFields({ fields: Object.assign({}, cfValues, typed) }, added ? added.id : '');
    showToast(t('cf.created', { name }));
    if (added) document.getElementById('cf-' + added.id).focus();
  }, err => { setBusy(btn, false); failure(err); });
}

/** Valeurs saisies des champs personnalisés, ou null si le projet n'en a pas. */
function readCustomFields() {
  const out = {};
  document.querySelectorAll('#customFieldsGrid [data-cf]').forEach(el => { out[el.dataset.cf] = el.type === 'checkbox' ? el.checked : el.value; });
  return Object.keys(out).length ? out : null;
}

function renderBreadcrumb(task) {
  const box = document.getElementById('taskBreadcrumb');
  const chain = task.id ? ancestorsOf(task) : (task.parentId && tree.byId.get(task.parentId) ? ancestorsOf(tree.byId.get(task.parentId)).concat([tree.byId.get(task.parentId)]) : []);
  box.innerHTML = [`<span>${escapeHtml(board.project.name || board.project.code)}</span>`]
    .concat(chain.map(a => `<a href="#" data-id="${escapeHtml(a.id)}">${escapeHtml(a.title)}</a>`)).join(' › ');
  box.querySelectorAll('a').forEach(a => a.addEventListener('click', e => { e.preventDefault(); openTask(a.dataset.id); }));
}

function showSource(task) {
  const link = document.getElementById('taskSourceLink');
  const url = safeUrl(task && task.sourceUrl);
  link.hidden = !(task && (url || task.source));
  if (link.hidden) return;
  link.href = url || '#';
  link.textContent = '🔗 ' + t('source.link') + ' · ' + sourceText(task);
  link.title = task.tasksAccount ? t('source.account', { email: task.tasksAccount }) : '';
}

/** Parents possibles : pas soi-même ni sa branche, et la branche déplacée tient dans board.maxDepth niveaux. */
function fillParentSelect(task) {
  const select = document.getElementById('inputParent');
  const branch = task.id ? heightOf(task.id) : 1;
  const excluded = new Set(task.id ? [task.id].concat(descendantsOf(task.id).map(d => d.id)) : []);
  const options = [];
  const walk = (list, depth) => list.slice().sort(byOrder).forEach(x => {
    if (excluded.has(x.id)) return;
    if (depth + branch <= board.maxDepth) options.push(`<option value="${escapeHtml(x.id)}">${'  '.repeat(depth - 1).replace(/ /g, ' ')}${depth > 1 ? '└ ' : ''}${escapeHtml(x.title)}</option>`);
    walk(kids(x.id), depth + 1);
  });
  walk(tree.roots, 1);
  select.innerHTML = `<option value="">${escapeHtml(t('task.root'))}</option>` + options.join('');
  select.value = task.parentId && tree.byId.has(task.parentId) ? task.parentId : '';
}

function renderPlanningBox() {
  const on = document.getElementById('inputInPlanning').checked;
  document.getElementById('planningFields').hidden = !on;
  document.getElementById('inputMilestone').closest('.chip-check').hidden = !on;
  document.getElementById('inputLocked').closest('.chip-check').hidden = !on;
  const hint = document.getElementById('rollupHint');
  const id = document.getElementById('editTaskId').value;
  const planned = id ? kids(id).filter(k => k.inPlanning) : [];
  const r = id && board.rollups[id];
  const fromChildren = on && planned.length > 0;
  ['inputStart', 'inputDuration', 'inputEnd', 'inputProgress'].forEach(x => { document.getElementById(x).disabled = fromChildren || !canEdit(); });
  if (isMilestoneForm()) {
    document.getElementById('inputDuration').disabled = true;
    document.getElementById('inputEnd').disabled = true;
    document.getElementById('inputDuration').value = '0';
  }
  const lines = [];
  if (fromChildren && r) lines.push(t('planning.rollup', { start: formatDate(r.start) || '…', end: formatDate(r.end) || '…', progress: r.progress || 0 }));
  if (r && r.openOutside) lines.push(t('planning.rollupOutside', { n: r.openOutside }));
  hint.textContent = lines.join(' ');
  hint.hidden = !lines.length;
  renderDates();
  syncSections();
}

// --- Sections de la fiche : une section vide est repliée en action « Ajouter… » ---
// Une section montrée le reste jusqu'à la fermeture de la fiche, même vidée entre-temps.
const revealed = { recurrence: false, deps: false, fields: false, links: false, subtasks: false, effort: false };

function resetSections() {
  Object.keys(revealed).forEach(k => { revealed[k] = false; });
  document.getElementById('parentRow').hidden = true;
}

function syncSections() {
  const id = document.getElementById('editTaskId').value;
  const ro = !canEdit();
  const on = document.getElementById('inputInPlanning').checked;
  const task = id ? tree.byId.get(id) : null;
  const defs = (board && board.fields) || [];
  const fieldsAllowed = defs.length > 0 || (canManageProject() && !ro);
  if (defs.some(f => !cfEmpty(cfValues[f.id])) || cfActive) revealed.fields = true;
  if (document.getElementById('depsTotal').textContent) revealed.deps = true;
  if (formLinks.length) revealed.links = true;
  if (id && kids(id).length) revealed.subtasks = true;
  if (document.getElementById('inputRecurrence').value) revealed.recurrence = true;
  if (Object.keys(effortValues).length) revealed.effort = true;
  const show = (elId, visible) => { document.getElementById(elId).hidden = !visible; return visible; };
  const fields = show('customFieldsBox', fieldsAllowed && revealed.fields);
  const deps = show('depsBox', on && revealed.deps);
  const links = show('linksBox', revealed.links);
  const subtasks = show('subtasksBox', revealed.subtasks);
  const effort = show('effortBox', revealed.effort);
  const repeatAllowed = !document.getElementById('recurrenceGroup').hidden;
  const recurrence = show('recurrenceSection', repeatAllowed && revealed.recurrence);
  const actions = [
    show('actFields', !ro && fieldsAllowed && !fields),
    show('actSubtask', !ro && !subtasks && !!task && depthOf(task) < board.maxDepth),
    // Hors planning aussi : un lien n'a de sens qu'au Gantt, l'action y met donc la tâche.
    show('actDeps', !ro && !!id && !deps),
    show('actLink', !ro && !links),
    show('actEffort', !ro && !effort),
    show('actRepeat', !ro && repeatAllowed && !recurrence)
  ];
  document.getElementById('addActions').hidden = !actions.some(Boolean);
  document.getElementById('btnMoveTask').hidden = ro;
}

/** Ouvre une section repliée et y place le curseur. */
function revealSection(kind) {
  revealed[kind] = true;
  const planning = document.getElementById('inputInPlanning');
  if (kind === 'deps' && !planning.checked && canEdit()) {
    planning.checked = true;
    planning.dispatchEvent(new Event('change'));
    showToast(t('deps.putInPlanning'));
  }
  syncSections();
  if (kind === 'fields') {
    const box = document.getElementById('customFieldsBox');
    box.open = true;
    if (!((board && board.fields) || []).length) toggleCfAddRow();
    box.scrollIntoView({ block: 'nearest' });
  } else if (kind === 'subtasks') {
    document.getElementById('inputNewSubtask').focus();
  } else if (kind === 'deps') {
    const box = document.getElementById('depsBox');
    box.open = true;
    box.scrollIntoView({ block: 'nearest' });
  } else if (kind === 'links') {
    showLinkAddForm();
  } else if (kind === 'recurrence') {
    const select = document.getElementById('inputRecurrence');
    select.scrollIntoView({ block: 'center' });
    select.focus();
  }
}

// --- Tâches précédentes (onglet « Prédécesseurs » de MS Project, D-031) ---
// La fiche garde sa liste en cours d'édition ; elle part avec l'enregistrement,
// le serveur refuse boucle et lien parent / sous-tâche et recale le planning.

let formDeps = [];
let formSuccs = []; // { id: tâche suivante, type, lag, removed } : le lien est stocké sur la suivante
let depChoices = new Map(); // texte proposé dans la liste -> id de tâche
let succChoices = new Map();
let editingLinks = new Set(); // liens ouverts en modification ('p' ou 's' + id de l'autre tâche)

function G() { return window.ProjectsGanttMap; }

/**
 * Liens vers des tâches présentes seulement : une précédente supprimée (dans
 * la corbeille) disparaît de la fiche, et le serveur garde son lien pour le
 * cas où on la restaure.
 */
function liveDeps(task) {
  return ((task && task.dependencies) || []).map(d => G().parseDep(d)).filter(d => d && tree.byId.has(d.id));
}

function depsTokens(task) {
  return liveDeps(task).map(d => G().formatDep(d));
}

function setFormDeps(task) {
  const seen = new Set();
  formDeps = liveDeps(task).filter(d => d.id !== task.id && !seen.has(d.id) && seen.add(d.id));
  formSuccs = task && task.id ? successorLinks(task.id).map(({ task: x, dep }) => ({ id: x.id, type: dep.type, lag: dep.lag, removed: false })) : [];
  document.getElementById('inputDepSearch').value = '';
  document.getElementById('inputSuccSearch').value = '';
  editingLinks = new Set();
  ['predAddRow', 'succAddRow'].forEach(x => { document.getElementById(x).hidden = true; });
  renderDeps();
}

/** Tâches qui dépendent de `id`, avec le lien tel qu'elles le portent. */
function successorLinks(id) {
  const out = [];
  (board.tasks || []).forEach(x => {
    if (x.id === id) return;
    const dep = depsTokens(x).map(tok => G().parseDep(tok)).find(d => d.id === id);
    if (dep) out.push({ task: x, dep });
  });
  return out;
}

/**
 * Liens vers les suivantes modifiés dans la fiche : la nouvelle liste de
 * dépendances de chaque suivante concernée, à envoyer après la tâche elle-même.
 */
function successorUpdates(selfId) {
  const out = [];
  formSuccs.forEach(f => {
    const x = tree.byId.get(f.id);
    if (!x) return;
    const before = depsTokens(x);
    const mine = G().formatDep({ id: selfId, type: f.type, lag: f.lag });
    const after = before.map(tok => G().parseDep(tok).id !== selfId ? tok : f.removed ? null : mine).filter(Boolean);
    if (!f.removed && !before.some(tok => G().parseDep(tok).id === selfId)) after.push(mine); // successeur ajouté ici
    if (after.join(',') !== before.join(',')) out.push({ id: f.id, dependencies: after });
  });
  return out;
}

function depLabel(task) {
  const parent = parentOf(task);
  return task.title + (parent ? ' — ' + parent.title : '');
}

function linkTypeText(type) {
  return G().translate(currentLang, 'link' + type);
}

/** Le board tel que la fiche le laisserait : liens de la tâche et de ses successeurs en cours d'édition. */
function formBoard(selfId) {
  const succ = new Map(successorUpdates(selfId).map(u => [u.id, u.dependencies]));
  const tasks = (board.tasks || []).map(x => x.id === selfId
    ? Object.assign({}, x, { inPlanning: true, dependencies: formDeps.map(d => G().formatDep(d)) })
    : succ.has(x.id) ? Object.assign({}, x, { dependencies: succ.get(x.id) }) : x);
  return Object.assign({}, board, { tasks });
}

/**
 * Tâches qui peuvent devenir prédécesseurs (`pred`) ou successeurs : même règle
 * que le tracé dans le Gantt (checkLink : au planning, pas de doublon, de boucle
 * ni de lien avec sa tâche parente ou ses sous-tâches).
 */
function depCandidates(selfId, pred) {
  const b = formBoard(selfId);
  return (board.tasks || []).filter(x => x.id !== selfId && x.inPlanning
    && !G().checkLink(b, pred ? x.id : selfId, pred ? selfId : x.id, '0'));
}

/** Texte proposé -> id ; deux tâches de même titre sous le même parent : l'identifiant les distingue. */
function fillChoices(datalistId, list) {
  const choices = new Map();
  list.sort(byOrder).forEach(x => choices.set(choices.has(depLabel(x)) ? depLabel(x) + ' (' + x.id + ')' : depLabel(x), x.id));
  document.getElementById(datalistId).innerHTML = [...choices.keys()].map(k => `<option value="${escapeHtml(k)}"></option>`).join('');
  return choices;
}

function renderDeps() {
  const id = document.getElementById('editTaskId').value;
  const ro = !canEdit();
  const list = document.getElementById('depsList');
  document.getElementById('depsCount').textContent = formDeps.length ? '(' + formDeps.length + ')' : '';
  renderLinkRows(document.getElementById('depsList'), formDeps, 'p', ro, i => { formDeps.splice(i, 1); });

  // « + » : pas pour un lecteur ; une carte pas encore enregistrée n'a pas d'identifiant à lier.
  ['btnAddPred', 'btnAddSucc'].forEach(b => { const btn = document.getElementById(b); btn.hidden = ro; btn.disabled = !id; btn.title = id ? t(b === 'btnAddPred' ? 'deps.addPred' : 'deps.addSucc') : t('deps.saveFirst'); });
  depChoices = fillChoices('depsCandidates', id && !ro ? depCandidates(id, true) : []);
  succChoices = fillChoices('succCandidates', id && !ro ? depCandidates(id, false) : []);

  // Liens posés sur une tâche parente : ils s'appliquent aussi à celle-ci (Gantt, graphe),
  // mais se retirent depuis la fiche du parent ; on les montre pour qu'on sache où aller.
  const task = id ? tree.byId.get(id) : null;
  const inherited = [];
  (task ? ancestorsOf(task) : []).forEach(a => depsTokens(a).forEach(tok => inherited.push({ via: a, dep: G().parseDep(tok) })));
  document.getElementById('depsCount').textContent = formDeps.length + inherited.length ? '(' + (formDeps.length + inherited.length) + ')' : '';
  document.getElementById('inheritedBox').hidden = !inherited.length;
  const inheritedList = document.getElementById('inheritedList');
  inheritedList.innerHTML = inherited.map(({ via, dep }) => {
    const pred = tree.byId.get(dep.id);
    const lag = dep.lag ? ' ' + t('deps.lagShort', { n: (dep.lag > 0 ? '+' : '') + dep.lag }) : '';
    return `<li><span>${escapeHtml(pred ? pred.title : dep.id)} · <span class="dep-kind">${escapeHtml(linkTypeText(dep.type) + lag)}</span></span>`
      + `<a href="#" data-id="${escapeHtml(via.id)}" class="dep-kind">${escapeHtml(t('deps.via', { title: via.title }))}</a></li>`;
  }).join('');
  inheritedList.querySelectorAll('a').forEach(a => a.addEventListener('click', e => { e.preventDefault(); openTask(a.dataset.id); }));

  // Tâches suivantes : le lien est porté par la suivante ; il part avec l'enregistrement de cette fiche.
  const shown = formSuccs.filter(f => !f.removed);
  document.getElementById('succCount').textContent = shown.length ? '(' + shown.length + ')' : '';
  const total = formDeps.length + inherited.length + shown.length;
  document.getElementById('depsTotal').textContent = total ? '(' + total + ')' : '';
  renderLinkRows(document.getElementById('succList'), formSuccs, 's', ro, i => { formSuccs[i].removed = true; });
}

/**
 * Une ligne par lien : la tâche, son type et son décalage en clair, ✎ pour
 * les modifier sur place, 🗑 pour retirer ce lien seul. `kind` ('p'|'s')
 * distingue prédécesseurs et successeurs dans `editingLinks`.
 */
function renderLinkRows(list, links, kind, ro, remove) {
  const typeOptions = G().LINK_TYPES.map(k => `<option value="${k}">${escapeHtml(linkTypeText(k))}</option>`).join('');
  list.innerHTML = links.map((d, i) => {
    if (d.removed) return '';
    const task = tree.byId.get(d.id);
    const name = task ? `<a href="#" data-id="${escapeHtml(d.id)}" title="${escapeHtml(depLabel(task))}">${escapeHtml(task.title)}</a>`
      : `<span class="dep-missing">${escapeHtml(d.id)} · ${escapeHtml(t('deps.missing'))}</span>`;
    const editing = !ro && editingLinks.has(kind + d.id);
    const lag = d.lag ? ' ' + t('deps.lagShort', { n: (d.lag > 0 ? '+' : '') + d.lag }) : '';
    const detail = editing
      ? `<span class="dep-edit"><select data-dep-type>${typeOptions}</select><input type="number" step="1" data-dep-lag value="${d.lag}" title="${escapeHtml(t('deps.lag'))}"></span>`
      : `<span class="dep-kind">${escapeHtml(linkTypeText(d.type) + lag)}</span>`;
    const actions = ro ? '' : `<span class="dep-actions">`
      + `<button type="button" class="dep-icon${editing ? ' active' : ''}" data-dep-edit title="${escapeHtml(t(editing ? 'deps.editDone' : 'deps.edit'))}">${editing ? '✓' : '✎'}</button>`
      + `<button type="button" class="dep-icon dep-remove" data-dep-remove title="${escapeHtml(t('deps.remove'))}">🗑</button></span>`;
    return `<li data-i="${i}">${name}${detail}${actions}</li>`;
  }).join('');
  list.querySelectorAll('li').forEach(li => {
    const i = Number(li.dataset.i);
    const d = links[i];
    const select = li.querySelector('select');
    if (select) {
      select.value = d.type;
      select.addEventListener('change', () => { d.type = select.value; });
      const lag = li.querySelector('input');
      lag.addEventListener('change', () => { d.lag = Math.round(Number(lag.value)) || 0; lag.value = d.lag; });
    }
    const edit = li.querySelector('[data-dep-edit]');
    if (edit) edit.addEventListener('click', () => {
      if (!editingLinks.delete(kind + d.id)) editingLinks.add(kind + d.id);
      renderDeps();
    });
    const rm = li.querySelector('[data-dep-remove]');
    if (rm) rm.addEventListener('click', () => { editingLinks.delete(kind + d.id); remove(i); renderDeps(); });
    const a = li.querySelector('a');
    if (a) a.addEventListener('click', e => { e.preventDefault(); openTask(a.dataset.id); });
  });
}

/** Choix dans une liste proposée : lien du type choisi, sans décalage, vers un prédécesseur ou un successeur. */
function addLinkFromSearch(pred) {
  const search = document.getElementById(pred ? 'inputDepSearch' : 'inputSuccSearch');
  const choices = pred ? depChoices : succChoices;
  const text = search.value.trim();
  if (!text) return;
  let id = choices.get(text);
  if (!id) {
    // Saisie libre : le seul titre qui contient le texte tapé.
    const low = text.toLowerCase();
    const hits = [...choices.entries()].filter(([k]) => k.toLowerCase().indexOf(low) >= 0);
    if (hits.length === 1) id = hits[0][1];
    else { if (!hits.length) showToast(t('deps.noMatch'), true); return; }
  }
  const type = document.getElementById(pred ? 'inputPredType' : 'inputSuccType').value || 'FS';
  if (pred) formDeps.push({ id, type, lag: 0 });
  else {
    const old = formSuccs.find(f => f.id === id); // retiré puis repris : on le ranime
    if (old) Object.assign(old, { removed: false, type, lag: 0 });
    else formSuccs.push({ id, type, lag: 0, removed: false });
  }
  search.value = '';
  renderDeps();
  search.focus();
}

function wireDeps() {
  [['btnAddPred', 'predAddRow', 'inputPredType', 'inputDepSearch'], ['btnAddSucc', 'succAddRow', 'inputSuccType', 'inputSuccSearch']]
    .forEach(([b, row, type, search]) => {
      document.getElementById(b).addEventListener('click', () => {
        const r = document.getElementById(row);
        const select = document.getElementById(type);
        if (!select.options.length) select.innerHTML = G().LINK_TYPES.map(k => `<option value="${k}">${escapeHtml(linkTypeText(k))}</option>`).join('');
        if (r.hidden) select.value = 'FS';
        r.hidden = false;
        document.getElementById(search).focus();
      });
    });
  [['inputDepSearch', true], ['inputSuccSearch', false]].forEach(([sid, pred]) => {
    const search = document.getElementById(sid);
    // Un clic dans la liste proposée remplit le champ d'une valeur exacte : on l'ajoute tout de suite.
    search.addEventListener('input', () => { if ((pred ? depChoices : succChoices).has(search.value)) addLinkFromSearch(pred); });
    search.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addLinkFromSearch(pred); } });
  });
}

function renderSubtasks() {
  const id = document.getElementById('editTaskId').value;
  const list = document.getElementById('subtasksList');
  const input = document.getElementById('inputNewSubtask');
  const subs = id ? kids(id).slice().sort(byOrder) : [];
  const task = id ? tree.byId.get(id) : null;
  const full = task && depthOf(task) >= board.maxDepth;
  document.getElementById('subtasksCount').textContent = subs.length ? `(${subs.filter(isDone).length}/${subs.length})` : '';
  list.innerHTML = subs.map(s => `<li class="${isDone(s) ? 'done' : ''}">
      <input type="checkbox" data-id="${escapeHtml(s.id)}"${isDone(s) ? ' checked' : ''}${canEdit() ? '' : ' disabled'}>
      <a href="#" data-id="${escapeHtml(s.id)}">${escapeHtml(s.title)}</a>
      ${kids(s.id).length ? `<span class="sub-count">☐ ${kids(s.id).filter(isDone).length}/${kids(s.id).length}</span>` : ''}
      ${s.inPlanning ? `<span class="sub-count" title="${escapeHtml(t('task.inPlanning'))}">▤</span>` : ''}
      <span class="card-members">${ownerAvatars(s)}</span>
    </li>`).join('');
  list.querySelectorAll('input[type=checkbox]').forEach(cb => cb.addEventListener('change', () => {
    changeState(cb.dataset.id, cb.checked ? 'Done' : 'Not started');
    setTimeout(renderSubtasks, 0);
  }));
  list.querySelectorAll('a').forEach(a => a.addEventListener('click', e => { e.preventDefault(); openTask(a.dataset.id); }));
  input.hidden = !canEdit();
  input.disabled = !id || full;
  subtaskChoices = fillChoices('subtaskCandidates', id && !full && canEdit() ? subtaskCandidates(id) : []);
  input.placeholder = !id ? t('subtasks.saveFirst') : full ? t('subtasks.maxDepth', { n: board.maxDepth }) : t('subtasks.addPlaceholder');
}

let subtaskChoices = new Map(); // texte proposé dans la liste -> id de tâche

/** Tâches existantes qu'on peut ranger sous `parentId` : ni lui, ni ses ancêtres, ni ses enfants, et la branche tient dans board.maxDepth. */
function subtaskCandidates(parentId) {
  const parent = tree.byId.get(parentId);
  if (!parent) return [];
  const room = board.maxDepth - depthOf(parent);
  const excluded = new Set([parentId].concat(ancestorsOf(parent).map(a => a.id), kids(parentId).map(k => k.id)));
  return (board.tasks || []).filter(x => !excluded.has(x.id) && heightOf(x.id) <= room);
}

/** Range une tâche existante sous la carte ouverte (même règle que « Déplacer… » depuis la sous-tâche). */
function attachSubtask(childId) {
  const input = document.getElementById('inputNewSubtask');
  const parentId = document.getElementById('editTaskId').value;
  const child = tree.byId.get(childId);
  if (!child || !parentId) return;
  input.value = '';
  input.disabled = true;
  const code = currentCode;
  runTracked(undoLabel('undo.move', childId), 'moveTask', code, childId, parentId, null, space()).then(tasks => {
    if (code !== currentCode) return;
    board.tasks = tasks;
    tree = buildTree(board.tasks);
    const parent = tree.byId.get(parentId);
    // Une sous-tâche au planning y fait entrer son nouveau parent : la fiche ouverte suit.
    if (parent && currentTask && currentTask.id === parentId && parent.inPlanning && !currentTask.inPlanning) {
      currentTask = parent;
      document.getElementById('inputInPlanning').checked = true;
      renderPlanningBox();
    }
    input.disabled = false;
    revealed.subtasks = true;
    renderSubtasks();
    syncSections();
    render();
    refreshRollups();
    loadActivity(parentId, true);
    showToast(t('subtasks.attached', { title: child.title, parent: parent ? parent.title : '' }), false, undoAction(lastUndoStep));
  }, err => { input.disabled = false; failure(err); });
}

function addSubtask() {
  const input = document.getElementById('inputNewSubtask');
  const parentId = document.getElementById('editTaskId').value;
  const title = input.value.trim();
  if (!title || !parentId) return;
  input.value = '';
  input.disabled = true;
  run('createTask', currentCode, { title, parentId, origin: 'kanban' }, space()).then(task => {
    patchLocal(task);
    input.disabled = false;
    input.focus();
    renderSubtasks();
    render();
    refreshRollups();
    loadActivity(parentId, true);
  }, err => { input.disabled = false; input.value = title; failure(err); });
}

function closeTask() {
  closeDatePop();
  document.getElementById('taskModal').classList.remove('active');
  currentTask = null;
  renderAlsoOpen();
}

/** Ce que le formulaire envoie (hors parent et « au planning », traités à part). */
function readTaskForm() {
  const input = {
    title: document.getElementById('inputTitle').value.trim(),
    state: document.getElementById('inputState').value,
    priority: document.getElementById('inputPriority').value,
    due: document.getElementById('inputDue').value,
    owners: selectedOwners(),
    watchers: selectedWatchers(),
    tags: pickers.inputTags.selected.slice(),
    type: pickers.inputType.selected.join(', '),
    description: document.getElementById('inputDescription').value,
    links: formLinks.slice(),
    milestone: document.getElementById('inputMilestone').checked,
    locked: document.getElementById('inputLocked').checked
  };
  Object.assign(input, readEffort());
  if (!document.getElementById('inputStart').disabled) {
    input.start = document.getElementById('inputStart').value;
    input.end = document.getElementById('inputEnd').value;
    input.progress = Number(document.getElementById('inputProgress').value || 0);
    // Durée seule, sans début : le serveur date la tâche (lendemain de ses prédécesseurs, sinon aujourd'hui).
    const days = Math.round(Number(document.getElementById('inputDuration').value));
    // Jalon : fin = début ; sans début, le serveur le date (fin de ses prédécesseurs, sinon aujourd'hui).
    if (input.milestone && document.getElementById('inputInPlanning').checked) input.end = input.start;
    else if (!input.start && days >= 1) { input.duration = days; input.end = ''; }
    // Au planning, la fin tient lieu d'échéance (le champ Échéance est masqué).
    if (document.getElementById('inputInPlanning').checked && input.end) input.due = input.end;
  }
  const fields = readCustomFields();
  if (fields) input.fields = fields;
  const active = readActiveFields();
  if (active.join(',') !== ((currentTask && currentTask.activeFields) || []).join(',')) input.activeFields = active;
  // Liens envoyés seulement s'ils ont changé : un enregistrement sans retouche ne recale rien.
  const deps = formDeps.map(d => G().formatDep(d));
  if (currentTask && deps.join(',') !== depsTokens(currentTask).join(',')) input.dependencies = deps;
  const rule = readRecurrence();
  if (rule) input.recurrence = rule;
  else if (currentTask && currentTask.series) input.recurrence = null;
  return input;
}

// --- Récurrence : une série et ses occurrences en sous-tâches, comme dans MS Project (D-033) ---

function fillRecurrence(task) {
  const select = document.getElementById('inputRecurrence');
  select.innerHTML = `<option value="">${escapeHtml(t('recurrence.none'))}</option>` +
    RECURRENCE_PATTERNS.map(p => `<option value="${p}">${escapeHtml(t('recurrence.' + p))}</option>`).join('');
  const rule = task.series || null;
  select.value = rule ? rule.pattern : '';
  const today = (board && board.today) || '';
  const start = (rule && rule.start) || task.due || task.start || today;
  document.getElementById('inputRecurrenceEvery').value = rule ? rule.every : 1;
  document.getElementById('inputRecurrenceStart').value = start;
  document.getElementById('inputRecurrenceDuration').value = rule ? rule.duration : 1;
  document.getElementById('inputRecurrenceCount').value = rule && rule.count ? rule.count : 10;
  document.getElementById('inputRecurrenceUntil').value = rule ? rule.until : '';
  document.getElementById(rule && rule.until ? 'recurrenceEndUntil' : 'recurrenceEndCount').checked = true;
  const names = t('recurrence.days').split(',');
  const ticked = rule && rule.days && rule.days.length ? rule.days : [weekdayOf(start)];
  document.getElementById('recurrenceDays').innerHTML = names.map((n, i) =>
    `<label><input type="checkbox" value="${i + 1}"${ticked.indexOf(i + 1) >= 0 ? ' checked' : ''}> ${escapeHtml(n)}</label>`).join('');
  // Une occurrence ne se répète pas elle-même ; une tâche au dernier niveau ne peut pas porter d'occurrences.
  const parent = task.parentId ? tree.byId.get(task.parentId) : null;
  const depth = task.id ? depthOf(task) : (parent ? depthOf(parent) + 1 : 1);
  // Un modèle n'est pas récurrent : sa copie ne reprendrait pas la règle.
  document.getElementById('recurrenceGroup').hidden = templateSpace || !!task.occurrence || (!rule && depth >= board.maxDepth);
  const note = document.getElementById('recurrenceNote');
  const series = task.occurrence ? tree.byId.get(task.occurrence.series) : null;
  note.textContent = task.occurrence
    ? t('recurrence.occurrenceOf', { n: task.occurrence.n, title: series ? series.title : '' })
    : !rule && task.frequency && task.frequency !== 'One-off' ? t('recurrence.legacy', { frequency: task.frequency }) : '';
  note.hidden = !note.textContent;
  renderRecurrenceBox();
}

function weekdayOf(iso) {
  const d = /^\d{4}-\d{2}-\d{2}$/.test(iso || '') ? new Date(iso + 'T00:00:00Z') : new Date();
  return ((d.getUTCDay() + 6) % 7) + 1;
}

function renderRecurrenceBox() {
  const pattern = document.getElementById('inputRecurrence').value;
  const shown = !!pattern && !document.getElementById('recurrenceGroup').hidden;
  document.getElementById('recurrenceBox').hidden = !shown;
  if (!shown) return;
  document.getElementById('recurrenceEveryLabel').textContent = t('recurrence.every' + pattern);
  document.getElementById('recurrenceDays').hidden = pattern !== 'Weekly';
  const byCount = document.getElementById('recurrenceEndCount').checked;
  document.getElementById('inputRecurrenceCount').disabled = !byCount || !canEdit();
  document.getElementById('inputRecurrenceUntil').disabled = byCount || !canEdit();
}

/** La règle saisie, ou null sans récurrence ; le serveur la vérifie (fin obligatoire, 100 occurrences au plus). */
function readRecurrence() {
  const pattern = document.getElementById('inputRecurrence').value;
  if (!pattern || document.getElementById('recurrenceGroup').hidden) return null;
  const byCount = document.getElementById('recurrenceEndCount').checked;
  return {
    pattern,
    every: Math.max(1, Math.round(Number(document.getElementById('inputRecurrenceEvery').value)) || 1),
    days: pattern === 'Weekly'
      ? [...document.querySelectorAll('#recurrenceDays input:checked')].map(cb => Number(cb.value))
      : [],
    start: document.getElementById('inputRecurrenceStart').value,
    count: byCount ? Math.round(Number(document.getElementById('inputRecurrenceCount').value)) || 0 : 0,
    until: byCount ? '' : document.getElementById('inputRecurrenceUntil').value,
    duration: Math.max(1, Math.round(Number(document.getElementById('inputRecurrenceDuration').value)) || 1)
  };
}

function wireRecurrence() {
  ['inputRecurrence', 'recurrenceEndCount', 'recurrenceEndUntil'].forEach(id =>
    document.getElementById(id).addEventListener('change', renderRecurrenceBox));
}

// --- Début + durée ou début + fin : les deux restent d'accord (jours travaillés du projet, bornes comprises, D-032) ---

function workCalendar() {
  const G = window.ProjectsGanttMap;
  return G.workCalendar(board && board.project && board.project.workingDays);
}

/** Fin d'une tâche de `days` jours travaillés commençant à `iso`. */
function endAfterDays(iso, days) {
  const cal = workCalendar();
  const s = cal.startIdx(iso);
  return s === null ? '' : cal.fromIdx(s + days - 1);
}

function daysBetween(start, end) {
  const cal = workCalendar();
  const a = cal.startIdx(start);
  const b = cal.endIdx(end);
  return a === null || b === null || end < start ? 0 : Math.max(1, b - a + 1);
}

function isMilestoneForm() {
  return document.getElementById('inputInPlanning').checked && document.getElementById('inputMilestone').checked;
}

/** Jalon : la fin suit le début, durée 0. */
function syncMilestone() {
  if (!isMilestoneForm()) { syncDuration(); return; }
  document.getElementById('inputEnd').value = document.getElementById('inputStart').value;
  document.getElementById('inputDuration').value = '0';
}

/** Durée affichée d'après Début / Fin. */
function syncDuration() {
  if (isMilestoneForm()) { syncMilestone(); return; }
  const days = daysBetween(document.getElementById('inputStart').value, document.getElementById('inputEnd').value);
  document.getElementById('inputDuration').value = days || '';
}

/** Fin recalculée d'après Début + Durée. */
function syncEndFromDuration() {
  const start = document.getElementById('inputStart').value;
  const days = Math.round(Number(document.getElementById('inputDuration').value));
  if (start && days >= 1) document.getElementById('inputEnd').value = endAfterDays(start, days);
}

function wireDuration() {
  // Début changé : la durée saisie est gardée, la fin suit ; sans durée, on la déduit de la fin.
  document.getElementById('inputStart').addEventListener('change', () => {
    if (isMilestoneForm()) syncMilestone();
    else if (Number(document.getElementById('inputDuration').value) >= 1) syncEndFromDuration();
    else syncDuration();
  });
  document.getElementById('inputDuration').addEventListener('input', () => { syncEndFromDuration(); renderDates(); });
  document.getElementById('inputEnd').addEventListener('change', syncDuration);
}


// --- Effort : affectations des porteurs (vue Charge, ui/workload.js) ---------------

/** % saisis dans la fiche, par clé de porteur ; un porteur absent prend le défaut. */
let effortValues = {};
/** La carte n'avait qu'une ancienne charge en jours : convertie en %, à effacer à l'enregistrement. */
let effortLegacy = false;

function effortKey(p) {
  return String((p && (p.email || p.name)) || '').trim().toLowerCase();
}

function effortDays() {
  const { start, end } = formRange();
  if (!start && !end) return 0;
  return daysBetween(start || end, end || start);
}

function effortRound(n) {
  return Math.round(n * 10) / 10;
}

function fillEffort(task) {
  effortValues = Object.assign({}, task.assignments || {});
  effortLegacy = false;
  const owners = task.owners || [];
  if (!Object.keys(effortValues).length && task.effort !== null && task.effort !== undefined && owners.length) {
    const days = daysBetween(task.start || task.due || task.end, task.end || task.due || task.start);
    if (days > 0) {
      owners.forEach(p => { effortValues[effortKey(p)] = effortRound(task.effort / days / owners.length * 100); });
      effortLegacy = true;
    }
  }
  renderEffort();
}

/** Ce que le formulaire envoie : les % des porteurs actuels, seulement s'ils ont changé. */
function readEffort() {
  const keys = selectedOwners().map(effortKey);
  const next = {};
  keys.forEach(k => { if (effortValues[k] !== undefined) next[k] = effortValues[k]; });
  const before = (currentTask && currentTask.assignments) || {};
  const same = JSON.stringify(Object.keys(next).sort().map(k => [k, next[k]])) === JSON.stringify(Object.keys(before).sort().map(k => [k, before[k]]));
  const out = {};
  if (!same || effortLegacy) out.assignments = next;
  if (effortLegacy) out.effort = null;
  return out;
}

function renderEffort() {
  const body = document.getElementById('effortRows');
  if (!body || !pickers.inputOwner.selected) return;
  const owners = selectedOwners();
  const days = effortDays();
  const planned = inPlanningForm();
  const ro = !canEdit();
  const fallback = planned ? 100 : null;
  let total = 0;
  body.innerHTML = owners.map(p => {
    const key = effortKey(p);
    const set = effortValues[key];
    const pct = set !== undefined ? set : fallback;
    const work = pct === null ? null : effortRound(days * pct / 100);
    if (work) total += work;
    return `<tr data-key="${escapeHtml(key)}"><td class="effort-name">${escapeHtml(p.name)}</td>` +
      `<td><input type="number" class="effort-pct" min="0" max="200" step="5" value="${set !== undefined ? set : ''}" placeholder="${fallback === null ? '0' : fallback}"${ro ? ' disabled' : ''}> %</td>` +
      `<td><input type="number" class="effort-days" min="0" step="0.5" value="${set !== undefined && days ? effortRound(days * set / 100) : ''}" placeholder="${work === null ? '0' : work}"${ro || !days ? ' disabled' : ''}> ${escapeHtml(t('effort.unit'))}</td></tr>`;
  }).join('');
  document.getElementById('effortTotal').textContent = total ? t('effort.total', { n: String(effortRound(total)).replace('.', currentLang === 'fr' ? ',' : '.') }) : '';
  document.getElementById('effortHint').textContent = !owners.length ? t('effort.noOwner')
    : !days ? t('effort.hintNoDates')
    : t(planned ? 'effort.hintPlanned' : 'effort.hintAction', { days });
}

function wireEffort() {
  document.getElementById('effortRows').addEventListener('input', e => {
    const row = e.target.closest('tr[data-key]');
    if (!row) return;
    const key = row.dataset.key;
    const days = effortDays();
    const raw = e.target.value.trim();
    const pctInput = row.querySelector('.effort-pct');
    const daysInput = row.querySelector('.effort-days');
    if (raw === '') {
      delete effortValues[key];
      (e.target === pctInput ? daysInput : pctInput).value = '';
    } else if (e.target === pctInput) {
      effortValues[key] = Math.min(200, Math.max(0, effortRound(Number(raw) || 0)));
      daysInput.value = days ? effortRound(days * effortValues[key] / 100) : '';
    } else if (days) {
      effortValues[key] = Math.min(200, Math.max(0, effortRound((Number(raw) || 0) / days * 100)));
      pctInput.value = effortValues[key];
    }
    let total = 0;
    const fallback = inPlanningForm() ? 100 : null;
    selectedOwners().forEach(p => {
      const v = effortValues[effortKey(p)];
      const pct = v !== undefined ? v : fallback;
      if (pct !== null) total += days * pct / 100;
    });
    document.getElementById('effortTotal').textContent = total ? t('effort.total', { n: String(effortRound(total)).replace('.', currentLang === 'fr' ? ',' : '.') }) : '';
  });
}
