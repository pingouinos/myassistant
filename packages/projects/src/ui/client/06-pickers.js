// --- Pickers (repris du backlog) ------------------------------------------------

const pickers = {
  inputOwner: { containerId: 'inputOwnerPicker', multiple: true, allowNew: true, options: ownerOptions, placeholder: 'placeholder.owner',
    onQuery: searchOwners, suggest: ownerSuggestionNames, renderOption: ownerOptionHtml, chipHtml: ownerChipHtml, status: ownerStatusHtml,
    onChange: () => renderEffort() },
  inputWatchers: { containerId: 'inputWatchersPicker', multiple: true, allowNew: false, options: ownerOptions, placeholder: 'placeholder.watchers',
    onQuery: searchOwners, suggest: id => ownerSuggestionNames(id).filter(n => ownerEmails.get(n)), renderOption: ownerOptionHtml, chipHtml: ownerChipHtml,
    status: ownerStatusHtml, onChange: renderFollowButton },
  inputTags: { containerId: 'inputTagsPicker', multiple: true, allowNew: true, options: tagOptions, placeholder: 'picker.searchTag',
    renderOption: n => tagChip(n, 'chip-sm'), chipHtml: tagPickerChip },
  inputType: { containerId: 'inputTypePicker', multiple: true, allowNew: true, options: typeOptions, placeholder: 'picker.searchType' }
};

const PICKER_MAX_SUGGESTIONS = 12;

function setPicker(id, values) {
  const state = pickers[id];
  state.selected = (values || []).filter(Boolean);
  state.query = '';
  state.active = 0;
  state.open = false;
  state.disabled = false;
  const box = document.getElementById(state.containerId);
  box.innerHTML = `
    <div class="tag-input">
      <span class="tag-selected"></span>
      <input type="text" class="tag-typed" autocomplete="off" placeholder="${escapeHtml(t(state.placeholder || 'picker.search'))}">
    </div>
    <div class="tag-suggest" role="listbox"></div>`;
  const input = box.querySelector('.tag-typed');
  input.addEventListener('input', () => {
    state.query = input.value;
    state.active = 0;
    state.open = true;
    if (state.onQuery) state.onQuery(id);
    renderPicker(id);
  });
  input.addEventListener('focus', () => { state.open = true; renderPicker(id); });
  // Un clic dans la liste (mousedown) passe avant la perte de focus : on referme après.
  input.addEventListener('blur', () => setTimeout(() => { state.open = false; renderPicker(id); }, 150));
  input.addEventListener('keydown', e => onPickerKey(id, e));
  box.querySelector('.tag-input').addEventListener('click', e => {
    const remove = e.target.closest('.chip-remove');
    if (remove && !state.disabled) { togglePickerValue(id, remove.getAttribute('data-name')); return; }
    if (!state.disabled) input.focus();
  });
  box.querySelector('.tag-suggest').addEventListener('mousedown', e => {
    const item = e.target.closest('.tag-option');
    if (!item) return;
    e.preventDefault();
    choosePickerValue(id, item.getAttribute('data-name'));
  });
  renderPicker(id);
}

function pickerSuggestions(id) {
  const state = pickers[id];
  if (state.suggest) return state.suggest(id).filter(n => state.selected.indexOf(n) === -1).slice(0, PICKER_MAX_SUGGESTIONS);
  const needle = (state.query || '').trim().toLowerCase();
  return state.options()
    .filter(n => state.selected.indexOf(n) === -1)
    .filter(n => !needle || n.toLowerCase().indexOf(needle) !== -1)
    .sort((a, b) => (needle && a.toLowerCase().indexOf(needle) === 0 ? 0 : 1) - (needle && b.toLowerCase().indexOf(needle) === 0 ? 0 : 1))
    .slice(0, PICKER_MAX_SUGGESTIONS);
}

function onPickerKey(id, e) {
  const state = pickers[id];
  const suggestions = pickerSuggestions(id);
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    if (!suggestions.length) return;
    state.open = true;
    state.active = (state.active + (e.key === 'ArrowDown' ? 1 : -1) + suggestions.length) % suggestions.length;
    renderPicker(id);
  } else if (e.key === 'Enter') {
    e.preventDefault();
    if (state.open && suggestions[state.active]) choosePickerValue(id, suggestions[state.active]);
    else if (state.allowNew && e.target.value.trim()) choosePickerValue(id, e.target.value.trim());
  } else if (e.key === 'Escape') {
    e.stopPropagation();
    state.open = false;
    renderPicker(id);
  } else if (e.key === 'Backspace' && !e.target.value && state.selected.length) {
    state.selected.pop();
    renderPicker(id);
  }
}

