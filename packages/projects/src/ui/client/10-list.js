// --- Vue Liste : toutes les tâches en tableau, sélection multiple, actions groupées ---

const STATE_DOTS = { 'Not started': '#c1c7d0', 'In progress': '#2a78d6', 'Waiting': '#eda100', 'Blocked': '#e34948', 'Done': '#1baf7a' };
const LIST_PRIORITIES = ['P0', 'P1', 'P2', 'P3'];
/** Colonnes triables : sans tri, la liste suit l'arborescence. */
const LIST_SORTS = {
  title: x => String(x.title || '').toLowerCase(),
  state: x => STATES.indexOf(x.state || 'Not started'),
  priority: x => (PRIORITY_RANK[x.priority] !== undefined ? PRIORITY_RANK[x.priority] : 2),
  owners: x => (x.owners || []).map(p => p.name).join(', ').toLowerCase() || '￿',
  due: x => listDue(x) || '9999',
  inPlanning: x => (x.inPlanning ? 0 : 1)
};

const list = { code: '', selected: new Set(), collapsed: new Set(), sort: '', dir: 1, anchor: '', rows: [], menu: '' };

/** L'échéance affichée : celle de la carte, ou sa fin quand elle est au planning. */
function listDue(x) {
  return x.inPlanning ? x.end || x.due || '' : x.due || '';
}

/** Lignes visibles : l'arborescence (repliable), ou une liste à plat triée sur une colonne. */
function listRows() {
  if (list.sort) {
    const key = LIST_SORTS[list.sort];
    return board.tasks.filter(x => !narrowing() || matchesSelf(x)).map(task => ({ task, depth: 0, kids: 0 }))
      .sort((a, b) => {
        const ka = key(a.task), kb = key(b.task);
        return (ka < kb ? -1 : ka > kb ? 1 : 0) * list.dir || byOrder(a.task, b.task);
      });
  }
  const rows = [];
  const filtered = narrowing();
  const walk = (tasks, depth) => tasks.slice().sort(byOrder).forEach(task => {
    if (filtered && !matchesBranch(task)) return;
    const children = kids(task.id);
    rows.push({ task, depth, kids: children.length });
    if (children.length && !list.collapsed.has(task.id)) walk(children, depth + 1);
  });
  walk(tree.roots, 0);
  return rows;
}

