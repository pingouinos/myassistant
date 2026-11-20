// --- Filtres et tri -------------------------------------------------------------

function tagByName(name) {
  return board ? board.tags.find(x => x.name.toLowerCase() === String(name).toLowerCase()) : null;
}

// Recherche avancée, à la manière d'Arena : des lignes « champ + opérateur +
// valeur » reliées par ET / OU. Le ET passe avant le OU, comme en SQL :
// A ET B OU C ET D se lit (A ET B) OU (C ET D).

const QUERY_FIELDS = {
  title: 'text',
  description: 'text',
  parent: 'parent',
  tags: 'list',
  priority: 'list',
  owners: 'list',
  state: 'list',
  start: 'date',
  due: 'date',
  end: 'date',
  inPlanning: 'bool',
  milestone: 'bool'
};

const QUERY_OPS = {
  text: ['contains', 'notContains', 'is', 'startsWith'],
  parent: ['under', 'notUnder'],
  list: ['in', 'notIn'],
  date: ['before', 'after', 'between', 'empty', 'notEmpty'],
  bool: ['yes', 'no'],
  number: ['eq', 'gt', 'lt', 'empty', 'notEmpty']
};

function newQueryRow(join) {
  return { join: join || 'and', field: 'title', op: 'contains', value: '', value2: '' };
}

/** Champ personnalisé désigné par une clé « cf:<id> » (ligne de requête, Activité), ou null. */
function customField(key) {
  const k = String(key || '');
  if (k.indexOf('cf:') !== 0 || !board) return null;
  return (board.fields || []).find(f => f.id === k.slice(3)) || null;
}

function fieldType(row) {
  if (String(row.field).indexOf('cf:') === 0) {
    const f = customField(row.field);
    return f ? { text: 'text', number: 'number', date: 'date', select: 'list', checkbox: 'bool' }[f.type] || 'text' : 'text';
  }
  return QUERY_FIELDS[row.field] || 'text';
}

/** Valeur d'un champ de la tâche, champs personnalisés compris (clé « cf:<id> »). */
function taskValue(task, field) {
  if (String(field).indexOf('cf:') === 0) {
    const v = (task.fields || {})[field.slice(3)];
    return v === undefined || v === null ? '' : v;
  }
  return task[field];
}

/** Ligne prise en compte : sa valeur est saisie quand l'opérateur en demande une. */
function rowComplete(row) {
  const type = fieldType(row);
  if (type === 'bool' || row.op === 'empty' || row.op === 'notEmpty') return true;
  if (type === 'parent' || type === 'list') return Array.isArray(row.value) && row.value.length > 0;
  if (row.op === 'between') return !!(row.value || row.value2);
  return String(row.value || '').trim() !== '';
}

function activeRows() {
  return filters.rows.filter(rowComplete);
}

/** Valeurs de la tâche pour un champ de liste, en minuscules pour comparer sans la casse. */
function listValues(task, field) {
  if (field === 'tags') return (task.tags || []).map(n => n.toLowerCase());
  if (field === 'owners') {
    const names = (task.owners || []).map(p => p.name.toLowerCase());
    return names.length ? names : ['']; // '' = sans porteur
  }
  if (field === 'state') return [task.state || 'Not started'].map(s => s.toLowerCase());
  return [String(taskValue(task, field) || '').toLowerCase()];
}

function rowMatches(task, row) {
  const type = fieldType(row);
  if (type === 'bool') return !!taskValue(task, row.field) === (row.op === 'yes');
  if (type === 'parent') {
    const ids = [task.id].concat(ancestorsOf(task).map(a => a.id));
    const under = row.value.some(id => ids.indexOf(id) >= 0);
    return row.op === 'notUnder' ? !under : under;
  }
  if (type === 'list') {
    const have = listValues(task, row.field);
    const hit = row.value.some(v => have.indexOf(String(v).toLowerCase()) >= 0);
    return row.op === 'notIn' ? !hit : hit;
  }
  if (type === 'number') {
    const v = taskValue(task, row.field);
    const has = v !== '' && v !== null && v !== undefined && !isNaN(Number(v));
    if (row.op === 'empty') return !has;
    if (row.op === 'notEmpty') return has;
    const q = Number(String(row.value).replace(',', '.'));
    if (!has || isNaN(q)) return false;
    if (row.op === 'gt') return Number(v) > q;
    if (row.op === 'lt') return Number(v) < q;
    return Number(v) === q;
  }
  if (type === 'date') {
    const d = taskValue(task, row.field) || '';
    if (row.op === 'empty') return !d;
    if (row.op === 'notEmpty') return !!d;
    if (!d) return false;
    if (row.op === 'before') return d < row.value;
    if (row.op === 'after') return d > row.value;
    return (!row.value || d >= row.value) && (!row.value2 || d <= row.value2);
  }
  const text = String(taskValue(task, row.field) || '').toLowerCase();
  const q = String(row.value).trim().toLowerCase();
  if (row.op === 'is') return text === q;
  if (row.op === 'startsWith') return text.indexOf(q) === 0;
  if (row.op === 'notContains') return text.indexOf(q) < 0;
  return text.indexOf(q) >= 0;
}

/** Groupes de lignes reliées par ET ; un OU ouvre un nouveau groupe. */
function queryGroups() {
  const groups = [];
  activeRows().forEach((row, i) => {
    if (i === 0 || row.join === 'or') groups.push([]);
    groups[groups.length - 1].push(row);
  });
  return groups;
}

function hasActiveFilters() {
  return !!(filters.search.trim() || activeRows().length);
}

/** La tâche elle-même correspond aux filtres (sans regarder ses sous-tâches). */
function matchesSelf(task) {
  const q = filters.search.trim().toLowerCase();
  if (q && (task.title + ' ' + (task.description || '')).toLowerCase().indexOf(q) < 0) return false;
  const groups = queryGroups();
  return !groups.length || groups.some(g => g.every(row => rowMatches(task, row)));
}

