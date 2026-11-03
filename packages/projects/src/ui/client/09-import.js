
// --- Importer : Google Tasks ou un compte rendu collé (model/import-list.ts) -------

/** Google Tasks est proposé à qui édite au moins un projet (showTasksControls). */
var tasksImport = false;
/** Aperçu en cours : lignes lues par le serveur, cochées ou non, titres retouchés. */
var importState = { items: [], templates: {}, kindTags: {}, seq: 0, timer: null, loading: false, error: '' };

function updateImportMenu() {
  const notes = !!board && canEdit() && !templateSpace;
  document.getElementById('btnImportTasks').hidden = !tasksImport;
  document.getElementById('btnImportNotes').hidden = !notes;
  document.getElementById('importWrap').hidden = !(tasksImport || notes);
}

function toggleImportMenu(open) {
  const menu = document.getElementById('importMenu');
  const on = open === undefined ? menu.hidden : open;
  menu.hidden = !on;
  document.getElementById('btnImport').setAttribute('aria-expanded', on ? 'true' : 'false');
}

function wireImport() {
  document.getElementById('btnImport').addEventListener('click', e => {
    e.stopPropagation();
    if (document.getElementById('btnImport').disabled) return;
    toggleImportMenu();
  });
  document.getElementById('importMenu').addEventListener('click', e => e.stopPropagation());
  document.addEventListener('click', () => toggleImportMenu(false));
  document.getElementById('btnImportTasks').addEventListener('click', () => { toggleImportMenu(false); syncTasks(); });
  document.getElementById('btnImportNotes').addEventListener('click', () => { toggleImportMenu(false); openImport(); });
  document.getElementById('btnCloseImport').addEventListener('click', closeImport);
  document.getElementById('btnCancelImport').addEventListener('click', closeImport);
  document.getElementById('importModal').addEventListener('mousedown', e => { if (e.target.id === 'importModal') closeImport(); });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    toggleImportMenu(false);
    if (document.getElementById('importModal').classList.contains('active')) closeImport();
  });
  document.getElementById('importText').addEventListener('input', schedulePreview);
  document.getElementById('btnRunImport').addEventListener('click', runImport);
  const preview = document.getElementById('importPreview');
  preview.addEventListener('change', e => {
    const box = e.target.closest('[data-check]');
    if (!box) return;
    importState.items[Number(box.dataset.check)].checked = box.checked;
    renderImportPreview();
  });
  preview.addEventListener('input', e => {
    const input = e.target.closest('[data-title]');
    if (input) importState.items[Number(input.dataset.title)].title = input.value;
    renderImportFooter();
  });
  preview.addEventListener('click', e => {
    const btn = e.target.closest('[data-owner]');
    if (!btn) return;
    const [i, j] = btn.dataset.owner.split(':').map(Number);
    importState.items[i].owners.splice(j, 1);
    renderImportPreview();
  });
}

function openImport() {
  if (!board || !canEdit()) return;
  importState = { items: [], templates: {}, kindTags: {}, seq: importState.seq + 1, timer: null, loading: false, error: '' };
  document.getElementById('importText').value = '';
  const source = document.getElementById('importSource');
  source.value = '';
  source.placeholder = t('import.sourcePlaceholder', { date: titleDate(todayIso()) });
  document.getElementById('importSourceUrl').value = '';
  fillImportParents();
  renderImportPreview();
  document.getElementById('importModal').classList.add('active');
  document.getElementById('importText').focus();
}

function closeImport() {
  clearTimeout(importState.timer);
  importState.seq++;
  document.getElementById('importModal').classList.remove('active');
}

/** 03/11/2026 : la date du jour comme on l'écrit dans un titre de réunion. */
function titleDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  if (!m) return iso || '';
  return currentLang === 'fr' ? `${m[3]}/${m[2]}/${m[1]}` : `${m[2]}/${m[3]}/${m[1]}`;
}