function renderList() {
  const view = document.getElementById('listView');
  if (list.code !== currentCode + '|' + space()) {
    list.code = currentCode + '|' + space();
    list.selected.clear();
    list.collapsed.clear();
    list.anchor = '';
  }
  const live = new Set(board.tasks.map(x => x.id));
  list.selected.forEach(id => { if (!live.has(id)) list.selected.delete(id); });
  list.rows = listRows();
  const edit = canEdit();
  const today = todayIso();
  const head = (key, label) => {
    const on = list.sort === key;
    return `<th class="lv-sortable${on ? ' sorted' : ''}" data-sort="${key}">${escapeHtml(t(label))}${on ? (list.dir > 0 ? ' ▲' : ' ▼') : ''}</th>`;
  };
  const visible = list.rows.map(r => r.task.id);
  const allOn = visible.length > 0 && visible.every(id => list.selected.has(id));
  const body = list.rows.map(r => {
    const x = r.task;
    const done = x.state === 'Done';
    const due = listDue(x);
    const late = due && due < today && !done;
    const parent = list.sort && x.parentId ? tree.byId.get(x.parentId) : null;
    const on = list.selected.has(x.id);
    return `<tr data-id="${escapeHtml(x.id)}" class="${on ? 'sel' : ''}${r.kids ? ' parent' : ''}${done ? ' done' : ''}">
      ${edit ? `<td class="lv-ck"><input type="checkbox" ${on ? 'checked' : ''} aria-label="${escapeHtml(x.title)}"></td>` : ''}
      <td class="lv-title" style="padding-left:${10 + r.depth * 20}px"><span class="lv-tog">${r.kids ? (list.collapsed.has(x.id) ? '▸' : '▾') : ''}</span><span class="lv-t">${escapeHtml(x.title)}</span>${r.kids ? `<span class="lv-count">${r.kids}</span>` : ''}${parent ? `<span class="lv-parent">${escapeHtml(parent.title)}</span>` : ''}</td>
      <td><span class="lv-state"><i style="background:${STATE_DOTS[x.state] || STATE_DOTS['Not started']}"></i>${escapeHtml(t('state.' + (x.state || 'Not started')))}</span></td>
      <td><span class="lv-prio prio-${escapeHtml(x.priority || 'P2')}">${escapeHtml(x.priority || '')}</span></td>
      <td class="lv-owners">${ownerAvatars(x)}</td>
      <td class="${late ? 'lv-late' : ''}">${escapeHtml(due ? shortDate(due) : '')}</td>
      <td class="lv-tags">${(x.tags || []).map(n => tagChip(n)).join('')}</td>
      <td class="lv-plan">${x.inPlanning ? '✓' : ''}</td>
    </tr>`;
  }).join('');
  view.innerHTML = `<div class="lv-box">
    <div class="lv-tools"><span>${escapeHtml(t('list.count', { n: list.rows.length }))}</span>
      ${list.sort ? `<button type="button" class="link-btn" id="btnListTree">${escapeHtml(t('list.backToTree'))}</button>` : `<span class="lv-hint">${escapeHtml(t('list.sortHint'))}</span>`}</div>
    <div class="lv-scroll"><table class="lv-table"><thead><tr>
      ${edit ? `<th class="lv-ck"><input type="checkbox" id="listCheckAll" ${allOn ? 'checked' : ''} aria-label="${escapeHtml(t('list.selectAll'))}"></th>` : ''}
      ${head('title', 'list.col.title')}${head('state', 'list.col.state')}${head('priority', 'list.col.priority')}${head('owners', 'list.col.owners')}${head('due', 'list.col.due')}<th>${escapeHtml(t('list.col.tags'))}</th>${head('inPlanning', 'list.col.planning')}
    </tr></thead><tbody>${body || `<tr><td colspan="8" class="lv-empty">${escapeHtml(t('list.empty'))}</td></tr>`}</tbody></table></div></div>`;
  const all = document.getElementById('listCheckAll');
  if (all && !allOn && visible.some(id => list.selected.has(id))) all.indeterminate = true;
  renderBulkBar();
}

function wireList() {
  const view = document.getElementById('listView');
  view.addEventListener('click', e => {
    const sortTh = e.target.closest('th[data-sort]');
    if (sortTh) {
      const key = sortTh.dataset.sort;
      // Clic : croissant, puis décroissant, puis retour à l'arborescence.
      if (list.sort !== key) { list.sort = key; list.dir = 1; } else if (list.dir > 0) list.dir = -1; else list.sort = '';
      renderList();
      return;
    }
    if (e.target.id === 'btnListTree') { list.sort = ''; renderList(); return; }
    if (e.target.id === 'listCheckAll') {
      const ids = list.rows.map(r => r.task.id);
      const allOn = ids.every(id => list.selected.has(id));
      ids.forEach(id => (allOn ? list.selected.delete(id) : list.selected.add(id)));
      renderList();
      return;
    }
    const tr = e.target.closest('tr[data-id]');
    if (!tr) return;
    const id = tr.dataset.id;
    if (e.target.closest('.lv-ck')) {
      e.stopPropagation();
      toggleListRow(id, e.shiftKey);
      return;
    }
    if (e.target.closest('.lv-tog') && kids(id).length) {
      if (list.collapsed.has(id)) list.collapsed.delete(id); else list.collapsed.add(id);
      renderList();
      return;
    }
    openTask(id);
  });
  const bar = document.getElementById('bulkBar');
  bar.addEventListener('click', e => {
    e.stopPropagation();
    const btn = e.target.closest('button[data-bulk]');
    if (!btn) return;
    const action = btn.dataset.bulk;
    if (action === 'clear') { clearListSelection(); return; }
    if (action === 'delete') { closeBulkMenu(); bulkDelete(); return; }
    if (list.menu === action) { closeBulkMenu(); return; }
    openBulkMenu(action, btn);
  });
  document.getElementById('bulkMenu').addEventListener('click', e => e.stopPropagation());
  document.addEventListener('click', closeBulkMenu);
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || currentView !== 'list' || document.querySelector('.modal-overlay.active')) return;
    if (list.menu) closeBulkMenu(); else if (list.selected.size) clearListSelection();
  });
}

