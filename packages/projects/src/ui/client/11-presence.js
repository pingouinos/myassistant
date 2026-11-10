// --- Présence : qui est sur le projet ouvert, et qui l'a modifié ------------------

// Un signal par minute tant que l'onglet est visible, toutes les cinq minutes en
// arrière-plan (service/presence.ts). Il porte la vue, la carte ouverte et la
// révision du tableau affiché ; la réponse donne les autres personnes présentes
// et celles qui ont écrit depuis. Jamais en mode intégré.
const PRESENCE_ACTIVE_MS = 60000;
const PRESENCE_IDLE_MS = 300000;
const PRESENCE_MAX_FACES = 3;
const PRESENCE_COLORS = ['#c2410c', '#7c3aed', '#0f766e', '#be185d', '#4d7c0f', '#1d4ed8', '#b45309', '#0e7490', '#9333ea', '#be123c'];
let presenceTimer = null;
let presenceBusy = false;
let presenceFailures = 0;
let presencePeople = [];
let presenceCode = '';
let hiddenSince = 0;
/** Révision retenue quand on ferme le bandeau sans rafraîchir : seules les écritures suivantes le rouvrent. */
let staleIgnoredRev = 0;

function presenceColor(email) {
  let h = 0;
  for (let i = 0; i < email.length; i++) h = (h * 31 + email.charCodeAt(i)) >>> 0;
  return PRESENCE_COLORS[h % PRESENCE_COLORS.length];
}

function presenceAvatar(p, extra) {
  return `<span class="pres-av${p.idle ? ' idle' : ''}${extra ? ' ' + extra : ''}" style="background:${presenceColor(p.email || p.name)}" title="${escapeHtml(p.name)}">${escapeHtml(initials(p.name))}</span>`;
}

function startPresence() {
  if (EMBED) return;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hiddenSince = Date.now(); schedulePresence(1000); } else { hiddenSince = 0; schedulePresence(300); }
  });
  const faces = document.getElementById('presenceFaces');
  const pop = document.getElementById('presencePop');
  faces.addEventListener('click', e => {
    e.stopPropagation();
    pop.hidden = !pop.hidden;
    faces.setAttribute('aria-expanded', String(!pop.hidden));
  });
  pop.addEventListener('click', e => {
    const link = e.target.closest('[data-card]');
    if (!link) return;
    pop.hidden = true;
    faces.setAttribute('aria-expanded', 'false');
    openTask(link.getAttribute('data-card'));
  });
  document.addEventListener('click', e => {
    if (pop.hidden || e.target.closest('#presence')) return;
    pop.hidden = true;
    faces.setAttribute('aria-expanded', 'false');
  });
  document.getElementById('staleRefresh').addEventListener('click', () => {
    document.getElementById('staleBar').hidden = true;
    loadBoard(false);
  });
  document.getElementById('staleDismiss').addEventListener('click', () => {
    document.getElementById('staleBar').hidden = true;
    staleIgnoredRev = Number(document.getElementById('staleBar').getAttribute('data-rev')) || 0;
  });
  schedulePresence(PRESENCE_ACTIVE_MS);
}

function schedulePresence(ms) {
  if (EMBED) return;
  clearTimeout(presenceTimer);
  presenceTimer = setTimeout(sendPresence, ms);
}

/** Signal anticipé : projet changé, carte ouverte. */
function nudgePresence() {
  schedulePresence(400);
}

function sendPresence() {
  const next = () => schedulePresence(document.hidden ? PRESENCE_IDLE_MS : PRESENCE_ACTIVE_MS * Math.min(1 + presenceFailures, 10));
  if (presenceBusy || !currentCode || !board || board.project.code !== currentCode) { next(); return; }
  presenceBusy = true;
  const code = currentCode;
  const sentBoard = board;
  const state = {
    view: currentView,
    card: currentTask && currentTask.id ? currentTask.id : '',
    idle: document.hidden,
    idleMs: hiddenSince ? Date.now() - hiddenSince : 0,
    rev: Math.max(board.rev || 0, staleIgnoredRev)
  };
  run('heartbeat', code, state).then(res => {
    presenceBusy = false;
    presenceFailures = 0;
    // Tableau rechargé entre-temps : ses modifications y sont déjà, seul « qui est là » compte.
    if (code === currentCode) showPresence(sentBoard === board ? res : Object.assign({}, res, { changedBy: [] }));
    next();
  }, () => {
    // Pas de message : la présence est un plus, elle se tait et réessaie plus tard.
    presenceBusy = false;
    presenceFailures++;
    next();
  });
}