function choosePickerValue(id, name) {
  const state = pickers[id];
  name = String(name).replace(/^@+/, '').trim();
  if (!name) return;
  const known = state.options().find(n => n.toLowerCase() === name.toLowerCase());
  if (known) name = known;
  if (state.selected.indexOf(name) === -1) state.selected.push(name);
  state.query = '';
  state.active = 0;
  state.open = true;
  document.getElementById(state.containerId).querySelector('.tag-typed').value = '';
  renderPicker(id);
}

function togglePickerValue(id, name) {
  const state = pickers[id];
  const i = state.selected.indexOf(name);
  if (i !== -1) state.selected.splice(i, 1);
  else choosePickerValue(id, name);
  renderPicker(id);
}

function setPickerDisabled(id, disabled) {
  const state = pickers[id];
  state.disabled = disabled;
  const box = document.getElementById(state.containerId);
  box.classList.toggle('disabled', disabled);
  box.querySelector('.tag-typed').disabled = disabled;
  renderPicker(id);
}

function renderPicker(id) {
  const state = pickers[id];
  const box = document.getElementById(state.containerId);
  box.querySelector('.tag-selected').innerHTML = state.selected.map(n => state.chipHtml
    ? state.chipHtml(n, state.disabled)
    : `<span class="chip">${escapeHtml(n)}${state.disabled ? '' : `<button type="button" class="chip-remove" data-name="${escapeHtml(n)}" aria-label="×">×</button>`}</span>`).join('');
  const suggest = box.querySelector('.tag-suggest');
  const suggestions = pickerSuggestions(id);
  const status = state.status ? state.status(id) : '';
  if (state.open && !state.disabled && (suggestions.length || status)) {
    suggest.innerHTML = suggestions.map((n, i) => `<div class="tag-option${i === state.active ? ' active' : ''}" role="option" data-name="${escapeHtml(n)}">` +
      (state.renderOption ? state.renderOption(n) : escapeHtml(n)) + '</div>').join('') + status;
    suggest.style.display = 'block';
  } else {
    suggest.innerHTML = '';
    suggest.style.display = 'none';
  }
  if (state.onChange) state.onChange(id);
}

function setSelectValue(id, value, fallback) {
  const select = document.getElementById(id);
  select.querySelectorAll('option.legacy').forEach(o => o.remove());
  const wanted = String(value || '').trim();
  if (!wanted) { select.value = fallback; return; }
  const needle = wanted.toLowerCase();
  const match = [...select.options].find(o => o.value.toLowerCase() === needle || o.textContent.trim().toLowerCase() === needle);
  if (match) { select.value = match.value; return; }
  const extra = document.createElement('option');
  extra.className = 'legacy';
  extra.value = wanted;
  extra.textContent = wanted;
  select.appendChild(extra);
  select.value = wanted;
}

function splitTypes(value) {
  return String(value || '').split(',').map(v => v.trim()).filter(Boolean);
}

function typeOptions() {
  const seen = new Map();
  CHOICE_DEFAULTS.type.concat(board ? board.tasks.flatMap(x => splitTypes(x.type)) : []).forEach(v => {
    if (!seen.has(v.toLowerCase())) seen.set(v.toLowerCase(), v);
  });
  return [...seen.values()];
}

// --- Tags -----------------------------------------------------------------------

function tagOptions() {
  return board ? board.tags.map(x => x.name) : [];
}

/** Texte noir ou blanc selon la couleur de fond. */
function contrastText(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return '#1f2937';
  const n = parseInt(m[1], 16);
  const lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum > 0.6 ? '#1f2937' : '#ffffff';
}

function tagStyle(name) {
  const tag = tagByName(name);
  return tag && tag.color ? `background:${tag.color};color:${contrastText(tag.color)};border-color:${tag.color};` : '';
}

