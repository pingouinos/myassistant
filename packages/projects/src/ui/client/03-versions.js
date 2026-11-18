// --- Versions et historique du planning (D-027) -------------------------------------
//
// Panneau à droite du Gantt (ProjectsGantt.side()) : un graphe vertical, le
// planning actuel en tête (pastille creuse, comme un espace de travail
// modifiable), les versions figées dessous (pastilles pleines), la plus récente
// en haut. Un clic ouvre une entrée ; « Comparer » (ou le clic droit) compare
// deux entrées : la Base en bleu, la Cible en rouge.

/** Identifiant du planning actuel dans le panneau (une version a un id `V<n>`). */
const CURRENT_ID = '~current';
/** Version comparée dans le Gantt (Base, barres bleues) : { code, id, detail } ; null sans comparaison. */
let comparedVersion = null;
/** Version affichée dans le Gantt à la place du planning courant : { code, detail } ; null = planning courant. */
let viewedVersion = null;
let versionsList = [];
/** Versions déjà lues, par projet puis par id. */
let versionCache = {};
/** État du panneau, gardé quand le Gantt est remonté. */
let vh = { open: false, loading: false, freezeOpen: false, picking: false, picks: [], showAll: false, expanded: {}, changes: {}, tab: 'diff', facts: null };

function vhSide() {
  return window.ProjectsGantt && ganttMounted ? window.ProjectsGantt.side() : null;
}

function openVersions() {
  if (vh.open) { closeVersions(); return; }
  vh.open = true;
  vh.expanded = {};
  vh.changes = {};
  vh.picking = false;
  vh.picks = [];
  vh.loading = true;
  renderVersionsPanel();
  const code = currentCode;
  run('listVersions', code).then(list => {
    if (code !== currentCode) return;
    versionsList = list || [];
    vh.loading = false;
    renderVersionsPanel();
  }, err => { vh.loading = false; renderVersionsPanel(); failure(err); });
}

function closeVersions() {
  vh.open = false;
  vh.picking = false;
  vh.picks = [];
  const side = vhSide();
  if (side) { side.hidden = true; side.innerHTML = ''; }
}

function shortIsoDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
  return m ? m[3] + '/' + m[2] + '/' + m[1] : '';
}

function shortIsoDateTime(iso) {
  const m = /T(\d{2}):(\d{2})/.exec(iso || '');
  return shortIsoDate(iso) + (m ? ' ' + m[1] + ':' + m[2] : '');
}

/** Ce que montre le Gantt : une version, ou le planning actuel. */
function displayedId() {
  return viewedVersion && viewedVersion.code === currentCode ? viewedVersion.detail.version.id : CURRENT_ID;
}

function comparedId() {
  return comparedVersion && comparedVersion.code === currentCode ? comparedVersion.id : '';
}

function entryName(id) {
  if (id === CURRENT_ID) return t('versions.current');
  const v = versionsList.find(x => x.id === id);
  return v ? v.name : id;
}

/** Le planning actuel vu comme une version (comparable dans les deux sens). */
function currentDetail() {
  return {
    version: { id: CURRENT_ID, name: t('versions.current'), parentId: '', frozenAt: '', frozenBy: '', note: '', taskCount: 0 },
    tasks: window.ProjectsGanttMap.baselineFromBoard(board)
  };
}

/** Détail d'une entrée du panneau, lu une fois par version. */
function versionDetail(id) {
  if (id === CURRENT_ID) return Promise.resolve(currentDetail());
  const code = currentCode;
  const cache = versionCache[code] = versionCache[code] || {};
  if (cache[id]) return Promise.resolve(cache[id]);
  return run('getVersion', code, id).then(d => { cache[id] = d; return d; });
}

/** Entrée précédente (plus ancienne) dans le graphe : la base de « Voir les changements ». */
function previousEntry(id) {
  if (id === CURRENT_ID) return versionsList.length ? versionsList[versionsList.length - 1].id : '';
  const i = versionsList.findIndex(v => v.id === id);
  return i > 0 ? versionsList[i - 1].id : '';
}

/** Différences de `target` par rapport à `base` (détails de version), dans l'ordre du Gantt de la Cible. */
function diffEntries(base, target, all) {
  const M = window.ProjectsGanttMap;
  const shown = target.version.id === CURRENT_ID ? board : M.versionBoard(target, board);
  return M.compareEntries(M.mapBoard(shown).rows, base.tasks, all);
}