/** Racine, ou toute carte qui peut encore avoir des sous-tâches ; par défaut la carte où l'on est descendu. */
function fillImportParents() {
  const select = document.getElementById('importParent');
  const options = [];
  const walk = (list, depth) => list.slice().sort(byOrder).forEach(x => {
    if (depth < board.maxDepth) options.push(`<option value="${escapeHtml(x.id)}">${' '.repeat(2 * (depth - 1))}${depth > 1 ? '└ ' : ''}${escapeHtml(x.title)}</option>`);
    walk(kids(x.id), depth + 1);
  });
  walk(tree.roots, 1);
  select.innerHTML = `<option value="">${escapeHtml(t('task.root'))}</option>` + options.join('');
  const here = drillParent();
  select.value = here && tree.byId.has(here.id) ? here.id : '';
}

function schedulePreview() {
  clearTimeout(importState.timer);
  const text = document.getElementById('importText').value;
  const seq = ++importState.seq;
  if (!text.trim()) {
    importState.items = [];
    importState.loading = false;
    importState.error = '';
    renderImportPreview();
    return;
  }
  importState.timer = setTimeout(() => {
    importState.loading = true;
    renderImportPreview();
    run('previewImport', currentCode, text).then(res => {
      if (seq !== importState.seq) return;
      importState.loading = false;
      importState.error = '';
      importState.items = res.items;
      importState.templates = res.templates || {};
      importState.kindTags = res.kindTags || {};
      renderImportPreview();
    }, err => {
      if (seq !== importState.seq) return;
      importState.loading = false;
      importState.error = err.message || String(err);
      renderImportPreview();
    });
  }, 400);
}

/** Porteur à vérifier : sans e-mail (texte seul) ou sans accès au projet. */
function ownerWarning(o) {
  if (!o.email) return t('import.noEmail');
  if (!o.member) return t('import.notMember');
  return '';
}

function renderImportPreview() {
  const box = document.getElementById('importPreview');
  const summary = document.getElementById('importSummary');
  const items = importState.items;
  summary.innerHTML = '';
  if (importState.error) {
    box.innerHTML = `<div class="inbox-empty error">${escapeHtml(importState.error)}</div>`;
  } else if (importState.loading && !items.length) {
    box.innerHTML = `<div class="inbox-empty">${escapeHtml(t('import.reading'))}</div>`;
  } else if (!items.length) {
    const empty = document.getElementById('importText').value.trim() ? 'import.nothing' : 'import.empty';
    box.innerHTML = `<div class="inbox-empty">${escapeHtml(t(empty))}</div>`;
  } else {
    const on = items.filter(i => i.checked);
    const pills = [];
    const actions = on.filter(i => i.kind === 'action').length;
    const decisions = on.filter(i => i.kind === 'decision').length;
    const risks = on.filter(i => i.kind === 'risk').length;
    const toCheck = on.reduce((n, i) => n + i.owners.filter(o => ownerWarning(o)).length, 0);
    if (actions) pills.push(`<span class="import-pill action">${escapeHtml(t('import.actions', { n: actions }))}</span>`);
    if (decisions) pills.push(`<span class="import-pill decision">${escapeHtml(t('import.decisions', { n: decisions }))}</span>`);
    if (risks) pills.push(`<span class="import-pill risk">${escapeHtml(t('import.risks', { n: risks }))}</span>`);
    if (toCheck) pills.push(`<span class="import-pill warn">${escapeHtml(t('import.toCheck', { n: toCheck }))}</span>`);
    summary.innerHTML = pills.join('');
    const head = ['', 'import.colType', 'import.colTitle', 'import.colOwner', 'import.colTag', 'import.colDue', 'import.colPriority']
      .map(k => `<th>${k ? escapeHtml(t(k)) : ''}</th>`).join('');
    box.innerHTML = `<table><thead><tr>${head}</tr></thead><tbody>${items.map(importRowHtml).join('')}</tbody></table>`;
  }
  renderImportFooter();
}

