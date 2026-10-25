// Administration de `projects` (DECISIONS.md D-030) : projets et leurs membres
// et tags, utilisateurs de l'application, modèle des classeurs. Chaque appel
// est revérifié côté serveur ; la page ne fait que masquer ce qui serait refusé.

const LANG_STORAGE_KEY = 'myassistant_lang';
const STRINGS = {
  fr: {
    'admin.title': 'Administration',
    'admin.back': '← Retour aux projets',
    'admin.loading': 'Chargement…',
    'busy.loading': 'Chargement…',
    'busy.saving': 'Enregistrement…',
    'admin.projects': 'Projets',
    'admin.app': 'Application',
    'admin.pickSection': 'Choisis une entrée dans le menu.',
    'admin.projectsHint': 'Un projet = un classeur partagé dans Drive. Choisis-en un pour gérer ses membres et ses tags.',
    'admin.codePlaceholder': 'Code (ex. MIGR)',
    'admin.projectNamePlaceholder': 'Nom du projet',
    'admin.createProject': 'Créer le projet',
    'admin.projectCreated': 'Projet {code} créé.',
    'admin.noProjects': 'Aucun projet que tu administres.',
    'admin.openSheet': 'Ouvrir le classeur',
    'admin.openBoard': 'Ouvrir le tableau',
    'admin.members': 'Membres',
    'admin.membersHint': 'Le rôle est aussi appliqué au partage Drive du classeur : éditeur pour admin et éditeur, lecteur sinon.',
    'admin.notManager': 'Seuls les admins de ce projet voient et gèrent ses membres.',
    'admin.noMembers': 'Aucun membre pour l\'instant.',
    'admin.addMember': 'Inscrire',
    'admin.pickUser': 'Utilisateur…',
    'admin.noUserLeft': 'Tous les utilisateurs actifs sont déjà membres.',
    'admin.remove': 'Retirer',
    'admin.confirmRemoveMember': 'Retirer {email} de ce projet (et du partage du classeur) ?',
    'admin.tags': 'Tags',
    'admin.tagsHint': 'Proposés sur les cartes du projet. Un tag retiré reste sur les cartes qui l\'ont déjà.',
    'admin.tagPlaceholder': 'Nouveau tag',
    'admin.addTag': 'Ajouter',
    'admin.noTags': 'Aucun tag.',
    'admin.confirmRemoveTag': 'Retirer le tag « {name} » ?',
    'admin.workingDays': 'Jours travaillés',
    'admin.workingDaysHint': 'Durées et décalages des liens du Gantt se comptent en jours travaillés. Les dates déjà posées ne bougent pas ; le changement compte à la prochaine modification du planning.',
    'admin.weekdays': 'Lun,Mar,Mer,Jeu,Ven,Sam,Dim',
    'admin.save': 'Enregistrer',
    'admin.users': 'Utilisateurs',
    'admin.usersHint': 'Les personnes qui peuvent utiliser l\'application. Un administrateur gère tout et voit tous les projets ; un membre ne voit que ceux où il est inscrit.',
    'admin.email': 'Email',
    'admin.name': 'Nom',
    'admin.role': 'Rôle',
    'admin.active': 'Actif',
    'admin.emailPlaceholder': 'adresse@domaine.com (ou un nom, pour chercher)',
    'admin.namePlaceholder': 'Nom (facultatif)',
    'admin.addUser': 'Ajouter',
    'admin.workbooks': 'Modèle des classeurs',
    'admin.workbooksHint': 'Après une mise à jour de l\'application, ajoute les colonnes et onglets manquants dans les classeurs projet. Rien n\'est jamais supprimé.',
    'admin.check': 'Vérifier les classeurs',
    'admin.upgrade': 'Tout mettre à jour',
    'admin.project': 'Projet',
    'admin.version': 'Version',
    'admin.state': 'État',
    'admin.upToDate': 'À jour',
    'admin.missing': 'Manque : {list}',
    'admin.behind': 'Version {version} → {target}',
    'admin.applied': 'Mis à jour : {list}',
    'admin.saved': 'Enregistré.',
    'role.admin': 'Administrateur',
    'role.member': 'Membre',
    'prole.admin': 'Admin du projet',
    'prole.editor': 'Éditeur',
    'prole.viewer': 'Lecteur',
    'error': 'Erreur : {message}'
  },
  en: {
    'admin.title': 'Administration',
    'admin.back': '← Back to projects',
    'admin.loading': 'Loading…',
    'busy.loading': 'Loading…',
    'busy.saving': 'Saving…',
    'admin.projects': 'Projects',
    'admin.app': 'Application',
    'admin.pickSection': 'Pick an entry in the menu.',
    'admin.projectsHint': 'A project is a workbook shared in Drive. Pick one to manage its members and tags.',
    'admin.codePlaceholder': 'Code (e.g. MIGR)',
    'admin.projectNamePlaceholder': 'Project name',
    'admin.createProject': 'Create project',
    'admin.projectCreated': 'Project {code} created.',
    'admin.noProjects': 'No project you administer.',
    'admin.openSheet': 'Open the workbook',
    'admin.openBoard': 'Open the board',
    'admin.members': 'Members',
    'admin.membersHint': 'The role is also applied to the workbook\'s Drive sharing: editor for admins and editors, viewer otherwise.',
    'admin.notManager': 'Only this project\'s admins see and manage its members.',
    'admin.noMembers': 'No members yet.',
    'admin.addMember': 'Add',
    'admin.pickUser': 'User…',
    'admin.noUserLeft': 'Every active user is already a member.',
    'admin.remove': 'Remove',
    'admin.confirmRemoveMember': 'Remove {email} from this project (and from the workbook\'s sharing)?',
    'admin.tags': 'Tags',
    'admin.tagsHint': 'Offered on the project\'s cards. A removed tag stays on cards that already have it.',
    'admin.tagPlaceholder': 'New tag',
    'admin.addTag': 'Add',
    'admin.noTags': 'No tags.',
    'admin.confirmRemoveTag': 'Remove tag "{name}"?',
    'admin.workingDays': 'Working days',
    'admin.workingDaysHint': 'Gantt durations and link lags count working days. Dates already set do not move; the change applies at the next planning edit.',
    'admin.weekdays': 'Mon,Tue,Wed,Thu,Fri,Sat,Sun',
    'admin.save': 'Save',
    'admin.users': 'Users',
    'admin.usersHint': 'People who can use the app. An administrator manages everything and sees every project; a member only sees the projects they belong to.',
    'admin.email': 'Email',
    'admin.name': 'Name',
    'admin.role': 'Role',
    'admin.active': 'Active',
    'admin.emailPlaceholder': 'name@domain.com (or a name, to search)',
    'admin.namePlaceholder': 'Name (optional)',
    'admin.addUser': 'Add',
    'admin.workbooks': 'Workbook model',
    'admin.workbooksHint': 'After an app update, adds the missing columns and tabs to the project workbooks. Nothing is ever deleted.',
    'admin.check': 'Check workbooks',
    'admin.upgrade': 'Update all',
    'admin.project': 'Project',
    'admin.version': 'Version',
    'admin.state': 'State',
    'admin.upToDate': 'Up to date',
    'admin.missing': 'Missing: {list}',
    'admin.behind': 'Version {version} → {target}',
    'admin.applied': 'Updated: {list}',
    'admin.saved': 'Saved.',
    'role.admin': 'Administrator',
    'role.member': 'Member',
    'prole.admin': 'Project admin',
    'prole.editor': 'Editor',
    'prole.viewer': 'Viewer',
    'error': 'Error: {message}'
  }
};

