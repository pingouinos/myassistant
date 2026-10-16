// Page Administration de backlog : utilisateurs de l'application et membres
// de chaque projet (service/admin.ts). `APP_URL` est injecté par doGet.

const LANG_STORAGE_KEY = 'myassistant_lang';
const STRINGS = {
  fr: {
    'admin.title': 'Administration',
    'admin.back': '← Retour au backlog',
    'admin.users': 'Utilisateurs',
    'admin.usersHint': 'Les personnes qui peuvent utiliser l\'application. Un administrateur gère tout ; un membre n\'accède qu\'aux projets où il est inscrit.',
    'admin.email': 'Email',
    'admin.name': 'Nom',
    'admin.role': 'Rôle',
    'admin.active': 'Actif',
    'admin.emailPlaceholder': 'adresse@domaine.com (ou un nom, pour chercher)',
    'admin.namePlaceholder': 'Nom (facultatif)',
    'admin.addUser': 'Ajouter',
    'admin.remove': 'Retirer',
    'admin.deployer': 'Propriétaire de l\'app, toujours administrateur',
    'admin.members': 'Membres des projets',
    'admin.membersHint': 'Choisis un projet (label Gmail), puis inscris des utilisateurs avec leur rôle sur ce projet.',
    'admin.projectFilter': 'Filtrer les projets…',
    'admin.pickProject': 'Choisis un projet ci-dessus.',
    'admin.noMembers': 'Aucun membre pour l\'instant.',
    'admin.addMember': 'Inscrire',
    'admin.pickUser': 'Utilisateur…',
    'admin.confirmRemoveUser': 'Retirer {email} de l\'application et de tous ses projets ?',
    'admin.saved': 'Enregistré',
    'admin.loading': 'Chargement…',
    'role.admin': 'Administrateur',
    'role.member': 'Membre',
    'prole.admin': 'Chef de projet (admin)',
    'prole.editor': 'Éditeur',
    'prole.viewer': 'Lecteur',
    'yes': 'Oui',
    'no': 'Non'
  },
  en: {
    'admin.title': 'Administration',
    'admin.back': '← Back to backlog',
    'admin.users': 'Users',
    'admin.usersHint': 'People who can use the app. An administrator manages everything; a member only reaches the projects they belong to.',
    'admin.email': 'Email',
    'admin.name': 'Name',
    'admin.role': 'Role',
    'admin.active': 'Active',
    'admin.emailPlaceholder': 'name@domain.com (or a name, to search)',
    'admin.namePlaceholder': 'Name (optional)',
    'admin.addUser': 'Add',
    'admin.remove': 'Remove',
    'admin.deployer': 'App owner, always administrator',
    'admin.members': 'Project members',
    'admin.membersHint': 'Pick a project (Gmail label), then add users with their role on that project.',
    'admin.projectFilter': 'Filter projects…',
    'admin.pickProject': 'Pick a project above.',
    'admin.noMembers': 'No members yet.',
    'admin.addMember': 'Add',
    'admin.pickUser': 'User…',
    'admin.confirmRemoveUser': 'Remove {email} from the app and all their projects?',
    'admin.saved': 'Saved',
    'admin.loading': 'Loading…',
    'role.admin': 'Administrator',
    'role.member': 'Member',
    'prole.admin': 'Project manager (admin)',
    'prole.editor': 'Editor',
    'prole.viewer': 'Viewer',
    'yes': 'Yes',
    'no': 'No'
  }
};

let currentLang = 'fr';
try { currentLang = localStorage.getItem(LANG_STORAGE_KEY) || (navigator.language && navigator.language.indexOf('fr') === 0 ? 'fr' : 'en'); } catch (e) { /* stockage indisponible */ }

function t(key, vars) {
  let str = (STRINGS[currentLang] && STRINGS[currentLang][key]) || STRINGS.fr[key] || key;
  if (vars) Object.keys(vars).forEach(k => { str = str.replace('{' + k + '}', vars[k]); });
  return str;
}

function applyTranslations() {
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => { el.placeholder = t(el.dataset.i18nPlaceholder); });
}

function escapeHtml(str) {
  if (str === undefined || str === null) return '';
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function showToast(message, isError) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.style.background = isError ? '#dc2626' : '#1f2937';
  toast.style.display = 'block';
  setTimeout(() => { toast.style.display = 'none'; }, 3000);
}

function call(name, ...args) {
  return new Promise((resolve, reject) => {
    google.script.run.withSuccessHandler(resolve).withFailureHandler(e => reject(e))[name](...args);
  });
}

function fail(e) {
  showToast((e && e.message) || String(e), true);
}

