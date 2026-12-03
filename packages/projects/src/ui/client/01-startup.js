// --- Appels serveur -------------------------------------------------------------

// Sheets répond souvent en plusieurs secondes : une pastille signale chaque appel en cours
// (« Enregistrement… » dès qu'une écriture attend), et quitter la page pendant une écriture
// demande confirmation (au mieux : le bac à sable Apps Script peut ne pas relayer l'alerte).
const SILENT_CALLS = ['searchPeople', 'getCurrentUser', 'heartbeat'];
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

/** google.script.run en promesse : run('getBoard', code) appelle api_getBoard(code). */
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
  const message = (err && err.message) || String(err);
  const link = mailAuthLink(message);
  if (link !== null) { showMailAuth(link); return; }
  showToast(t('toast.error', { message }), true);
}

/** Responsables non prévenus faute d'autorisation : le bandeau le dit et propose de l'accorder. */
function reportUnsentMails(res) {
  if (!res || !res.mailAuthError) return false;
  showMailAuth(mailAuthLink(res.mailAuthError), t('task.unnotified', { list: (res.unnotified || []).join(', ') }));
  return true;
}

// --- Autorisation d'envoyer des e-mails -------------------------------------------
// Le serveur joint `[mail-auth:URL]` à son message quand le compte connecté n'a
// pas encore accordé l'envoi d'e-mails : on en fait un bandeau avec un bouton
// qui ouvre l'écran de consentement Google (service/notify.ts).

const MAIL_AUTH_RE = /\[mail-auth:([^\]\s]*)\]/;

/** Lien d'autorisation contenu dans un message du serveur, ou null. */
function mailAuthLink(message) {
  const m = MAIL_AUTH_RE.exec(String(message || ''));
  return m ? m[1] : null;
}

function showMailAuth(url, lead) {
  let box = document.getElementById('mailAuth');
  if (!box) {
    box = document.createElement('div');
    box.id = 'mailAuth';
    box.className = 'mail-auth';
    box.setAttribute('role', 'alert');
    document.body.appendChild(box);
  }
  box.innerHTML = '<p>' + escapeHtml((lead ? lead + ' ' : '') + t('mailAuth.text')) + '</p>'
    + '<div class="mail-auth-actions">'
    + (url ? '<a class="mail-auth-go" target="_blank" rel="noopener" href="' + escapeHtml(url) + '">' + escapeHtml(t('mailAuth.button')) + '</a>' : '')
    + '<button type="button" class="mail-auth-close">' + escapeHtml(t('mailAuth.close')) + '</button></div>';
  box.querySelector('.mail-auth-close').addEventListener('click', () => box.remove());
}

// --- État -----------------------------------------------------------------------

const STATES = ['Not started', 'In progress', 'Waiting', 'Blocked', 'Done'];
const PRIORITIES = ['P0', 'P1', 'P2', 'P3'];
const PRIORITY_RANK = { P0: 0, P1: 1, P2: 2, P3: 3 };
const RECURRENCE_PATTERNS = ['Daily', 'Weekly', 'Monthly'];
const CHOICE_DEFAULTS = {
  type: ['Email', 'Meeting', 'Presentation', 'Files update']
};

let sessionInfo = null;
let me = '';
let currentCode = '';
let board = null;
let tree = { byId: new Map(), children: new Map(), roots: [] };
let currentView = 'kanban';
/** Espace « Modèles » : les vues et la fiche travaillent sur les modèles du projet (D-034). */
let templateSpace = false;
let ganttMounted = false;
let networkMounted = false;
let dashboardMounted = false;
let timelineMounted = false;
let workloadMounted = false;
let draggedId = null;
/** Cartes dépliées une à une en mode replié (clic sur le compteur). */
const openedCards = new Set();