let currentLang = 'fr';
try { currentLang = localStorage.getItem(LANG_STORAGE_KEY) || (navigator.language && navigator.language.indexOf('fr') === 0 ? 'fr' : 'en'); } catch (e) { /* stockage indisponible */ }

function t(key, vars) {
  let s = (STRINGS[currentLang] && STRINGS[currentLang][key]) || STRINGS.fr[key] || key;
  Object.keys(vars || {}).forEach(k => { s = s.split('{' + k + '}').join(String(vars[k])); });
  return s;
}

function applyTranslations() {
  document.documentElement.lang = currentLang;
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.getAttribute('data-i18n')); });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => { el.placeholder = t(el.getAttribute('data-i18n-placeholder')); });
  document.querySelectorAll('[data-i18n-title]').forEach(el => { el.title = t(el.getAttribute('data-i18n-title')); });
  document.querySelectorAll('.lang-btn').forEach(b => b.classList.toggle('active', b.getAttribute('data-lang') === currentLang));
}

// Sheets répond souvent en plusieurs secondes : une pastille signale chaque appel en cours
// (« Enregistrement… » dès qu'une écriture attend), et quitter la page pendant une écriture
// demande confirmation (au mieux : le bac à sable Apps Script peut ne pas relayer l'alerte).
const SILENT_CALLS = ['searchPeople', 'getCurrentUser'];
const pendingCalls = { read: 0, write: 0 };
let busyTimer = null;
function trackCall(name, delta) {
  if (SILENT_CALLS.indexOf(name) >= 0) return;
  pendingCalls[/^(get|list|check)/.test(name) ? 'read' : 'write'] += delta;
  clearTimeout(busyTimer);
  const el = document.getElementById('busyIndicator');
  const overlay = document.getElementById('loadingOverlay');
  const covered = overlay && overlay.classList.contains('visible') && !pendingCalls.write;
  if ((!pendingCalls.read && !pendingCalls.write) || covered) { el.hidden = true; return; }
  // Court délai avant d'apparaître : une réponse rapide ne fait pas clignoter la pastille.
  busyTimer = setTimeout(() => {
    document.getElementById('busyLabel').textContent = t(pendingCalls.write ? 'busy.saving' : 'busy.loading');
    el.hidden = false;
  }, el.hidden ? 300 : 0);
}
window.addEventListener('beforeunload', e => {
  if (!pendingCalls.write) return;
  e.preventDefault();
  e.returnValue = '';
});