/** Une carte reste visible si elle ou l'une de ses sous-tâches correspond. */
function matchesBranch(task) {
  return matchesSelf(task) || descendantsOf(task.id).some(matchesSelf);
}

/**
 * Tâches parentes d'où partir dans le Kanban : celles d'une ligne « Tâche
 * parente est sous » quand la requête n'a que des ET (avec un OU, une branche
 * peut venir d'ailleurs). Celles déjà sous une autre de la liste sont écartées.
 */
function scopeTops() {
  if (locating()) return [];
  const rows = activeRows();
  if (rows.some((r, i) => i > 0 && r.join === 'or')) return [];
  const under = rows.filter(r => r.field === 'parent' && r.op === 'under');
  if (under.length !== 1) return [];
  const ids = under[0].value;
  return ids.map(id => tree.byId.get(id)).filter(x => x && !ancestorsOf(x).some(a => ids.indexOf(a.id) >= 0));
}

/** Tâches qui ont des sous-tâches, dans l'ordre de l'arbre, avec leur niveau (0 = lot). */
function parentTasks() {
  const out = [];
  const walk = (list, depth) => list.slice().sort(byOrder).forEach(x => {
    if (!kids(x.id).length) return;
    out.push({ task: x, depth });
    walk(kids(x.id), depth + 1);
  });
  walk(tree.roots, 0);
  return out;
}

/** Valeurs proposées pour un champ de liste : { value, label, html, depth }. */
function fieldChoices(field) {
  const custom = customField(field);
  if (custom) return custom.options.map(o => ({ value: o, label: o, html: escapeHtml(o) }));
  if (field === 'parent') return parentTasks().map(p => ({ value: p.task.id, label: p.task.title, html: escapeHtml(p.task.title), depth: p.depth, task: p.task }));
  if (field === 'priority') return PRIORITIES.map(p => ({ value: p, label: t('priority.' + p), html: escapeHtml(t('priority.' + p)) }));
  if (field === 'state') return STATES.map(s => ({ value: s, label: t('state.' + s), html: escapeHtml(t('state.' + s)) }));
  if (field === 'tags') {
    const names = new Map();
    board.tags.forEach(x => names.set(x.name.toLowerCase(), x.name));
    board.tasks.forEach(task => (task.tags || []).forEach(n => { if (!names.has(n.toLowerCase())) names.set(n.toLowerCase(), n); }));
    return [...names.values()].sort().map(n => ({ value: n, label: n, html: tagChip(n, 'chip-sm') }));
  }
  const owners = new Map();
  board.tasks.forEach(task => (task.owners || []).forEach(p => owners.set(p.name.toLowerCase(), p.name)));
  return [{ value: '', label: t('filter.noOwner'), html: `<em>${escapeHtml(t('filter.noOwner'))}</em>` }]
    .concat([...owners.values()].sort().map(n => ({ value: n, label: n, html: escapeHtml(n) })));
}

function renderFilters() {
  // Un champ personnalisé retiré, ou d'un autre projet, sort de la requête.
  filters.rows = filters.rows.filter(row => String(row.field).indexOf('cf:') !== 0 || customField(row.field));
  filters.rows.forEach(fitQueryRow);
  // Une valeur disparue (tâche supprimée, autre projet) est oubliée.
  filters.rows.forEach(row => {
    if (fieldType(row) !== 'parent' || !Array.isArray(row.value)) return;
    row.value = row.value.filter(id => tree.byId.has(id));
  });
  renderQueryRows();
  updateFilterCount();
}

/** Remet une ligne d'aplomb sur son champ (lien partagé, champ dont le type a changé) : opérateur connu, valeur de la bonne forme. */
function fitQueryRow(row) {
  const type = fieldType(row);
  if (QUERY_OPS[type].indexOf(row.op) < 0) row.op = QUERY_OPS[type][0];
  const many = type === 'parent' || type === 'list';
  if (many && !Array.isArray(row.value)) row.value = String(row.value || '') ? [String(row.value)] : [];
  if (!many && Array.isArray(row.value)) row.value = String(row.value[0] || '');
  if (row.join !== 'or') row.join = 'and';
  if (typeof row.value2 !== 'string') row.value2 = '';
}

function selectHtml(cls, options, value) {
  return `<select class="${cls}">${options.map(o => `<option value="${escapeHtml(o)}"${o === value ? ' selected' : ''}>${escapeHtml(t(cls.replace('q-', 'query.') + '.' + o))}</option>`).join('')}</select>`;
}

/** Liste des champs d'une ligne : ceux de toute tâche, puis les champs personnalisés du projet. */
function fieldSelectHtml(value) {
  const opt = (v, label) => `<option value="${escapeHtml(v)}"${v === value ? ' selected' : ''}>${escapeHtml(label)}</option>`;
  const custom = (board && board.fields) || [];
  return `<select class="q-field">${Object.keys(QUERY_FIELDS).map(k => opt(k, t('query.field.' + k))).join('')}${custom.length
    ? `<optgroup label="${escapeHtml(t('query.customFields'))}">${custom.map(f => opt('cf:' + f.id, f.name)).join('')}</optgroup>` : ''}</select>`;
}

function valueHtml(row) {
  const type = fieldType(row);
  if (type === 'bool' || row.op === 'empty' || row.op === 'notEmpty') return '<span></span>';
  if (type === 'parent' || type === 'list') {
    const choices = fieldChoices(row.field);
    const picked = row.value.map(v => choices.find(c => c.value === v) || { value: v, label: v });
    return `<button type="button" class="q-pick">${picked.length
      ? picked.map(c => `<span class="q-chip">${escapeHtml(c.label)}</span>`).join('')
      : `<span class="q-placeholder">${escapeHtml(t('query.pick'))}</span>`}</button>`;
  }
  if (type === 'date') {
    return row.op === 'between'
      ? `<span class="q-dates"><input type="date" class="q-value" value="${escapeHtml(row.value)}"><span>${escapeHtml(t('query.and'))}</span><input type="date" class="q-value2" value="${escapeHtml(row.value2)}"></span>`
      : `<input type="date" class="q-value" value="${escapeHtml(row.value)}">`;
  }
  if (type === 'number') return `<input type="number" step="any" class="q-value" value="${escapeHtml(row.value)}">`;
  return `<input type="text" class="q-value" value="${escapeHtml(row.value)}" placeholder="${escapeHtml(t('query.typeText'))}">`;
}

