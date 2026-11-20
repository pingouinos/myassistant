// --- Modèles (D-034) ---------------------------------------------------------------

/**
 * Fenêtre des modèles, ouverte depuis le menu « ⋯ » d'une carte ou la liste
 * « Modèle » d'une nouvelle carte (à la ClickUp). `mode` : 'pick' (nouvelle
 * carte), 'apply' (sous-tâches d'un modèle sous la carte), 'save' (nouveau
 * modèle ou remplacement d'un existant), 'manage' (modifier, retirer).
 */
let templateMode = 'manage';

function openTemplates(mode) {
  if (!canEdit()) return;
  templateMode = mode;
  closeTaskMenu();
  document.getElementById('templateModalTitle').textContent = t('templates.title.' + mode);
  const hint = mode === 'save' && currentTask ? t('templates.hint.save', { title: currentTask.title }) : t('templates.hint.' + mode);
  document.getElementById('templateHint').textContent = hint;
  const search = document.getElementById('templateSearch');
  search.value = '';
  renderTemplateList();
  document.getElementById('templateModal').classList.add('active');
  search.focus();
}

function closeTemplates() {
  document.getElementById('templateModal').classList.remove('active');
}

function renderTemplateList() {
  const q = document.getElementById('templateSearch').value.trim().toLowerCase();
  const items = (board.templates || []).filter(x => !q || x.title.toLowerCase().indexOf(q) >= 0);
  const box = document.getElementById('templateList');
  const rows = [];
  if (templateMode === 'save' && currentTask) {
    rows.push(`<button type="button" class="tpl-row tpl-new" data-tpl-new="1"><span class="tpl-title">${escapeHtml(t('templates.saveNew', { title: currentTask.title }))}</span></button>`);
  }
  items.forEach(x => {
    const count = x.count > 1 ? t('templates.count', { n: x.count }) : t('templates.single');
    rows.push(`<div class="tpl-row" data-tpl="${escapeHtml(x.id)}">` +
      `<button type="button" class="tpl-main" data-tpl-use="${escapeHtml(x.id)}"><span class="tpl-title">${escapeHtml(x.title)}</span><span class="tpl-count">${escapeHtml(count)}</span>` +
      (templateMode === 'save' ? `<span class="tpl-action-hint">${escapeHtml(t('templates.replace'))}</span>` : '') + '</button>' +
      `<button type="button" class="link-btn" data-tpl-edit="${escapeHtml(x.id)}">${escapeHtml(t('templates.edit'))}</button>` +
      `<button type="button" class="link-btn tpl-del" data-tpl-del="${escapeHtml(x.id)}" title="${escapeHtml(t('template.removeThis'))}">×</button>` +
      '</div>');
  });
  if (!items.length) rows.push(`<p class="tpl-empty">${escapeHtml(t((board.templates || []).length ? 'templates.noMatch' : 'templates.none'))}</p>`);
  box.innerHTML = rows.join('');
}

/** Clic sur un modèle : son usage dépend de la façon dont la fenêtre a été ouverte. */
async function useTemplate(id) {
  const x = (board.templates || []).find(tpl => tpl.id === id);
  if (!x) return;
  if (templateMode === 'pick') { closeTemplates(); setPickedTemplate(x); return; }
  if (templateMode === 'manage') { editTemplate(id); return; }
  if (!currentTask) return;
  const task = currentTask;
  if (templateMode === 'save') {
    if (!confirm(t('templates.confirmReplace', { template: x.title, title: task.title }))) return;
    closeTemplates();
    try {
      board.templates = await run('replaceTemplate', currentCode, x.id, task.id);
      showToast(t('templates.replaced', { template: x.title, n: 1 + descendantsOf(task.id).length }));
    } catch (err) {
      failure(err);
    }
    return;
  }
  // 'apply'
  if (x.count < 2) { showToast(t('templates.noChildren', { title: x.title }), true); return; }
  closeTemplates();
  closeTask();
  try {
    const created = await run('applyTemplate', currentCode, x.id, task.id);
    showToast(t('templates.applied', { n: created.filter(c => c.parentId && c.id !== task.id).length, title: task.title }));
    loadBoard(false);
  } catch (err) {
    failure(err);
  }
}

async function saveCurrentAsNewTemplate() {
  if (!currentTask) return;
  const task = currentTask;
  closeTemplates();
  try {
    board.templates = await run('saveAsTemplate', currentCode, task.id);
    showToast(t('template.saved', { title: task.title, n: 1 + descendantsOf(task.id).length }));
  } catch (err) {
    failure(err);
  }
}

/** « Modifier » : l'espace Modèles, sur la fiche du modèle. */
function editTemplate(id) {
  closeTemplates();
  closeTask();
  if (templateSpace) { openTask(id); return; }
  setTemplateSpace(true).then(() => openTask(id));
}

async function removeTemplate(id) {
  const x = (board.templates || []).find(tpl => tpl.id === id);
  if (!x || !confirm(t('template.confirmRemove', { title: x.title }))) return;
  try {
    board.templates = await run('deleteTemplate', currentCode, x.id);
    if (document.getElementById('inputTemplate').value === x.id) setPickedTemplate(null);
    renderTemplateList();
    showToast(t('template.removed', { title: x.title }));
  } catch (err) {
    failure(err);
  }
}