const prefs = loadPrefs();
// Intégration (Google Sites…) : une seule vue, sans en-tête ni écriture, préférences intactes.
const EMBED = typeof BOOT !== 'undefined' && !!BOOT.embed;
const URL_VIEW = (typeof BOOT !== 'undefined' && BOOT.view) || '';
if (URL_VIEW && !EMBED) prefs.view = URL_VIEW;
// `&niveaux=`, `&zoom=`, `&couleur=`, `&critique=`, `&grille=` : présentation du premier Gantt affiché
// seulement, l'utilisateur garde la main ensuite.
let urlGantt = typeof BOOT !== 'undefined' ? bootGantt() : {};
// `&recherche=` et `&filtres=` (lien « Partager ») : appliqués à l'ouverture du projet de l'URL.
let urlFilters = typeof BOOT !== 'undefined' && (BOOT.search || (BOOT.query && BOOT.query.length))
  ? { search: String(BOOT.search || ''), rows: (BOOT.query || []).slice() } : null;
// Ce que fait la recherche dans les vues : « reduce » (Narrow, n'y laisser que les trouvées)
// ou « locate » (Locate : tout garder, surligner, centrer). `&reperer=1` l'impose à l'ouverture sans le retenir.
let searchMode = typeof BOOT !== 'undefined' && BOOT.locate ? 'locate' : prefs.searchMode;
const filters = emptyFilters();

/** Filtres vides ; seule source de leur forme (un champ texte remis à [] cassait le chargement). */
function emptyFilters() {
  return { search: '', rows: [] };
}

/** Réglages du Gantt passés dans l'URL ; absents : ceux retenus par le navigateur. */
function bootGantt() {
  return { level: BOOT.level, zoom: BOOT.zoom || '', colorBy: BOOT.colorBy || '', critical: BOOT.critical, grid: BOOT.grid };
}

function clearFilters() {
  Object.assign(filters, emptyFilters());
  document.getElementById('filterSearch').value = '';
}

function loadPrefs() {
  try {
    const p = JSON.parse(readStored(PREFS_KEY) || '{}');
    return { subtaskMode: p.subtaskMode || 'collapsed', sort: p.sort || 'priority', view: p.view || 'kanban', project: p.project || '', recent: Array.isArray(p.recent) ? p.recent.map(String) : [], cfHideEmpty: !!p.cfHideEmpty, cfClosed: !!p.cfClosed, activityFeed: p.activityFeed || 'comments', searchMode: p.searchMode === 'locate' ? 'locate' : 'reduce' };
  } catch (e) {
    return { subtaskMode: 'collapsed', sort: 'priority', view: 'kanban', project: '', recent: [], cfHideEmpty: false, cfClosed: false, activityFeed: 'comments', searchMode: 'reduce' };
  }
}

function savePrefs() {
  writeStored(PREFS_KEY, JSON.stringify(prefs));
}

function canEdit() {
  return !EMBED && !!(board && board.project && board.project.role !== 'viewer');
}

/** Dernier argument des appels sur les tâches : l'espace où ils s'appliquent. */
function space() {
  return templateSpace ? 'templates' : '';
}

// --- Arbre (mêmes règles que model/tree.ts) -------------------------------------

function buildTree(tasks) {
  const byId = new Map();
  tasks.forEach(task => byId.set(task.id, task));
  const children = new Map();
  const roots = [];
  tasks.forEach(task => {
    let parent = task.parentId && byId.get(task.parentId);
    // Boucle ou parent supprimé : la tâche remonte à la racine.
    for (let p = parent, guard = 0; p && guard < 10; p = byId.get(p.parentId), guard++) {
      if (p.id === task.id) { parent = null; break; }
    }
    if (parent) {
      if (!children.has(parent.id)) children.set(parent.id, []);
      children.get(parent.id).push(task);
    } else {
      roots.push(task);
    }
  });
  return { byId, children, roots };
}

function kids(id) {
  return tree.children.get(id) || [];
}

function parentOf(task) {
  const p = task && task.parentId ? tree.byId.get(task.parentId) : null;
  return p && kids(p.id).indexOf(task) >= 0 ? p : null;
}

function ancestorsOf(task) {
  const out = [];
  for (let p = parentOf(task); p && out.length < 10; p = parentOf(p)) out.unshift(p);
  return out;
}

function descendantsOf(id) {
  const out = [];
  const walk = x => kids(x).forEach(c => { out.push(c); walk(c.id); });
  walk(id);
  return out;
}

