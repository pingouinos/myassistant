// Changement de projet : un clic sur le nom du projet ouvre une liste avec une recherche,
// les projets récents de ce navigateur en tête, le rôle sur chacun, et « Gérer les projets ».

/** Projets récents retenus par le navigateur ; le menu en montre au plus RECENT_SHOWN. */
const RECENT_PROJECTS = 5;
const RECENT_SHOWN = 3;
var projectMenuActive = 0;

/** Minuscules sans accents, pour chercher « securite » dans « Sécurité ». */
function foldText(s) {
  return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/**
 * Lignes du menu. Sans recherche : récents (ordre d'ouverture) puis les autres projets par nom.
 * Avec recherche : une seule liste, sur le nom ou le code, par nom.
 */
function projectMenuItems(projects, recent, query) {
  const byName = (a, b) => foldText(a.name || a.code).localeCompare(foldText(b.name || b.code)) || a.code.localeCompare(b.code);
  const q = foldText(query).trim();
  if (q) return { recent: [], all: projects.filter(p => foldText(p.name).includes(q) || foldText(p.code).includes(q)).sort(byName) };
  const known = new Map(projects.map(p => [p.code, p]));
  const rec = (recent || []).filter(c => known.has(c)).slice(0, RECENT_SHOWN).map(c => known.get(c));
  // Peu de projets : une seule liste suffit, une rubrique « Récents » ne ferait que la répéter.
  if (projects.length <= RECENT_SHOWN + 2) return { recent: [], all: projects.slice().sort(byName) };
  const inRecent = new Set(rec.map(p => p.code));
  return { recent: rec, all: projects.filter(p => !inRecent.has(p.code)).sort(byName) };
}

function updateProjectButton() {
  const p = sessionInfo && sessionInfo.projects.find(x => x.code === currentCode);
  const label = document.getElementById('projectButtonLabel');
  label.textContent = p ? p.name || p.code : '';
  document.getElementById('projectButton').title = p ? (p.name || p.code) + ' (' + p.code + ') · ' + t('project.switch') : t('project.switch');
}

function projectMenuOpen() {
  return !document.getElementById('projectMenu').hidden;
}

function toggleProjectMenu(open) {
  const menu = document.getElementById('projectMenu');
  const on = open === undefined ? menu.hidden : open;
  if (on === !menu.hidden) return;
  menu.hidden = !on;
  document.getElementById('projectButton').setAttribute('aria-expanded', on ? 'true' : 'false');
  if (!on) return;
  const search = document.getElementById('projectSearch');
  search.value = '';
  const manage = document.getElementById('projectMenuManage');
  const url = adminUrl();
  manage.hidden = !(url && (sessionInfo.globalRole === 'admin' || sessionInfo.projects.some(p => p.role === 'admin')));
  if (url) manage.href = url;
  document.getElementById('projectMenuExport').hidden = !currentCode;
  renderProjectMenu();
  search.focus();
}

function renderProjectMenu() {
  const items = projectMenuItems(sessionInfo.projects, prefs.recent, document.getElementById('projectSearch').value);
  const row = p => `<div class="project-menu-item${p.code === currentCode ? ' current' : ''}" role="option" data-code="${escapeHtml(p.code)}">`
    + `<span class="project-menu-name">${escapeHtml(p.name || p.code)}</span>`
    + `<span class="project-menu-code">${escapeHtml(p.code)}</span>`
    + `<span class="project-menu-role role-${escapeHtml(p.role)}">${escapeHtml(t('role.' + p.role))}</span></div>`;
  const head = key => `<div class="project-menu-head">${escapeHtml(t(key))}</div>`;
  let html = '';
  if (items.recent.length) html += head('project.recent') + items.recent.map(row).join('') + head('project.all');
  html += items.all.map(row).join('');
  if (!items.recent.length && !items.all.length) html = `<div class="project-menu-empty">${escapeHtml(t('project.noMatch'))}</div>`;
  const list = document.getElementById('projectMenuList');
  list.innerHTML = html;
  projectMenuActive = 0;
  markProjectMenuActive();
}

function markProjectMenuActive() {
  const rows = document.querySelectorAll('#projectMenuList .project-menu-item');
  rows.forEach((r, i) => r.classList.toggle('active', i === projectMenuActive));
  if (rows[projectMenuActive]) rows[projectMenuActive].scrollIntoView({ block: 'nearest' });
}

function chooseProject(code) {
  toggleProjectMenu(false);
  if (code && code !== currentCode) openProject(code);
}

function wireProjectMenu() {
  const picker = document.getElementById('projectPicker');
  picker.addEventListener('click', e => e.stopPropagation());
  document.getElementById('projectButton').addEventListener('click', () => toggleProjectMenu());
  const search = document.getElementById('projectSearch');
  search.addEventListener('input', renderProjectMenu);
  search.addEventListener('keydown', e => {
    const rows = document.querySelectorAll('#projectMenuList .project-menu-item');
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!rows.length) return;
      projectMenuActive = (projectMenuActive + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length;
      markProjectMenuActive();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (rows[projectMenuActive]) chooseProject(rows[projectMenuActive].getAttribute('data-code'));
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      toggleProjectMenu(false);
      document.getElementById('projectButton').focus();
    }
  });
  document.getElementById('projectMenuList').addEventListener('click', e => {
    const item = e.target.closest('.project-menu-item');
    if (item) chooseProject(item.getAttribute('data-code'));
  });
  document.addEventListener('click', () => { if (projectMenuOpen()) toggleProjectMenu(false); });
  document.getElementById('projectMenuExport').addEventListener('click', exportZoho);
  wireZohoExport();
}