function wireTemplates() {
  document.getElementById('btnCloseTemplates').addEventListener('click', closeTemplates);
  document.getElementById('templateModal').addEventListener('click', e => { if (e.target.id === 'templateModal') closeTemplates(); });
  document.getElementById('templateSearch').addEventListener('input', renderTemplateList);
  document.getElementById('templateSearch').addEventListener('keydown', e => {
    if (e.key !== 'Enter') return;
    const first = document.querySelector('#templateList [data-tpl-use]');
    if (first) { e.preventDefault(); useTemplate(first.getAttribute('data-tpl-use')); }
  });
  document.getElementById('templateList').addEventListener('click', e => {
    const el = e.target.closest('[data-tpl-new],[data-tpl-use],[data-tpl-edit],[data-tpl-del]');
    if (!el) return;
    if (el.hasAttribute('data-tpl-new')) saveCurrentAsNewTemplate();
    else if (el.hasAttribute('data-tpl-edit')) editTemplate(el.getAttribute('data-tpl-edit'));
    else if (el.hasAttribute('data-tpl-del')) removeTemplate(el.getAttribute('data-tpl-del'));
    else useTemplate(el.getAttribute('data-tpl-use'));
  });
  document.getElementById('btnTaskMenu').addEventListener('click', e => {
    e.stopPropagation();
    const menu = document.getElementById('taskMenu');
    if (menu.hidden) openTaskMenu(); else closeTaskMenu();
  });
  document.getElementById('taskMenu').addEventListener('click', e => {
    const item = e.target.closest('[data-task-menu]');
    if (!item) return;
    const action = item.getAttribute('data-task-menu');
    if (action === 'duplicate' || action === 'duplicateAll') duplicateCurrentTask(action === 'duplicateAll');
    else openTemplates(action);
  });
  document.addEventListener('click', e => { if (!e.target.closest('#taskMenuWrap')) closeTaskMenu(); });
  document.getElementById('btnPickTemplate').addEventListener('click', () => openTemplates('pick'));
  document.getElementById('btnClearTemplate').addEventListener('click', () => setPickedTemplate(null));
}

/**
 * Menu « ⋯ » : pour un éditeur, hors de l'espace Modèles. Une carte existante
 * s'enregistre comme modèle ou en reçoit un ; une nouvelle carte part d'un modèle.
 */
function renderTaskMenu(task) {
  document.getElementById('taskMenuWrap').hidden = !canEdit() || templateSpace;
  const menu = document.getElementById('taskMenu');
  menu.querySelector('[data-task-menu="pick"]').hidden = !!task.id;
  menu.querySelector('[data-task-menu="save"]').hidden = !task.id;
  menu.querySelector('[data-task-menu="apply"]').hidden = !task.id;
  // Une occurrence se duplique avec sa série, pas seule.
  const dup = !!task.id && !isOccurrence(task);
  menu.querySelector('[data-task-menu="duplicate"]').hidden = !dup;
  menu.querySelector('[data-task-menu="duplicateAll"]').hidden = !dup;
  menu.querySelector('[data-task-menu-sep]').hidden = !dup;
  closeTaskMenu();
}

function openTaskMenu() {
  const menu = document.getElementById('taskMenu');
  const hasChildren = !!(currentTask && descendantsOf(currentTask.id).length);
  const dup = !!(currentTask && currentTask.id) && !isOccurrence(currentTask);
  // Une série emmène toujours ses occurrences : un seul choix suffit.
  menu.querySelector('[data-task-menu="duplicateAll"]').hidden = !dup || !hasChildren || isSeries(currentTask);
  menu.querySelector('[data-task-menu="duplicate"]').textContent = t(isSeries(currentTask) ? 'taskMenu.duplicateSeries' : 'taskMenu.duplicate');
  // Appliquer ajoute des sous-tâches : il faut un modèle qui en a.
  menu.querySelector('[data-task-menu="apply"]').disabled = !(board.templates || []).some(x => x.count > 1);
  menu.querySelector('[data-task-menu="pick"]').disabled = !(board.templates || []).length;
  menu.querySelector('[data-task-menu="save"]').title = hasChildren ? t('template.saveTitle') : '';
  menu.hidden = false;
  document.getElementById('btnTaskMenu').setAttribute('aria-expanded', 'true');
}

/**
 * « Dupliquer » depuis la fiche : la copie se range juste après la carte,
 * avec ou sans ses sous-tâches, puis s'ouvre pour être renommée. Elle part
 * de la carte enregistrée : une retouche pas encore enregistrée n'est pas reprise.
 */
async function duplicateCurrentTask(withChildren) {
  if (!currentTask || !canEdit()) return;
  const task = currentTask;
  closeTaskMenu();
  closeTask();
  try {
    const res = await duplicateTaskIds([task.id], withChildren || isSeries(task));
    if (res.roots[0]) openTask(res.roots[0]);
    showToast(t('duplicate.done', { title: task.title, n: res.created }));
  } catch (err) {
    failure(err);
  }
}

/** Appelle le serveur et remplace les tâches du tableau (rangs des frères décalés compris). */
async function duplicateTaskIds(ids, withChildren) {
  const code = currentCode;
  const res = await run('duplicateTasks', code, ids, { withChildren: !!withChildren, suffix: t('duplicate.suffix') });
  if (code === currentCode) {
    board.tasks = res.tasks;
    tree = buildTree(board.tasks);
    render();
    refreshRollups();
  }
  return res;
}

function isSeries(task) {
  return !!(task && task.series);
}

function isOccurrence(task) {
  return !!(task && task.occurrence);
}

function closeTaskMenu() {
  document.getElementById('taskMenu').hidden = true;
  document.getElementById('btnTaskMenu').setAttribute('aria-expanded', 'false');
}