function renderQueryRows() {
  const box = document.getElementById('queryRows');
  if (!filters.rows.length) filters.rows.push(newQueryRow());
  box.innerHTML = filters.rows.map((row, i) => `
    <div class="q-row" data-i="${i}">
      ${i ? selectHtml('q-join', ['and', 'or'], row.join) : '<span></span>'}
      ${fieldSelectHtml(row.field)}
      ${selectHtml('q-op', QUERY_OPS[fieldType(row)], row.op)}
      ${valueHtml(row)}
      <button type="button" class="q-remove" title="${escapeHtml(t('query.remove'))}">✕</button>
    </div>`).join('');
  box.querySelectorAll('.q-row').forEach(el => {
    const row = filters.rows[Number(el.dataset.i)];
    const on = (sel, ev, fn) => { const x = el.querySelector(sel); if (x) x.addEventListener(ev, fn); };
    on('.q-join', 'change', e => { row.join = e.target.value; queryChanged(); });
    on('.q-field', 'change', e => {
      row.field = e.target.value;
      row.op = QUERY_OPS[fieldType(row)][0];
      row.value = fieldType(row) === 'parent' || fieldType(row) === 'list' ? [] : '';
      row.value2 = '';
      queryChanged(true);
    });
    on('.q-op', 'change', e => { row.op = e.target.value; queryChanged(true); });
    on('.q-value', 'input', e => { row.value = e.target.value; queryChanged(); });
    on('.q-value2', 'input', e => { row.value2 = e.target.value; queryChanged(); });
    on('.q-pick', 'click', e => { e.stopPropagation(); openValuePicker(row, e.currentTarget); });
    on('.q-remove', 'click', () => {
      filters.rows.splice(Number(el.dataset.i), 1);
      queryChanged(true);
    });
  });
}

/** Après un changement de la requête ; `redraw` refait les lignes (champ, opérateur…). */
function queryChanged(redraw) {
  if (redraw) renderQueryRows();
  updateFilterCount();
  render();
}

function updateFilterCount() {
  const n = activeRows().length;
  document.getElementById('filterCount').textContent = n ? String(n) : '';
  document.getElementById('btnFilters').classList.toggle('has-filters', n > 0);
  const found = document.getElementById('queryFound');
  found.textContent = board && n ? t('query.found', { n: board.tasks.filter(matchesSelf).length }) : '';
}

/**
 * Liste de valeurs à cocher, avec recherche, sous le bouton de la ligne. Pour
 * les tâches parentes, l'arbre est indenté et la recherche garde les ancêtres
 * des résultats pour situer une sous-tâche au nom ambigu.
 */
function openValuePicker(row, anchor) {
  const pop = document.getElementById('queryPicker');
  const choices = fieldChoices(row.field);
  pop.innerHTML = `<input type="text" class="filter-find" placeholder="${escapeHtml(t('query.find'))}"><div class="filter-list filter-list-tall"></div>`;
  const list = pop.querySelector('.filter-list');
  const draw = q => {
    let shown = choices;
    if (q) {
      const keep = new Set();
      choices.forEach(c => {
        if (c.label.toLowerCase().indexOf(q) < 0 && row.value.indexOf(c.value) < 0) return;
        keep.add(c.value);
        if (c.task) ancestorsOf(c.task).forEach(a => keep.add(a.id));
      });
      shown = choices.filter(c => keep.has(c.value));
    }
    list.innerHTML = shown.length
      ? shown.map(c => `<label class="filter-item"${c.depth ? ` style="padding-left:${6 + c.depth * 16}px"` : ''}><input type="checkbox" value="${escapeHtml(c.value)}"${row.value.indexOf(c.value) >= 0 ? ' checked' : ''}> ${c.html}</label>`).join('')
      : `<div class="filter-empty">${escapeHtml(t('filter.empty'))}</div>`;
    list.querySelectorAll('input').forEach(input => input.addEventListener('change', () => {
      row.value = input.checked ? row.value.concat(input.value) : row.value.filter(v => v !== input.value);
      queryChanged();
      const btn = document.querySelector(`.q-row[data-i="${filters.rows.indexOf(row)}"] .q-pick`);
      if (btn) btn.outerHTML = valueHtml(row);
      const fresh = document.querySelector(`.q-row[data-i="${filters.rows.indexOf(row)}"] .q-pick`);
      if (fresh) fresh.addEventListener('click', e => { e.stopPropagation(); openValuePicker(row, fresh); });
    }));
  };
  draw('');
  pop.querySelector('.filter-find').addEventListener('input', e => draw(e.target.value.trim().toLowerCase()));
  const r = anchor.getBoundingClientRect();
  pop.style.left = Math.min(r.left, window.innerWidth - 340) + 'px';
  pop.style.top = (r.bottom + 4) + 'px';
  pop.classList.add('show');
  pop.querySelector('.filter-find').focus();
}

function closeValuePicker() {
  document.getElementById('queryPicker').classList.remove('show');
}

function toggleQueryPanel(open) {
  const panel = document.getElementById('queryPanel');
  panel.hidden = open === undefined ? !panel.hidden : !open;
  document.getElementById('btnFilters').classList.toggle('active', !panel.hidden);
  closeValuePicker();
  if (panel.hidden) return;
  syncSearchModeButton();
  renderQueryRows();
  // Fenêtre flottante sous l'icône, sans déborder de l'écran.
  const r = document.getElementById('btnFilters').getBoundingClientRect();
  panel.style.top = (r.bottom + 6) + 'px';
  panel.style.left = Math.max(8, Math.min(r.left, window.innerWidth - panel.offsetWidth - 8)) + 'px';
}