const DIFF_ICONS = { changed: '≠', base: '<', target: '>', same: '' };

function diffLine(e, compact) {
  const dates = (s, en) => s ? (en && en !== s ? shortIsoDate(s) + ' → ' + shortIsoDate(en) : shortIsoDate(s)) : '—';
  const shift = e.kind === 'changed' && e.endShift ? `<span class="vh-shift ${e.endShift > 0 ? 'late' : 'early'}">${e.endShift > 0 ? '+' : '−'}${Math.abs(e.endShift)} ${escapeHtml(t('versions.days'))}</span>` : '';
  const icon = `<span class="vh-diff-icon ${e.kind}" title="${escapeHtml(t('versions.diff.' + e.kind))}">${DIFF_ICONS[e.kind]}</span>` +
    (e.reparented ? `<span class="vh-diff-icon moved" title="${escapeHtml(t('versions.diff.moved'))}">⇅</span>` : '');
  const detail = compact ? '' : `<div class="vh-diff-dates"><span class="vh-base-txt">${escapeHtml(dates(e.baseStart, e.baseEnd))}</span><span class="vh-target-txt">${escapeHtml(dates(e.start, e.end))}</span></div>`;
  return `<div class="vh-diff ${e.kind}" data-vh-task="${escapeHtml(e.id)}">
      <div class="vh-diff-icons">${icon}</div>
      <div class="vh-diff-main"><div class="vh-diff-title">${escapeHtml(e.title)} ${shift}</div>${detail}</div>
    </div>`;
}

function summaryText(s) {
  return t('versions.summary', {
    shift: (s.endShift > 0 ? '+' : s.endShift < 0 ? '−' : '±') + Math.abs(s.endShift),
    slipped: s.slipped, added: s.added, removed: s.removed
  });
}

function renderVersionsPanel() {
  const side = vhSide();
  if (!side) return;
  if (!vh.open) { side.hidden = true; return; }
  side.hidden = false;
  const shownId = displayedId();
  const baseId = comparedId();
  const targetId = baseId ? shownId : '';
  const entries = [{ id: CURRENT_ID, current: true }].concat(versionsList.slice().reverse().map(v => ({ id: v.id, v })));
  const rows = entries.map((e, i) => {
    const v = e.v;
    const classes = ['vh-row'];
    if (e.id === shownId) classes.push('active');
    if (vh.picking && vh.picks[0] === e.id) classes.push('base');
    else if (!vh.picking && e.id === baseId) classes.push('base');
    if (!vh.picking && e.id === targetId) classes.push('target');
    if (i === 0) classes.push('first');
    if (i === entries.length - 1) classes.push('last');
    const name = e.current ? t('versions.current') : v.name;
    const by = e.current ? '' : (v.frozenBy || '').split('@')[0];
    const when = e.current ? t('versions.currentMeta') : shortIsoDateTime(v.frozenAt);
    const role = classes.includes('base') ? `<span class="vh-chip base">${escapeHtml(t('versions.base'))}</span>` :
      classes.includes('target') ? `<span class="vh-chip target">${escapeHtml(t('versions.target'))}</span>` : '';
    const prev = previousEntry(e.id);
    const open = !!vh.expanded[e.id];
    const changes = open ? (vh.changes[e.id] || `<div class="vh-muted">${escapeHtml(t('versions.loading'))}</div>`) : '';
    const toggle = prev ? `<button type="button" class="vh-changes-toggle" data-vh-changes="${escapeHtml(e.id)}" aria-expanded="${open}">${open ? '⌄' : '›'} ${escapeHtml(t('versions.showChanges'))}</button>` : '';
    return `<div class="${classes.join(' ')}" data-vh-row="${escapeHtml(e.id)}" title="${escapeHtml(v && v.note ? v.note : '')}">
        <div class="vh-rail"><span class="vh-dot${e.current ? ' open' : ''}"></span></div>
        <div class="vh-name">
          <div class="vh-title${e.current ? ' current' : ''}">${escapeHtml(name)} ${role}</div>
          ${v && v.note ? `<div class="vh-note">${escapeHtml(v.note)}</div>` : ''}
          ${toggle}
          ${open ? `<div class="vh-changes">${changes}</div>` : ''}
        </div>
        <div class="vh-mod"><div>${escapeHtml(by)}</div><div class="vh-muted">${escapeHtml(when)}</div></div>
      </div>`;
  }).join('');

  const freeze = canEdit() ? `
      <form class="vh-freeze" data-vh-form="freeze"${vh.freezeOpen ? '' : ' hidden'}>
        <input type="text" name="name" placeholder="${escapeHtml(t('versions.namePlaceholder'))}" autocomplete="off">
        <input type="text" name="note" placeholder="${escapeHtml(t('versions.notePlaceholder'))}" autocomplete="off">
        <p class="hint">${escapeHtml(t('versions.freezeHint'))}</p>
        <div class="vh-actions"><button type="button" class="btn-secondary" data-vh="freeze-cancel">${escapeHtml(t('versions.cancel'))}</button>
          <button type="submit" class="btn-primary" data-vh-submit>${escapeHtml(t('versions.freeze'))}</button></div>
      </form>` : '';
  const picking = vh.picking ? `<div class="vh-picking">${escapeHtml(t(vh.picks.length ? 'versions.pickTarget' : 'versions.pickBase'))}
      <button type="button" class="btn-secondary" data-vh="pick-cancel">${escapeHtml(t('versions.cancel'))}</button></div>` : '';

  side.innerHTML = `<div class="vh">
      <div class="vh-head">
        <h3>${escapeHtml(t('versions.title'))}</h3>
        ${canEdit() ? `<button type="button" class="vh-icon" data-vh="freeze" title="${escapeHtml(t('versions.create'))}" aria-label="${escapeHtml(t('versions.create'))}">＋</button>` : ''}
        <button type="button" class="vh-icon${vh.picking ? ' on' : ''}" data-vh="pick" title="${escapeHtml(t('versions.compareTitle'))}" aria-pressed="${vh.picking}">⇄ ${escapeHtml(t('versions.compare'))}</button>
        <button type="button" class="vh-icon" data-vh="close" title="${escapeHtml(t('versions.close'))}" aria-label="${escapeHtml(t('versions.close'))}">×</button>
      </div>
      ${freeze}
      ${picking}
      <div class="vh-cols"><span></span><span>${escapeHtml(t('versions.colName'))}</span><span>${escapeHtml(t('versions.colModified'))}</span></div>
      <div class="vh-list">${rows}${vh.loading ? `<div class="vh-muted vh-pad">${escapeHtml(t('versions.loading'))}</div>` :
        versionsList.length ? '' : `<div class="vh-muted vh-pad">${escapeHtml(t('versions.none'))}</div>`}</div>
      ${baseId ? compareSection(baseId, targetId) : ''}
      <div class="vh-menu" hidden></div>
    </div>`;
}

