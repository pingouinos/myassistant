// Vue « Charge » de projects : qui est occupé quand, sur ce projet seulement.
// Une grille personnes × semaines ; chaque case additionne la charge estimée
// (colonne `effort`, en jours) des tâches de la personne cette semaine-là et
// la compare à sa capacité sur le projet. Contrat avec client.js :
//
//   window.ProjectsWorkload.mount(container, {
//     lang,                    // 'fr' | 'en'
//     canManage,               // true : l'admin du projet règle les capacités
//     saveCapacity(key, pct),  // Promise : enregistre la capacité d'une personne (null = 100 %)
//     onOpen(id)               // ouvre la fiche d'une tâche
//   });
//   window.ProjectsWorkload.render(board, keep);  // keep = {id: true} des tâches trouvées
//                                                 //   par les filtres, null sans filtre
//   window.ProjectsWorkload.unmount();
//
// Règles (partie pure ProjectsWorkloadMap, testée dans workload-map.test.ts) :
// - seules comptent les tâches sans sous-tâche, pas terminées, qui ne sont ni
//   un jalon ni la règle d'une série (ses occurrences, elles, comptent) ;
// - dates d'une tâche : son début et sa fin ; à défaut, son échéance (un seul
//   jour). Sans aucune date : colonne « Non planifiées » ;
// - affectations à la MS Project : chaque jour travaillé de la tâche pèse,
//   pour chaque porteur, son % d'affectation (colonne `assignments`). Sans %
//   saisi : 100 % pour une tâche au planning, rien hors planning (« +n ») ;
//   une ancienne carte avec seulement une charge en jours (`effort`) la voit
//   répartie à parts égales. Une tâche sans porteur va sur « Sans responsable » ;
// - sans dates, un % ne donne pas de jours : la tâche est listée sans charge ;
// - capacité d'une semaine : jours travaillés de la semaine × % de la personne
//   (100 % par défaut, réglé par l'admin du projet) ;
// - une tâche dont la fin tombe avant la semaine en cours va dans « En retard » ;
// - la partie d'une tâche hors des semaines affichées n'est pas comptée.
//
// Ce fichier est inséré tel quel dans la page (loader "text" d'esbuild), il
// n'est pas un module.
(function (root) {
  'use strict';

  // ======================================================================
  // Partie pure : tâches -> lignes de la grille.
  // ======================================================================

  var DAY_MS = 86400000;

  function dayNum(iso) {
    var t = Date.parse(String(iso || '') + 'T00:00:00Z');
    return isNaN(t) ? null : Math.round(t / DAY_MS);
  }

  function isoOf(n) {
    return new Date(n * DAY_MS).toISOString().slice(0, 10);
  }

  /** Lundi de la semaine d'une date (jour 0 = jeudi 1er janvier 1970). */
  function mondayOf(iso) {
    var n = dayNum(iso);
    if (n === null) return '';
    return isoOf(n - ((((n + 3) % 7) + 7) % 7));
  }

  function isoWeek(iso) {
    var n = dayNum(iso);
    var thursday = n - ((((n + 3) % 7) + 7) % 7) + 3;
    var year = new Date(thursday * DAY_MS).getUTCFullYear();
    var jan1 = dayNum(year + '-01-01');
    return 1 + Math.floor((thursday - jan1) / 7);
  }

  function personKey(p) {
    return String((p && (p.email || p.name)) || '').trim().toLowerCase();
  }

  function isDone(task) {
    return String(task.state || '').trim().toLowerCase() === 'done';
  }

  function effortOf(task) {
    var v = task.effort;
    if (v === null || v === undefined || v === '') return null;
    var n = Number(v);
    return isFinite(n) && n >= 0 ? n : null;
  }

  /**
   * % d'affectation d'un porteur sur une tâche, à la MS Project : celui saisi ;
   * sinon, pour une ancienne carte, sa charge en jours répartie à parts égales ;
   * sinon 100 % au planning. Hors planning sans saisie : null (non estimée).
   */
  function assignmentOf(task, key, owners, days) {
    var a = task.assignments || {};
    if (key && a[key] !== undefined && a[key] !== null && a[key] !== '') return Number(a[key]);
    var hasAny = Object.keys(a).length > 0;
    var effort = effortOf(task);
    if (!hasAny && effort !== null && days > 0) return effort / days / owners * 100;
    return task.inPlanning ? 100 : null;
  }

  /** Début et fin d'une tâche pour la charge ; null sans aucune date. */
  function spanOf(task) {
    var start = task.start || task.due || task.end || '';
    var end = task.end || task.due || task.start || '';
    if (!start || !end) return null;
    return start <= end ? { start: start, end: end } : { start: end, end: start };
  }

  function round1(n) {
    return Math.round(n * 10) / 10;
  }

  /**
   * opts : { today, workingDays, capacity: {clé: %}, keep, weeks (12), offset (0, en semaines),
   *          calendar(workingDays) -> calendrier de gantt.js (startIdx, endIdx, fromIdx, days) }
   */
  function compute(tasks, opts) {
    opts = opts || {};
    var weeksCount = opts.weeks || 12;
    var cal = opts.calendar(opts.workingDays);
    var perWeek = cal.days.length;
    var capacity = opts.capacity || {};
    var keep = opts.keep || null;
    var thisMonday = mondayOf(opts.today);
    var firstMonday = isoOf(dayNum(thisMonday) + 7 * (opts.offset || 0));
    var weeks = [];
    for (var w = 0; w < weeksCount; w++) {
      var monday = isoOf(dayNum(firstMonday) + 7 * w);
      weeks.push({ start: monday, end: isoOf(dayNum(monday) + 6), week: isoWeek(monday), current: monday === thisMonday });
    }
    var weekIndex = {};
    weeks.forEach(function (wk, i) { weekIndex[wk.start] = i; });
    var lastDay = weeks[weeks.length - 1].end;

    var hasKids = {};
    tasks.forEach(function (t) { if (t.parentId) hasKids[t.parentId] = true; });

    var people = {};
    var order = [];
    function row(p) {
      var key = p ? personKey(p) : '';
      if (!people[key]) {
        var pct = key && capacity[key] !== undefined ? Number(capacity[key]) : 100;
        people[key] = {
          key: key,
          name: p ? (p.name || p.email) : '',
          email: p ? (p.email || '') : '',
          capacityPct: pct,
          capacityDays: round1(perWeek * pct / 100),
          cells: weeks.map(function () { return { effort: 0, unestimated: 0, items: [] }; }),
          overdue: { effort: 0, unestimated: 0, items: [] },
          unplanned: { effort: 0, unestimated: 0, items: [] },
          total: 0
        };
        order.push(key);
      }
      return people[key];
    }

    function add(cell, task, share, estimated, pct) {
      var hit = null;
      for (var i = 0; i < cell.items.length; i++) if (cell.items[i].id === task.id) { hit = cell.items[i]; break; }
      if (!hit) {
        hit = { id: task.id, title: task.title, start: task.start || '', end: task.end || task.due || '', share: estimated ? 0 : null, pct: pct === undefined ? null : pct };
        cell.items.push(hit);
        if (!estimated) cell.unestimated++;
      }
      if (estimated) {
        hit.share += share;
        cell.effort += share;
      }
    }

    tasks.forEach(function (t) {
      if (hasKids[t.id] || isDone(t) || t.milestone || t.series) return;
      if (keep && !keep[t.id]) return;
      var owners = (t.owners || []).filter(function (p) { return personKey(p); });
      var rows = owners.length ? owners.map(row) : [row(null)];
      var span = spanOf(t);
      var si = span ? cal.startIdx(span.start) : null;
      var ei = span ? cal.endIdx(span.end) : null;
      // Que des jours chômés (une tâche posée un samedi) : le jour travaillé suivant.
      if (span && ei < si) ei = si;
      var days = span ? ei - si + 1 : 0;
      var pcts = rows.map(function (r) { return assignmentOf(t, r.key, rows.length, days); });
      if (!span) {
        // Sans dates, un % ne donne pas de jours : seule une ancienne charge saisie compte.
        var effort = effortOf(t);
        rows.forEach(function (r) { add(r.unplanned, t, effort === null ? 0 : effort / rows.length, effort !== null); });
        return;
      }
      if (span.end < thisMonday) {
        rows.forEach(function (r, k) { add(r.overdue, t, pcts[k] === null ? 0 : days * pcts[k] / 100, pcts[k] !== null, pcts[k]); });
        return;
      }
      if (span.end < firstMonday || span.start > lastDay) return;
      var touched = {};
      for (var i = si; i <= ei; i++) {
        var day = cal.fromIdx(i);
        if (day > lastDay) break;
        var wi = weekIndex[mondayOf(day)];
        if (wi === undefined) continue;
        touched[wi] = (touched[wi] || 0) + 1;
      }
      Object.keys(touched).forEach(function (k) {
        rows.forEach(function (r, j) {
          var pct = pcts[j];
          add(r.cells[Number(k)], t, pct === null ? 0 : touched[k] * pct / 100, pct !== null, pct);
        });
      });
    });

    var list = order.map(function (k) { return people[k]; });
    list.forEach(function (p) {
      p.cells.concat([p.overdue, p.unplanned]).forEach(function (c) {
        c.effort = round1(c.effort);
        c.items.forEach(function (it) { if (it.share !== null) it.share = round1(it.share); });
        c.items.sort(function (a, b) { return (a.start || a.end || '9').localeCompare(b.start || b.end || '9') || a.title.localeCompare(b.title); });
      });
      p.total = round1(p.cells.reduce(function (s, c) { return s + c.effort; }, 0));
    });
    list.sort(function (a, b) {
      if (!a.key !== !b.key) return a.key ? -1 : 1; // « Sans responsable » en dernier
      return a.name.localeCompare(b.name);
    });
    return { weeks: weeks, perWeek: perWeek, people: list };
  }

  /** Niveau d'une case : vide, ok (jusqu'à 80 %), full (jusqu'à 100 %), over (au-delà). */
  function level(effort, capacityDays) {
    if (!effort) return 'empty';
    if (!capacityDays) return 'over';
    var r = effort / capacityDays;
    return r > 1.0001 ? 'over' : r > 0.8 ? 'full' : 'ok';
  }

  root.ProjectsWorkloadMap = { compute: compute, assignmentOf: assignmentOf, level: level, mondayOf: mondayOf, isoWeek: isoWeek, personKey: personKey };

  // ======================================================================
  // Affichage.
  // ======================================================================

  var STRINGS = {
    fr: {
      person: 'Personne',
      capacity: 'Capacité',
      overdue: 'En retard',
      unplanned: 'Non planifiées',
      noOwner: 'Sans responsable',
      prev: '‹ Avant',
      next: 'Après ›',
      today: 'Cette semaine',
      week: 'S{n}',
      days: '{n} j',
      unestimated: '{n} tâche(s) sans affectation',
      cellTitle: '{effort} j sur {cap} j de capacité',
      empty: 'Aucune tâche à afficher : il faut des tâches non terminées, sans sous-tâche, avec un responsable ou des dates.',
      capacityTitle: 'Part de ses jours travaillés consacrée au projet',
      capacityEdit: 'Cliquer pour changer',
      capacityPrompt: 'Capacité de {name} sur ce projet, en % de ses jours travaillés (vide = 100 %) :',
      detailWeek: '{name} — semaine {n} (du {from} au {to}) : {effort} j sur {cap} j',
      detailOverdue: '{name} — tâches en retard (fin passée, pas terminées)',
      detailUnplanned: '{name} — tâches sans dates',
      noEffort: 'sans affectation',
      close: 'Fermer',
      legendOk: 'jusqu\'à 80 %',
      legendFull: '80 à 100 %',
      legendOver: 'surcharge',
      legendPlus: 'tâches hors planning sans affectation',
      hint: 'Chaque jour d\'une tâche pèse le % d\'affectation de chaque porteur (section Effort de la fiche) : 100 % par défaut pour une tâche au planning.',
      saveFailed: 'Capacité non enregistrée : '
    },
    en: {
      person: 'Person',
      capacity: 'Capacity',
      overdue: 'Overdue',
      unplanned: 'Unscheduled',
      noOwner: 'No owner',
      prev: '‹ Earlier',
      next: 'Later ›',
      today: 'This week',
      week: 'W{n}',
      days: '{n} d',
      unestimated: '{n} task(s) without assignment',
      cellTitle: '{effort} d out of {cap} d capacity',
      empty: 'Nothing to show: this needs open tasks without subtasks, with an owner or dates.',
      capacityTitle: 'Share of their working days given to the project',
      capacityEdit: 'Click to change',
      capacityPrompt: 'Capacity of {name} on this project, in % of their working days (empty = 100 %):',
      detailWeek: '{name} — week {n} ({from} to {to}): {effort} d out of {cap} d',
      detailOverdue: '{name} — overdue tasks (end passed, not done)',
      detailUnplanned: '{name} — tasks without dates',
      noEffort: 'no assignment',
      close: 'Close',
      legendOk: 'up to 80 %',
      legendFull: '80 to 100 %',
      legendOver: 'overload',
      legendPlus: 'unplanned tasks with no assignment',
      hint: 'Each day of a task weighs each owner\'s assignment % (Effort section of the card): 100 % by default for a task in the plan.',
      saveFailed: 'Capacity not saved: '
    }
  };

  var state = null;

  function tr(key, vars) {
    var table = STRINGS[state ? state.lang : 'fr'];
    var s = table[key] !== undefined ? table[key] : STRINGS.fr[key] || key;
    Object.keys(vars || {}).forEach(function (k) { s = s.split('{' + k + '}').join(String(vars[k])); });
    return s;
  }

  function esc(s) {
    return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' }[c];
    });
  }

  function num(n) {
    var s = String(round1(n || 0));
    return state && state.lang === 'fr' ? s.replace('.', ',') : s;
  }

  function shortDate(iso) {
    if (!iso) return '';
    var p = iso.split('-');
    return state && state.lang === 'en' ? p[1] + '/' + p[2] : p[2] + '/' + p[1];
  }

  function mount(container, opts) {
    unmount();
    state = { container: container, lang: opts && opts.lang === 'en' ? 'en' : 'fr', opts: opts || {}, offset: 0, board: null, keep: null, detail: null, data: null };
    container.innerHTML = '';
    var el = document.createElement('div');
    el.className = 'wl-root';
    container.appendChild(el);
    state.root = el;
    el.addEventListener('click', onClick);
  }

  function onClick(e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var nav = t.closest('[data-wl-nav]');
    if (nav) {
      var v = nav.getAttribute('data-wl-nav');
      state.offset = v === 'today' ? 0 : state.offset + (v === 'next' ? 4 : -4);
      state.detail = null;
      draw();
      return;
    }
    var open = t.closest('[data-wl-task]');
    if (open) { e.preventDefault(); if (state.opts.onOpen) state.opts.onOpen(open.getAttribute('data-wl-task')); return; }
    if (t.closest('.wl-detail-close')) { state.detail = null; draw(); return; }
    var cap = t.closest('[data-wl-cap]');
    if (cap && state.opts.canManage) { editCapacity(cap.getAttribute('data-wl-cap')); return; }
    var cell = t.closest('[data-wl-cell]');
    if (cell) {
      var id = cell.getAttribute('data-wl-cell');
      state.detail = state.detail === id ? null : id;
      draw();
    }
  }

  function editCapacity(key) {
    var person = (state.data && state.data.people || []).filter(function (p) { return p.key === key; })[0];
    if (!person || !state.opts.saveCapacity) return;
    var answer = root.prompt(tr('capacityPrompt', { name: person.name }), person.capacityPct === 100 ? '' : String(person.capacityPct));
    if (answer === null) return;
    var value = String(answer).trim().replace('%', '');
    var mine = state;
    state.opts.saveCapacity(key, value === '' ? null : value).then(function () {
      if (state === mine) draw();
    }, function (err) {
      root.alert(tr('saveFailed') + ((err && err.message) || err));
    });
  }

  function render(board, keep) {
    if (!state) return;
    state.board = board;
    state.keep = keep || null;
    draw();
  }

  function cellHtml(person, cell, id, capDays) {
    if (!cell.items.length) return '<td class="wl-cell wl-empty' + (capDays === null ? ' wl-side' : '') + '"></td>';
    var lvl = capDays === null ? 'side' : cell.effort ? level(cell.effort, capDays) : 'plain';
    var title = capDays === null ? '' : tr('cellTitle', { effort: num(cell.effort), cap: num(capDays) });
    if (cell.unestimated) title += (title ? ' — ' : '') + tr('unestimated', { n: cell.unestimated });
    var main = cell.effort ? '<span class="wl-num">' + esc(num(cell.effort)) + '</span>' : '';
    var plus = cell.unestimated ? '<span class="wl-plus">+' + cell.unestimated + '</span>' : '';
    var sel = state.detail === id ? ' wl-selected' : '';
    return '<td class="wl-cell wl-' + lvl + sel + '" data-wl-cell="' + esc(id) + '" title="' + esc(title) + '">' + main + plus + '</td>';
  }

  function draw() {
    if (!state || !state.board) return;
    var G = root.ProjectsGanttMap;
    var board = state.board;
    var project = board.project || {};
    var data = compute(board.tasks || [], {
      today: board.today || new Date().toISOString().slice(0, 10),
      workingDays: project.workingDays,
      capacity: project.capacity || {},
      keep: state.keep,
      offset: state.offset,
      weeks: 12,
      calendar: G.workCalendar
    });
    state.data = data;
    var html = '<div class="wl-toolbar">' +
      '<button type="button" class="wl-btn" data-wl-nav="prev">' + esc(tr('prev')) + '</button>' +
      '<button type="button" class="wl-btn" data-wl-nav="today"' + (state.offset ? '' : ' disabled') + '>' + esc(tr('today')) + '</button>' +
      '<button type="button" class="wl-btn" data-wl-nav="next">' + esc(tr('next')) + '</button>' +
      '<span class="wl-spacer"></span>' +
      '<span class="wl-legend"><i class="wl-sw wl-ok"></i>' + esc(tr('legendOk')) + '<i class="wl-sw wl-full"></i>' + esc(tr('legendFull')) +
      '<i class="wl-sw wl-over"></i>' + esc(tr('legendOver')) + '<span class="wl-plus">+n</span>' + esc(tr('legendPlus')) + '</span>' +
      '</div>';
    if (!data.people.length) {
      state.root.innerHTML = html + '<p class="wl-empty-note">' + esc(tr('empty')) + '</p>';
      return;
    }
    html += '<div class="wl-card"><div class="wl-scroll"><table class="wl-grid"><thead><tr>' +
      '<th class="wl-person">' + esc(tr('person')) + '</th>' +
      '<th class="wl-cap" title="' + esc(tr('capacityTitle')) + '">' + esc(tr('capacity')) + '</th>' +
      '<th class="wl-side">' + esc(tr('overdue')) + '</th>';
    data.weeks.forEach(function (w) {
      html += '<th class="wl-week' + (w.current ? ' wl-current' : '') + '"><span>' + esc(tr('week', { n: w.week })) + '</span><small>' + esc(shortDate(w.start)) + '</small></th>';
    });
    html += '<th class="wl-side">' + esc(tr('unplanned')) + '</th></tr></thead><tbody>';
    data.people.forEach(function (p, pi) {
      var name = p.key ? p.name : tr('noOwner');
      var capLabel = p.key ? p.capacityPct + ' %' : '';
      var capCell = p.key
        ? '<td class="wl-cap"><button type="button" class="wl-cap-btn" data-wl-cap="' + esc(p.key) + '"' + (state.opts.canManage ? ' title="' + esc(tr('capacityEdit')) + '"' : ' disabled') + '>' + esc(capLabel) + '</button></td>'
        : '<td class="wl-cap"></td>';
      html += '<tr><th class="wl-person" title="' + esc(p.email) + '">' + esc(name) + '</th>' + capCell;
      html += cellHtml(p, p.overdue, pi + ':o', null);
      p.cells.forEach(function (c, ci) { html += cellHtml(p, c, pi + ':' + ci, p.key ? p.capacityDays : null); });
      html += cellHtml(p, p.unplanned, pi + ':u', null) + '</tr>';
    });
    html += '</tbody></table></div>' + detailHtml(data) + '<p class="wl-hint">' + esc(tr('hint')) + '</p></div>';
    state.root.innerHTML = html;
  }

  function detailHtml(data) {
    if (!state.detail) return '';
    var parts = state.detail.split(':');
    var p = data.people[Number(parts[0])];
    if (!p) return '';
    var name = p.key ? p.name : tr('noOwner');
    var cell, title;
    if (parts[1] === 'o') { cell = p.overdue; title = tr('detailOverdue', { name: name }); }
    else if (parts[1] === 'u') { cell = p.unplanned; title = tr('detailUnplanned', { name: name }); }
    else {
      var w = data.weeks[Number(parts[1])];
      cell = p.cells[Number(parts[1])];
      title = tr('detailWeek', { name: name, n: w.week, from: shortDate(w.start), to: shortDate(w.end), effort: num(cell.effort), cap: p.key ? num(p.capacityDays) : '—' });
    }
    if (!cell || !cell.items.length) return '';
    var rows = cell.items.map(function (it) {
      var dates = it.start && it.end && it.start !== it.end ? shortDate(it.start) + ' → ' + shortDate(it.end) : shortDate(it.end || it.start);
      return '<li><a href="#" class="wl-task" data-wl-task="' + esc(it.id) + '">' + esc(it.title) + '</a>' +
        '<span class="wl-dates">' + esc(dates) + '</span>' +
        '<span class="wl-pct">' + (it.pct === null || it.pct === undefined ? '' : esc(num(it.pct) + ' %')) + '</span>' +
        '<span class="wl-share' + (it.share === null ? ' wl-none' : '') + '">' + esc(it.share === null ? tr('noEffort') : tr('days', { n: num(it.share) })) + '</span></li>';
    }).join('');
    return '<div class="wl-detail"><div class="wl-detail-head"><strong>' + esc(title) + '</strong>' +
      '<button type="button" class="wl-detail-close" aria-label="' + esc(tr('close')) + '">×</button></div><ul>' + rows + '</ul></div>';
  }

  function unmount() {
    if (!state) return;
    if (state.root) state.root.removeEventListener('click', onClick);
    if (state.container) state.container.innerHTML = '';
    state = null;
  }

  root.ProjectsWorkload = { mount: mount, render: render, unmount: unmount };
})(typeof window !== 'undefined' ? window : globalThis);