function byOrder(a, b) {
  return (a.order || 0) - (b.order || 0) || String(a.title).localeCompare(String(b.title));
}

function compareCards(a, b) {
  const prio = (PRIORITY_RANK[a.priority] !== undefined ? PRIORITY_RANK[a.priority] : 2) - (PRIORITY_RANK[b.priority] !== undefined ? PRIORITY_RANK[b.priority] : 2);
  const due = (a.due || '9999') < (b.due || '9999') ? -1 : (a.due || '9999') > (b.due || '9999') ? 1 : 0;
  if (prefs.sort === 'order') return byOrder(a, b);
  if (prefs.sort === 'due') return due || prio || byOrder(a, b);
  return prio || due || byOrder(a, b);
}

/**
 * Cartes du tableau selon l'affichage des sous-tâches :
 * - replié/déplié : les tâches de premier niveau, ou les enfants directs de la tâche
 *   quand une seule tâche parente est filtrée (on « entre » dedans, comme une liste ClickUp) ;
 * - en cartes : chaque tâche, avec son fil d'Ariane.
 */
function boardCards() {
  const narrow = narrowing();
  if (prefs.subtaskMode === 'separate') return narrow ? board.tasks.filter(matchesSelf) : board.tasks.slice();
  const tops = scopeTops();
  const top = drillParent() ? kids(drillParent().id) : tops.length ? tops : tree.roots;
  return narrow ? top.filter(matchesBranch) : top.slice();
}

function drillParent() {
  if (prefs.subtaskMode === 'separate') return null;
  const tops = scopeTops();
  return tops.length === 1 ? tops[0] : null;
}

// --- Rendu ----------------------------------------------------------------------

function render() {
  if (!board) return;
  const fresh = locateKey() !== locateState.key;
  if (fresh && locating()) revealMatches();
  renderView();
  syncLocate(fresh);
}

function renderView() {
  if (currentView === 'gantt') renderGantt();
  else if (currentView === 'list') renderList();
  else if (currentView === 'network') renderNetwork();
  else if (currentView === 'dashboard') renderDashboard();
  else if (currentView === 'timeline') renderTimeline();
  else if (currentView === 'workload') renderWorkload();
  else renderKanban();
}

function switchView(view, force) {
  if (['list', 'gantt', 'network', 'dashboard', 'timeline', 'workload'].indexOf(view) < 0) view = 'kanban';
  if (view === currentView && !force) return;
  currentView = view;
  if (!EMBED) {
    prefs.view = view;
    savePrefs();
  }
  updateEmbedLink();
  document.getElementById('btnKanbanView').classList.toggle('active', view === 'kanban');
  document.getElementById('btnListView').classList.toggle('active', view === 'list');
  document.getElementById('btnGanttView').classList.toggle('active', view === 'gantt');
  document.getElementById('btnNetworkView').classList.toggle('active', view === 'network');
  document.getElementById('btnDashboardView').classList.toggle('active', view === 'dashboard');
  document.getElementById('btnTimelineView').classList.toggle('active', view === 'timeline');
  document.getElementById('btnWorkloadView').classList.toggle('active', view === 'workload');
  document.getElementById('kanbanView').hidden = view !== 'kanban';
  document.getElementById('listView').hidden = view !== 'list';
  document.getElementById('ganttView').hidden = view !== 'gantt';
  document.getElementById('networkView').hidden = view !== 'network';
  document.getElementById('dashboardView').hidden = view !== 'dashboard';
  document.getElementById('timelineView').hidden = view !== 'timeline';
  document.getElementById('workloadView').hidden = view !== 'workload';
  // Les réglages propres au Kanban n'ont pas de sens dans le Gantt ni le graphe.
  document.getElementById('subtaskMode').hidden = view !== 'kanban';
  document.getElementById('sortSelect').hidden = view !== 'kanban';
  if (view !== 'gantt' && ganttMounted) unmountGantt();
  if (view !== 'network' && networkMounted) unmountNetwork();
  if (view !== 'dashboard' && dashboardMounted) unmountDashboard();
  if (view !== 'timeline' && timelineMounted) unmountTimeline();
  if (view !== 'workload' && workloadMounted) unmountWorkload();
  if (view !== 'list') unmountList();
  syncSearchModeButton();
  render();
}

function renderKanban() {
  const view = document.getElementById('kanbanView');
  const cards = boardCards();
  const lot = drillParent();
  view.innerHTML = '';
  view.classList.toggle('readonly', !canEdit());
  if (lot) {
    const hint = document.createElement('div');
    hint.className = 'drill-hint';
    hint.textContent = t('task.drillHint', { title: lot.title });
    view.appendChild(hint);
  }
  const columns = document.createElement('div');
  columns.className = 'kanban-columns';
  STATES.forEach(state => {
    const list = cards.filter(c => (c.state || 'Not started') === state).sort(compareCards);
    const col = document.createElement('div');
    col.className = 'kanban-col';
    col.dataset.state = state;
    col.innerHTML = `
      <div class="kanban-col-header">
        <span>${escapeHtml(t('state.' + state))}</span>
        <span class="kanban-col-count">${list.length}</span>
      </div>
      <div class="kanban-cards">${list.length ? '' : `<div class="col-empty">${escapeHtml(t('task.empty'))}</div>`}</div>`;
    const holder = col.querySelector('.kanban-cards');
    list.forEach(task => holder.appendChild(cardElement(task)));
    if (canEdit()) wireDrop(col, state);
    columns.appendChild(col);
  });
  view.appendChild(columns);
}