let data = null;
let selectedProjectId = '';

window.addEventListener('DOMContentLoaded', () => {
  applyTranslations();
  document.getElementById('backLink').href = typeof APP_URL === 'string' && APP_URL ? APP_URL : '#';
  load();
});

function load() {
  call('api_getAdminData').then(d => {
    data = d;
    render();
  }).catch(e => {
    const box = document.getElementById('adminError');
    box.textContent = (e && e.message) || String(e);
    box.hidden = false;
  });
}

function render() {
  const isAdmin = data.me.globalRole === 'admin';
  document.getElementById('usersPanel').hidden = !isAdmin;
  document.getElementById('membersPanel').hidden = false;
  if (data.projectsError) {
    const box = document.getElementById('adminError');
    box.textContent = data.projectsError;
    box.hidden = false;
  }
  if (isAdmin) renderUsers();
  renderProjects();
  renderMembers();
}

function userName(email) {
  const u = data.users.find(x => x.email === email);
  return u && u.name ? u.name : '';
}

function renderUsers() {
  const rows = [];
  if (!data.users.some(u => u.email === data.deployer)) {
    rows.push(`<tr><td>${escapeHtml(data.deployer)}</td><td></td><td>${t('role.admin')}</td><td>${t('yes')}</td><td class="admin-fixed">${t('admin.deployer')}</td></tr>`);
  }
  data.users.forEach(u => {
    const fixed = u.email === data.deployer;
    const enc = encodeURIComponent(u.email);
    rows.push(`<tr class="${u.active ? '' : 'inactive'}">
      <td>${escapeHtml(u.email)}</td>
      <td>${escapeHtml(u.name)}</td>
      <td>${fixed ? t('role.admin') : `<select onchange="updateUser('${enc}', { role: this.value })">
        <option value="member"${u.role === 'member' ? ' selected' : ''}>${t('role.member')}</option>
        <option value="admin"${u.role === 'admin' ? ' selected' : ''}>${t('role.admin')}</option></select>`}</td>
      <td>${fixed ? t('yes') : `<input type="checkbox"${u.active ? ' checked' : ''} onchange="updateUser('${enc}', { active: this.checked })">`}</td>
      <td>${fixed ? `<span class="admin-fixed">${t('admin.deployer')}</span>` : `<button class="link-danger" onclick="deleteUser('${enc}')">${t('admin.remove')}</button>`}</td>
    </tr>`);
  });
  document.getElementById('usersBody').innerHTML = rows.join('');
}

let directoryTimer = null;
function searchDirectory(value) {
  clearTimeout(directoryTimer);
  const q = String(value || '').trim();
  if (q.length < 2 || q.indexOf('@') > 0) return;
  directoryTimer = setTimeout(() => {
    call('api_searchPeople', q).then(res => {
      peopleFound = res.people || [];
      document.getElementById('directoryList').innerHTML = peopleFound
        .filter(p => p.email)
        .map(p => `<option value="${escapeHtml(p.email)}">${escapeHtml(p.name)}</option>`).join('');
    }).catch(() => {});
  }, 300);
}
let peopleFound = [];

function addUser(event) {
  event.preventDefault();
  const email = document.getElementById('newUserEmail').value.trim();
  const found = peopleFound.find(p => p.email && p.email.toLowerCase() === email.toLowerCase());
  const name = document.getElementById('newUserName').value.trim() || (found ? found.name : '');
  const role = document.getElementById('newUserRole').value;
  call('api_saveUser', { email, name, role, active: true }).then(users => {
    data.users = users;
    document.getElementById('newUserEmail').value = '';
    document.getElementById('newUserName').value = '';
    renderUsers();
    renderMembers();
    showToast(t('admin.saved'));
  }).catch(fail);
}

function updateUser(encEmail, patch) {
  const email = decodeURIComponent(encEmail);
  const u = data.users.find(x => x.email === email);
  if (!u) return;
  call('api_saveUser', Object.assign({ email: u.email, name: u.name, role: u.role, active: u.active }, patch)).then(users => {
    data.users = users;
    renderUsers();
    showToast(t('admin.saved'));
  }).catch(e => { fail(e); renderUsers(); });
}

function deleteUser(encEmail) {
  const email = decodeURIComponent(encEmail);
  if (!confirm(t('admin.confirmRemoveUser', { email }))) return;
  call('api_deleteUser', email).then(res => {
    data.users = res.users;
    data.members = res.members;
    renderUsers();
    renderProjects();
    renderMembers();
  }).catch(fail);
}