/** Coche ou décoche une ligne ; avec Maj, toute la plage depuis la dernière ligne cliquée. */
function toggleListRow(id, range) {
  const on = !list.selected.has(id);
  const ids = list.rows.map(r => r.task.id);
  const from = ids.indexOf(list.anchor), to = ids.indexOf(id);
  if (range && from >= 0 && to >= 0) {
    ids.slice(Math.min(from, to), Math.max(from, to) + 1).forEach(x => (on ? list.selected.add(x) : list.selected.delete(x)));
  } else if (on) list.selected.add(id); else list.selected.delete(id);
  list.anchor = id;
  renderList();
}

function clearListSelection() {
  list.selected.clear();
  closeBulkMenu();
  if (currentView === 'list') renderList(); else renderBulkBar();
}

function unmountList() {
  list.selected.clear();
  closeBulkMenu();
  renderBulkBar();
}

function selectedTasks() {
  return Array.from(list.selected).map(id => tree.byId.get(id)).filter(Boolean);
}

function renderBulkBar() {
  const bar = document.getElementById('bulkBar');
  const n = currentView === 'list' && canEdit() ? list.selected.size : 0;
  bar.hidden = !n;
  if (!n) { closeBulkMenu(); return; }
  const b = (key, label, cls) => `<button type="button" data-bulk="${key}" class="${cls || ''}${list.menu === key ? ' on' : ''}">${escapeHtml(t(label))}</button>`;
  bar.innerHTML = `<span class="bulk-count">${escapeHtml(t('list.selected', { n }))}</span>` +
    b('state', 'list.col.state') + b('priority', 'list.col.priority') + b('owners', 'list.col.owners') + b('tags', 'list.col.tags') + b('due', 'list.col.due') +
    '<span class="bulk-sep"></span>' + b('duplicate', 'list.duplicate') + b('delete', 'list.delete', 'bulk-del') +
    `<button type="button" data-bulk="clear" title="${escapeHtml(t('list.clear'))}" aria-label="${escapeHtml(t('list.clear'))}">✕</button>`;
}

function closeBulkMenu() {
  const menu = document.getElementById('bulkMenu');
  if (!list.menu && menu.hidden) return;
  list.menu = '';
  menu.hidden = true;
  document.querySelectorAll('#bulkBar button.on').forEach(x => x.classList.remove('on'));
}