/** Pastilles des champs personnalisés « sur la carte » qui ont une valeur. */
function customBadges(task) {
  return (board.fields || []).filter(f => f.onCard).map(f => {
    const v = (task.fields || {})[f.id];
    if (v === undefined || v === null || v === '' || v === false) return '';
    const text = f.type === 'checkbox' ? '✓ ' + f.name : t('card.fieldValue', { name: f.name, value: f.type === 'date' ? formatDate(v) : String(v) });
    return `<span class="badge-item cf-badge" title="${escapeHtml(f.name)}">${escapeHtml(text)}</span>`;
  }).join('');
}

function wireDrop(col, state) {
  col.addEventListener('dragover', e => {
    if (!draggedId) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    col.classList.add('drag-over');
  });
  col.addEventListener('dragleave', () => col.classList.remove('drag-over'));
  col.addEventListener('drop', e => {
    e.preventDefault();
    col.classList.remove('drag-over');
    const id = draggedId;
    draggedId = null;
    if (id) changeState(id, state);
  });
}

function cardElement(task) {
  const card = document.createElement('div');
  const subs = kids(task.id);
  const done = subs.filter(isDone).length;
  const rollup = board.rollups[task.id];
  const showSubs = subs.length && prefs.subtaskMode !== 'separate' && (prefs.subtaskMode === 'expanded' || openedCards.has(task.id));
  card.className = `card prio-${task.priority}${isDone(task) ? ' card-done' : ''}`;
  card.dataset.id = task.id;
  card.setAttribute('draggable', canEdit() ? 'true' : 'false');
  const crumbs = prefs.subtaskMode === 'separate' || drillParent() ? ancestorsOf(task).filter(a => a !== drillParent()) : [];
  card.innerHTML = `
    ${crumbs.length ? `<div class="card-crumbs">${crumbs.map(a => escapeHtml(a.title)).join(' › ')}</div>` : ''}
    ${(task.tags || []).length ? `<div class="card-labels">${task.tags.map(n => tagChip(n, 'chip-sm')).join('')}</div>` : ''}
    <div class="card-title">${escapeHtml(task.title)}</div>
    <div class="card-footer">
      <div class="card-badges">
        ${dueBadge(task)}
        ${priorityBadge(task)}
        ${customBadges(task)}
        ${subs.length ? `<button type="button" class="badge-item subtask-count${done === subs.length ? ' all-done' : ''}" data-act="toggle" title="${escapeHtml(t('task.subtaskCount', { done, total: subs.length }))}">☐ ${done}/${subs.length}</button>` : ''}
        ${task.inPlanning ? `<span class="badge-item planning" title="${escapeHtml(t('task.inPlanning'))}">▤${task.milestone ? ' ◆' : ''}</span>` : ''}
        ${rollup && rollup.lateOutside ? `<span class="badge-item due-late" title="${escapeHtml(t('task.lateOutside', { n: rollup.lateOutside }))}">⚠ ${rollup.lateOutside}</span>` : ''}
        ${task.frequency && task.frequency !== 'One-off' ? `<span class="badge-item" title="${escapeHtml(t('form.recurrence'))}">↻ ${escapeHtml(RECURRENCE_PATTERNS.indexOf(task.frequency) >= 0 ? t('recurrence.' + task.frequency) : task.frequency)}</span>` : ''}
        ${task.description ? `<span class="badge-item" title="${escapeHtml(t('task.hasDescription'))}">≡</span>` : ''}
        ${sourceLink(task)}
      </div>
      <div class="card-members">${ownerAvatars(task)}</div>
    </div>
    ${cardLinksHtml(task)}
    ${showSubs ? subtaskListHtml(task) : ''}`;

  card.addEventListener('click', e => {
    const act = e.target.closest('[data-act]');
    if (act && act.dataset.act === 'toggle') {
      e.stopPropagation();
      if (prefs.subtaskMode === 'collapsed') {
        if (openedCards.has(task.id)) openedCards.delete(task.id); else openedCards.add(task.id);
        renderKanban();
      }
      return;
    }
    if (act && act.dataset.act === 'check') {
      e.stopPropagation();
      if (canEdit()) changeState(act.dataset.id, act.checked ? 'Done' : 'Not started');
      else act.checked = !act.checked;
      return;
    }
    if (act && act.dataset.act === 'open') {
      e.stopPropagation();
      openTask(act.dataset.id);
      return;
    }
    if (e.target.closest('a')) return;
    openTask(task.id);
  });
  if (canEdit()) {
    card.addEventListener('dragstart', e => {
      draggedId = task.id;
      e.dataTransfer.setData('text/plain', task.id);
      e.dataTransfer.effectAllowed = 'move';
      card.classList.add('dragging');
    });
    card.addEventListener('dragend', () => { card.classList.remove('dragging'); draggedId = null; });
  }
  return card;
}

/** Sous-tâches directes dans la carte : case à cocher (terminée) et titre cliquable. */
function subtaskListHtml(task) {
  return '<ul class="card-subtasks">' + kids(task.id).slice().sort(byOrder).map(s => {
    const n = kids(s.id).length;
    return `<li class="${isDone(s) ? 'done' : ''}">
      <input type="checkbox" data-act="check" data-id="${escapeHtml(s.id)}"${isDone(s) ? ' checked' : ''}${canEdit() ? '' : ' disabled'}>
      <span class="sub-title" data-act="open" data-id="${escapeHtml(s.id)}">${escapeHtml(s.title)}</span>
      ${n ? `<span class="sub-count">☐ ${kids(s.id).filter(isDone).length}/${n}</span>` : ''}
      ${s.owners && s.owners.length ? `<span class="card-members">${ownerAvatars(s)}</span>` : ''}
    </li>`;
  }).join('') + '</ul>';
}

// --- Écritures rapides (statut) -------------------------------------------------

function patchLocal(task) {
  const i = board.tasks.findIndex(x => x.id === task.id);
  if (i >= 0) board.tasks[i] = task; else board.tasks.push(task);
  tree = buildTree(board.tasks);
}