/** Nouvelle carte d'un éditeur : elle peut partir d'un modèle (menu « ⋯ », à la ClickUp). */
let templatePickAllowed = false;

function fillTemplatePick(editing) {
  templatePickAllowed = !editing && canEdit() && !templateSpace;
  document.getElementById('templateOnlyRow').hidden = !templatePickAllowed;
  document.getElementById('inputTemplateOnly').checked = false;
  document.getElementById('inputTemplate').value = '';
  renderTemplatePick();
}

/** Le bandeau « Modèle » ne rappelle que le modèle choisi ; le choix se fait par « ⋯ › Partir d'un modèle… ». */
function renderTemplatePick() {
  const x = pickedTemplate();
  document.getElementById('templatePickRow').hidden = !x;
  if (!x) return;
  document.getElementById('btnPickTemplate').textContent = x.count > 1 ? t('template.option', { title: x.title, n: x.count }) : x.title;
}

function pickedTemplate() {
  const id = templatePickAllowed ? document.getElementById('inputTemplate').value : '';
  return id ? (board.templates || []).find(x => x.id === id) || null : null;
}

/** Choisir un modèle pré-remplit le formulaire avec sa tâche racine ; l'enlever le vide. */
function setPickedTemplate(x) {
  const parentId = document.getElementById('inputParent').value;
  const base = x ? Object.assign({}, x.task, {
    id: '', state: 'Not started', progress: 0, series: null, occurrence: null, dependencies: [], googleTaskLinked: false
  }) : newTaskDraft(parentId);
  base.parentId = parentId;
  fillTaskForm(base);
  document.getElementById('inputTemplate').value = x ? x.id : '';
  renderTemplatePick();
  document.getElementById('inputTitle').focus();
}

/**
 * Nouvelle carte depuis un modèle : le serveur copie la branche (sous-tâches,
 * dates décalées en jours travaillés), puis la racine reçoit les retouches du
 * formulaire. Un modèle daté démarre au début (ou à l'échéance) saisi, sinon
 * aujourd'hui ; ses dates viennent alors du décalage, pas du formulaire.
 */
async function createFromPickedTemplate(x, input, parentId, inPlanning) {
  const anchored = !!x.start;
  const start = anchored ? input.start || input.due || board.today || '' : '';
  const created = await run('createFromTemplate', currentCode, x.id, { parentId, start });
  const root = created[0];
  const patch = Object.assign({}, input);
  if (anchored) ['start', 'end', 'due', 'duration'].forEach(k => { delete patch[k]; });
  await run('updateTask', currentCode, root.id, patch);
  if (inPlanning !== !!root.inPlanning) await run('setInPlanning', currentCode, root.id, inPlanning);
  return x.count;
}

function closeInbox() {
  document.getElementById('inboxModal').classList.remove('active');
}

function inboxLots(code) {
  const p = inbox && inbox.projects.find(x => x.code === code);
  return `<option value="">${escapeHtml(t('inbox.noLot'))}</option>` +
    (p ? p.lots.map(l => `<option value="${escapeHtml(l.id)}">${escapeHtml(l.title)}</option>`).join('') : '');
}

function renderInbox() {
  const body = document.getElementById('inboxBody');
  if (!inbox.tasks.length) {
    body.innerHTML = `<div class="inbox-empty">${escapeHtml(t('inbox.empty'))}</div>`;
    return;
  }
  const projects = inbox.projects;
  // Le projet affiché est proposé d'abord.
  const first = projects.some(p => p.code === currentCode) ? currentCode : (projects[0] ? projects[0].code : '');
  const options = projects.map(p => `<option value="${escapeHtml(p.code)}"${p.code === first ? ' selected' : ''}>${escapeHtml(p.name || p.code)}</option>`).join('');
  body.innerHTML = (projects.length ? '' : `<p class="hint">${escapeHtml(t('inbox.noProject'))}</p>`) + inbox.tasks.map((task, i) => {
    const meta = [task.listTitle, task.due ? '◷ ' + formatDate(task.due) : ''].filter(Boolean).join(' · ');
    const link = task.sourceUrl ? `<a href="${escapeHtml(task.sourceUrl)}" target="_blank" rel="noopener">↗</a>` : '';
    return `<div class="inbox-item" data-index="${i}">
      <div><div class="inbox-title">${escapeHtml(task.title)}${link}</div><div class="inbox-meta">${escapeHtml(meta)}</div></div>
      <div class="inbox-actions">
        ${projects.length ? `<select class="inbox-project">${options}</select><select class="inbox-lot">${inboxLots(first)}</select>
        <button type="button" class="btn-primary inbox-file">${escapeHtml(t('inbox.file'))}</button>
        <button type="button" class="btn-secondary inbox-attach" title="${escapeHtml(t('inbox.attachTitle'))}">${escapeHtml(t('inbox.attach'))}</button>` : ''}
        <button type="button" class="btn-secondary inbox-dismiss" title="${escapeHtml(t('inbox.dismissTitle'))}">${escapeHtml(t('inbox.dismiss'))}</button>
      </div>
      <div class="inbox-attach-panel" hidden>
        <input type="text" class="inbox-attach-search" autocomplete="off" placeholder="${escapeHtml(t('inbox.attachSearch'))}">
        <div class="inbox-attach-results"></div>
      </div>
    </div>`;
  }).join('');
  body.querySelectorAll('.inbox-item').forEach(row => {
    const task = inbox.tasks[Number(row.dataset.index)];
    const project = row.querySelector('.inbox-project');
    const panel = row.querySelector('.inbox-attach-panel');
    const search = row.querySelector('.inbox-attach-search');
    if (project) project.addEventListener('change', () => {
      row.querySelector('.inbox-lot').innerHTML = inboxLots(project.value);
      if (!panel.hidden) renderAttachResults(row, task, project.value);
    });
    const attach = row.querySelector('.inbox-attach');
    if (attach) attach.addEventListener('click', () => {
      panel.hidden = !panel.hidden;
      if (panel.hidden) return;
      search.value = '';
      renderAttachResults(row, task, project.value);
      search.focus();
    });
    search.addEventListener('input', () => renderAttachResults(row, task, project.value));
    const file = row.querySelector('.inbox-file');
    if (file) file.addEventListener('click', () => {
      const code = project.value;
      row.querySelectorAll('button, select').forEach(el => { el.disabled = true; });
      file.classList.add('is-busy');
      run('fileInboxTask', task.listId, task.id, code, row.querySelector('.inbox-lot').value).then(() => {
        const p = inbox.projects.find(x => x.code === code);
        showToast(t('inbox.filed', { project: p ? p.name : code }));
        removeInboxTask(task);
        if (code === currentCode) loadBoard(false);
      }, err => { file.classList.remove('is-busy'); row.querySelectorAll('button, select').forEach(el => { el.disabled = false; }); failure(err); });
    });
    row.querySelector('.inbox-dismiss').addEventListener('click', e => {
      const btn = e.currentTarget;
      row.querySelectorAll('button, select').forEach(el => { el.disabled = true; });
      btn.classList.add('is-busy');
      run('dismissInboxTask', task.listId, task.id).then(() => removeInboxTask(task), err => {
        btn.classList.remove('is-busy');
        row.querySelectorAll('button, select').forEach(el => { el.disabled = false; });
        failure(err);
      });
    });
  });
}