function depthOf(task) {
  return ancestorsOf(task).length + 1;
}

function heightOf(id) {
  const k = kids(id);
  return k.length ? 1 + Math.max.apply(null, k.map(c => heightOf(c.id))) : 1;
}

function isDone(task) {
  return task.state === 'Done';
}

// --- Démarrage ------------------------------------------------------------------

// Juste après l'écran d'autorisation de Google, le premier appel au serveur
// échoue parfois, le temps que l'accord soit pris en compte : on réessaie
// quelques secondes plus tard au lieu d'obliger à recharger la page.
const BOOT_RETRIES = 3;

function runAtBoot(name, retries) {
  return run(name).catch(err => {
    if (!retries) throw err;
    const wait = 1000 * (BOOT_RETRIES - retries + 1);
    return new Promise(resolve => setTimeout(resolve, wait)).then(() => runAtBoot(name, retries - 1));
  });
}

/** Si l'ouverture échoue malgré tout : un bouton qui recharge l'appli sur le même projet. */
function reloadButton() {
  const base = typeof BOOT !== 'undefined' && BOOT.appUrl ? BOOT.appUrl : '';
  if (!base) return [];
  const code = BOOT.project ? (base.indexOf('?') >= 0 ? '&' : '?') + 'projet=' + encodeURIComponent(BOOT.project) : '';
  return [{ label: t('boot.reload'), href: base + code }];
}

function boot() {
  showBuildVersion();
  if (EMBED) setupEmbed();
  applyTranslations();
  fillStateSelect();
  wireEvents();
  document.getElementById('subtaskMode').value = prefs.subtaskMode;
  document.getElementById('sortSelect').value = prefs.sort;
  prefetchBoard();
  runAtBoot('getSession', BOOT_RETRIES).then(onSession, err => showEmpty(err.message || String(err), reloadButton()));
  run('getCurrentUser').then(showUserBadge, () => undefined);
  wireUserMenu();
  wireHelp();
  wireReleases();
  wireTrash();
  wireUndo();
  wireImport();
  startPresence();
}

// Le tableau du projet attendu (lien `?projet=`, sinon le dernier ouvert) est demandé
// en même temps que la session, au lieu d'attendre sa réponse : un aller-retour de
// moins à l'ouverture. Le serveur revérifie les droits ; si la session ouvre un autre
// projet, la réponse est ignorée.
let prefetched = null;

function prefetchBoard() {
  const code = String((typeof BOOT !== 'undefined' && BOOT.project) || prefs.project || '').toUpperCase();
  if (!code) return;
  const promise = run('getBoard', code, '');
  promise.catch(() => undefined); // l'échec est traité (ou ignoré) par loadBoard
  prefetched = { code, promise };
}

/** Le tableau demandé au démarrage s'il est celui qu'on ouvre ; une seule fois, et redemandé s'il a échoué. */
function takePrefetched(code) {
  const pre = prefetched;
  prefetched = null;
  if (!pre || pre.code !== code || templateSpace) return null;
  return pre.promise.catch(() => run('getBoard', code, space()));
}