function tagChip(name, extraClass) {
  return `<span class="chip ${extraClass || ''}" style="${escapeHtml(tagStyle(name))}">${escapeHtml(name)}</span>`;
}

function tagPickerChip(name, disabled) {
  return `<span class="chip" style="${escapeHtml(tagStyle(name))}">${escapeHtml(name)}` +
    (disabled ? '' : `<button type="button" class="chip-remove" data-name="${escapeHtml(name)}" aria-label="×">×</button>`) + '</span>';
}

// --- Porteurs (annuaire Google Workspace) ---------------------------------------

const ownerEmails = new Map();
const ownerSearch = { query: '', people: [], error: '', loading: false, timer: null, seq: 0 };

function ownerOptions() {
  const seen = new Set();
  const names = [];
  (board ? board.tasks : []).forEach(x => (x.owners || []).concat(x.watchers || []).forEach(p => {
    if (!seen.has(p.name.toLowerCase())) { seen.add(p.name.toLowerCase()); names.push(p.name); }
  }));
  return names;
}

function ownerSuggestionNames(id) {
  const needle = String(pickers[id].query || '').replace(/^@+/, '').trim().toLowerCase();
  if (!needle) return [];
  const names = ownerSearch.people.map(p => p.name);
  ownerOptions().forEach(n => {
    if (n.toLowerCase().indexOf(needle) !== -1 && !names.some(m => m.toLowerCase() === n.toLowerCase())) names.push(n);
  });
  return names;
}

function searchOwners(id) {
  const query = String(pickers[id].query || '').replace(/^@+/, '').trim();
  clearTimeout(ownerSearch.timer);
  const seq = ++ownerSearch.seq;
  ownerSearch.people = [];
  ownerSearch.error = '';
  ownerSearch.loading = query.length >= 2;
  if (!ownerSearch.loading) return;
  ownerSearch.timer = setTimeout(() => {
    run('searchPeople', query).then(res => {
      if (seq !== ownerSearch.seq) return;
      ownerSearch.loading = false;
      ownerSearch.people = (res && res.people) || [];
      ownerSearch.error = (res && res.error) || '';
      ownerSearch.people.forEach(p => { if (p.email) ownerEmails.set(p.name, p.email); });
      renderPicker(id);
    }, err => {
      if (seq !== ownerSearch.seq) return;
      ownerSearch.loading = false;
      ownerSearch.error = err.message;
      renderPicker(id);
    });
  }, 250);
}

function ownerOptionHtml(name) {
  const email = ownerEmails.get(name);
  return `<span class="owner-name">${escapeHtml(name)}</span>${email ? `<span class="owner-email">${escapeHtml(email)}</span>` : ''}`;
}

function ownerChipHtml(name, disabled) {
  const email = ownerEmails.get(name);
  return `<span class="chip person-chip${email ? '' : ' no-email'}" title="${escapeHtml(email || t('owner.noEmail'))}">` +
    `<span class="person-avatar">${escapeHtml(name.charAt(0).toUpperCase())}</span>${escapeHtml(name)}` +
    (disabled ? '' : `<button type="button" class="chip-remove" data-name="${escapeHtml(name)}" aria-label="×">×</button>`) + '</span>';
}

function ownerStatusHtml(id) {
  const query = String(pickers[id].query || '').replace(/^@+/, '').trim();
  if (query.length < 2) return '';
  if (ownerSearch.loading) return `<div class="tag-empty">${escapeHtml(t('owner.searching'))}</div>`;
  if (ownerSearch.error) return `<div class="tag-empty error">${escapeHtml(ownerSearch.error)}</div>`;
  if (!ownerSuggestionNames(id).length) return `<div class="tag-empty">${escapeHtml(t('owner.noMatch'))}</div>`;
  return '';
}

function selectedOwners() {
  return pickers.inputOwner.selected.map(name => ({ name, email: ownerEmails.get(name) || '' }));
}

/** Observateurs choisis : seules les personnes avec une adresse peuvent être prévenues. */
function selectedWatchers() {
  return pickers.inputWatchers.selected.map(name => ({ name, email: ownerEmails.get(name) || '' })).filter(p => p.email);
}