/** La réponse de updateTask est la tâche, ou { task, next } pour une récurrence terminée. */
function unwrapUpdate(res) {
  return res && res.task ? res : { task: res };
}

function changeState(id, state) {
  const task = tree.byId.get(id);
  if (!task || task.state === state) return;
  const before = task.state;
  task.state = state;
  render();
  const moved = t('task.moved', { title: task.title, state: t('state.' + state) });
  showToast(moved);
  runTracked(moved, 'updateTask', currentCode, id, { state }, space()).then(res => {
    const out = unwrapUpdate(res);
    if (!out.notified || !out.notified.length) showToast(moved, false, undoAction(lastUndoStep));
    patchLocal(out.task);
    refreshRollups();
    render();
    if (out.notified && out.notified.length) showToast(t('task.notified', { list: out.notified.join(', ') }));
    reportUnsentMails(out);
    if (state === 'Done') offerCloseParent(out.task);
  }, err => {
    task.state = before;
    render();
    failure(err);
  });
}

/** Comme ClickUp : la dernière sous-tâche terminée propose de terminer le parent. */
function offerCloseParent(task) {
  const parent = parentOf(task);
  if (!parent || isDone(parent)) return;
  if (!kids(parent.id).every(isDone)) return;
  if (confirm(t('task.closeParent', { title: parent.title }))) changeState(parent.id, 'Done');
}

/** Les cumuls viennent du serveur ; après une écriture, on recharge en arrière-plan. */
let rollupTimer = null;
function refreshRollups() {
  clearTimeout(rollupTimer);
  rollupTimer = setTimeout(() => loadBoard(false), 1500);
}

// --- Gantt ----------------------------------------------------------------------

function renderGantt() {
  const G = window.ProjectsGantt;
  const box = document.getElementById('ganttView');
  if (!G) { box.textContent = t('gantt.unavailable'); return; }
  if (!ganttMounted) {
    // Un rejet est signalé par le Gantt lui-même (il redessine depuis le dernier tableau) : pas de toast ici.
    const first = urlGantt;
    urlGantt = {};
    G.mount(box, {
      lang: currentLang,
      canEdit: canEdit(),
      level: first.level,
      zoom: first.zoom,
      colorBy: first.colorBy,
      critical: first.critical,
      grid: first.grid,
      // Pas de « Partager » dans un cadre : son lien « Ouvrir dans MyAssistant » en tient lieu.
      shareUrl: EMBED ? null : (settings, embed) => viewUrl('gantt', settings, embed),
      onUpdate: (id, patch) => ganttWrite(runTracked(undoLabel('undo.edit', id), 'updateTask', currentCode, id, patch, space())).then(res => {
        if (res && res.rescheduled) showToast(t('gantt.rescheduled', { count: res.rescheduled }));
        return loadBoard(false);
      }),
      onMove: (id, parentId, order) => ganttWrite(runTracked(undoLabel('undo.move', id), 'moveTask', currentCode, id, parentId, order, space())).then(() => loadBoard(false)),
      onOpen: id => openTask(id),
      onCreate: parentId => openTaskForCreate({ parentId: parentId || '', origin: 'gantt' }),
      onVersions: openVersions,
      onStopCompare: () => { comparedVersion = null; renderVersionsPanel(); },
      onStopView: () => { viewedVersion = null; renderVersionsPanel(); }
    });
    ganttMounted = true;
    wireVersionsPanel(G.side());
    // Remonté (langue, projet…) : la version affichée, la comparaison et le panneau restent.
    if (viewedVersion && viewedVersion.code === currentCode) G.setView(viewedVersion.detail);
    else viewedVersion = null;
    if (comparedVersion && comparedVersion.code === currentCode) G.setBaseline(comparedVersion.detail);
    else comparedVersion = null;
    if (vh.open) { vh.open = false; openVersions(); }
  }
  // « Réduire la vue » : les ancêtres des tâches trouvées restent affichés, ils
  // situent la branche et gardent la couleur de son lot. « Repérer » : tout reste,
  // les trouvées sont surlignées.
  let tasks = board.tasks;
  if (narrowing()) {
    const keep = new Set();
    board.tasks.filter(matchesSelf).forEach(x => [x].concat(ancestorsOf(x)).forEach(a => keep.add(a.id)));
    tasks = board.tasks.filter(x => keep.has(x.id));
  }
  const visible = Object.assign({}, board, { tasks });
  G.render(visible, locating() ? matchIds() : null);
  // Base = planning actuel : elle suit ses modifications, comme la liste des différences.
  if (comparedVersion && comparedVersion.code === currentCode && comparedVersion.id === CURRENT_ID) {
    comparedVersion.detail = currentDetail();
    G.setBaseline(comparedVersion.detail);
  }
  // Liste des différences recalculée ; pas pendant une saisie (le panneau est redessiné en entier).
  if (vh.open && !vh.loading && comparedId() && !vh.freezeOpen) renderVersionsPanel();
}

// --- « Narrow / Locate » ------------------------------------------------------------
// Narrow : la recherche ne laisse dans la vue que les tâches trouvées. Locate : tout
// reste, les trouvées sont surlignées et on passe de l'une à l'autre (« 2 / 7 », Entrée).
// Le tableau de bord et la charge additionnent des tâches : ils réduisent toujours.

const LOCATE_VIEWS = ['kanban', 'list', 'gantt', 'network', 'timeline'];
const locateState = { key: '', id: '' };

function locating() {
  return searchMode === 'locate' && hasActiveFilters() && LOCATE_VIEWS.indexOf(currentView) >= 0;
}

function narrowing() {
  return hasActiveFilters() && !locating();
}

function matchIds() {
  return board.tasks.filter(matchesSelf).map(x => x.id);
}

/** Change à chaque nouvelle recherche (ou vue, ou projet) : on repart de la première trouvée. */
function locateKey() {
  return locating() ? [currentCode, currentView, filters.search.trim().toLowerCase(), JSON.stringify(activeRows())].join('\n') : '';
}