function renderProjects() {
  const filter = document.getElementById('projectFilter').value.trim().toLowerCase();
  const counts = {};
  data.members.forEach(m => { counts[m.projectLabelId] = (counts[m.projectLabelId] || 0) + 1; });
  const projects = data.projects
    .filter(p => !filter || p.name.toLowerCase().indexOf(filter) >= 0)
    // Les projets qui ont déjà des membres d'abord.
    .sort((a, b) => ((counts[b.id] ? 1 : 0) - (counts[a.id] ? 1 : 0)) || a.name.localeCompare(b.name));
  document.getElementById('projectList').innerHTML = projects.map(p => {
    const style = p.backgroundColor ? ` style="background:${escapeHtml(p.backgroundColor)};color:${escapeHtml(p.textColor || '#000')}"` : '';
    return `<button type="button" class="project-chip${p.id === selectedProjectId ? ' selected' : ''}"${style} onclick="selectProject('${encodeURIComponent(p.id)}')">${escapeHtml(p.name)}${counts[p.id] ? `<span class="count">· ${counts[p.id]}</span>` : ''}</button>`;
  }).join('');
}

function selectProject(encId) {
  selectedProjectId = decodeURIComponent(encId);
  renderProjects();
  renderMembers();
}

function roleOptions(selected) {
  return ['admin', 'editor', 'viewer'].map(r => `<option value="${r}"${r === selected ? ' selected' : ''}>${t('prole.' + r)}</option>`).join('');
}

function renderMembers() {
  const box = document.getElementById('projectMembers');
  const project = data.projects.find(p => p.id === selectedProjectId);
  if (!project) { box.innerHTML = `<p class="admin-empty">${t('admin.pickProject')}</p>`; return; }
  const members = data.members.filter(m => m.projectLabelId === project.id);
  const pid = encodeURIComponent(project.id);
  const rows = members.map(m => {
    const enc = encodeURIComponent(m.email);
    return `<tr><td>${escapeHtml(m.email)}</td><td>${escapeHtml(userName(m.email))}</td>
      <td><select onchange="saveMember('${pid}', '${enc}', this.value)">${roleOptions(m.role)}</select></td>
      <td><button class="link-danger" onclick="deleteMember('${pid}', '${enc}')">${t('admin.remove')}</button></td></tr>`;
  }).join('');
  const candidates = [data.deployer].concat(data.users.filter(u => u.active).map(u => u.email))
    .filter((e, i, all) => all.indexOf(e) === i && !members.some(m => m.email === e));
  box.innerHTML = `<h3>${escapeHtml(project.name)}</h3>
    ${members.length ? `<table class="admin-table"><thead><tr><th>${t('admin.email')}</th><th>${t('admin.name')}</th><th>${t('admin.role')}</th><th></th></tr></thead><tbody>${rows}</tbody></table>` : `<p class="admin-empty">${t('admin.noMembers')}</p>`}
    <form class="member-form" onsubmit="addMember(event)">
      <select id="newMemberEmail" required><option value="">${t('admin.pickUser')}</option>${candidates.map(e => `<option value="${escapeHtml(e)}">${escapeHtml(userName(e) ? userName(e) + ' · ' + e : e)}</option>`).join('')}</select>
      <select id="newMemberRole">${roleOptions('editor')}</select>
      <button type="submit" class="btn-primary">${t('admin.addMember')}</button>
    </form>`;
}

function addMember(event) {
  event.preventDefault();
  const email = document.getElementById('newMemberEmail').value;
  if (!email) return;
  saveMember(encodeURIComponent(selectedProjectId), encodeURIComponent(email), document.getElementById('newMemberRole').value);
}

function saveMember(encProject, encEmail, role) {
  const projectLabelId = decodeURIComponent(encProject);
  const project = data.projects.find(p => p.id === projectLabelId);
  call('api_saveProjectMember', { projectLabelId, project: project ? project.name : '', email: decodeURIComponent(encEmail), role }).then(members => {
    data.members = mergeMembers(members);
    renderProjects();
    renderMembers();
    showToast(t('admin.saved'));
  }).catch(e => { fail(e); renderMembers(); });
}

function deleteMember(encProject, encEmail) {
  call('api_deleteProjectMember', decodeURIComponent(encProject), decodeURIComponent(encEmail)).then(members => {
    data.members = mergeMembers(members);
    renderProjects();
    renderMembers();
  }).catch(fail);
}

/** Le serveur renvoie toute la liste ; un admin de projet ne garde que celle des projets qu'il gère. */
function mergeMembers(all) {
  if (data.me.globalRole === 'admin') return all;
  const ids = data.projects.map(p => p.id);
  return all.filter(m => ids.indexOf(m.projectLabelId) >= 0);
}