/** Bouton dont l'action attend le serveur : désactivé (pas de double envoi) et un spinner. */
function setBusy(btn, on) {
  btn.disabled = !!on;
  btn.classList.toggle('is-busy', !!on);
  btn.setAttribute('aria-busy', on ? 'true' : 'false');
}

function run(name) {
  const args = Array.prototype.slice.call(arguments, 1);
  trackCall(name, 1);
  return new Promise((resolve, reject) => {
    const settle = fn => value => { trackCall(name, -1); fn(value); };
    const runner = google.script.run.withSuccessHandler(settle(resolve)).withFailureHandler(settle(reject));
    runner['api_' + name].apply(runner, args);
  });
}

function failure(err) {
  showToast(t('error', { message: (err && err.message) || String(err) }), true);
}

function escapeHtml(str) {
  if (str === undefined || str === null || str === '') return '';
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

let toastTimer = null;
function showToast(message, isError) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.style.background = isError ? '#dc2626' : '#1f2937';
  toast.style.display = 'block';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.style.display = 'none'; }, isError ? 6000 : 3000);
}

function appUrl(params) {
  const base = typeof BOOT !== 'undefined' && BOOT.appUrl ? BOOT.appUrl : '';
  const q = Object.keys(params || {}).map(k => k + '=' + encodeURIComponent(params[k])).join('&');
  return base + (q ? (base.indexOf('?') >= 0 ? '&' : '?') + q : '');
}

// --- État -----------------------------------------------------------------------

let sessionInfo = null;
let users = [];
let selected = null; // ProjectInfo du projet ouvert
let tags = [];

const isGlobalAdmin = () => !!(sessionInfo && sessionInfo.globalRole === 'admin');