function onSession(s) {
  sessionInfo = s;
  me = s.email;
  if (document.getElementById('userBadge').hidden && s.email) showUserBadge({ email: s.email, name: '', photoUrl: '' });
  showAdminLink();
  showTasksControls(s);
  // Installer fait de soi l'administrateur : seulement pour qui a déployé le script (revérifié côté serveur).
  if (s.setupStep && !s.canInstall) { showEmpty(t('setup.notAllowed')); return; }
  if (s.setupStep === 'workbook') { showSetup(); return; }
  // Accès aux classeurs décoché sur l'écran de Google : le redemander, puis recharger.
  if (s.authUrl) {
    showEmpty(t('auth.missing', { email: s.email }), [{ label: t('auth.button'), href: s.authUrl, newTab: true }].concat(reloadButton()));
    return;
  }
  if (s.setupError) {
    showEmpty(s.setupError, s.setupStep === 'users' ? [{ label: t('setup.install'), onClick: btn => handleInstall(btn) }] : []);
    return;
  }
  fillProjectSelect();
  if (!s.projects.length) {
    const admin = s.globalRole === 'admin';
    let message = t(admin ? 'project.noneAdmin' : 'project.none');
    if (!admin) message += ' ' + t('project.account', { email: s.email });
    if (s.refused && s.refused.length) message += ' ' + t('project.refused', { list: s.refused.map(r => r.code + ' (' + r.error + ')').join(' ; ') });
    showEmpty(message, admin && adminUrl() ? [{ label: t('project.openAdmin'), href: adminUrl() }] : []);
    return;
  }
  const wanted = String((typeof BOOT !== 'undefined' && BOOT.project) || '').toUpperCase();
  const known = code => s.projects.some(p => p.code === code);
  if (wanted && !known(wanted)) showToast(t('project.unknown', { code: wanted }), true);
  const code = known(wanted) ? wanted : known(prefs.project) ? prefs.project : s.projects[0].code;
  // `&carte=ID` (lien de l'e-mail envoyé au responsable) ouvre cette carte une fois le tableau chargé.
  const card = !EMBED && code === wanted ? String((typeof BOOT !== 'undefined' && BOOT.card) || '') : '';
  // Le compte « À trier » attend le tableau : il lit toutes les listes Google et ne doit pas le retarder.
  const initial = code === wanted ? urlFilters : null;
  urlFilters = null;
  openProject(code, initial).then(() => {
    if (card && board && board.project.code === code) {
      if (tree.byId.has(card)) openTask(card);
      else showToast(t('task.unknownCard'), true);
    }
    if (!EMBED && isTasksEditor(s)) refreshInboxCount();
  });
}

/** Build déployé (commit et date du bundle), pour vérifier qu'on a collé le bon. */
function showBuildVersion() {
  const sha = typeof BOOT !== 'undefined' && BOOT.build ? String(BOOT.build) : '';
  const date = typeof BOOT !== 'undefined' && BOOT.buildDate ? String(BOOT.buildDate) : '';
  const release = typeof BOOT !== 'undefined' && BOOT.releasesLatest ? Number(BOOT.releasesLatest) : 0;
  const day = date ? ' · ' + date.slice(0, 10) : '';
  // Numéro lisible : celui de la dernière note de version ; le commit exact reste au survol.
  const label = release ? 'Version ' + release : (sha ? 'Build ' + sha : '');
  document.querySelectorAll('.build-version').forEach(el => {
    el.textContent = label ? label + day : '';
    el.title = sha ? 'Build ' + sha + (date ? ' · ' + date.replace('T', ' ').slice(0, 16) + ' UTC' : '') : '';
  });
}

/** Mode intégré : l'en-tête disparaît, un lien discret ouvre l'appli complète dans un onglet. */
function setupEmbed() {
  document.body.classList.add('embed');
  const base = typeof BOOT !== 'undefined' && BOOT.appUrl ? BOOT.appUrl : '';
  if (!base) return;
  const link = document.createElement('a');
  link.id = 'embedOpen';
  link.className = 'embed-open';
  link.target = '_blank';
  link.rel = 'noopener';
  link.setAttribute('data-i18n', 'embed.open');
  document.body.appendChild(link);
}

function updateEmbedLink() {
  const link = document.getElementById('embedOpen');
  if (!link) return;
  // Le cadre ne change ni ses filtres ni son Gantt : ceux de son URL suffisent.
  const url = viewUrl(currentView, bootGantt(), false);
  if (url) link.href = url;
}

const URL_ZOOMS = { day: 'jour', week: 'semaine', month: 'mois', quarter: 'trimestre', year: 'annee' };
const URL_COLORS = { lot: 'lot', tag: 'tag', owner: 'porteur', state: 'statut', priority: 'criticite' };

/** Recherche avancée en lignes `[liaison, champ, opérateur, valeur, valeur2]`, sans les vides de fin (lu par parseQueryRows). */
function queryParam(rows) {
  return JSON.stringify(rows.map(row => {
    const out = [row.join === 'or' ? 'or' : 'and', row.field, row.op, row.value, row.value2 || ''];
    while (out.length > 3 && (out[out.length - 1] === '' || out[out.length - 1] === undefined)) out.pop();
    return out;
  }));
}