function openBulkMenu(action, anchor) {
  const menu = document.getElementById('bulkMenu');
  list.menu = action;
  document.querySelectorAll('#bulkBar button[data-bulk]').forEach(x => x.classList.toggle('on', x.dataset.bulk === action));
  const n = list.selected.size;
  const pick = (value, html) => `<button type="button" class="bulk-item" data-value="${escapeHtml(value)}">${html}</button>`;
  if (action === 'state') {
    menu.innerHTML = `<div class="bulk-head">${escapeHtml(t('list.setTo', { n }))}</div>` +
      STATES.map(s => pick(s, `<i class="bulk-dot" style="background:${STATE_DOTS[s]}"></i>${escapeHtml(t('state.' + s))}`)).join('');
  } else if (action === 'priority') {
    menu.innerHTML = `<div class="bulk-head">${escapeHtml(t('list.setTo', { n }))}</div>` +
      LIST_PRIORITIES.map(p => pick(p, `<span class="lv-prio prio-${p}">${escapeHtml(t('priority.' + p))}</span>`)).join('');
  } else if (action === 'tags') {
    const tags = (board.tags || []).map(x => x.name);
    menu.innerHTML = `<div class="bulk-head">${escapeHtml(t('list.tagsHead', { n }))}</div>` +
      (tags.length ? tags.map(name => addRemoveRow(name, tagChip(name), tagCount(name))).join('') : `<div class="bulk-empty">${escapeHtml(t('list.noTags'))}</div>`);
  } else if (action === 'owners') {
    menu.innerHTML = `<div class="bulk-head">${escapeHtml(t('list.ownersHead', { n }))}</div>
      <input type="text" class="bulk-find" id="bulkOwnerFind" placeholder="${escapeHtml(t('list.ownerFind'))}" autocomplete="off">
      <div id="bulkOwnerRows"></div>`;
    renderOwnerRows('');
    const find = document.getElementById('bulkOwnerFind');
    find.addEventListener('input', () => searchBulkOwners(find.value));
  } else if (action === 'due') {
    const planned = selectedTasks().filter(x => x.inPlanning).length;
    menu.innerHTML = `<div class="bulk-head">${escapeHtml(t('list.dueHead', { n }))}</div>
      <div class="bulk-due"><input type="date" id="bulkDue"><button type="button" class="btn-primary" id="bulkDueApply">${escapeHtml(t('list.apply'))}</button></div>
      <button type="button" class="bulk-item" id="bulkDueClear">${escapeHtml(t('list.dueClear'))}</button>
      ${planned ? `<div class="bulk-note">${escapeHtml(t('list.duePlanned', { n: planned }))}</div>` : ''}`;
    document.getElementById('bulkDueApply').addEventListener('click', () => {
      const v = document.getElementById('bulkDue').value;
      if (v) bulkApply(() => ({ due: v }));
    });
    document.getElementById('bulkDueClear').addEventListener('click', () => bulkApply(() => ({ due: '' })));
  } else if (action === 'duplicate') {
    menu.innerHTML = `<div class="bulk-head">${escapeHtml(t('list.duplicateHead', { n }))}</div>` +
      pick('children', escapeHtml(t('list.duplicateWith'))) + pick('alone', escapeHtml(t('list.duplicateAlone')));
  }
  menu.onclick = e => {
    const add = e.target.closest('[data-add]');
    const rem = e.target.closest('[data-remove]');
    if (add || rem) {
      const key = (add || rem).dataset.add || (add || rem).dataset.remove;
      if (action === 'tags') bulkApply(x => tagsPatch(x, key, !!add));
      else bulkApply(x => ownersPatch(x, bulkPeople.get(key), !!add));
      return;
    }
    const item = e.target.closest('.bulk-item[data-value]');
    if (!item) return;
    const value = item.dataset.value;
    if (action === 'duplicate') { closeBulkMenu(); bulkDuplicate(value === 'children'); return; }
    bulkApply(() => (action === 'state' ? { state: value } : { priority: value }));
  };
  menu.classList.toggle('bulk-wide', action === 'owners' || action === 'tags');
  menu.hidden = false;
  const r = anchor.getBoundingClientRect();
  menu.style.left = Math.max(8, Math.min(r.left, window.innerWidth - menu.offsetWidth - 8)) + 'px';
  menu.style.top = Math.max(8, r.top - menu.offsetHeight - 8) + 'px';
  const find = document.getElementById('bulkOwnerFind');
  if (find) find.focus();
}