/** Nom de la personne connectée dans le sélecteur (celui de l'annuaire s'il est déjà connu). */
function myPersonName() {
  for (const [name, mail] of ownerEmails) if (String(mail).toLowerCase() === String(me).toLowerCase()) return name;
  const shown = document.getElementById('userMenuName').textContent.trim();
  const name = shown || me;
  ownerEmails.set(name, me);
  return name;
}

function renderFollowButton() {
  const btn = document.getElementById('btnFollow');
  const state = pickers.inputWatchers;
  btn.hidden = !me || state.disabled;
  const mine = state.selected.some(n => String(ownerEmails.get(n) || '').toLowerCase() === String(me).toLowerCase());
  btn.textContent = t(mine ? 'watch.unfollow' : 'watch.follow');
  btn.classList.toggle('active', mine);
}

function toggleFollow() {
  const state = pickers.inputWatchers;
  const mine = n => String(ownerEmails.get(n) || '').toLowerCase() === String(me).toLowerCase();
  if (state.selected.some(mine)) state.selected = state.selected.filter(n => !mine(n));
  else state.selected.push(myPersonName());
  renderPicker('inputWatchers');
}

function ownerAvatars(task) {
  return (task.owners || []).map(p => `<span class="member${p.email ? '' : ' no-email'}" title="${escapeHtml(p.name + (p.email ? ' · ' + p.email : ''))}">${escapeHtml(initials(p.name))}</span>`).join('');
}

function initials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  return ((parts[0] || '').charAt(0) + (parts.length > 1 ? parts[parts.length - 1].charAt(0) : '')).toUpperCase();
}

/** Pastille de l'utilisateur connecté : photo Google, sinon initiales. */
function showUserBadge(user) {
  const badge = document.getElementById('userBadge');
  if (!badge || !user || !user.email) return;
  const name = user.name && user.name !== user.email ? user.name : user.email.split('@')[0].replace(/[._-]+/g, ' ');
  badge.title = user.name && user.name !== user.email ? user.name + ' · ' + user.email : user.email;
  // En-tête du menu : avatar, nom, puis e-mail en dessous.
  const avatar = document.getElementById('userMenuAvatar');
  document.getElementById('userMenuName').textContent = name;
  document.getElementById('userMenuEmail').textContent = user.email;
  badge.textContent = initials(name);
  avatar.textContent = badge.textContent;
  if (user.photoUrl) {
    const img = document.createElement('img');
    img.alt = '';
    img.referrerPolicy = 'no-referrer';
    img.onload = () => {
      badge.textContent = '';
      badge.appendChild(img);
      avatar.textContent = '';
      avatar.appendChild(img.cloneNode());
    };
    img.src = user.photoUrl;
  }
  badge.hidden = false;
}

// --- Menu utilisateur, synchro Google Tasks (propre à chacun) ------------------

function wireUserMenu() {
  const menu = document.getElementById('userMenu');
  document.getElementById('userBadge').addEventListener('click', e => {
    e.stopPropagation();
    const open = !menu.classList.contains('open');
    menu.classList.toggle('open', open);
    // Corbeille : pour qui peut modifier le projet ouvert, hors espace des modèles.
    document.getElementById('trashButton').hidden = !(canEdit() && space() !== 'templates');
    if (open && !document.getElementById('autoSyncRow').hidden) run('getTasksAutoSync').then(on => { document.getElementById('inputAutoSync').checked = !!on; }, () => undefined);
  });
  menu.addEventListener('click', e => e.stopPropagation());
  document.addEventListener('click', () => menu.classList.remove('open'));
  document.getElementById('inboxButton').addEventListener('click', openInbox);
  document.getElementById('btnCloseInbox').addEventListener('click', closeInbox);
  document.getElementById('inboxModal').addEventListener('mousedown', e => { if (e.target.id === 'inboxModal') closeInbox(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && document.getElementById('inboxModal').classList.contains('active')) closeInbox();
  });
  document.getElementById('inputAutoSync').addEventListener('change', e => {
    const box = e.target;
    box.disabled = true;
    run('setTasksAutoSync', box.checked).then(on => {
      box.disabled = false;
      box.checked = !!on;
      showToast(t(on ? 'gtasks.autoOn' : 'gtasks.autoOff'));
    }, err => { box.disabled = false; box.checked = !box.checked; failure(err); });
  });
}