/**
 * Lien qui rouvre le projet sur cette vue, avec la recherche, la recherche avancée et
 * les réglages du Gantt (`gantt` : ceux de ProjectsGantt.settings()) ; `embed` pour un site.
 */
function viewUrl(view, gantt, embed) {
  const base = typeof BOOT !== 'undefined' && BOOT.appUrl ? BOOT.appUrl : '';
  if (!base || !currentCode) return '';
  const p = [['projet', currentCode], ['vue', view === 'network' ? 'graphe' : view === 'dashboard' ? 'tableau' : view === 'list' ? 'liste' : view === 'workload' ? 'charge' : view]];
  const g = gantt || {};
  if (view === 'gantt') {
    if (URL_ZOOMS[g.zoom]) p.push(['zoom', URL_ZOOMS[g.zoom]]);
    if (typeof g.level === 'number') p.push(['niveaux', g.level === 0 ? 'tous' : String(g.level)]);
    if (URL_COLORS[g.colorBy]) p.push(['couleur', URL_COLORS[g.colorBy]]);
    if (typeof g.critical === 'boolean') p.push(['critique', g.critical ? '1' : '0']);
    if (typeof g.grid === 'boolean') p.push(['grille', g.grid ? '1' : '0']);
  }
  if (filters.search.trim()) p.push(['recherche', filters.search.trim()]);
  const rows = activeRows();
  if (rows.length) p.push(['filtres', queryParam(rows)]);
  if (searchMode === 'locate' && hasActiveFilters() && ['dashboard', 'workload'].indexOf(view) < 0) p.push(['reperer', '1']);
  if (embed) p.push(['embed', '1']);
  return base + (base.indexOf('?') >= 0 ? '&' : '?') + p.map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&');
}

/** Google Tasks ne sert qu'à qui est éditeur ou admin d'au moins un projet (revérifié côté serveur). */
function isTasksEditor(s) {
  return !s.setupError && s.projects.some(p => p.role === 'admin' || p.role === 'editor');
}

function showTasksControls(s) {
  const on = isTasksEditor(s);
  tasksImport = on;
  updateImportMenu();
  document.getElementById('autoSyncRow').hidden = !on;
}

/** `source` : lien d'un classeur existant ; vide, le classeur central est créé (ou celui déjà configuré est préparé). */
function handleInstall(btn, source) {
  const label = btn.textContent;
  setBusy(btn, true);
  btn.textContent = t('setup.installing');
  run('install', source || '').then(s => { showToast(t('setup.done')); onSession(s); }, err => { setBusy(btn, false); btn.textContent = label; failure(err); });
}

const SETUP_ICONS = {
  logo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"></rect><path d="M8 7v7"></path><path d="M12 7v4"></path><path d="M16 7v9"></path></svg>',
  create: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"></path><path d="M14 3v6h6"></path><path d="M12 12v6"></path><path d="M9 15h6"></path></svg>',
  link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"></path><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"></path></svg>',
  shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>'
};

