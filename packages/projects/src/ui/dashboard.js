// Vue « Tableau de bord » de projects : compteurs et avancement groupé, pour
// préparer un rapport d'avancement. Lecture seule. Contrat avec client.js :
//
//   window.ProjectsDashboard.mount(container, {
//     lang,              // 'fr' | 'en'
//     storageKey,        // clé du navigateur où retenir « Regrouper par » (par projet)
//   });
//   window.ProjectsDashboard.render(board, keep);  // keep = {id: true} des tâches trouvées
//                                                  //   par les filtres, null sans filtre
//   window.ProjectsDashboard.unmount();
//
// Règles (partie pure ProjectsDashboardMap, testée dans dashboard-map.test.ts) :
// - on compte les tâches « feuilles » (sans sous-tâche) : une tâche parente
//   n'est que la somme de ses enfants, la compter fausserait les totaux ;
// - les occurrences d'une tâche récurrente sont écartées : une réunion
//   hebdomadaire n'est pas un livrable et ferait baisser l'avancement ;
// - avec un filtre, une feuille compte si elle ou l'un de ses ancêtres est
//   trouvé (filtrer un lot par son tag prend ses sous-tâches) ;
// - une tâche est en retard si elle n'est pas terminée et que son échéance,
//   ou à défaut sa fin au planning, est passée ;
// - « Regrouper par » : tag, tâche parente de premier niveau (lot),
//   responsable (une tâche de premier niveau sans sous-tâche va dans « Hors tâche parente »), priorité ou champ personnalisé de type liste. Tags et champs
//   s'héritent des ancêtres (un tag posé sur un lot vaut pour ses sous-tâches) ;
//   une tâche à plusieurs tags ou responsables compte dans chacun ;
// - l'avancement d'un groupe est la part de ses tâches terminées, sans
//   pondération par la durée.
//
// Ce fichier est inséré tel quel dans la page (loader "text" d'esbuild), il
// n'est pas un module.
(function (root) {
  'use strict';

  // ======================================================================
  // Partie pure : tableau du projet -> compteurs et groupes.
  // ======================================================================

  var STATES = ['Done', 'In progress', 'Waiting', 'Blocked', 'Not started'];
  var PRIORITIES = ['P0', 'P1', 'P2', 'P3'];
  var NONE = '\u0000none';

  /** Échéance retenue pour le retard : la date d'échéance, sinon la fin au planning. */
  function deadline(task) {
    if (task.due) return task.due;
    return task.inPlanning ? task.end || '' : '';
  }

  function isLate(task, today) {
    var d = deadline(task);
    return task.state !== 'Done' && !!d && d < today;
  }

  function index(board) {
    var byId = {};
    var kids = {};
    (board.tasks || []).forEach(function (t) { byId[t.id] = t; });
    (board.tasks || []).forEach(function (t) {
      if (t.parentId && byId[t.parentId]) (kids[t.parentId] = kids[t.parentId] || []).push(t);
    });
    function ancestors(t) {
      var out = [];
      var seen = {};
      var p = byId[t.parentId];
      while (p && !seen[p.id]) { seen[p.id] = true; out.push(p); p = byId[p.parentId]; }
      return out;
    }
    return { byId: byId, kids: kids, ancestors: ancestors };
  }

  /** Feuilles comptées, dans l'ordre du tableau. */
  function countedLeaves(board, keep) {
    var ix = index(board);
    return (board.tasks || []).filter(function (t) {
      if (ix.kids[t.id]) return false;
      if (t.occurrence) return false;
      if (!keep) return true;
      return [t].concat(ix.ancestors(t)).some(function (a) { return !!keep[a.id]; });
    });
  }

  function counters(leaves, today) {
    var c = { total: leaves.length, open: 0, done: 0, late: 0, blocked: 0, waiting: 0, percent: 0 };
    leaves.forEach(function (t) {
      if (t.state === 'Done') c.done++;
      else c.open++;
      if (t.state === 'Blocked') c.blocked++;
      if (t.state === 'Waiting') c.waiting++;
      if (isLate(t, today)) c.late++;
    });
    c.percent = c.total ? Math.round((100 * c.done) / c.total) : 0;
    return c;
  }

  /** Critères proposés dans « Regrouper par » pour ce projet. */
  function groupOptions(board) {
    var out = [{ id: 'tag' }, { id: 'lot' }, { id: 'owner' }, { id: 'priority' }];
    (board.fields || []).forEach(function (f) {
      if (f.type === 'select') out.push({ id: 'field:' + f.id, name: f.name });
    });
    return out;
  }

  function validGroupBy(board, groupBy) {
    return groupOptions(board).some(function (o) { return o.id === groupBy; }) ? groupBy : 'tag';
  }

  /**
   * Valeurs d'une feuille pour le critère, chacune { key, label, rank }.
   * Vide : la feuille va dans « Sans … ».
   */
  function valuesOf(task, groupBy, board, ix) {
    var chain = [task].concat(ix.ancestors(task));
    if (groupBy === 'tag') {
      var seen = {};
      var out = [];
      chain.forEach(function (a) {
        (a.tags || []).forEach(function (name) {
          var key = String(name).trim().toLowerCase();
          if (!key || seen[key]) return;
          seen[key] = true;
          out.push({ key: key, label: String(name).trim() });
        });
      });
      return out;
    }
    if (groupBy === 'lot') {
      // Une tâche isolée au premier niveau n'est pas un lot : elle va dans « Hors tâche parente ».
      if (chain.length < 2) return [];
      var top = chain[chain.length - 1];
      return [{ key: top.id, label: top.title }];
    }
    if (groupBy === 'owner') {
      return (task.owners || []).map(function (o) {
        var key = String(o.email || o.name || '').trim().toLowerCase();
        return key ? { key: key, label: o.name || o.email } : null;
      }).filter(Boolean);
    }
    if (groupBy === 'priority') {
      return PRIORITIES.indexOf(task.priority) >= 0 ? [{ key: task.priority, label: task.priority }] : [];
    }
    if (groupBy.indexOf('field:') === 0) {
      var id = groupBy.slice(6);
      for (var i = 0; i < chain.length; i++) {
        var v = chain[i].fields ? chain[i].fields[id] : undefined;
        if (v !== undefined && v !== null && String(v).trim() !== '') return [{ key: String(v), label: String(v) }];
      }
      return [];
    }
    return [];
  }

  /** Ordre des groupes : celui du projet (tags, lots, options du champ), puis alphabétique. */
  function rankFor(groupBy, board, ix) {
    var order = {};
    if (groupBy === 'tag') (board.tags || []).forEach(function (t, i) { order[String(t.name).trim().toLowerCase()] = i; });
    else if (groupBy === 'lot') {
      (board.tasks || []).filter(function (t) { return !t.parentId || !ix.byId[t.parentId]; })
        .sort(function (a, b) { return (a.order || 0) - (b.order || 0); })
        .forEach(function (t, i) { order[t.id] = i; });
    } else if (groupBy === 'priority') PRIORITIES.forEach(function (p, i) { order[p] = i; });
    else if (groupBy.indexOf('field:') === 0) {
      var f = (board.fields || []).filter(function (x) { return 'field:' + x.id === groupBy; })[0];
      (f ? f.options : []).forEach(function (o, i) { order[o] = i; });
    }
    return function (key) { return Object.prototype.hasOwnProperty.call(order, key) ? order[key] : Infinity; };
  }

  function emptyStates() {
    var s = {};
    STATES.forEach(function (x) { s[x] = 0; });
    return s;
  }

  /**
   * board : tableau du projet (getBoard) ; keep : tâches trouvées par les
   * filtres ou null ; groupBy : un id de groupOptions.
   */
  function compute(board, keep, groupBy) {
    var ix = index(board);
    var today = board.today || '';
    var leaves = countedLeaves(board, keep);
    groupBy = validGroupBy(board, groupBy);
    var groups = {};
    var none = null;
    leaves.forEach(function (t) {
      var vals = valuesOf(t, groupBy, board, ix);
      var targets = vals.length ? vals : [{ key: NONE, label: '' }];
      targets.forEach(function (v) {
        var g = v.key === NONE
          ? (none = none || { key: NONE, label: '', none: true, total: 0, done: 0, late: 0, states: emptyStates() })
          : (groups[v.key] = groups[v.key] || { key: v.key, label: v.label, none: false, total: 0, done: 0, late: 0, states: emptyStates() });
        g.total++;
        var st = STATES.indexOf(t.state) >= 0 ? t.state : 'Not started';
        g.states[st]++;
        if (st === 'Done') g.done++;
        if (isLate(t, today)) g.late++;
      });
    });
    var rank = rankFor(groupBy, board, ix);
    var list = Object.keys(groups).map(function (k) { return groups[k]; }).sort(function (a, b) {
      var ra = rank(a.key);
      var rb = rank(b.key);
      if (ra !== rb) return ra < rb ? -1 : 1;
      return a.label.localeCompare(b.label);
    });
    if (none) list.push(none);
    list.forEach(function (g) { g.percent = g.total ? Math.round((100 * g.done) / g.total) : 0; });
    return { groupBy: groupBy, counters: counters(leaves, today), groups: list };
  }

  root.ProjectsDashboardMap = {
    compute: compute,
    groupOptions: groupOptions,
    isLate: isLate,
    STATES: STATES
  };

  // ======================================================================
  // Partie navigateur : dessin de la vue.
  // ======================================================================

  if (typeof document === 'undefined') return;

  // Mêmes couleurs que le Gantt colorié par statut (gantt.js, STATE_COLORS).
  var STATE_COLORS = { 'Not started': '#c1c7d0', 'In progress': '#2a78d6', 'Waiting': '#eda100', 'Blocked': '#e34948', 'Done': '#1baf7a' };

  var STRINGS = {
    fr: {
      groupBy: 'Regrouper par',
      groupByTitle: 'Critère des lignes de l\'avancement (retenu dans ce navigateur, pour ce projet)',
      'by.tag': 'Tag', 'by.lot': 'Tâche parente (1er niveau)', 'by.owner': 'Responsable', 'by.priority': 'Priorité',
      'none.tag': 'Sans tag', 'none.lot': 'Hors tâche parente', 'none.owner': 'Sans responsable', 'none.priority': 'Sans priorité', 'none.field': 'Sans valeur',
      open: 'Ouvertes', openSub: 'sur {total} tâches', done: 'Terminées', doneSub: '{percent} % du total',
      late: 'En retard', lateSub: 'échéance passée', blocked: 'Bloquées / en attente', blockedSub: '{blocked} bloquée(s), {waiting} en attente',
      progress: 'Avancement par {by}', progressHint: 'Part des tâches terminées. Une tâche à plusieurs valeurs compte dans chacune.',
      lateCount: '{n} en retard', filtered: 'Filtres actifs : seules les tâches trouvées sont comptées.',
      empty: 'Aucune tâche à compter.', scope: 'Tâches sans sous-tâche, hors occurrences de tâches récurrentes.',
      'state.Not started': 'À faire', 'state.In progress': 'En cours', 'state.Waiting': 'En attente', 'state.Blocked': 'Bloqué', 'state.Done': 'Terminé'
    },
    en: {
      groupBy: 'Group by',
      groupByTitle: 'Criterion for the progress rows (remembered in this browser, for this project)',
      'by.tag': 'Tag', 'by.lot': 'Parent task (top level)', 'by.owner': 'Owner', 'by.priority': 'Priority',
      'none.tag': 'No tag', 'none.lot': 'No parent task', 'none.owner': 'No owner', 'none.priority': 'No priority', 'none.field': 'No value',
      open: 'Open', openSub: 'out of {total} tasks', done: 'Done', doneSub: '{percent}% of total',
      late: 'Late', lateSub: 'past due', blocked: 'Blocked / waiting', blockedSub: '{blocked} blocked, {waiting} waiting',
      progress: 'Progress by {by}', progressHint: 'Share of tasks done. A task with several values counts in each.',
      lateCount: '{n} late', filtered: 'Filters on: only matching tasks are counted.',
      empty: 'No task to count.', scope: 'Tasks without subtasks, excluding occurrences of recurring tasks.',
      'state.Not started': 'To do', 'state.In progress': 'In progress', 'state.Waiting': 'Waiting', 'state.Blocked': 'Blocked', 'state.Done': 'Done'
    }
  };

  var state = null;

  function t(key, vars) {
    var lang = state ? state.lang : 'fr';
    var s = (STRINGS[lang] || STRINGS.fr)[key] || STRINGS.fr[key] || key;
    return s.replace(/\{(\w+)\}/g, function (_m, k) { return vars && vars[k] !== undefined ? String(vars[k]) : ''; });
  }

  function esc(s) {
    return String(s === undefined || s === null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function stored() {
    try { return state.storageKey ? localStorage.getItem(state.storageKey) || '' : ''; } catch (e) { return ''; }
  }

  function store(value) {
    try { if (state.storageKey) localStorage.setItem(state.storageKey, value); } catch (e) { /* navigation privée */ }
  }

  function optionLabel(o) {
    return o.name || t('by.' + o.id);
  }

  function noneLabel(groupBy) {
    return groupBy.indexOf('field:') === 0 ? t('none.field') : t('none.' + groupBy);
  }

  function mount(container, opts) {
    unmount();
    state = {
      container: container,
      lang: opts && opts.lang === 'en' ? 'en' : 'fr',
      storageKey: (opts && opts.storageKey) || '',
      groupBy: '',
      board: null,
      keep: null
    };
    state.groupBy = stored();
    container.innerHTML = '';
    var rootEl = document.createElement('div');
    rootEl.className = 'pd-root';
    container.appendChild(rootEl);
    state.root = rootEl;
    rootEl.addEventListener('change', function (e) {
      if (e.target && e.target.classList.contains('pd-group-by')) {
        state.groupBy = e.target.value;
        store(state.groupBy);
        draw();
      }
    });
  }

  function render(board, keep) {
    if (!state) return;
    state.board = board;
    state.keep = keep || null;
    draw();
  }

  function kpi(title, value, sub, cls) {
    return '<div class="pd-card pd-kpi"><div class="pd-card-title">' + esc(title) + '</div>' +
      '<div class="pd-kpi-value' + (cls ? ' ' + cls : '') + '">' + esc(value) + '</div>' +
      '<div class="pd-kpi-sub">' + esc(sub) + '</div></div>';
  }

  function bar(g) {
    return '<div class="pd-stack" role="img" aria-label="' + esc(STATES.map(function (s) { return t('state.' + s) + ' ' + g.states[s]; }).join(', ')) + '">' +
      STATES.filter(function (s) { return g.states[s]; }).map(function (s) {
        var title = t('state.' + s) + ' : ' + g.states[s];
        return '<span style="width:' + ((100 * g.states[s]) / g.total).toFixed(2) + '%;background:' + STATE_COLORS[s] + '" title="' + esc(title) + '"></span>';
      }).join('') + '</div>';
  }

  function draw() {
    if (!state || !state.board) return;
    var board = state.board;
    var options = groupOptions(board);
    var data = compute(board, state.keep, state.groupBy);
    var c = data.counters;
    var current = options.filter(function (o) { return o.id === data.groupBy; })[0];
    var html = '<div class="pd-toolbar"><label title="' + esc(t('groupByTitle')) + '">' + esc(t('groupBy')) +
      ' <select class="pd-group-by">' + options.map(function (o) {
        return '<option value="' + esc(o.id) + '"' + (o.id === data.groupBy ? ' selected' : '') + '>' + esc(optionLabel(o)) + '</option>';
      }).join('') + '</select></label>' +
      (state.keep ? '<span class="pd-filtered">' + esc(t('filtered')) + '</span>' : '') + '</div>';
    html += '<div class="pd-grid">' +
      kpi(t('open'), c.open, t('openSub', { total: c.total })) +
      kpi(t('done'), c.done, t('doneSub', { percent: c.percent })) +
      kpi(t('late'), c.late, t('lateSub'), c.late ? 'pd-bad' : '') +
      kpi(t('blocked'), c.blocked + c.waiting, t('blockedSub', { blocked: c.blocked, waiting: c.waiting }), c.blocked ? 'pd-bad' : '');
    html += '<div class="pd-card pd-wide"><div class="pd-card-title">' + esc(t('progress', { by: optionLabel(current).toLowerCase() })) + '</div>';
    if (!data.groups.length) html += '<p class="pd-empty">' + esc(t('empty')) + '</p>';
    data.groups.forEach(function (g) {
      html += '<div class="pd-row"><span class="pd-label" title="' + esc(g.none ? noneLabel(data.groupBy) : g.label) + '">' +
        (g.none ? '<i>' + esc(noneLabel(data.groupBy)) + '</i>' : esc(g.label)) + '</span>' + bar(g) +
        '<span class="pd-pct"><b>' + g.percent + ' %</b> <span class="pd-muted">' + g.done + '/' + g.total + '</span>' +
        (g.late ? ' <span class="pd-late">' + esc(t('lateCount', { n: g.late })) + '</span>' : '') + '</span></div>';
    });
    html += '<div class="pd-legend">' + STATES.map(function (s) {
      return '<span><i style="background:' + STATE_COLORS[s] + '"></i>' + esc(t('state.' + s)) + '</span>';
    }).join('') + '</div><p class="pd-hint">' + esc(t('progressHint')) + ' ' + esc(t('scope')) + '</p></div></div>';
    state.root.innerHTML = html;
  }

  function unmount() {
    if (state && state.container) state.container.innerHTML = '';
    state = null;
  }

  root.ProjectsDashboard = { mount: mount, render: render, unmount: unmount };
})(typeof window !== 'undefined' ? window : globalThis);