/** Synchronise, puis montre ce qui vient d'arriver : importées d'office (à retirer si besoin) et « À trier ». */
function syncTasks() {
  const button = document.getElementById('btnImport');
  const label = document.getElementById('importLabel');
  if (button.disabled) return;
  const busy = on => {
    setBusy(button, on);
    label.textContent = t(on ? 'gtasks.syncing' : 'import.button');
  };
  busy(true);
  document.getElementById('userMenu').classList.remove('open');
  run('syncGoogleTasks').then(res => {
    busy(false);
    const lines = [t('gtasks.done', {
      created: res.created,
      closed: res.closedInApp + res.closedInGoogle,
      reopened: res.reopenedInApp + res.reopenedInGoogle
    })];
    if (res.pushed) lines.push(t('gtasks.pushed', { count: res.pushed }));
    if (res.inbox) lines.push(t('gtasks.inbox', { count: res.inbox }));
    if (res.ambiguousLists.length) lines.push(t('gtasks.ambiguous', { list: res.ambiguousLists.join(', ') }));
    lines.push.apply(lines, res.errors);
    inbox = res.inboxDetail;
    imported = res.imported || [];
    setInboxCount(inbox.tasks.length);
    if (currentCode) loadBoard(false);
    if (imported.length || inbox.tasks.length) showInbox(lines.join(' '));
    else showToast(lines.join(' '));
  }, err => {
    busy(false);
    failure(err);
  });
}

// --- « À trier » : tâches Google qu'aucun projet ne connaît encore ------------------

let inbox = null;
/** Tâches importées d'office par la dernière synchro : on peut les retirer aussitôt. */
let imported = [];

function setInboxCount(count) {
  document.getElementById('inboxCount').textContent = count || '';
  document.getElementById('inboxButton').hidden = !count;
}

/** Compte au chargement, en arrière-plan : la lecture de toutes les listes Google prend quelques secondes. */
function refreshInboxCount() {
  run('listInbox').then(res => { inbox = res; setInboxCount(res.tasks.length); }, () => undefined);
}

function openInbox() {
  imported = [];
  document.getElementById('inboxModal').classList.add('active');
  document.getElementById('inboxSummary').hidden = true;
  document.getElementById('importedSection').hidden = true;
  const body = document.getElementById('inboxBody');
  body.innerHTML = `<div class="inbox-empty">${escapeHtml(t('inbox.loading'))}</div>`;
  run('listInbox').then(res => {
    inbox = res;
    setInboxCount(res.tasks.length);
    renderInbox();
    if (res.errors.length) showToast(res.errors.join(' '), true);
  }, err => { closeInbox(); failure(err); });
}

/** Après une synchro : le résumé, les tâches importées d'office, puis « À trier », sans relire les listes. */
function showInbox(summary) {
  document.getElementById('inboxModal').classList.add('active');
  const box = document.getElementById('inboxSummary');
  box.textContent = summary || '';
  box.hidden = !summary;
  renderImported();
  renderInbox();
}

function renderImported() {
  const section = document.getElementById('importedSection');
  section.hidden = !imported.length;
  const body = document.getElementById('importedBody');
  body.innerHTML = imported.map((task, i) => `<div class="inbox-item" data-index="${i}">
      <div><div class="inbox-title">${escapeHtml(task.title)}</div><div class="inbox-meta">${escapeHtml(task.projectName)}</div></div>
      <div class="inbox-actions">
        <button type="button" class="btn-secondary imported-remove" title="${escapeHtml(t('action.removeFromProjectTitle'))}">${escapeHtml(t('inbox.dismiss'))}</button>
      </div>
    </div>`).join('');
  body.querySelectorAll('.inbox-item').forEach(row => {
    const task = imported[Number(row.dataset.index)];
    row.querySelector('.imported-remove').addEventListener('click', e => {
      const btn = e.currentTarget;
      setBusy(btn, true);
      run('deleteTask', task.code, task.id, true).then(() => {
        imported = imported.filter(x => x !== task);
        renderImported();
        if (task.code === currentCode) loadBoard(false);
        // Retirée de ce projet, elle revient dans « À trier » pour être rangée ailleurs.
        run('listInbox').then(res => { inbox = res; setInboxCount(res.tasks.length); renderInbox(); }, () => undefined);
      }, err => { setBusy(btn, false); failure(err); });
    });
  });
}