/** Premier lancement : aucun classeur central configuré. */
function showSetup() {
  showEmpty('');
  const box = document.getElementById('emptyState');
  const steps = ['setup.step1', 'setup.step2', 'setup.step3']
    .map((k, i) => `<li class="${i === 0 ? 'active' : ''}"><span class="setup-step-num">${i + 1}</span>${escapeHtml(t(k))}</li>`).join('');
  box.innerHTML = `
    <div class="setup-card">
      <div class="setup-head">
        <span class="setup-logo">${SETUP_ICONS.logo}</span>
        <div>
          <div class="setup-eyebrow">${escapeHtml(t('setup.eyebrow'))}</div>
          <h2 class="setup-title">${escapeHtml(t('setup.welcome'))}</h2>
        </div>
      </div>
      <p class="setup-intro">${escapeHtml(t('setup.intro'))}</p>
      <ol class="setup-steps">${steps}</ol>
      <div class="setup-options">
        <section class="setup-option recommended">
          <div class="setup-option-head"><span class="setup-option-icon">${SETUP_ICONS.create}</span><span class="setup-badge">${escapeHtml(t('setup.recommended'))}</span></div>
          <h3>${escapeHtml(t('setup.createTitle'))}</h3>
          <p>${escapeHtml(t('setup.createText'))}</p>
          <button type="button" class="btn-primary" id="setupCreate">${escapeHtml(t('setup.create'))}</button>
        </section>
        <section class="setup-option">
          <div class="setup-option-head"><span class="setup-option-icon">${SETUP_ICONS.link}</span></div>
          <h3>${escapeHtml(t('setup.existingTitle'))}</h3>
          <p>${escapeHtml(t('setup.existingText'))}</p>
          <input type="url" id="setupLink" placeholder="${escapeHtml(t('setup.existingPlaceholder'))}">
          <button type="button" class="btn-secondary" id="setupUse">${escapeHtml(t('setup.useExisting'))}</button>
        </section>
      </div>
      <p class="setup-footer">${SETUP_ICONS.shield}<span>${escapeHtml(t('setup.footer'))}</span></p>
    </div>`;
  box.classList.add('setup');
  const input = document.getElementById('setupLink');
  const use = document.getElementById('setupUse');
  document.getElementById('setupCreate').addEventListener('click', e => handleInstall(e.currentTarget));
  use.addEventListener('click', () => { if (input.value.trim()) handleInstall(use, input.value.trim()); else input.focus(); });
  input.addEventListener('keydown', e => { if (e.key === 'Enter') use.click(); });
}

function adminUrl() {
  const base = typeof BOOT !== 'undefined' && BOOT.appUrl ? BOOT.appUrl : '';
  return base ? base + (base.indexOf('?') >= 0 ? '&' : '?') + 'page=admin' : '';
}

/** L'administration sert à un admin de l'app ou d'au moins un projet. */
function showAdminLink() {
  const link = document.getElementById('adminLink');
  const url = adminUrl();
  const manages = sessionInfo && (sessionInfo.globalRole === 'admin' || sessionInfo.projects.some(p => p.role === 'admin'));
  link.hidden = !(url && manages);
  if (url) link.href = url;
}

function fillProjectSelect() {
  document.getElementById('projectPicker').hidden = !sessionInfo.projects.length;
  updateProjectButton();
}

/** `initial` : recherche et filtres à appliquer à l'ouverture (lien « Partager »). */
function openProject(code, initial) {
  currentCode = code;
  templateSpace = false;
  prefs.project = code;
  prefs.recent = [code].concat(prefs.recent.filter(c => c !== code)).slice(0, RECENT_PROJECTS);
  savePrefs();
  updateProjectButton();
  // L'URL du navigateur suit le projet ouvert : elle se partage telle quelle.
  if (!EMBED) {
    try { google.script.history.replace(null, { projet: code }); } catch (e) { /* hors Apps Script */ }
  }
  if (ganttMounted) unmountGantt(); // les droits peuvent changer d'un projet à l'autre
  if (networkMounted) unmountNetwork();
  if (dashboardMounted) unmountDashboard();
  if (timelineMounted) unmountTimeline();
  if (workloadMounted) unmountWorkload();
  clearFilters();
  if (initial) {
    filters.search = initial.search;
    filters.rows = initial.rows;
    document.getElementById('filterSearch').value = initial.search;
  }
  openedCards.clear();
  resetPresence();
  return loadBoard(true).then(res => { nudgePresence(); return res; });
}

// Chaque écriture recharge le tableau en arrière-plan ; avec la lenteur d'Apps Script, une
// réponse plus ancienne peut arriver après une plus récente. Seule la dernière demandée s'affiche,
// sinon un lien tout juste tiré dans le Gantt disparaîtrait de l'écran. Pour la même raison, on
// attend la fin des écritures du Gantt en cours : chacune redemande le tableau en finissant.
let boardRequest = 0;
let ganttWrites = 0;

/** Écriture lancée depuis le Gantt ; l'appelant recharge le tableau après, ou ici en cas d'échec. */
function ganttWrite(promise) {
  ganttWrites++;
  return promise.then(res => { ganttWrites--; return res; }, err => { ganttWrites--; loadBoard(false); throw err; });
}