/** Nouvelle recherche : déplie ce qui cache des trouvées (cartes du Kanban, branches de la Liste). */
function revealMatches() {
  const found = board.tasks.filter(matchesSelf);
  if (currentView === 'list') found.forEach(x => ancestorsOf(x).forEach(a => list.collapsed.delete(a.id)));
  if (currentView === 'kanban' && prefs.subtaskMode === 'collapsed') {
    found.forEach(x => {
      const chain = ancestorsOf(x);
      if (chain.length) openedCards.add(chain[chain.length - 1].id);
    });
  }
}

/** Éléments à repérer dans le Kanban, la Liste ou la Timeline, dans l'ordre de la page. */
function domTargets() {
  const out = [];
  const seen = new Set();
  const push = (id, el) => { if (el && !seen.has(el)) { seen.add(el); out.push({ id, el }); } };
  if (currentView === 'timeline') {
    document.querySelectorAll('#timelineView .tl-match').forEach(el => push(el.getAttribute('data-tl-task'), el));
    return out;
  }
  const root = document.getElementById(currentView === 'list' ? 'listView' : 'kanbanView');
  const at = id => currentView === 'list'
    ? root.querySelector(`tr[data-id="${CSS.escape(id)}"]`)
    : root.querySelector(`.card[data-id="${CSS.escape(id)}"]`) || (root.querySelector(`.sub-title[data-id="${CSS.escape(id)}"]`) || { closest: () => null }).closest('li');
  const ids = new Set(matchIds());
  // Une trouvée cachée (sous-tâche d'une carte repliée…) : on repère ce qui la contient.
  const shown = id => {
    for (let x = tree.byId.get(id); x; x = parentOf(x)) { const el = at(x.id); if (el) return el; }
    return null;
  };
  const els = [];
  ids.forEach(id => { const el = shown(id); if (el) els.push({ id, el }); });
  els.sort((a, b) => (a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
  els.forEach(x => push(x.id, x.el));
  return out;
}

function locateDom(step, move) {
  const targets = domTargets();
  document.querySelectorAll('.locate-match, .locate-current').forEach(el => el.classList.remove('locate-match', 'locate-current'));
  targets.forEach(x => x.el.classList.add('locate-match'));
  if (!targets.length) { locateState.id = ''; return { index: 0, total: 0 }; }
  let i = targets.findIndex(x => x.id === locateState.id);
  if (move) i = i < 0 ? (step < 0 ? targets.length - 1 : 0) : (i + step + targets.length) % targets.length;
  if (i < 0) return { index: 0, total: targets.length };
  const cur = targets[i];
  locateState.id = cur.id;
  cur.el.classList.add('locate-current');
  if (move) cur.el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' });
  return { index: i + 1, total: targets.length };
}

/** Module de vue qui sait repérer lui-même (Gantt, Graphe) ; null pour les vues en HTML. */
function locateModule() {
  if (currentView === 'gantt' && ganttMounted) return window.ProjectsGantt;
  if (currentView === 'network' && networkMounted) return window.ProjectsNetwork;
  return null;
}

/** Après chaque rendu : nouvelle recherche, on va sur la première ; sinon la vue ne bouge pas. */
function syncLocate(fresh) {
  const key = locateKey();
  locateState.key = key;
  if (!key) { locateState.id = ''; syncLocateNav(null); return; }
  if (fresh) locateState.id = '';
  const M = locateModule();
  if (M && M.locate) syncLocateNav(fresh ? M.locate(0) : M.matchPosition());
  else syncLocateNav(locateDom(0, fresh));
}

/** Position « 2 / 7 » et flèches dans la recherche, en mode Locate seulement. */
function syncLocateNav(pos) {
  const nav = document.getElementById('locateNav');
  const on = !!pos;
  nav.hidden = !on;
  document.querySelector('.search-box').classList.toggle('locating', on);
  if (!on) return;
  document.getElementById('locateCount').textContent = pos.total ? t('locate.count', { i: pos.index || '–', n: pos.total }) : t('locate.none');
  document.getElementById('btnLocatePrev').disabled = !pos.total;
  document.getElementById('btnLocateNext').disabled = !pos.total;
}

function locateStep(step) {
  if (!board || !locating()) return false;
  const M = locateModule();
  syncLocateNav(M && M.locate ? M.locate(step) : locateDom(step, true));
  return true;
}

function setSearchMode(mode) {
  searchMode = mode === 'locate' ? 'locate' : 'reduce';
  if (!EMBED) { prefs.searchMode = searchMode; savePrefs(); }
  syncSearchModeButton();
  locateState.key = '';
  render();
}

/** Bouton à bascule « Narrow / Locate » : la moitié active est mise en avant. */
function syncSearchModeButton() {
  const btn = document.getElementById('btnSearchMode');
  btn.setAttribute('aria-pressed', searchMode === 'locate' ? 'true' : 'false');
  btn.querySelectorAll('[data-search-mode]').forEach(el => el.classList.toggle('on', el.dataset.searchMode === searchMode));
  const fixed = LOCATE_VIEWS.indexOf(currentView) < 0;
  btn.disabled = fixed;
  btn.title = t(fixed ? 'locate.fixedHint' : searchMode === 'locate' ? 'locate.locateHint' : 'locate.reduceHint');
  document.getElementById('searchModeHint').textContent = t(fixed ? 'locate.fixedShort' : searchMode === 'locate' ? 'locate.locateShort' : 'locate.reduceShort');
}

// --- Graphe des dépendances ------------------------------------------------------

/**
 * Un clic sur un nœud ouvre la carte, sur une flèche la fiche de la tâche qui porte le lien.
 * Écritures : un lien tracé d'un nœud à l'autre (D-035), et une tâche glissée dans
 * le cadre d'une autre tâche parente (« Regrouper »), rangée comme par « Déplacer… ».
 */
function renderNetwork() {
  const N = window.ProjectsNetwork;
  const box = document.getElementById('networkView');
  if (!N || !window.ProjectsGanttMap) { box.textContent = t('gantt.unavailable'); return; }
  if (!networkMounted) {
    N.mount(box, {
      lang: currentLang,
      canEdit: canEdit(),
      onOpen: (id, opts) => openTask(id, opts),
      onLink: (id, deps) => ganttWrite(runTracked(undoLabel('undo.link', id), 'updateTask', currentCode, id, { dependencies: deps }, space())).then(res => {
        if (res && res.rescheduled) showToast(t('gantt.rescheduled', { count: res.rescheduled }));
        return loadBoard(false);
      }),
      onMove: (id, parentId) => ganttWrite(runTracked(undoLabel('undo.move', id), 'moveTask', currentCode, id, parentId, null, space())).then(() => loadBoard(false)),
      onLocated: pos => { if (locating() && currentView === 'network') syncLocateNav(pos); }
    });
    networkMounted = true;
  }
  let keep = null;
  if (narrowing()) {
    keep = {};
    board.tasks.filter(matchesSelf).forEach(x => { keep[x.id] = true; });
  }
  N.render(board, keep, locating() ? matchIds() : null);
}

function unmountNetwork() {
  if (window.ProjectsNetwork) window.ProjectsNetwork.unmount();
  networkMounted = false;
}

// --- Tableau de bord --------------------------------------------------------------

/** Compteurs et avancement groupé ; suit la recherche et la recherche avancée, en lecture seule. */
function renderDashboard() {
  const D = window.ProjectsDashboard;
  const box = document.getElementById('dashboardView');
  if (!D) { box.textContent = t('gantt.unavailable'); return; }
  if (!dashboardMounted) {
    const code = currentCode;
    D.mount(box, {
      lang: currentLang,
      storageKey: 'projects.dashboard.groupBy.' + code,
      compareKey: 'projects.dashboard.compare.' + code,
      watchKey: 'projects.dashboard.watch.' + code,
      loadComments: () => run('listLastComments', code),
      listVersions: () => run('listVersions', code),
      loadCompare: ref => {
        const start = ref === 'week'
          ? Promise.resolve({ since: new Date(Date.now() - 7 * 86400000).toISOString(), baseline: null, label: t('dashboard.weekAgo') })
          : versionDetail(ref).then(d => ({ since: d.version.frozenAt, baseline: d.tasks, label: d.version.name }));
        return start.then(base => run('listDashboardChanges', code, base.since).then(changes => Object.assign(base, { changes: changes || [] })));
      },
      onOpen: id => openTask(id)
    });
    dashboardMounted = true;
  }
  let keep = null;
  if (hasActiveFilters()) {
    keep = {};
    board.tasks.filter(matchesSelf).forEach(x => { keep[x.id] = true; });
  }
  D.render(board, keep);
}

function unmountDashboard() {
  if (window.ProjectsDashboard) window.ProjectsDashboard.unmount();
  dashboardMounted = false;
}

// --- Timeline -----------------------------------------------------------------------

/** Les lots en branches entre les jalons ; suit les filtres, en lecture seule. */
function renderTimeline() {
  const T = window.ProjectsTimeline;
  const box = document.getElementById('timelineView');
  if (!T || !window.ProjectsGanttMap) { box.textContent = t('gantt.unavailable'); return; }
  if (!timelineMounted) {
    const code = currentCode;
    T.mount(box, {
      lang: currentLang,
      levelKey: 'projects.timeline.level.' + code,
      dotKey: 'projects.timeline.dots.' + code,
      compareKey: 'projects.timeline.compare.' + code,
      zoomKey: 'projects.timeline.zoom',
      listVersions: () => run('listVersions', code),
      loadCompare: ref => {
        const start = ref === 'week'
          ? Promise.resolve({ since: new Date(Date.now() - 7 * 86400000).toISOString(), baseline: null, label: t('dashboard.weekAgo') })
          : versionDetail(ref).then(d => ({ since: d.version.frozenAt, baseline: d.tasks, label: d.version.name }));
        return start.then(base => run('listDashboardChanges', code, base.since).then(changes => Object.assign(base, { changes: changes || [] })));
      },
      onOpen: id => openTask(id)
    });
    timelineMounted = true;
  }
  let keep = null;
  if (narrowing()) {
    keep = {};
    board.tasks.filter(matchesSelf).forEach(x => { keep[x.id] = true; });
  }
  T.render(board, keep, locating() ? matchIds() : null);
}

function unmountTimeline() {
  if (window.ProjectsTimeline) window.ProjectsTimeline.unmount();
  timelineMounted = false;
}

// --- Charge -------------------------------------------------------------------------

/** Charge de chaque personne par semaine, sur ce projet ; suit les filtres (ui/workload.js). */
function renderWorkload() {
  const W = window.ProjectsWorkload;
  const box = document.getElementById('workloadView');
  if (!W || !window.ProjectsGanttMap) { box.textContent = t('gantt.unavailable'); return; }
  if (!workloadMounted) {
    const code = currentCode;
    W.mount(box, {
      lang: currentLang,
      canManage: canManageProject(),
      saveCapacity: (key, pct) => run('saveProjectSettings', code, { capacity: { [key]: pct } }).then(project => {
        if (board && currentCode === code && board.project) board.project.capacity = (project && project.capacity) || {};
        if (currentView === 'workload') render();
      }),
      onOpen: id => openTask(id)
    });
    workloadMounted = true;
  }
  let keep = null;
  if (hasActiveFilters()) {
    keep = {};
    board.tasks.filter(matchesSelf).forEach(x => { keep[x.id] = true; });
  }
  W.render(board, keep);
}

function unmountWorkload() {
  if (window.ProjectsWorkload) window.ProjectsWorkload.unmount();
  workloadMounted = false;
}
