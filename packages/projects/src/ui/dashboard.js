// Vue « Tableau de bord » de projects : compteurs et avancement groupé, pour
// préparer un rapport d'avancement. Lecture seule. Contrat avec client.js :
//
//   window.ProjectsDashboard.mount(container, {
//     lang,              // 'fr' | 'en'
//     storageKey,        // clé du navigateur où retenir « Regrouper par » (par projet)
//     compareKey,        // clé du navigateur où retenir « Comparer à » (par projet)
//     listVersions(),    // Promise<VersionInfo[]> : versions figées du projet
//     loadCompare(ref),  // ref = 'week' ou id de version → Promise<{ since, label,
//                        //   baseline: BaselineTask[] | null, changes: ActivityItem[] }>
//     watchKey,          // clé du navigateur où retenir les tags suivis (par projet)
//     loadComments(),    // Promise<{ taskId: { at, by, text } }> : dernier commentaire
//     onOpen(id)         // ouvre la fiche d'une tâche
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
//   pondération par la durée ;
// - « Comparer à » (il y a 7 jours, ou une version figée) : le projet à cette
//   date est reconstitué en rejouant à l'envers les changements de l'Activité
//   (état, dates, place) et en écartant les tâches créées depuis ; les
//   compteurs et les barres affichent l'écart. Les jalons comparent leur date
//   à celle de la version (ou du projet reconstitué) ; la part « subie » vient
//   du Gantt (ProjectsGanttMap.slipEntries : poussée par une précédente) ;
// - « Suivi par tag » : les tâches ouvertes portant un des tags choisis
//   (risques, demandes de support…), parentes comprises, avec leur dernier
//   commentaire ;
// - « Copier en image » : chaque bloc (ou tout le tableau) est capturé par
//   html2canvas, copié dans le presse-papiers, ou téléchargé en PNG quand le
//   navigateur refuse la copie.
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

  var BOOL_FIELDS = { inPlanning: true, milestone: true };

  function time(iso) {
    var t = Date.parse(iso || '');
    return isNaN(t) ? null : t;
  }

  /**
   * Le projet tel qu'il était à `since` (ISO) : tâches créées depuis écartées,
   * changements postérieurs (changes : ActivityItem) rejoués à l'envers.
   * Les tâches supprimées depuis ne reviennent pas : l'Activité ne les garde pas.
   * `known` ({id: true}, facultatif) : tâches présentes à cette date quoi que
   * dise leur date de création (celles d'une version figée).
   */
  function pastBoard(board, changes, since, known) {
    var from = time(since);
    var tasks = (board.tasks || []).filter(function (t) {
      var c = time(t.createdAt);
      return from === null || c === null || c <= from || !!(known && known[t.id]);
    }).map(function (t) { return Object.assign({}, t); });
    var byId = {};
    tasks.forEach(function (t) { byId[t.id] = t; });
    (changes || []).map(function (c, i) { return { c: c, i: i, t: time(c.at) }; })
      .filter(function (x) { return x.t !== null && (from === null || x.t >= from) && byId[x.c.taskId]; })
      .sort(function (a, b) { return b.t - a.t || b.i - a.i; })
      .forEach(function (x) {
        var c = x.c;
        byId[c.taskId][c.field] = BOOL_FIELDS[c.field] ? c.before === 'oui' : c.before || '';
      });
    var day = since ? String(since).slice(0, 10) : board.today;
    return Object.assign({}, board, { tasks: tasks, today: day, rollups: {} });
  }

  /** Feuilles terminées aujourd'hui qui ne l'étaient pas (ou n'existaient pas) dans `past`. */
  function doneSince(board, past, keep) {
    var before = {};
    countedLeaves(past, keep).forEach(function (t) { before[t.id] = t.state; });
    return countedLeaves(board, keep).filter(function (t) { return t.state === 'Done' && before[t.id] !== 'Done'; }).length;
  }

  /** Écarts entre deux résultats de compute (même critère) : compteurs, puis par groupe. */
  function deltas(now, past, done) {
    var c = {};
    ['total', 'open', 'done', 'late', 'blocked', 'waiting'].forEach(function (k) { c[k] = now.counters[k] - past.counters[k]; });
    c.doneSince = done;
    var prev = {};
    past.groups.forEach(function (g) { prev[g.key] = g; });
    var groups = {};
    now.groups.forEach(function (g) {
      var p = prev[g.key];
      groups[g.key] = p ? { percent: g.percent - p.percent, done: g.done - p.done, isNew: false } : { percent: g.percent, done: g.done, isNew: true };
    });
    return { counters: c, groups: groups };
  }

  function daysBetween(a, b) {
    var x = time(a + 'T00:00:00Z');
    var y = time(b + 'T00:00:00Z');
    return x === null || y === null ? null : Math.round((y - x) / 86400000);
  }

  /**
   * Jalons au planning (feuilles) dans le périmètre, triés par date : date
   * actuelle, date de référence (baseline : tâches d'une version, ou null),
   * écart en jours calendaires et part subie. G : ProjectsGanttMap (absent :
   * pas de part subie).
   */
  function milestones(board, keep, baseline, G) {
    var base = null;
    if (baseline) {
      base = {};
      baseline.forEach(function (b) { base[b.id] = b; });
    }
    var inherited = {};
    if (baseline && G && G.slipEntries && G.mapBoard) {
      G.slipEntries(G.mapBoard(board), baseline).entries.forEach(function (e) { inherited[e.id] = e.inherited; });
    }
    return countedLeaves(board, keep).filter(function (t) { return t.inPlanning && t.milestone; }).map(function (t) {
      var date = t.end || t.start || '';
      var b = base ? base[t.id] : null;
      var baseDate = b ? b.end || b.start || '' : '';
      var shift = date && baseDate ? daysBetween(baseDate, date) : null;
      return {
        id: t.id, title: t.title, date: date, baseDate: baseDate, shift: shift,
        inherited: shift && shift > 0 ? Math.min(shift, inherited[t.id] || 0) : 0,
        done: t.state === 'Done', added: !!base && !b
      };
    }).sort(function (a, b) {
      if (a.date === b.date) return a.title.localeCompare(b.title);
      if (!a.date) return 1;
      if (!b.date) return -1;
      return a.date < b.date ? -1 : 1;
    });
  }

  /** Tags suivis par défaut : ceux qui parlent de risques, de support ou de décisions. */
  var WATCH_HINT = /risque|risk|support|d[ée]cision|alerte|escalad/i;

  function defaultWatched(board) {
    return (board.tags || []).map(function (t) { return String(t.name).trim(); })
      .filter(function (n) { return WATCH_HINT.test(n); })
      .map(function (n) { return n.toLowerCase(); });
  }

  /**
   * Tâches ouvertes portant un des tags suivis (noms en minuscules), dans le
   * périmètre des filtres, hors modèles et occurrences ; triées par échéance.
   */
  function watchList(board, keep, watched) {
    var set = {};
    (watched || []).forEach(function (n) { set[String(n).toLowerCase()] = true; });
    var ix = index(board);
    var inScope = function (t) { return !keep || [t].concat(ix.ancestors(t)).some(function (a) { return !!keep[a.id]; }); };
    return (board.tasks || []).filter(function (t) {
      if (t.state === 'Done' || t.occurrence || !inScope(t)) return false;
      return (t.tags || []).some(function (n) { return set[String(n).toLowerCase()]; });
    }).map(function (t) {
      return {
        id: t.id, title: t.title, state: t.state,
        tags: (t.tags || []).filter(function (n) { return set[String(n).toLowerCase()]; }),
        owners: (t.owners || []).map(function (o) { return o.name || o.email; }),
        due: deadline(t), late: isLate(t, board.today || '')
      };
    }).sort(function (a, b) {
      if (a.due === b.due) return a.title.localeCompare(b.title);
      if (!a.due) return 1;
      if (!b.due) return -1;
      return a.due < b.due ? -1 : 1;
    });
  }

  root.ProjectsDashboardMap = {
    defaultWatched: defaultWatched,
    watchList: watchList,
    compute: compute,
    groupOptions: groupOptions,
    isLate: isLate,
    pastBoard: pastBoard,
    doneSince: doneSince,
    deltas: deltas,
    milestones: milestones,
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
      compareTo: 'Comparer à',
      compareTitle: 'Point de départ des écarts : le projet il y a 7 jours, ou une version figée du Gantt (retenu dans ce navigateur, pour ce projet)',
      'cmp.none': 'Rien', 'cmp.week': 'Il y a 7 jours', 'cmp.version': 'Version « {name} » ({date})',
      'cmp.loading': 'Calcul des écarts…', 'cmp.error': 'Écarts indisponibles.',
      since: 'depuis le {date}',
      'by.tag': 'Tag', 'by.lot': 'Tâche parente (1er niveau)', 'by.owner': 'Responsable', 'by.priority': 'Priorité',
      'none.tag': 'Sans tag', 'none.lot': 'Hors tâche parente', 'none.owner': 'Sans responsable', 'none.priority': 'Sans priorité', 'none.field': 'Sans valeur',
      open: 'Ouvertes', openSub: 'sur {total} tâches', done: 'Terminées', doneSub: '{percent} % du total',
      doneSince: '+{n} {since}',
      late: 'En retard', lateSub: 'échéance passée', blocked: 'Bloquées / en attente', blockedSub: '{blocked} bloquée(s), {waiting} en attente',
      progress: 'Avancement par {by}', progressHint: 'Part des tâches terminées. Une tâche à plusieurs valeurs compte dans chacune.',
      lateCount: '{n} en retard', filtered: 'Filtres actifs : seules les tâches trouvées sont comptées.',
      empty: 'Aucune tâche à compter.', scope: 'Tâches sans sous-tâche, hors occurrences de tâches récurrentes.',
      pts: '{sign}{n} pt', newGroup: 'nouveau',
      milestones: 'Jalons', msNone: 'Aucun jalon au planning.', msName: 'Jalon', msBase: 'Prévu', msVs: 'comparés à {label}', msNow: 'Actuel', msShift: 'Dérive',
      days: '{sign}{n} j', inherited: 'dont {n} j subis', msAdded: 'ajouté', msDone: 'atteint',
      msHint: 'Dérive en jours calendaires. « Subis » : jours où le jalon a été poussé par une tâche précédente.',
      watch: 'Suivi par tag', watchHint: 'Choisis les tags à suivre (risques, demandes de support, décisions…) : leurs tâches ouvertes s\'affichent ici.',
      watchNone: 'Aucune tâche ouverte avec ces tags.', wTitle: 'Sujet', wTags: 'Tag', wOwner: 'Responsable', wState: 'État', wDue: 'Échéance', wComment: 'Dernier commentaire',
      watchChipTitle: 'Suivre ou non ce tag (retenu dans ce navigateur, pour ce projet)',
      copy: 'Copier en image', copyAll: 'Copier tout en image', copied: 'Copiée ✓', downloaded: 'Image téléchargée ✓', copyFailed: 'Copie impossible',
      copyTitle: 'Copie ce bloc en image, à coller dans une slide ou un mail (téléchargée si le navigateur refuse la copie)',
      'state.Not started': 'À faire', 'state.In progress': 'En cours', 'state.Waiting': 'En attente', 'state.Blocked': 'Bloqué', 'state.Done': 'Terminé'
    },
    en: {
      groupBy: 'Group by',
      groupByTitle: 'Criterion for the progress rows (remembered in this browser, for this project)',
      compareTo: 'Compare with',
      compareTitle: 'Starting point of the changes: the project 7 days ago, or a frozen Gantt version (remembered in this browser, for this project)',
      'cmp.none': 'Nothing', 'cmp.week': '7 days ago', 'cmp.version': 'Version “{name}” ({date})',
      'cmp.loading': 'Computing changes…', 'cmp.error': 'Changes unavailable.',
      since: 'since {date}',
      'by.tag': 'Tag', 'by.lot': 'Parent task (top level)', 'by.owner': 'Owner', 'by.priority': 'Priority',
      'none.tag': 'No tag', 'none.lot': 'No parent task', 'none.owner': 'No owner', 'none.priority': 'No priority', 'none.field': 'No value',
      open: 'Open', openSub: 'out of {total} tasks', done: 'Done', doneSub: '{percent}% of total',
      doneSince: '+{n} {since}',
      late: 'Late', lateSub: 'past due', blocked: 'Blocked / waiting', blockedSub: '{blocked} blocked, {waiting} waiting',
      progress: 'Progress by {by}', progressHint: 'Share of tasks done. A task with several values counts in each.',
      lateCount: '{n} late', filtered: 'Filters on: only matching tasks are counted.',
      empty: 'No task to count.', scope: 'Tasks without subtasks, excluding occurrences of recurring tasks.',
      pts: '{sign}{n} pt', newGroup: 'new',
      milestones: 'Milestones', msNone: 'No planned milestone.', msName: 'Milestone', msBase: 'Planned', msVs: 'compared with {label}', msNow: 'Current', msShift: 'Slip',
      days: '{sign}{n} d', inherited: 'incl. {n} d pushed', msAdded: 'added', msDone: 'reached',
      msHint: 'Slip in calendar days. “Pushed”: days the milestone was pushed by a predecessor.',
      watch: 'Followed tags', watchHint: 'Pick the tags to follow (risks, support requests, decisions…): their open tasks show here.',
      watchNone: 'No open task with these tags.', wTitle: 'Subject', wTags: 'Tag', wOwner: 'Owner', wState: 'State', wDue: 'Due', wComment: 'Last comment',
      watchChipTitle: 'Follow this tag or not (remembered in this browser, for this project)',
      copy: 'Copy as image', copyAll: 'Copy all as image', copied: 'Copied ✓', downloaded: 'Image downloaded ✓', copyFailed: 'Copy failed',
      copyTitle: 'Copies this block as an image, to paste into a slide or an email (downloaded if the browser refuses the copy)',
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

  function shortDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
    return m ? m[3] + '/' + m[2] + '/' + m[1] : '';
  }

  function stored(key) {
    try { return key ? localStorage.getItem(key) : null; } catch (e) { return null; }
  }

  function store(key, value) {
    try { if (key) localStorage.setItem(key, value); } catch (e) { /* navigation privée */ }
  }

  function optionLabel(o) {
    return o.name || t('by.' + o.id);
  }

  function noneLabel(groupBy) {
    return groupBy.indexOf('field:') === 0 ? t('none.field') : t('none.' + groupBy);
  }

  /** Tags suivis retenus (null : jamais choisis, les tags « risque / support » du projet servent alors). */
  function readWatched(key) {
    var raw = stored(key);
    if (raw === null) return null;
    try { var list = JSON.parse(raw); return Array.isArray(list) ? list.map(String) : null; } catch (e) { return null; }
  }

  function mount(container, opts) {
    unmount();
    opts = opts || {};
    var compare = stored(opts.compareKey);
    state = {
      container: container,
      lang: opts.lang === 'en' ? 'en' : 'fr',
      storageKey: opts.storageKey || '',
      compareKey: opts.compareKey || '',
      opts: opts,
      groupBy: stored(opts.storageKey) || '',
      // Par défaut : la semaine écoulée, l'horizon d'un point hebdomadaire.
      compare: compare === null ? 'week' : compare,
      versions: [],
      watchKey: opts.watchKey || '',
      watched: readWatched(opts.watchKey),
      comments: null,
      cmp: null,
      board: null,
      keep: null
    };
    container.innerHTML = '';
    var rootEl = document.createElement('div');
    rootEl.className = 'pd-root';
    container.appendChild(rootEl);
    state.root = rootEl;
    rootEl.addEventListener('change', function (e) {
      if (!e.target) return;
      if (e.target.classList.contains('pd-group-by')) {
        state.groupBy = e.target.value;
        store(state.storageKey, state.groupBy);
        draw();
      } else if (e.target.classList.contains('pd-compare')) {
        state.compare = e.target.value;
        store(state.compareKey, state.compare);
        draw();
      }
    });
    rootEl.addEventListener('click', function (e) {
      var chip = e.target && e.target.closest ? e.target.closest('[data-pd-tag]') : null;
      if (chip) {
        var name = chip.getAttribute('data-pd-tag');
        var list = watchedNow().slice();
        var at = list.indexOf(name);
        if (at >= 0) list.splice(at, 1); else list.push(name);
        state.watched = list;
        store(state.watchKey, JSON.stringify(list));
        draw();
        return;
      }
      var copyBtn = e.target && e.target.closest ? e.target.closest('[data-pd-copy]') : null;
      if (copyBtn) {
        var target = copyBtn.getAttribute('data-pd-copy') === 'all' ? state.root.querySelector('.pd-grid') : copyBtn.closest('.pd-card');
        copyImage(target, copyBtn);
        return;
      }
      var row = e.target && e.target.closest ? e.target.closest('[data-pd-task]') : null;
      if (row && state.opts.onOpen) state.opts.onOpen(row.getAttribute('data-pd-task'));
    });
    if (opts.listVersions) {
      var mine = state;
      opts.listVersions().then(function (list) {
        if (state !== mine) return;
        state.versions = list || [];
        draw();
      }, function () { /* sans versions : il reste « Il y a 7 jours » */ });
    }
  }

  function render(board, keep) {
    if (!state) return;
    // Un nouveau tableau (après une modification) : les écarts sont relus en arrière-plan.
    if (state.board && board !== state.board && state.cmp) state.cmp.stale = true;
    if (state.board && board !== state.board && state.comments) state.comments.stale = true;
    state.board = board;
    state.keep = keep || null;
    draw();
  }

  /** Écarts pour le point de départ choisi : lus une fois, relus quand le tableau change. */
  function comparison() {
    var ref = state.compare;
    if (!ref || !state.opts.loadCompare) return null;
    var cmp = state.cmp;
    if (cmp && cmp.ref === ref && !cmp.stale) return cmp;
    if (cmp && cmp.ref === ref && cmp.reloading) return cmp;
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

  function signed(n) {
    return (n > 0 ? '+' : n < 0 ? '−' : '±') + Math.abs(n);
  }

  /** Ligne d'écart d'un compteur ; `good` : sens où la hausse est une bonne nouvelle. */
  function deltaLine(n, sinceText, good) {
    var cls = !n ? 'pd-muted' : (n > 0) === good ? 'pd-good' : 'pd-bad';
    return '<div class="pd-kpi-delta"><b class="' + cls + '">' + esc(signed(n)) + '</b> ' + esc(sinceText) + '</div>';
  }

  function kpi(title, value, sub, cls, extra) {
    return '<div class="pd-card pd-kpi"><div class="pd-card-title">' + esc(title) + '</div>' +
      '<div class="pd-kpi-value' + (cls ? ' ' + cls : '') + '">' + esc(value) + '</div>' +
      '<div class="pd-kpi-sub">' + esc(sub) + '</div>' + (extra || '') + '</div>';
  }

  function bar(g) {
    return '<div class="pd-stack" role="img" aria-label="' + esc(STATES.map(function (s) { return t('state.' + s) + ' ' + g.states[s]; }).join(', ')) + '">' +
      STATES.filter(function (s) { return g.states[s]; }).map(function (s) {
        var title = t('state.' + s) + ' : ' + g.states[s];
        return '<span style="width:' + ((100 * g.states[s]) / g.total).toFixed(2) + '%;background:' + STATE_COLORS[s] + '" title="' + esc(title) + '"></span>';
      }).join('') + '</div>';
  }

  function groupDelta(d) {
    if (!d) return '';
    if (d.isNew) return ' <span class="pd-delta pd-muted">' + esc(t('newGroup')) + '</span>';
    if (!d.percent) return ' <span class="pd-delta pd-muted">=</span>';
    return ' <span class="pd-delta ' + (d.percent > 0 ? 'pd-good' : 'pd-bad') + '">' + (d.percent > 0 ? '▲' : '▼') + ' ' +
      esc(t('pts', { sign: '', n: Math.abs(d.percent) })) + '</span>';
  }

  function compareSelect() {
    var opts = [['', t('cmp.none')], ['week', t('cmp.week')]].concat(state.versions.slice().reverse().map(function (v) {
      return [v.id, t('cmp.version', { name: v.name, date: shortDate(v.frozenAt) })];
    }));
    // Version retenue mais pas encore listée (ou supprimée) : gardée pour ne pas changer en silence.
    if (state.compare && !opts.some(function (o) { return o[0] === state.compare; })) opts.push([state.compare, state.compare]);
    return '<label title="' + esc(t('compareTitle')) + '">' + esc(t('compareTo')) + ' <select class="pd-compare">' +
      opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === state.compare ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') +
      '</select></label>';
  }

  function milestonesCard(list, cmpData, sinceText) {
    var html = '<div class="pd-card pd-wide"><div class="pd-card-title"><span>' + esc(t('milestones')) +
      (cmpData ? ' <span class="pd-muted pd-title-note">· ' + esc(t('msVs', { label: cmpData.label })) + '</span>' : '') + '</span>' + copyButton('card') + '</div>';
    if (!list.length) return html + '<p class="pd-empty">' + esc(t('msNone')) + '</p></div>';
    var withBase = !!cmpData;
    html += '<table class="pd-table"><thead><tr><th>' + esc(t('msName')) + '</th>' +
      (withBase ? '<th>' + esc(t('msBase')) + '</th>' : '') +
      '<th>' + esc(t('msNow')) + '</th>' + (withBase ? '<th>' + esc(t('msShift')) + '</th>' : '') + '</tr></thead><tbody>';
    list.forEach(function (m) {
      var shift = '';
      if (withBase) {
        if (m.added) shift = '<span class="pd-muted">' + esc(t('msAdded')) + '</span>';
        else if (m.shift === null) shift = '';
        else {
          var cls = m.shift > 0 ? 'pd-bad' : m.shift < 0 ? 'pd-good' : 'pd-good';
          shift = '<b class="' + cls + '">' + esc(t('days', { sign: m.shift > 0 ? '+' : m.shift < 0 ? '−' : '', n: Math.abs(m.shift) })) + '</b>' +
            (m.inherited ? ' <span class="pd-muted">' + esc(t('inherited', { n: m.inherited })) + '</span>' : '');
        }
      }
      html += '<tr class="pd-link' + (m.done ? ' pd-done' : '') + '" data-pd-task="' + esc(m.id) + '"><td>' + (m.done ? '✓ ' : '') + esc(m.title) + '</td>' +
        (withBase ? '<td>' + esc(shortDate(m.baseDate)) + '</td>' : '') +
        '<td>' + esc(shortDate(m.date)) + '</td>' + (withBase ? '<td>' + shift + '</td>' : '') + '</tr>';
    });
    html += '</tbody></table>' + (withBase ? '<p class="pd-hint">' + esc(t('msHint')) + '</p>' : '') + '</div>';
    return html;
  }

  function watchedNow() {
    return state.watched || (state.board ? defaultWatched(state.board) : []);
  }

  /** Derniers commentaires : lus une fois, relus quand le tableau change (même règle que les écarts). */
  function comments() {
    if (!state.opts.loadComments) return {};
    var c = state.comments;
    if (c && !c.stale) return c.data || {};
    if (c && c.loading) return c.data || {};
    var next = { loading: true, data: c ? c.data : null, stale: false };
    state.comments = next;
    var mine = state;
    state.opts.loadComments().then(function (data) {
      if (state !== mine || state.comments !== next) return;
      next.loading = false;
      next.data = data || {};
      draw();
    }, function () { next.loading = false; next.data = next.data || {}; });
    return next.data || {};
  }

  function copyButton(which) {
    return '<button type="button" class="pd-copy" data-pd-copy="' + which + '" title="' + esc(t('copyTitle')) + '">' + esc(t(which === 'all' ? 'copyAll' : 'copy')) + '</button>';
  }

  function flash(btn, text) {
    var label = btn.textContent;
    btn.textContent = text;
    btn.disabled = true;
    setTimeout(function () { btn.textContent = label; btn.disabled = false; }, 2000);
  }

  /** Capture html2canvas → presse-papiers, sinon téléchargement PNG (cadre Apps Script sans droit de copie). */
  function copyImage(el, btn) {
    if (!el) { flash(btn, t('copyFailed')); return; }
    var load = root.loadExportLib ? root.loadExportLib('html2canvas') : Promise.resolve();
    load.then(function () {
      if (!root.html2canvas) { flash(btn, t('copyFailed')); return; }
      capture(el, btn);
    }, function () { flash(btn, t('copyFailed')); });
  }

  function capture(el, btn) {
    root.html2canvas(el, {
      backgroundColor: '#ffffff', scale: 2, logging: false,
      ignoreElements: function (n) { return n.classList && (n.classList.contains('pd-copy') || n.classList.contains('pd-chip-off')); }
    }).then(function (canvas) {
      canvas.toBlob(function (blob) {
        if (!blob) { flash(btn, t('copyFailed')); return; }
        var download = function () {
          var a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = 'tableau-de-bord.png';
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
    }, function () { flash(btn, t('copyFailed')); });
  }

  function watchCard(board) {
    var watched = watchedNow();
    var on = {};
    watched.forEach(function (n) { on[n] = true; });
    var chips = (board.tags || []).map(function (tag) {
      var key = String(tag.name).trim().toLowerCase();
      var active = !!on[key];
      return '<button type="button" class="pd-chip' + (active ? ' on' : ' pd-chip-off') + '" data-pd-tag="' + esc(key) + '" title="' + esc(t('watchChipTitle')) + '"' +
        (active && tag.color ? ' style="background:' + esc(tag.color) + ';border-color:' + esc(tag.color) + '"' : '') + '>' + esc(tag.name) + '</button>';
    }).join('');
    var html = '<div class="pd-card pd-wide"><div class="pd-card-title"><span>' + esc(t('watch')) + '</span>' + copyButton('card') + '</div>' +
      (chips ? '<div class="pd-chips">' + chips + '</div>' : '');
    if (!watched.length) return html + '<p class="pd-empty">' + esc(t('watchHint')) + '</p></div>';
    var list = watchList(board, state.keep, watched);
    if (!list.length) return html + '<p class="pd-empty">' + esc(t('watchNone')) + '</p></div>';
    var notes = comments();
    html += '<table class="pd-table"><thead><tr><th>' + esc(t('wTitle')) + '</th><th>' + esc(t('wTags')) + '</th><th>' + esc(t('wOwner')) + '</th><th>' +
      esc(t('wState')) + '</th><th>' + esc(t('wDue')) + '</th><th>' + esc(t('wComment')) + '</th></tr></thead><tbody>';
    list.forEach(function (w) {
      var c = notes[w.id];
      html += '<tr class="pd-link" data-pd-task="' + esc(w.id) + '"><td>' + esc(w.title) + '</td><td>' + esc(w.tags.join(', ')) + '</td><td>' + esc(w.owners.join(', ')) +
        '</td><td>' + esc(t('state.' + w.state)) + '</td><td' + (w.late ? ' class="pd-bad"' : '') + '>' + esc(shortDate(w.due)) + '</td><td class="pd-comment">' +
        (c ? '<span class="pd-muted">' + esc(shortDate(c.at)) + ' :</span> ' + esc(c.text) : '<span class="pd-muted">—</span>') + '</td></tr>';
    });
    return html + '</tbody></table></div>';
  }

  function draw() {
    if (!state || !state.board) return;
    var board = state.board;
    var options = groupOptions(board);
    var data = compute(board, state.keep, state.groupBy);
    var c = data.counters;
    var current = options.filter(function (o) { return o.id === data.groupBy; })[0];
    var cmp = comparison();
    var cmpData = cmp && cmp.data ? cmp.data : null;
    var d = null;
    var baseline = null;
    var sinceText = '';
    if (cmpData) {
      var known = null;
      if (cmpData.baseline) {
        known = {};
        cmpData.baseline.forEach(function (b) { known[b.id] = true; });
      }
      var past = pastBoard(board, cmpData.changes, cmpData.since, known);
      d = deltas(data, compute(past, state.keep, data.groupBy), doneSince(board, past, state.keep));
      var G = root.ProjectsGanttMap;
      baseline = cmpData.baseline || (G && G.baselineFromBoard ? G.baselineFromBoard(past) : null);
      sinceText = t('since', { date: shortDate(cmpData.since) });
    }
    var html = '<div class="pd-toolbar"><label title="' + esc(t('groupByTitle')) + '">' + esc(t('groupBy')) +
      ' <select class="pd-group-by">' + options.map(function (o) {
        return '<option value="' + esc(o.id) + '"' + (o.id === data.groupBy ? ' selected' : '') + '>' + esc(optionLabel(o)) + '</option>';
      }).join('') + '</select></label>' + compareSelect() +
      (cmp && cmp.loading ? '<span class="pd-filtered">' + esc(t('cmp.loading')) + '</span>' : '') +
      (cmp && cmp.error ? '<span class="pd-filtered pd-bad">' + esc(t('cmp.error')) + '</span>' : '') +
      (state.keep ? '<span class="pd-filtered">' + esc(t('filtered')) + '</span>' : '') + '<span class="pd-spacer"></span>' + copyButton('all') + '</div>';
    html += '<div class="pd-grid">' +
      kpi(t('open'), c.open, t('openSub', { total: c.total }), '', d ? deltaLine(d.counters.open, sinceText, false) : '') +
      kpi(t('done'), c.done, t('doneSub', { percent: c.percent }), '', d ? '<div class="pd-kpi-delta"><b class="' + (d.counters.doneSince ? 'pd-good' : 'pd-muted') + '">' + esc(t('doneSince', { n: d.counters.doneSince, since: '' }).trim()) + '</b> ' + esc(sinceText) + '</div>' : '') +
      kpi(t('late'), c.late, t('lateSub'), c.late ? 'pd-bad' : '', d ? deltaLine(d.counters.late, sinceText, false) : '') +
      kpi(t('blocked'), c.blocked + c.waiting, t('blockedSub', { blocked: c.blocked, waiting: c.waiting }), c.blocked ? 'pd-bad' : '',
        d ? deltaLine(d.counters.blocked + d.counters.waiting, sinceText, false) : '');
    html += '<div class="pd-card pd-wide"><div class="pd-card-title"><span>' + esc(t('progress', { by: optionLabel(current).toLowerCase() })) +
      (d ? ' <span class="pd-muted pd-title-note">· ' + esc(sinceText) + '</span>' : '') + '</span>' + copyButton('card') + '</div>';
    if (!data.groups.length) html += '<p class="pd-empty">' + esc(t('empty')) + '</p>';
    data.groups.forEach(function (g) {
      html += '<div class="pd-row"><span class="pd-label" title="' + esc(g.none ? noneLabel(data.groupBy) : g.label) + '">' +
        (g.none ? '<i>' + esc(noneLabel(data.groupBy)) + '</i>' : esc(g.label)) + '</span>' + bar(g) +
        '<span class="pd-pct"><b>' + g.percent + ' %</b>' + (d ? groupDelta(d.groups[g.key]) : '') + ' <span class="pd-muted">' + g.done + '/' + g.total + '</span>' +
        (g.late ? ' <span class="pd-late">' + esc(t('lateCount', { n: g.late })) + '</span>' : '') + '</span></div>';
    });
    html += '<div class="pd-legend">' + STATES.map(function (s) {
      return '<span><i style="background:' + STATE_COLORS[s] + '"></i>' + esc(t('state.' + s)) + '</span>';
    }).join('') + '</div><p class="pd-hint">' + esc(t('progressHint')) + ' ' + esc(t('scope')) + '</p></div>';
    html += milestonesCard(milestones(board, state.keep, baseline, root.ProjectsGanttMap), cmpData, sinceText);
    html += watchCard(board);
    html += '</div>';
    state.root.innerHTML = html;
  }

  function unmount() {
    if (state && state.container) state.container.innerHTML = '';
    state = null;
  }

  root.ProjectsDashboard = { mount: mount, render: render, unmount: unmount };
})(typeof window !== 'undefined' ? window : globalThis);