function loadBoard(showSpinner) {
  if (showSpinner) setLoading(true);
  const code = currentCode;
  const request = ++boardRequest;
  return (takePrefetched(code) || run('getBoard', code, space())).then(b => {
    if (code !== currentCode || request !== boardRequest || ganttWrites) return;
    setBoard(b);
    setLoading(false);
  }).catch(err => {
    // Une erreur du serveur comme une erreur d'affichage : jamais de « Chargement… » sans fin.
    if (request !== boardRequest) return;
    setLoading(false);
    showEmpty(err.message || String(err));
  });
}

function setBoard(b) {
  board = b;
  tree = buildTree(board.tasks);
  presenceBoardLoaded();
  board.tasks.forEach(task => (task.owners || []).concat(task.watchers || []).forEach(p => { if (p.email) ownerEmails.set(p.name, p.email); }));
  document.getElementById('emptyState').hidden = true;
  document.getElementById('boardTools').hidden = false;
  document.getElementById('viewTabs').hidden = false;
  document.getElementById('btnNewTask').hidden = !canEdit();
  renderSpace();
  const badge = document.getElementById('roleBadge');
  badge.textContent = t('role.' + board.project.role);
  badge.className = 'role-badge role-' + board.project.role;
  badge.title = board.project.role === 'viewer' ? t('readonly.banner') : '';
  badge.hidden = false;
  renderFilters();
  switchView(EMBED ? URL_VIEW || 'gantt' : prefs.view, true);
}

/** Bouton « Modèles », bandeau et réglages propres à l'espace ouvert. */
function renderSpace() {
  if (templateSpace && !canEdit()) templateSpace = false;
  document.body.classList.toggle('templates-space', templateSpace);
  document.getElementById('templatesBanner').hidden = !templateSpace;
  document.getElementById('btnNewTask').textContent = t(templateSpace ? 'templates.new' : 'task.new');
  updateImportMenu();
  updateUndoButton();
}

/** Passe du projet à ses modèles et retour : mêmes vues, mêmes fiches, autre jeu de tâches. */
function setTemplateSpace(on) {
  if (on === templateSpace || (on && !canEdit())) return Promise.resolve();
  templateSpace = on;
  if (ganttMounted) unmountGantt();
  if (networkMounted) unmountNetwork();
  if (dashboardMounted) unmountDashboard();
  if (timelineMounted) unmountTimeline();
  if (workloadMounted) unmountWorkload();
  if (on && (currentView === 'dashboard' || currentView === 'timeline' || currentView === 'workload')) switchView('kanban'); // les modèles n'ont ni tableau de bord, ni timeline, ni charge
  viewedVersion = null;
  comparedVersion = null;
  vh.open = false;
  clearFilters();
  openedCards.clear();
  renderSpace();
  return loadBoard(true);
}

function setLoading(on) {
  document.getElementById('loadingOverlay').classList.toggle('visible', !!on);
  trackCall('', 0); // tant que le voile est là, il remplace la pastille
}

function showEmpty(message, buttons) {
  setLoading(false);
  document.getElementById('boardTools').hidden = true;
  document.getElementById('viewTabs').hidden = true;
  document.getElementById('kanbanView').hidden = true;
  document.getElementById('listView').hidden = true;
  document.getElementById('ganttView').hidden = true;
  document.getElementById('networkView').hidden = true;
  document.getElementById('dashboardView').hidden = true;
  document.getElementById('timelineView').hidden = true;
  document.getElementById('workloadView').hidden = true;
  const box = document.getElementById('emptyState');
  box.classList.remove('setup');
  box.innerHTML = `<p>${escapeHtml(message)}</p>`;
  (buttons || []).forEach(b => {
    const el = document.createElement(b.href ? 'a' : 'button');
    el.className = 'btn-primary';
    el.textContent = b.label;
    if (b.href) { el.href = b.href; el.target = b.newTab ? '_blank' : '_top'; if (b.newTab) el.rel = 'noopener'; } else { el.type = 'button'; el.addEventListener('click', () => b.onClick(el)); }
    box.appendChild(el);
  });
  box.hidden = false;
}