// --- Exporter pour Zoho Projects : fenêtre d'options, CSV écrit par le serveur (model/zoho-export.ts) ----

const ZOHO_EXPORT_KEY = 'projects.zohoExport.';

function zohoExportOptions() {
  let saved = {};
  try { saved = JSON.parse(readStored(ZOHO_EXPORT_KEY + currentCode) || '{}') || {}; } catch (e) { saved = {}; }
  return { scope: saved.scope === 'key' ? 'key' : 'all', tag: saved.tag || '', maxDepth: Number(saved.maxDepth) || 4 };
}

function readZohoExportForm() {
  const opts = {
    scope: document.querySelector('input[name="zohoScope"]:checked').value,
    tag: document.getElementById('zohoExportTag').value,
    maxDepth: Number(document.getElementById('zohoExportDepth').value)
  };
  writeStored(ZOHO_EXPORT_KEY + currentCode, JSON.stringify(opts));
  return opts;
}

function exportZoho() {
  if (!currentCode || !board) return;
  toggleProjectMenu(false);
  const opts = zohoExportOptions();
  document.querySelectorAll('input[name="zohoScope"]').forEach(r => { r.checked = r.value === opts.scope; });
  const tags = document.getElementById('zohoExportTag');
  tags.innerHTML = `<option value="">${escapeHtml(t('export.noTag'))}</option>` + board.tags.map(x => `<option value="${escapeHtml(x.name)}">${escapeHtml(x.name)}</option>`).join('');
  tags.value = board.tags.some(x => x.name === opts.tag) ? opts.tag : '';
  document.getElementById('zohoExportDepth').value = String(opts.maxDepth);
  const versions = document.getElementById('zohoExportVersion');
  versions.innerHTML = `<option value="">${escapeHtml(t('export.loadingVersions'))}</option>`;
  document.getElementById('btnZohoChanges').disabled = true;
  document.getElementById('zohoExportModal').classList.add('active');
  const code = currentCode;
  run('listVersions', code).then(list => {
    if (code !== currentCode) return;
    const items = (list || []).slice().reverse();
    versions.innerHTML = items.length
      ? items.map(v => `<option value="${escapeHtml(v.id)}">${escapeHtml(v.name || v.id)}${v.frozenAt ? ' · ' + escapeHtml(titleDate(String(v.frozenAt).slice(0, 10))) : ''}</option>`).join('')
      : `<option value="">${escapeHtml(t('export.noVersion'))}</option>`;
    document.getElementById('btnZohoChanges').disabled = !items.length;
  }, failure);
}

function closeZohoExport() {
  document.getElementById('zohoExportModal').classList.remove('active');
}

function downloadCsv(res) {
  const url = URL.createObjectURL(new Blob([res.content], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = res.filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function wireZohoExport() {
  document.getElementById('btnCloseZohoExport').addEventListener('click', closeZohoExport);
  document.getElementById('zohoExportModal').addEventListener('mousedown', e => { if (e.target.id === 'zohoExportModal') closeZohoExport(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && document.getElementById('zohoExportModal').classList.contains('active')) closeZohoExport();
  });
  document.getElementById('zohoExportTag').addEventListener('change', () => {
    if (document.getElementById('zohoExportTag').value) document.querySelector('input[name="zohoScope"][value="key"]').checked = true;
  });
  document.getElementById('btnZohoCsv').addEventListener('click', () => {
    const btn = document.getElementById('btnZohoCsv');
    setBusy(btn, true);
    run('exportZoho', currentCode, readZohoExportForm()).then(res => {
      setBusy(btn, false);
      downloadCsv(res);
      showToast(t('export.zohoDone', { n: res.rows, file: res.filename }));
    }, err => { setBusy(btn, false); failure(err); });
  });
  document.getElementById('btnZohoChanges').addEventListener('click', () => {
    const btn = document.getElementById('btnZohoChanges');
    const versionId = document.getElementById('zohoExportVersion').value;
    if (!versionId) return;
    setBusy(btn, true);
    run('exportZohoChanges', currentCode, versionId, readZohoExportForm()).then(res => {
      setBusy(btn, false);
      if (!res.rows) { showToast(t('export.noChange')); return; }
      downloadCsv(res);
      showToast(t('export.changesDone', { n: res.rows, file: res.filename }));
    }, err => { setBusy(btn, false); failure(err); });
  });
}
