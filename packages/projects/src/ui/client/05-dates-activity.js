// --- Dates : une seule ligne Début → Échéance, choisie dans un calendrier ---
// Hors planning, l'échéance est la colonne `due` ; au planning, c'est la fin (le serveur recopie due = fin).
// Les champs cachés inputStart / inputEnd / inputDue restent la source de ce que la fiche enregistre.

function addDaysIso(iso, n) {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Numéro de semaine ISO 8601 (lundi → dimanche, semaine 1 = celle du premier jeudi de l'année). */
function isoWeek(iso) {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7)); // jeudi de la même semaine
  const jan1 = Date.UTC(d.getUTCFullYear(), 0, 1);
  return Math.ceil(((d.getTime() - jan1) / 86400000 + 1) / 7);
}

/** `iso` s'il est travaillé, sinon le jour travaillé le plus proche dans le sens `step` (+1 ou -1). */
function workingFrom(iso, step, cal) {
  let d = iso;
  for (let i = 0; i < 14 && !cal.isWorking(d); i++) d = addDaysIso(d, step);
  return d;
}

/** Raccourcis du calendrier, d'après aujourd'hui et les jours travaillés du projet. */
function dateShortcuts(today, cal) {
  const monday = addDaysIso(today, -((new Date(today + 'T00:00:00Z').getUTCDay() + 6) % 7));
  const nextMonday = addDaysIso(monday, 7);
  const notBefore = iso => (iso < today ? today : iso);
  const monthEnd = new Date(Date.UTC(+today.slice(0, 4), +today.slice(5, 7), 0)).toISOString().slice(0, 10);
  return [
    { key: 'today', end: today },
    { key: 'tomorrow', end: workingFrom(addDaysIso(today, 1), 1, cal) },
    { key: 'endOfWeek', end: notBefore(workingFrom(addDaysIso(monday, 6), -1, cal)) },
    { key: 'nextWeek', start: workingFrom(nextMonday, 1, cal), end: workingFrom(addDaysIso(nextMonday, 6), -1, cal) },
    { key: 'twoWeeks', end: workingFrom(addDaysIso(today, 14), 1, cal) },
    { key: 'endOfMonth', end: notBefore(workingFrom(monthEnd, -1, cal)) }
  ];
}

const datePick = { focus: 'end', month: '' };

function inPlanningForm() {
  return document.getElementById('inputInPlanning').checked;
}

function todayIso() {
  return (board && board.today) || new Date().toISOString().slice(0, 10);
}

/** La plage affichée : le début, et la fin au planning ou l'échéance hors planning. */
function formRange() {
  return {
    start: document.getElementById('inputStart').value,
    end: document.getElementById(inPlanningForm() ? 'inputEnd' : 'inputDue').value
  };
}

/** Écrit la plage choisie : début, échéance, et la fin pour une carte au planning. */
function setFormRange(start, end) {
  const s = document.getElementById('inputStart');
  const e = document.getElementById('inputEnd');
  if (!s.disabled) s.value = start || '';
  document.getElementById('inputDue').value = end || '';
  if (inPlanningForm()) {
    if (isMilestoneForm()) syncMilestone();
    else {
      if (!e.disabled) e.value = end || '';
      syncDuration();
    }
  }
  renderDates();
}

/** Nouvelle échéance ; au planning sans début, la durée saisie est gardée (le début recule). */
function pickDeadline(end) {
  if (isMilestoneForm()) { setFormRange(end, end); return; }
  let start = formRange().start;
  if (start && start > end) start = end;
  if (!start && end && inPlanningForm()) {
    const days = Math.round(Number(document.getElementById('inputDuration').value)) || 1;
    const cal = workCalendar();
    const last = cal.endIdx(end);
    start = last === null ? end : cal.fromIdx(last - days + 1);
  }
  setFormRange(start, end);
}

function pickDay(iso) {
  const { start, end } = formRange();
  if (isMilestoneForm()) setFormRange(iso, iso);
  else if (datePick.focus === 'start') {
    setFormRange(iso, end && end < iso ? '' : end);
    datePick.focus = 'end';
  } else if (start && iso < start) setFormRange(iso, iso);
  else pickDeadline(iso);
  renderDatePop();
}

function dateLocale() {
  return currentLang === 'fr' ? 'fr-FR' : 'en-US';
}

function isoToLocal(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
}