/** Tâches existantes du projet choisi qui correspondent à la recherche, cliquables pour y rattacher la tâche Google. */
function renderAttachResults(row, task, code) {
  const box = row.querySelector('.inbox-attach-results');
  const p = inbox.projects.find(x => x.code === code);
  const q = row.querySelector('.inbox-attach-search').value.trim().toLowerCase();
  const all = (p && p.targets) || [];
  const hits = all.filter(x => !q || (x.path + ' ' + x.title).toLowerCase().indexOf(q) >= 0).slice(0, 8);
  if (!hits.length) {
    box.innerHTML = `<div class="inbox-meta">${escapeHtml(t(all.length ? 'picker.noMatch' : 'inbox.attachNone'))}</div>`;
    return;
  }
  box.innerHTML = hits.map((x, i) => `<button type="button" class="inbox-attach-hit" data-index="${i}">
      ${x.path ? `<span class="inbox-meta">${escapeHtml(x.path)} › </span>` : ''}${escapeHtml(x.title)}</button>`).join('');
  box.querySelectorAll('.inbox-attach-hit').forEach(btn => btn.addEventListener('click', () => {
    const target = hits[Number(btn.dataset.index)];
    row.querySelectorAll('button, select, input').forEach(el => { el.disabled = true; });
    btn.classList.add('is-busy');
    run('attachInboxTask', task.listId, task.id, code, target.id).then(res => {
      showToast([t(res.replacedCopy ? 'inbox.attachedCopy' : 'inbox.attached', { title: target.title })].concat(res.warnings).join(' '), res.warnings.length > 0);
      p.targets = p.targets.filter(x => x.id !== target.id);
      removeInboxTask(task);
      if (code === currentCode) loadBoard(false);
    }, err => {
      btn.classList.remove('is-busy');
      row.querySelectorAll('button, select, input').forEach(el => { el.disabled = false; });
      failure(err);
    });
  }));
}

function removeInboxTask(task) {
  inbox.tasks = inbox.tasks.filter(x => x !== task);
  setInboxCount(inbox.tasks.length);
  renderInbox();
}

// --- Badges ---------------------------------------------------------------------

