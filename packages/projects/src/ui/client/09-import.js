
// --- Importer : Google Tasks ou un compte rendu collé (model/import-list.ts) -------

/** Google Tasks est proposé à qui édite au moins un projet (showTasksControls). */
var tasksImport = false;
/** Aperçu en cours : lignes lues par le serveur, cochées ou non, titres retouchés. */
var importState = { items: [], templates: {}, kindTags: {}, seq: 0, timer: null, loading: false, error: '' };

function updateImportMenu() {
  const notes = !!board && canEdit() && !templateSpace;
  document.getElementById('btnImportTasks').hidden = !tasksImport;
  document.getElementById('btnImportNotes').hidden = !notes;
  document.getElementById('btnImportPlan').hidden = !notes;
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
  wirePlanImport();
  document.getElementById('btnCloseImport').addEventListener('click', closeImport);
  document.getElementById('btnCancelImport').addEventListener('click', closeImport);
  document.getElementById('importModal').addEventListener('mousedown', e => { if (e.target.id === 'importModal') closeImport(); });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    toggleImportMenu(false);
    if (document.getElementById('importModal').classList.contains('active')) closeImport();
    if (document.getElementById('planModal').classList.contains('active')) closePlanImport();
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
function fillImportParents(selectId) {
  const select = document.getElementById(selectId || 'importParent');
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

// --- Importer › Depuis un fichier de planning (model/plan-import.ts) ---------------

/** Fichier lu côté navigateur ; le serveur lit le XML (aperçu, puis import). */
var planState = { text: '', fileName: '', preview: null, loading: false, error: '', seq: 0 };

function wirePlanImport() {
  document.getElementById('btnImportPlan').addEventListener('click', () => { toggleImportMenu(false); openPlanImport(); });
  document.getElementById('btnClosePlan').addEventListener('click', closePlanImport);
  document.getElementById('btnCancelPlan').addEventListener('click', closePlanImport);
  document.getElementById('planModal').addEventListener('mousedown', e => { if (e.target.id === 'planModal') closePlanImport(); });
  document.getElementById('planFile').addEventListener('change', readPlanFile);
  document.getElementById('planParent').addEventListener('change', previewPlan);
  document.getElementById('btnRunPlan').addEventListener('click', runPlanImport);
}

function openPlanImport() {
  if (!board || !canEdit()) return;
  planState = { text: '', fileName: '', preview: null, loading: false, error: '', seq: planState.seq + 1 };
  document.getElementById('planFile').value = '';
  document.getElementById('planFreeze').checked = true;
  fillImportParents('planParent');
  renderPlanPreview();
  document.getElementById('planModal').classList.add('active');
}

function closePlanImport() {
  planState.seq++;
  planState.text = '';
  document.getElementById('planModal').classList.remove('active');
}

/** UTF-8 par défaut ; UTF-16 si le fichier commence par sa marque ; l'encodage déclaré sinon. */
function decodePlanBytes(buffer) {
  const bytes = new Uint8Array(buffer);
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder('utf-16be').decode(bytes);
  const head = new TextDecoder('latin1').decode(bytes.slice(0, 200));
  const m = /encoding=["']([\w-]+)["']/i.exec(head);
  const enc = m && !/^utf-?8$/i.test(m[1]) ? m[1] : 'utf-8';
  try { return new TextDecoder(enc).decode(bytes); } catch (e) { return new TextDecoder('utf-8').decode(bytes); }
}

function readPlanFile() {
  const file = document.getElementById('planFile').files[0];
  const seq = ++planState.seq;
  planState.preview = null;
  planState.error = '';
  planState.text = '';
  if (!file) { renderPlanPreview(); return; }
  if (file.size > 20 * 1024 * 1024) { planState.error = t('plan.tooBig'); renderPlanPreview(); return; }
  planState.fileName = file.name.replace(/\.xml$/i, '');
  planState.loading = true;
  renderPlanPreview();
  file.arrayBuffer().then(buffer => {
    if (seq !== planState.seq) return;
    planState.text = decodePlanBytes(buffer);
    previewPlan();
  }, err => {
    if (seq !== planState.seq) return;
    planState.loading = false;
    planState.error = err.message || String(err);
    renderPlanPreview();
  });
}

function previewPlan() {
  if (!planState.text) return;
  const seq = ++planState.seq;
  planState.loading = true;
  renderPlanPreview();
  run('previewPlanImport', currentCode, planState.text, document.getElementById('planParent').value).then(res => {
    if (seq !== planState.seq) return;
    planState.loading = false;
    planState.error = '';
    planState.preview = res;
    renderPlanPreview();
  }, err => {
    if (seq !== planState.seq) return;
    planState.loading = false;
    planState.preview = null;
    planState.error = err.message || String(err);
    renderPlanPreview();
  });
}

function renderPlanPreview() {
  const box = document.getElementById('planPreview');
  const summary = document.getElementById('planSummary');
  const p = planState.preview;
  summary.innerHTML = '';
  if (planState.error) {
    box.innerHTML = `<div class="inbox-empty error">${escapeHtml(planState.error)}</div>`;
  } else if (planState.loading) {
    box.innerHTML = `<div class="inbox-empty">${escapeHtml(t('import.reading'))}</div>`;
  } else if (!p) {
    box.innerHTML = `<div class="inbox-empty">${escapeHtml(t('plan.empty'))}</div>`;
  } else {
    const pills = [`<span class="import-pill action">${escapeHtml(t('plan.tasks', { n: p.tasks }))}${p.parents ? ' · ' + escapeHtml(t('plan.parents', { n: p.parents })) : ''}</span>`];
    if (p.milestones) pills.push(`<span class="import-pill decision">${escapeHtml(t('plan.milestones', { n: p.milestones }))}</span>`);
    if (p.links) pills.push(`<span class="import-pill">${escapeHtml(t('plan.links', { n: p.links }))}</span>`);
    if (p.done) pills.push(`<span class="import-pill">${escapeHtml(t('plan.done', { n: p.done }))}</span>`);
    if (p.start) pills.push(`<span class="import-pill">${escapeHtml(t('plan.range', { start: formatDate(p.start), end: formatDate(p.end) }))}</span>`);
    summary.innerHTML = pills.join('');
    const warns = [t('plan.warnCalendar')];
    if (p.warnings.flattened) warns.push(t('plan.warnFlattened', { n: p.warnings.flattened, max: board.maxDepth }));
    if (p.warnings.percentLags) warns.push(t('plan.warnPercentLags', { n: p.warnings.percentLags }));
    if (p.warnings.missingLinks) warns.push(t('plan.warnMissingLinks', { n: p.warnings.missingLinks }));
    if (p.skipped) warns.push(t('plan.warnSkipped', { n: p.skipped }));
    if (p.customFields) warns.push(t('plan.warnCustomFields'));
    const people = p.people.length
      ? p.people.map(o => {
        const warn = ownerWarning(o);
        return `<span class="import-owner${warn ? ' warn' : ''}" title="${escapeHtml(warn || o.email)}" style="padding-right:9px">${warn ? '? ' : ''}${escapeHtml(o.name)}</span>`;
      }).join('')
      : `<span class="import-muted">${escapeHtml(t('plan.noPeople'))}</span>`;
    const rows = p.sample.map(r => `<tr${r.parent ? ' class="plan-parent-row"' : ''}>
      <td class="plan-title-cell" style="padding-left:${6 + 16 * (r.depth - 1)}px" title="${escapeHtml(r.title)}">${r.milestone ? '◆ ' : ''}${escapeHtml(r.title)}</td>
      <td>${r.start ? escapeHtml(formatDate(r.start)) : '–'}</td>
      <td>${r.end && !r.milestone ? escapeHtml(formatDate(r.end)) : '–'}</td></tr>`).join('');
    const more = p.tasks > p.sample.length ? `<p class="hint">${escapeHtml(t('plan.more', { n: p.tasks - p.sample.length }))}</p>` : '';
    box.innerHTML = (p.name ? `<div class="plan-head">${escapeHtml(t('plan.fromProject', { name: p.name }))}</div>` : '') +
      `<ul class="plan-warnings">${warns.map(w => `<li>${escapeHtml(w)}</li>`).join('')}</ul>` +
      `<div class="plan-head">${escapeHtml(t('plan.people'))}</div><div class="plan-people">${people}</div>` +
      `<table><thead><tr><th>${escapeHtml(t('plan.colTask'))}</th><th>${escapeHtml(t('plan.colStart'))}</th><th>${escapeHtml(t('plan.colEnd'))}</th></tr></thead><tbody>${rows}</tbody></table>` + more;
  }
  const btn = document.getElementById('btnRunPlan');
  btn.textContent = t('plan.run', { n: p ? p.tasks : 0 });
  btn.disabled = !p || planState.loading;
}

function runPlanImport() {
  const btn = document.getElementById('btnRunPlan');
  if (!planState.preview || !planState.text) return;
  const code = currentCode;
  setBusy(btn, true);
  run('importPlan', code, {
    text: planState.text,
    fileName: planState.fileName,
    parentId: document.getElementById('planParent').value,
    freeze: document.getElementById('planFreeze').checked
  }).then(res => {
    setBusy(btn, false);
    closePlanImport();
    showToast(res.version ? t('plan.resultVersion', { n: res.created, name: res.version }) : t('plan.result', { n: res.created }));
    if (code === currentCode) loadBoard(false);
  }, err => { setBusy(btn, false); renderPlanPreview(); failure(err); });
}