/** « 3 nov. », avec l'année quand ce n'est pas celle d'aujourd'hui. */
function shortDate(iso) {
  const d = isoToLocal(iso);
  if (!d) return iso || '';
  const opts = { day: 'numeric', month: 'short' };
  if (iso.slice(0, 4) !== todayIso().slice(0, 4)) opts.year = 'numeric';
  return d.toLocaleDateString(dateLocale(), opts);
}

/** Le bouton de la ligne Dates : « Début → Échéance · N j », ou ◆ et la date d'un jalon. */
function renderDates() {
  const btn = document.getElementById('btnDates');
  const { start, end } = formRange();
  const part = (iso, empty) => `<span class="${iso ? 'dr-date' : 'dr-empty'}">${escapeHtml(iso ? shortDate(iso) : t(empty))}</span>`;
  if (isMilestoneForm()) {
    btn.innerHTML = `<span class="dr-milestone">◆</span> ${part(start, 'dates.milestone')}`;
  } else {
    const days = inPlanningForm() ? Math.round(Number(document.getElementById('inputDuration').value)) || 0 : daysBetween(start, end);
    btn.innerHTML = `${part(start, 'form.start')}<span class="dr-arrow">→</span>${part(end, 'form.due')}` +
      (days ? `<span class="dr-days">${escapeHtml(t('dates.days', { n: days }))}</span>` : '');
  }
  btn.disabled = document.getElementById('inputStart').disabled;
  if (btn.disabled) closeDatePop();
  renderDatePop();
  renderEffort();
}

function renderDatePop() {
  const pop = document.getElementById('datePop');
  if (pop.hidden) return;
  const { start, end } = formRange();
  const planning = inPlanningForm();
  const milestone = isMilestoneForm();
  const dpStart = document.getElementById('dpStart');
  const dpEnd = document.getElementById('dpEnd');
  dpStart.value = start;
  dpEnd.value = milestone ? start : end;
  dpStart.disabled = document.getElementById('inputStart').disabled;
  dpEnd.disabled = milestone || document.getElementById(planning ? 'inputEnd' : 'inputDue').disabled;
  document.getElementById('dpStartField').classList.toggle('active', milestone || datePick.focus === 'start');
  document.getElementById('dpEndField').classList.toggle('active', !milestone && datePick.focus === 'end');
  document.getElementById('dpDurationRow').hidden = !planning || milestone;
  const n = planning ? 0 : daysBetween(start, end);
  document.getElementById('dpDays').textContent = n ? t(n === 1 ? 'dates.dayLong' : 'dates.daysLong', { n }) : '';
  document.getElementById('btnDpRepeat').hidden = document.getElementById('recurrenceGroup').hidden;

  const cal = workCalendar();
  const today = todayIso();
  // Dans la semaine qui vient, le jour suffit (« lun. ») ; au-delà, la date (« 13 nov. »).
  const hint = iso => escapeHtml(iso <= addDaysIso(today, 6)
    ? isoToLocal(iso).toLocaleDateString(dateLocale(), { weekday: 'short' })
    : shortDate(iso));
  document.getElementById('dateShortcuts').innerHTML = dateShortcuts(today, cal).map(sc =>
    `<button type="button" data-start="${sc.start || ''}" data-end="${sc.end}"><span>${escapeHtml(t('dates.' + sc.key))}</span>` +
    `<span class="dp-hint">${hint(sc.start || sc.end)}</span></button>`).join('') +
    `<button type="button" class="dp-clear" data-clear="1"><span>${escapeHtml(t('dates.clear'))}</span></button>`;

  const first = datePick.month + '-01';
  const month = isoToLocal(first);
  document.getElementById('dpMonth').textContent = month.toLocaleDateString(dateLocale(), { month: 'long', year: 'numeric' });
  const gridStart = addDaysIso(first, -(weekdayOf(first) - 1));
  const last = new Date(Date.UTC(month.getFullYear(), month.getMonth() + 1, 0)).getUTCDate();
  const cells = Math.ceil((weekdayOf(first) - 1 + last) / 7) * 7;
  const shownEnd = milestone ? start : end;
  // Numéro de semaine ISO à gauche du lundi, comme dans Google Agenda.
  let html = '<span class="dp-wd dp-wk"></span>' +
    t('recurrence.days').split(',').map(d => `<span class="dp-wd">${escapeHtml(d)}</span>`).join('');
  for (let i = 0; i < cells; i++) {
    const iso = addDaysIso(gridStart, i);
    if (i % 7 === 0) {
      const wk = isoWeek(iso);
      html += `<span class="dp-wk" title="${escapeHtml(t('dates.weekTitle', { n: wk }))}">${wk}</span>`;
    }
    const cls = ['dp-day'];
    if (iso.slice(0, 7) !== datePick.month) cls.push('other');
    if (!cal.isWorking(iso)) cls.push('off');
    if (iso === today) cls.push('today');
    if (start && shownEnd && iso > start && iso < shownEnd) cls.push('in-range');
    if (iso === start || iso === shownEnd) cls.push('edge');
    html += `<button type="button" class="${cls.join(' ')}" data-day="${iso}">${+iso.slice(8)}</button>`;
  }
  const grid = document.getElementById('dpGrid');
  grid.innerHTML = html;
  grid.classList.toggle('readonly', dpEnd.disabled && dpStart.disabled);
}