/** Section « Comparer » : Base / Cible, options et liste des différences. */
function compareSection(baseId, targetId) {
  const base = comparedVersion.detail;
  const target = targetId === CURRENT_ID ? currentDetail() : viewedVersion.detail;
  // Glissements : seulement par rapport à une version figée (le planning actuel n'a pas d'avant).
  const slips = baseId !== CURRENT_ID && vh.tab === 'slips';
  const tabs = baseId === CURRENT_ID ? '' : `<div class="vh-tabs" role="tablist">
        <button type="button" role="tab" data-vh="tab-diff" aria-selected="${!slips}" class="${slips ? '' : 'on'}">${escapeHtml(t('versions.tabDiff'))}</button>
        <button type="button" role="tab" data-vh="tab-slips" aria-selected="${slips}" class="${slips ? 'on' : ''}">${escapeHtml(t('versions.tabSlips'))}</button>
      </div>`;
  if (slips) return compareShell(baseId, targetId, tabs, slipsSection(base, target));
  const res = diffEntries(base, target, vh.showAll);
  const list = res.entries.length ? res.entries.map(e => diffLine(e, false)).join('') : `<div class="vh-muted vh-pad">${escapeHtml(t('versions.noDiff'))}</div>`;
  return compareShell(baseId, targetId, tabs, `<div class="vh-summary">${escapeHtml(summaryText(res.summary))}</div>
      <label class="vh-all"><input type="checkbox" data-vh="all"${vh.showAll ? ' checked' : ''}> ${escapeHtml(t('versions.listAll'))}</label>
      <div class="vh-legend">≠ ${escapeHtml(t('versions.diff.changed'))} · &lt; ${escapeHtml(t('versions.diff.base'))} · &gt; ${escapeHtml(t('versions.diff.target'))} · ⇅ ${escapeHtml(t('versions.diff.moved'))}</div>
      <div class="vh-diffs">${list}</div>`);
}