/** Changement de projet : rien n'est affiché tant que le premier signal n'a pas répondu. */
function resetPresence() {
  presencePeople = [];
  presenceCode = currentCode;
  staleIgnoredRev = 0;
  document.getElementById('presence').hidden = true;
  document.getElementById('presencePop').hidden = true;
  document.getElementById('staleBar').hidden = true;
  renderAlsoOpen();
}

function showPresence(res) {
  if (presenceCode !== currentCode) resetPresence();
  presencePeople = res.people || [];
  renderPresence();
  renderStale(res.changedBy || [], res.rev || 0);
  renderAlsoOpen();
}

/** Où est la personne : sa carte ouverte (cliquable), sa vue, ou son onglet en arrière-plan. */
function presenceWhere(p) {
  if (p.idle) return `<div class="pres-where">${escapeHtml(t('presence.idle', { n: p.idleMinutes || 0 }))}</div>`;
  const card = p.card && tree.byId.get(p.card);
  if (card) return `<div class="pres-where link" data-card="${escapeHtml(card.id)}">${escapeHtml(t('presence.card', { title: card.title }))}</div>`;
  const names = { kanban: 'Kanban', gantt: 'Gantt' };
  return `<div class="pres-where">${escapeHtml(names[p.view] || t('view.' + (p.view || 'kanban')))}</div>`;
}

function renderPresence() {
  const box = document.getElementById('presence');
  const people = presencePeople;
  box.hidden = !people.length;
  if (!people.length) { document.getElementById('presencePop').hidden = true; return; }
  const shown = people.length > PRESENCE_MAX_FACES + 1 ? people.slice(0, PRESENCE_MAX_FACES) : people;
  const more = people.length - shown.length;
  document.getElementById('presenceFaces').innerHTML = shown.map(p => presenceAvatar(p)).join('')
    + (more ? `<span class="pres-more">+${more}</span>` : '');
  const project = board && board.project ? board.project.name : '';
  document.getElementById('presencePop').innerHTML = `<h4>${escapeHtml(t('presence.title', { project }))}</h4>`
    + people.map(p => `<div class="pres-row">${presenceAvatar(p)}<div class="pres-who"><div class="pres-name">${escapeHtml(p.name)}</div>${presenceWhere(p)}</div></div>`).join('')
    + `<div class="pres-foot">${escapeHtml(t('presence.foot'))}</div>`;
}

function staleText(names) {
  if (names.length === 1) return t('stale.one', { a: names[0] });
  if (names.length === 2) return t('stale.two', { a: names[0], b: names[1] });
  return t('stale.many', { a: names[0], n: names.length - 1 });
}

function renderStale(names, rev) {
  const bar = document.getElementById('staleBar');
  if (!names.length) { bar.hidden = true; return; }
  bar.setAttribute('data-rev', String(rev));
  document.getElementById('staleFaces').innerHTML = names.slice(0, 3).map(n => presenceAvatar({ name: n, email: emailOfName(n) })).join('');
  document.getElementById('staleText').textContent = staleText(names);
  bar.hidden = false;
}

/** Couleur d'avatar identique à celle de l'en-tête quand la personne y figure. */
function emailOfName(name) {
  const p = presencePeople.find(x => x.name === name);
  return p ? p.email : name;
}

/** Tableau rechargé : à jour, le bandeau n'a plus lieu d'être. */
function presenceBoardLoaded() {
  document.getElementById('staleBar').hidden = true;
  staleIgnoredRev = 0;
  if (presencePeople.length) renderPresence();
}

/** Bandeau de la fiche : les autres personnes qui ont cette carte ouverte. */
function renderAlsoOpen() {
  const box = document.getElementById('alsoOpen');
  const id = currentTask && currentTask.id;
  const others = id ? presencePeople.filter(p => p.card === id && !p.idle) : [];
  box.hidden = !others.length;
  if (!others.length) return;
  const names = others.map(p => p.name);
  const text = names.length === 1 ? t('alsoOpen.one', { a: names[0] }) : t('alsoOpen.many', { list: names.join(', ') });
  const strong = escapeHtml(names.length === 1 ? names[0] : names.join(', '));
  box.innerHTML = others.slice(0, 3).map(p => presenceAvatar(p)).join('') + `<span>${escapeHtml(text).replace(strong, '<b>' + strong + '</b>')}</span>`;
}
