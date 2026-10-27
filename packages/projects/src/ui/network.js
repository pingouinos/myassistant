// Vue « Graphe » de projects : les dépendances entre tâches, à la manière du
// Diagramme réseau de MS Project. Seule écriture : « Tracer un lien » (glisser
// d'un nœud à l'autre) ; un lien se modifie ou se retire dans la fiche ou le
// Gantt (D-031, D-035). Contrat avec client.js :
//
//   window.ProjectsNetwork.mount(container, {
//     lang,                  // 'fr' | 'en'
//     canEdit,               // montre « Tracer un lien »
//     onOpen(id, opts)       // ouvre la fiche ; opts.deps : sur ses dépendances (clic sur une flèche)
//     onLink(id, deps)       // écrit la colonne dependencies de id (Promise)
//   });
//   window.ProjectsNetwork.render(board, keep);  // keep = {id: true} des tâches trouvées par
//                                                //   les filtres, null sans filtre
//   window.ProjectsNetwork.unmount();
//
// Règles :
// - un nœud par tâche « Au planning » sans enfant au planning (une feuille du
//   Gantt) ; les tâches parentes ne sont pas des nœuds, comme dans MS Project
//   par défaut. Un lien posé sur une tâche parente part de ses dernières
//   feuilles (celles sans suivante dans la branche) et arrive sur ses
//   premières ; il est tracé en pointillé ;
// - colonnes de gauche à droite par rang de dépendance (le plus long chemin
//   depuis une tâche sans précédente). Disposition calculée ici, pas par
//   vis-network : elle est stable d'un rendu à l'autre et testée ;
//   un réglage « Disposition : Libre » laisse la physique de vis-network placer
//   les nœuds (en partant des rangs) et permet de les déplacer à la souris ;
// - chemin critique en rouge, calculé par le Gantt (ProjectsGanttMap.computeCriticalPath) ;
// - avec un filtre, les tâches trouvées sont montrées, plus leurs précédentes
//   et suivantes directes en grisé, pour que les chaînes ne paraissent pas cassées ;
// - les tâches sans précédente ou sans suivante (« extrémités ouvertes ») sont
//   comptées : ce sont elles qui faussent le chemin critique.
//
// La bibliothèque de dessin (vis-network, version figée ci-dessous) n'est
// chargée qu'à la première ouverture de la vue, depuis jsDelivr puis unpkg en
// secours, comme DHTMLX pour le Gantt.
//
// La première partie (ProjectsNetworkMap) est pure, pour être testée hors
// navigateur (network-map.test.ts). Ce fichier est inséré tel quel dans la
// page (loader "text" d'esbuild), il n'est pas un module.
(function (root) {
  'use strict';

  // ======================================================================
  // Partie pure : lignes du Gantt -> nœuds et liens du graphe.
  // ======================================================================

  var LINK_TYPES = ['FS', 'SS', 'FF', 'SF']; // même ordre que gantt.js (type DHTMLX '0' … '3')
  var COL_WIDTH = 250;
  var ROW_HEIGHT = 96;
  var LOOSE_COLUMNS = 4; // tâches sans aucun lien : rangées en grille sous le graphe

  var STRINGS = {
    fr: {
      fit: 'Ajuster',
      fitTitle: 'Voir tout le graphe',
      openEnds: 'Extrémités ouvertes',
      openEndsTitle: 'Entourer les tâches sans précédente ou sans suivante',
      layout: 'Disposition',
      layoutTitle: 'Rangs : colonnes dans l\'ordre des dépendances. Libre : les nœuds se placent d\'eux-mêmes et se déplacent à la souris',
      layoutRanks: 'Rangs',
      layoutFree: 'Libre',
      exportPng: 'Image PNG',
      exportTitle: 'Enregistrer le graphe affiché en image PNG',
      stats: '{tasks} tâche(s) · {links} lien(s)',
      critical: '{count} sur le chemin critique',
      noCritical: 'aucune tâche critique montrée',
      noPred: '{count} sans précédente',
      noSucc: '{count} sans suivante',
      loose: '{count} sans lien',
      legendCritical: 'Chemin critique',
      legendParent: 'Lien posé sur une tâche parente',
      legendContext: 'Hors filtre (précédente ou suivante)',
      empty: 'Aucune tâche au planning. Cochez « Au planning » sur des cartes pour les voir ici.',
      loading: 'Chargement du graphe…',
      unavailable: 'Le graphe n\'a pas pu se charger (bibliothèque bloquée ?).',
      undated: 'non datée',
      days: '{n} j',
      milestone: 'Jalon',
      tipNoPred: 'Aucune tâche précédente',
      tipNoSucc: 'Aucune tâche suivante',
      tipCritical: 'Sur le chemin critique',
      tipOpen: 'Cliquer pour ouvrir la fiche',
      tipViaParent: 'Lien posé sur la tâche parente {parents} : il relie ses premières ou dernières sous-tâches.',
      tipViaParents: 'Lien posé entre les tâches parentes {parents} : il relie leurs dernières et premières sous-tâches.',
      tipEdgeOpen: 'Cliquer pour ouvrir ce lien dans la fiche de {task}',
      draw: 'Tracer un lien',
      drawTitle: 'Glisser d\'une tâche vers sa tâche suivante pour les lier. Les liens se modifient ou se retirent dans la fiche (clic sur une flèche)',
      drawHint: 'Glissez d\'une tâche vers sa suivante · Échap pour arrêter',
      linkAdd: 'Ajouter le lien',
      linkDuplicate: 'Ces deux tâches sont déjà liées.',
      linkFailed: 'Le lien n\'a pas été enregistré : {message}'
    },
    en: {
      fit: 'Fit',
      fitTitle: 'Show the whole graph',
      openEnds: 'Open ends',
      openEndsTitle: 'Circle tasks with no predecessor or no successor',
      layout: 'Layout',
      layoutTitle: 'Ranks: columns in dependency order. Free: nodes settle by themselves and can be dragged',
      layoutRanks: 'Ranks',
      layoutFree: 'Free',
      exportPng: 'PNG image',
      exportTitle: 'Save the graph as shown as a PNG image',
      stats: '{tasks} task(s) · {links} link(s)',
      critical: '{count} on the critical path',
      noCritical: 'no critical task shown',
      noPred: '{count} with no predecessor',
      noSucc: '{count} with no successor',
      loose: '{count} with no link',
      legendCritical: 'Critical path',
      legendParent: 'Link set on a parent task',
      legendContext: 'Outside the filter (predecessor or successor)',
      empty: 'No task in the planning. Tick "In planning" on cards to see them here.',
      loading: 'Loading the graph…',
      unavailable: 'The graph could not load (library blocked?).',
      undated: 'no dates',
      days: '{n} d',
      milestone: 'Milestone',
      tipNoPred: 'No predecessor',
      tipNoSucc: 'No successor',
      tipCritical: 'On the critical path',
      tipOpen: 'Click to open the card',
      tipViaParent: 'Link set on the parent task {parents}: it joins its first or last subtasks.',
      tipViaParents: 'Link set between the parent tasks {parents}: it joins their last and first subtasks.',
      tipEdgeOpen: 'Click to open this link in the card of {task}',
      draw: 'Draw a link',
      drawTitle: 'Drag from a task to its successor to link them. Links are changed or removed in the card (click an arrow)',
      drawHint: 'Drag from a task to its successor · Esc to stop',
      linkAdd: 'Add the link',
      linkDuplicate: 'These two tasks are already linked.',
      linkFailed: 'The link was not saved: {message}'
    }
  };

  function translate(lang, key, vars) {
    var s = (STRINGS[lang] || STRINGS.fr)[key] || STRINGS.fr[key] || key;
    Object.keys(vars || {}).forEach(function (k) { s = s.split('{' + k + '}').join(String(vars[k])); });
    return s;
  }

  function linkLabel(type, lag) {
    var t = LINK_TYPES[Number(type)] || 'FS';
    lag = Math.round(Number(lag) || 0);
    if (t === 'FS' && !lag) return '';
    return t + (lag ? (lag > 0 ? '+' : '') + lag : '');
  }

  /**
   * mapped : sortie de ProjectsGanttMap.mapBoard ; critical : sortie de
   * computeCriticalPath (ou null) ; keep : {id: true} des tâches trouvées
   * par les filtres, null sans filtre.
   *
   * Renvoie { nodes, edges, stats } :
   * - nodes : { id, row, rank, x, y, critical, context, noPred, noSucc, loose } ;
   * - edges : { id, from, to, label, critical, viaParent, linkFrom, linkTo, fromParent, toParent }
   *   (linkFrom / linkTo : titres des tâches du lien posé, parentes comprises) ;
   * - stats : { tasks, links, noPred, noSucc, loose } sur les tâches montrées.
   * Les extrémités ouvertes sont jugées sur tous les liens, filtre ou non.
   */
  function buildNetwork(mapped, critical, keep) {
    var rows = (mapped && mapped.rows) || [];
    var links = (mapped && mapped.links) || [];
    var byId = {};
    var kids = {};
    rows.forEach(function (r) {
      byId[r.id] = r;
      if (r.parent) (kids[r.parent] = kids[r.parent] || []).push(r.id);
    });
    var isLeaf = function (id) { return !!byId[id] && !(kids[id] && kids[id].length); };
    var leaves = rows.filter(function (r) { return isLeaf(r.id); });

    var leavesOf = function (id) {
      var out = [];
      var stack = [id];
      var seen = {};
      while (stack.length) {
        var cur = stack.pop();
        if (seen[cur]) continue;
        seen[cur] = true;
        if (isLeaf(cur)) out.push(cur);
        else Array.prototype.push.apply(stack, kids[cur] || []);
      }
      return out;
    };

    // Premières (ou dernières) feuilles d'une branche : celles sans précédente
    // (ou sans suivante) dans la branche elle-même.
    var ends = function (id, hasLink) {
      var all = leavesOf(id);
      var inBranch = {};
      all.forEach(function (x) { inBranch[x] = true; });
      var inside = function (x) {
        return links.some(function (l) {
          return hasLink === 'succ' ? l.source === x && inBranch[l.target] : l.target === x && inBranch[l.source];
        });
      };
      var picked = all.filter(function (x) { return !inside(x); });
      return picked.length ? picked : all; // boucle dans la branche : toutes
    };

    // Liens dépliés jusqu'aux feuilles, sans doublon.
    var edges = [];
    var edgeKey = {};
    links.forEach(function (l) {
      if (!byId[l.source] || !byId[l.target]) return;
      var viaParent = !isLeaf(l.source) || !isLeaf(l.target);
      var froms = isLeaf(l.source) ? [l.source] : ends(l.source, 'succ');
      var tos = isLeaf(l.target) ? [l.target] : ends(l.target, 'pred');
      froms.forEach(function (a) {
        tos.forEach(function (b) {
          if (a === b || edgeKey[a + '>' + b]) return;
          edgeKey[a + '>' + b] = true;
          edges.push({
            id: a + '__' + b,
            from: a,
            to: b,
            label: linkLabel(l.type, l.lag),
            critical: !!(critical && critical.links && critical.links[l.id] && critical.tasks[a] && critical.tasks[b]),
            viaParent: viaParent,
            // Le lien tel qu'il est posé (une tâche parente pour un lien en pointillé) : pour l'infobulle.
            linkFrom: byId[l.source].text,
            linkTo: byId[l.target].text,
            linkTarget: l.target, // la tâche qui porte le lien : sa fiche le montre et le modifie
            fromParent: !isLeaf(l.source),
            toParent: !isLeaf(l.target)
          });
        });
      });
    });

    var preds = {};
    var succs = {};
    edges.forEach(function (e) {
      (preds[e.to] = preds[e.to] || []).push(e.from);
      (succs[e.from] = succs[e.from] || []).push(e.to);
    });

    // Tâches montrées : trouvées par le filtre (elles, ou une tâche parente
    // trouvée), puis leurs voisines directes en contexte.
    var shown = {};
    var context = {};
    var matched = function (id) {
      for (var p = id; p && byId[p]; p = byId[p].parent) if (keep[p]) return true;
      return false;
    };
    leaves.forEach(function (r) { if (!keep || matched(r.id)) shown[r.id] = true; });
    if (keep) {
      Object.keys(shown).forEach(function (id) {
        (preds[id] || []).concat(succs[id] || []).forEach(function (n) {
          if (!shown[n]) context[n] = true;
        });
      });
      Object.keys(context).forEach(function (id) { shown[id] = true; });
    }
    var shownEdges = edges.filter(function (e) {
      // Deux voisines en contexte ne sont pas reliées entre elles : ce lien sort du filtre.
      return shown[e.from] && shown[e.to] && !(context[e.from] && context[e.to]);
    });

    // Rang : plus long chemin depuis une tâche sans précédente (liens montrés).
    var shownPreds = {};
    var shownSuccs = {};
    shownEdges.forEach(function (e) {
      (shownPreds[e.to] = shownPreds[e.to] || []).push(e.from);
      (shownSuccs[e.from] = shownSuccs[e.from] || []).push(e.to);
    });
    var rank = {};
    var onStack = {};
    var rankOf = function (id) {
      if (rank[id] !== undefined) return rank[id];
      if (onStack[id]) return 0; // boucle (le Gantt les refuse) : coupée
      onStack[id] = true;
      var r = 0;
      (shownPreds[id] || []).forEach(function (p) { r = Math.max(r, rankOf(p) + 1); });
      delete onStack[id];
      rank[id] = r;
      return r;
    };

    var order = {};
    leaves.forEach(function (r, i) { order[r.id] = i; }); // ordre du Gantt : les lots restent groupés
    var linked = leaves.filter(function (r) { return shown[r.id] && (shownPreds[r.id] || shownSuccs[r.id]); });
    var loose = leaves.filter(function (r) { return shown[r.id] && !shownPreds[r.id] && !shownSuccs[r.id]; });
    linked.forEach(function (r) { rankOf(r.id); });

    var columns = [];
    linked.forEach(function (r) { (columns[rank[r.id]] = columns[rank[r.id]] || []).push(r.id); });
    for (var c = 0; c < columns.length; c++) if (!columns[c]) columns[c] = [];

    // Ordre dans chaque colonne : moyenne des positions des voisines (barycentre),
    // de gauche à droite puis de droite à gauche, deux fois. À égalité, l'ordre du Gantt.
    var pos = {};
    columns.forEach(function (col) { col.sort(function (a, b) { return order[a] - order[b]; }); });
    var place = function (col) { col.forEach(function (id, i) { pos[id] = i; }); };
    columns.forEach(place);
    var bary = function (id, neighbours) {
      var list = (neighbours[id] || []).filter(function (n) { return pos[n] !== undefined; });
      if (!list.length) return null;
      return list.reduce(function (s, n) { return s + pos[n]; }, 0) / list.length;
    };
    var sweep = function (col, neighbours) {
      var key = {};
      col.forEach(function (id) { var b = bary(id, neighbours); key[id] = b === null ? pos[id] : b; });
      col.sort(function (a, b) { return key[a] - key[b] || order[a] - order[b]; });
      place(col);
    };
    for (var pass = 0; pass < 2; pass++) {
      for (var i = 1; i < columns.length; i++) sweep(columns[i], shownPreds);
      for (var j = columns.length - 2; j >= 0; j--) sweep(columns[j], shownSuccs);
    }

    // Hauteur : chaque nœud au plus près de ses précédentes, sans chevaucher
    // le nœud du dessus ; une chaîne simple reste donc sur une seule ligne.
    var level = {};
    var maxLevel = -1;
    columns.forEach(function (col) {
      var floor = -1;
      col.forEach(function (id) {
        var ps = (shownPreds[id] || []).filter(function (p) { return level[p] !== undefined; });
        var wish = ps.length ? Math.round(ps.reduce(function (s, p) { return s + level[p]; }, 0) / ps.length) : floor + 1;
        level[id] = Math.max(floor + 1, wish);
        floor = level[id];
        if (floor > maxLevel) maxLevel = floor;
      });
    });

    var nodes = [];
    var nodeOf = function (id, x, y) {
      return {
        id: id,
        row: byId[id],
        rank: rank[id] !== undefined ? rank[id] : -1,
        x: x,
        y: y,
        critical: !!(critical && critical.tasks && critical.tasks[id]),
        context: !!context[id],
        noPred: !preds[id],
        noSucc: !succs[id],
        loose: !preds[id] && !succs[id]
      };
    };
    linked.forEach(function (r) { nodes.push(nodeOf(r.id, rank[r.id] * COL_WIDTH, level[r.id] * ROW_HEIGHT)); });
    var looseTop = maxLevel + (linked.length ? 2 : 0);
    var width = Math.max(LOOSE_COLUMNS, columns.length);
    loose.forEach(function (r, k) {
      nodes.push(nodeOf(r.id, (k % width) * COL_WIDTH, (looseTop + Math.floor(k / width)) * ROW_HEIGHT));
    });

    var mine = nodes.filter(function (n) { return !n.context; });
    return {
      nodes: nodes,
      edges: shownEdges,
      stats: {
        tasks: mine.length,
        links: shownEdges.length,
        noPred: mine.filter(function (n) { return n.noPred && !n.loose; }).length,
        noSucc: mine.filter(function (n) { return n.noSucc && !n.loose; }).length,
        loose: mine.filter(function (n) { return n.loose; }).length,
        critical: mine.filter(function (n) { return n.critical; }).length
      }
    };
  }

  function shortDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    return m ? m[3] + '/' + m[2] : '';
  }

  /**
   * Neutralise ce que le mode « html » des libellés de vis-network lirait comme
   * balise (<b>, <i>, <code> et leurs fermetures) : une espace sans largeur après
   * le « < ». Ses entités (&lt;, &amp;) ne sont pas décodées en 10.1.2, on n'en
   * met donc pas ; un « < » ou un « & » isolé s'affiche tel quel.
   */
  function escLabel(s) {
    return String(s == null ? '' : s).replace(/<(?=\/?(?:b|i|code)>)/gi, '<\u200b');
  }

  function cut(s, n) {
    s = String(s || '');
    return s.length > n ? s.slice(0, n - 1) + '…' : s;
  }

  /** Texte du nœud : titre, dates et durée, responsable et avancement. */
  function nodeLabel(node, lang) {
    var r = node.row;
    var lines = [];
    lines.push('<b>' + (r.kind === 'milestone' ? '◆ ' : '') + escLabel(cut(r.text, 60)) + '</b>');
    if (r.unscheduled) lines.push('<i>' + escLabel(translate(lang, 'undated')) + '</i>');
    else if (r.kind === 'milestone') lines.push(shortDate(r.start));
    else {
      var end = r.endExclusive ? new Date(Date.parse(r.endExclusive + 'T00:00:00Z') - 86400000).toISOString().slice(0, 10) : r.start;
      lines.push(shortDate(r.start) + ' → ' + shortDate(end) + ' · ' + translate(lang, 'days', { n: r.days }));
    }
    var who = (r.owners || [])[0] || '';
    var bits = [];
    if (who) bits.push(escLabel(cut(who, 24)));
    if (r.kind !== 'milestone') bits.push((Number(r.progress) || 0) + ' %');
    if (bits.length) lines.push(bits.join(' · '));
    return lines.join('\n');
  }

  /** Infobulle (texte brut). */
  function nodeTip(node, lang) {
    var out = [node.row.text];
    if (node.row.kind === 'milestone') out.push(translate(lang, 'milestone'));
    if (node.critical) out.push(translate(lang, 'tipCritical'));
    if (node.noPred) out.push(translate(lang, 'tipNoPred'));
    if (node.noSucc) out.push(translate(lang, 'tipNoSucc'));
    out.push(translate(lang, 'tipOpen'));
    return out.join('\n');
  }

  /**
   * Infobulle d'un lien (texte brut). Un lien en pointillé n'existe pas tel quel :
   * il vient d'un lien posé sur une tâche parente, qu'on nomme. Un clic ouvre la
   * fiche de la tâche qui porte le lien (la suivante), où il se modifie.
   */
  function edgeTip(edge, lang) {
    var q = function (s) { return '« ' + s + ' »'; };
    var out = [q(edge.linkFrom) + ' → ' + q(edge.linkTo) + (edge.label ? ' · ' + edge.label : '')];
    if (edge.viaParent) {
      var parents = [];
      if (edge.fromParent) parents.push(q(edge.linkFrom));
      if (edge.toParent) parents.push(q(edge.linkTo));
      out.push(translate(lang, parents.length > 1 ? 'tipViaParents' : 'tipViaParent', { parents: parents.join(', ') }));
    }
    out.push(translate(lang, 'tipEdgeOpen', { task: q(edge.linkTo) }));
    return out.join('\n');
  }

  /**
   * Chemin critique calculé comme le Gantt l'affiche : avec un filtre, sur les
   * seules tâches trouvées et leurs ancêtres (ce que montre le Gantt filtré),
   * plus les descendantes d'une tâche parente trouvée, que le graphe montre.
   * Calculé sur tout le projet, une tâche masquée qui finit plus tard prenait le
   * chemin critique pour elle, et le graphe filtré n'en montrait aucun.
   */
  function criticalFor(board, keep) {
    var G = root.ProjectsGanttMap;
    var tasks = (board && board.tasks) || [];
    if (keep) {
      var byId = {};
      tasks.forEach(function (t) { byId[t.id] = t; });
      var shown = {};
      var under = function (id) { // la tâche ou l'un de ses ancêtres est trouvé
        var seen = {};
        for (var p = id; p && byId[p] && !seen[p]; p = byId[p].parentId) { if (keep[p]) return true; seen[p] = true; }
        return false;
      };
      tasks.forEach(function (t) {
        if (!under(t.id)) return;
        var seen = {};
        for (var p = t.id; p && byId[p] && !seen[p]; p = byId[p].parentId) { seen[p] = true; shown[p] = true; }
      });
      board = Object.assign({}, board, { tasks: tasks.filter(function (t) { return shown[t.id]; }) });
    }
    return G.computeCriticalPath(G.mapBoard(board));
  }

  /**
   * Lien tracé dans le graphe de `source` vers `target` : mêmes contrôles que le
   * Gantt (checkLink). Renvoie { error } ('self'|'hidden'|'duplicate'|'family'|'cycle')
   * ou { deps } : la colonne `dependencies` de `target` avec le nouveau lien.
   */
  function addLink(board, source, target, type, lag) {
    var G = root.ProjectsGanttMap;
    var kind = LINK_TYPES.indexOf(type) >= 0 ? type : 'FS';
    var reason = G.checkLink(board, source, target, String(LINK_TYPES.indexOf(kind)));
    if (reason) return { error: reason };
    var task = ((board && board.tasks) || []).filter(function (x) { return x.id === target; })[0];
    var deps = ((task && task.dependencies) || []).map(G.parseDep).filter(Boolean).map(G.formatDep);
    return { deps: deps.concat([G.formatDep({ id: source, type: kind, lag: lag })]) };
  }

  root.ProjectsNetworkMap = {
    addLink: addLink,
    buildNetwork: buildNetwork,
    criticalFor: criticalFor,
    nodeLabel: nodeLabel,
    nodeTip: nodeTip,
    edgeTip: edgeTip,
    linkLabel: linkLabel,
    translate: translate,
    COL_WIDTH: COL_WIDTH,
    ROW_HEIGHT: ROW_HEIGHT
  };

  if (typeof document === 'undefined') return; // hors navigateur (tests) : la partie pure suffit

  // ======================================================================
  // Partie navigateur : vis-network.
  // ======================================================================

  var VIS_VERSION = '10.1.2';
  var VIS_SOURCES = [
    'https://cdn.jsdelivr.net/npm/vis-network@' + VIS_VERSION + '/standalone/umd/vis-network.min.js',
    'https://unpkg.com/vis-network@' + VIS_VERSION + '/standalone/umd/vis-network.min.js'
  ];
  var OPEN_ENDS_KEY = 'projects.network.openEnds';
  var FREE_KEY = 'projects.network.free';
  var CRITICAL = '#e34948';
  var OPEN_END = '#f5a524';
  var EDGE = '#8590a2';
  var CONTEXT = '#c1c7d0';
  var CRITICAL_BG = '#ffeceb';
  var FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'; // celle de la page : un canvas ne connaît pas « inherit »

  var state = null;
  var libPromise = null;

  function loadLib() {
    if (root.vis && root.vis.Network) return Promise.resolve(root.vis);
    if (libPromise) return libPromise;
    libPromise = new Promise(function (resolve, reject) {
      var tryAt = function (i) {
        if (i >= VIS_SOURCES.length) { libPromise = null; reject(new Error('vis-network')); return; }
        var s = document.createElement('script');
        s.src = VIS_SOURCES[i];
        s.onload = function () { if (root.vis && root.vis.Network) resolve(root.vis); else tryAt(i + 1); };
        s.onerror = function () { s.remove(); tryAt(i + 1); };
        document.head.appendChild(s);
      };
      tryAt(0);
    });
    return libPromise;
  }

  function t(key, vars) { return translate(state ? state.lang : 'fr', key, vars); }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function readFlag(key) {
    try { return window.localStorage.getItem(key) === '1'; } catch (e) { return false; }
  }

  function writeFlag(key, on) {
    try { window.localStorage.setItem(key, on ? '1' : '0'); } catch (e) { /* sans importance */ }
  }

  function mount(container, opts) {
    unmount();
    container.innerHTML =
      '<div class="pn-root pg-host">' +
        '<div class="pg-toolbar pn-toolbar">' +
          '<button type="button" class="pg-btn pg-btn-text" data-pn-action="fit" title="' + esc(translate(opts.lang, 'fitTitle')) + '">⤢ ' + esc(translate(opts.lang, 'fit')) + '</button>' +
          '<button type="button" class="pg-btn pg-btn-text pg-btn-toggle" data-pn-action="open-ends" aria-pressed="false" title="' + esc(translate(opts.lang, 'openEndsTitle')) + '">' + esc(translate(opts.lang, 'openEnds')) + '</button>' +
          '<label class="pg-color-by" title="' + esc(translate(opts.lang, 'layoutTitle')) + '">' + esc(translate(opts.lang, 'layout')) +
            '<select data-pn-layout>' +
              '<option value="ranks">' + esc(translate(opts.lang, 'layoutRanks')) + '</option>' +
              '<option value="free">' + esc(translate(opts.lang, 'layoutFree')) + '</option>' +
            '</select>' +
          '</label>' +
          '<button type="button" class="pg-btn pg-btn-text" data-pn-action="export" title="' + esc(translate(opts.lang, 'exportTitle')) + '">⤓ ' + esc(translate(opts.lang, 'exportPng')) + '</button>' +
          (opts.canEdit
            ? '<button type="button" class="pg-btn pg-btn-text pg-btn-toggle" data-pn-action="draw" aria-pressed="false" title="' + esc(translate(opts.lang, 'drawTitle')) + '">✎ ' + esc(translate(opts.lang, 'draw')) + '</button>'
            : '') +
          '<span class="pn-stats"></span>' +
          '<span class="pg-notice pn-notice" role="status" hidden></span>' +
          '<span class="pn-legend">' +
            '<span><i class="pn-swatch pn-swatch-critical"></i>' + esc(translate(opts.lang, 'legendCritical')) + '</span>' +
            '<span><i class="pn-swatch pn-swatch-parent"></i>' + esc(translate(opts.lang, 'legendParent')) + '</span>' +
            '<span class="pn-legend-context" hidden><i class="pn-swatch pn-swatch-context"></i>' + esc(translate(opts.lang, 'legendContext')) + '</span>' +
          '</span>' +
        '</div>' +
        '<div class="pn-canvas"></div>' +
        '<div class="pn-message" hidden></div>' +
        '<div class="pn-draw-hint" hidden>' + esc(translate(opts.lang, 'drawHint')) + '</div>' +
      '</div>' +
      linkFormHtml(opts.lang);
    state = {
      lang: opts.lang || 'fr',
      onOpen: opts.onOpen || function () {},
      onLink: opts.onLink || null,
      canEdit: !!opts.canEdit && !!opts.onLink,
      drawing: false,
      pending: {}, // dependencies écrites, en attente du board rechargé
      pointer: { x: 0, y: 0 },
      noticeTimer: null,
      container: container,
      canvasEl: container.querySelector('.pn-canvas'),
      messageEl: container.querySelector('.pn-message'),
      network: null,
      board: null,
      keep: null,
      keepKey: '',
      openEnds: readFlag(OPEN_ENDS_KEY),
      free: readFlag(FREE_KEY),
      fitted: false,
      projectCode: ''
    };
    syncOpenEndsButton();
    container.querySelector('.pn-toolbar').addEventListener('click', onToolbar);
    // vis-network ne dit pas où le lien a été lâché : le formulaire s'ouvre sous le pointeur.
    state.canvasEl.addEventListener('pointerup', function (e) { if (state) state.pointer = { x: e.clientX, y: e.clientY }; }, true);
    wireLinkForm(container.querySelector('.pn-linkform'));
    document.addEventListener('keydown', onKey);
    var layout = container.querySelector('[data-pn-layout]');
    layout.value = state.free ? 'free' : 'ranks';
    layout.addEventListener('change', function () {
      if (!state) return;
      state.free = layout.value === 'free';
      writeFlag(FREE_KEY, state.free);
      // Physique ou non : options de construction, on repart d'un graphe neuf.
      if (state.network) { state.network.destroy(); state.network = null; }
      state.fitted = false;
      draw();
    });
  }

  function onToolbar(e) {
    var btn = e.target.closest('[data-pn-action]');
    if (!btn || !state) return;
    var action = btn.getAttribute('data-pn-action');
    if (action === 'fit' && state.network) state.network.fit({ animation: false });
    if (action === 'open-ends') {
      state.openEnds = !state.openEnds;
      writeFlag(OPEN_ENDS_KEY, state.openEnds);
      syncOpenEndsButton();
      draw();
    }
    if (action === 'export') exportPng();
    if (action === 'draw') setDrawing(!state.drawing);
  }

  function onKey(e) {
    if (e.key !== 'Escape' || !state) return;
    var form = state.container.querySelector('.pn-linkform');
    if (!form.hidden) { form.hidden = true; return; }
    if (state.drawing) setDrawing(false);
  }

  /** Mode tracé : glisser d'un nœud vers un autre crée un lien (manipulation de vis-network). */
  function setDrawing(on) {
    if (!state.canEdit) on = false;
    state.drawing = on;
    var b = state.container.querySelector('[data-pn-action="draw"]');
    if (b) { b.classList.toggle('active', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }
    state.container.querySelector('.pn-draw-hint').hidden = !on;
    if (!state.network) return;
    if (on) state.network.addEdgeMode();
    else { state.network.disableEditMode(); state.container.querySelector('.pn-linkform').hidden = true; }
  }

  function notify(text) {
    var el = state.container.querySelector('.pn-notice');
    el.textContent = text;
    el.hidden = false;
    clearTimeout(state.noticeTimer);
    state.noticeTimer = setTimeout(function () { if (state) el.hidden = true; }, 5000);
  }

  /** Le board tel qu'il sera une fois les écritures en cours rechargées. */
  function boardWithPending() {
    var pending = state.pending;
    if (!Object.keys(pending).length) return state.board;
    return Object.assign({}, state.board, {
      tasks: state.board.tasks.map(function (x) { return pending[x.id] ? Object.assign({}, x, { dependencies: pending[x.id] }) : x; })
    });
  }

  function titleOf(id) {
    var x = (state.board.tasks || []).filter(function (k) { return k.id === id; })[0];
    return x ? x.title : id;
  }

  /** Lien lâché sur un nœud : contrôles du Gantt, puis type et décalage. */
  function onDrawn(from, to) {
    if (!state || !from || !to || from === to) return;
    var check = addLink(boardWithPending(), from, to, 'FS', 0);
    var G = root.ProjectsGanttMap;
    if (check.error === 'duplicate') return notify(t('linkDuplicate'));
    if (check.error === 'cycle') return notify(G.translate(state.lang, 'linkCycle'));
    if (check.error === 'family') return notify(G.translate(state.lang, 'linkFamily'));
    if (check.error) return;
    var form = state.container.querySelector('.pn-linkform');
    form.setAttribute('data-source', from);
    form.setAttribute('data-target', to);
    form.querySelector('.pg-link-title').textContent = '« ' + titleOf(from) + ' » → « ' + titleOf(to) + ' »';
    form.elements.type.value = 'FS';
    form.elements.lag.value = '0';
    form.hidden = false;
    var x = Math.min(state.pointer.x + 8, window.innerWidth - form.offsetWidth - 8);
    var y = Math.min(state.pointer.y + 8, window.innerHeight - form.offsetHeight - 8);
    form.style.left = Math.max(8, x) + 'px';
    form.style.top = Math.max(8, y) + 'px';
    form.elements.type.focus();
  }

  function linkFormHtml(lang) {
    var g = function (key) { return esc(root.ProjectsGanttMap.translate(lang, key)); };
    return '<form class="pg-linkform pn-linkform" hidden>' +
      '<div class="pg-link-title"></div>' +
      '<label>' + g('linkTypeLabel') + '<select name="type">' +
        LINK_TYPES.map(function (k) { return '<option value="' + k + '">' + g('link' + k) + '</option>'; }).join('') +
      '</select></label>' +
      '<label>' + g('linkLag') + '<input type="number" name="lag" step="1"></label>' +
      '<p class="pg-export-hint">' + g('linkLagHint') + '</p>' +
      '<div class="pg-export-actions">' +
        '<span class="pg-spacer"></span>' +
        '<button type="button" class="pg-btn pg-btn-text" data-pn-form="cancel">' + g('linkCancel') + '</button>' +
        '<button type="submit" class="pg-btn pg-btn-text pg-btn-primary">' + esc(translate(lang, 'linkAdd')) + '</button>' +
      '</div>' +
    '</form>';
  }

  function wireLinkForm(form) {
    form.addEventListener('click', function (e) {
      if (e.target.closest('[data-pn-form="cancel"]')) form.hidden = true;
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!state) return;
      form.hidden = true;
      var source = form.getAttribute('data-source');
      var target = form.getAttribute('data-target');
      var res = addLink(boardWithPending(), source, target, form.elements.type.value, Math.round(Number(form.elements.lag.value) || 0));
      if (!res.deps) return;
      var mine = state;
      mine.pending[target] = res.deps;
      Promise.resolve()
        .then(function () { return mine.onLink(target, res.deps); })
        .catch(function (err) {
          if (state !== mine) return;
          delete mine.pending[target];
          notify(t('linkFailed', { message: (err && err.message) || String(err) }));
        });
    });
  }

  function syncOpenEndsButton() {
    var b = state.container.querySelector('[data-pn-action="open-ends"]');
    b.classList.toggle('active', state.openEnds);
    b.setAttribute('aria-pressed', state.openEnds ? 'true' : 'false');
  }

  function showMessage(text) {
    state.messageEl.textContent = text || '';
    state.messageEl.hidden = !text;
  }

  function render(board, keep) {
    if (!state) return;
    state.board = board;
    state.pending = {}; // le board rechargé contient les liens écrits
    state.keep = keep || null;
    var keepKey = keep ? Object.keys(keep).sort().join(',') : '';
    if (keepKey !== state.keepKey) { state.keepKey = keepKey; state.fitted = false; } // nouveau filtre : on recadre
    var code = board && board.project ? board.project.code : '';
    if (code !== state.projectCode) { state.projectCode = code; state.fitted = false; }
    if (!(root.vis && root.vis.Network)) {
      showMessage(t('loading'));
      var mine = state;
      loadLib().then(function () { if (state === mine) draw(); }, function () { if (state === mine) showMessage(t('unavailable')); });
      return;
    }
    draw();
  }

  function visData() {
    var G = root.ProjectsGanttMap;
    var mapped = G.mapBoard(state.board);
    var critical = criticalFor(state.board, state.keep);
    var net = buildNetwork(mapped, critical, state.keep);
    var lang = state.lang;
    var nodes = net.nodes.map(function (n) {
      var r = n.row;
      var openEnd = state.openEnds && (n.noPred || n.noSucc);
      // Bordure neutre : la couleur du lot (celle du Gantt) se confondait avec le rouge du
      // chemin critique, un seul lot orange suffisait à tout teinter. Le rouge est réservé
      // au chemin critique, l'orange aux extrémités ouvertes. Hors filtre : grisé, mais
      // opaque (un nœud transparent laisse voir les liens qui passent dessous).
      var border = n.context ? CONTEXT : n.critical ? CRITICAL : openEnd ? OPEN_END : EDGE;
      var background = n.context ? '#f7f8f9' : n.critical ? CRITICAL_BG : r.done ? '#f1f2f4' : (r.kind === 'milestone' ? '#fff7d6' : '#ffffff');
      return {
        id: n.id,
        x: n.x,
        y: n.y,
        label: nodeLabel(n, lang),
        title: nodeTip(n, lang),
        shape: r.kind === 'milestone' ? 'ellipse' : 'box',
        margin: 10,
        widthConstraint: { minimum: 150, maximum: 190 },
        borderWidth: n.critical || openEnd ? 3 : 1,
        shapeProperties: { borderRadius: 6, borderDashes: openEnd && !n.critical ? [6, 4] : false },
        color: {
          background: background,
          border: border,
          highlight: { background: '#e9f2ff', border: border },
          hover: { background: '#f7f8f9', border: border }
        },
        font: { multi: 'html', size: 13, face: FONT, color: n.context || r.done ? '#8590a2' : '#172b4d', bold: { color: n.context ? '#8590a2' : n.critical ? '#ae2e24' : '#172b4d' } },
        context: n.context
      };
    });
    var edges = net.edges.map(function (e) {
      return {
        id: e.id,
        from: e.from,
        to: e.to,
        label: e.label || undefined,
        title: edgeTip(e, lang),
        arrows: { to: { enabled: true, scaleFactor: 0.6 } },
        dashes: e.viaParent,
        width: e.critical ? 2.5 : 1.2,
        color: { color: e.critical ? CRITICAL : EDGE, highlight: e.critical ? CRITICAL : '#0c66e4', hover: e.critical ? CRITICAL : '#44546f', inherit: false },
        font: { size: 11, face: FONT, color: '#44546f', strokeWidth: 0, background: '#ffffff', align: 'horizontal' },
        smooth: { enabled: true, type: 'cubicBezier', forceDirection: 'horizontal', roundness: 0.45 }
      };
    });
    return { net: net, nodes: nodes, edges: edges };
  }

  function draw() {
    if (!state || !state.board || !(root.vis && root.vis.Network)) return;
    var data = visData();
    state.edgeById = {};
    data.net.edges.forEach(function (e) { state.edgeById[e.id] = e; });
    var stats = data.net.stats;
    var parts = [t('stats', { tasks: stats.tasks, links: stats.links })];
    parts.push(stats.critical ? t('critical', { count: stats.critical }) : t('noCritical'));
    if (stats.noPred) parts.push(t('noPred', { count: stats.noPred }));
    if (stats.noSucc) parts.push(t('noSucc', { count: stats.noSucc }));
    if (stats.loose) parts.push(t('loose', { count: stats.loose }));
    state.container.querySelector('.pn-stats').textContent = parts.join(' · ');
    state.container.querySelector('.pn-legend-context').hidden = !data.nodes.some(function (n) { return n.context; });
    if (!data.nodes.length) {
      showMessage(t('empty'));
      if (state.network) state.network.setData({ nodes: [], edges: [] });
      return;
    }
    showMessage('');

    var vis = root.vis;
    var free = state.free;
    if (free) {
      // Libre : les rangs servent de point de départ, la physique de vis-network fait le reste ;
      // un nœud déjà placé (à la main ou par la physique) garde sa place d'un rendu à l'autre.
      var placed = state.network ? state.network.getPositions() : {};
      data.edges.forEach(function (e) { e.smooth = { enabled: true, type: 'continuous', roundness: 0.4 }; });
      data.nodes.forEach(function (n) { if (placed[n.id]) { n.x = placed[n.id].x; n.y = placed[n.id].y; } });
    }
    if (!state.network) {
      state.network = new vis.Network(state.canvasEl, { nodes: data.nodes, edges: data.edges }, {
        autoResize: true,
        physics: free
          ? { enabled: true, solver: 'forceAtlas2Based', forceAtlas2Based: { gravitationalConstant: -80, springLength: 180, avoidOverlap: 1 }, stabilization: { iterations: 300 } }
          : false,
        layout: { hierarchical: false, randomSeed: 1 },
        interaction: { dragNodes: free, hover: true, tooltipDelay: 250, zoomView: true, dragView: true, keyboard: false, selectConnectedEdges: true },
        nodes: { fixed: !free },
        edges: { selectionWidth: 1 },
        // Pas de barre d'outils vis : le bouton « Tracer un lien » active addEdgeMode.
        manipulation: {
          enabled: false,
          addEdge: function (data, callback) {
            callback(null); // le lien n'apparaît qu'une fois écrit et le board rechargé
            var from = data.from;
            var to = data.to;
            if (state && state.drawing && state.network) state.network.addEdgeMode(); // on enchaîne les tracés
            onDrawn(from, to);
          }
        }
      });
      if (free) state.network.once('stabilizationIterationsDone', function () { if (state && state.network) state.network.fit({ animation: false }); });
      state.network.on('click', function (p) {
        if (!state || state.drawing) return;
        if (p.nodes && p.nodes.length) { state.onOpen(p.nodes[0]); return; }
        // Clic sur une flèche : la fiche de la tâche qui porte le lien, où il se modifie ou se retire.
        var edge = p.edges && p.edges.length === 1 && state.edgeById[p.edges[0]];
        if (edge) state.onOpen(edge.linkTarget, { deps: true });
      });
      state.network.once('afterDrawing', function () { if (state && state.network) state.network.fit({ animation: false }); });
      state.fitted = true;
      if (state.drawing) state.network.addEdgeMode();
      return;
    }
    // Nouveau rendu (écriture, filtre…) : on garde le cadrage de l'utilisateur.
    var view = { position: state.network.getViewPosition(), scale: state.network.getScale() };
    state.network.setData({ nodes: data.nodes, edges: data.edges });
    if (state.fitted) state.network.moveTo({ position: view.position, scale: view.scale, animation: false });
    else { state.network.fit({ animation: false }); state.fitted = true; }
    if (state.drawing) state.network.addEdgeMode(); // setData sort du mode tracé
  }

  /** Le graphe tel qu'affiché, sur fond blanc (le canvas de vis-network est transparent). */
  function exportPng() {
    var src = state && state.canvasEl.querySelector('canvas');
    if (!src) return;
    var out = document.createElement('canvas');
    out.width = src.width;
    out.height = src.height;
    var ctx = out.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(src, 0, 0);
    var name = (state.projectCode ? state.projectCode + '_' : '') + 'graphe.png';
    out.toBlob(function (blob) {
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    }, 'image/png');
  }

  function unmount() {
    if (!state) return;
    document.removeEventListener('keydown', onKey);
    clearTimeout(state.noticeTimer);
    if (state.network) state.network.destroy();
    state.container.innerHTML = '';
    state = null;
  }

  root.ProjectsNetwork = { mount: mount, render: render, unmount: unmount };
})(typeof window !== 'undefined' ? window : globalThis);