/** Une ligne « nom · combien l'ont déjà · Ajouter / Retirer ». */
function addRemoveRow(key, label, count) {
  const n = list.selected.size;
  return `<div class="bulk-row"><span class="bulk-label">${label}</span><span class="bulk-has">${count}/${n}</span>
    <button type="button" class="bulk-mini" data-add="${escapeHtml(key)}" ${count === n ? 'disabled' : ''}>${escapeHtml(t('list.add'))}</button>
    <button type="button" class="bulk-mini" data-remove="${escapeHtml(key)}" ${count ? '' : 'disabled'}>${escapeHtml(t('list.remove'))}</button></div>`;
}

const sameText = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();

function tagCount(name) {
  return selectedTasks().filter(x => (x.tags || []).some(n => sameText(n, name))).length;
}

function tagsPatch(task, name, add) {
  const tags = (task.tags || []).filter(n => !sameText(n, name));
  return { tags: add ? tags.concat([name]) : tags };
}

// Responsables : les personnes déjà vues dans le projet, puis l'annuaire.
const bulkPeople = new Map();
const bulkOwnerSearch = { seq: 0, timer: null, people: [] };

const personKey = p => (p.email ? p.email.toLowerCase() : 'name:' + String(p.name || '').toLowerCase());
const samePerson = (a, b) => (a.email && b.email ? sameText(a.email, b.email) : sameText(a.name, b.name));

function knownPeople() {
  const out = new Map();
  board.tasks.forEach(x => (x.owners || []).forEach(p => { if (!out.has(personKey(p))) out.set(personKey(p), { name: p.name, email: p.email || '' }); }));
  ((board.project && board.project.members) || []).forEach(m => {
    if (m.email && !out.has(m.email.toLowerCase())) out.set(m.email.toLowerCase(), { name: personName(m.email, true), email: m.email });
  });
  return Array.from(out.values()).sort((a, b) => String(a.name).localeCompare(String(b.name)));
}

function ownerCount(person) {
  return selectedTasks().filter(x => (x.owners || []).some(p => samePerson(p, person))).length;
}

function renderOwnerRows(query) {
  const box = document.getElementById('bulkOwnerRows');
  if (!box) return;
  const q = query.trim().toLowerCase();
  const people = knownPeople().filter(p => !q || (p.name + ' ' + p.email).toLowerCase().indexOf(q) >= 0);
  bulkOwnerSearch.people.forEach(p => { if (!people.some(x => samePerson(x, p))) people.push(p); });
  bulkPeople.clear();
  people.forEach(p => bulkPeople.set(personKey(p), p));
  box.innerHTML = people.length
    ? people.slice(0, 30).map(p => addRemoveRow(personKey(p), `<span class="member">${escapeHtml(initials(p.name))}</span><span class="bulk-name" title="${escapeHtml(p.email ? p.name + ' · ' + p.email : p.name)}">${escapeHtml(p.name)}</span>`, ownerCount(p))).join('')
    : `<div class="bulk-empty">${escapeHtml(t(q.length >= 2 ? 'owner.searching' : 'list.noPerson'))}</div>`;
}

function searchBulkOwners(query) {
  clearTimeout(bulkOwnerSearch.timer);
  const seq = ++bulkOwnerSearch.seq;
  bulkOwnerSearch.people = [];
  renderOwnerRows(query);
  if (query.trim().length < 2) return;
  bulkOwnerSearch.timer = setTimeout(() => {
    run('searchPeople', query.trim()).then(res => {
      if (seq !== bulkOwnerSearch.seq || list.menu !== 'owners') return;
      bulkOwnerSearch.people = ((res && res.people) || []).map(p => ({ name: p.name, email: p.email || '' }));
      bulkOwnerSearch.people.forEach(p => { if (p.email) ownerEmails.set(p.name, p.email); });
      renderOwnerRows(query);
    }, () => undefined);
  }, 250);
}

function ownersPatch(task, person, add) {
  const owners = (task.owners || []).filter(p => !samePerson(p, person));
  return { owners: add ? owners.concat([person]) : owners };
}