function positionDatePop() {
  const pop = document.getElementById('datePop');
  const rect = document.getElementById('btnDates').getBoundingClientRect();
  pop.style.left = Math.max(8, Math.min(rect.left, window.innerWidth - pop.offsetWidth - 8)) + 'px';
  const below = rect.bottom + 4;
  const above = rect.top - pop.offsetHeight - 4;
  pop.style.top = (below + pop.offsetHeight > window.innerHeight - 8 && above > 8 ? above : Math.max(8, below)) + 'px';
}

function openDatePop() {
  const btn = document.getElementById('btnDates');
  if (btn.disabled) return;
  const { start, end } = formRange();
  datePick.focus = inPlanningForm() && !start && !end ? 'start' : 'end';
  datePick.month = (end || start || todayIso()).slice(0, 7);
  document.getElementById('datePop').hidden = false;
  btn.setAttribute('aria-expanded', 'true');
  renderDatePop();
  positionDatePop();
}

function closeDatePop() {
  const pop = document.getElementById('datePop');
  if (pop.hidden) return;
  pop.hidden = true;
  document.getElementById('btnDates').setAttribute('aria-expanded', 'false');
}

function shiftDateMonth(n) {
  const [y, m] = datePick.month.split('-').map(Number);
  datePick.month = new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7);
  renderDatePop();
}

function wireDates() {
  const pop = document.getElementById('datePop');
  // Hors de la fiche : le calendrier passe au-dessus de tout, sans être rogné par le défilement de la fiche.
  document.body.appendChild(pop);
  document.getElementById('btnDates').addEventListener('click', () => {
    if (pop.hidden) openDatePop(); else closeDatePop();
  });
  document.getElementById('dpPrev').addEventListener('click', () => shiftDateMonth(-1));
  document.getElementById('dpNext').addEventListener('click', () => shiftDateMonth(1));
  document.getElementById('dpGrid').addEventListener('click', e => {
    const day = e.target.closest('[data-day]');
    if (day && !document.getElementById('dpGrid').classList.contains('readonly')) pickDay(day.dataset.day);
  });
  document.getElementById('dateShortcuts').addEventListener('click', e => {
    const btn = e.target.closest('button');
    if (!btn) return;
    if (btn.dataset.clear) setFormRange('', '');
    else if (btn.dataset.start && !isMilestoneForm()) setFormRange(btn.dataset.start, btn.dataset.end);
    else pickDeadline(btn.dataset.end);
    datePick.month = (formRange().end || formRange().start || todayIso()).slice(0, 7);
    renderDatePop();
  });
  document.getElementById('dpStartField').addEventListener('focusin', () => { datePick.focus = 'start'; renderDatePop(); });
  document.getElementById('dpEndField').addEventListener('focusin', () => { datePick.focus = 'end'; renderDatePop(); });
  document.getElementById('dpStart').addEventListener('change', e => {
    const start = e.target.value;
    const end = formRange().end;
    if (isMilestoneForm()) setFormRange(start, start);
    else setFormRange(start, end && start && end < start ? '' : end);
    if (start) datePick.month = start.slice(0, 7);
    renderDatePop();
  });
  document.getElementById('dpEnd').addEventListener('change', e => {
    if (e.target.value) { pickDeadline(e.target.value); datePick.month = e.target.value.slice(0, 7); }
    else setFormRange(formRange().start, '');
    renderDatePop();
  });
  document.getElementById('btnDpRepeat').addEventListener('click', () => {
    closeDatePop();
    revealSection('recurrence');
  });
  document.addEventListener('mousedown', e => {
    if (pop.hidden || pop.contains(e.target) || document.getElementById('btnDates').contains(e.target)) return;
    closeDatePop();
  });
  document.addEventListener('scroll', e => { if (!pop.hidden && !pop.contains(e.target)) positionDatePop(); }, true);
  window.addEventListener('resize', closeDatePop);
}