function compareShell(baseId, targetId, tabs, body) {
  return `<div class="vh-compare">
      <div class="vh-compare-head">
        <h4>${escapeHtml(t('versions.compare'))}</h4>
        <button type="button" class="vh-icon" data-vh="swap" title="${escapeHtml(t('versions.swapTitle'))}">⇅ ${escapeHtml(t('versions.swap'))}</button>
        <button type="button" class="vh-icon" data-vh="stop" title="${escapeHtml(t('versions.stop'))}">×</button>
      </div>
      <div class="vh-pair">
        <div><span class="vh-chip base">${escapeHtml(t('versions.base'))}</span> ${escapeHtml(entryName(baseId))}</div>
        <div><span class="vh-chip target">${escapeHtml(t('versions.target'))}</span> ${escapeHtml(entryName(targetId))}</div>
      </div>
      ${tabs}
      ${body}
    </div>`;
}

/**
 * Onglet « Glissements » : tâches qui finissent plus tard que dans la Base,
 * part propre / part subie (ProjectsGanttMap.slipEntries), et ce que
 * l'Activité en dit entre le figeage de la Base et la Cible (lu une fois par paire).
 */
function slipsSection(base, target) {
  const M = window.ProjectsGanttMap;
  const shown = target.version.id === CURRENT_ID ? board : M.versionBoard(target, board);
  const res = M.slipEntries(M.mapBoard(shown), base.tasks);
  const facts = slipFactsFor(base, target);
  const title = id => { const x = (shown.tasks || []).find(k => k.id === id); return x ? x.title : id; };
  const max = res.entries.reduce((m, e) => Math.max(m, e.endShift), 1);
  const day = escapeHtml(t('versions.days'));
  const list = res.entries.map(e => {
    const f = facts.data && facts.data[e.id];
    const meta = [];
    if (e.inherited) {
      if (e.own) meta.push(`<b>${escapeHtml(t('slips.own', { n: e.own }))}</b>`);
      meta.push(escapeHtml(t('slips.inherited', { n: e.inherited })));
    }
    if (f && f.postponed) meta.push(escapeHtml(t('slips.postponed', { n: f.postponed })));
    if (f && f.blockedDays) meta.push(escapeHtml(t('slips.blocked', { n: f.blockedDays })));
    if (f && f.waitingDays) meta.push(escapeHtml(t('slips.waiting', { n: f.waitingDays })));
    const pushed = e.pushedBy ? `<div class="vh-slip-pushed">⇠ ${escapeHtml(t('slips.pushedBy', { name: title(e.pushedBy) }))}</div>` : '';
    const comment = f && f.lastComment ? `<div class="vh-slip-comment" title="${escapeHtml(f.lastComment.text)}"><span class="vh-muted">${escapeHtml(shortIsoDate(f.lastComment.at))} · ${escapeHtml((f.lastComment.by || '').split('@')[0])} :</span> ${escapeHtml(f.lastComment.text)}</div>` : '';
    return `<div class="vh-slip${e.done ? ' done' : ''}" data-vh-task="${escapeHtml(e.id)}">
        <div class="vh-slip-title"><span>${escapeHtml(e.title)}</span><span class="vh-shift late">+${e.endShift} ${day}</span></div>
        <div class="vh-slip-bar"><span class="own" style="width:${(100 * e.own / max).toFixed(1)}%"></span><span class="inherited" style="width:${(100 * e.inherited / max).toFixed(1)}%"></span></div>
        <div class="vh-slip-meta"><span class="vh-base-txt">${escapeHtml(shortIsoDate(e.baseEnd))}</span> → <span class="vh-target-txt">${escapeHtml(shortIsoDate(e.end))}</span>${meta.length ? ' · ' + meta.join(' · ') : ''}</div>
        ${pushed}${comment}
      </div>`;
  }).join('');
  const s = res.summary;
  return `<div class="vh-summary">${escapeHtml(t('slips.summary', {
      shift: (s.endShift > 0 ? '+' : s.endShift < 0 ? '−' : '±') + Math.abs(s.endShift), count: s.slipped, own: s.own, inherited: s.inherited
    }))}</div>
      <div class="vh-legend">${escapeHtml(t('slips.legend'))}${facts.loading ? ' · ' + escapeHtml(t('slips.loading')) : ''}</div>
      <div class="vh-diffs">${list || `<div class="vh-muted vh-pad">${escapeHtml(t('slips.none'))}</div>`}</div>
      ${list ? `<div class="vh-legend">${escapeHtml(t('slips.hint'))}</div>` : ''}`;
}