function boot() {
  applyTranslations();
  document.getElementById('backLink').href = appUrl();
  wire();
  run('getSession').then(s => {
    sessionInfo = s;
    document.getElementById('adminLoading').hidden = true;
    if (s.setupError) { showError(s.setupError); return; }
    const managed = s.projects.filter(p => p.role === 'admin');
    if (!isGlobalAdmin() && !managed.length) { showError(t('admin.notManager')); return; }
    document.getElementById('adminSidebar').hidden = false;
    document.getElementById('navNewProject').hidden = !isGlobalAdmin();
    document.getElementById('appGroup').hidden = !isGlobalAdmin();
    renderProjectList();
    run('listUsers').then(list => { users = list; renderUsers(); renderMemberChoices(); }, failure);
    const wanted = String((typeof BOOT !== 'undefined' && BOOT.project) || '').toUpperCase();
    const first = managed.find(p => p.code === wanted) || managed[0];
    if (first) openProject(first.code);
    else showView(isGlobalAdmin() ? 'newProject' : 'empty');
  }, err => { document.getElementById('adminLoading').hidden = true; showError(err.message || String(err)); });
}

function showError(message) {
  const box = document.getElementById('adminError');
  box.textContent = message;
  box.hidden = false;
}

// --- Projets --------------------------------------------------------------------

/** Une seule section visible à droite ; l'entrée du menu correspondante est surlignée. */
let currentView = '';
function showView(name) {
  currentView = name;
  ['newProject', 'project', 'users', 'workbooks', 'empty'].forEach(v => {
    document.getElementById('view' + v.charAt(0).toUpperCase() + v.slice(1)).hidden = v !== name;
  });
  document.querySelectorAll('.side-item[data-view]').forEach(b => b.classList.toggle('active', b.dataset.view === name));
  document.getElementById('navNewProject').classList.toggle('active', name === 'newProject');
  if (name !== 'project') { selected = null; renderProjectList(); }
}

function renderProjectList() {
  const box = document.getElementById('projectList');
  const managed = sessionInfo.projects.filter(p => p.role === 'admin');
  box.innerHTML = managed.length
    ? managed.map(p => `<button type="button" class="side-item${selected && selected.code === p.code ? ' active' : ''}" data-code="${escapeHtml(p.code)}">
        <span class="side-dot" style="background:${escapeHtml(p.color || '#8590a2')}"></span><span class="side-label">${escapeHtml(p.name)}</span><span class="side-code">${escapeHtml(p.code)}</span>
      </button>`).join('')
    : `<span class="side-empty">${escapeHtml(t('admin.noProjects'))}</span>`;
  box.querySelectorAll('[data-code]').forEach(b => b.addEventListener('click', () => openProject(b.dataset.code)));
}

function openProject(code) {
  Promise.all([run('getProject', code), run('listTags', code)]).then(([project, list]) => {
    showView('project');
    selected = project;
    tags = list;
    renderProjectList();
    document.getElementById('projectTitle').textContent = project.name + ' (' + project.code + ')';
    const sheet = document.getElementById('projectSheetLink');
    sheet.href = project.workbookUrl || '#';
    sheet.hidden = !project.workbookUrl;
    document.getElementById('projectOpenLink').href = appUrl({ projet: project.code });
    renderMembers();
    renderTags();
    renderWorkingDays();
  }, failure);
}

// --- Jours travaillés (D-032) --------------------------------------------------

function renderWorkingDays() {
  const days = selected.workingDays || [1, 2, 3, 4, 5];
  const names = t('admin.weekdays').split(',');
  document.getElementById('workingDaysBoxes').innerHTML = names.map((name, i) => `<label class="admin-weekday">
      <input type="checkbox" value="${i + 1}"${days.indexOf(i + 1) >= 0 ? ' checked' : ''}> ${escapeHtml(name)}
    </label>`).join('');
  document.getElementById('workingDaysSummary').textContent = days.length === 7 ? '' : '(' + names.filter((n, i) => days.indexOf(i + 1) >= 0).join(', ') + ')';
}

function saveWorkingDays(e) {
  e.preventDefault();
  const days = Array.from(document.querySelectorAll('#workingDaysBoxes input:checked')).map(b => Number(b.value));
  const btn = e.target.querySelector('button');
  if (btn.disabled) return;
  setBusy(btn, true);
  run('saveProjectSettings', selected.code, { workingDays: days }).then(project => {
    setBusy(btn, false);
    selected.workingDays = project.workingDays;
    renderWorkingDays();
    showToast(t('admin.saved'));
  }, err => { setBusy(btn, false); failure(err); renderWorkingDays(); });
}