/** Tâches dont « au planning » basculera avec celle-ci (même règle que planningChanges côté serveur). */
function planningCascade(task, value) {
  const others = value ? ancestorsOf(task).filter(a => !a.inPlanning) : descendantsOf(task.id).filter(d => d.inPlanning);
  return others;
}

async function saveTask() {
  if (!canEdit()) return;
  const input = readTaskForm();
  if (!input.title) { showToast(t('placeholder.title'), true); document.getElementById('inputTitle').focus(); return; }
  const parentId = document.getElementById('inputParent').value;
  const inPlanning = document.getElementById('inputInPlanning').checked;
  if (!currentTask) return createFromForm(input, parentId, inPlanning);

  const task = currentTask;
  const id = task.id;
  const code = currentCode;
  const where = space();
  const planningChanged = inPlanning !== !!task.inPlanning;
  if (planningChanged) {
    const others = planningCascade(task, inPlanning);
    if (others.length && !confirm(t(inPlanning ? 'planning.cascadeOn' : 'planning.cascadeOff', { list: others.map(o => '« ' + o.title + ' »').join(', ') }))) return;
  }
  const parentChanged = parentId !== (parentOf(task) ? task.parentId : '');
  const succUpdates = successorUpdates(id);
  // Enregistrement optimiste : la carte change tout de suite, le serveur suit en arrière-plan.
  closeTask();
  patchLocal(Object.assign({}, task, input, { parentId, inPlanning }));
  succUpdates.forEach(u => { const x = tree.byId.get(u.id); if (x) patchLocal(Object.assign({}, x, { dependencies: u.dependencies })); });
  render();
  const label = t('undo.edit', { title: input.title });
  beginUndo(label);
  try {
    await createMissingTags(input.tags);
    const res = unwrapUpdate(await runTracked(label, 'updateTask', code, id, input, where));
    if (parentChanged) await runTracked(label, 'moveTask', code, id, parentId, null, where);
    if (planningChanged) await runTracked(label, 'setInPlanning', code, id, inPlanning, where);
    let moved = res.rescheduled || 0;
    for (const u of succUpdates) moved += unwrapUpdate(await runTracked(label, 'updateTask', code, u.id, { dependencies: u.dependencies }, where)).rescheduled || 0;
    const step = endUndo();
    showToast(res.occurrences ? t('recurrence.saved', { n: res.occurrences }) : moved ? t('gantt.rescheduled', { count: moved })
      : res.notified ? t('task.notified', { list: res.notified.join(', ') }) : t('task.saved'), false, undoAction(step));
    reportUnsentMails(res);
  } catch (err) {
    // Ce qui a été écrit avant l'erreur reste annulable.
    endUndo();
    failure(err);
  }
  // Cumuls, occurrence suivante, cascade du planning : la vérité du serveur.
  if (code === currentCode) loadBoard(false);
}

async function createFromForm(input, parentId, inPlanning) {
  const btn = document.getElementById('btnSaveTask');
  if (btn.disabled) return;
  setBusy(btn, true);
  try {
    await createMissingTags(input.tags);
    if (document.getElementById('inputTemplateOnly').checked) {
      board.templates = await run('createTemplate', currentCode, Object.assign(input, { inPlanning }));
      closeTask();
      showToast(t('template.saved', { title: input.title, n: 1 }));
      return;
    }
    const tpl = pickedTemplate();
    if (tpl) {
      const n = await createFromPickedTemplate(tpl, input, parentId, inPlanning);
      closeTask();
      showToast(t('template.created', { title: input.title, n }));
      loadBoard(false);
      return;
    }
    const created = await run('createTask', currentCode, Object.assign(input, { parentId, inPlanning, origin: createContext.origin }), space());
    patchLocal(created);
    closeTask();
    render();
    if (!reportUnsentMails(created)) showToast(t('task.created'));
    loadBoard(false);
  } catch (err) {
    failure(err);
  } finally {
    setBusy(btn, false);
  }
}

