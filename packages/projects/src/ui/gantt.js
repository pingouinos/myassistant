// Vue Gantt de projects (DECISIONS.md D-030), portée du Gantt de planner
// (client.js, gantt-adapter.js, module retiré par D-037) sur DHTMLX Gantt v10
// (édition libre, `window.gantt`, chargée par index.html). Contrat avec client.js :
//
//   window.ProjectsGantt.mount(container, {
//     lang,                         // 'fr' | 'en'
//     canEdit,                      // false pour un lecteur : ni glisser, ni lien, ni « + »
//     onUpdate(id, patch),          // sous-ensemble de { start, end, progress, dependencies }
//                                   //   (dates 'YYYY-MM-DD') -> Promise ; rejet = on annule
//     onMove(id, parentId, order),  // rattachement dans la grille -> Promise
//     onOpen(id),                   // ouvre le détail de la carte
//     onCreate(parentId)            // nouvelle tâche au planning sous parentId ('' = racine)
//   });
//     onVersions()                  // bouton « Versions » : figer / choisir une version à comparer
//   window.ProjectsGantt.render(board);   // board = résultat de api_getBoard, à chaque changement
//   window.ProjectsGantt.setBaseline(v);  // v = api_getVersion (version + tâches figées), null = fin de la comparaison
//   window.ProjectsGantt.setView(v);      // affiche la version v (lecture seule) au lieu du planning courant, null = retour
//                                         //   (opts.onStopView prévenu) ; avec setBaseline, compare deux versions quelconques
//   window.ProjectsGantt.side();          // panneau latéral (à droite du Gantt) que client.js remplit : versions et historique
//   window.ProjectsGantt.showTask(id);    // fait défiler jusqu'à la tâche et la sélectionne
//   window.ProjectsGantt.render(board, ids); // mode « Repérer » : toutes les tâches, `ids` (trouvées) surlignées
//   window.ProjectsGantt.locate(step);    // trouvée suivante (1), précédente (-1), courante (0) : déplie, centre, sélectionne ;
//                                         //   renvoie { index, total } (index 1..total, 0 si rien)
//   window.ProjectsGantt.unmount();
//
// Règles (D-030) : seules les tâches « Au planning » sont montrées, en arbre.
// Un parent (une tâche qui a des enfants au planning) est une ligne « project »
// en lecture seule : dates et avancement viennent de board.rollups, calculés
// sur ses enfants au planning. Ses enfants hors planning n'apparaissent que
// comme compteur (« 3 ouvertes · 1 en retard »), et un retard marque la barre.
//
// Dates : `end` est INCLUSIVE côté données (une tâche du 3 au 3 dure un jour,
// comme rollup() dans model/tree.ts) ; DHTMLX attend une fin exclusive, d'où
// le +1 jour à l'aller et le -1 jour au retour. Une tâche sans dates reste
// dans la grille, sans barre (« unscheduled » de DHTMLX) : on la date depuis
// sa carte.
//
// La première partie (ProjectsGanttMap) est pure — ni DOM ni DHTMLX — pour
// être testée hors navigateur (gantt-map.test.ts). Ce fichier est inséré tel
// quel dans la page (loader "text" d'esbuild), il n'est pas un module.
(function (root) {
  'use strict';

  // ======================================================================
  // Partie pure : board -> lignes et liens du Gantt, contrôles de l'arbre.
  // ======================================================================

  // Même palette que planner (gantt-adapter.js), une couleur par lot racine.
  var COLOR_PRESETS = ['#2a78d6', '#eb6834', '#1baf7a', '#eda100', '#e87ba4', '#008300', '#4a3aa7', '#e34948'];
  var DEFAULT_MAX_DEPTH = 6;
  var RANGE_PADDING_DAYS = 30;

  function isIsoDate(s) {
    return /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')) && !isNaN(Date.parse(s + 'T00:00:00Z'));
  }

  function addDaysIso(iso, n) {
    var t = Date.parse(iso + 'T00:00:00Z');
    if (isNaN(t)) return '';
    return new Date(t + n * 86400000).toISOString().slice(0, 10);
  }

  function clampProgress(n) {
    n = Math.round(Number(n) || 0);
    return Math.min(100, Math.max(0, n));
  }

  function isDoneState(state) {
    return String(state || '').trim().toLowerCase() === 'done';
  }

  /**
   * Arbre complet (toutes les tâches, au planning ou non), avec la même
   * correction que buildTree (model/tree.ts) : un parent absent ou une boucle
   * renvoie la tâche à la racine.
   */
  function fullTree(tasks) {
    var byId = {};
    (tasks || []).forEach(function (t) { if (t && t.id) byId[t.id] = t; });
    var parent = {};
    Object.keys(byId).forEach(function (id) {
      var t = byId[id];
      var p = t.parentId;
      if (!p || !byId[p]) { parent[id] = ''; return; }
      var seen = {};
      seen[id] = true;
      var cur = p;
      var loop = false;
      while (cur) {
        if (seen[cur]) { loop = true; break; }
        seen[cur] = true;
        var c = byId[cur];
        cur = c && c.parentId && byId[c.parentId] ? c.parentId : '';
      }
      parent[id] = loop ? '' : p;
    });
    var children = {};
    Object.keys(parent).forEach(function (id) {
      var p = parent[id];
      if (!p) return;
      (children[p] = children[p] || []).push(id);
    });
    return { byId: byId, parent: parent, children: children };
  }

  function depthIn(tree, id) {
    var d = 1;
    var p = tree.parent[id];
    while (p) { d++; p = tree.parent[p]; }
    return d;
  }

  function heightIn(tree, id) {
    var kids = tree.children[id] || [];
    var h = 0;
    kids.forEach(function (k) { h = Math.max(h, heightIn(tree, k)); });
    return 1 + h;
  }

  function isDescendant(tree, candidate, ancestor) {
    var p = tree.parent[candidate];
    while (p) {
      if (p === ancestor) return true;
      p = tree.parent[p];
    }
    return false;
  }

  /**
   * Peut-on rattacher `id` (et sa branche) sous `newParentId` ('' = racine) ?
   * Même règle que canMove (model/tree.ts), que le serveur applique aussi.
   * Renvoie { ok: true } ou { ok: false, reason: 'self'|'descendant'|'depth'|'unknown' }.
   */
  function checkMove(board, id, newParentId) {
    var tree = fullTree(board && board.tasks);
    var max = (board && board.maxDepth) || DEFAULT_MAX_DEPTH;
    var target = newParentId ? String(newParentId) : '';
    if (!tree.byId[id]) return { ok: false, reason: 'unknown' };
    if (!target) return heightIn(tree, id) <= max ? { ok: true } : { ok: false, reason: 'depth' };
    if (!tree.byId[target]) return { ok: false, reason: 'unknown' };
    if (target === id) return { ok: false, reason: 'self' };
    if (isDescendant(tree, target, id)) return { ok: false, reason: 'descendant' };
    return depthIn(tree, target) + heightIn(tree, id) <= max ? { ok: true } : { ok: false, reason: 'depth' };
  }

  /**
   * Rang à envoyer à onMove pour une tâche posée entre deux frères (leurs
   * `order`, null s'il n'y en a pas de ce côté).
   */
  function orderBetween(prev, next) {
    var hasPrev = prev !== null && prev !== undefined && !isNaN(Number(prev));
    var hasNext = next !== null && next !== undefined && !isNaN(Number(next));
    if (!hasPrev && !hasNext) return 0;
    if (!hasPrev) return Number(next) - 1;
    if (!hasNext) return Number(prev) + 1;
    prev = Number(prev);
    next = Number(next);
    return next > prev ? (prev + next) / 2 : prev + 1;
  }

  // Dépendances à la MS Project (D-031, model/deps.ts) : un jeton par précédente,
  // « T-1 » (fin → début), « T-1:SS », « T-1:FS+2 », « T-1:FF-1 ».
  var LINK_TYPES = ['FS', 'SS', 'FF', 'SF']; // index = type de lien DHTMLX ('0' fin → début … '3' début → fin)

  function parseDep(token) {
    var m = /^(.+?)(?::(FS|SS|FF|SF)([+-]\d+)?)?$/.exec(String(token == null ? '' : token).trim());
    return m && m[1].trim() ? { id: m[1].trim(), type: m[2] || 'FS', lag: m[3] ? parseInt(m[3], 10) : 0 } : null;
  }

  function formatDep(d) {
    var lag = Math.round(Number(d.lag) || 0);
    if (d.type === 'FS' && !lag) return d.id;
    return d.id + ':' + d.type + (lag ? (lag > 0 ? '+' : '') + lag : '');
  }

  function depsOfTask(t) {
    var seen = {};
    return ((t && t.dependencies) || []).map(parseDep).filter(function (d) {
      if (!d || d.id === (t && t.id) || seen[d.id]) return false;
      seen[d.id] = true;
      return true;
    });
  }

  /**
   * Début au plus tôt (numéro de jour) qu'imposent les liens `deps` à une tâche
   * de `len` jours après son début ; null sans précédente datée. `span(id)`
   * donne { start, end } (ISO, fin incluse) de la précédente. Même règle que
   * model/schedule.ts.
   */
  /**
   * Jours travaillés du projet (D-032), même calcul que model/calendar.ts :
   * les jours travaillés sont numérotés à la suite, un jour chômé prend le
   * numéro du suivant comme début et du précédent comme fin. Sans liste, tous
   * les jours comptent (jours calendaires).
   */
  var WEEKDAYS = [1, 2, 3, 4, 5, 6, 7];
  function workCalendar(workingDays) {
    var days = WEEKDAYS.filter(function (d) { return (workingDays || WEEKDAYS).some(function (v) { return Number(v) === d; }); });
    if (!days.length) days = [1, 2, 3, 4, 5];
    var works = WEEKDAYS.map(function (d) { return days.indexOf(d) >= 0; }); // 0 = lundi
    var prefix = [0];
    works.forEach(function (w, r) { prefix.push(prefix[r] + (w ? 1 : 0)); });
    var perWeek = days.length;
    // Le jour 0 (1970-01-01) est un jeudi : le lundi précédent est le jour -3.
    var before = function (n) {
      var m = n + 3;
      var weeks = Math.floor(m / 7);
      return weeks * perWeek + prefix[m - weeks * 7];
    };
    return {
      days: days,
      startIdx: function (iso) { var n = dayNum(iso); return n === null ? null : before(n); },
      endIdx: function (iso) { var n = dayNum(iso); return n === null ? null : before(n + 1) - 1; },
      fromIdx: function (i) {
        // Indice non numérique (calcul cassé en amont) : pas de date, plutôt qu'une boucle sans fin.
        if (typeof i !== 'number' || !isFinite(i)) return '';
        i = Math.round(i);
        var weeks = Math.floor(i / perWeek);
        var rem = i - weeks * perWeek;
        var r = 0;
        while (r < 7 && !(works[r] && prefix[r] === rem)) r++;
        return new Date((weeks * 7 + r - 3) * 86400000).toISOString().slice(0, 10);
      },
      isWorking: function (iso) {
        var n = dayNum(iso);
        return n === null || works[(((n + 3) % 7) + 7) % 7];
      }
    };
  }

  function earliestDay(deps, len, span, milestone, cal) {
    var best = null;
    deps.forEach(function (d) {
      var s = span(d.id);
      if (!s || !s.start || !s.end) return;
      var ps = cal.startIdx(s.start);
      var pe = cal.endIdx(s.end);
      // Un jalon (0 jour, comme dans MS Project) tombe le jour même de la fin de sa précédente.
      var day = d.type === 'FS' ? pe + (milestone ? 0 : 1) + d.lag : d.type === 'SS' ? ps + d.lag : d.type === 'FF' ? pe + d.lag - len : ps - 1 + d.lag - len;
      if (best === null || day > best) best = day;
    });
    return best;
  }

  /** Vrai si `from` dépend déjà, directement ou non, de `to` (le lien to → from ferait une boucle). */
  function dependsOn(byId, from, to) {
    var seen = {};
    var stack = [from];
    while (stack.length) {
      var cur = stack.pop();
      if (cur === to) return true;
      if (seen[cur]) continue;
      seen[cur] = true;
      depsOfTask(byId[cur]).forEach(function (d) { stack.push(d.id); });
    }
    return false;
  }

  /**
   * Un lien source → target dessiné dans le Gantt est-il acceptable ?
   * Renvoie '' si oui, sinon la raison ('type'|'self'|'hidden'|'duplicate'|'family'|'cycle').
   */
  function checkLink(board, source, target, type) {
    if (!LINK_TYPES[Number(type)]) return 'type';
    if (source === target) return 'self';
    var byId = {};
    (board && board.tasks || []).forEach(function (t) { byId[t.id] = t; });
    var s = byId[source];
    var t = byId[target];
    if (!s || !t || !s.inPlanning || !t.inPlanning) return 'hidden';
    if (depsOfTask(t).some(function (d) { return d.id === source; })) return 'duplicate';
    if (isAncestor(byId, source, target) || isAncestor(byId, target, source)) return 'family';
    if (dependsOn(byId, source, target)) return 'cycle';
    return '';
  }

  /** Vrai si `anc` est un ancêtre de `id` (comme MS Project, on ne lie pas une tâche à son récapitulatif). */
  function isAncestor(byId, anc, id) {
    var cur = byId[id] && byId[id].parentId;
    for (var i = 0; cur && i < 20; i++) {
      if (cur === anc) return true;
      cur = byId[cur] && byId[cur].parentId;
    }
    return false;
  }

  /**
   * Board -> { rows, links, range }. Chaque ligne :
   *   id, text, parent ('' = racine), kind ('parent'|'milestone'|'task'),
   *   start, endExclusive (ISO, vides si non planifiée), unscheduled, days,
   *   progress (0..100), color, depth, canAddChild, openOutside, lateOutside, done, locked, owners.
   * Les lignes sont dans l'ordre d'affichage (parcours en profondeur, frères triés par `order`).
   */
  function mapBoard(board) {
    var tasks = (board && board.tasks) || [];
    var rollups = (board && board.rollups) || {};
    var today = (board && isIsoDate(board.today)) ? board.today : new Date().toISOString().slice(0, 10);
    var max = (board && board.maxDepth) || DEFAULT_MAX_DEPTH;
    var cal = workCalendar(board && board.project && board.project.workingDays);
    var tree = fullTree(tasks);
    var index = {};
    tasks.forEach(function (t, i) { index[t.id] = i; });

    var shown = {};
    tasks.forEach(function (t) { if (t && t.id && t.inPlanning === true) shown[t.id] = true; });

    // Parent dans le Gantt : l'ancêtre au planning le plus proche (normalement
    // le parent direct, puisque cocher une tâche coche ses ancêtres).
    var gParent = {};
    Object.keys(shown).forEach(function (id) {
      var p = tree.parent[id];
      while (p && !shown[p]) p = tree.parent[p];
      gParent[id] = p || '';
    });
    var gChildren = {};
    var gRoots = [];
    Object.keys(shown).forEach(function (id) {
      var p = gParent[id];
      if (p) (gChildren[p] = gChildren[p] || []).push(id);
      else gRoots.push(id);
    });
    var bySiblingOrder = function (a, b) {
      var oa = Number(tree.byId[a].order) || 0;
      var ob = Number(tree.byId[b].order) || 0;
      return oa !== ob ? oa - ob : index[a] - index[b];
    };

    var rows = [];
    var colorOfRoot = {};
    var nextColor = 0;
    var minDate = today;
    var maxDate = today;

    var visit = function (id, rootId) {
      var t = tree.byId[id];
      var kids = (gChildren[id] || []).slice().sort(bySiblingOrder);
      var isParent = kids.length > 0;
      var r = rollups[id] || null;
      var start = '';
      var end = '';
      var progress = 0;
      var done = isDoneState(t.state);
      if (isParent && r) {
        start = r.start || '';
        end = r.end || '';
        progress = clampProgress(r.progress);
      } else {
        start = t.start || '';
        end = t.end || '';
        progress = done ? 100 : clampProgress(t.progress);
      }
      if (!isIsoDate(start)) start = '';
      if (!isIsoDate(end)) end = '';
      if (start && !end) end = start;
      if (end && !start) start = end;
      if (start && end < start) end = start;

      var milestone = !isParent && t.milestone === true;
      if (milestone && start) start = end; // un jalon tombe sur son échéance
      var kind = isParent ? 'parent' : (milestone ? 'milestone' : 'task');
      var unscheduled = !start;

      if (!colorOfRoot[rootId]) {
        colorOfRoot[rootId] = COLOR_PRESETS[nextColor % COLOR_PRESETS.length];
        nextColor++;
      }
      if (start && start < minDate) minDate = start;
      if (end && end > maxDate) maxDate = end;

      var depth = depthIn(tree, id);
      rows.push({
        id: id,
        text: String(t.title || ''),
        parent: gParent[id],
        kind: kind,
        start: start,
        endExclusive: unscheduled ? '' : (milestone ? start : addDaysIso(end, 1)),
        unscheduled: unscheduled,
        days: unscheduled || milestone ? 0 : Math.max(1, cal.endIdx(end) - cal.startIdx(start) + 1),
        progress: progress,
        color: colorOfRoot[rootId],
        depth: depth,
        canAddChild: depth < max,
        openOutside: r ? Number(r.openOutside) || 0 : 0,
        lateOutside: r ? Number(r.lateOutside) || 0 : 0,
        done: done,
        locked: !isParent && t.locked === true,
        series: isParent && !!t.series,
        owners: (t.owners || []).map(function (o) { return o && (o.name || o.email) || ''; }).filter(Boolean)
      });
      kids.forEach(function (k) { visit(k, rootId); });
    };
    gRoots.sort(bySiblingOrder).forEach(function (id) { visit(id, id); });

    // Verrouillée mais commençant plus tôt que ses liens ne le permettent : le
    // recalage automatique ne la bouge pas, c'est à régler à la main (comme planner).
    var spanOf = {};
    rows.forEach(function (r) {
      spanOf[r.id] = r.unscheduled ? null : { start: r.start, end: r.kind === 'milestone' ? r.start : addDaysIso(r.endExclusive, -1) };
    });
    rows.forEach(function (r) {
      r.conflict = false;
      if (!r.locked || r.unscheduled) return;
      var span = spanOf[r.id];
      var len = Math.max(0, cal.endIdx(span.end) - cal.startIdx(span.start));
      var e = earliestDay(depsOfTask(tree.byId[r.id]), len, function (id) { return spanOf[id]; }, r.kind === 'milestone', cal);
      if (e !== null && e > cal.startIdx(r.start)) r.conflict = true;
    });

    var links = [];
    rows.forEach(function (row) {
      depsOfTask(tree.byId[row.id]).forEach(function (d) {
        if (!shown[d.id]) return; // dépendance vers une tâche non montrée : ignorée
        var link = { id: d.id + '__' + row.id, source: d.id, target: row.id, type: String(LINK_TYPES.indexOf(d.type)) };
        if (d.lag) link.lag = d.lag;
        links.push(link);
      });
    });

    return {
      rows: rows,
      links: links,
      range: { start: addDaysIso(minDate, -RANGE_PADDING_DAYS), end: addDaysIso(maxDate, RANGE_PADDING_DAYS) },
      today: today,
      workingDays: cal.days
    };
  }

  function dayNum(iso) {
    var t = Date.parse(String(iso || '') + 'T00:00:00Z');
    return isNaN(t) ? null : Math.round(t / 86400000);
  }

  /** Écart en jours calendaires de `before` à `after` ; 0 si l'une des dates manque. */
  function shiftDays(before, after) {
    var a = dayNum(before);
    var b = dayNum(after);
    return a === null || b === null ? 0 : b - a;
  }

  /**
   * Lignes du Gantt (mapBoard) comparées aux tâches d'une version figée
   * (D-027, comme planner) : écart de début / fin par tâche (jours
   * calendaires, positif = plus tard), tâches ajoutées depuis la version,
   * tâches de la version qui ne sont plus au planning, dérive de la fin.
   */
  function computeDrift(rows, baseline) {
    var base = {};
    (baseline || []).forEach(function (b) { base[b.id] = b; });
    var byTask = {};
    var slipped = 0;
    var advanced = 0;
    var added = 0;
    var currentEnd = '';
    var seen = {};
    rows.forEach(function (r) {
      seen[r.id] = true;
      var end = r.unscheduled ? '' : (r.kind === 'milestone' ? r.start : addDaysIso(r.endExclusive, -1));
      if (end && end > currentEnd) currentEnd = end;
      var b = base[r.id];
      if (!b) {
        added++;
        byTask[r.id] = { baseStart: '', baseEnd: '', startShift: 0, endShift: 0, status: 'added' };
        return;
      }
      var startShift = r.unscheduled ? 0 : shiftDays(b.start, r.start);
      var endShift = shiftDays(b.end, end);
      if (endShift > 0) slipped++;
      if (endShift < 0) advanced++;
      byTask[r.id] = {
        baseStart: b.start, baseEnd: b.end, startShift: startShift, endShift: endShift,
        status: startShift || endShift ? 'moved' : 'same',
        // Rattachée ailleurs dans l'arbre (⇅ : présente des deux côtés, pas à la même place).
        reparented: (b.parentId || '') !== (r.parent || '')
      };
    });
    var removed = (baseline || []).filter(function (b) { return !seen[b.id]; });
    var baselineEnd = (baseline || []).reduce(function (m, b) { return b.end && b.end > m ? b.end : m; }, '');
    return {
      byTask: byTask,
      removed: removed,
      summary: { baselineEnd: baselineEnd, currentEnd: currentEnd, endShift: shiftDays(baselineEnd, currentEnd), slipped: slipped, advanced: advanced, added: added, removed: removed.length }
    };
  }

  /**
   * Board à afficher pour une version figée (api_getVersion) : ses tâches, au
   * planning, avec les dates figées. Un parent garde ses dates figées (déjà
   * cumulées au figeage) en guise de rollups. Calendrier, tags et profondeur
   * viennent du board courant. Une version figée avant le modèle v9 n'a ni
   * liens ni ordre : les tâches y gardent l'ordre de l'onglet.
   */
  function versionBoard(detail, board) {
    var list = (detail && detail.tasks) || [];
    var rollups = {};
    var tasks = list.map(function (b, i) {
      rollups[b.id] = { start: b.start || '', end: b.end || '', progress: b.progress || 0, openOutside: 0, lateOutside: 0 };
      return {
        id: b.id,
        parentId: b.parentId || '',
        title: b.title,
        start: b.start || '',
        end: b.end || '',
        progress: b.progress || 0,
        milestone: !!b.milestone,
        inPlanning: true,
        order: b.order === null || b.order === undefined ? i : b.order,
        dependencies: b.dependencies || [],
        owners: []
      };
    });
    return {
      tasks: tasks,
      rollups: rollups,
      today: board && board.today,
      maxDepth: board && board.maxDepth,
      project: board && board.project,
      tags: (board && board.tags) || []
    };
  }

  /**
   * Le planning courant vu comme une version (tâches figées) : pour le
   * comparer à une version, dans un sens ou dans l'autre. Mêmes dates que
   * le Gantt (mapBoard), parent = parent dans le Gantt.
   */
  function baselineFromBoard(board) {
    return mapBoard(board).rows.map(function (r) {
      var end = r.unscheduled ? '' : (r.kind === 'milestone' ? r.start : addDaysIso(r.endExclusive, -1));
      return { id: r.id, title: r.text, parentId: r.parent || '', start: r.start, end: end, progress: r.progress, milestone: r.kind === 'milestone' };
    });
  }

  /**
   * Liste des différences de la section « Comparer » : `changed`
   * (≠, dates différentes), `base` (<, seulement dans la Base), `target` (>,
   * seulement dans la Cible), `same` (identique, listée seulement avec
   * `all`), et `reparented` (⇅) en plus. Dans l'ordre du Gantt de la Cible,
   * les tâches retirées à la fin.
   */
  function compareEntries(rows, baseline, all) {
    var drift = computeDrift(rows, baseline);
    var out = [];
    rows.forEach(function (r) {
      var d = drift.byTask[r.id];
      var end = r.unscheduled ? '' : (r.kind === 'milestone' ? r.start : addDaysIso(r.endExclusive, -1));
      var kind = d.status === 'added' ? 'target' : d.status === 'moved' ? 'changed' : 'same';
      if (kind === 'same' && !d.reparented && !all) return;
      out.push({
        id: r.id, title: r.text, kind: kind, reparented: !!d.reparented,
        baseStart: d.baseStart, baseEnd: d.baseEnd, start: r.start, end: end, endShift: d.endShift
      });
    });
    drift.removed.forEach(function (b) {
      out.push({ id: b.id, title: b.title, kind: 'base', reparented: false, baseStart: b.start, baseEnd: b.end, start: '', end: '', endShift: 0 });
    });
    return { entries: out, summary: drift.summary };
  }

  /**
   * Onglet « Glissements » de la section « Comparer » : les tâches (pas les
   * lots) qui finissent plus tard que dans la Base, l'écart de fin découpé en
   * part subie (poussée par une précédente) et part propre. Subi = le début a
   * glissé, au plus d'autant que la plus en retard de ses précédentes (sa fin
   * pour un lien fin → début ou fin → fin, son début pour les deux autres), et
   * jamais plus que l'écart de fin ; le reste est propre. Calculé sur les
   * dates seules, sans l'Activité : vaut aussi pour l'historique ancien.
   * Triées par part propre, puis par écart total.
   */
  function slipEntries(mapped, baseline) {
    var rows = (mapped && mapped.rows) || [];
    var drift = computeDrift(rows, baseline);
    var preds = {};
    ((mapped && mapped.links) || []).forEach(function (l) {
      (preds[l.target] = preds[l.target] || []).push(l);
    });
    var out = [];
    rows.forEach(function (r) {
      var d = drift.byTask[r.id];
      if (r.kind === 'parent' || !d || d.status === 'added' || d.endShift <= 0) return;
      var pushed = 0;
      var by = '';
      (preds[r.id] || []).forEach(function (l) {
        var p = drift.byTask[l.source];
        if (!p || p.status === 'added') return;
        var type = LINK_TYPES[Number(l.type)] || 'FS';
        var shift = type === 'FS' || type === 'FF' ? p.endShift : p.startShift;
        if (shift > pushed) { pushed = shift; by = l.source; }
      });
      var inherited = Math.max(0, Math.min(d.startShift, pushed, d.endShift));
      var end = r.kind === 'milestone' ? r.start : addDaysIso(r.endExclusive, -1);
      out.push({
        id: r.id, title: r.text, baseEnd: d.baseEnd, end: end, done: !!r.done, owners: r.owners || [],
        endShift: d.endShift, inherited: inherited, own: d.endShift - inherited, pushedBy: inherited ? by : ''
      });
    });
    out.sort(function (a, b) { return b.own - a.own || b.endShift - a.endShift; });
    var own = out.reduce(function (s, e) { return s + e.own; }, 0);
    return { entries: out, summary: { endShift: drift.summary.endShift, slipped: out.length, own: own, inherited: out.reduce(function (s, e) { return s + e.inherited; }, 0) } };
  }

  /**
   * Chemin critique (méthode du chemin critique, repris de planner,
   * scheduling.computeCriticalPath). Comme dans planner, chaque tâche sans
   * précédente part de son début réel, et chaque suivante est recalée au
   * lendemain de la fin de ses précédentes : un écart laissé à la main entre
   * deux tâches liées (un week-end, par exemple) ne donne donc pas de marge.
   * Une tâche est critique si sa marge (début au plus tard − début au plus
   * tôt) est nulle : un jour de retard repousse la fin du projet.
   *
   * Le calcul porte sur les feuilles (un parent n'a pas de durée propre) :
   * un lien qui part d'un parent part de chacune de ses feuilles, un lien qui
   * arrive sur un parent arrive sur chacune. Un parent est critique s'il
   * contient une feuille critique. Un lien est critique s'il relie deux
   * feuilles critiques sans jeu. Dates inclusives, jours calendaires, comme
   * le report automatique.
   *
   * mapped : sortie de mapBoard. Renvoie { tasks: {id: true}, links: {id: true},
   * projectEnd } (fin au plus tôt, écarts laissés à la main retirés).
   */
  function computeCriticalPath(mapped) {
    var cal = workCalendar(mapped && mapped.workingDays);
    var rows = (mapped && mapped.rows) || [];
    var links = (mapped && mapped.links) || [];
    var byId = {};
    var kids = {};
    rows.forEach(function (r) {
      byId[r.id] = r;
      if (r.parent) (kids[r.parent] = kids[r.parent] || []).push(r.id);
    });
    var leavesOf = function (id) {
      var out = [];
      var stack = [id];
      var seen = {};
      while (stack.length) {
        var cur = stack.pop();
        if (seen[cur]) continue;
        seen[cur] = true;
        var k = kids[cur];
        if (k && k.length) Array.prototype.push.apply(stack, k);
        else if (byId[cur] && !byId[cur].unscheduled) out.push(cur);
      }
      return out;
    };

    var leaves = rows.filter(function (r) { return !(kids[r.id] && kids[r.id].length) && !r.unscheduled; });
    if (!leaves.length) return { tasks: {}, links: {}, projectEnd: '' };

    // Arêtes entre feuilles, liens vers / depuis un parent dépliés ; chacune
    // garde le type et le décalage de son lien (D-031).
    var preds = {}; // feuille -> [arête]
    var succs = {};
    var edgesOf = {}; // id du lien -> [arête]
    links.forEach(function (l) {
      if (!byId[l.source] || !byId[l.target]) return;
      var targets = leavesOf(l.target);
      var type = LINK_TYPES[Number(l.type)] || 'FS';
      edgesOf[l.id] = [];
      leavesOf(l.source).forEach(function (a) {
        targets.forEach(function (b) {
          if (a === b) return;
          var edge = { a: a, b: b, type: type, lag: Number(l.lag) || 0 };
          edgesOf[l.id].push(edge);
          (preds[b] = preds[b] || []).push(edge);
          (succs[a] = succs[a] || []).push(edge);
        });
      });
    });

    // Durée en jours travaillés (fin incluse ; un jalon compte un jour, comme dans le report).
    var dur = {};
    leaves.forEach(function (r) {
      dur[r.id] = r.kind === 'milestone' ? 1 : Math.max(1, cal.endIdx(addDaysIso(r.endExclusive, -1)) - cal.startIdx(r.start) + 1);
    });

    // Un jalon cible d'un lien fin → début tombe le jour de la fin de sa précédente, pas le lendemain.
    var gap = function (e) { return e.type === 'FS' && byId[e.b].kind === 'milestone' ? -1 : 0; };

    // Début au plus tôt qu'une arête impose à sa cible (fins exclusives).
    var bound = function (e) {
      return e.type === 'FS' ? ef[e.a] + e.lag + gap(e) : e.type === 'SS' ? es[e.a] + e.lag
        : e.type === 'FF' ? ef[e.a] + e.lag - dur[e.b] : es[e.a] + e.lag - dur[e.b];
    };

    // Dates au plus tôt (fin exclusive), en descendant les liens.
    var es = {};
    var ef = {};
    var onStack = {};
    var early = function (id) {
      if (ef[id] !== undefined) return ef[id];
      if (onStack[id]) return cal.startIdx(byId[id].start) + dur[id]; // boucle (ne devrait pas arriver) : coupée
      onStack[id] = true;
      var p = preds[id] || [];
      p.forEach(function (e) { early(e.a); });
      // Une précédente encore en cours de calcul (boucle de liens, par exemple via un
      // lien vers un parent qui contient la tâche) n'a pas de fin : elle ne compte pas.
      es[id] = p.reduce(function (m, e) { var b = bound(e); return isFinite(b) ? Math.max(m, b) : m; }, -Infinity);
      if (!isFinite(es[id])) es[id] = cal.startIdx(byId[id].start) || 0;
      ef[id] = es[id] + dur[id];
      delete onStack[id];
      return ef[id];
    };
    leaves.forEach(function (r) { early(r.id); });
    var endNum = leaves.reduce(function (m, r) { return isFinite(ef[r.id]) ? Math.max(m, ef[r.id]) : m; }, -Infinity);
    if (!isFinite(endNum)) return { tasks: {}, links: {}, projectEnd: '' };

    // Dates au plus tard, en remontant depuis la fin du projet.
    var ls = {};
    var late = function (id) {
      if (ls[id] !== undefined) return ls[id];
      if (onStack[id]) return endNum - dur[id];
      onStack[id] = true;
      // Fin au plus tard que chaque suivante laisse à cette tâche.
      var lf = (succs[id] || []).reduce(function (m, e) {
        var lsb = late(e.b);
        var limit = e.type === 'FS' ? lsb - e.lag - gap(e) : e.type === 'SS' ? lsb - e.lag + dur[id]
          : e.type === 'FF' ? lsb + dur[e.b] - e.lag : lsb + dur[e.b] - e.lag + dur[id];
        return Math.min(m, limit);
      }, endNum);
      ls[id] = lf - dur[id];
      delete onStack[id];
      return ls[id];
    };

    var critical = {};
    var tasks = {};
    leaves.forEach(function (r) {
      if (late(r.id) > es[r.id]) return;
      critical[r.id] = true;
      for (var p = r.id; p && byId[p]; p = byId[p].parent) tasks[p] = true;
    });

    var critLinks = {};
    Object.keys(edgesOf).forEach(function (lid) {
      if (edgesOf[lid].some(function (e) { return critical[e.a] && critical[e.b] && bound(e) === es[e.b]; })) critLinks[lid] = true;
    });
    return { tasks: tasks, links: critLinks, projectEnd: cal.fromIdx(endNum - 1) };
  }

  /**
   * Vue par niveaux (reprise de planner) : quelles lignes replier pour ne
   * montrer que `level` niveaux du Gantt (0 = tout déplier). Un parent est
   * replié s'il est au niveau `level` ou plus bas ; ses barres résument
   * alors toute sa descendance. Renvoie { collapsed: {id: true}, maxLevel }.
   */
  function levelView(rows, level) {
    var depth = {};
    var hasKids = {};
    (rows || []).forEach(function (r) {
      depth[r.id] = r.parent && depth[r.parent] ? depth[r.parent] + 1 : 1; // lignes dans l'ordre d'affichage : le parent d'abord
      if (r.parent) hasKids[r.parent] = true;
    });
    var maxLevel = 0;
    var collapsed = {};
    Object.keys(depth).forEach(function (id) {
      if (depth[id] > maxLevel) maxLevel = depth[id];
      if (level > 0 && hasKids[id] && depth[id] >= level) collapsed[id] = true;
    });
    return { collapsed: collapsed, maxLevel: maxLevel };
  }

  var STRINGS = {
    fr: {
      colTask: 'Tâche',
      colOwner: 'Responsable',
      colStart: 'Début',
      colDays: 'Jours',
      addChild: 'Ajouter une sous-tâche au planning',
      addRoot: 'Nouvelle tâche au planning',
      maxDepth: '{n} niveaux au plus',
      today: "Aujourd'hui",
      todayTitle: "Aller à aujourd'hui",
      todayPrefix: "Aujourd'hui : ",
      zoomIn: 'Zoom avant',
      zoomOut: 'Zoom arrière',
      zoom_day: 'Jour', zoom_week: 'Semaine', zoom_month: 'Mois', zoom_quarter: 'Trimestre', zoom_year: 'Année',
      weekFormat: 'Sem. %W',
      quarterFormat: 'T{q} {yyyy}',
      openOne: '{n} ouverte',
      openMany: '{n} ouvertes',
      late: '{n} en retard',
      counterTitle: 'Sous-tâches hors planning, non terminées',
      lateTitle: 'Une sous-tâche hors planning est en retard',
      rolledUp: 'Dates et avancement calculés depuis les sous-tâches au planning',
      unscheduled: 'Sans dates : ouvre la carte pour la planifier',
      locked: 'Verrouillée : décoche « Verrouillée dans le Gantt » dans la carte pour la déplacer',
      lockConflict: 'Conflit : verrouillée, elle commence avant la fin d\'une tâche dont elle dépend. Décale-la ou déverrouille-la.',
      versions: 'Versions',
      versionsTitle: 'Figer le planning, afficher une version figée ou comparer deux versions',
      viewSummary: 'Version « {name} », figée le {date} : lecture seule',
      viewStop: 'Revenir au planning actuel',
      viewGone: 'Cette tâche n\'existe plus dans le planning actuel.',
      critical: 'Chemin critique',
      gridTitle: 'Afficher ou masquer les colonnes de gauche (Tâche, Jours, Responsable, Début…) pour donner toute la largeur au planning',
      levels: 'Niveaux',
      levelsTitle: 'Choisir le nombre de niveaux affichés : une vue simplifiée, par exemple pour un export vers des slides',
      levelsLabel: 'Niveaux affichés',
      levelsAll: 'Tous',
      levelsAllTitle: 'Tous les niveaux',
      levelOne: '1 niveau',
      levelMany: '{n} niveaux',
      levelsHint: "Les tâches plus profondes sont repliées dans leur parent, dont la barre résume toute la branche. L'export reprend ce qui est affiché.",
      export: 'Exporter',
      exportTitle: 'Exporter le planning en image PNG ou en PDF',
      exportFrom: 'Du',
      exportTo: 'Au',
      exportFormat: 'Format',
      exportPng: 'Image PNG',
      exportPdf: 'Document PDF',
      exportGo: 'Exporter',
      exportCancel: 'Annuler',
      exportHint: "Toute la plage de dates, en pleine largeur, quels que soient le zoom et le défilement. Ce qui est replié, comparé ou mis en évidence à l'écran l'est aussi dans l'export.",
      exportBadRange: 'Plage de dates invalide.',
      exportRunning: 'Export en cours…',
      exportDone: 'Planning exporté.',
      exportFailed: "Échec de l'export : ",
      share: 'Partager',
      shareTitle: 'Copier un lien qui rouvre ce Gantt avec la recherche, les filtres et les réglages actuels',
      shareLink: 'Lien de cette vue',
      shareEmbed: 'Pour intégrer dans un site (lecture seule, sans en-tête)',
      shareHint: "Le lien reprend la recherche, la recherche avancée, le zoom, les niveaux, la couleur, le chemin critique et la grille. Il ne donne aucun droit : le destinataire doit déjà avoir accès au projet.",
      shareCopy: 'Copier le lien',
      shareClose: 'Fermer',
      shareCopied: 'Lien copié.',
      shareCopyFailed: 'Copie impossible : sélectionnez le lien et copiez-le (Ctrl+C).',
      exportNoLib: "Export impossible : la bibliothèque {lib} n'a pas pu se charger (réseau ou bloqueur ?).",
      criticalTitle: 'Afficher ou masquer le chemin critique : les tâches dont le moindre retard repousse la fin du projet',
      colDrift: 'Écart',
      driftDays: '{n} j',
      driftNew: 'nouv.',
      driftNewTitle: 'Tâche absente de la Base',
      driftShiftTitle: 'Base : {start} → {end}',
      driftCurrent: 'planning actuel',
      driftSummary: 'Base « {name} » (bleu) → Cible « {target} » (rouge) : fin du projet {shift} ({from} → {to}) · {slipped} tâche(s) qui finissent plus tard · {added} ajoutée(s) · {removed} retirée(s)',
      driftRemovedTitle: 'Dans la Base seulement : {list}',
      driftStop: 'Arrêter la comparaison',
      empty: 'Aucune tâche au planning.',
      emptyHint: 'Coche « Au planning » sur une carte du Kanban, ou crée une tâche ici.',
      create: '+ Nouvelle tâche',
      saveFailed: "Modification non enregistrée, l'affichage est revenu en arrière.",
      moveSelf: 'Une tâche ne peut pas être son propre parent.',
      moveDescendant: "Impossible de déplacer une tâche sous l'une de ses sous-tâches.",
      moveDepth: '{n} niveaux au plus : ce déplacement en ferait un de trop.',
      linkType: 'Type de lien inconnu.',
      linkCycle: 'Ce lien créerait une boucle de dépendances.',
      linkFamily: 'Une tâche ne se lie pas à sa tâche parente ni à ses sous-tâches.',
      linkTitle: '{from} → {to}',
      linkTypeLabel: 'Type de lien',
      linkFS: 'Fin → début (FD)',
      linkSS: 'Début → début (DD)',
      linkFF: 'Fin → fin (FF)',
      linkSF: 'Début → fin (DF)',
      linkLag: 'Décalage (jours)',
      linkLagHint: 'Positif = attente, négatif = chevauchement. La tâche suivante démarre au plus tôt.',
      linkDelete: 'Supprimer le lien',
      linkCancel: 'Annuler',
      linkSave: 'Enregistrer',
      noLibrary: "La bibliothèque Gantt n'a pas pu être chargée (réseau ou bloqueur ?).",
      colorBy: 'Couleur',
      colorByTitle: 'Colorer les barres selon un critère (retenu dans ce navigateur)',
      'colorMode.lot': 'Par lot',
      'colorMode.tag': 'Par tag',
      'colorMode.owner': 'Par responsable',
      'colorMode.state': 'Par statut',
      'colorMode.priority': 'Par criticité',
      colorNone: 'Aucun',
      colorParents: 'Tâches parentes',
      'state.Not started': 'À faire', 'state.In progress': 'En cours', 'state.Waiting': 'En attente', 'state.Blocked': 'Bloqué', 'state.Done': 'Terminé'
    },
    en: {
      colTask: 'Task',
      colOwner: 'Owner',
      colStart: 'Start',
      colDays: 'Days',
      addChild: 'Add a planned sub-task',
      addRoot: 'New planned task',
      maxDepth: '{n} levels at most',
      today: 'Today',
      todayTitle: 'Jump to today',
      todayPrefix: 'Today: ',
      zoomIn: 'Zoom in',
      zoomOut: 'Zoom out',
      zoom_day: 'Day', zoom_week: 'Week', zoom_month: 'Month', zoom_quarter: 'Quarter', zoom_year: 'Year',
      weekFormat: 'Week #%W',
      quarterFormat: 'Q{q} {yyyy}',
      openOne: '{n} open',
      openMany: '{n} open',
      late: '{n} late',
      counterTitle: 'Sub-tasks outside the planning, not done',
      lateTitle: 'A sub-task outside the planning is late',
      rolledUp: 'Dates and progress computed from the planned sub-tasks',
      unscheduled: 'No dates yet: open the card to schedule it',
      locked: 'Locked: untick "Locked in the Gantt" on the card to move it',
      lockConflict: 'Conflict: locked, it starts before a task it depends on ends. Move it or unlock it.',
      versions: 'Versions',
      versionsTitle: 'Freeze the planning, show a frozen version or compare two versions',
      viewSummary: 'Version "{name}", frozen on {date}: read-only',
      viewStop: 'Back to the current planning',
      viewGone: 'This task no longer exists in the current planning.',
      critical: 'Critical path',
      gridTitle: 'Show or hide the left-hand columns (Task, Days, Owner, Start…) to give the whole width to the chart',
      levels: 'Levels',
      levelsTitle: 'Choose how many levels are shown: a simplified view, for instance to export into slides',
      levelsLabel: 'Levels shown',
      levelsAll: 'All',
      levelsAllTitle: 'All levels',
      levelOne: '1 level',
      levelMany: '{n} levels',
      levelsHint: 'Deeper tasks are collapsed into their parent, whose bar sums up the whole branch. The export captures what is shown.',
      export: 'Export',
      exportTitle: 'Export the planning as a PNG image or a PDF',
      exportFrom: 'From',
      exportTo: 'To',
      exportFormat: 'Format',
      exportPng: 'PNG image',
      exportPdf: 'PDF document',
      exportGo: 'Export',
      exportCancel: 'Cancel',
      exportHint: 'The whole date range at full width, whatever the zoom and scroll position. What is collapsed, compared or highlighted on screen is exported the same way.',
      exportBadRange: 'Invalid date range.',
      exportRunning: 'Exporting…',
      exportDone: 'Planning exported.',
      share: 'Share',
      shareTitle: 'Copy a link that reopens this Gantt with the current search, filters and settings',
      shareLink: 'Link to this view',
      shareEmbed: 'For embedding in a site (read-only, no header)',
      shareHint: 'The link carries the search, the advanced search, the zoom, the levels, the colour, the critical path and the grid. It grants no rights: the recipient must already have access to the project.',
      shareCopy: 'Copy link',
      shareClose: 'Close',
      shareCopied: 'Link copied.',
      shareCopyFailed: 'Could not copy: select the link and copy it (Ctrl+C).',
      exportFailed: 'Export failed: ',
      exportNoLib: 'Cannot export: the {lib} library failed to load (network issue or blocker?).',
      criticalTitle: 'Show or hide the critical path: the tasks whose slightest delay pushes back the project end',
      colDrift: 'Drift',
      driftDays: '{n} d',
      driftNew: 'new',
      driftNewTitle: 'Task not in the Base',
      driftShiftTitle: 'Base: {start} → {end}',
      driftCurrent: 'current planning',
      driftSummary: 'Base "{name}" (blue) → Target "{target}" (red): project end {shift} ({from} → {to}) · {slipped} task(s) finishing later · {added} added · {removed} removed',
      driftRemovedTitle: 'Only in the Base: {list}',
      driftStop: 'Stop comparing',
      empty: 'No task in the planning.',
      emptyHint: 'Tick "In planning" on a Kanban card, or create a task here.',
      create: '+ New task',
      saveFailed: 'Change not saved, the chart was reverted.',
      moveSelf: 'A task cannot be its own parent.',
      moveDescendant: 'Cannot move a task under one of its own sub-tasks.',
      moveDepth: '{n} levels at most: this move would add one too many.',
      linkType: 'Unknown link type.',
      linkCycle: 'This link would create a dependency loop.',
      linkFamily: 'A task cannot be linked to its own parent or subtasks.',
      linkTitle: '{from} → {to}',
      linkTypeLabel: 'Link type',
      linkFS: 'Finish → start (FS)',
      linkSS: 'Start → start (SS)',
      linkFF: 'Finish → finish (FF)',
      linkSF: 'Start → finish (SF)',
      linkLag: 'Lag (days)',
      linkLagHint: 'Positive = wait, negative = overlap. The next task starts as soon as possible.',
      linkDelete: 'Delete link',
      linkCancel: 'Cancel',
      linkSave: 'Save',
      noLibrary: 'The Gantt library failed to load (network issue or blocker?).',
      colorBy: 'Colour',
      colorByTitle: 'Colour the bars by a criterion (remembered in this browser)',
      'colorMode.lot': 'By group',
      'colorMode.tag': 'By tag',
      'colorMode.owner': 'By owner',
      'colorMode.state': 'By status',
      'colorMode.priority': 'By criticality',
      colorNone: 'None',
      colorParents: 'Parent tasks',
      'state.Not started': 'To do', 'state.In progress': 'In progress', 'state.Waiting': 'Waiting', 'state.Blocked': 'Blocked', 'state.Done': 'Done'
    }
  };

  function translate(lang, key, vars) {
    var dict = STRINGS[lang] || STRINGS.fr;
    var s = dict[key] !== undefined ? dict[key] : (STRINGS.fr[key] !== undefined ? STRINGS.fr[key] : key);
    if (vars) Object.keys(vars).forEach(function (k) { s = s.split('{' + k + '}').join(String(vars[k])); });
    return s;
  }

  /** « 3 ouvertes · 1 en retard » ; '' quand rien n'est ouvert hors planning. */
  function counterText(lang, openOutside, lateOutside) {
    if (!openOutside) return '';
    var s = translate(lang, openOutside === 1 ? 'openOne' : 'openMany', { n: openOutside });
    if (lateOutside > 0) s += ' · ' + translate(lang, 'late', { n: lateOutside });
    return s;
  }

  // ----------------------------------------------------------------------
  // Couleur des barres selon un critère (comme les styles de barre de MS
  // Project) : lot (par défaut, palette par lot racine), tag, responsable,
  // statut ou criticité (priorité P0 à P3). Hors mode « lot », les tâches
  // parentes passent en gris foncé pour laisser parler les tâches feuilles.
  // ----------------------------------------------------------------------
  var COLOR_MODES = ['lot', 'tag', 'owner', 'state', 'priority'];
  var PARENT_COLOR = '#44546f';
  var NONE_COLOR = '#a5adba';
  var STATE_COLORS = { 'Not started': '#8590a2', 'In progress': '#2a78d6', 'Waiting': '#eda100', 'Blocked': '#e34948', 'Done': '#1baf7a' };
  var PRIORITY_COLORS = { P0: '#e34948', P1: '#eb6834', P2: '#2a78d6', P3: '#8590a2' };

  function hexColor(c) {
    var v = String(c || '').trim();
    return /^#[0-9a-fA-F]{6}$/.test(v) ? v : '';
  }

  /**
   * Couleur de chaque ligne (mapBoard) pour un critère, et la légende des
   * valeurs présentes. Une tâche à plusieurs tags ou responsables prend le
   * premier.
   */
  function colorRows(rows, board, mode, lang) {
    var colors = {};
    if (COLOR_MODES.indexOf(mode) < 0 || mode === 'lot') {
      rows.forEach(function (r) { colors[r.id] = r.color; });
      return { colors: colors, legend: [] };
    }
    var byId = {};
    (board.tasks || []).forEach(function (task) { byId[task.id] = task; });
    var tagList = board.tags || [];
    // Une tâche porte les noms de ses tags (casse libre), pas leurs ID.
    var tagByKey = {};
    tagList.forEach(function (tag, i) {
      tagByKey[String(tag.name || '').toLowerCase()] = { key: String(tag.name || '').toLowerCase(), name: tag.name, color: hexColor(tag.color) || COLOR_PRESETS[i % COLOR_PRESETS.length], rank: i };
    });
    var extraTags = 0;
    var tagOf = function (name) {
      var key = String(name || '').trim().toLowerCase();
      if (!key) return null;
      // Tag saisi sur la tâche mais absent de l'onglet Tags : couleur de la palette, à la suite.
      if (!tagByKey[key]) tagByKey[key] = { key: key, name: String(name).trim(), color: COLOR_PRESETS[(tagList.length + extraTags++) % COLOR_PRESETS.length], rank: tagList.length + extraTags };
      return tagByKey[key];
    };
    var ownerColor = {};
    var nextOwner = 0;
    var used = {};
    var order = [];
    var hasParent = false;
    var note = function (key, label, color) {
      if (!used[key]) { used[key] = { label: label, color: color }; order.push(key); }
      return color;
    };
    // Tag : celui de la tâche, sinon celui de son plus proche parent tagué
    // (les lignes arrivent parents d'abord). Une barre parente taguée prend sa couleur.
    var tagOfRow = {};
    rows.forEach(function (r) {
      if (mode !== 'tag') return;
      tagOfRow[r.id] = ((byId[r.id] || {}).tags || []).map(tagOf).filter(Boolean)[0] || tagOfRow[r.parent] || null;
    });
    rows.forEach(function (r) {
      if (r.kind === 'parent' && !tagOfRow[r.id]) { hasParent = true; colors[r.id] = PARENT_COLOR; return; }
      var task = byId[r.id] || {};
      var none = function () { return note('~none', translate(lang, 'colorNone'), NONE_COLOR); };
      if (mode === 'state') {
        var st = STATE_COLORS[task.state] ? task.state : 'Not started';
        colors[r.id] = note('s:' + st, translate(lang, 'state.' + st), STATE_COLORS[st]);
      } else if (mode === 'priority') {
        var p = PRIORITY_COLORS[task.priority] ? task.priority : 'P2';
        colors[r.id] = PRIORITY_COLORS[p];
      } else if (mode === 'tag') {
        var tag = tagOfRow[r.id];
        colors[r.id] = tag ? note('t:' + tag.key, tag.name, tag.color) : none();
      } else {
        var owner = (r.owners || [])[0];
        if (!owner) { colors[r.id] = none(); return; }
        if (!ownerColor[owner]) ownerColor[owner] = COLOR_PRESETS[nextOwner++ % COLOR_PRESETS.length];
        colors[r.id] = note('o:' + owner, owner, ownerColor[owner]);
      }
    });
    // Légende dans un ordre lisible : celui des valeurs (statut, tags), « aucun » en dernier.
    var rank = function (key) {
      if (key === '~none') return 1e6;
      if (key.indexOf('s:') === 0) return Object.keys(STATE_COLORS).indexOf(key.slice(2));
      if (key.indexOf('t:') === 0) return tagByKey[key.slice(2)].rank;
      return order.indexOf(key);
    };
    var legend = order.slice().sort(function (a, b) { return rank(a) - rank(b); }).map(function (k) { return used[k]; });
    if (hasParent) legend.push({ label: translate(lang, 'colorParents'), color: PARENT_COLOR });
    // Criticité : rouge → gris parle de lui-même, pas de légende (choix de Sébastien).
    return { colors: colors, legend: mode === 'priority' ? [] : legend };
  }

  // Zoom : partagé avec la timeline (timeline.js), pour les mêmes crans et les mêmes gestes.
  var ZOOM_LEVELS = ['day', 'week', 'month', 'quarter', 'year'];
  // Largeur d'un jour à chaque cran : une colonne d'échelle de 70 px (largeur minimale de DHTMLX).
  var ZOOM_PX_PER_DAY = { day: 70, week: 10, month: 70 / 30.44, quarter: 70 / 91.31, year: 70 / 365.25 };

  function zoomEscape(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' }[c];
    });
  }

  /** Boutons − / libellé / + ; les clics portent data-pg-action="zoom-out" | "zoom-in". */
  function zoomControls(lang, label) {
    var out = zoomEscape(translate(lang, 'zoomOut'));
    var inn = zoomEscape(translate(lang, 'zoomIn'));
    return '<div class="pg-zoom">' +
      '<button type="button" class="pg-btn" data-pg-action="zoom-out" title="' + out + '" aria-label="' + out + '">−</button>' +
      '<span class="pg-zoom-label">' + zoomEscape(label || '') + '</span>' +
      '<button type="button" class="pg-btn" data-pg-action="zoom-in" title="' + inn + '" aria-label="' + inn + '">+</button>' +
      '</div>';
  }

  /**
   * Gestionnaire de molette : Ctrl/Cmd + molette = un cran de zoom (+1 = arrière),
   * au plus un cran toutes les 220 ms (un pavé tactile envoie des rafales).
   */
  function zoomWheel(onStep) {
    var last = 0;
    return function (e) {
      if (!e.ctrlKey && !e.metaKey) return false;
      e.preventDefault();
      e.stopPropagation();
      var now = Date.now();
      if (now - last < 220) return true;
      last = now;
      onStep(e.deltaY > 0 ? 1 : -1, e);
      return true;
    };
  }

  /**
   * Simulation d'un retard (vue Graphe) : `days` jours travaillés de plus sur la
   * tâche `seedId` (une feuille au planning, datée ; négatif = une avance), et ce
   * que le recalage automatique ferait des suivantes. Même règle que
   * model/schedule.ts (cascade) : rien n'est enregistré, le board n'est pas
   * modifié. Les liens en boucle ne bloquent pas : un tour par tâche au plus.
   *
   * Renvoie null si la tâche ne peut pas servir de départ, sinon :
   * - board : le board avec les dates simulées (tâches et cumuls des parents) ;
   * - moved : { id: { start, end, before: { start, end }, shift } } des tâches
   *   au planning qui bougent, la tâche de départ comprise ; shift = glissement
   *   de la fin en jours travaillés ;
   * - endBefore / endAfter / endShift : fin du projet (dernière fin au planning) ;
   * - milestones : jalons qui bougent { id, title, before, after, shift }, du plus
   *   tardif au plus tôt ;
   * - conflicts : ids des tâches verrouillées que le retard mettrait en conflit.
   */
  function simulateDelay(board, seedId, days) {
    var tasks = (board && board.tasks) || [];
    var cal = workCalendar(board && board.project && board.project.workingDays);
    var n = Math.round(Number(days) || 0);
    var node = {};
    tasks.forEach(function (t) {
      if (!t || !t.id || t.inPlanning !== true) return;
      var start = isIsoDate(t.start) ? t.start : '';
      var end = isIsoDate(t.end) ? t.end : '';
      if (start && !end) end = start;
      if (end && !start) start = end;
      if (t.milestone && end) start = end;
      node[t.id] = { start: start, end: end, task: t, deps: depsOfTask(t) };
    });
    var kids = {};
    var dependents = {};
    Object.keys(node).forEach(function (id) {
      var t = node[id].task;
      if (t.parentId && node[t.parentId] && t.parentId !== id) (kids[t.parentId] = kids[t.parentId] || []).push(id);
      node[id].deps.forEach(function (d) {
        if (node[d.id]) (dependents[d.id] = dependents[d.id] || []).push(id);
      });
    });
    var seed = node[seedId];
    if (!seed || kids[seedId] || !seed.start) return null;
    var before = {};
    Object.keys(node).forEach(function (id) { before[id] = { start: node[id].start, end: node[id].end }; });

    var span = function (id, seen) {
      seen = seen || {};
      if (seen[id] || !node[id]) return { start: '', end: '' };
      seen[id] = true;
      if (!kids[id]) return { start: node[id].start, end: node[id].end };
      return kids[id].reduce(function (acc, c) {
        var s = span(c, seen);
        return {
          start: s.start && (!acc.start || s.start < acc.start) ? s.start : acc.start,
          end: s.end > acc.end ? s.end : acc.end
        };
      }, { start: '', end: '' });
    };
    var lengthOf = function (x) {
      var s = cal.startIdx(x.start);
      var e = cal.endIdx(x.end);
      return s === null || e === null ? 0 : Math.max(0, e - s);
    };
    var earliestOf = function (id) {
      var x = node[id];
      var len = x.task.milestone ? 0 : lengthOf(x);
      return { day: earliestDay(x.deps.filter(function (d) { return node[d.id]; }), len, function (pid) { return span(pid); }, !!x.task.milestone, cal), len: len };
    };

    var parentBefore = {};
    Object.keys(kids).forEach(function (pid) { parentBefore[pid] = span(pid); });

    // La tâche de départ glisse de n jours travaillés, à durée égale.
    var seedLen = seed.task.milestone ? 0 : lengthOf(seed);
    var s0 = cal.startIdx(seed.start) + n;
    seed.start = cal.fromIdx(s0);
    seed.end = cal.fromIdx(s0 + seedLen);

    // Tâches concernées : les suivantes de proche en proche, y compris celles qui
    // suivent un parent dont les dates peuvent changer, et les enfants d'une suivante.
    var affected = {};
    var order = [];
    var queue = [];
    var reach = function (id) {
      var seen = {};
      for (var p = id; p && node[p] && !seen[p]; p = node[p].task.parentId) {
        seen[p] = true;
        (dependents[p] || []).forEach(function (d) { queue.push(d); });
      }
    };
    reach(seedId);
    while (queue.length) {
      var id = queue.shift();
      if (affected[id]) continue;
      affected[id] = true;
      order.push(id);
      reach(id);
      (kids[id] || []).forEach(function (k) { queue.push(k); });
    }
    for (var pass = 0; pass <= order.length; pass++) {
      var changed = false;
      order.forEach(function (aid) {
        var x = node[aid];
        if (aid === seedId || !x.start || x.task.locked || kids[aid]) return;
        var e = earliestOf(aid);
        if (e.day === null || e.day === cal.startIdx(x.start)) return;
        x.start = cal.fromIdx(e.day);
        x.end = cal.fromIdx(e.day + e.len);
        changed = true;
      });
      if (!changed) break;
    }

    var moved = {};
    var shiftOf = function (a, b) {
      var x = cal.endIdx(a);
      var y = cal.endIdx(b);
      return x === null || y === null ? 0 : y - x;
    };
    Object.keys(node).forEach(function (mid) {
      var x = node[mid];
      if (kids[mid] || (x.start === before[mid].start && x.end === before[mid].end)) return;
      moved[mid] = { start: x.start, end: x.end, before: before[mid], shift: shiftOf(before[mid].end, x.end) };
    });
    var conflicts = order.filter(function (cid) {
      var x = node[cid];
      if (!x.task.locked || !x.start || kids[cid]) return false;
      var e = earliestOf(cid);
      return e.day !== null && e.day > cal.startIdx(x.start);
    });

    var endBefore = '';
    var endAfter = '';
    Object.keys(node).forEach(function (lid) {
      if (kids[lid]) return;
      if (before[lid].end > endBefore) endBefore = before[lid].end;
      if (node[lid].end > endAfter) endAfter = node[lid].end;
    });
    var milestones = Object.keys(moved).filter(function (mid) { return node[mid].task.milestone; }).map(function (mid) {
      return { id: mid, title: String(node[mid].task.title || ''), before: moved[mid].before.end, after: moved[mid].end, shift: moved[mid].shift };
    }).sort(function (a, b) { return a.after < b.after ? 1 : a.after > b.after ? -1 : 0; });

    var rollups = Object.assign({}, (board && board.rollups) || {});
    Object.keys(kids).forEach(function (pid) {
      var sp = span(pid);
      if (sp.start === parentBefore[pid].start && sp.end === parentBefore[pid].end) return;
      rollups[pid] = Object.assign({}, rollups[pid] || {}, { start: sp.start, end: sp.end });
    });
    var simulated = Object.assign({}, board, {
      rollups: rollups,
      tasks: tasks.map(function (t) {
        return t && moved[t.id] ? Object.assign({}, t, { start: moved[t.id].start, end: moved[t.id].end }) : t;
      })
    });
    return {
      board: simulated,
      moved: moved,
      endBefore: endBefore,
      endAfter: endAfter,
      endShift: shiftOf(endBefore, endAfter),
      milestones: milestones,
      conflicts: conflicts
    };
  }

  var Map_ = {
    simulateDelay: simulateDelay,
    mapBoard: mapBoard,
    ZOOM_LEVELS: ZOOM_LEVELS,
    ZOOM_PX_PER_DAY: ZOOM_PX_PER_DAY,
    zoomControls: zoomControls,
    zoomWheel: zoomWheel,
    colorRows: colorRows,
    COLOR_MODES: COLOR_MODES,
    checkMove: checkMove,
    checkLink: checkLink,
    orderBetween: orderBetween,
    counterText: counterText,
    computeDrift: computeDrift,
    versionBoard: versionBoard,
    baselineFromBoard: baselineFromBoard,
    compareEntries: compareEntries,
    slipEntries: slipEntries,
    computeCriticalPath: computeCriticalPath,
    workCalendar: workCalendar,
    parseDep: parseDep,
    formatDep: formatDep,
    LINK_TYPES: LINK_TYPES,
    levelView: levelView,
    translate: translate,
    addDaysIso: addDaysIso,
    STRINGS: STRINGS
  };
  root.ProjectsGanttMap = Map_;

  if (typeof document === 'undefined') return; // hors navigateur (tests) : la partie pure suffit

  // ======================================================================
  // Partie navigateur : DHTMLX.
  // ======================================================================

  var ZOOM_KEY = 'projects.gantt.zoom';
  var CRITICAL_KEY = 'projects.gantt.critical';
  var GRID_KEY = 'projects.gantt.grid';
  var LEVEL_KEY = 'projects.gantt.level';
  var COLOR_KEY = 'projects.gantt.colorBy';
  var GRID_WIDTH = 610;
  var DRIFT_WIDTH = 64;

  var state = null; // null tant que rien n'est monté

  function storedZoom() {
    try {
      var v = window.localStorage.getItem(ZOOM_KEY);
      var i = ZOOM_LEVELS.indexOf(v);
      if (i >= 0) return i;
    } catch (e) { /* stockage indisponible : zoom par défaut */ }
    return ZOOM_LEVELS.indexOf('month');
  }

  function rememberZoom(i) {
    try { window.localStorage.setItem(ZOOM_KEY, ZOOM_LEVELS[i]); } catch (e) { /* sans importance */ }
  }

  function storedCritical() {
    try { return window.localStorage.getItem(CRITICAL_KEY) === '1'; } catch (e) { return false; }
  }

  function rememberCritical(on) {
    try { window.localStorage.setItem(CRITICAL_KEY, on ? '1' : '0'); } catch (e) { /* sans importance */ }
  }

  function storedGrid() {
    try { return window.localStorage.getItem(GRID_KEY) !== '0'; } catch (e) { return true; }
  }

  function rememberGrid(on) {
    try { window.localStorage.setItem(GRID_KEY, on ? '1' : '0'); } catch (e) { /* sans importance */ }
  }

  function storedLevel() {
    try {
      var v = window.localStorage.getItem(LEVEL_KEY);
      return v === null || v === '' ? 0 : (v === 'custom' ? null : Math.max(0, parseInt(v, 10) || 0));
    } catch (e) { return 0; }
  }

  function rememberLevel(level) {
    try { window.localStorage.setItem(LEVEL_KEY, level === null ? 'custom' : String(level)); } catch (e) { /* sans importance */ }
  }

  function storedColorMode() {
    try {
      var v = window.localStorage.getItem(COLOR_KEY);
      if (COLOR_MODES.indexOf(v) >= 0) return v;
    } catch (e) { /* stockage indisponible : par lot */ }
    return 'lot';
  }

  function rememberColorMode(mode) {
    try { window.localStorage.setItem(COLOR_KEY, mode); } catch (e) { /* sans importance */ }
  }

  function t(key, vars) { return translate(state ? state.lang : 'fr', key, vars); }

  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function isoToDate(iso) {
    var p = String(iso).split('-');
    return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  }

  function dateToIso(d) {
    var dt = d instanceof Date ? d : new Date(d);
    return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0');
  }

  function shortDate(iso) {
    if (!iso) return '';
    var p = iso.split('-');
    if (state && state.lang === 'en') {
      return p[2] + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Number(p[1]) - 1] + ' ' + p[0].slice(2);
    }
    return p[2] + '/' + p[1] + '/' + p[0].slice(2);
  }

  /** Ouvre la carte ; un double clic sur le nom ne l'ouvre qu'une fois. */
  function openCard(id) {
    var now = Date.now();
    if (state.lastOpen && state.lastOpen.id === id && now - state.lastOpen.at < 600) return;
    state.lastOpen = { id: id, at: now };
    if (state.view && !taskOf(id)) { notify(t('viewGone')); return; }
    if (state.opts.onOpen) state.opts.onOpen(id);
  }

  function rowOf(id) { return state && state.rowsById[id]; }

  function taskOf(id) {
    if (!state || !state.board) return null;
    var list = state.board.tasks || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  /** Bandeau du Gantt ; `long` le garde plus longtemps (message d'erreur du serveur à lire). */
  function notify(message, long) {
    if (!state) return;
    var el = state.noticeEl;
    el.textContent = message;
    el.hidden = false;
    clearTimeout(state.noticeTimer);
    state.noticeTimer = setTimeout(function () { if (state) state.noticeEl.hidden = true; }, long ? 10000 : 4000);
  }

  /** Appelle un callback du client ; un rejet (ou une exception) remet l'affichage du dernier board. */
  function call(fn, args) {
    var revert = function (err) {
      var detail = err && (err.message || (typeof err === 'string' ? err : ''));
      notify(t('saveFailed') + (detail ? ' ' + detail : ''), !!detail);
      if (state && state.board) draw(state.board);
    };
    var res;
    try {
      res = typeof fn === 'function' ? fn.apply(null, args) : undefined;
    } catch (e) {
      revert(e);
      return;
    }
    if (res && typeof res.then === 'function') res.then(null, revert);
  }

  function on(name, fn) { state.events.push(gantt.attachEvent(name, fn)); }

  function listen(target, type, fn, opts) {
    target.addEventListener(type, fn, opts);
    state.listeners.push(function () { target.removeEventListener(type, fn, opts); });
  }

  // ----------------------------------------------------------------------
  // Configuration (réappliquée à chaque mount : `gantt` est un singleton).
  // ----------------------------------------------------------------------
  function buildColumns() {
    var cols = [
      { name: 'text', label: t('colTask'), tree: true, width: '*', min_width: 220, resize: true, template: function (task) {
          var row = rowOf(task.id);
          if (!row) return esc(task.text);
          var html = (row.locked ? '<span class="pg-lock' + (row.conflict ? ' pg-lock-conflict' : '') + '" title="' + esc(t(row.conflict ? 'lockConflict' : 'locked')) + '">' + (row.conflict ? '⚠' : '🔒') + '</span>' : '') +
            '<span class="pg-name" data-pg-open="' + esc(row.id) + '">' + esc(row.text) + '</span>';
          var count = counterText(state.lang, row.openOutside, row.lateOutside);
          if (count) {
            html += ' <span class="pg-count' + (row.lateOutside > 0 ? ' pg-count-late' : '') + '" title="' +
              esc(row.lateOutside > 0 ? t('lateTitle') : t('counterTitle')) + '">' + esc(count) + '</span>';
          }
          return html;
        } }
    ];
    if (state.canEdit) {
      cols.push({ name: 'pgAdd', width: 36, align: 'center',
        label: '<span class="pg-add" data-pg-add="" title="' + esc(t('addRoot')) + '">+</span>',
        template: function (task) {
          var row = rowOf(task.id);
          if (!row) return '';
          if (!row.canAddChild) return '<span class="pg-add pg-add-off" title="' + esc(t('maxDepth', { n: (state.board && state.board.maxDepth) || DEFAULT_MAX_DEPTH })) + '">+</span>';
          return '<span class="pg-add" data-pg-add="' + esc(row.id) + '" title="' + esc(t('addChild')) + '">+</span>';
        } });
    }
    cols.push(
      { name: 'pgOwner', label: t('colOwner'), width: 100, align: 'center', resize: true, template: function (task) {
          var row = rowOf(task.id);
          return row && row.owners.length ? '<span title="' + esc(row.owners.join(', ')) + '">' + esc(row.owners.join(', ')) + '</span>' : '';
        } },
      { name: 'pgStart', label: t('colStart'), width: 84, align: 'center', resize: true, template: function (task) {
          var row = rowOf(task.id);
          if (!row) return '';
          if (row.unscheduled) return '<span class="pg-nodate" title="' + esc(t('unscheduled')) + '">—</span>';
          return esc(shortDate(row.start));
        } },
      { name: 'pgDays', label: t('colDays'), width: 46, align: 'center', template: function (task) {
          var row = rowOf(task.id);
          if (!row || row.unscheduled) return '';
          return row.kind === 'milestone' ? '◆' : String(row.days);
        } }
    );
    if (state.baseline) {
      cols.push({ name: 'pgDrift', label: t('colDrift'), width: DRIFT_WIDTH, align: 'center', template: function (task) {
          var d = state.drift && state.drift.byTask[task.id];
          if (!d) return '';
          if (d.status === 'added') return '<span class="pg-drift added" title="' + esc(t('driftNewTitle')) + '">' + esc(t('driftNew')) + '</span>';
          if (!d.endShift) return '';
          return '<span class="pg-drift ' + (d.endShift > 0 ? 'late' : 'early') + '" title="' +
            esc(t('driftShiftTitle', { start: shortDate(d.baseStart), end: shortDate(d.baseEnd) })) + '">' + esc(signedDays(d.endShift)) + '</span>';
        } });
    }
    return cols;
  }

  function applyZoom() {
    var unit = ZOOM_LEVELS[state.zoom];
    if (unit === 'day') {
      gantt.config.scales = [{ unit: 'month', step: 1, format: '%F %Y' }, { unit: 'day', step: 1, format: '%d' }];
    } else if (unit === 'week') {
      gantt.config.scales = [{ unit: 'month', step: 1, format: '%F %Y' }, { unit: 'week', step: 1, format: t('weekFormat') }];
    } else if (unit === 'month') {
      gantt.config.scales = [{ unit: 'year', step: 1, format: '%Y' }, { unit: 'month', step: 1, format: '%M' }];
    } else if (unit === 'quarter') {
      gantt.config.scales = [
        { unit: 'year', step: 1, format: '%Y' },
        { unit: 'quarter', step: 1, template: function (date) {
            return t('quarterFormat', { q: Math.floor(date.getMonth() / 3) + 1, yyyy: date.getFullYear() });
          } }
      ];
    } else {
      gantt.config.scales = [{ unit: 'year', step: 1, format: '%Y' }];
    }
    state.zoomLabel.textContent = t('zoom_' + unit);
  }

  function changeZoom(delta) {
    var next = Math.max(0, Math.min(ZOOM_LEVELS.length - 1, state.zoom + delta));
    if (next === state.zoom) return;
    state.zoom = next;
    rememberZoom(next);
    applyZoom();
    gantt.render();
  }

  var measureCtx = null;
  function labelFits(start, end, label) {
    if (!label) return true;
    if (!measureCtx) {
      measureCtx = document.createElement('canvas').getContext('2d');
      measureCtx.font = '600 13px Arial, sans-serif';
    }
    return measureCtx.measureText(label).width + 12 <= gantt.posFromDate(end) - gantt.posFromDate(start);
  }

  /** Droits d'édition dans DHTMLX : ni glisser ni lien pour un lecteur, ni sur une version figée affichée. */
  function applyEditConfig() {
    var cfg = gantt.config;
    state.canEdit = state.editAllowed && !state.view;
    cfg.readonly = !state.canEdit;
    cfg.drag_move = state.canEdit;
    cfg.drag_resize = state.canEdit;
    cfg.drag_progress = state.canEdit;
    cfg.drag_links = state.canEdit;
    // Glisser une ligne de la grille : réordonner ET changer de parent ; le
    // mode « marker » ne touche aux données qu'au lâcher.
    cfg.order_branch = state.canEdit ? 'marker' : false;
    cfg.columns = buildColumns();
  }

  function configure() {
    var cfg = gantt.config;
    if (gantt.i18n && gantt.i18n.setLocale) gantt.i18n.setLocale(state.lang === 'en' ? 'en' : 'fr');
    cfg.date_format = '%Y-%m-%d';
    cfg.duration_unit = 'day';
    // Glisser au jour près, quel que soit le zoom (sinon DHTMLX cale sur l'unité de l'échelle : le mois).
    cfg.round_dnd_dates = false;
    cfg.time_step = 24 * 60;
    cfg.row_height = 32;
    cfg.bar_height = 20;
    cfg.scale_height = 50;
    cfg.grid_width = GRID_WIDTH + (state.baseline ? DRIFT_WIDTH : 0);
    cfg.show_grid = state.showGrid;
    cfg.auto_types = false;
    cfg.show_unscheduled = true;
    cfg.show_progress = true;
    cfg.show_errors = false;
    cfg.drag_project = false;
    cfg.details_on_dblclick = false;
    cfg.details_on_create = false;
    applyEditConfig();
    cfg.order_branch_free = true;
    if (!state.lightboxPatched) {
      // Toujours notre propre détail de carte, jamais la lightbox native (comme planner).
      state.savedShowLightbox = gantt.showLightbox;
      gantt.showLightbox = function () {};
      state.lightboxPatched = true;
    }

    // Trimestre calendaire, absent de DHTMLX (voir planner, initGantt_).
    gantt.date.quarter_start = function (date) {
      return new Date(date.getFullYear(), date.getMonth() - (date.getMonth() % 3), 1);
    };
    gantt.date.add_quarter = function (date, inc) { return gantt.date.add(date, inc * 3, 'month'); };

    gantt.templates.task_text = function (start, end, task) {
      if (task.type === gantt.config.types.milestone) return '';
      return labelFits(start, end, task.text) ? esc(task.text) : '';
    };
    gantt.templates.rightside_text = function (start, end, task) {
      var row = rowOf(task.id);
      var label = task.type === gantt.config.types.milestone || !labelFits(start, end, task.text) ? esc(task.text) : '';
      var count = row ? counterText(state.lang, row.openOutside, row.lateOutside) : '';
      if (count) label += ' <span class="pg-count' + (row.lateOutside > 0 ? ' pg-count-late' : '') + '">' + esc(count) + '</span>';
      return label;
    };
    gantt.templates.task_class = function (start, end, task) {
      var row = rowOf(task.id);
      if (!row) return '';
      var c = [];
      if (row.kind === 'parent') c.push('pg-parent');
      if (row.locked) c.push('pg-locked');
      if (row.conflict) c.push('pg-conflict');
      if (state.criticalPath && state.criticalPath.tasks[task.id]) c.push('pg-critical');
      if (row.lateOutside > 0) c.push('pg-late');
      if (row.done) c.push('pg-done');
      var d = state.drift && state.drift.byTask[task.id];
      if (d && (d.status !== 'same' || d.reparented)) c.push('pg-diff');
      c.push(matchClass(task.id));
      return c.join(' ');
    };
    gantt.templates.link_class = function (link) {
      return state.criticalPath && state.criticalPath.links[link.id] ? 'pg-critical-link' : '';
    };
    gantt.templates.grid_row_class = function (start, end, task) {
      var row = rowOf(task.id);
      if (!row) return '';
      var c = [];
      if (row.kind === 'parent') c.push('pg-row-parent');
      if (row.lateOutside > 0) c.push('pg-row-late');
      if (row.unscheduled) c.push('pg-row-nodate');
      c.push(matchClass(task.id));
      return c.join(' ');
    };
    gantt.templates.tooltip_text = function () { return ''; };
    // Jours chômés du projet grisés au zoom « jour » (D-032).
    gantt.templates.timeline_cell_class = function (task, date) {
      return ZOOM_LEVELS[state.zoom] === 'day' && state.cal && !state.cal.isWorking(dateToIso(date)) ? 'pg-nonwork' : '';
    };
    applyZoom();
  }

  function wireEvents() {
    on('onBeforeTaskDrag', function (id, mode) {
      var row = rowOf(id);
      if (!state.canEdit || !row || row.kind === 'parent') return false;
      // Verrouillée : ses dates ne bougent plus au glisser ; l'avancement, si.
      return !(row.locked && mode !== gantt.config.drag_mode.progress);
    });

    on('onAfterTaskDrag', function (id, mode) {
      if (state.rebuilding) return;
      var row = rowOf(id);
      if (!row || row.kind === 'parent') return;
      var gt = gantt.getTask(id);
      if (mode === gantt.config.drag_mode.progress) {
        var p = clampProgress((gt.progress || 0) * 100);
        if (p !== row.progress) call(state.opts.onUpdate, [id, { progress: p }]);
        return;
      }
      var start = dateToIso(gt.start_date);
      var end;
      if (row.kind === 'milestone') {
        // Losange posé en fin de journée (toGanttTask) : sa date est la veille de la position.
        var day = new Date(gt.start_date.getTime());
        day.setDate(day.getDate() - 1);
        start = end = dateToIso(day);
      } else {
        var last = new Date(gt.end_date.getTime());
        last.setDate(last.getDate() - 1); // fin exclusive DHTMLX -> fin inclusive
        end = dateToIso(last);
        if (end < start) end = start;
      }
      var task = taskOf(id) || {};
      if (start === task.start && end === task.end) return;
      call(state.opts.onUpdate, [id, { start: start, end: end }]);
    });

    on('onTaskDblClick', function (id, e) {
      // Double clic sur une flèche : DHTMLX propose de supprimer la dépendance.
      if (e && e.target && e.target.closest && e.target.closest('.gantt_task_link')) return true;
      if (id && rowOf(id)) openCard(String(id));
      return false;
    });
    on('onBeforeTaskAdd', function () { return state.rebuilding; });
    on('onBeforeTaskDelete', function () { return state.rebuilding; });
    // Une branche ouverte ou fermée à la main : la vue n'est plus « N niveaux ».
    on('onTaskOpened', function (id) { if (!state.rebuilding) { delete state.collapsed[id]; state.opened[id] = true; customLevel(); } });
    on('onTaskClosed', function (id) { if (!state.rebuilding) { state.collapsed[id] = true; delete state.opened[id]; customLevel(); } });

    // --- Dépendances (fin → début, début → début, fin → fin, début → fin ; D-031) ---
    on('onBeforeLinkAdd', function (id, link) {
      if (state.rebuilding) return true;
      if (!state.canEdit) return false;
      var reason = checkLink(withPendingDeps(state.board), String(link.source), String(link.target), link.type);
      if (reason === 'type') notify(t('linkType'));
      if (reason === 'cycle') notify(t('linkCycle'));
      if (reason === 'family') notify(t('linkFamily'));
      return !reason;
    });
    on('onAfterLinkAdd', function (id, link) {
      if (state.rebuilding) return;
      var target = String(link.target);
      var deps = depsOf(target).concat([formatDep({ id: String(link.source), type: LINK_TYPES[Number(link.type)] || 'FS', lag: 0 })]);
      state.pendingDeps[target] = deps;
      call(state.opts.onUpdate, [target, { dependencies: deps }]);
    });
    on('onBeforeLinkDelete', function () { return state.rebuilding || state.canEdit; });
    // Double clic sur une flèche : type et décalage, comme la boîte « Dépendance » de MS Project.
    on('onLinkDblClick', function (id, e) {
      if (state.canEdit) openLinkForm(String(id), e);
      return false;
    });
    on('onAfterLinkDelete', function (id, link) {
      if (state.rebuilding) return;
      var target = String(link.target);
      var source = String(link.source);
      var deps = depsOf(target).filter(function (d) { var p = parseDep(d); return !p || p.id !== source; });
      state.pendingDeps[target] = deps;
      call(state.opts.onUpdate, [target, { dependencies: deps }]);
    });

    // --- Rattachement par glisser-déposer dans la grille ---
    // DHTMLX passe le parent et le rang VISÉS ; la ligne n'a pas encore bougé.
    on('onBeforeRowDragMove', function (id, parent) {
      return checkMove(state.board, String(id), parentKey(parent)).ok;
    });
    on('onRowDragStart', function (id) {
      var tid = String(id);
      state.rowDrag = { id: tid, parent: parentKey(gantt.getParent(tid)), index: gantt.getTaskIndex(tid) };
      return true;
    });
    on('onBeforeRowDragEnd', function (id, parent) {
      if (state.rebuilding) return true;
      var check = checkMove(state.board, String(id), parentKey(parent));
      if (!check.ok) {
        state.rowDrag = null;
        notify(t(check.reason === 'self' ? 'moveSelf' : check.reason === 'descendant' ? 'moveDescendant' : 'moveDepth', { n: state.board.maxDepth || DEFAULT_MAX_DEPTH }));
        return false;
      }
      return true;
    });
    // La ligne est à sa nouvelle place : on en déduit le rang entre ses voisines.
    on('onAfterTaskMove', function (id) {
      var drag = state.rowDrag;
      var tid = String(id);
      if (state.rebuilding || !drag || drag.id !== tid) return;
      state.rowDrag = null;
      var parentId = parentKey(gantt.getParent(tid));
      var siblings = gantt.getChildren(parentId || gantt.config.root_id).map(String);
      var idx = siblings.indexOf(tid);
      if (parentId === drag.parent && idx === drag.index) return; // reposée à sa place
      var orderOf = function (sid) { var tk = taskOf(sid); return tk ? Number(tk.order) || 0 : null; };
      var order = orderBetween(idx > 0 ? orderOf(siblings[idx - 1]) : null,
        idx >= 0 && idx < siblings.length - 1 ? orderOf(siblings[idx + 1]) : null);
      call(state.opts.onMove, [tid, parentId, order]);
    });
    on('onRowDragEnd', function () { state.rowDrag = null; });
  }

  function parentKey(p) {
    return p === undefined || p === null || p === 0 || p === '0' || p === gantt.config.root_id ? '' : String(p);
  }

  function depsOf(id) {
    if (state.pendingDeps[id]) return state.pendingDeps[id].slice();
    var task = taskOf(id);
    return task && task.dependencies ? task.dependencies.slice() : [];
  }

  /** Le board, avec les dépendances envoyées mais pas encore revenues du serveur. */
  function withPendingDeps(board) {
    var keys = Object.keys(state.pendingDeps);
    if (!keys.length) return board;
    return Object.assign({}, board, {
      tasks: (board.tasks || []).map(function (tk) {
        return state.pendingDeps[tk.id] ? Object.assign({}, tk, { dependencies: state.pendingDeps[tk.id] }) : tk;
      })
    });
  }

  // ----------------------------------------------------------------------
  // Interactions DOM (clic sur le nom, « + », navigation façon carte).
  // ----------------------------------------------------------------------
  function openLinkForm(linkId, e) {
    if (!gantt.isLinkExists(linkId)) return;
    var link = gantt.getLink(linkId);
    var source = String(link.source);
    var target = String(link.target);
    var dep = null;
    depsOf(target).forEach(function (d) { var p = parseDep(d); if (p && p.id === source) dep = p; });
    if (!dep) return;
    var form = state.linkForm;
    var from = taskOf(source);
    var to = taskOf(target);
    form.querySelector('.pg-link-title').textContent = t('linkTitle', { from: from ? from.title : source, to: to ? to.title : target });
    form.elements.type.value = dep.type;
    form.elements.lag.value = String(dep.lag);
    form.setAttribute('data-source', source);
    form.setAttribute('data-target', target);
    var x = e && e.clientX ? e.clientX : window.innerWidth / 2;
    var y = e && e.clientY ? e.clientY : window.innerHeight / 3;
    form.hidden = false;
    form.style.left = Math.max(8, Math.min(x, window.innerWidth - form.offsetWidth - 8)) + 'px';
    form.style.top = Math.max(8, Math.min(y + 8, window.innerHeight - form.offsetHeight - 8)) + 'px';
    form.elements.lag.focus();
  }

  /** Remplace (ou retire, `next` nul) le lien source → cible et l'enregistre. */
  function saveLink(source, target, next) {
    var deps = [];
    depsOf(target).forEach(function (d) {
      var p = parseDep(d);
      if (!p || p.id !== source) deps.push(d);
      else if (next) deps.push(formatDep(next));
    });
    state.pendingDeps[target] = deps;
    call(state.opts.onUpdate, [target, { dependencies: deps }]);
  }

  function wireDom() {
    listen(state.root, 'click', function (e) {
      var add = e.target.closest('[data-pg-add]');
      if (add && state.canEdit) {
        e.stopPropagation();
        if (state.opts.onCreate) state.opts.onCreate(add.getAttribute('data-pg-add') || '');
        return;
      }
      var name = e.target.closest('[data-pg-open]');
      if (name) {
        e.stopPropagation();
        openCard(name.getAttribute('data-pg-open'));
        return;
      }
      var btn = e.target.closest('[data-pg-action]');
      if (!btn) return;
      var action = btn.getAttribute('data-pg-action');
      if (action === 'zoom-in') changeZoom(-1);
      else if (action === 'zoom-out') changeZoom(1);
      else if (action === 'today') showToday();
      else if (action === 'create' && state.opts.onCreate) state.opts.onCreate('');
      else if (action === 'versions' && state.opts.onVersions) state.opts.onVersions();
      else if (action === 'stop-compare') setBaseline(null);
      else if (action === 'stop-view') setView(null);
      else if (action === 'critical') toggleCritical();
      else if (action === 'grid') toggleGrid();
      else if (action === 'export') toggleExportForm();
      else if (action === 'share') toggleShareForm();
      else if (action === 'share-close') state.shareForm.hidden = true;
      else if (action === 'levels') toggleLevels();
      else if (action === 'level') setLevel(Number(btn.getAttribute('data-level')) || 0);
      else if (action === 'export-cancel') state.exportForm.hidden = true;
      else if (action === 'link-cancel') state.linkForm.hidden = true;
      else if (action === 'link-delete') {
        state.linkForm.hidden = true;
        saveLink(state.linkForm.getAttribute('data-source'), state.linkForm.getAttribute('data-target'), null);
      }
    }, true);

    listen(state.colorSelect, 'change', function () { setColorMode(state.colorSelect.value); });

    // Ctrl/Cmd + molette = zoom, glisser le fond = défilement (comme planner).
    var wheelZoom = zoomWheel(function (delta) { changeZoom(delta); });
    listen(state.exportForm, 'submit', function (e) {
      e.preventDefault();
      var f = state.exportForm.elements;
      var from = f.from.value;
      var to = f.to.value;
      if (!isIsoDate(from) || !isIsoDate(to) || to < from) { notify(t('exportBadRange')); return; }
      state.exportForm.hidden = true;
      exportChart(from, to, f.format.value);
    });
    listen(state.shareForm, 'submit', function (e) {
      e.preventDefault();
      copyShareUrl();
    });
    listen(state.shareForm.elements.embed, 'change', fillShareUrl);
    listen(state.linkForm, 'submit', function (e) {
      e.preventDefault();
      var f = state.linkForm.elements;
      var lag = Math.round(Number(f.lag.value) || 0);
      state.linkForm.hidden = true;
      saveLink(state.linkForm.getAttribute('data-source'), state.linkForm.getAttribute('data-target'),
        { id: state.linkForm.getAttribute('data-source'), type: LINK_TYPES.indexOf(f.type.value) >= 0 ? f.type.value : 'FS', lag: lag });
    });
    listen(document, 'mousedown', function (e) {
      if (!state.linkForm.hidden && !e.target.closest('.pg-linkform')) state.linkForm.hidden = true;
      if (!state.exportForm.hidden && !e.target.closest('.pg-export-wrap')) state.exportForm.hidden = true;
      if (!state.shareForm.hidden && !e.target.closest('.pg-share-wrap')) state.shareForm.hidden = true;
      if (!state.levelsPanel.hidden && !e.target.closest('.pg-levels-wrap')) state.levelsPanel.hidden = true;
    });

    // En capture : DHTMLX fait défiler la frise sur la molette (Ctrl compris) et
    // arrête la propagation tant que l'ascenseur n'est pas en butée ; écouté en
    // bulle, le zoom n'arrivait qu'en fin de course.
    listen(state.chart, 'wheel', function (e) {
      if (!e.target.closest('.gantt_task')) return;
      wheelZoom(e);
    }, { passive: false, capture: true });

    listen(state.chart, 'mousedown', function (e) {
      if (e.button !== 0 || !e.target.closest('.gantt_task')) return;
      if (e.target.closest('.gantt_task_line, .gantt_link_control, .gantt_task_link, .gantt_hor_scroll, .gantt_ver_scroll, .gantt_task_scale')) return;
      var s = gantt.getScrollState();
      state.pan = { x: e.clientX, y: e.clientY, sx: s.x, sy: s.y };
      state.chart.classList.add('pg-panning');
      e.preventDefault();
    });
    listen(document, 'mousemove', function (e) {
      if (!state.pan) return;
      gantt.scrollTo(state.pan.sx + (state.pan.x - e.clientX), state.pan.sy + (state.pan.y - e.clientY));
    });
    listen(document, 'mouseup', function () {
      if (!state.pan) return;
      state.pan = null;
      state.chart.classList.remove('pg-panning');
    });

    // Le conteneur passe de caché à visible (bascule Kanban/Gantt) ou change de taille.
    if (typeof ResizeObserver === 'function') {
      var ro = new ResizeObserver(function () {
        if (state && state.chart.offsetWidth) gantt.setSizes();
      });
      ro.observe(state.chart);
      state.listeners.push(function () { ro.disconnect(); });
    } else {
      listen(window, 'resize', function () { gantt.setSizes(); });
    }
  }

  /**
   * Trait du jour, recréé à la main comme dans planner : la v10 libre de
   * DHTMLX n'a plus le JS du plugin « marker », mais garde son CSS.
   */
  function refreshTodayMarker() {
    if (!state || !gantt.$task_data) return;
    var area = gantt.$task_data.querySelector('.gantt_marker_area');
    if (!area) {
      area = document.createElement('div');
      area.className = 'gantt_marker_area';
      gantt.$task_data.appendChild(area);
    }
    var marker = area.querySelector('.pg-today');
    if (!marker) {
      marker = document.createElement('div');
      marker.className = 'gantt_marker pg-today';
      area.appendChild(marker);
    }
    var today = state.mapped ? state.mapped.today : dateToIso(new Date());
    marker.innerHTML = '<div class="gantt_marker_content">' + esc(t('today')) + '</div>';
    marker.title = t('todayPrefix') + shortDate(today);
    marker.style.left = gantt.posFromDate(isoToDate(today)) + 'px';
    marker.style.height = Math.max(gantt.getRowTop(gantt.getVisibleTaskCount()), 0) + 'px';
  }

  function showToday() {
    var today = state.mapped ? state.mapped.today : dateToIso(new Date());
    gantt.showDate(isoToDate(today));
  }

  // ----------------------------------------------------------------------
  // Rendu
  // ----------------------------------------------------------------------
  function toGanttTask(row) {
    var types = gantt.config.types;
    var task = {
      id: row.id,
      text: row.text,
      parent: row.parent || gantt.config.root_id,
      type: row.kind === 'parent' ? types.project : row.kind === 'milestone' ? types.milestone : types.task,
      progress: row.progress / 100,
      color: row.color,
      // Une série (tâche récurrente) s'affiche repliée, comme dans MS Project, tant qu'on ne l'a pas
      // ouverte ou qu'un nombre de niveaux n'a pas été choisi.
      open: !state.collapsed[row.id] && !(row.series && !state.levelPicked && !state.opened[row.id])
    };
    if (row.unscheduled) {
      task.unscheduled = true;
      // DHTMLX veut des dates même pour une tâche non planifiée : elles ne sont pas dessinées.
      task.start_date = state.mapped.today;
      task.end_date = addDaysIso(state.mapped.today, 1);
    } else if (row.kind === 'milestone') {
      // Comme dans MS Project, un jalon tombe en fin de journée : son losange
      // s'aligne sur la fin de la barre qui le précède (fin → début, D-031).
      task.start_date = addDaysIso(row.start, 1);
      task.duration = 0;
    } else {
      task.start_date = row.start;
      task.end_date = row.endExclusive;
    }
    return task;
  }

  function draw(board) {
    if (state.view) board = versionBoard(state.view, board);
    var mapped = mapBoard(board);
    state.mapped = mapped;
    state.cal = workCalendar(mapped.workingDays);
    // Niveau choisi : appliqué aussi aux lignes apparues depuis.
    if (state.level !== null) state.collapsed = levelView(mapped.rows, state.level).collapsed;
    state.drift = state.baseline ? computeDrift(mapped.rows, state.baseline.tasks) : null;
    state.criticalPath = state.showCritical ? computeCriticalPath(mapped) : null;
    var coloring = colorRows(mapped.rows, board, state.colorMode, state.lang);
    mapped.rows.forEach(function (r) { r.color = coloring.colors[r.id] || r.color; });
    renderLegend(coloring.legend);
    renderDriftBar();
    renderViewBar();
    state.rowsById = {};
    mapped.rows.forEach(function (r) { state.rowsById[r.id] = r; });

    var first = !state.drawn;
    var scroll = first ? null : gantt.getScrollState();
    gantt.config.start_date = isoToDate(mapped.range.start);
    gantt.config.end_date = isoToDate(mapped.range.end);

    state.rebuilding = true;
    try {
      gantt.clearAll();
      gantt.parse({ data: mapped.rows.map(toGanttTask), links: mapped.links });
    } finally {
      state.rebuilding = false;
    }
    state.drawn = true;

    state.emptyEl.hidden = mapped.rows.length > 0;
    state.emptyEl.querySelector('.pg-empty-create').hidden = !state.canEdit;

    refreshTodayMarker();
    if (first) showToday();
    else if (scroll) gantt.scrollTo(scroll.x, scroll.y);
  }

  function shellHtml() {
    return '' +
      '<div class="pg-toolbar">' +
        '<button type="button" class="pg-btn pg-btn-grid" data-pg-action="grid" aria-pressed="true" title="' + esc(t('gridTitle')) + '" aria-label="' + esc(t('gridTitle')) + '">◧</button>' +
        zoomControls(state.lang) +
        '<button type="button" class="pg-btn pg-btn-text" data-pg-action="today" title="' + esc(t('todayTitle')) + '">' + esc(t('today')) + '</button>' +
        '<button type="button" class="pg-btn pg-btn-text" data-pg-action="versions" title="' + esc(t('versionsTitle')) + '">🕓 ' + esc(t('versions')) + '</button>' +
        '<button type="button" class="pg-btn pg-btn-text pg-btn-toggle" data-pg-action="critical" aria-pressed="false" title="' + esc(t('criticalTitle')) + '">' + esc(t('critical')) + '</button>' +
        '<div class="pg-pop-wrap pg-levels-wrap">' +
          '<button type="button" class="pg-btn pg-btn-text" data-pg-action="levels" title="' + esc(t('levelsTitle')) + '">' + esc(t('levels')) + ' <span class="pg-levels-badge" hidden></span></button>' +
          '<div class="pg-pop pg-levels" hidden></div>' +
        '</div>' +
        '<label class="pg-color-by" title="' + esc(t('colorByTitle')) + '">' + esc(t('colorBy')) +
          '<select data-pg-color-by>' +
            COLOR_MODES.map(function (m) { return '<option value="' + m + '">' + esc(t('colorMode.' + m)) + '</option>'; }).join('') +
          '</select>' +
        '</label>' +
        '<div class="pg-export-wrap">' +
          '<button type="button" class="pg-btn pg-btn-text" data-pg-action="export" title="' + esc(t('exportTitle')) + '">⤓ ' + esc(t('export')) + '</button>' +
          '<form class="pg-export" hidden>' +
            '<div class="pg-export-row">' +
              '<label>' + esc(t('exportFrom')) + '<input type="date" name="from" required></label>' +
              '<label>' + esc(t('exportTo')) + '<input type="date" name="to" required></label>' +
            '</div>' +
            '<label>' + esc(t('exportFormat')) + '<select name="format">' +
              '<option value="png">' + esc(t('exportPng')) + '</option>' +
              '<option value="pdf">' + esc(t('exportPdf')) + '</option>' +
            '</select></label>' +
            '<p class="pg-export-hint">' + esc(t('exportHint')) + '</p>' +
            '<div class="pg-export-actions">' +
              '<button type="button" class="pg-btn pg-btn-text" data-pg-action="export-cancel">' + esc(t('exportCancel')) + '</button>' +
              '<button type="submit" class="pg-btn pg-btn-text pg-btn-primary">' + esc(t('exportGo')) + '</button>' +
            '</div>' +
          '</form>' +
        '</div>' +
        '<div class="pg-share-wrap">' +
          '<button type="button" class="pg-btn pg-btn-text" data-pg-action="share" title="' + esc(t('shareTitle')) + '">🔗 ' + esc(t('share')) + '</button>' +
          '<form class="pg-export pg-share" hidden>' +
            '<label>' + esc(t('shareLink')) + '<input type="text" name="url" readonly></label>' +
            '<label class="pg-share-check"><input type="checkbox" name="embed"> ' + esc(t('shareEmbed')) + '</label>' +
            '<p class="pg-export-hint">' + esc(t('shareHint')) + '</p>' +
            '<div class="pg-export-actions">' +
              '<button type="button" class="pg-btn pg-btn-text" data-pg-action="share-close">' + esc(t('shareClose')) + '</button>' +
              '<button type="submit" class="pg-btn pg-btn-text pg-btn-primary">' + esc(t('shareCopy')) + '</button>' +
            '</div>' +
          '</form>' +
        '</div>' +
        '<div class="pg-notice" role="status" hidden></div>' +
      '</div>' +
      '<form class="pg-linkform" hidden>' +
        '<div class="pg-link-title"></div>' +
        '<label>' + esc(t('linkTypeLabel')) + '<select name="type">' +
          LINK_TYPES.map(function (k) { return '<option value="' + k + '">' + esc(t('link' + k)) + '</option>'; }).join('') +
        '</select></label>' +
        '<label>' + esc(t('linkLag')) + '<input type="number" name="lag" step="1"></label>' +
        '<p class="pg-export-hint">' + esc(t('linkLagHint')) + '</p>' +
        '<div class="pg-export-actions">' +
          '<button type="button" class="pg-btn pg-btn-text pg-link-delete" data-pg-action="link-delete">' + esc(t('linkDelete')) + '</button>' +
          '<span class="pg-spacer"></span>' +
          '<button type="button" class="pg-btn pg-btn-text" data-pg-action="link-cancel">' + esc(t('linkCancel')) + '</button>' +
          '<button type="submit" class="pg-btn pg-btn-text pg-btn-primary">' + esc(t('linkSave')) + '</button>' +
        '</div>' +
      '</form>' +
      '<div class="pg-legend" hidden></div>' +
      '<div class="pg-view-bar" hidden><span class="pg-view-summary"></span>' +
        '<button type="button" class="pg-btn pg-btn-text" data-pg-action="stop-view">' + esc(t('viewStop')) + '</button></div>' +
      '<div class="pg-drift-bar" hidden><span class="pg-drift-summary"></span>' +
        '<button type="button" class="pg-btn pg-btn-text" data-pg-action="stop-compare">' + esc(t('driftStop')) + '</button></div>' +
      '<div class="pg-body"><div class="pg-chart"></div><aside class="pg-side" hidden></aside></div>' +
      '<div class="pg-empty" hidden>' +
        '<p class="pg-empty-title">' + esc(t('empty')) + '</p>' +
        '<p class="pg-empty-hint">' + esc(t('emptyHint')) + '</p>' +
        '<button type="button" class="pg-btn pg-btn-text pg-empty-create" data-pg-action="create">' + esc(t('create')) + '</button>' +
      '</div>';
  }

  function unmount() {
    if (!state) return;
    var s = state;
    s.events.forEach(function (id) { gantt.detachEvent(id); });
    s.listeners.forEach(function (off) { off(); });
    clearTimeout(s.noticeTimer);
    if (s.lightboxPatched && s.savedShowLightbox) gantt.showLightbox = s.savedShowLightbox;
    s.rebuilding = true;
    try { gantt.clearAll(); } catch (e) { /* déjà vidé */ }
    s.container.classList.remove('pg-host');
    s.container.innerHTML = '';
    state = null;
  }

  function mount(container, opts) {
    if (state) unmount();
    opts = opts || {};
    var lang = opts.lang === 'en' ? 'en' : 'fr';
    if (typeof window.gantt === 'undefined' || !window.gantt) {
      container.textContent = translate(lang, 'noLibrary');
      return;
    }
    container.classList.add('pg-host');
    state = {
      container: container,
      opts: opts,
      lang: lang,
      canEdit: !!opts.canEdit,
      editAllowed: !!opts.canEdit,
      view: null,
      zoom: ZOOM_LEVELS.indexOf(opts.zoom) >= 0 ? ZOOM_LEVELS.indexOf(opts.zoom) : storedZoom(),
      events: [],
      listeners: [],
      collapsed: {},
      opened: {},
      levelPicked: false,
      pendingDeps: {},
      rowsById: {},
      board: null,
      mapped: null,
      drawn: false,
      rebuilding: false,
      pan: null,
      baseline: null,
      drift: null,
      // `opts.critical`, `opts.grid`, `opts.colorBy` (URL) : ce Gantt seulement, rien n'est retenu.
      showCritical: typeof opts.critical === 'boolean' ? opts.critical : storedCritical(),
      showGrid: typeof opts.grid === 'boolean' ? opts.grid : storedGrid(),
      // 0 = tous les niveaux, null = branches repliées à la main ; `opts.level` (URL) passe avant le réglage retenu.
      level: typeof opts.level === 'number' && opts.level >= 0 ? opts.level : storedLevel(),
      colorMode: COLOR_MODES.indexOf(opts.colorBy) >= 0 ? opts.colorBy : storedColorMode(),
      criticalPath: null
    };
    container.innerHTML = '<div class="pg-root">' + shellHtml() + '</div>';
    state.root = container.querySelector('.pg-root');
    state.chart = container.querySelector('.pg-chart');
    state.side = container.querySelector('.pg-side');
    state.noticeEl = container.querySelector('.pg-notice');
    state.emptyEl = container.querySelector('.pg-empty');
    state.zoomLabel = container.querySelector('.pg-zoom-label');
    state.driftBar = container.querySelector('.pg-drift-bar');
    state.viewBar = container.querySelector('.pg-view-bar');
    state.criticalBtn = container.querySelector('[data-pg-action="critical"]');
    state.gridBtn = container.querySelector('[data-pg-action="grid"]');
    state.exportForm = container.querySelector('.pg-export-wrap .pg-export');
    state.shareForm = container.querySelector('.pg-share');
    state.container.querySelector('.pg-share-wrap').hidden = typeof opts.shareUrl !== 'function';
    state.linkForm = container.querySelector('.pg-linkform');
    state.levelsPanel = container.querySelector('.pg-levels');
    state.levelsBadge = container.querySelector('.pg-levels-badge');
    state.legendEl = container.querySelector('.pg-legend');
    state.colorSelect = container.querySelector('[data-pg-color-by]');
    state.colorSelect.value = state.colorMode;
    syncLevelBadge();
    syncCriticalButton();
    syncGridButton();

    configure();
    wireEvents();
    gantt.init(state.chart);
    on('onGanttRender', refreshTodayMarker);
    on('onDataRender', refreshTodayMarker);
    on('onGanttRender', drawBaselines);
    on('onDataRender', drawBaselines);
    wireDom();
  }

  function render(board, matches) {
    if (!state || !board) return;
    state.board = board;
    state.pendingDeps = {};
    state.matchSet = null;
    if (matches) {
      state.matchSet = {};
      matches.forEach(function (id) { state.matchSet[id] = true; });
    }
    draw(board);
  }

  // ----------------------------------------------------------------------
  // « Repérer » : les tâches trouvées restent dans tout le planning, surlignées ;
  // on passe de l'une à l'autre dans l'ordre des lignes.
  // ----------------------------------------------------------------------
  function matchClass(id) {
    if (!state.matchSet || !state.matchSet[id]) return '';
    return String(id) === state.matchId ? 'pg-match pg-match-current' : 'pg-match';
  }

  /** Trouvées présentes dans le Gantt (au planning), dans l'ordre de l'arbre. */
  function matchList() {
    if (!state.matchSet || !state.mapped) return [];
    return state.mapped.rows.filter(function (r) { return state.matchSet[r.id]; }).map(function (r) { return String(r.id); });
  }

  function locate(step) {
    if (!state) return { index: 0, total: 0 };
    var list = matchList();
    if (!list.length) { state.matchId = null; return { index: 0, total: 0 }; }
    var i = state.matchId ? list.indexOf(state.matchId) : -1;
    if (i < 0) i = step < 0 ? list.length - 1 : 0;
    else i = (i + (step || 0) + list.length) % list.length;
    focusTask(list[i]);
    return { index: i + 1, total: list.length };
  }

  /** Position de la trouvée courante sans bouger la vue (après un redessin). */
  function matchPosition() {
    var list = matchList();
    var i = state && state.matchId ? list.indexOf(state.matchId) : -1;
    return { index: i + 1, total: list.length };
  }

  /** Déplie ses parents (la vue « Niveaux » devient personnalisée), centre sa barre et la sélectionne. */
  function focusTask(id) {
    state.matchId = id;
    for (var p = gantt.getParent(id); p && p !== gantt.config.root_id && gantt.isTaskExists(p); p = gantt.getParent(p)) {
      if (!gantt.getTask(p).$open) gantt.open(p);
    }
    gantt.selectTask(id);
    gantt.render();
    gantt.showTask(id);
    try {
      var task = gantt.getTask(id);
      var area = gantt.$task;
      if (!area) return;
      var top = gantt.getTaskTop(id) - Math.max(0, area.offsetHeight - (gantt.config.scale_height || 0)) / 2;
      var x = gantt.getScrollState().x;
      if (!task.unscheduled) {
        var left = gantt.posFromDate(task.start_date);
        var width = Math.max(0, gantt.posFromDate(task.end_date) - left);
        x = width < area.offsetWidth ? left - (area.offsetWidth - width) / 2 : left - 40;
      }
      gantt.scrollTo(Math.max(0, x), Math.max(0, top));
    } catch (e) { /* showTask a déjà rendu la tâche visible */ }
  }

  // ----------------------------------------------------------------------
  // Comparaison à une version figée : colonne « Écart », barre grise aux
  // dates de la version sous chaque tâche, bandeau de synthèse.
  // ----------------------------------------------------------------------
  function signedDays(n) {
    return t('driftDays', { n: (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n) });
  }

  function renderDriftBar() {
    var bar = state.driftBar;
    if (!bar) return;
    if (!state.drift) { bar.hidden = true; return; }
    var s = state.drift.summary;
    var text = bar.querySelector('.pg-drift-summary');
    text.textContent = t('driftSummary', {
      name: state.baseline.version.name, target: state.view ? state.view.version.name : t('driftCurrent'), shift: signedDays(s.endShift),
      from: shortDate(s.baselineEnd), to: shortDate(s.currentEnd),
      slipped: s.slipped, added: s.added, removed: s.removed
    });
    text.title = s.removed ? t('driftRemovedTitle', { list: state.drift.removed.map(function (b) { return b.title; }).join(', ') }) : '';
    bar.classList.toggle('late', s.endShift > 0);
    bar.hidden = false;
  }

  /**
   * Barre grise sous chaque tâche, aux dates de la version comparée. Dessinée
   * à la main dans la zone des barres, comme dans planner : addTaskLayer
   * n'existe pas dans l'édition libre de DHTMLX. Redessinée à chaque rendu.
   */
  function drawBaselines() {
    if (!state) return;
    var container = gantt.$task_bars || gantt.$task_data;
    if (!container) return;
    Array.prototype.slice.call(container.querySelectorAll('.pg-baseline')).forEach(function (el) { el.parentNode.removeChild(el); });
    if (!state.drift) return;
    var fragment = document.createDocumentFragment();
    gantt.eachTask(function (task) {
      var d = state.drift.byTask[task.id];
      if (!d || !d.baseStart || !d.baseEnd || !gantt.isTaskVisible(task.id)) return;
      var pos = gantt.getTaskPosition(task, isoToDate(d.baseStart), isoToDate(addDaysIso(d.baseEnd, 1)));
      var el = document.createElement('div');
      el.className = 'pg-baseline';
      el.style.left = pos.left + 'px';
      el.style.width = Math.max(pos.width, 4) + 'px';
      el.style.top = (pos.top + (pos.rowHeight || gantt.config.row_height) - 6) + 'px';
      fragment.appendChild(el);
    });
    container.appendChild(fragment);
  }

  function setBaseline(detail) {
    if (!state) return;
    var had = !!state.baseline;
    state.baseline = detail && detail.version ? detail : null;
    if (had !== !!state.baseline) {
      gantt.config.columns = buildColumns();
      gantt.config.grid_width = GRID_WIDTH + (state.baseline ? DRIFT_WIDTH : 0);
    }
    if (state.board) draw(state.board);
    if (!state.baseline && state.opts.onStopCompare) state.opts.onStopCompare();
  }

  // ----------------------------------------------------------------------
  // Version figée affichée à la place du planning courant (lecture seule) :
  // la cliquer dans l'arbre des versions l'ouvre. Avec
  // setBaseline, on compare ainsi deux versions quelconques.
  // ----------------------------------------------------------------------
  function renderViewBar() {
    var bar = state.viewBar;
    if (!bar) return;
    if (!state.view) { bar.hidden = true; return; }
    bar.querySelector('.pg-view-summary').textContent = t('viewSummary', {
      name: state.view.version.name, date: shortDate(String(state.view.version.frozenAt || '').slice(0, 10))
    });
    bar.hidden = false;
  }

  function setView(detail) {
    if (!state) return;
    var had = !!state.view;
    state.view = detail && detail.version ? detail : null;
    applyEditConfig();
    if (state.board) draw(state.board);
    else renderViewBar();
    if (had && !state.view && state.opts.onStopView) state.opts.onStopView();
  }

  // ----------------------------------------------------------------------
  // Colonnes de gauche (grille DHTMLX) masquables d'un clic, comme dans planner :
  // option native show_grid, mémorisée dans ce navigateur.
  // ----------------------------------------------------------------------
  function syncGridButton() {
    state.gridBtn.classList.toggle('off', !state.showGrid);
    state.gridBtn.setAttribute('aria-pressed', state.showGrid ? 'true' : 'false');
  }

  function toggleGrid() {
    state.showGrid = !state.showGrid;
    rememberGrid(state.showGrid);
    syncGridButton();
    gantt.config.show_grid = state.showGrid;
    gantt.render();
  }

  // ----------------------------------------------------------------------
  // Chemin critique : recalculé à chaque rendu depuis le board chargé.
  // ----------------------------------------------------------------------
  function syncCriticalButton() {
    if (!state.criticalBtn) return;
    state.criticalBtn.classList.toggle('active', state.showCritical);
    state.criticalBtn.setAttribute('aria-pressed', state.showCritical ? 'true' : 'false');
  }

  function toggleCritical() {
    state.showCritical = !state.showCritical;
    rememberCritical(state.showCritical);
    syncCriticalButton();
    if (state.board) draw(state.board);
  }

  // ----------------------------------------------------------------------
  // Couleur des barres selon un critère (colorRows), légende sous la barre d'outils.
  // ----------------------------------------------------------------------
  function setColorMode(mode) {
    state.colorMode = COLOR_MODES.indexOf(mode) >= 0 ? mode : 'lot';
    rememberColorMode(state.colorMode);
    if (state.board) draw(state.board);
  }

  function renderLegend(items) {
    state.legendItems = items;
    var el = state.legendEl;
    if (!el) return;
    el.hidden = !items.length;
    el.innerHTML = items.map(function (it) {
      return '<span class="pg-legend-item"><span class="pg-legend-swatch" style="background:' + esc(it.color) + '"></span>' + esc(it.label) + '</span>';
    }).join('');
  }

  // ----------------------------------------------------------------------
  // Vue par niveaux (reprise de planner) : ne garder que les N premiers
  // niveaux, le reste replié dans son parent. Pensée pour un export vers des
  // slides ; retenue d'une visite à l'autre dans ce navigateur.
  // ----------------------------------------------------------------------
  function levelLabel(n) {
    return n === 1 ? t('levelOne') : t('levelMany', { n: n });
  }

  function renderLevelsPanel() {
    var max = state.mapped ? levelView(state.mapped.rows, 0).maxLevel : 1;
    // Le niveau le plus profond n'est pas proposé : c'est « Tous ».
    var options = [{ value: 0, text: t('levelsAll'), title: t('levelsAllTitle') }];
    for (var n = 1; n < max; n++) options.push({ value: n, text: String(n), title: levelLabel(n) });
    state.levelsPanel.innerHTML =
      '<div class="pg-pop-label">' + esc(t('levelsLabel')) + '</div>' +
      '<div class="pg-level-choice" role="group" aria-label="' + esc(t('levelsLabel')) + '">' +
        options.map(function (o) {
          var on = o.value === state.level;
          return '<button type="button" class="pg-level' + (on ? ' active' : '') + '" data-pg-action="level" data-level="' + o.value + '" aria-pressed="' + on + '" title="' + esc(o.title) + '">' + esc(o.text) + '</button>';
        }).join('') +
      '</div>' +
      '<p class="pg-pop-hint">' + esc(t('levelsHint')) + '</p>';
  }

  function toggleLevels() {
    if (!state.levelsPanel.hidden) { state.levelsPanel.hidden = true; return; }
    renderLevelsPanel();
    state.levelsPanel.hidden = false;
  }

  function syncLevelBadge() {
    if (!state.levelsBadge) return;
    var shown = state.level !== null && state.level > 0;
    state.levelsBadge.hidden = !shown;
    state.levelsBadge.textContent = shown ? String(state.level) : '';
    state.levelsBadge.parentNode.classList.toggle('active', shown);
  }

  function setLevel(level) {
    state.level = level;
    state.levelPicked = true;
    rememberLevel(level);
    syncLevelBadge();
    // Le panneau reste ouvert pour enchaîner les essais avant un export.
    if (state.board) draw(state.board);
    renderLevelsPanel();
  }

  function customLevel() {
    if (state.level === null) return;
    state.level = null;
    rememberLevel(null);
    syncLevelBadge();
    if (!state.levelsPanel.hidden) renderLevelsPanel();
  }

  // ----------------------------------------------------------------------
  // Partager : l'appli construit le lien (projet, vue, filtres) avec les
  // réglages de ce Gantt ; on le montre pour qu'il reste copiable à la main.
  // ----------------------------------------------------------------------
  /** Réglages d'affichage en cours ; `level` vaut null quand les branches sont repliées à la main. */
  function settings() {
    if (!state) return null;
    return { zoom: ZOOM_LEVELS[state.zoom], level: state.level, critical: state.showCritical, grid: state.showGrid, colorBy: state.colorMode };
  }

  function fillShareUrl() {
    var f = state.shareForm.elements;
    f.url.value = state.opts.shareUrl(settings(), f.embed.checked) || '';
  }

  function toggleShareForm() {
    var form = state.shareForm;
    if (!form.hidden) { form.hidden = true; return; }
    fillShareUrl();
    form.hidden = false;
    form.elements.url.focus();
    form.elements.url.select();
  }

  function copyShareUrl() {
    var input = state.shareForm.elements.url;
    var done = function () { if (state) { state.shareForm.hidden = true; notify(t('shareCopied')); } };
    // Repli : dans le cadre d'Apps Script, l'API presse-papiers peut être refusée.
    var fallback = function () {
      input.focus();
      input.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      if (ok) done(); else notify(t('shareCopyFailed'), true);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(input.value).then(done, fallback);
    else fallback();
  }

  // ----------------------------------------------------------------------
  // Export PNG / PDF (repris de planner) : capture 100 % dans le navigateur
  // (html2canvas, jsPDF), rien n'est envoyé à un service tiers. Le Gantt est
  // redessiné le temps de la capture sur la plage demandée, en pleine
  // largeur et hauteur, puis remis comme avant.
  // ----------------------------------------------------------------------
  var EXPORT_SCALE = 2; // capture à 2x, nette à l'impression

  function toggleExportForm() {
    var form = state.exportForm;
    if (!form.hidden) { form.hidden = true; return; }
    var rows = state.mapped ? state.mapped.rows : [];
    var from = '';
    var to = '';
    rows.forEach(function (r) {
      if (r.unscheduled) return;
      var end = r.kind === 'milestone' ? r.start : addDaysIso(r.endExclusive, -1);
      if (!from || r.start < from) from = r.start;
      if (!to || end > to) to = end;
    });
    var today = state.mapped ? state.mapped.today : dateToIso(new Date());
    // Un peu de marge : le nom affiché à droite d'un jalon ou d'une barre courte reste dans l'image.
    form.elements.from.value = from ? addDaysIso(from, -2) : today;
    form.elements.to.value = to ? addDaysIso(to, 7) : addDaysIso(today, 30);
    form.hidden = false;
  }

  function jsPdfConstructor() {
    return (window.jspdf && window.jspdf.jsPDF) || null;
  }

  /**
   * Ce que html2canvas ne sait pas dessiner est retracé sur le canvas : le
   * losange d'un jalon et son nom (DHTMLX les met dans un parent
   * `visibility:hidden`, que html2canvas saute), les halos (box-shadow).
   * Voir planner (drawMilestoneDiamonds_, issue #83). html2canvas laisse sa propre mise à
   * l'échelle active sur le contexte : on repasse en identité pour tracer.
   */
  function drawMissing(canvas, target, scale) {
    var ctx = canvas.getContext('2d');
    var origin = target.getBoundingClientRect();
    var previous = ctx.getTransform();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    try {
      var contents = target.querySelectorAll('.gantt_task_line.gantt_milestone .gantt_task_content');
      for (var i = 0; i < contents.length; i++) {
        var box = contents[i].getBoundingClientRect();
        if (!box.width || !box.height) continue;
        var cx = (box.left - origin.left + box.width / 2) * scale;
        var cy = (box.top - origin.top + box.height / 2) * scale;
        var half = Math.min(box.width, box.height) / 2 * scale;
        ctx.beginPath();
        ctx.moveTo(cx, cy - half);
        ctx.lineTo(cx + half, cy);
        ctx.lineTo(cx, cy + half);
        ctx.lineTo(cx - half, cy);
        ctx.closePath();
        ctx.fillStyle = window.getComputedStyle(contents[i]).backgroundColor;
        ctx.fill();
      }
      // Ni box-shadow ni outline ne passent : halo du chemin critique et cadre
      // du conflit retracés autour des barres (le rouge du conflit par-dessus).
      [['.gantt_task_line.pg-critical:not(.gantt_milestone)', '#f5a524', 3], ['.gantt_task_line.pg-conflict:not(.gantt_milestone)', '#c9372c', 2]].forEach(function (spec) {
        var bars = target.querySelectorAll(spec[0]);
        for (var k = 0; k < bars.length; k++) {
          var bb = bars[k].getBoundingClientRect();
          if (!bb.width) continue;
          ctx.strokeStyle = spec[1];
          ctx.lineWidth = spec[2] * scale;
          var pad = (spec[2] / 2 + 1) * scale;
          ctx.strokeRect((bb.left - origin.left) * scale - pad, (bb.top - origin.top) * scale - pad, bb.width * scale + 2 * pad, bb.height * scale + 2 * pad);
        }
      });
      // Le nom à droite du jalon est dans le même parent caché : retracé aussi.
      var labels = target.querySelectorAll('.gantt_task_line.gantt_milestone .gantt_side_content.gantt_right');
      for (var j = 0; j < labels.length; j++) {
        var text = labels[j].textContent;
        var lb = labels[j].getBoundingClientRect();
        if (!text || !lb.width) continue;
        var cs = window.getComputedStyle(labels[j]);
        ctx.font = cs.fontWeight + ' ' + (parseFloat(cs.fontSize) * scale) + 'px ' + cs.fontFamily;
        ctx.fillStyle = cs.color;
        ctx.textBaseline = 'middle';
        ctx.fillText(text, (lb.left - origin.left + (parseFloat(cs.paddingLeft) || 0)) * scale, (lb.top - origin.top + lb.height / 2) * scale);
      }
    } finally {
      ctx.setTransform(previous);
    }
  }

  function renderToCanvas(fromIso, toIso) {
    var chart = state.chart;
    var prevStart = gantt.config.start_date;
    var prevEnd = gantt.config.end_date;
    var scroll = gantt.getScrollState();
    gantt.config.start_date = isoToDate(fromIso);
    gantt.config.end_date = isoToDate(addDaysIso(toIso, 1)); // fin exclusive pour DHTMLX
    gantt.render();
    var width = (gantt.config.show_grid ? gantt.config.grid_width || 0 : 0) + gantt.posFromDate(gantt.config.end_date) - gantt.posFromDate(gantt.config.start_date) + 20;
    var height = gantt.config.scale_height + gantt.getRowTop(gantt.getVisibleTaskCount()) + gantt.config.row_height;
    // Le Gantt sort de la page le temps de la capture, à sa taille réelle :
    // aucun parent ne le rogne et il n'a plus de barre de défilement.
    state.container.classList.add('pg-exporting');
    chart.style.width = width + 'px';
    chart.style.height = height + 'px';
    gantt.setSizes();
    gantt.render();

    var restore = function () {
      state.container.classList.remove('pg-exporting');
      chart.style.width = '';
      chart.style.height = '';
      gantt.config.start_date = prevStart;
      gantt.config.end_date = prevEnd;
      gantt.setSizes();
      gantt.render();
      gantt.scrollTo(scroll.x, scroll.y);
    };
    // Laisse DHTMLX finir de recalculer sa mise en page avant la capture.
    return new Promise(function (resolve) { setTimeout(resolve, 80); })
      .then(function () { return window.html2canvas(chart, { backgroundColor: '#ffffff', scale: EXPORT_SCALE, logging: false }); })
      .then(function (canvas) {
        drawMissing(canvas, chart, EXPORT_SCALE);
        restore();
        return withLegend(canvas, state.legendItems || [], EXPORT_SCALE);
      }, function (err) {
        restore();
        throw err;
      });
  }

  /** Légende des couleurs (hors mode « lot ») ajoutée sous la capture, pour qu'une slide se lise seule. */
  function withLegend(canvas, items, scale) {
    if (!items.length) return canvas;
    var font = '600 ' + 12 * scale + 'px sans-serif';
    var pad = 10 * scale;
    var swatch = 12 * scale;
    var lineH = 22 * scale;
    var measure = document.createElement('canvas').getContext('2d');
    measure.font = font;
    // Éléments posés de gauche à droite, à la ligne quand la largeur est atteinte.
    var x = pad;
    var lines = 1;
    var placed = items.map(function (it) {
      var w = swatch + 6 * scale + measure.measureText(it.label).width + 16 * scale;
      if (x + w > canvas.width - pad && x > pad) { x = pad; lines++; }
      var at = { item: it, x: x, line: lines - 1 };
      x += w;
      return at;
    });
    var out = document.createElement('canvas');
    out.width = canvas.width;
    out.height = canvas.height + lines * lineH + pad;
    var ctx = out.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(canvas, 0, 0);
    ctx.font = font;
    ctx.textBaseline = 'middle';
    placed.forEach(function (p) {
      var y = canvas.height + pad / 2 + p.line * lineH + lineH / 2;
      ctx.fillStyle = p.item.color;
      ctx.fillRect(p.x, y - swatch / 2, swatch, swatch);
      ctx.fillStyle = '#44546f';
      ctx.fillText(p.item.label, p.x + swatch + 6 * scale, y);
    });
    return out;
  }

  function download(href, filename) {
    var a = document.createElement('a');
    a.href = href;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  /** Charge html2canvas (et jsPDF pour un PDF) au premier export, puis exporte. */
  function exportChart(fromIso, toIso, format) {
    var load = window.loadExportLib;
    if (!load) { exportLoaded(fromIso, toIso, format); return; }
    var libs = format === 'pdf' ? ['html2canvas', 'jspdf'] : ['html2canvas'];
    Promise.all(libs.map(function (name) { return load(name).catch(function () {}); }))
      .then(function () { exportLoaded(fromIso, toIso, format); });
  }

  function exportLoaded(fromIso, toIso, format) {
    if (typeof window.html2canvas !== 'function') { notify(t('exportNoLib', { lib: 'html2canvas' })); return; }
    if (format === 'pdf' && !jsPdfConstructor()) { notify(t('exportNoLib', { lib: 'jsPDF' })); return; }
    notify(t('exportRunning'));
    var project = state.board && state.board.project;
    var name = (project && project.code ? project.code + '_' : '') + 'planning_' + fromIso + '_' + toIso;
    renderToCanvas(fromIso, toIso).then(function (canvas) {
      if (format === 'pdf') {
        // Une seule page aux proportions du planning, en points à la taille d'écran.
        var w = canvas.width / EXPORT_SCALE;
        var h = canvas.height / EXPORT_SCALE;
        var JsPdf = jsPdfConstructor();
        var pdf = new JsPdf({ orientation: w >= h ? 'landscape' : 'portrait', unit: 'pt', format: [w, h], compress: true });
        pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, w, h);
        pdf.save(name + '.pdf');
        if (state) notify(t('exportDone'));
        return;
      }
      canvas.toBlob(function (blob) {
        var url = URL.createObjectURL(blob);
        download(url, name + '.png');
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
        if (state) notify(t('exportDone'));
      }, 'image/png');
    }).catch(function (err) {
      if (state) notify(t('exportFailed') + (err && err.message || err));
    });
  }

  root.ProjectsGantt = { mount: mount, render: render, unmount: unmount, setBaseline: setBaseline, setView: setView, settings: settings,
    locate: locate, matchPosition: function () { return state ? matchPosition() : { index: 0, total: 0 }; },
    side: function () { return state ? state.side : null; },
    showTask: function (id) {
      if (!state || !gantt.isTaskExists(id)) return false;
      gantt.showTask(id);
      gantt.selectTask(id);
      return true;
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
