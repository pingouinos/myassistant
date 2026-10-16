// Page provisoire de `projects` : session, projets, membres et utilisateurs.
// Les vues Kanban et Gantt viendront à l'étape 4 (DECISIONS.md D-030).
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var ROLE = { admin: 'Admin', editor: 'Éditeur', viewer: 'Lecteur', member: 'Membre' };
  var state = { session: null, project: null };

  function call(fn) {
    var args = Array.prototype.slice.call(arguments, 1);
    return new Promise(function (resolve, reject) {
      var runner = google.script.run.withSuccessHandler(resolve).withFailureHandler(reject);
      runner[fn].apply(runner, args);
    });
  }

  function showError(err) {
    $('error').textContent = err ? (err.message || String(err)) : '';
    $('error').hidden = !err;
  }

  function el(tag, text, attrs) {
    var node = document.createElement(tag);
    if (text) node.textContent = text;
    Object.keys(attrs || {}).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    return node;
  }

  function renderSession(s) {
    state.session = s;
    $('who').textContent = s.email + (s.globalRole === 'admin' ? ' · admin' : '');
    $('setup').hidden = !s.setupError;
    $('setupText').textContent = s.setupError;
    $('installBtn').hidden = !/pas encore installée/.test(s.setupError);
    $('projectsPanel').hidden = !!s.setupError;
    $('createForm').hidden = s.globalRole !== 'admin';
    $('noProjects').hidden = s.projects.length > 0;
    var list = $('projects');
    list.innerHTML = '';
    s.projects.forEach(function (p) {
      var li = el('li');
      var a = el('a', '', { href: BOOT.appUrl + '?projet=' + encodeURIComponent(p.code) });
      var dot = el('span', '', { 'class': 'dot' });
      if (p.color) dot.style.background = p.color;
      a.appendChild(dot);
      a.appendChild(document.createTextNode(p.name + ' (' + p.code + ')'));
      li.appendChild(a);
      li.appendChild(el('span', ROLE[p.role], { 'class': 'muted' }));
      list.appendChild(li);
    });
    $('usersPanel').hidden = s.globalRole !== 'admin';
    if (s.globalRole === 'admin') call('api_listUsers').then(renderUsers, showError);
  }

  function renderProject(p) {
    state.project = p;
    $('projectPanel').hidden = false;
    $('projectName').textContent = p.name + ' (' + p.code + ')';
    $('projectMeta').innerHTML = '';
    $('projectMeta').appendChild(document.createTextNode('Ton rôle : ' + ROLE[p.role] + ' · '));
    $('projectMeta').appendChild(el('a', 'Ouvrir le classeur', { href: p.workbookUrl, target: '_blank' }));
    $('membersBox').hidden = p.role !== 'admin';
    renderMembers(p.members);
  }

  function renderMembers(members) {
    var list = $('members');
    list.innerHTML = '';
    members.forEach(function (m) {
      var li = el('li');
      li.appendChild(el('span', m.email + ' · ' + ROLE[m.role]));
      var btn = el('button', 'Retirer', { 'class': 'link', type: 'button' });
      btn.onclick = function () {
        call('api_deleteMember', state.project.code, m.email).then(renderMembers, showError);
      };
      li.appendChild(btn);
      list.appendChild(li);
    });
  }

  function renderUsers(users) {
    var list = $('users');
    list.innerHTML = '';
    users.forEach(function (u) {
      list.appendChild(el('li', u.email + ' · ' + ROLE[u.role] + (u.active ? '' : ' · inactif')));
    });
  }

  function formValues(form) {
    var out = {};
    Array.prototype.forEach.call(form.elements, function (f) { if (f.name) out[f.name] = f.value; });
    return out;
  }

  $('installBtn').onclick = function () { call('api_install').then(renderSession, showError); };
  $('createForm').onsubmit = function (e) {
    e.preventDefault();
    call('api_createProject', formValues(e.target)).then(function (p) {
      window.top.location.href = BOOT.appUrl + '?projet=' + encodeURIComponent(p.code);
    }, showError);
  };
  $('memberForm').onsubmit = function (e) {
    e.preventDefault();
    call('api_saveMember', state.project.code, formValues(e.target)).then(function (m) { e.target.reset(); renderMembers(m); }, showError);
  };
  $('userForm').onsubmit = function (e) {
    e.preventDefault();
    call('api_saveUser', formValues(e.target)).then(function (u) { e.target.reset(); renderUsers(u); }, showError);
  };

  $('build').textContent = 'Build ' + BOOT.build;
  call('api_getSession').then(function (s) {
    renderSession(s);
    if (BOOT.project && !s.setupError) call('api_getProject', BOOT.project).then(renderProject, showError);
  }, showError);
})();