/** Un tag saisi qui n'existe pas encore est ajouté aux tags du projet. */
async function createMissingTags(names) {
  for (const name of names) {
    if (!tagByName(name)) board.tags = await run('saveTag', currentCode, { name });
  }
}

async function deleteCurrentTask(keepGoogle) {
  if (!currentTask || !canEdit()) return;
  const n = descendantsOf(currentTask.id).length;
  const msg = keepGoogle ? t('task.removeConfirm', { title: currentTask.title })
    : n ? t('task.deleteConfirmBranch', { title: currentTask.title, n }) : t('task.deleteConfirm', { title: currentTask.title });
  if (!confirm(msg)) return;
  const id = currentTask.id;
  const title = currentTask.title;
  closeTask();
  const removed = new Set([id].concat(descendantsOf(id).map(d => d.id)));
  board.tasks = board.tasks.filter(x => !removed.has(x.id));
  tree = buildTree(board.tasks);
  render();
  try {
    const res = await run('deleteTask', currentCode, id, !!keepGoogle, space());
    // La corbeille ne garde que les cartes du projet, pas les modèles.
    const undo = space() !== 'templates' ? undoAction(pushUndoRestore(t('undo.delete', { title }), () => restoreFromTrash(id))) : null;
    if (keepGoogle) { showToast(t('task.removed'), false, undo); refreshRollups(); return; }
    const extra = [];
    if (res && res.googleTasksDeleted) extra.push(t('task.deletedGoogle', { n: res.googleTasksDeleted }));
    if (res && res.googleTasksLeft && res.googleTasksLeft.length) extra.push(t('task.leftGoogle', { n: res.googleTasksLeft.length }));
    showToast([t('task.deleted')].concat(extra).join(' '), false, undo);
    refreshRollups();
  } catch (err) {
    failure(err);
    loadBoard(false);
  }
}

// --- Corbeille (model/trash.ts) ---------------------------------------------------

/** Remet une carte supprimée (et les sous-tâches supprimées avec elle), puis recharge le tableau. */
async function restoreFromTrash(id) {
  const code = currentCode;
  try {
    const res = await run('restoreTask', code, id);
    if (code !== currentCode) return;
    const lines = [res.movedToRoot ? t('trash.movedToRoot') : t('task.restored')];
    if (res.unlinked) lines.push(t('trash.unlinked', { n: res.unlinked }));
    showToast(lines.join(' '));
    await loadBoard(false);
    if (document.getElementById('trashModal').classList.contains('active')) loadTrash();
  } catch (err) {
    failure(err);
  }
}

function openTrash() {
  document.getElementById('userMenu').classList.remove('open');
  document.getElementById('trashModal').classList.add('active');
  loadTrash();
}

function closeTrash() {
  document.getElementById('trashModal').classList.remove('active');
}

function loadTrash() {
  const body = document.getElementById('trashBody');
  const code = currentCode;
  body.innerHTML = `<div class="inbox-empty">${escapeHtml(t('trash.loading'))}</div>`;
  run('listTrash', code).then(entries => {
    if (code !== currentCode) return;
    if (!entries.length) { body.innerHTML = `<div class="inbox-empty">${escapeHtml(t('trash.empty'))}</div>`; return; }
    body.innerHTML = entries.map(e => {
      const where = e.parentTitle ? t('trash.under', { title: e.parentTitle }) : t('trash.root');
      const meta = [where];
      if (e.subtasks) meta.push(t('trash.subtasks', { n: e.subtasks }));
      meta.push(t('trash.by', { name: personName(e.deletedBy, true), when: formatWhen(e.deletedAt) }));
      return `<div class="inbox-item trash-item">
        <div><div class="inbox-title">${escapeHtml(e.title)}</div><div class="inbox-meta">${escapeHtml(meta.join(' · '))}</div></div>
        <div class="inbox-actions"><button type="button" class="btn-secondary" data-restore="${escapeHtml(e.id)}">${escapeHtml(t('trash.restore'))}</button></div>
      </div>`;
    }).join('');
  }, err => { body.innerHTML = `<div class="inbox-empty error">${escapeHtml(err.message || String(err))}</div>`; });
}