/** Faits de l'Activité pour la paire Base / Cible : lus au premier affichage, puis gardés. */
function slipFactsFor(base, target) {
  const since = base.version.frozenAt || '';
  const until = target.version.id === CURRENT_ID ? '' : (target.version.frozenAt || '');
  const key = currentCode + '|' + since + '|' + until;
  if (vh.facts && vh.facts.key === key) return vh.facts;
  const facts = vh.facts = { key, loading: true, data: null };
  run('listSlipFacts', currentCode, since, until).then(data => {
    facts.loading = false;
    facts.data = data || {};
    if (vh.facts === facts && vh.tab === 'slips') renderVersionsPanel();
  }, err => {
    facts.loading = false;
    if (vh.facts === facts) vh.facts = null;
    failure(err);
  });
  return facts;
}

/** Ouvre une entrée dans le Gantt (le planning actuel, ou une version en lecture seule). */
function viewVersion(id) {
  const G = window.ProjectsGantt;
  const code = currentCode;
  if (id === CURRENT_ID) {
    viewedVersion = null;
    if (G && ganttMounted) G.setView(null);
    renderVersionsPanel();
    return;
  }
  versionDetail(id).then(detail => {
    if (code !== currentCode) return;
    viewedVersion = { code, detail };
    if (G && ganttMounted) G.setView(detail);
    renderVersionsPanel();
  }, failure);
}

/** Compare deux entrées : la Base en barres bleues, la Cible affichée dans le Gantt. */
function compareVersions(baseId, targetId) {
  if (baseId === targetId) { showToast(t('versions.sameVersion')); return; }
  const code = currentCode;
  Promise.all([versionDetail(baseId), targetId === CURRENT_ID ? null : versionDetail(targetId)]).then(([base, target]) => {
    if (code !== currentCode) return;
    viewedVersion = target ? { code, detail: target } : null;
    comparedVersion = { code, id: baseId, detail: base };
    const G = window.ProjectsGantt;
    if (G && ganttMounted) {
      G.setView(target);
      G.setBaseline(base);
    }
    renderVersionsPanel();
    const section = vhSide() && vhSide().querySelector('.vh-compare');
    if (section) section.scrollIntoView({ block: 'nearest' });
  }, failure);
}

/** « Voir les changements » : différences d'une entrée avec la précédente, chargées à l'ouverture. */
function toggleChanges(id) {
  if (vh.expanded[id]) { delete vh.expanded[id]; renderVersionsPanel(); return; }
  vh.expanded[id] = true;
  delete vh.changes[id];
  renderVersionsPanel();
  const prev = previousEntry(id);
  const code = currentCode;
  Promise.all([versionDetail(prev), versionDetail(id)]).then(([base, target]) => {
    if (code !== currentCode) return;
    const res = diffEntries(base, target, false);
    const shown = res.entries.slice(0, 6).map(e => diffLine(e, true)).join('');
    const more = res.entries.length > 6 ? `<div class="vh-muted">${escapeHtml(t('versions.more', { n: res.entries.length - 6 }))}</div>` : '';
    vh.changes[id] = `<div class="vh-muted">${escapeHtml(t('versions.since', { name: entryName(prev) }))} · ${escapeHtml(summaryText(res.summary))}</div>` +
      (res.entries.length ? shown + more : `<div class="vh-muted">${escapeHtml(t('versions.noDiff'))}</div>`) +
      `<button type="button" class="vh-link" data-vh-compare="${escapeHtml(prev)}|${escapeHtml(id)}">${escapeHtml(t('versions.compareDetail'))}</button>`;
    renderVersionsPanel();
  }, err => { delete vh.expanded[id]; renderVersionsPanel(); failure(err); });
}

function freezeVersion(form) {
  const btn = form.querySelector('[data-vh-submit]');
  if (btn.disabled) return;
  setBusy(btn, true);
  run('freezeVersion', currentCode, { name: form.elements.name.value, note: form.elements.note.value }).then(v => {
    setBusy(btn, false);
    showToast(t('versions.frozen', { name: v.name, count: v.taskCount }));
    versionsList.push(v);
    vh.freezeOpen = false;
    renderVersionsPanel();
  }, err => { setBusy(btn, false); failure(err); });
}