function createProject(e) {
  e.preventDefault();
  const code = document.getElementById('newProjectCode').value.trim();
  const name = document.getElementById('newProjectName').value.trim();
  const color = document.getElementById('newProjectColor').value;
  const btn = e.target.querySelector('button');
  if (btn.disabled) return;
  setBusy(btn, true);
  run('createProject', { code, name, color }).then(project => {
    setBusy(btn, false);
    e.target.reset();
    showToast(t('admin.projectCreated', { code: project.code }));
    return run('getSession').then(s => { sessionInfo = s; renderProjectList(); openProject(project.code); });
  }, err => { setBusy(btn, false); failure(err); });
}

// --- Membres --------------------------------------------------------------------

function renderMembers() {
  const body = document.getElementById('membersBody');
  const members = selected.members || [];
  body.innerHTML = members.length ? members.map(m => `<tr>
      <td>${escapeHtml(m.email)}${userName(m.email) ? ` <span class="admin-fixed">${escapeHtml(userName(m.email))}</span>` : ''}</td>
      <td><select data-email="${escapeHtml(m.email)}">${['admin', 'editor', 'viewer'].map(r => `<option value="${r}"${r === m.role ? ' selected' : ''}>${escapeHtml(t('prole.' + r))}</option>`).join('')}</select></td>
      <td><button type="button" class="link-danger" data-remove="${escapeHtml(m.email)}">${escapeHtml(t('admin.remove'))}</button></td>
    </tr>`).join('') : `<tr><td colspan="3" class="admin-empty">${escapeHtml(t('admin.noMembers'))}</td></tr>`;
  document.getElementById('membersCount').textContent = '(' + members.length + ')';
  body.querySelectorAll('select').forEach(sel => sel.addEventListener('change', () => saveMember(sel.dataset.email, sel.value)));
  body.querySelectorAll('[data-remove]').forEach(b => b.addEventListener('click', () => {
    if (!confirm(t('admin.confirmRemoveMember', { email: b.dataset.remove }))) return;
    run('deleteMember', selected.code, b.dataset.remove).then(list => { selected.members = list; renderMembers(); showToast(t('admin.saved')); }, err => { failure(err); renderMembers(); });
  }));
  renderMemberChoices();
}

function userName(email) {
  const u = users.find(x => x.email === email);
  return u && u.name && u.name !== email ? u.name : '';
}

/** On n'inscrit que des utilisateurs actifs de l'app qui ne sont pas déjà membres. */
function renderMemberChoices() {
  const select = document.getElementById('newMemberEmail');
  if (!selected) return;
  const taken = new Set((selected.members || []).map(m => m.email));
  const free = users.filter(u => u.active && !taken.has(u.email));
  select.innerHTML = free.length
    ? `<option value="">${escapeHtml(t('admin.pickUser'))}</option>` + free.map(u => `<option value="${escapeHtml(u.email)}">${escapeHtml(u.name && u.name !== u.email ? u.name + ' · ' + u.email : u.email)}</option>`).join('')
    : `<option value="">${escapeHtml(t('admin.noUserLeft'))}</option>`;
}

function saveMember(email, role) {
  return run('saveMember', selected.code, { email, role }).then(list => { selected.members = list; renderMembers(); showToast(t('admin.saved')); }, err => { failure(err); renderMembers(); });
}

// --- Tags -----------------------------------------------------------------------