/** Applique à chaque carte sélectionnée sa saisie (`inputOf(carte)`), en un seul appel. */
async function bulkApply(inputOf) {
  const tasks = selectedTasks();
  if (!tasks.length || !canEdit()) return;
  closeBulkMenu();
  const changes = tasks.map(x => ({ id: x.id, input: inputOf(x) }));
  const code = currentCode;
  try {
    const res = await runTracked(t('undo.bulk', { n: tasks.length }), 'updateTasks', code, changes, space());
    const step = lastUndoStep;
    if (code !== currentCode) return;
    (res.tasks || []).forEach(patchLocal);
    render();
    const lines = [t('list.updated', { n: (res.tasks || []).length })];
    if (res.plannedKept) lines.push(t('list.duePlanned', { n: res.plannedKept }));
    if (res.notified && res.notified.length) lines.push(t('task.notified', { list: res.notified.join(', ') }));
    showToast(lines.join(' '), false, undoAction(step));
    reportUnsentMails(res);
    refreshRollups();
  } catch (err) {
    failure(err);
    loadBoard(false);
  }
}

async function bulkDelete() {
  const tasks = selectedTasks();
  if (!tasks.length || !canEdit()) return;
  const ids = new Set(tasks.map(x => x.id));
  // Les sous-tâches partent avec leur carte : on les compte une fois.
  tasks.forEach(x => descendantsOf(x.id).forEach(d => ids.add(d.id)));
  const extra = ids.size - tasks.length;
  if (!confirm(extra ? t('list.deleteConfirmBranch', { n: tasks.length, sub: extra }) : t('list.deleteConfirm', { n: tasks.length }))) return;
  const code = currentCode;
  board.tasks = board.tasks.filter(x => !ids.has(x.id));
  tree = buildTree(board.tasks);
  list.selected.clear();
  render();
  try {
    const res = await run('deleteTasks', code, tasks.map(x => x.id), space());
    const roots = (res && res.roots) || [];
    const undo = space() !== 'templates' && roots.length ? undoAction(pushUndoRestore(t('undo.deleteMany', { n: roots.length }), () => restoreMany(code, roots))) : null;
    const lines = [t('list.deleted', { n: roots.length })];
    if (res && res.googleTasksDeleted) lines.push(t('task.deletedGoogle', { n: res.googleTasksDeleted }));
    if (res && res.googleTasksLeft && res.googleTasksLeft.length) lines.push(t('task.leftGoogle', { n: res.googleTasksLeft.length }));
    showToast(lines.join(' '), false, undo);
    refreshRollups();
  } catch (err) {
    failure(err);
    loadBoard(false);
  }
}

/** « Dupliquer » les cartes cochées : chaque copie se range juste après son original, puis les copies restent cochées. */
async function bulkDuplicate(withChildren) {
  const tasks = selectedTasks();
  if (!tasks.length || !canEdit()) return;
  try {
    const res = await duplicateTaskIds(tasks.map(x => x.id), withChildren);
    list.selected.clear();
    res.roots.forEach(id => list.selected.add(id));
    if (currentView === 'list') renderList();
    showToast(t('list.duplicated', { n: res.roots.length, total: res.created }));
  } catch (err) {
    failure(err);
  }
}

/** « Annuler » après une suppression groupée : chaque carte revient de la corbeille. */
async function restoreMany(code, roots) {
  try {
    let unlinked = 0;
    for (const id of roots) unlinked += (await run('restoreTask', code, id)).unlinked || 0;
    if (code !== currentCode) return;
    const lines = [t('list.restored', { n: roots.length })];
    if (unlinked) lines.push(t('trash.unlinked', { n: unlinked }));
    showToast(lines.join(' '));
    await loadBoard(false);
  } catch (err) {
    failure(err);
    if (code === currentCode) loadBoard(false);
  }
}