/** Menu du clic droit : Ouvrir, ou Comparer (Base = ce qui est affiché, Cible = l'entrée cliquée). */
function showVersionMenu(side, id, e) {
  const menu = side.querySelector('.vh-menu');
  const shown = displayedId();
  const items = [`<button type="button" data-vh-open="${escapeHtml(id)}">${escapeHtml(t('versions.open'))}</button>`];
  if (id !== shown) items.push(`<button type="button" data-vh-compare="${escapeHtml(shown)}|${escapeHtml(id)}">${escapeHtml(t('versions.compareWith', { name: entryName(shown) }))}</button>`);
  menu.innerHTML = items.join('');
  const box = side.getBoundingClientRect();
  menu.style.left = Math.min(e.clientX - box.left, box.width - 220) + 'px';
  menu.style.top = (e.clientY - box.top + side.scrollTop) + 'px';
  menu.hidden = false;
}

/** Événements du panneau, branchés une fois par montage du Gantt. */
function wireVersionsPanel(side) {
  side.addEventListener('click', e => {
    const menu = side.querySelector('.vh-menu');
    if (menu && !menu.hidden && !e.target.closest('.vh-menu')) menu.hidden = true;
    const action = e.target.closest('[data-vh]');
    if (action && action.tagName !== 'INPUT') {
      const a = action.getAttribute('data-vh');
      if (a === 'close') closeVersions();
      else if (a === 'freeze') { vh.freezeOpen = !vh.freezeOpen; renderVersionsPanel(); }
      else if (a === 'freeze-cancel') { vh.freezeOpen = false; renderVersionsPanel(); }
      else if (a === 'pick') { vh.picking = !vh.picking; vh.picks = []; renderVersionsPanel(); }
      else if (a === 'pick-cancel') { vh.picking = false; vh.picks = []; renderVersionsPanel(); }
      else if (a === 'swap') compareVersions(displayedId(), comparedId());
      else if (a === 'stop' && window.ProjectsGantt) window.ProjectsGantt.setBaseline(null);
      else if (a === 'tab-diff' || a === 'tab-slips') { vh.tab = a === 'tab-slips' ? 'slips' : 'diff'; renderVersionsPanel(); }
      return;
    }
    const cmp = e.target.closest('[data-vh-compare]');
    if (cmp) { const [b, tg] = cmp.getAttribute('data-vh-compare').split('|'); compareVersions(b, tg); return; }
    const open = e.target.closest('[data-vh-open]');
    if (open) { viewVersion(open.getAttribute('data-vh-open')); return; }
    const changes = e.target.closest('[data-vh-changes]');
    if (changes) { toggleChanges(changes.getAttribute('data-vh-changes')); return; }
    const task = e.target.closest('[data-vh-task]');
    if (task) {
      if (!window.ProjectsGantt.showTask(task.getAttribute('data-vh-task'))) showToast(t('versions.notShown'));
      return;
    }
    const row = e.target.closest('[data-vh-row]');
    if (!row) return;
    const id = row.getAttribute('data-vh-row');
    if (vh.picking) {
      vh.picks.push(id);
      if (vh.picks.length < 2) { renderVersionsPanel(); return; }
      const [b, tg] = vh.picks;
      vh.picking = false;
      vh.picks = [];
      if (b === tg) { showToast(t('versions.sameVersion')); renderVersionsPanel(); return; }
      compareVersions(b, tg);
      return;
    }
    viewVersion(id);
  });
  side.addEventListener('dblclick', e => {
    const slip = e.target.closest('.vh-slip[data-vh-task]');
    if (slip) openTask(slip.getAttribute('data-vh-task'));
  });
  side.addEventListener('contextmenu', e => {
    const row = e.target.closest('[data-vh-row]');
    if (!row) return;
    e.preventDefault();
    showVersionMenu(side, row.getAttribute('data-vh-row'), e);
  });
  side.addEventListener('change', e => {
    if (e.target.matches('[data-vh="all"]')) { vh.showAll = e.target.checked; renderVersionsPanel(); }
  });
  side.addEventListener('submit', e => {
    e.preventDefault();
    if (e.target.matches('[data-vh-form="freeze"]')) freezeVersion(e.target);
  });
  side.addEventListener('keydown', e => {
    if (e.key === 'Escape' && vh.picking) { vh.picking = false; vh.picks = []; renderVersionsPanel(); }
  });
}

function unmountGantt() {
  if (window.ProjectsGantt) window.ProjectsGantt.unmount();
  ganttMounted = false;
}