function renderTags() {
  const list = document.getElementById('tagsList');
  list.innerHTML = tags.length ? tags.map(tag => `<li>
      <input type="color" value="${escapeHtml(tag.color || '#dfe1e6')}" data-id="${escapeHtml(tag.id)}">
      <span class="chip" style="background:${escapeHtml(tag.color || '#dfe1e6')}">${escapeHtml(tag.name)}</span>
      <button type="button" class="link-danger" data-remove="${escapeHtml(tag.id)}" data-name="${escapeHtml(tag.name)}">${escapeHtml(t('admin.remove'))}</button>
    </li>`).join('') : `<li class="admin-empty">${escapeHtml(t('admin.noTags'))}</li>`;
  document.getElementById('tagsCount').textContent = '(' + tags.length + ')';
  list.querySelectorAll('input[type=color]').forEach(input => input.addEventListener('change', () => {
    const tag = tags.find(x => x.id === input.dataset.id);
    run('saveTag', selected.code, { id: tag.id, name: tag.name, color: input.value }).then(next => { tags = next; renderTags(); }, failure);
  }));
  list.querySelectorAll('[data-remove]').forEach(b => b.addEventListener('click', () => {
    if (!confirm(t('admin.confirmRemoveTag', { name: b.dataset.name }))) return;
    run('deleteTag', selected.code, b.dataset.remove).then(next => { tags = next; renderTags(); }, failure);
  }));
}

function addTag(e) {
  e.preventDefault();
  const name = document.getElementById('newTagName').value.trim();
  const color = document.getElementById('newTagColor').value;
  const btn = e.target.querySelector('button');
  if (!name || btn.disabled) return;
  setBusy(btn, true);
  run('saveTag', selected.code, { name, color }).then(next => { setBusy(btn, false); tags = next; e.target.reset(); renderTags(); }, err => { setBusy(btn, false); failure(err); });
}

// --- Utilisateurs ---------------------------------------------------------------

function renderUsers() {
  const body = document.getElementById('usersBody');
  body.innerHTML = users.map(u => `<tr class="${u.active ? '' : 'inactive'}">
      <td>${escapeHtml(u.email)}</td>
      <td>${escapeHtml(u.name)}</td>
      <td><select data-email="${escapeHtml(u.email)}" data-field="role"${isGlobalAdmin() ? '' : ' disabled'}>
        ${['admin', 'member'].map(r => `<option value="${r}"${r === u.role ? ' selected' : ''}>${escapeHtml(t('role.' + r))}</option>`).join('')}
      </select></td>
      <td><input type="checkbox" data-email="${escapeHtml(u.email)}" data-field="active"${u.active ? ' checked' : ''}${isGlobalAdmin() ? '' : ' disabled'}></td>
    </tr>`).join('');
  body.querySelectorAll('[data-field]').forEach(el => el.addEventListener('change', () => {
    const u = users.find(x => x.email === el.dataset.email);
    const input = { email: u.email, name: u.name, role: u.role, active: u.active };
    input[el.dataset.field] = el.type === 'checkbox' ? el.checked : el.value;
    saveUser(input);
  }));
}

function saveUser(input, form) {
  return run('saveUser', input).then(list => {
    users = list;
    renderUsers();
    renderMemberChoices();
    if (form) form.reset();
    showToast(t('admin.saved'));
  }, err => { failure(err); renderUsers(); });
}

function addUser(e) {
  e.preventDefault();
  const btn = e.target.querySelector('button');
  if (btn.disabled) return;
  setBusy(btn, true);
  saveUser({
    email: document.getElementById('newUserEmail').value.trim(),
    name: document.getElementById('newUserName').value.trim(),
    role: document.getElementById('newUserRole').value,
    active: true
  }, e.target).then(() => setBusy(btn, false));
}

/** Saisie d'un nom : propose les personnes de l'annuaire, et remplit le nom au choix. */
let searchTimer = null;
const directory = new Map();
function searchDirectory(value) {
  clearTimeout(searchTimer);
  const known = directory.get(value);
  if (known) { document.getElementById('newUserName').value = known; return; }
  if (String(value).trim().length < 2 || value.indexOf('@') >= 0) return;
  searchTimer = setTimeout(() => run('searchPeople', value).then(res => {
    const list = document.getElementById('directoryList');
    list.innerHTML = ((res && res.people) || []).map(p => {
      directory.set(p.email, p.name);
      return `<option value="${escapeHtml(p.email)}">${escapeHtml(p.name)}</option>`;
    }).join('');
  }, () => undefined), 250);
}

// --- Classeurs ------------------------------------------------------------------

