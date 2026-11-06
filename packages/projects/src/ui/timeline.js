// Vue « Timeline » de projects : le projet vu comme un arbre de branches à
// l'horizontale. Une ligne centrale porte les jalons ; chaque lot (tâche d'un
// niveau choisi) est une branche qui part d'un jalon et rejoint un autre.
// Lecture seule. Contrat avec client.js :
//
//   window.ProjectsTimeline.mount(container, {
//     lang,              // 'fr' | 'en'
//     levelKey,          // clé du navigateur où retenir le niveau des lots (par projet)
//     dotKey,            // clé du navigateur où retenir le tag des points (par projet)
//     compareKey,        // clé du navigateur où retenir « Comparer à » (par projet)
//     listVersions(),    // Promise<VersionInfo[]> : versions figées du projet
//     loadCompare(ref),  // même contrat que le tableau de bord (dashboard.js)
//     onOpen(id)         // ouvre la fiche d'une tâche
//   });
//   window.ProjectsTimeline.render(board, keep);  // keep = {id: true} des tâches trouvées
//                                                 //   par les filtres, null sans filtre
//   window.ProjectsTimeline.unmount();
//
// Règles (partie pure ProjectsTimelineMap, testée dans timeline-map.test.ts) :
// - on part des lignes du Gantt (ProjectsGanttMap.mapBoard) : seules les tâches
//   « Au planning » datées comptent ;
// - le tronc porte tous les jalons au planning, triés par date ;
// - un lot est une tâche (pas un jalon) du niveau choisi, ou une tâche sans
//   enfant d'un niveau au-dessus. Ses membres : lui et ses descendants ;
// - les branches ne sont pas saisies, elles se déduisent des liens : un lot
//   part du jalon dont dépend directement l'un de ses membres ou de ses
//   ancêtres, ou d'un jalon qu'il contient à son début ; on garde le plus
//   tardif qui ne tombe pas après son début. Il rejoint de même le jalon
//   qu'alimentent ses membres, ou un jalon qu'il contient à sa fin (le plus
//   proche qui ne tombe pas avant sa fin). Sans jalon : la branche commence ou
//   finit en l'air, à ses propres dates ;
// - un lien d'un lot vers un autre est dessiné comme un raccord fin, de la
//   fin de la tâche qui précède au début de celle qui suit ;
// - une série de tâches récurrentes (une réunion) n'est pas un lot ;
// - le trait plein couvre l'avancement du lot (part de sa durée), le pointillé
//   le reste ;
// - les lots sont rangés au plus près du tronc, en haut puis en bas, deux lots
//   qui ne se chevauchent pas pouvant partager une rangée ;
// - avec un filtre, les jalons restent tous, seuls les lots dont un membre ou
//   un ancêtre est trouvé sont montrés ;
// - « Comparer à » : date de chaque jalon à ce moment-là (semaine dernière ou
//   version figée), avec la part subie, comme le tableau de bord.
//
// Ce fichier est inséré tel quel dans la page (loader "text" d'esbuild), il
// n'est pas un module.
(function (root) {
  'use strict';

  // ======================================================================
  // Partie pure : lignes du Gantt -> tronc, lots et rangées.
  // ======================================================================

  var PALETTE = ['#6e5dc6', '#1d7f8c', '#0c66e4', '#b65c00', '#22a06b', '#ae4787', '#c9372c', '#5b7f24', '#946f00', '#2a78d6'];
  var CURVE = 46;        // largeur (px) d'un embranchement
  var CHAR_WIDTH = 6.6;  // largeur moyenne d'un caractère du titre d'un lot (px)
  var LANE_GAP = 24;     // écart minimal entre deux lots d'une même rangée (px)

  function dayNum(iso) {
    var t = Date.parse(String(iso || '') + 'T00:00:00Z');
    return isNaN(t) ? null : Math.round(t / 86400000);
  }

  function addDays(iso, n) {
    var d = dayNum(iso);
    return d === null ? '' : new Date((d + n) * 86400000).toISOString().slice(0, 10);
  }

  function endOf(row) {
    if (row.unscheduled) return '';
    return row.kind === 'milestone' ? row.start : addDays(row.endExclusive, -1);
  }

  function laneTitle(row, pct) {
    return String(row.text || '') + ' · ' + pct + ' %';
  }

  /**
   * mapped : sortie de ProjectsGanttMap.mapBoard. opts :
   *   level (1…6, défaut 1), pxPerDay (défaut 4), dotTag (nom de tag en
   *   minuscules, '' = aucun point), tasks ({id: tâche} pour lire les tags),
   *   keep ({id: true} ou null), slips ({id jalon: {baseDate, shift, inherited}}).
   * Renvoie { start, end, today, milestones, lanes, rows: {up, down} }.
   */
  function layout(mapped, opts) {
    opts = opts || {};
    var level = Math.max(1, Math.min(6, Number(opts.level) || 1));
    var px = Number(opts.pxPerDay) > 0 ? Number(opts.pxPerDay) : 4;
    var tasks = opts.tasks || {};
    var keep = opts.keep || null;
    var slips = opts.slips || {};
    var dotTag = String(opts.dotTag || '').trim().toLowerCase();
    var rows = ((mapped && mapped.rows) || []).filter(function (r) { return !r.unscheduled; });
    var links = (mapped && mapped.links) || [];
    var byId = {};
    var children = {};
    rows.forEach(function (r) { byId[r.id] = r; });
    rows.forEach(function (r) {
      if (r.parent && byId[r.parent]) (children[r.parent] = children[r.parent] || []).push(r.id);
    });

    var milestones = rows.filter(function (r) { return r.kind === 'milestone'; }).map(function (r) {
      var s = slips[r.id] || null;
      return {
        id: r.id, title: r.text, date: r.start, done: !!r.done,
        baseDate: s && s.baseDate && s.shift ? s.baseDate : '',
        shift: s && s.shift ? s.shift : 0,
        inherited: s && s.inherited ? s.inherited : 0
      };
    }).sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : a.title.localeCompare(b.title); });
    var msById = {};
    milestones.forEach(function (m) { msById[m.id] = m; });

    var membersOf = function (id) {
      var out = [id];
      (children[id] || []).forEach(function (k) { out = out.concat(membersOf(k)); });
      return out;
    };
    var ancestorsOf = function (id) {
      var out = [];
      var p = byId[id] && byId[id].parent;
      while (p && byId[p]) { out.push(p); p = byId[p].parent; }
      return out;
    };

    var laneRows = rows.filter(function (r) {
      // Une série (réunion récurrente) et ses occurrences ne sont pas des lots.
      if (r.kind === 'milestone' || r.series || ancestorsOf(r.id).some(function (id) { return byId[id].series; })) return false;
      return r.depth === level || (r.depth < level && r.kind === 'task');
    });

    var lanes = [];
    laneRows.forEach(function (r, i) {
      var members = membersOf(r.id);
      var inLane = {};
      members.forEach(function (id) { inLane[id] = true; });
      var ancestors = ancestorsOf(r.id);
      if (keep && !members.concat(ancestors).some(function (id) { return keep[id]; })) return;
      var start = r.start;
      var end = endOf(r);
      // Liens directs avec un jalon hors du lot, et jalons que le lot contient
      // à son début ou à sa fin. Un lien vers un autre lot est un raccord (plus bas).
      var forks = [];
      var merges = [];
      var receivers = {};
      members.concat(ancestors).forEach(function (id) { receivers[id] = true; });
      links.forEach(function (l) {
        if (receivers[l.target] && !inLane[l.source] && msById[l.source]) forks.push(msById[l.source]);
        if (inLane[l.source] && !inLane[l.target] && msById[l.target]) merges.push(msById[l.target]);
      });
      members.forEach(function (id) {
        var m = msById[id];
        if (!m) return;
        if (m.date <= start) forks.push(m);
        if (m.date >= end) merges.push(m);
      });
      var fork = null;
      forks.forEach(function (m) {
        if (m.date <= start) { if (!fork || fork.date > start || m.date > fork.date) fork = m; }
        else if (!fork || (fork.date > start && m.date < fork.date)) fork = m;
      });
      var merge = null;
      merges.forEach(function (m) {
        if (m.date >= end) { if (!merge || merge.date < end || m.date < merge.date) merge = m; }
        else if (!merge || (merge.date < end && m.date > merge.date)) merge = m;
      });
      if (fork && merge && merge.date < fork.date) merge = null;
      var dots = [];
      if (dotTag) {
        members.forEach(function (id) {
          var row = byId[id];
          var task = tasks[id];
          if (!row || row.kind !== 'task' || !task) return;
          var has = (task.tags || []).some(function (n) { return String(n).trim().toLowerCase() === dotTag; });
          if (has) dots.push({ id: id, title: row.text, date: endOf(row), done: !!row.done });
        });
        dots.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
      }
      var progress = r.done ? 100 : Math.max(0, Math.min(100, Math.round(Number(r.progress) || 0)));
      lanes.push({
        id: r.id, title: r.text, label: laneTitle(r, progress), color: PALETTE[i % PALETTE.length],
        start: start, end: end, progress: progress, done: !!r.done,
        fork: fork ? fork.id : '', merge: merge ? merge.id : '', dots: dots, side: 'up', row: 0,
        members: members, forkDate: fork ? fork.date : '', mergeDate: merge ? merge.date : ''
      });
    });

    // Raccords : un lien d'un lot vers un autre (un par paire de lots, le plus tardif).
    var laneOf = {};
    lanes.forEach(function (l) { l.members.forEach(function (id) { laneOf[id] = l; }); });
    var joins = {};
    links.forEach(function (lk) {
      var from = laneOf[lk.source];
      var to = laneOf[lk.target];
      if (!to) ancestorsOf(lk.target).some(function (id) { to = laneOf[id]; return !!to; });
      // Un jalon est sur le tronc : son lien est déjà un embranchement.
      if (!from || !to || from === to || msById[lk.source] || msById[lk.target]) return;
      var key = from.id + '>' + to.id;
      var at = endOf(byId[lk.source]);
      var into = byId[lk.target] && !byId[lk.target].unscheduled ? byId[lk.target].start : to.start;
      if (into < to.start || laneOf[lk.target] !== to) into = to.start;
      if (!joins[key] || at > joins[key].at) joins[key] = { from: from.id, to: to.id, at: at, into: into };
    });
    var connectors = Object.keys(joins).sort().map(function (k) { return joins[k]; });
    lanes.forEach(function (l) {
      l.joinIn = connectors.some(function (c) { return c.to === l.id; });
      l.joinOut = connectors.some(function (c) { return c.from === l.id; });
      delete l.members;
    });

    var dates = milestones.map(function (m) { return m.date; }).concat(milestones.map(function (m) { return m.baseDate; }).filter(Boolean));
    lanes.forEach(function (l) { dates.push(l.start, l.end); });
    var today = (mapped && mapped.today) || new Date().toISOString().slice(0, 10);
    dates.push(today);
    dates.sort();
    var rangeStart = addDays(dates[0], -7);
    var rangeEnd = addDays(dates[dates.length - 1], 14);

    // Rangées : au plus près du tronc, en haut puis en bas, par ordre de début.
    var x = function (iso) { return (dayNum(iso) - dayNum(rangeStart)) * px; };
    var occupied = { up: [], down: [] };
    var fits = function (list, a, b) {
      return !list.some(function (s) { return a < s[1] + LANE_GAP && s[0] < b + LANE_GAP; });
    };
    lanes.slice().sort(function (a, b) { return a.start < b.start ? -1 : a.start > b.start ? 1 : 0; }).forEach(function (l) {
      var a = l.fork ? Math.min(x(l.forkDate), x(l.start) - CURVE) : x(l.start) - 8;
      var b = Math.max(x(l.end) + px, x(l.start) + l.label.length * CHAR_WIDTH, l.merge ? x(l.mergeDate) : 0) + (l.merge ? 0 : 12);
      for (var k = 0; ; k++) {
        var placed = false;
        ['up', 'down'].forEach(function (side) {
          if (placed) return;
          occupied[side][k] = occupied[side][k] || [];
          if (fits(occupied[side][k], a, b)) {
            occupied[side][k].push([a, b]);
            l.side = side;
            l.row = k;
            placed = true;
          }
        });
        if (placed) break;
      }
    });
    var count = function (side) { return occupied[side].filter(function (r) { return r && r.length; }).length; };
    return { start: rangeStart, end: rangeEnd, today: today, milestones: milestones, lanes: lanes, connectors: connectors, rows: { up: count('up'), down: count('down') } };
  }

  /** Rangées des libellés de jalons sous le tronc : deux libellés ne se chevauchent pas. */
  function labelRows(milestones, xOf, widthOf) {
    var ends = [];
    return milestones.map(function (m) {
      var w = widthOf(m);
      var a = xOf(m.date) - w / 2;
      for (var k = 0; ; k++) {
        if (ends[k] === undefined || ends[k] + 10 < a) { ends[k] = a + w; return k; }
      }
    });
  }

  root.ProjectsTimelineMap = { layout: layout, labelRows: labelRows, PALETTE: PALETTE };

  if (typeof document === 'undefined') return; // hors navigateur (tests) : la partie pure suffit

  // ======================================================================
  // Partie navigateur : barre d'outils et dessin SVG.
  // ======================================================================

  var STRINGS = {
    fr: {
      level: 'Lots',
      levelTitle: 'Niveau des tâches dessinées comme des branches',
      levelN: 'Tâches de niveau {n}',
      dots: 'Points',
      dotsTitle: 'Montrer sur chaque branche les tâches qui portent ce tag',
      dotsNone: 'Aucun',
      compareTo: 'Comparer à',
      compareTitle: 'Montrer où étaient les jalons à ce moment-là',
      cmpNone: 'Rien',
      weekAgo: 'Semaine dernière',
      cmpLoading: 'Chargement de la comparaison…',
      cmpError: 'Comparaison indisponible',
      copy: 'Copier en image',
      copyTitle: 'Copier la timeline en image, pour une présentation',
      copied: 'Copiée',
      downloaded: 'Image téléchargée',
      copyFailed: 'Copie impossible',
      filtered: 'Filtre actif : lots trouvés seulement',
      today: 'aujourd\'hui',
      empty: 'Rien à dessiner : cochez « Au planning » sur des jalons et des lots datés.',
      noMilestone: 'Aucun jalon au planning : les lots ne peuvent pas s\'y rattacher.',
      slip: '{sign}{n} j',
      slipInherited: '{sign}{n} j (dont {k} subis)',
      legMilestone: 'Jalon',
      legDone: 'Jalon atteint',
      legWas: 'Position à la date comparée',
      legProgress: 'Avancé',
      legRemaining: 'Reste à faire',
      legLoose: 'Sans jalon de départ ou d\'arrivée',
      legJoin: 'Lien d\'un lot à un autre',
      hint: 'Les branches se déduisent des liens : un lot part du jalon dont il dépend et rejoint celui qu\'il alimente.',
      months: ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']
    },
    en: {
      level: 'Lots',
      levelTitle: 'Level of the tasks drawn as branches',
      levelN: 'Level {n} tasks',
      dots: 'Dots',
      dotsTitle: 'Show on each branch the tasks that carry this tag',
      dotsNone: 'None',
      compareTo: 'Compare to',
      compareTitle: 'Show where the milestones were at that time',
      cmpNone: 'Nothing',
      weekAgo: 'Last week',
      cmpLoading: 'Loading the comparison…',
      cmpError: 'Comparison unavailable',
      copy: 'Copy as image',
      copyTitle: 'Copy the timeline as an image, for a presentation',
      copied: 'Copied',
      downloaded: 'Image downloaded',
      copyFailed: 'Copy failed',
      filtered: 'Filter on: matching lots only',
      today: 'today',
      empty: 'Nothing to draw: tick « In planning » on dated milestones and lots.',
      noMilestone: 'No milestone in the planning: lots cannot attach to one.',
      slip: '{sign}{n} d',
      slipInherited: '{sign}{n} d ({k} inherited)',
      legMilestone: 'Milestone',
      legDone: 'Milestone reached',
      legWas: 'Position at the compared date',
      legProgress: 'Done',
      legRemaining: 'Remaining',
      legLoose: 'No start or end milestone',
      legJoin: 'Link from one lot to another',
      hint: 'Branches come from the links: a lot starts at the milestone it depends on and joins the one it feeds.',
      months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    }
  };

  var NS = 'http://www.w3.org/2000/svg';
  var FONT = '-apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif';
  var INK = '#172b4d';
  var MUTED = '#626f86';
  var RED = '#c9372c';
  var ROW = 58;          // hauteur d'une rangée de lots
  var LABEL_ROW = 30;    // hauteur d'une rangée de libellés de jalons
  var TOP = 44;          // place des mois et d'« aujourd'hui »
  var LEFT = 16;
  var state = null;

  function t(key, vars) {
    var lang = state ? state.lang : 'fr';
    var s = (STRINGS[lang] && STRINGS[lang][key]) || STRINGS.fr[key] || key;
    if (typeof s !== 'string') return s;
    return s.replace(/\{(\w+)\}/g, function (m, k) { return vars && vars[k] !== undefined ? vars[k] : m; });
  }

  function esc(s) {
    return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' }[c];
    });
  }

  function stored(key) {
    try { return key ? root.localStorage.getItem(key) : null; } catch (e) { return null; }
  }

  function store(key, value) {
    try { if (key) root.localStorage.setItem(key, value); } catch (e) { /* stockage refusé */ }
  }

  function shortDate(iso) {
    var d = dayNum(iso);
    if (d === null) return '';
    var date = new Date(d * 86400000);
    return date.getUTCDate() + ' ' + t('months')[date.getUTCMonth()];
  }

  function mount(container, opts) {
    unmount();
    opts = opts || {};
    var compare = stored(opts.compareKey);
    state = {
      container: container,
      lang: opts.lang === 'en' ? 'en' : 'fr',
      opts: opts,
      level: Number(stored(opts.levelKey)) || 1,
      dotTag: stored(opts.dotKey) || '',
      compare: compare === null ? 'week' : compare,
      versions: [],
      cmp: null,
      board: null,
      keep: null
    };
    container.innerHTML = '';
    var rootEl = document.createElement('div');
    rootEl.className = 'tl-root';
    container.appendChild(rootEl);
    state.root = rootEl;
    rootEl.addEventListener('change', function (e) {
      var el = e.target;
      if (!el || !el.classList) return;
      if (el.classList.contains('tl-level')) { state.level = Number(el.value) || 1; store(opts.levelKey, String(state.level)); draw(); }
      else if (el.classList.contains('tl-dots')) { state.dotTag = el.value; store(opts.dotKey, el.value); draw(); }
      else if (el.classList.contains('tl-compare')) { state.compare = el.value; store(opts.compareKey, el.value); draw(); }
    });
    rootEl.addEventListener('click', function (e) {
      var copyBtn = e.target && e.target.closest ? e.target.closest('.tl-copy') : null;
      if (copyBtn) { copyImage(copyBtn); return; }
      var hit = e.target && e.target.closest ? e.target.closest('[data-tl-task]') : null;
      if (hit && opts.onOpen) opts.onOpen(hit.getAttribute('data-tl-task'));
    });
    if (opts.listVersions) {
      var mine = state;
      opts.listVersions().then(function (list) {
        if (state !== mine) return;
        state.versions = list || [];
        draw();
      }, function () { /* sans versions : il reste la semaine dernière */ });
    }
    var redraw = null;
    state.onResize = function () { clearTimeout(redraw); redraw = setTimeout(draw, 150); };
    root.addEventListener('resize', state.onResize);
  }

  function render(board, keep) {
    if (!state) return;
    if (state.board && board !== state.board && state.cmp) state.cmp.stale = true;
    state.board = board;
    state.keep = keep || null;
    draw();
  }

  /** Même mécanique que le tableau de bord : lue une fois, relue quand le tableau change. */
  function comparison() {
    var ref = state.compare;
    if (!ref || !state.opts.loadCompare) return null;
    var cmp = state.cmp;
    if (cmp && cmp.ref === ref && (!cmp.stale || cmp.reloading)) return cmp;
    var next = cmp && cmp.ref === ref ? cmp : { ref: ref, loading: true, data: null, error: false };
    next.reloading = true;
    state.cmp = next;
    var mine = state;
    state.opts.loadCompare(ref).then(function (data) {
      if (state !== mine || state.cmp !== next) return;
      next.loading = false; next.reloading = false; next.stale = false; next.error = false;
      next.data = data;
      draw();
    }, function () {
      if (state !== mine || state.cmp !== next) return;
      next.loading = false; next.reloading = false; next.stale = false; next.error = !next.data;
      draw();
    });
    return next;
  }

  /** {id jalon: {baseDate, shift, inherited}} à partir de la comparaison chargée. */
  function slipsFor(board, cmpData) {
    var D = root.ProjectsDashboardMap;
    var G = root.ProjectsGanttMap;
    if (!cmpData || !D || !G) return {};
    var known = null;
    if (cmpData.baseline) {
      known = {};
      cmpData.baseline.forEach(function (b) { known[b.id] = true; });
    }
    var baseline = cmpData.baseline || G.baselineFromBoard(D.pastBoard(board, cmpData.changes, cmpData.since, known));
    var out = {};
    D.milestones(board, null, baseline, G).forEach(function (m) { out[m.id] = m; });
    return out;
  }

  function toolbar(board, cmp) {
    var levels = '';
    for (var n = 1; n <= Math.min(3, board.maxDepth || 6); n++) {
      levels += '<option value="' + n + '"' + (n === state.level ? ' selected' : '') + '>' + esc(t('levelN', { n: n })) + '</option>';
    }
    var tags = (board.tags || []).map(function (tag) { return String(tag.name).trim(); }).filter(Boolean);
    var dots = '<option value="">' + esc(t('dotsNone')) + '</option>' + tags.map(function (name) {
      var key = name.toLowerCase();
      return '<option value="' + esc(key) + '"' + (key === state.dotTag ? ' selected' : '') + '>' + esc(name) + '</option>';
    }).join('');
    var cmpOpts = [['', t('cmpNone')], ['week', t('weekAgo')]].concat((state.versions || []).map(function (v) { return [v.id, v.name]; }));
    if (state.compare && !cmpOpts.some(function (o) { return o[0] === state.compare; })) cmpOpts.push([state.compare, state.compare]);
    return '<div class="tl-toolbar">' +
      '<label title="' + esc(t('levelTitle')) + '">' + esc(t('level')) + ' <select class="tl-level">' + levels + '</select></label>' +
      '<label title="' + esc(t('dotsTitle')) + '">' + esc(t('dots')) + ' <select class="tl-dots">' + dots + '</select></label>' +
      '<label title="' + esc(t('compareTitle')) + '">' + esc(t('compareTo')) + ' <select class="tl-compare">' +
      cmpOpts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === state.compare ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') +
      '</select></label>' +
      (cmp && cmp.loading ? '<span class="tl-note">' + esc(t('cmpLoading')) + '</span>' : '') +
      (cmp && cmp.error ? '<span class="tl-note tl-bad">' + esc(t('cmpError')) + '</span>' : '') +
      (state.keep ? '<span class="tl-note">' + esc(t('filtered')) + '</span>' : '') +
      '<span class="tl-spacer"></span><button type="button" class="tl-copy" title="' + esc(t('copyTitle')) + '">' + esc(t('copy')) + '</button></div>';
  }

  function legend() {
    var item = function (svg, text) { return '<span><svg width="28" height="14" aria-hidden="true">' + svg + '</svg>' + esc(text) + '</span>'; };
    return '<div class="tl-legend">' +
      item('<rect x="9" y="2" width="10" height="10" fill="#fff" stroke="' + INK + '" stroke-width="2.5" transform="rotate(45 14 7)"/>', t('legMilestone')) +
      item('<rect x="9" y="2" width="10" height="10" fill="' + INK + '" stroke="' + INK + '" stroke-width="2.5" transform="rotate(45 14 7)"/>', t('legDone')) +
      item('<rect x="9" y="2" width="10" height="10" fill="none" stroke="' + RED + '" stroke-width="1.5" stroke-dasharray="3 2" transform="rotate(45 14 7)"/>', t('legWas')) +
      item('<line x1="2" y1="7" x2="26" y2="7" stroke="' + MUTED + '" stroke-width="4" stroke-linecap="round"/>', t('legProgress')) +
      item('<line x1="2" y1="7" x2="26" y2="7" stroke="' + MUTED + '" stroke-width="4" stroke-dasharray="6 4"/>', t('legRemaining')) +
      item('<circle cx="6" cy="7" r="4" fill="#fff" stroke="' + MUTED + '" stroke-width="2"/><line x1="10" y1="7" x2="26" y2="7" stroke="' + MUTED + '" stroke-width="4"/>', t('legLoose')) +
      item('<path d="M2,11 C14,11 14,3 24,3" fill="none" stroke="' + MUTED + '" stroke-width="2"/><circle cx="24" cy="3" r="2.5" fill="' + MUTED + '"/>', t('legJoin')) +
      '</div><p class="tl-hint">' + esc(t('hint')) + '</p>';
  }

  function draw() {
    if (!state || !state.board) return;
    var board = state.board;
    var G = root.ProjectsGanttMap;
    var cmp = comparison();
    var html = toolbar(board, cmp);
    if (!G) { state.root.innerHTML = html; return; }
    var mapped = G.mapBoard(board);
    var tasks = {};
    (board.tasks || []).forEach(function (x) { tasks[x.id] = x; });
    var slips = slipsFor(board, cmp && cmp.data);
    // Première passe pour l'étendue, puis l'échelle qui remplit la largeur disponible.
    var probe = layout(mapped, { level: state.level, tasks: tasks, keep: state.keep, slips: slips, dotTag: state.dotTag });
    var days = Math.max(1, dayNum(probe.end) - dayNum(probe.start));
    var avail = Math.max(600, (state.container.clientWidth || 1200) - 40 - LEFT * 2);
    var px = Math.max(3, avail / days);
    var data = layout(mapped, { level: state.level, tasks: tasks, keep: state.keep, slips: slips, dotTag: state.dotTag, pxPerDay: px });
    if (!data.lanes.length && !data.milestones.length) {
      state.root.innerHTML = html + '<div class="tl-card"><p class="tl-empty">' + esc(t('empty')) + '</p></div>';
      return;
    }
    state.root.innerHTML = html + '<div class="tl-card"><div class="tl-scroll"></div>' +
      (data.milestones.length ? '' : '<p class="tl-empty">' + esc(t('noMilestone')) + '</p>') + legend() + '</div>';
    var svg = drawSvg(data, px);
    state.root.querySelector('.tl-scroll').appendChild(svg);
    state.svg = svg;
  }

  function drawSvg(data, px) {
    var x0 = dayNum(data.start);
    var x = function (iso) { return LEFT + (dayNum(iso) - x0) * px; };
    var width = Math.ceil(LEFT * 2 + (dayNum(data.end) - x0) * px);
    var msWidth = function (m) { return Math.max(m.title.length, 8) * 6.8 + 8; };
    var labelRow = labelRows(data.milestones, x, msWidth);
    var labelBand = data.milestones.length ? (Math.max.apply(null, labelRow.concat([0])) + 1) * LABEL_ROW + 16 : 0;
    var trunk = TOP + (data.rows.up + 0.6) * ROW;
    var height = Math.ceil(trunk + labelBand + data.rows.down * ROW + 30);
    var laneY = function (l) { return l.side === 'up' ? trunk - (l.row + 1) * ROW : trunk + labelBand + (l.row + 0.6) * ROW; };
    var msById = {};
    data.milestones.forEach(function (m) { msById[m.id] = m; });

    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('xmlns', NS);
    svg.setAttribute('width', width);
    svg.setAttribute('height', height);
    svg.setAttribute('font-family', FONT);
    var el = function (tag, attrs, text, parent) {
      var n = document.createElementNS(NS, tag);
      Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
      if (text !== undefined && text !== null) n.textContent = text;
      (parent || svg).appendChild(n);
      return n;
    };
    var label = function (attrs, text, parent) {
      return el('text', Object.assign({ stroke: '#fff', 'stroke-width': 4, 'stroke-linejoin': 'round', 'paint-order': 'stroke' }, attrs), text, parent);
    };
    el('rect', { x: 0, y: 0, width: width, height: height, fill: '#fff' });
    var defs = el('defs', {});
    var marker = el('marker', { id: 'tlArrow', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto' }, null, defs);
    el('path', { d: 'M0,0L10,5L0,10z', fill: RED }, null, marker);

    // Mois.
    var d = new Date(x0 * 86400000);
    var month = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
    var lastYear = null;
    while (dayNum(month.toISOString().slice(0, 10)) <= dayNum(data.end)) {
      var iso = month.toISOString().slice(0, 10);
      var mx = Math.max(LEFT, x(iso));
      el('line', { x1: mx, y1: 22, x2: mx, y2: height - 6, stroke: '#eef0f3' });
      var year = month.getUTCFullYear();
      if (px * 30 > 34) label({ x: mx + 5, y: 16, 'font-size': 11, fill: MUTED }, t('months')[month.getUTCMonth()] + (year !== lastYear ? ' ' + year : ''));
      lastYear = year;
      month = new Date(Date.UTC(year, month.getUTCMonth() + 1, 1));
    }

    // Tronc.
    var firstMs = data.milestones.length ? data.milestones[0].date : '';
    var lastMs = data.milestones.length ? data.milestones[data.milestones.length - 1].date : '';
    if (firstMs) el('line', { x1: x(firstMs), y1: trunk, x2: x(lastMs), y2: trunk, stroke: INK, 'stroke-width': 3 });

    // Lots.
    var laneAt = {};
    data.lanes.forEach(function (l) {
      var y = laneY(l);
      var g = el('g', { 'data-tl-task': l.id, class: 'tl-hit' });
      el('title', {}, l.title + ' — ' + shortDate(l.start) + ' → ' + shortDate(l.end), g);
      var xs = x(l.start);
      var xe = x(l.end) + px;
      var fork = msById[l.fork];
      var merge = msById[l.merge];
      var stroke = { fill: 'none', stroke: l.color, 'stroke-width': 4, 'stroke-linecap': 'round' };
      var dashed = Object.assign({}, stroke, { 'stroke-dasharray': '7 5', 'stroke-linecap': 'butt' });
      var waiting = { stroke: l.color, 'stroke-width': 1.5, opacity: 0.45 };
      var curve = function (x1, y1, x2, y2) {
        var c = (x2 - x1) * 0.6;
        return 'M' + x1 + ',' + y1 + ' C' + (x1 + c) + ',' + y1 + ' ' + (x2 - c) + ',' + y2 + ' ' + x2 + ',' + y2;
      };
      if (fork) {
        // Embranchement juste après le jalon ; un fil fin attend le début du lot.
        var fx = x(fork.date);
        var fw = Math.max(16, Math.min(CURVE, xs - fx));
        el('path', Object.assign({ d: curve(fx, trunk, fx + fw, y) }, stroke), null, g);
        if (fx + fw < xs) el('line', Object.assign({ x1: fx + fw, y1: y, x2: xs, y2: y }, waiting), null, g);
        else xs = fx + fw;
      }
      if (merge) {
        var tx = x(merge.date);
        var mw = Math.max(16, Math.min(CURVE, tx - xe));
        el('path', Object.assign({ d: curve(tx - mw, y, tx, trunk) }, l.done ? stroke : dashed), null, g);
        if (xe < tx - mw) el('line', Object.assign({ x1: xe, y1: y, x2: tx - mw, y2: y }, waiting), null, g);
        else xe = Math.max(xs, tx - mw);
      }
      if (xe < xs) xe = xs;
      var cut = l.done ? xe : xs + (xe - xs) * l.progress / 100;
      if (cut > xs) el('line', Object.assign({ x1: xs, y1: y, x2: cut, y2: y }, stroke), null, g);
      if (xe > cut) el('line', Object.assign({ x1: cut, y1: y, x2: xe, y2: y }, dashed), null, g);
      if (!fork && !l.joinIn) el('circle', { cx: xs, cy: y, r: 5, fill: '#fff', stroke: l.color, 'stroke-width': 3 }, null, g);
      if (!merge && !l.joinOut) el('circle', { cx: xe, cy: y, r: 5, fill: '#fff', stroke: l.color, 'stroke-width': 3 }, null, g);
      laneAt[l.id] = { y: y, color: l.color };
      el('rect', { x: xs, y: y - 22, width: Math.max(20, xe - xs), height: 30, fill: 'transparent' }, null, g);
      label({ x: xs + 4, y: y - 10, 'font-size': 12, 'font-weight': 600, fill: l.color }, l.label, g);
      l.dots.forEach(function (dot) {
        var dg = el('g', { 'data-tl-task': dot.id, class: 'tl-hit' });
        el('title', {}, dot.title + ' — ' + shortDate(dot.date), dg);
        var cx = Math.max(xs, Math.min(xe, x(dot.date) + px / 2));
        el('circle', { cx: cx, cy: y, r: 6, fill: dot.done ? l.color : '#fff', stroke: l.color, 'stroke-width': 3 }, null, dg);
        label({ x: cx, y: y + 20, 'font-size': 10.5, fill: MUTED, 'text-anchor': 'middle' }, dot.title.length > 28 ? dot.title.slice(0, 27) + '…' : dot.title, dg);
      });
    });

    // Raccords d'un lot à un autre.
    (data.connectors || []).forEach(function (c) {
      var from = laneAt[c.from];
      var to = laneAt[c.to];
      if (!from || !to) return;
      var x1 = x(c.at) + px;
      var x2 = Math.max(x1 + 12, x(c.into));
      var k = Math.max(18, (x2 - x1) * 0.5);
      el('path', { d: 'M' + x1 + ',' + from.y + ' C' + (x1 + k) + ',' + from.y + ' ' + (x2 - k) + ',' + to.y + ' ' + x2 + ',' + to.y, fill: 'none', stroke: from.color, 'stroke-width': 2, opacity: 0.7 });
      el('circle', { cx: x2, cy: to.y, r: 3.5, fill: from.color });
    });

    // Jalons, glissements, libellés.
    data.milestones.forEach(function (m, i) {
      var cx = x(m.date);
      var g = el('g', { 'data-tl-task': m.id, class: 'tl-hit' });
      el('title', {}, m.title + ' — ' + shortDate(m.date), g);
      if (m.baseDate) {
        var wx = x(m.baseDate);
        el('rect', { x: wx - 7, y: trunk - 7, width: 14, height: 14, fill: 'none', stroke: RED, 'stroke-width': 1.6, 'stroke-dasharray': '3 2', transform: 'rotate(45 ' + wx + ' ' + trunk + ')' }, null, g);
        var late = m.shift > 0;
        var y1 = trunk - 16;
        el('line', { x1: wx + (late ? 9 : -9), y1: y1, x2: cx + (late ? -10 : 10), y2: y1, stroke: RED, 'stroke-width': 1.5, 'marker-end': 'url(#tlArrow)' }, null, g);
        var n = Math.abs(m.shift);
        var sign = m.shift > 0 ? '+' : '−';
        label({ x: (wx + cx) / 2, y: trunk - 22, 'font-size': 11, 'font-weight': 700, fill: late ? RED : '#22a06b', 'text-anchor': 'middle' },
          m.inherited ? t('slipInherited', { sign: sign, n: n, k: m.inherited }) : t('slip', { sign: sign, n: n }), g);
      }
      el('rect', { x: cx - 8, y: trunk - 8, width: 16, height: 16, fill: m.done ? INK : '#fff', stroke: INK, 'stroke-width': 3, transform: 'rotate(45 ' + cx + ' ' + trunk + ')' }, null, g);
      var ly = trunk + 28 + labelRow[i] * LABEL_ROW;
      if (labelRow[i]) el('line', { x1: cx, y1: trunk + 12, x2: cx, y2: ly - 12, stroke: '#c1c7d0', 'stroke-width': 1 }, null, g);
      label({ x: cx, y: ly, 'font-size': 12, 'font-weight': 600, fill: INK, 'text-anchor': 'middle' }, m.title, g);
      label({ x: cx, y: ly + 13, 'font-size': 10.5, fill: MUTED, 'text-anchor': 'middle' }, shortDate(m.date), g);
    });

    // Aujourd'hui.
    var tx0 = x(data.today) + px / 2;
    el('line', { x1: tx0, y1: 24, x2: tx0, y2: height - 6, stroke: RED, 'stroke-width': 1.5, opacity: 0.8 });
    label({ x: tx0 + 4, y: 34, 'font-size': 11, 'font-weight': 700, fill: RED }, t('today'));
    return svg;
  }

  function flash(btn, text) {
    var label = btn.textContent;
    btn.textContent = text;
    btn.disabled = true;
    setTimeout(function () { btn.textContent = label; btn.disabled = false; }, 2000);
  }

  /** SVG → canvas → presse-papiers, sinon téléchargement PNG (cadre Apps Script sans droit de copie). */
  function copyImage(btn) {
    var svg = state && state.svg;
    if (!svg) { flash(btn, t('copyFailed')); return; }
    var w = Number(svg.getAttribute('width'));
    var h = Number(svg.getAttribute('height'));
    var src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg));
    var img = new Image();
    img.onload = function () {
      var canvas = document.createElement('canvas');
      canvas.width = w * 2;
      canvas.height = h * 2;
      var ctx = canvas.getContext('2d');
      ctx.scale(2, 2);
      ctx.drawImage(img, 0, 0);
      canvas.toBlob(function (blob) {
        if (!blob) { flash(btn, t('copyFailed')); return; }
        var download = function () {
          var a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = 'timeline.png';
          document.body.appendChild(a);
          a.click();
          setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
          flash(btn, t('downloaded'));
        };
        try {
          if (navigator.clipboard && navigator.clipboard.write && root.ClipboardItem) {
            navigator.clipboard.write([new root.ClipboardItem({ 'image/png': blob })]).then(function () { flash(btn, t('copied')); }, download);
            return;
          }
        } catch (e) { /* ClipboardItem refusé : téléchargement */ }
        download();
      }, 'image/png');
    };
    img.onerror = function () { flash(btn, t('copyFailed')); };
    img.src = src;
  }

  function unmount() {
    if (state && state.onResize) root.removeEventListener('resize', state.onResize);
    if (state && state.container) state.container.innerHTML = '';
    state = null;
  }

  root.ProjectsTimeline = { mount: mount, render: render, unmount: unmount };
})(typeof window !== 'undefined' ? window : globalThis);