function wireTrash() {
  document.getElementById('trashButton').addEventListener('click', openTrash);
  document.getElementById('btnCloseTrash').addEventListener('click', closeTrash);
  document.getElementById('trashModal').addEventListener('mousedown', e => { if (e.target.id === 'trashModal') closeTrash(); });
  document.getElementById('trashBody').addEventListener('click', e => {
    const btn = e.target.closest('[data-restore]');
    if (!btn) return;
    btn.disabled = true;
    restoreFromTrash(btn.dataset.restore);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && document.getElementById('trashModal').classList.contains('active')) closeTrash();
  });
}

// --- Activité -------------------------------------------------------------------

function loadActivity(taskId, quiet) {
  const list = document.getElementById('activityList');
  if (!quiet) {
    activityItems = [];
    renderActivityTabs();
    list.innerHTML = `<li class="activity-empty">${escapeHtml(t('activity.loading'))}</li>`;
  }
  run('listActivity', currentCode, taskId).then(items => {
    if (!currentTask || currentTask.id !== taskId) return;
    activityItems = items;
    renderActivity();
  }, err => { list.innerHTML = `<li class="activity-empty error">${escapeHtml(err.message || String(err))}</li>`; });
}

/** Nom affiché d'un auteur ; « Toi » pour soi, sauf pour les initiales (`real`). */
function personName(email, real) {
  if (!email) return '?';
  if (email === me && !real) return currentLang === 'fr' ? 'Toi' : 'You';
  for (const [name, mail] of ownerEmails) if (mail === email) return name;
  return email.split('@')[0].replace(/[._-]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

function formatWhen(iso) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso || '';
  return d.toLocaleString(currentLang === 'fr' ? 'fr-FR' : 'en-US', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function changeValue(field, value) {
  if (value === '' || value === undefined || value === null) return '∅';
  if (field === 'state') return t('state.' + value);
  if (field === 'oui' || value === 'oui') return currentLang === 'fr' ? 'oui' : 'yes';
  if (value === 'non') return currentLang === 'fr' ? 'non' : 'no';
  if (field === 'parentId') { const p = tree.byId.get(value); return p ? p.title : value; }
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return formatDate(value);
  return value;
}

function changeText(item) {
  if (item.field === 'created') return t('activity.created');
  if (item.field === 'deleted') return t('activity.deleted');
  if (item.field === 'restored') return t('activity.restored');
  if (item.field === 'imported') return t('activity.imported', { source: item.after });
  if (item.field === 'gtaskLinked') return t('activity.gtaskLinked', { title: item.after });
  if (item.field === 'watchersNotified') return t('activity.watchersNotified', { list: item.after });
  const field = String(item.field).indexOf('cf:') === 0 ? t('field.custom', { name: item.field.slice(3) }) : t('field.' + item.field);
  if (!item.before) return t('activity.set', { field, after: changeValue(item.field, item.after) });
  if (!item.after) return t('activity.cleared', { field });
  return t('activity.changed', { field, before: changeValue(item.field, item.before), after: changeValue(item.field, item.after) });
}

/** Onglet du panneau Activité : commentaires (par défaut), changements automatiques, ou les deux. */
function activityFeed() {
  return ['comments', 'changes', 'all'].indexOf(prefs.activityFeed) >= 0 ? prefs.activityFeed : 'comments';
}

function setActivityFeed(feed) {
  if (prefs.activityFeed === feed) return;
  prefs.activityFeed = feed;
  savePrefs();
  renderActivity();
}

function renderActivityTabs() {
  const feed = activityFeed();
  const comments = activityItems.filter(i => i.kind === 'comment').length;
  const counts = { comments, changes: activityItems.length - comments };
  document.querySelectorAll('#activityTabs [data-feed]').forEach(btn => {
    const on = btn.dataset.feed === feed;
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-selected', on ? 'true' : 'false');
    const count = btn.querySelector('.activity-tab-count');
    if (count) count.textContent = counts[btn.dataset.feed] ? String(counts[btn.dataset.feed]) : '';
  });
}

function renderActivity() {
  const list = document.getElementById('activityList');
  renderActivityTabs();
  const feed = activityFeed();
  const shown = activityItems.filter(i => feed === 'all' || (feed === 'comments') === (i.kind === 'comment'));
  if (!shown.length) {
    const empty = !activityItems.length ? 'activity.empty' : feed === 'comments' ? 'activity.noComments' : 'activity.noChanges';
    list.innerHTML = `<li class="activity-empty">${escapeHtml(t(empty))}</li>`;
    return;
  }
  list.innerHTML = shown.map(item => {
    const who = `<span class="activity-avatar" title="${escapeHtml(item.by)}">${escapeHtml(initials(personName(item.by, true)))}</span>`;
    const head = `<span class="activity-who">${escapeHtml(personName(item.by))}</span> <span class="activity-when">${escapeHtml(formatWhen(item.at))}</span>`;
    if (item.kind === 'comment') {
      const mine = item.by === me && canEdit();
      return `<li class="activity-comment" data-id="${escapeHtml(item.id)}">${who}<div class="activity-body">
        <div class="activity-head">${head}${item.edited ? ` <span class="activity-when">${escapeHtml(t('activity.edited'))}</span>` : ''}</div>
        <div class="comment-text">${linkify(item.text)}</div>
        ${mine ? `<div class="comment-acts"><button type="button" class="link-btn" data-act="edit">${escapeHtml(t('activity.edit'))}</button> · <button type="button" class="link-btn" data-act="delete">${escapeHtml(t('activity.delete'))}</button></div>` : ''}
      </div></li>`;
    }
    return `<li class="activity-change">${who}<div class="activity-body"><span class="activity-who">${escapeHtml(personName(item.by))}</span> ${escapeHtml(changeText(item))} <span class="activity-when">${escapeHtml(formatWhen(item.at))}</span></div></li>`;
  }).join('');
  list.querySelectorAll('.activity-comment [data-act]').forEach(btn => btn.addEventListener('click', () => {
    const li = btn.closest('li');
    if (btn.dataset.act === 'delete') deleteComment(li.dataset.id);
    else startEditComment(li);
  }));
}

/** Texte d'un commentaire : échappé, liens http(s) cliquables, retours à la ligne gardés. */
function linkify(text) {
  return escapeHtml(text).replace(/https?:\/\/[^\s<]+/g, u => `<a href="${u}" target="_blank" rel="noopener">${u}</a>`).replace(/\n/g, '<br>');
}

function addComment() {
  const box = document.getElementById('inputComment');
  const text = box.value.trim();
  if (!text || !currentTask) return;
  const btn = document.getElementById('btnAddComment');
  if (btn.disabled) return; // Ctrl+Entrée passe outre le bouton désactivé
  setBusy(btn, true);
  run('addComment', currentCode, currentTask.id, text, space()).then(item => {
    box.value = '';
    setBusy(btn, false);
    activityItems.unshift(item);
    // Un commentaire envoyé depuis l'onglet des changements : on montre où il est allé.
    if (activityFeed() === 'changes') setActivityFeed('comments');
    else renderActivity();
  }, err => { setBusy(btn, false); failure(err); });
}

function startEditComment(li) {
  const item = activityItems.find(i => i.id === li.dataset.id);
  if (!item) return;
  const body = li.querySelector('.comment-text');
  body.innerHTML = `<textarea rows="3" class="comment-edit">${escapeHtml(item.text)}</textarea>
    <div class="comment-acts"><button type="button" class="btn-primary btn-sm" data-act="save">${escapeHtml(t('action.save'))}</button>
    <button type="button" class="btn-secondary btn-sm" data-act="cancel">${escapeHtml(t('action.cancel'))}</button></div>`;
  li.querySelector('.activity-body > .comment-acts') && (li.querySelector('.activity-body > .comment-acts').hidden = true);
  const area = body.querySelector('textarea');
  area.focus();
  body.querySelector('[data-act=cancel]').addEventListener('click', renderActivity);
  body.querySelector('[data-act=save]').addEventListener('click', e => {
    const text = area.value.trim();
    if (!text) return;
    const btn = e.currentTarget;
    setBusy(btn, true);
    run('editComment', currentCode, item.id, text).then(updated => {
      Object.assign(item, updated);
      renderActivity();
    }, err => { setBusy(btn, false); failure(err); });
  });
}

function deleteComment(id) {
  if (!confirm(t('activity.deleteConfirm'))) return;
  run('deleteComment', currentCode, id).then(() => {
    activityItems = activityItems.filter(i => i.id !== id);
    renderActivity();
  }, failure);
}