function checkWorkbooks(apply) {
  const buttons = [document.getElementById('btnCheckWorkbooks'), document.getElementById('btnUpgradeWorkbooks')];
  buttons.forEach(b => { b.disabled = true; });
  setBusy(buttons[apply ? 1 : 0], true);
  run('checkWorkbooks', apply).then(res => {
    buttons.forEach(b => setBusy(b, false));
    const body = document.getElementById('workbooksBody');
    body.innerHTML = res.projects.map(p => {
      let state;
      if (p.error) state = `<span class="admin-bad">${escapeHtml(p.error)}</span>`;
      else if (p.upToDate) state = escapeHtml(t('admin.upToDate')) + (p.applied && p.applied.length ? ` · ${escapeHtml(t('admin.applied', { list: p.applied.join(' ; ') }))}` : '');
      else {
        const missing = Object.keys(p.missing || {}).map(tab => tab + ' (' + p.missing[tab].join(', ') + ')');
        state = `<span class="admin-bad">${escapeHtml(missing.length ? t('admin.missing', { list: missing.join(' ; ') }) : t('admin.behind', { version: p.version, target: res.schemaVersion }))}</span>`;
      }
      return `<tr><td>${escapeHtml(p.name)} <span class="admin-fixed">${escapeHtml(p.code)}</span></td><td>${p.version === undefined ? '' : p.version + ' / ' + res.schemaVersion}</td><td>${state}</td></tr>`;
    }).join('');
    document.getElementById('workbooksTable').hidden = false;
    document.getElementById('btnUpgradeWorkbooks').hidden = res.projects.every(p => p.error || p.upToDate);
  }, err => { buttons.forEach(b => setBusy(b, false)); failure(err); });
}

// --- Sections repliables ------------------------------------------------------

// L'état ouvert/fermé de chaque section de la fiche projet est retenu par navigateur,
// commun à tous les projets ; sans stockage disponible, on garde l'état par défaut du HTML.
const SECTIONS_STORAGE_KEY = 'myassistant_admin_sections';

function wireSections() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(SECTIONS_STORAGE_KEY) || '{}') || {}; } catch (e) { /* stockage indisponible */ }
  document.querySelectorAll('.admin-section').forEach(section => {
    const key = section.dataset.section;
    if (typeof saved[key] === 'boolean') section.open = saved[key];
    section.addEventListener('toggle', () => {
      saved[key] = section.open;
      try { localStorage.setItem(SECTIONS_STORAGE_KEY, JSON.stringify(saved)); } catch (e) { /* stockage indisponible */ }
    });
  });
}

function wire() {
  wireSections();
  document.querySelectorAll('.lang-btn').forEach(b => b.addEventListener('click', () => {
    currentLang = b.getAttribute('data-lang');
    try { localStorage.setItem(LANG_STORAGE_KEY, currentLang); } catch (e) { /* stockage indisponible */ }
    applyTranslations();
    if (sessionInfo) { renderProjectList(); renderUsers(); }
    if (selected) { renderMembers(); renderTags(); renderWorkingDays(); }
  }));
  document.getElementById('newProjectForm').addEventListener('submit', createProject);
  document.getElementById('navNewProject').addEventListener('click', () => showView('newProject'));
  document.querySelectorAll('.side-item[data-view]').forEach(b => b.addEventListener('click', () => showView(b.dataset.view)));
  document.getElementById('memberForm').addEventListener('submit', e => {
    e.preventDefault();
    const email = document.getElementById('newMemberEmail').value;
    const btn = e.target.querySelector('button');
    if (!email || btn.disabled) return;
    setBusy(btn, true);
    saveMember(email, document.getElementById('newMemberRole').value).then(() => setBusy(btn, false));
  });
  document.getElementById('tagForm').addEventListener('submit', addTag);
  document.getElementById('workingDaysForm').addEventListener('submit', saveWorkingDays);
  document.getElementById('userForm').addEventListener('submit', addUser);
  document.getElementById('newUserEmail').addEventListener('input', e => searchDirectory(e.target.value));
  document.getElementById('btnCheckWorkbooks').addEventListener('click', () => checkWorkbooks(false));
  document.getElementById('btnUpgradeWorkbooks').addEventListener('click', () => checkWorkbooks(true));
}

boot();