function formatDate(value) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '');
  if (!m) return value || '';
  return new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString(currentLang === 'fr' ? 'fr-FR' : 'en-US', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** Échéance façon Trello : rouge si dépassée, orange sous 2 jours, vert si terminée. */
function dueBadge(task) {
  if (!task.due) return '';
  let cls = '';
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(task.due);
  if (isDone(task)) cls = ' due-done';
  else if (m) {
    const days = (new Date(+m[1], +m[2] - 1, +m[3]) - new Date(new Date().toDateString())) / 86400000;
    if (days < 0) cls = ' due-late';
    else if (days <= 2) cls = ' due-soon';
  }
  return `<span class="badge-item due${cls}" title="${escapeHtml(t('form.due'))}">◷ ${escapeHtml(formatDate(task.due))}</span>`;
}

function priorityBadge(task) {
  if (task.priority !== 'P0' && task.priority !== 'P1') return '';
  return `<span class="badge-item prio-high" title="${escapeHtml(t('priority.' + task.priority))}">▲ ${escapeHtml(task.priority)}</span>`;
}

// --- Liens (repris du backlog) --------------------------------------------------

function safeUrl(url) {
  return /^https?:\/\//i.test(url || '') ? url : '';
}

function linkKind(url) {
  const u = String(url || '').toLowerCase();
  if (!u) return 'text';
  if (u.indexOf('docs.google.com/document') !== -1) return 'docs';
  if (u.indexOf('docs.google.com/spreadsheets') !== -1) return 'sheets';
  if (u.indexOf('docs.google.com/presentation') !== -1) return 'slides';
  if (u.indexOf('docs.google.com/forms') !== -1) return 'forms';
  if (/drive\.google\.com\/drive\/.*folders/.test(u)) return 'folder';
  if (/\.pdf($|[?#])/.test(u)) return 'pdf';
  if (u.indexOf('drive.google.com') !== -1) return 'drive';
  if (/sharepoint\.com|onedrive|office\.com|\.(docx?|xlsx?|pptx?)($|[?#])/.test(u)) return 'office';
  return 'web';
}

const LINK_KINDS = {
  docs: { icon: '📄', label: 'Docs', bg: '#e8f0fe', tag: '#4285f4' },
  sheets: { icon: '📊', label: 'Sheets', bg: '#e6f4ea', tag: '#0f9d58' },
  slides: { icon: '📽️', label: 'Slides', bg: '#fef7e0', tag: '#e8a600' },
  forms: { icon: '📝', label: 'Forms', bg: '#f3e8fd', tag: '#7248b9' },
  folder: { icon: '📁', label: 'Drive', bg: '#f1f3f4', tag: '#5f6368' },
  drive: { icon: '🗂️', label: 'Drive', bg: '#f1f3f4', tag: '#5f6368' },
  pdf: { icon: '📕', label: 'PDF', bg: '#fce8e6', tag: '#db4437' },
  office: { icon: '📘', label: 'Office', bg: '#e7effa', tag: '#185abd' },
  web: { icon: '🌐', label: 'Web', bg: '#eef2ff', tag: '#6366f1' },
  text: { icon: '📎', label: '', bg: '#f3f4f6', tag: '#6b7280' }
};

function linkHost(url) {
  const m = /^https?:\/\/([^/?#]+)/i.exec(url || '');
  return m ? m[1].replace(/^www\./, '') : '';
}

function linkLabel(link) {
  if (link.title) return link.title;
  const kind = linkKind(link.url);
  if (kind !== 'web' && kind !== 'office' && kind !== 'pdf' && LINK_KINDS[kind].label) return LINK_KINDS[kind].label;
  const path = String(link.url || '').replace(/[?#].*$/, '').split('/').filter(Boolean);
  const last = path.length > 2 ? decodeURIComponent(path[path.length - 1]) : '';
  return last || linkHost(link.url) || link.url;
}

function cardLinksHtml(task) {
  const links = task.links || [];
  if (!links.length) return '';
  const minis = links.slice(0, 3).map(l => {
    const k = LINK_KINDS[linkKind(l.url)];
    const tip = escapeHtml(linkLabel(l) + (l.url ? '' : ' — ' + t('links.noUrl')));
    const url = safeUrl(l.url);
    return url
      ? `<a class="mini-link" style="background:${k.bg}" href="${escapeHtml(url)}" target="_blank" rel="noopener" title="${tip}" draggable="false">${k.icon}</a>`
      : `<span class="mini-link" style="background:${k.bg}" title="${tip}">${k.icon}</span>`;
  }).join('');
  const more = links.length > 3 ? `<span class="mini-more" title="${escapeHtml(t('links.more', { n: links.length - 3 }))}">+${links.length - 3}</span>` : '';
  return `<div class="card-links">${minis}${more}</div>`;
}

let formLinks = [];
let renamingLink = -1;

function setFormLinks(links) {
  formLinks = (links || []).map(l => ({ title: l.title || '', url: l.url || '' }));
  renamingLink = -1;
  hideLinkAddForm();
  renderLinkTiles();
}

function renderLinkTiles() {
  const grid = document.getElementById('linksGrid');
  document.getElementById('linksCount').textContent = formLinks.length ? `(${formLinks.length})` : '';
  const readonly = !canEdit();
  grid.innerHTML = formLinks.map((l, i) => {
    const k = LINK_KINDS[linkKind(l.url)];
    const url = safeUrl(l.url);
    const caption = renamingLink === i
      ? `<input type="text" class="link-rename" id="linkRename${i}" value="${escapeHtml(l.title || linkLabel(l))}">`
      : `<b title="${escapeHtml(linkLabel(l))}">${escapeHtml(linkLabel(l))}</b>`;
    const tag = k.label ? `<span class="link-tag" style="background:${k.tag}">${k.label}</span>` : '';
    const acts = readonly ? '' : `<span class="link-acts">
        <button type="button" title="${escapeHtml(t('links.rename'))}" data-act="rename" data-i="${i}">✎</button>
        <button type="button" title="${escapeHtml(t('links.remove'))}" data-act="remove" data-i="${i}">✕</button>
      </span>`;
    const thumb = `<span class="link-thumb" style="background:${k.bg}">${k.icon}${tag}</span>`;
    const body = `${thumb}<span class="link-cap">${caption}<span>${escapeHtml(url ? linkHost(url) : t('links.noUrl'))}</span></span>`;
    return url && renamingLink !== i
      ? `<div class="link-tile">${acts}<a href="${escapeHtml(url)}" target="_blank" rel="noopener">${body}</a></div>`
      : `<div class="link-tile">${acts}${body}</div>`;
  }).join('') + (readonly ? '' : `<button type="button" class="link-add-tile" data-act="add"><span>＋</span>${escapeHtml(t('links.add'))}</button>`);
  grid.querySelectorAll('[data-act]').forEach(b => b.addEventListener('click', e => {
    e.preventDefault();
    e.stopPropagation();
    const i = Number(b.dataset.i);
    if (b.dataset.act === 'add') showLinkAddForm();
    else if (b.dataset.act === 'remove') { formLinks.splice(i, 1); renamingLink = -1; renderLinkTiles(); }
    else { renamingLink = i; renderLinkTiles(); }
  }));
  if (renamingLink >= 0) {
    const input = document.getElementById('linkRename' + renamingLink);
    input.focus();
    input.select();
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); input.blur(); }
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); renamingLink = -1; renderLinkTiles(); }
    });
    input.addEventListener('blur', () => {
      if (renamingLink < 0) return;
      formLinks[renamingLink].title = input.value.trim();
      renamingLink = -1;
      renderLinkTiles();
    });
  }
}

function showLinkAddForm() {
  document.getElementById('linkAddForm').hidden = false;
  document.getElementById('inputLinkUrl').focus();
}

function hideLinkAddForm() {
  document.getElementById('linkAddForm').hidden = true;
  document.getElementById('inputLinkUrl').value = '';
  document.getElementById('inputLinkTitle').value = '';
}

function addLinkFromForm() {
  const url = document.getElementById('inputLinkUrl').value.trim();
  const title = document.getElementById('inputLinkTitle').value.trim();
  if (!safeUrl(url)) { showToast(t('links.invalid'), true); return; }
  formLinks.push({ title, url });
  hideLinkAddForm();
  renderLinkTiles();
}

/** Provenance (« Tasks de Paul »), cliquable vers l'élément d'origine quand le lien est connu. */
function sourceLink(task) {
  const url = safeUrl(task.sourceUrl);
  const text = sourceText(task);
  if (!url && !text) return '';
  const title = [task.tasksAccount ? t('source.account', { email: task.tasksAccount }) : '', url ? t('source.open') : ''].filter(Boolean).join(' · ');
  if (url) return `<a class="source-link" href="${escapeHtml(url)}" target="_blank" rel="noopener" title="${escapeHtml(title)}">🔗 ${escapeHtml(text)}</a>`;
  return `<span class="badge-item source-link" title="${escapeHtml(title)}">${escapeHtml(text)}</span>`;
}

function sourceText(task) {
  if (!task.tasksAccount) return task.source || '';
  const first = String(task.tasksAccount).split('@')[0].split(/[._-]+/)[0] || task.tasksAccount;
  return t('source.tasksOf', { name: first.charAt(0).toUpperCase() + first.slice(1) });
}

// --- Divers ---------------------------------------------------------------------

let toastTimer = null;
/** `action` : bouton facultatif { label, run } (par exemple « Annuler »), le message reste alors plus longtemps. */
function showToast(message, isError, action) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  if (action) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'toast-action';
    btn.textContent = action.label;
    btn.addEventListener('click', () => { toast.style.display = 'none'; action.run(); });
    toast.appendChild(btn);
  }
  toast.style.background = isError ? '#dc2626' : '#1f2937';
  toast.style.display = 'block';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.style.display = 'none'; }, isError ? 6000 : action ? 8000 : 3000);
}

// --- Aide : guide d'utilisation (ui/help.md, rendu côté serveur dans la page) ---

function helpUrl() {
  const base = typeof BOOT !== 'undefined' && BOOT.appUrl ? BOOT.appUrl : '';
  return base ? base + (base.indexOf('?') >= 0 ? '&' : '?') + 'page=aide' : '';
}

function openHelp() {
  document.getElementById('userMenu').classList.remove('open');
  document.getElementById('helpModal').classList.add('active');
  document.getElementById('helpDoc').focus({ preventScroll: true });
}

function closeHelp() {
  document.getElementById('helpModal').classList.remove('active');
}

/** Section du sommaire en cours de lecture : la dernière dont le titre est passé en haut. */
function markHelpSection() {
  const doc = document.getElementById('helpDoc');
  const top = doc.getBoundingClientRect().top + 24;
  let current = '';
  doc.querySelectorAll('[data-help-lang]:not([hidden]) h2[id]').forEach(h => { if (h.getBoundingClientRect().top <= top) current = h.id; });
  document.querySelectorAll('#helpToc [data-help-lang]:not([hidden]) a').forEach(a => a.classList.toggle('active', a.getAttribute('data-help-anchor') === current));
}

/** Le guide et les notes de version existent en français et en anglais (main.ts) : on montre la langue choisie. */
function applyHelpLang() {
  document.querySelectorAll('#helpToc [data-help-lang], #helpDoc [data-help-lang], #releasesDoc [data-help-lang]').forEach(el => {
    el.hidden = el.getAttribute('data-help-lang') !== currentLang;
  });
}

function isTypingTarget(el) {
  return !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
}

function wireHelp() {
  const link = document.getElementById('helpNewTab');
  const url = helpUrl();
  link.hidden = !url;
  if (url) link.href = url;
  document.getElementById('helpDoc').tabIndex = -1;
  document.getElementById('helpButton').addEventListener('click', openHelp);
  document.getElementById('btnCloseHelp').addEventListener('click', closeHelp);
  document.getElementById('helpModal').addEventListener('mousedown', e => { if (e.target.id === 'helpModal') closeHelp(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && document.getElementById('helpModal').classList.contains('active')) closeHelp();
    // Touche « ? » hors saisie : le bouton a quitté la barre d'outils pour le menu de l'avatar.
    if (e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey && !isTypingTarget(e.target) && !document.querySelector('.modal-overlay.active')) {
      e.preventDefault();
      openHelp();
    }
  });
  // Les ancres défilent dans le panneau : avec <base target="_top">, un href="#…" quitterait l'appli.
  document.getElementById('helpModal').addEventListener('click', e => {
    const a = e.target.closest('[data-help-anchor]');
    if (!a) return;
    e.preventDefault();
    // Les deux langues ont des titres en commun (« Google Tasks »…) : on cherche dans celle affichée.
    const target = document.querySelector('#helpDoc [data-help-lang]:not([hidden]) [id="' + a.getAttribute('data-help-anchor') + '"]');
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  document.getElementById('helpDoc').addEventListener('scroll', markHelpSection);
}

// --- Nouveautés : notes de version (ui/releases.md, rendues côté serveur dans la page) ---

const RELEASES_SEEN_KEY = 'myassistant.projects.releasesSeen';

function releasesLatest() {
  return typeof BOOT !== 'undefined' && BOOT.releasesLatest ? Number(BOOT.releasesLatest) : 0;
}

/** Dernier numéro de notes vu dans ce navigateur ; 0 au premier passage, pour faire découvrir la page. */
function releasesSeen() {
  return Number(readStored(RELEASES_SEEN_KEY)) || 0;
}

/** Pastille sur l'avatar et sur l'entrée du menu tant que les notes ont un numéro pas encore vu. */
function showReleasesBadge() {
  const unseen = !EMBED && releasesLatest() > releasesSeen();
  document.querySelector('.user-anchor').classList.toggle('has-news', unseen);
  document.getElementById('releasesButton').classList.toggle('has-news', unseen);
  document.getElementById('releasesButton').title = unseen ? t('releases.badge') : '';
}

function openReleases() {
  const seen = releasesSeen();
  // Repère les lignes arrivées depuis la dernière visite (numéros entre parenthèses en fin de ligne).
  document.querySelectorAll('#releasesDoc li').forEach(li => {
    const tail = /\(((?:#\d+(?:,\s*)?)+)\)\s*$/.exec(li.textContent);
    const numbers = tail ? (tail[1].match(/\d+/g) || []).map(Number) : [];
    li.classList.toggle('release-new', seen > 0 && numbers.some(n => n > seen));
  });
  document.getElementById('userMenu').classList.remove('open');
  document.getElementById('releasesModal').classList.add('active');
  document.getElementById('releasesDoc').focus({ preventScroll: true });
  if (releasesLatest()) writeStored(RELEASES_SEEN_KEY, String(releasesLatest()));
  showReleasesBadge();
}

function closeReleases() {
  document.getElementById('releasesModal').classList.remove('active');
}

function wireReleases() {
  document.getElementById('releasesDoc').tabIndex = -1;
  document.getElementById('releasesButton').addEventListener('click', openReleases);
  document.getElementById('btnCloseReleases').addEventListener('click', closeReleases);
  document.getElementById('releasesModal').addEventListener('mousedown', e => { if (e.target.id === 'releasesModal') closeReleases(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && document.getElementById('releasesModal').classList.contains('active')) closeReleases();
  });
  showReleasesBadge();
}

function escapeHtml(str) {
  if (str === undefined || str === null || str === '') return '';
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function wireEvents() {
  document.querySelectorAll('.lang-btn').forEach(b => b.addEventListener('click', () => setLang(b.getAttribute('data-lang'))));
  wireProjectMenu();
  document.getElementById('filterSearch').addEventListener('input', e => { filters.search = e.target.value; updateFilterCount(); render(); });
  document.getElementById('filterSearch').addEventListener('keydown', e => {
    if (e.key === 'Enter' && locateStep(e.shiftKey ? -1 : 1)) e.preventDefault();
  });
  document.getElementById('btnLocatePrev').addEventListener('click', () => locateStep(-1));
  document.getElementById('btnLocateNext').addEventListener('click', () => locateStep(1));
  document.getElementById('btnSearchMode').addEventListener('click', () => setSearchMode(searchMode === 'locate' ? 'reduce' : 'locate'));
  syncSearchModeButton();
  document.getElementById('btnFilters').addEventListener('click', e => { e.stopPropagation(); toggleQueryPanel(); });
  document.getElementById('btnCloseQuery').addEventListener('click', () => toggleQueryPanel(false));
  document.getElementById('btnAddCondition').addEventListener('click', () => { filters.rows.push(newQueryRow()); renderQueryRows(); });
  document.getElementById('queryPicker').addEventListener('click', e => e.stopPropagation());
  document.getElementById('queryPanel').addEventListener('click', e => { e.stopPropagation(); closeValuePicker(); });
  document.addEventListener('click', () => { closeValuePicker(); toggleQueryPanel(false); });
  document.getElementById('btnClearFilters').addEventListener('click', () => {
    const search = filters.search;
    clearFilters();
    filters.search = search; // « Tout effacer » vide le panneau, pas la recherche de cartes
    document.getElementById('filterSearch').value = search;
    renderFilters();
    render();
  });
  document.getElementById('subtaskMode').addEventListener('change', e => { prefs.subtaskMode = e.target.value; savePrefs(); render(); });
  document.getElementById('sortSelect').addEventListener('change', e => { prefs.sort = e.target.value; savePrefs(); render(); });
  document.getElementById('btnKanbanView').addEventListener('click', () => switchView('kanban'));
  document.getElementById('btnListView').addEventListener('click', () => switchView('list'));
  document.getElementById('btnGanttView').addEventListener('click', () => switchView('gantt'));
  wireList();
  document.getElementById('btnNetworkView').addEventListener('click', () => switchView('network'));
  document.getElementById('btnDashboardView').addEventListener('click', () => switchView('dashboard'));
  document.getElementById('btnTimelineView').addEventListener('click', () => switchView('timeline'));
  document.getElementById('btnWorkloadView').addEventListener('click', () => switchView('workload'));
  wireTemplates();
  document.getElementById('btnTemplatesBack').addEventListener('click', () => setTemplateSpace(false));
  document.getElementById('btnNewTask').addEventListener('click', () => openTaskForCreate({ parentId: drillParent() ? drillParent().id : '' }));
  document.getElementById('btnCfHideEmpty').addEventListener('click', toggleCfHideEmpty);
  document.getElementById('btnCfAdd').addEventListener('click', toggleCfAddRow);
  document.getElementById('inputCfShow').addEventListener('change', e => { const id = e.target.value; if (id) setFieldActive(id, true); });
  document.getElementById('btnCfCreate').addEventListener('click', createCustomField);
  document.getElementById('inputCfName').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); createCustomField(); } });
  document.getElementById('inputCfType').addEventListener('change', syncCfTypeOptions);
  document.getElementById('customFieldsGrid').addEventListener('input', syncCustomFieldsHead);
  document.getElementById('customFieldsGrid').addEventListener('change', syncCustomFieldsHead);
  document.getElementById('customFieldsBox').addEventListener('toggle', e => {
    if (prefs.cfClosed === !e.target.open) return;
    prefs.cfClosed = !e.target.open;
    savePrefs();
  });
  document.getElementById('inputTemplateOnly').addEventListener('change', e => {
    document.getElementById('btnSaveTask').textContent = t(e.target.checked ? 'template.create' : 'action.create');
  });

  document.getElementById('btnCloseTask').addEventListener('click', closeTask);
  document.getElementById('btnCancelTask').addEventListener('click', closeTask);
  wireDuration();
  wireDates();
  wireRecurrence();
  wireDeps();
  document.getElementById('btnSaveTask').addEventListener('click', saveTask);
  document.getElementById('btnFollow').addEventListener('click', toggleFollow);
  document.getElementById('btnDeleteTask').addEventListener('click', () => deleteCurrentTask(false));
  document.getElementById('btnRemoveTask').addEventListener('click', () => deleteCurrentTask(true));
  document.getElementById('taskModal').addEventListener('mousedown', e => { if (e.target.id === 'taskModal') closeTask(); });
  document.getElementById('inputInPlanning').addEventListener('change', e => {
    // Mise au planning : l'échéance devient la fin (et le début, s'il manque ou la dépasse).
    // Retrait : la fin devient l'échéance, pour que la ligne Dates montre la même plage.
    const due = document.getElementById('inputDue');
    const end = document.getElementById('inputEnd');
    const start = document.getElementById('inputStart');
    if (e.target.checked && due.value && !end.disabled) {
      end.value = due.value;
      if (!start.value || start.value > due.value) start.value = due.value;
      syncDuration();
    } else if (!e.target.checked && end.value) due.value = end.value;
    renderPlanningBox();
  });
  // Un jalon n'a pas de durée (0 jour, comme dans MS Project) : sa fin est son début.
  document.getElementById('inputMilestone').addEventListener('change', () => { syncMilestone(); renderPlanningBox(); });
  document.getElementById('inputNewSubtask').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addSubtask(); } });
  // Un clic dans la liste proposée range la tâche existante ici ; Entrée crée toujours une nouvelle sous-tâche,
  // même si le titre tapé est celui d'une tâche existante.
  document.getElementById('inputNewSubtask').addEventListener('input', e => {
    const id = subtaskChoices.get(e.target.value);
    if (id && (!e.inputType || e.inputType === 'insertReplacementText')) attachSubtask(id);
  });
  document.getElementById('btnAddComment').addEventListener('click', addComment);
  document.querySelectorAll('#addActions [data-add]').forEach(btn => btn.addEventListener('click', () =>
    revealSection({ fields: 'fields', subtask: 'subtasks', deps: 'deps', link: 'links', repeat: 'recurrence', effort: 'effort' }[btn.dataset.add])));
  wireEffort();
  document.getElementById('btnMoveTask').addEventListener('click', () => {
    const row = document.getElementById('parentRow');
    row.hidden = !row.hidden;
    if (!row.hidden) document.getElementById('inputParent').focus();
  });
  document.querySelectorAll('#activityTabs [data-feed]').forEach(btn => btn.addEventListener('click', () => setActivityFeed(btn.dataset.feed)));
  document.getElementById('inputComment').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) addComment(); });
  document.getElementById('btnAddLink').addEventListener('click', addLinkFromForm);
  ['inputLinkUrl', 'inputLinkTitle'].forEach(id => document.getElementById(id).addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); addLinkFromForm(); }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); hideLinkAddForm(); }
  }));
  document.getElementById('inputTitle').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); saveTask(); } });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    // La fenêtre des modèles et le menu « ⋯ » passent devant la fiche : Échap les ferme d'abord.
    if (!document.getElementById('datePop').hidden) closeDatePop();
    else if (document.getElementById('templateModal').classList.contains('active')) closeTemplates();
    else if (!document.getElementById('taskMenu').hidden) closeTaskMenu();
    else if (document.getElementById('taskModal').classList.contains('active')) closeTask();
  });
}