function importRowHtml(item, i) {
  const warns = [];
  if (item.guessed) warns.push(t('import.guessed'));
  if (item.duplicate) warns.push(t('import.duplicate', { title: item.duplicate }));
  const owners = item.owners.length
    ? item.owners.map((o, j) => {
      const warn = ownerWarning(o);
      return `<span class="import-owner${warn ? ' warn' : ''}" title="${escapeHtml(warn || o.email)}">${warn ? '? ' : ''}${escapeHtml(o.name)}` +
        `<button type="button" data-owner="${i}:${j}" title="${escapeHtml(t('import.removeOwner'))}" aria-label="×">×</button></span>`;
    }).join('') + item.owners.map(ownerWarning).filter(Boolean).map(w => `<div class="import-warn">${escapeHtml(w)}</div>`).join('')
    : item.kind !== 'action'
      ? `<span class="import-muted">${escapeHtml(importState.templates[item.kind] ? t('import.withTemplate', { name: importState.templates[item.kind] }) : t('import.noTemplate'))}</span>`
      : `<span class="import-muted">${escapeHtml(t('import.noOwner'))}</span>`;
  const kindTag = item.kind !== 'action' && importState.kindTags[item.kind];
  const shown = kindTag && !item.tags.some(tag => tag.name.toLowerCase() === kindTag.name.toLowerCase())
    ? [{ name: kindTag.name, known: true, created: !kindTag.exists }].concat(item.tags) : item.tags;
  const tags = shown.map(tag => tag.created ? `<span class="chip" title="${escapeHtml(t('import.newTag'))}">${escapeHtml(tag.name)} ✚</span>` : tag.known ? tagChip(tag.name) : `<span class="import-tag-unknown" title="${escapeHtml(t('import.unknownTag'))}">#${escapeHtml(tag.name)}</span>`).join(' ') || '–';
  return `<tr class="${item.checked ? '' : 'off'}">
    <td><input type="checkbox" data-check="${i}"${item.checked ? ' checked' : ''}></td>
    <td><span class="import-type ${item.kind}">${escapeHtml(t('import.' + item.kind))}</span></td>
    <td><input type="text" class="import-title-input" data-title="${i}" value="${escapeHtml(item.title)}">` +
      (item.description ? `<div class="import-desc-text">${escapeHtml(item.description)}</div>` : '') +
      warns.map(w => `<div class="import-warn">⚠ ${escapeHtml(w)}</div>`).join('') + `</td>
    <td>${owners}</td>
    <td>${tags}</td>
    <td>${item.due ? escapeHtml(formatDate(item.due)) : '–'}</td>
    <td>${escapeHtml(item.priority || '–')}</td>
  </tr>`;
}

function importChosen() {
  return importState.items.filter(i => i.checked && String(i.title || '').trim());
}

function renderImportFooter() {
  const n = importChosen().length;
  const btn = document.getElementById('btnRunImport');
  btn.textContent = t('import.run', { n });
  btn.disabled = !n || importState.loading;
}

function runImport() {
  const btn = document.getElementById('btnRunImport');
  const url = document.getElementById('importSourceUrl').value.trim();
  if (url && !/^https:\/\//i.test(url)) { showToast(t('import.badUrl'), true); return; }
  const source = document.getElementById('importSource');
  const items = importChosen().map(i => ({
    kind: i.kind, title: i.title.trim(), description: i.description, owners: i.owners.map(o => ({ name: o.name, email: o.email })),
    tags: i.tags.filter(tag => tag.known).map(tag => tag.name), due: i.due, priority: i.priority
  }));
  const code = currentCode;
  setBusy(btn, true);
  run('importTasks', code, {
    parentId: document.getElementById('importParent').value,
    source: source.value.trim() || source.placeholder,
    sourceUrl: url,
    items
  }).then(res => {
    setBusy(btn, false);
    closeImport();
    if (!reportUnsentMails(res)) {
      const lines = [t('import.done', { n: res.created })];
      if (res.notified && res.notified.length) lines.push(t('import.notified', { list: res.notified.join(', ') }));
      showToast(lines.join(' '));
    }
    if (code === currentCode) loadBoard(false);
  }, err => { setBusy(btn, false); renderImportFooter(); failure(err); });
}
