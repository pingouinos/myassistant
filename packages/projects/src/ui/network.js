// Vue « Graphe » de projects : les dépendances entre tâches, à la manière du
// Diagramme réseau de MS Project. Écritures : « Tracer un lien » (glisser
// d'un nœud à l'autre) et, avec « Regrouper », glisser une tâche dans le cadre
// d'une autre tâche parente pour l'y ranger ; un lien se modifie ou se retire
// dans la fiche ou le Gantt (D-031, D-035). Contrat avec client.js :
//
//   window.ProjectsNetwork.mount(container, {
//     lang,                  // 'fr' | 'en'
//     canEdit,               // montre « Tracer un lien »
//     onOpen(id, opts)       // ouvre la fiche ; opts.deps : sur ses dépendances (clic sur une flèche)
//     onLink(id, deps)       // écrit la colonne dependencies de id (Promise)
//     onMove(id, parentId)   // range id sous parentId, comme « Déplacer… » (Promise)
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
// - mode « Focus » (bouton bascule, dans la disposition en rangs) : un clic sur une tâche ne montre plus qu'elle, ses
//   précédentes (à gauche) et ses suivantes (à droite) sur une profondeur
//   réglable ; un clic sur une autre tâche recentre, un fil d'Ariane revient en
//   arrière. Il remplace l'ancienne disposition « Libre » (physique de
//   vis-network), illisible sur un projet entier ;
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
  // Regroupement par tâche parente (en pixels, centres des nœuds) : place du titre
  // d'un cadre au-dessus de son contenu, marge par niveau d'emboîtement, demi-taille d'un nœud.
  var GROUP_HEAD = 34;
  var GROUP_PAD = 14;
  // Niveaux de regroupement proposés : l'arbre a 6 niveaux, donc 5 de tâches parentes au plus.
  var MAX_GROUP_DEPTH = 5;
  var NODE_HALF_WIDTH = 105;
  var NODE_HALF_HEIGHT = 36;
  // Mode « Calé sur le temps » : boîtes de largeur fixe, bord gauche au début de la tâche ;
  // écart minimal entre deux tâches d'une même ligne ; échelles proposées (pixels par jour).
  var TIME_NODE_WIDTH = 195;
  var TIME_GAP = 8;
  var TIME_MILESTONE_HALF = 75; // un jalon : losange sur sa date, titre dessous
  var TIME_SCALES = { week: 28, month: 10, quarter: 4 };
  var NEAR_CRITICAL = 5; // marge (jours travaillés) sous laquelle une tâche est « presque critique »

  var STRINGS = {
    fr: {
      fit: 'Ajuster',
      fitTitle: 'Voir tout le graphe',
      openEnds: 'Extrémités ouvertes',
      openEndsTitle: 'Entourer les tâches sans précédente ou sans suivante',
      focusMode: 'Focus',
      focusModeTitle: 'Un clic sur une tâche ne montre plus qu\'elle, ses précédentes et ses suivantes',
      group: 'Regrouper',
      groupTitle: 'Range les tâches de chaque tâche parente dans une bande à son nom. Un clic sur le nom ouvre sa fiche ; glisser une tâche, ou le nom d\'un cadre avec toute sa branche, dans un autre cadre la range sous cette tâche parente',
      groupNone: 'Aucun',
      group1: 'Niveau 1',
      group2: 'Niveaux 1 et 2',
      groupN: 'Niveaux 1 à {n}',
      focusHint: 'Cliquez une tâche pour ne voir qu\'elle et ses dépendances',
      focusDepth: 'Profondeur',
      focusDepthTitle: 'Nombre de liens suivis depuis la tâche centrale, de chaque côté',
      focusAll: 'Toute',
      focusDir: 'Sens',
      focusBoth: 'Précédentes et suivantes',
      focusUp: 'Précédentes',
      focusDown: 'Suivantes',
      focusBack: '← Retour',
      focusBackTitle: 'Revenir à la tâche centrée avant (Échap)',
      focusClear: '✕ Tout le graphe',
      focusClearTitle: 'Quitter le focus et revoir tout le graphe',
      focusOn: 'Centré sur',
      focusNoFilter: 'filtres non appliqués',
      focusNoFilterTitle: 'Autour d\'une tâche, toutes ses précédentes et suivantes sont montrées, filtres ou non',
      moreBefore: '◀ +{n} avant',
      moreAfter: '+{n} après ▶',
      tipFocus: 'Cliquer pour centrer le graphe sur cette tâche',
      tipFocused: 'Tâche centrale : cliquer pour ouvrir la fiche',
      tipMoreBefore: '{n} précédente(s) au-delà de la profondeur choisie',
      tipMoreAfter: '{n} suivante(s) au-delà de la profondeur choisie',
      timeMode: 'Sur les dates',
      timeModeTitle: 'Placer chaque tâche selon ses dates, avec une barre pour sa durée : on voit où les chaînes se resserrent',
      timeScaleTitle: 'Écart entre les dates',
      timeWeek: 'Semaines',
      timeMonth: 'Mois',
      timeQuarter: 'Trimestres',
      today: 'Aujourd\'hui',
      slack: 'marge {n} j',
      tipSlack: 'Marge totale : {n} jour(s) travaillé(s) de retard possible sans décaler la fin du projet',
      legendNear: 'Marge ≤ {n} j',
      months: 'janv.,févr.,mars,avr.,mai,juin,juil.,août,sept.,oct.,nov.,déc.',
      simMode: 'Simuler un retard',
      simModeTitle: 'Choisir une tâche et un retard pour voir tout ce qui glisse, sans rien enregistrer',
      simHint: 'Cliquez la tâche qui prend du retard',
      simDelay: 'Retard de',
      simDaysOn: 'j sur',
      simDaysTitle: 'En jours travaillés du projet ; un nombre négatif simule une avance',
      simMoved: '{count} autre(s) tâche(s) glissent',
      simNone: 'aucune autre tâche ne glisse',
      simEnd: 'Fin du projet : {before} → {after} ({shift})',
      simEndSame: 'fin du projet inchangée ({date})',
      simMilestones: 'Jalons : {list}',
      simMore: '+{n} autre(s)',
      simConflicts: '{count} tâche(s) verrouillée(s) en conflit',
      simBadge: 'simulation, rien n\'est enregistré',
      simClear: '✕ Arrêter',
      simClearTitle: 'Arrêter la simulation et revoir le planning réel (Échap)',
      simShift: '{n} j',
      simUnusable: 'Choisissez une tâche datée pour simuler un retard.',
      tipSim: 'Cliquer pour simuler un retard sur cette tâche',
      tipSimSeed: 'Tâche retardée : cliquer pour ouvrir la fiche',
      tipSimMoved: 'Glisserait de {shift} (fin {before} → {after})',
      tipSimConflict: 'Verrouillée : elle ne bougerait pas et passerait en conflit',
      legendSim: 'Glisse avec le retard',
      simLocked: '⚠ conflit',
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
      linkFailed: 'Le lien n\'a pas été enregistré : {message}',
      tipMove: 'Glisser dans un autre cadre pour la ranger sous cette tâche parente',
      frameTip: 'Cliquer pour ouvrir la fiche · glisser le titre dans un autre cadre pour y ranger toute la branche',
      moving: 'Déplacement de « {task} » sous « {parent} »…',
      moved: '« {task} » est maintenant sous « {parent} ».',
      moveDescendant: 'Impossible de ranger une tâche sous l\'une de ses sous-tâches.',
      moveDepth: '{n} niveaux au plus : ce déplacement en ferait un de trop.',
      moveFailed: 'Le déplacement n\'a pas été enregistré : {message}'
    },
    en: {
      fit: 'Fit',
      fitTitle: 'Show the whole graph',
      openEnds: 'Open ends',
      openEndsTitle: 'Circle tasks with no predecessor or no successor',
      focusMode: 'Focus',
      focusModeTitle: 'Clicking a task shows only it, its predecessors and its successors',
      group: 'Group',
      groupTitle: 'Put the tasks of each parent task in a band with its name. Click the name to open its card; drag a task, or a frame\'s name with its whole branch, into another frame to move it under that parent task',
      groupNone: 'None',
      group1: 'Level 1',
      group2: 'Levels 1 and 2',
      groupN: 'Levels 1 to {n}',
      focusHint: 'Click a task to see only it and its dependencies',
      focusDepth: 'Depth',
      focusDepthTitle: 'Number of links followed from the central task, on each side',
      focusAll: 'All',
      focusDir: 'Direction',
      focusBoth: 'Predecessors and successors',
      focusUp: 'Predecessors',
      focusDown: 'Successors',
      focusBack: '← Back',
      focusBackTitle: 'Go back to the task centred before (Esc)',
      focusClear: '✕ Whole graph',
      focusClearTitle: 'Leave focus and see the whole graph again',
      focusOn: 'Centred on',
      focusNoFilter: 'filters not applied',
      focusNoFilterTitle: 'Around a task, all its predecessors and successors are shown, filters or not',
      moreBefore: '◀ +{n} before',
      moreAfter: '+{n} after ▶',
      tipFocus: 'Click to centre the graph on this task',
      tipFocused: 'Central task: click to open the card',
      tipMoreBefore: '{n} predecessor(s) beyond the chosen depth',
      tipMoreAfter: '{n} successor(s) beyond the chosen depth',
      timeMode: 'On dates',
      timeModeTitle: 'Place each task by its dates, with a bar for its duration: you see where chains get tight',
      timeScaleTitle: 'Spacing between dates',
      timeWeek: 'Weeks',
      timeMonth: 'Months',
      timeQuarter: 'Quarters',
      today: 'Today',
      slack: '{n} d float',
      tipSlack: 'Total float: {n} working day(s) of delay possible without moving the project end',
      legendNear: 'Float ≤ {n} d',
      months: 'Jan,Feb,Mar,Apr,May,Jun,Jul,Aug,Sep,Oct,Nov,Dec',
      simMode: 'Simulate a delay',
      simModeTitle: 'Pick a task and a delay to see everything that slips, without saving anything',
      simHint: 'Click the task that is running late',
      simDelay: 'Delay of',
      simDaysOn: 'd on',
      simDaysTitle: 'In project working days; a negative number simulates an advance',
      simMoved: '{count} other task(s) slip',
      simNone: 'no other task slips',
      simEnd: 'Project end: {before} → {after} ({shift})',
      simEndSame: 'project end unchanged ({date})',
      simMilestones: 'Milestones: {list}',
      simMore: '+{n} more',
      simConflicts: '{count} locked task(s) in conflict',
      simBadge: 'simulation, nothing is saved',
      simClear: '✕ Stop',
      simClearTitle: 'Stop the simulation and see the real plan again (Esc)',
      simShift: '{n} d',
      simUnusable: 'Pick a task with dates to simulate a delay.',
      tipSim: 'Click to simulate a delay on this task',
      tipSimSeed: 'Delayed task: click to open the card',
      tipSimMoved: 'Would slip by {shift} (end {before} → {after})',
      tipSimConflict: 'Locked: it would not move and would be in conflict',
      legendSim: 'Slips with the delay',
      simLocked: '⚠ conflict',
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
      linkFailed: 'The link was not saved: {message}',
      tipMove: 'Drag into another frame to move it under that parent task',
      frameTip: 'Click to open the card · drag the title into another frame to move the whole branch there',
      moving: 'Moving "{task}" under "{parent}"…',
      moved: '"{task}" is now under "{parent}".',
      moveDescendant: 'A task can\'t go under one of its own subtasks.',
      moveDepth: '{n} levels at most: this move would add one too many.',
      moveFailed: 'The move was not saved: {message}'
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
   * par les filtres, null sans filtre ; opts.groupDepth : 0 (défaut), ou nombre de
   * niveaux de tâches parentes dont les feuilles sont regroupées en bandes ;
   * opts.focus : { id, depth, dir } pour ne montrer qu'une feuille, ses précédentes
   * (dir 'up' ou 'both') et ses suivantes (dir 'down' ou 'both') jusqu'à `depth` liens
   * (0 : sans limite). Le filtre `keep` est alors ignoré. Un id qui n'est pas une
   * feuille au planning est ignoré (renvoyé focus: null).
   *
   * Renvoie { nodes, edges, groups, stats } :
   * - nodes : { id, row, rank, x, y, critical, context, noPred, noSucc, loose } ;
   * - edges : { id, from, to, label, critical, viaParent, linkFrom, linkTo, fromParent, toParent }
   *   (linkFrom / linkTo : titres des tâches du lien posé, parentes comprises) ;
   * - groups : cadres des tâches parentes, du plus large au plus imbriqué :
   *   { id, title, depth (1 = niveau 1), color, tasks, x, y, width, height } ;
   * - stats : { tasks, links, noPred, noSucc, loose } sur les tâches montrées ;
   * - focus : l'id centré, ou null. En focus, chaque nœud a aussi focus (la tâche
   *   centrale), moreBefore / moreAfter : ses précédentes / suivantes masquées par
   *   la profondeur (comptées du côté exploré seulement).
   * Les extrémités ouvertes sont jugées sur tous les liens, filtre ou non.
   */
  function buildNetwork(mapped, critical, keep, opts) {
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

    // Focus : la tâche centrale, ses précédentes en remontant et ses suivantes en
    // descendant, `depth` liens au plus (les voisines des voisines ne s'ajoutent pas
    // à contre-sens : on garde deux cônes, lisibles de gauche à droite).
    var focus = opts && opts.focus && isLeaf(opts.focus.id) ? opts.focus : null;
    var up = {};
    var down = {};
    if (focus) {
      var maxDepth = Math.round(Number(focus.depth) || 0) > 0 ? Math.round(Number(focus.depth)) : Infinity;
      var walk = function (next, seen) {
        var frontier = [focus.id];
        seen[focus.id] = 0;
        for (var d = 1; frontier.length && d <= maxDepth; d++) {
          var nextFrontier = [];
          frontier.forEach(function (id) {
            (next[id] || []).forEach(function (n) {
              if (seen[n] !== undefined) return;
              seen[n] = d;
              nextFrontier.push(n);
            });
          });
          frontier = nextFrontier;
        }
      };
      walk(focus.dir === 'down' ? {} : preds, up);
      walk(focus.dir === 'up' ? {} : succs, down);
      keep = null;
    }

    // Tâches montrées : trouvées par le filtre (elles, ou une tâche parente
    // trouvée), puis leurs voisines directes en contexte.
    var shown = {};
    var context = {};
    var matched = function (id) {
      for (var p = id; p && byId[p]; p = byId[p].parent) if (keep[p]) return true;
      return false;
    };
    leaves.forEach(function (r) {
      if (focus ? up[r.id] !== undefined || down[r.id] !== undefined : !keep || matched(r.id)) shown[r.id] = true;
    });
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

    // Calé sur le temps : abscisse = date. Origine au lundi précédant la première date montrée.
    var time = null;
    if (opts && opts.time) {
      var ppd = Number(opts.time.pxPerDay) > 0 ? Number(opts.time.pxPerDay) : TIME_SCALES.month;
      var dayOf = function (iso) { var v = Date.parse(String(iso || '') + 'T00:00:00Z'); return isNaN(v) ? null : Math.round(v / 86400000); };
      var first = null;
      var last = null;
      leaves.forEach(function (r) {
        if (!shown[r.id] || r.unscheduled) return;
        var a = dayOf(r.start);
        var b = r.kind === 'milestone' ? a + 1 : dayOf(r.endExclusive);
        if (a === null || b === null) return;
        if (first === null || a < first) first = a;
        if (last === null || b > last) last = b;
      });
      if (first !== null) {
        first -= ((first + 3) % 7 + 7) % 7; // lundi (le jour 0 est un jeudi)
        time = { ppd: ppd, first: first, span: {} };
        leaves.forEach(function (r) {
          if (!shown[r.id] || r.unscheduled) return;
          var a = dayOf(r.start);
          var b = r.kind === 'milestone' ? a : dayOf(r.endExclusive);
          if (a === null || b === null) return;
          var x1 = (a - first) * ppd;
          var x2 = (b - first) * ppd;
          // Place occupée sur la ligne : la boîte (le jalon centré sur sa date) ou la barre si plus longue.
          time.span[r.id] = r.kind === 'milestone'
            ? { x1: x1, x2: x1, left: x1 - TIME_MILESTONE_HALF, right: x1 + TIME_MILESTONE_HALF + TIME_GAP, x: x1 }
            : { x1: x1, x2: x2, left: x1, right: Math.max(x1 + TIME_NODE_WIDTH + TIME_GAP, x2), x: x1 + TIME_NODE_WIDTH / 2 };
        });
        time.axis = { first: new Date(first * 86400000).toISOString().slice(0, 10), days: last - first, pxPerDay: ppd };
        var td = dayOf(mapped && mapped.today);
        if (td !== null) time.axis.today = (td - first) * ppd;
      }
    }

    var nodes = [];
    var hidden = function (list) { return (list || []).filter(function (n) { return !shown[n]; }).length; };
    var nodeOf = function (id, x, y) {
      var node = {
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
      if (critical && critical.slack && critical.slack[id] !== undefined) node.slack = critical.slack[id];
      if (time && time.span[id]) { node.x1 = time.span[id].x1; node.x2 = time.span[id].x2; }
      if (focus) {
        node.focus = id === focus.id;
        node.moreBefore = up[id] !== undefined ? hidden(preds[id]) : 0;
        node.moreAfter = down[id] !== undefined ? hidden(succs[id]) : 0;
      }
      return node;
    };
    var width = Math.max(LOOSE_COLUMNS, columns.length);

    // Hauteur dans un ensemble de feuilles (tout le graphe, ou une bande) : chaque nœud
    // au plus près de ses précédentes du même ensemble, sans chevaucher le nœud du
    // dessus ; une chaîne simple reste donc sur une seule ligne. Les tâches sans lien
    // suivent en grille. Renvoie le nombre de lignes occupées.
    var placeTimeRows = function (ids, top, looseGap) {
      // Les jalons sur leur(s) propre(s) ligne(s), en haut : ils se lisent comme les dates
      // clés et ne coupent pas les chaînes. Puis les tâches : le chemin critique d'abord
      // (il reste à plat), les autres dans l'ordre des dates. Chacune reprend si possible
      // la ligne d'une précédente (ou d'une suivante déjà placée), sinon la première libre.
      var crit = function (id) { return !!(critical && critical.tasks && critical.tasks[id]); };
      var isMs = function (id) { return byId[id].kind === 'milestone'; };
      var msLanes = [];
      var msLane = {};
      ids.filter(function (id) { return time.span[id] && isMs(id); })
        .sort(function (a, b) { return time.span[a].x - time.span[b].x || order[a] - order[b]; })
        .forEach(function (id) {
          var sp = time.span[id];
          var l = 0;
          while (msLanes[l] !== undefined && msLanes[l] > sp.left) l++;
          msLanes[l] = sp.right;
          msLane[id] = l;
        });
      Object.keys(msLane).forEach(function (id) { nodes.push(nodeOf(id, time.span[id].x, top + msLane[id] * ROW_HEIGHT)); });
      var taskTop = top + msLanes.length * ROW_HEIGHT;
      var dated = ids.filter(function (id) { return time.span[id] && !isMs(id); });
      var undated = ids.filter(function (id) { return !time.span[id]; });
      dated.sort(function (a, b) {
        return (crit(b) ? 1 : 0) - (crit(a) ? 1 : 0) || time.span[a].left - time.span[b].left || order[a] - order[b];
      });
      var busy = []; // par ligne : [ [gauche, droite], … ]
      var lane = {};
      var free = function (l, sp) {
        return !(busy[l] || []).some(function (iv) { return iv[0] < sp.right && sp.left < iv[1]; }); // une barre peut toucher la suivante
      };
      dated.forEach(function (id) {
        var sp = time.span[id];
        var near = (shownPreds[id] || []).slice().sort(function (a, b) {
          return (time.span[b] ? time.span[b].right : 0) - (time.span[a] ? time.span[a].right : 0);
        }).concat(shownSuccs[id] || []);
        var wish = -1;
        near.some(function (n) { if (lane[n] !== undefined && free(lane[n], sp)) { wish = lane[n]; return true; } return false; });
        if (wish < 0) { wish = 0; while (!free(wish, sp)) wish++; }
        lane[id] = wish;
        (busy[wish] = busy[wish] || []).push([sp.left, sp.right]);
      });
      dated.forEach(function (id) { nodes.push(nodeOf(id, time.span[id].x, taskTop + lane[id] * ROW_HEIGHT)); });
      var used = busy.length + msLanes.length;
      var undatedTop = used + (used && undated.length ? looseGap : 0);
      undated.forEach(function (id, k) {
        nodes.push(nodeOf(id, (k % width) * COL_WIDTH, top + (undatedTop + Math.floor(k / width)) * ROW_HEIGHT));
      });
      return undated.length ? undatedTop + Math.ceil(undated.length / width) : used;
    };

    var placeRows = function (ids, top, looseGap) {
      if (time) return placeTimeRows(ids, top, looseGap);
      var inSet = {};
      ids.forEach(function (id) { inSet[id] = true; });
      var level = {};
      var maxLevel = -1;
      columns.forEach(function (col) {
        var floor = -1;
        col.forEach(function (id) {
          if (!inSet[id]) return;
          var ps = (shownPreds[id] || []).filter(function (p) { return level[p] !== undefined; });
          var wish = ps.length ? Math.round(ps.reduce(function (s, p) { return s + level[p]; }, 0) / ps.length) : floor + 1;
          level[id] = Math.max(floor + 1, wish);
          floor = level[id];
          if (floor > maxLevel) maxLevel = floor;
        });
      });
      linked.forEach(function (r) { if (inSet[r.id]) nodes.push(nodeOf(r.id, rank[r.id] * COL_WIDTH, top + level[r.id] * ROW_HEIGHT)); });
      var mineLoose = loose.filter(function (r) { return inSet[r.id]; });
      var looseTop = maxLevel + 1 + (maxLevel >= 0 ? looseGap : 0);
      mineLoose.forEach(function (r, k) {
        nodes.push(nodeOf(r.id, (k % width) * COL_WIDTH, top + (looseTop + Math.floor(k / width)) * ROW_HEIGHT));
      });
      return mineLoose.length ? looseTop + Math.ceil(mineLoose.length / width) : maxLevel + 1;
    };

    var groups = [];
    var groupDepth = Math.max(0, Math.min(MAX_GROUP_DEPTH, Math.round(Number(opts && opts.groupDepth) || 0)));
    var allShown = linked.concat(loose).map(function (r) { return r.id; });
    if (!groupDepth) {
      placeRows(allShown, 0, 1); // une ligne vide avant les tâches sans lien, rangées à part
    } else {
      // Bandes par tâche parente : les feuilles d'un même parent (niveau 1, puis 2…)
      // occupent des lignes qui se suivent, dans l'ordre du Gantt ; les colonnes restent
      // celles des rangs. Les cadres se calculent en pixels, au centre des nœuds.
      var ancestors = {};
      var chainOf = function (id) {
        if (ancestors[id]) return ancestors[id];
        var chain = [];
        for (var p = byId[id] && byId[id].parent; p && byId[p]; p = byId[p].parent) chain.unshift(p);
        ancestors[id] = chain;
        return chain;
      };
      var minOrder = function (ids) { return Math.min.apply(null, ids.map(function (id) { return order[id]; })); };
      var layout = function (ids, d, top) { // renvoie le bas (centre de la dernière ligne)
        if (d >= groupDepth) {
          var used = placeRows(ids, top, 0);
          return top + Math.max(0, used - 1) * ROW_HEIGHT;
        }
        var chunks = {};
        var keys = [];
        ids.forEach(function (id) {
          var key = chainOf(id)[d] || '';
          if (!chunks[key]) { chunks[key] = []; keys.push(key); }
          chunks[key].push(id);
        });
        keys.sort(function (a, b) { return minOrder(chunks[a]) - minOrder(chunks[b]); });
        var cursor = top;
        var bottom = top;
        var prevInner = 0;
        keys.forEach(function (key, i) {
          // Sous la bande précédente, son cadre et ses cadres emboîtés compris.
          if (i) cursor = bottom + ROW_HEIGHT + 2 * GROUP_PAD * (prevInner + 1);
          if (!key) { bottom = layout(chunks[key], groupDepth, cursor); prevInner = 0; return; }
          var group = { id: key, title: byId[key].text, depth: d, color: byId[key].color || '', members: chunks[key], top: cursor };
          var first = groups.push(group);
          bottom = layout(chunks[key], d + 1, cursor + GROUP_HEAD);
          group.bottom = bottom;
          // Marge selon les cadres réellement emboîtés dedans, pas selon le réglage :
          // un lot sans sous-lot garde un cadre serré même en « Niveaux 1 à 5 ».
          group.inner = groups.slice(first).reduce(function (m, x) { return Math.max(m, x.depth - d); }, 0);
          prevInner = group.inner;
        });
        return bottom;
      };
      layout(allShown, 0, 0);
      // Cadres : du premier au dernier nœud, plus une marge par niveau d'emboîtement
      // (un cadre de niveau 1 entoure ceux de niveau 2).
      var lefts = {};
      var rights = {};
      nodes.forEach(function (n) {
        var sp = time && time.span[n.id];
        lefts[n.id] = sp ? sp.left : n.x - NODE_HALF_WIDTH;
        rights[n.id] = sp ? sp.right : n.x + NODE_HALF_WIDTH;
      });
      groups.forEach(function (g) {
        var inner = g.inner + 1; // une marge, plus une par cadre emboîté dedans
        var minX = Math.min.apply(null, g.members.map(function (id) { return lefts[id]; }));
        var maxX = Math.max.apply(null, g.members.map(function (id) { return rights[id]; }));
        var pad = GROUP_PAD * inner;
        var headTop = g.top - NODE_HALF_HEIGHT; // chaque niveau décale son contenu de GROUP_HEAD
        groups[groups.indexOf(g)] = {
          id: g.id,
          title: g.title,
          depth: g.depth + 1,
          color: g.color,
          tasks: g.members.length,
          x: minX - pad,
          y: headTop,
          width: maxX - minX + 2 * pad,
          height: g.bottom + NODE_HALF_HEIGHT + GROUP_PAD * inner - headTop
        };
      });
    }

    var mine = nodes.filter(function (n) { return !n.context; });
    return {
      nodes: nodes,
      edges: shownEdges,
      groups: groups,
      focus: focus ? focus.id : null,
      axis: time ? time.axis : null,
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
   * met donc pas ; un « < » isolé s'affiche tel quel.
   *
   * Le « & » est remplacé par « ＆ » (esperluette pleine chasse) : sur un « & »,
   * vis-network 10.1.2 fait une expression régulière de tout le libellé
   * (MarkupAccumulator.replace(s.text, …)). Si le libellé n'en est pas une valide,
   * par exemple un titre coupé par cut() après une parenthèse ouvrante, le dessin
   * s'arrête sur ce nœud : les nœuds suivants manquent et leurs liens partent
   * dans le vide.
   */
  function escLabel(s) {
    return String(s == null ? '' : s)
      .replace(/<(?=\/?(?:b|i|code)>)/gi, '<\u200b')
      .replace(/&/g, '\uff06');
  }

  function cut(s, n) {
    s = String(s || '');
    return s.length > n ? s.slice(0, n - 1) + '…' : s;
  }

  /** Glissement signé en jours : « +3 j », « −2 j ». */
  function signedDays(n, lang) {
    var v = Math.round(Number(n) || 0);
    return translate(lang, 'simShift', { n: (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) });
  }

  /**
   * Résumé d'une simulation de retard (ProjectsGanttMap.simulateDelay) : les
   * morceaux de texte de la barre, dans l'ordre. `seedId` : la tâche retardée.
   */
  function simSummary(res, seedId, lang) {
    if (!res) return [];
    var others = Object.keys(res.moved).filter(function (id) { return id !== seedId; }).length;
    var out = [others ? translate(lang, 'simMoved', { count: others }) : translate(lang, 'simNone')];
    out.push(res.endShift
      ? translate(lang, 'simEnd', { before: shortDate(res.endBefore), after: shortDate(res.endAfter), shift: signedDays(res.endShift, lang) })
      : translate(lang, 'simEndSame', { date: shortDate(res.endAfter) }));
    var ms = res.milestones.filter(function (m) { return m.id !== seedId && m.shift; });
    if (ms.length) {
      var list = ms.slice(0, 3).map(function (m) { return '« ' + cut(m.title, 40) + ' » ' + signedDays(m.shift, lang) + ' (' + shortDate(m.after) + ')'; });
      if (ms.length > 3) list.push(translate(lang, 'simMore', { n: ms.length - 3 }));
      out.push(translate(lang, 'simMilestones', { list: list.join(', ') }));
    }
    if (res.conflicts.length) out.push(translate(lang, 'simConflicts', { count: res.conflicts.length }));
    return out;
  }

  /** Texte du nœud : titre, dates et durée, responsable et avancement. */
  function nodeLabel(node, lang, showSlack) {
    var r = node.row;
    var lines = [];
    lines.push('<b>' + (r.kind === 'milestone' && !showSlack ? '◆ ' : '') + escLabel(cut(r.text, 60)) + '</b>'); // sur les dates, le jalon est déjà un losange
    if (r.unscheduled) lines.push('<i>' + escLabel(translate(lang, 'undated')) + '</i>');
    else if (r.kind === 'milestone') lines.push(shortDate(r.start));
    else {
      var end = r.endExclusive ? new Date(Date.parse(r.endExclusive + 'T00:00:00Z') - 86400000).toISOString().slice(0, 10) : r.start;
      // Sur les dates, la barre montre la durée et l'avancement : la marge prend leur place.
      lines.push(shortDate(r.start) + ' → ' + shortDate(end) + (showSlack ? '' : ' · ' + translate(lang, 'days', { n: r.days })));
    }
    var who = (r.owners || [])[0] || '';
    var bits = [];
    if (who) bits.push(escLabel(cut(who, showSlack ? 16 : 24)));
    if (r.kind !== 'milestone' && !showSlack) bits.push((Number(r.progress) || 0) + ' %');
    if (showSlack && r.kind !== 'milestone' && !node.critical && node.slack !== undefined && !r.done) bits.push(translate(lang, 'slack', { n: node.slack }));
    if (bits.length) lines.push(bits.join(' · '));
    var more = [];
    if (node.moreBefore) more.push(translate(lang, 'moreBefore', { n: node.moreBefore }));
    if (node.moreAfter) more.push(translate(lang, 'moreAfter', { n: node.moreAfter }));
    if (more.length) lines.push('<i>' + more.join('   ') + '</i>');
    if (node.sim && node.sim.shift) lines.push('<b>⏱ ' + signedDays(node.sim.shift, lang) + '</b>');
    if (node.sim && node.sim.conflict) lines.push('<b>' + translate(lang, 'simLocked') + '</b>');
    return lines.join('\n');
  }

  /** Infobulle (texte brut). focusMode : un clic centre sur la tâche au lieu d'ouvrir sa fiche. */
  function nodeTip(node, lang, movable, focusMode, simMode) {
    var out = [node.row.text];
    if (node.sim && node.sim.shift && !node.sim.seed) {
      out.push(translate(lang, 'tipSimMoved', { shift: signedDays(node.sim.shift, lang), before: shortDate(node.sim.before), after: shortDate(node.sim.after) }));
    }
    if (node.sim && node.sim.conflict) out.push(translate(lang, 'tipSimConflict'));
    if (node.row.kind === 'milestone') out.push(translate(lang, 'milestone'));
    if (node.critical) out.push(translate(lang, 'tipCritical'));
    else if (node.slack !== undefined) out.push(translate(lang, 'tipSlack', { n: node.slack }));
    if (node.noPred) out.push(translate(lang, 'tipNoPred'));
    if (node.noSucc) out.push(translate(lang, 'tipNoSucc'));
    if (node.moreBefore) out.push(translate(lang, 'tipMoreBefore', { n: node.moreBefore }));
    if (node.moreAfter) out.push(translate(lang, 'tipMoreAfter', { n: node.moreAfter }));
    out.push(translate(lang, simMode ? (node.sim && node.sim.seed ? 'tipSimSeed' : 'tipSim') : !focusMode ? 'tipOpen' : node.focus ? 'tipFocused' : 'tipFocus'));
    if (movable) out.push(translate(lang, 'tipMove'));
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

  /** Le cadre le plus imbriqué qui contient le point (repère du graphe), ou null. */
  function frameAt(groups, point) {
    for (var i = (groups || []).length - 1; i >= 0; i--) { // parents avant enfants : le dernier trouvé est le plus imbriqué
      var g = groups[i];
      if (point.x >= g.x && point.x <= g.x + g.width && point.y >= g.y && point.y <= g.y + g.height) return g;
    }
    return null;
  }

  /**
   * Tâche `id` (un nœud, ou la tâche parente d'un cadre) lâchée en `point` avec
   * les cadres `groups` affichés : sous quelle
   * tâche parente la ranger ? null s'il n'y a rien à faire (lâchée hors de tout
   * cadre, ou dans un cadre qui la contient déjà, même plus haut dans l'arbre),
   * { error, parent } si « Déplacer… » le refuserait (ProjectsGanttMap.checkMove),
   * sinon { parent, title }.
   */
  function dropMove(board, groups, id, point) {
    var byId = {};
    ((board && board.tasks) || []).forEach(function (x) { byId[x.id] = x; });
    if (!byId[id]) return null;
    // Un cadre glissé (tâche parente) ne se range ni en lui-même ni dans ses sous-cadres :
    // on vise le cadre sous le pointeur hors de sa branche.
    var inBranch = function (gid) {
      for (var q = gid; q && byId[q]; q = byId[q].parentId) if (q === id) return true;
      return false;
    };
    var g = frameAt((groups || []).filter(function (x) { return !inBranch(x.id); }), point);
    if (!g) return null;
    for (var p = byId[id].parentId; p && byId[p]; p = byId[p].parentId) if (p === g.id) return null;
    var check = root.ProjectsGanttMap.checkMove(board, id, g.id);
    if (!check.ok) return { error: check.reason, parent: g.id };
    return { parent: g.id, title: g.title };
  }

  root.ProjectsNetworkMap = {
    addLink: addLink,
    dropMove: dropMove,
    frameAt: frameAt,
    buildNetwork: buildNetwork,
    criticalFor: criticalFor,
    nodeLabel: nodeLabel,
    nodeTip: nodeTip,
    simSummary: simSummary,
    edgeTip: edgeTip,
    linkLabel: linkLabel,
    translate: translate,
    COL_WIDTH: COL_WIDTH,
    ROW_HEIGHT: ROW_HEIGHT,
    TIME_SCALES: TIME_SCALES,
    TIME_NODE_WIDTH: TIME_NODE_WIDTH,
    NEAR_CRITICAL: NEAR_CRITICAL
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
  var FOCUS_KEY = 'projects.network.focusMode';
  var DEPTH_KEY = 'projects.network.focusDepth';
  var DIR_KEY = 'projects.network.focusDir';
  var FOCUS_DEPTHS = [1, 2, 3, 5, 0]; // 0 : toute la chaîne
  var FOCUS = '#0c66e4';
  var FOCUS_BG = '#deebff';
  var GROUP_KEY = 'projects.network.group';
  var TIME_KEY = 'projects.network.time'; // '' (rangs) | 'week' | 'month' | 'quarter'
  var TIME_ON_KEY = 'projects.network.timeOn';
  var NEAR = '#b38600'; // presque critique (marge faible)
  var NEAR_BG = '#fffae6';
  var TODAY = '#0c66e4';
  var CRITICAL = '#e34948';
  var OPEN_END = '#f5a524';
  var EDGE = '#8590a2';
  var CONTEXT = '#c1c7d0';
  var DROP_OK = '#0c66e4';
  var CRITICAL_BG = '#ffeceb';
  var SIM = '#e56910'; // tâche qui glisse avec le retard simulé
  var SIM_BG = '#fff3eb';
  var SIM_SEED = '#6e5dc6'; // tâche retardée
  var SIM_SEED_BG = '#f3f0ff';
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
          '<button type="button" class="pg-btn pg-btn-text pg-btn-toggle" data-pn-action="focus" aria-pressed="false" title="' + esc(translate(opts.lang, 'focusModeTitle')) + '">◎ ' + esc(translate(opts.lang, 'focusMode')) + '</button>' +
          '<button type="button" class="pg-btn pg-btn-text pg-btn-toggle" data-pn-action="time" aria-pressed="false" title="' + esc(translate(opts.lang, 'timeModeTitle')) + '">📅 ' + esc(translate(opts.lang, 'timeMode')) + '</button>' +
          '<select class="pn-time-scale" data-pn-time hidden title="' + esc(translate(opts.lang, 'timeScaleTitle')) + '">' +
            ['week', 'month', 'quarter'].map(function (k) { return '<option value="' + k + '">' + esc(translate(opts.lang, 'time' + k.charAt(0).toUpperCase() + k.slice(1))) + '</option>'; }).join('') +
          '</select>' +
          '<button type="button" class="pg-btn pg-btn-text pg-btn-toggle" data-pn-action="sim" aria-pressed="false" title="' + esc(translate(opts.lang, 'simModeTitle')) + '">⏱ ' + esc(translate(opts.lang, 'simMode')) + '</button>' +
          '<label class="pg-color-by" data-pn-group-label title="' + esc(translate(opts.lang, 'groupTitle')) + '">' + esc(translate(opts.lang, 'group')) +
            '<select data-pn-group>' +
              groupOptions(opts.lang) +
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
            '<span class="pn-legend-near" hidden><i class="pn-swatch pn-swatch-near"></i>' + esc(translate(opts.lang, 'legendNear', { n: NEAR_CRITICAL })) + '</span>' +
            '<span class="pn-legend-sim" hidden><i class="pn-swatch pn-swatch-sim"></i>' + esc(translate(opts.lang, 'legendSim')) + '</span>' +
            '<span class="pn-legend-context" hidden><i class="pn-swatch pn-swatch-context"></i>' + esc(translate(opts.lang, 'legendContext')) + '</span>' +
          '</span>' +
        '</div>' +
        focusBarHtml(opts.lang) +
        simBarHtml(opts.lang) +
        '<div class="pn-canvas"></div>' +
        '<div class="pn-message" hidden></div>' +
        '<div class="pn-draw-hint" hidden>' + esc(translate(opts.lang, 'drawHint')) + '</div>' +
      '</div>' +
      linkFormHtml(opts.lang);
    state = {
      lang: opts.lang || 'fr',
      onOpen: opts.onOpen || function () {},
      onLink: opts.onLink || null,
      onMove: opts.onMove || null,
      canEdit: !!opts.canEdit && !!opts.onLink,
      canMove: !!opts.canEdit && !!opts.onMove,
      drawing: false,
      dragging: null, // tâche glissée vers un autre cadre
      dropTarget: null, // { group, ok } : cadre sous le pointeur pendant ce glisser
      frameDrag: null, // { group, start, at, moved } : cadre glissé par son titre (repère du graphe)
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
      focusMode: readFlag(FOCUS_KEY), // un clic centre le graphe sur la tâche
      focus: null, // id de la tâche centrée (disposition Focus)
      trail: [], // tâches centrées avant, pour « Retour »
      depth: Number(readSetting(DEPTH_KEY, FOCUS_DEPTHS.map(String), '2')),
      dir: readSetting(DIR_KEY, ['both', 'up', 'down'], 'both'),
      group: readGroup(),
      time: readFlag(TIME_ON_KEY), // calé sur les dates
      timeScale: readSetting(TIME_KEY, ['week', 'month', 'quarter'], 'month'),
      axis: null,
      groups: [],
      sim: { on: false, id: null, days: 5 }, // simulation d'un retard : rien n'est écrit
      simResult: null,
      fitted: false,
      projectCode: ''
    };
    syncOpenEndsButton();
    container.querySelector('.pn-toolbar').addEventListener('click', onToolbar);
    // vis-network ne dit pas où le lien a été lâché : le formulaire s'ouvre sous le pointeur.
    state.canvasEl.addEventListener('pointerup', function (e) { if (state) state.pointer = { x: e.clientX, y: e.clientY }; }, true);
    // Glisser un cadre par son titre : capté avant vis-network, qui sinon déplacerait la vue.
    state.canvasEl.addEventListener('pointerdown', onFramePointerDown, true);
    state.canvasEl.addEventListener('mousedown', function (e) { if (state && state.frameDrag) e.stopPropagation(); }, true);
    state.canvasEl.addEventListener('pointermove', onFrameHover);
    wireLinkForm(container.querySelector('.pn-linkform'));
    document.addEventListener('keydown', onKey);
    var bar = container.querySelector('.pn-focusbar');
    bar.querySelector('[data-pn-depth]').value = String(state.depth);
    bar.querySelector('[data-pn-dir]').value = state.dir;
    bar.addEventListener('change', function (e) {
      if (!state) return;
      if (e.target.matches('[data-pn-depth]')) { state.depth = Number(e.target.value) || 0; writeSetting(DEPTH_KEY, String(state.depth)); }
      else if (e.target.matches('[data-pn-dir]')) { state.dir = e.target.value; writeSetting(DIR_KEY, state.dir); }
      else return;
      state.fitted = false;
      draw();
    });
    bar.addEventListener('click', function (e) {
      if (!state) return;
      if (e.target.closest('[data-pn-focus="back"]')) focusBack();
      else if (e.target.closest('[data-pn-focus="clear"]')) setFocus(null);
      else if (e.target.closest('[data-pn-focus="open"]') && state.focus) state.onOpen(state.focus);
    });
    syncFocusBar();
    var simBar = container.querySelector('.pn-simbar');
    simBar.querySelector('[data-pn-sim-days]').value = String(state.sim.days);
    simBar.addEventListener('input', function (e) {
      if (!state || !e.target.matches('[data-pn-sim-days]')) return;
      var v = Math.round(Number(e.target.value));
      if (!isFinite(v) || e.target.value === '') return;
      state.sim.days = Math.max(-365, Math.min(365, v));
      draw();
    });
    simBar.addEventListener('click', function (e) {
      if (!state) return;
      if (e.target.closest('[data-pn-sim="clear"]')) setSim(false);
      else if (e.target.closest('[data-pn-sim="open"]') && state.sim.id) state.onOpen(state.sim.id);
    });
    syncSimBar();
    var scale = container.querySelector('[data-pn-time]');
    scale.value = state.timeScale;
    scale.addEventListener('change', function () {
      if (!state) return;
      state.timeScale = scale.value;
      writeSetting(TIME_KEY, state.timeScale);
      state.fitted = false;
      draw();
    });
    syncTimeButton();
    var group = container.querySelector('[data-pn-group]');
    group.value = String(state.group);
    group.addEventListener('change', function () {
      if (!state) return;
      state.group = Number(group.value) || 0;
      try { window.localStorage.setItem(GROUP_KEY, String(state.group)); } catch (e) { /* sans importance */ }
      state.fitted = false; // les nœuds changent tous de place : on recadre
      draw();
    });
  }

  function readGroup() {
    var v = 0;
    try { v = Number(window.localStorage.getItem(GROUP_KEY)) || 0; } catch (e) { v = 0; }
    return v >= 0 && v <= MAX_GROUP_DEPTH ? Math.round(v) : 0;
  }

  /** Options du select « Regrouper » : Aucun, Niveau 1, Niveaux 1 et 2, Niveaux 1 à n… */
  function groupOptions(lang) {
    var out = [];
    for (var i = 0; i <= MAX_GROUP_DEPTH; i++) {
      var key = i === 0 ? 'groupNone' : i === 1 ? 'group1' : i === 2 ? 'group2' : 'groupN';
      out.push('<option value="' + i + '">' + esc(translate(lang, key, { n: i })) + '</option>');
    }
    return out.join('');
  }

  function readSetting(key, allowed, fallback) {
    var v = null;
    try { v = window.localStorage.getItem(key); } catch (e) { v = null; }
    return allowed.indexOf(v) >= 0 ? v : fallback;
  }

  function writeSetting(key, value) {
    try { window.localStorage.setItem(key, value); } catch (e) { /* sans importance */ }
  }

  /** Barre de la disposition Focus : tâche centrée, profondeur, sens, retour. */
  function focusBarHtml(lang) {
    var tr = function (key) { return esc(translate(lang, key)); };
    return '<div class="pn-focusbar" hidden>' +
      '<span class="pn-focus-hint">' + tr('focusHint') + '</span>' +
      '<span class="pn-focus-on" hidden>' + tr('focusOn') +
        ' <button type="button" class="pn-focus-title" data-pn-focus="open" title="' + tr('tipOpen') + '"></button>' +
        '<span class="pn-focus-nofilter" hidden title="' + tr('focusNoFilterTitle') + '">' + tr('focusNoFilter') + '</span>' +
      '</span>' +
      '<label class="pg-color-by" title="' + tr('focusDepthTitle') + '">' + tr('focusDepth') +
        '<select data-pn-depth>' +
          FOCUS_DEPTHS.map(function (d) { return '<option value="' + d + '">' + (d ? d : tr('focusAll')) + '</option>'; }).join('') +
        '</select>' +
      '</label>' +
      '<label class="pg-color-by">' + tr('focusDir') +
        '<select data-pn-dir>' +
          '<option value="both">' + tr('focusBoth') + '</option>' +
          '<option value="up">' + tr('focusUp') + '</option>' +
          '<option value="down">' + tr('focusDown') + '</option>' +
        '</select>' +
      '</label>' +
      '<button type="button" class="pg-btn pg-btn-text" data-pn-focus="back" title="' + tr('focusBackTitle') + '">' + tr('focusBack') + '</button>' +
      '<button type="button" class="pg-btn pg-btn-text" data-pn-focus="clear" title="' + tr('focusClearTitle') + '">' + tr('focusClear') + '</button>' +
    '</div>';
  }

  function simBarHtml(lang) {
    var tr = function (key) { return esc(translate(lang, key)); };
    return '<div class="pn-simbar" hidden>' +
      '<span class="pn-sim-hint">' + tr('simHint') + '</span>' +
      '<span class="pn-sim-on" hidden>' + tr('simDelay') +
        ' <input type="number" class="pn-sim-days" data-pn-sim-days step="1" min="-365" max="365" title="' + tr('simDaysTitle') + '"> ' +
        tr('simDaysOn') +
        ' <button type="button" class="pn-focus-title pn-sim-title" data-pn-sim="open" title="' + tr('tipOpen') + '"></button>' +
      '</span>' +
      '<span class="pn-sim-result"></span>' +
      '<span class="pn-sim-badge">' + tr('simBadge') + '</span>' +
      '<button type="button" class="pg-btn pg-btn-text" data-pn-sim="clear" title="' + tr('simClearTitle') + '">' + tr('simClear') + '</button>' +
    '</div>';
  }

  function syncSimBar() {
    var bar = state.container.querySelector('.pn-simbar');
    bar.hidden = !state.sim.on;
    var b = state.container.querySelector('[data-pn-action="sim"]');
    b.classList.toggle('active', state.sim.on);
    b.setAttribute('aria-pressed', state.sim.on ? 'true' : 'false');
    var on = !!state.sim.id;
    bar.querySelector('.pn-sim-hint').hidden = on;
    bar.querySelector('.pn-sim-on').hidden = !on;
    if (on) bar.querySelector('.pn-sim-title').textContent = titleOf(state.sim.id);
    var parts = on ? simSummary(state.simResult, state.sim.id, state.lang) : [];
    var result = bar.querySelector('.pn-sim-result');
    result.textContent = parts.join(' · ');
    result.hidden = !parts.length;
    result.classList.toggle('pn-sim-late', !!(state.simResult && state.simResult.endShift > 0));
  }

  /** Simulation d'un retard : allumée, un clic choisit la tâche retardée ; éteinte, retour au planning réel. */
  function setSim(on) {
    if (!state) return;
    state.sim.on = on;
    if (!on) { state.sim.id = null; state.simResult = null; }
    syncSimBar();
    draw();
  }

  function setSimTask(id) {
    if (!state || id === state.sim.id) return;
    state.sim.id = id;
    if (state.focusMode && id !== state.focus) { setFocus(id); return; } // Focus : on centre aussi la chaîne sur la tâche retardée
    draw();
  }

  function syncFocusBar() {
    var bar = state.container.querySelector('.pn-focusbar');
    bar.hidden = !state.focusMode;
    var b = state.container.querySelector('[data-pn-action="focus"]');
    b.classList.toggle('active', state.focusMode);
    b.setAttribute('aria-pressed', state.focusMode ? 'true' : 'false');
    var on = !!state.focus;
    bar.querySelector('.pn-focus-hint').hidden = on;
    bar.querySelector('.pn-focus-on').hidden = !on;
    bar.querySelector('.pn-focus-nofilter').hidden = !(on && state.keep);
    if (on) bar.querySelector('.pn-focus-title').textContent = titleOf(state.focus);
    bar.querySelector('[data-pn-focus="back"]').hidden = !state.trail.length;
    bar.querySelector('[data-pn-focus="clear"]').hidden = !on;
  }

  /** Centre le graphe sur `id` (null : tout le graphe) ; la tâche d'avant va dans le fil. */
  function setFocus(id, fromTrail) {
    if (!state || id === state.focus) return;
    if (!fromTrail) {
      if (id && state.focus) state.trail.push(state.focus);
      if (!id) state.trail = [];
    }
    state.focus = id || null;
    state.fitted = false;
    syncFocusBar();
    draw();
  }

  /** Mode Focus des Rangs : allumé, un clic centre ; éteint, on revoit tout le graphe. */
  function setFocusMode(on) {
    state.focusMode = on;
    writeFlag(FOCUS_KEY, on);
    if (!on) { state.focus = null; state.trail = []; }
    state.fitted = false;
    syncFocusBar();
    draw();
  }

  function focusBack() {
    if (!state || !state.trail.length) { if (state && state.focus) setFocus(null); return; }
    setFocus(state.trail.pop(), true);
  }

  /** Cadres des tâches parentes, dessinés sous les nœuds (repère du graphe). */
  /**
   * Sur les dates : bandes des mois (une sur deux grisée) et leur nom en haut, traits
   * des lundis quand l'échelle le permet, ligne « Aujourd'hui », puis sous chaque tâche
   * une barre de sa durée (avancement en plein). Dessinés sous les nœuds.
   */
  function drawAxis(ctx) {
    var axis = state && state.axis;
    if (!axis || !state.bars.length) return;
    var ppd = axis.pxPerDay;
    var ys = state.bars.map(function (n) { return n.y; });
    (state.groups || []).forEach(function (g) { ys.push(g.y, g.y + g.height); });
    var top = Math.min.apply(null, ys) - 110;
    var bottom = Math.max.apply(null, ys) + 70;
    var first = Date.parse(axis.first + 'T00:00:00Z');
    var dayX = function (ms) { return Math.round((ms - first) / 86400000) * ppd; };
    var months = t('months').split(',');
    var d0 = new Date(first);
    var cur = Date.UTC(d0.getUTCFullYear(), d0.getUTCMonth(), 1);
    var end = first + (axis.days + 31) * 86400000;
    ctx.save();
    var k = 0;
    while (cur < end) {
      var dt = new Date(cur);
      var next = Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth() + 1, 1);
      var x0 = Math.max(0, dayX(cur));
      var x1 = dayX(next);
      if (k % 2 === 1) { ctx.fillStyle = '#f4f5f7'; ctx.fillRect(x0, top, x1 - x0, bottom - top); }
      ctx.strokeStyle = '#dcdfe4';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x0, top); ctx.lineTo(x0, bottom); ctx.stroke();
      ctx.fillStyle = '#44546f';
      ctx.font = '600 15px ' + FONT;
      ctx.textBaseline = 'middle';
      var label = months[dt.getUTCMonth()] + (ppd < 6 || dt.getUTCMonth() === 0 || k === 0 ? ' ' + dt.getUTCFullYear() : '');
      if (x1 - x0 > 40) ctx.fillText(label, x0 + 8, top + 18);
      cur = next;
      k++;
    }
    if (ppd * 7 >= 50) { // lundis
      ctx.strokeStyle = '#ebecf0';
      ctx.font = '12px ' + FONT;
      ctx.fillStyle = '#8590a2';
      for (var w = 0; w <= axis.days + 7; w += 7) {
        var wx = w * ppd;
        ctx.beginPath(); ctx.moveTo(wx, top + 34); ctx.lineTo(wx, bottom); ctx.stroke();
        ctx.fillText(shortDate(new Date(first + w * 86400000).toISOString().slice(0, 10)), wx + 4, top + 44);
      }
    }
    if (axis.today !== undefined) {
      ctx.strokeStyle = TODAY;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath(); ctx.moveTo(axis.today, top + 52); ctx.lineTo(axis.today, bottom); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = TODAY;
      ctx.font = '600 12px ' + FONT;
      ctx.fillText(t('today'), axis.today + 5, top + 62);
    }
    state.bars.forEach(function (n) {
      if (n.row.kind === 'milestone') return;
      var y = n.y + NODE_HALF_HEIGHT + 2;
      var w = Math.max(3, n.x2 - n.x1);
      var color = n.critical ? CRITICAL : n.near ? NEAR : '#579dff';
      ctx.globalAlpha = n.context || n.row.done ? 0.3 : 0.35;
      ctx.fillStyle = color;
      ctx.fillRect(n.x1, y, w, 7);
      ctx.globalAlpha = n.context || n.row.done ? 0.4 : 0.9;
      ctx.fillRect(n.x1, y, w * Math.min(100, Number(n.row.progress) || 0) / 100, 7);
    });
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function drawGroups(ctx) {
    if (!state || !state.groups.length) return;
    state.groups.forEach(function (g) {
      var drop = state.dropTarget && state.dropTarget.group === g ? state.dropTarget : null;
      var color = drop ? (drop.ok ? DROP_OK : CRITICAL) : /^#[0-9a-f]{6}$/i.test(g.color) ? g.color : EDGE;
      ctx.save();
      ctx.beginPath();
      roundedRect(ctx, g.x, g.y, g.width, g.height, 10);
      ctx.globalAlpha = drop ? 0.14 : g.depth === 1 ? 0.07 : g.depth === 2 ? 0.06 : 0.04; // 5 cadres emboîtés restent clairs
      ctx.fillStyle = color;
      ctx.fill();
      ctx.globalAlpha = drop ? 1 : 0.6;
      ctx.lineWidth = drop ? 2.5 : g.depth === 1 ? 1.5 : 1;
      ctx.setLineDash(drop || g.depth === 1 ? [] : [5, 4]);
      ctx.strokeStyle = color;
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.setLineDash([]);
      ctx.font = (g.depth > 2 ? '500 ' : '600 ') + (g.depth === 1 ? 14 : g.depth === 2 ? 13 : 12) + 'px ' + FONT;
      ctx.fillStyle = '#172b4d';
      ctx.textBaseline = 'middle';
      var text = fitText(ctx, g.title, g.width - 24);
      ctx.fillText(text, g.x + 12, g.y + 17);
      ctx.restore();
    });
    var drag = state.frameDrag;
    if (drag && drag.moved) { // le cadre glissé suit le pointeur, en pointillé
      var g = drag.group;
      var dx = drag.at.x - drag.start.x;
      var dy = drag.at.y - drag.start.y;
      ctx.save();
      ctx.beginPath();
      roundedRect(ctx, g.x + dx, g.y + dy, g.width, g.height, 10);
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = DROP_OK;
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.setLineDash([]);
      ctx.font = '600 14px ' + FONT;
      ctx.fillStyle = DROP_OK;
      ctx.textBaseline = 'middle';
      ctx.fillText(fitText(ctx, g.title, g.width - 24), g.x + dx + 12, g.y + dy + 17);
      ctx.restore();
    }
  }

  /** Cadre à allumer pendant un glisser : bleu s'il accepte la tâche, rouge sinon. */
  function dropTargetFor(id, point) {
    var res = dropMove(state.board, state.groups, id, point);
    var group = res && state.groups.filter(function (g) { return g.id === res.parent; })[0];
    return group ? { group: group, ok: !res.error } : null;
  }

  /** Point du graphe sous un événement souris. */
  function canvasPoint(e) {
    var r = state.canvasEl.getBoundingClientRect();
    return state.network.DOMtoCanvas({ x: e.clientX - r.left, y: e.clientY - r.top });
  }

  /** Main ouverte sur le titre d'un cadre qu'on peut glisser. */
  function onFrameHover(e) {
    if (!state || !state.network || state.frameDrag || !state.groups.length) return;
    var over = movable() && !!groupAt(canvasPoint(e));
    state.canvasEl.classList.toggle('pn-frame-grab', over);
    state.canvasEl.title = over ? t('frameTip') : '';
  }

  /**
   * Titre d'un cadre pressé (pour qui peut ranger) : un clic ouvre la fiche, un
   * glisser emmène la tâche parente et toute sa branche dans le cadre visé.
   */
  function onFramePointerDown(e) {
    if (!state || !state.network || e.button !== 0 || !movable()) return;
    var point = canvasPoint(e);
    var group = groupAt(point);
    if (!group) return;
    e.stopPropagation(); // vis-network ne voit rien : ni déplacement de la vue, ni clic
    e.preventDefault();
    var mine = state;
    mine.frameDrag = { group: group, start: point, at: point, moved: false, x: e.clientX, y: e.clientY };
    var move = function (ev) {
      if (state !== mine || !mine.frameDrag) return;
      var d = mine.frameDrag;
      if (!d.moved && Math.abs(ev.clientX - d.x) + Math.abs(ev.clientY - d.y) < 5) return;
      d.moved = true;
      d.at = canvasPoint(ev);
      mine.dropTarget = dropTargetFor(group.id, d.at);
      mine.network.redraw();
    };
    var up = function (ev) {
      window.removeEventListener('pointermove', move, true);
      window.removeEventListener('pointerup', up, true);
      if (state !== mine || !mine.frameDrag) return;
      var d = mine.frameDrag;
      mine.frameDrag = null;
      mine.dropTarget = null;
      mine.network.redraw();
      if (!d.moved) { mine.onOpen(group.id); return; }
      onDropped(group.id, canvasPoint(ev));
    };
    window.addEventListener('pointermove', move, true);
    window.addEventListener('pointerup', up, true);
  }

  /** Tout le graphe à l'écran, cadres compris (fit de vis-network ne voit que les nœuds). */
  function fitAll() {
    if (!state || !state.network) return;
    state.network.fit({ animation: false });
    if (!state.groups.length && !state.axis) return;
    var box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
    var grow = function (x0, y0, x1, y1) {
      box.x0 = Math.min(box.x0, x0); box.y0 = Math.min(box.y0, y0);
      box.x1 = Math.max(box.x1, x1); box.y1 = Math.max(box.y1, y1);
    };
    state.groups.forEach(function (g) { grow(g.x, g.y, g.x + g.width, g.y + g.height); });
    var positions = state.network.getPositions();
    Object.keys(positions).forEach(function (id) { var p = positions[id]; grow(p.x - 110, p.y - 40, p.x + 110, p.y + 40); });
    // Sur les dates : la ligne des mois au-dessus, les barres qui dépassent à droite.
    if (state.axis) state.bars.forEach(function (n) { grow(n.x1, n.y - 150, Math.max(n.x2, n.x1), n.y + 50); });
    var w = state.canvasEl.clientWidth || 800;
    var h = state.canvasEl.clientHeight || 500;
    var scale = Math.min(1, w / (box.x1 - box.x0 + 40), h / (box.y1 - box.y0 + 40));
    state.network.moveTo({ position: { x: (box.x0 + box.x1) / 2, y: (box.y0 + box.y1) / 2 }, scale: scale, animation: false });
  }

  function roundedRect(ctx, x, y, w, h, r) {
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function fitText(ctx, text, max) {
    if (ctx.measureText(text).width <= max) return text;
    var s = text;
    while (s.length > 1 && ctx.measureText(s + '…').width > max) s = s.slice(0, -1);
    return s + '…';
  }

  /** Le cadre dont le titre est sous le point (repère du graphe), le plus imbriqué d'abord. */
  function groupAt(point) {
    for (var i = state.groups.length - 1; i >= 0; i--) {
      var g = state.groups[i];
      if (point.x >= g.x && point.x <= g.x + g.width && point.y >= g.y && point.y <= g.y + 32) return g;
    }
    return null;
  }

  function onToolbar(e) {
    var btn = e.target.closest('[data-pn-action]');
    if (!btn || !state) return;
    var action = btn.getAttribute('data-pn-action');
    if (action === 'fit' && state.network) fitAll();
    if (action === 'open-ends') {
      state.openEnds = !state.openEnds;
      writeFlag(OPEN_ENDS_KEY, state.openEnds);
      syncOpenEndsButton();
      draw();
    }
    if (action === 'focus') setFocusMode(!state.focusMode);
    if (action === 'sim') setSim(!state.sim.on);
    if (action === 'time') {
      state.time = !state.time;
      writeFlag(TIME_ON_KEY, state.time);
      syncTimeButton();
      state.fitted = false;
      draw();
    }
    if (action === 'export') exportPng();
    if (action === 'draw') setDrawing(!state.drawing);
  }

  function onKey(e) {
    if (e.key !== 'Escape' || !state) return;
    var form = state.container.querySelector('.pn-linkform');
    if (!form.hidden) { form.hidden = true; return; }
    if (state.drawing) { setDrawing(false); return; }
    if (state.sim.on && !isTyping(e.target)) { setSim(false); return; }
    if (state.focusMode && state.focus && !isTyping(e.target)) focusBack();
  }

  function syncTimeButton() {
    var b = state.container.querySelector('[data-pn-action="time"]');
    b.classList.toggle('active', state.time);
    b.setAttribute('aria-pressed', state.time ? 'true' : 'false');
    state.container.querySelector('[data-pn-time]').hidden = !state.time;
  }

  function isTyping(el) {
    return !!el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable);
  }

  /** Mode tracé : glisser d'un nœud vers un autre crée un lien (manipulation de vis-network). */
  function setDrawing(on) {
    if (!state.canEdit) on = false;
    state.drawing = on;
    var b = state.container.querySelector('[data-pn-action="draw"]');
    if (b) { b.classList.toggle('active', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }
    state.container.querySelector('.pn-draw-hint').hidden = !on;
    if (!state.network) return;
    syncDrag();
    if (on) state.network.addEdgeMode();
    else { state.network.disableEditMode(); state.container.querySelector('.pn-linkform').hidden = true; }
  }

  /**
   * Ranger une tâche en la glissant d'un cadre à l'autre : pour qui modifie le
   * projet, en disposition Rangs avec « Regrouper », hors du mode tracé (où
   * glisser trace un lien).
   */
  function movable() {
    return !!state && state.canMove && state.group > 0 && !state.drawing;
  }

  function syncDrag() {
    if (!state || !state.network) return;
    var drag = movable();
    state.network.setOptions({ interaction: { dragNodes: drag }, nodes: { fixed: !drag } });
  }

  /** Tâche lâchée : rangée sous le cadre visé, sinon remise à sa place. */
  function onDropped(id, point) {
    var res = dropMove(state.board, state.groups, id, point);
    if (!res || res.error) {
      if (res) notify(res.error === 'depth' ? t('moveDepth', { n: state.board.maxDepth || 6 }) : t('moveDescendant'));
      draw(); // le nœud revient à sa place
      return;
    }
    var vars = { task: titleOf(id), parent: res.title };
    var mine = state;
    notify(t('moving', vars));
    Promise.resolve()
      .then(function () { return mine.onMove(id, res.parent); })
      .then(function () { if (state === mine) notify(t('moved', vars)); }, function (err) {
        if (state !== mine) return;
        notify(t('moveFailed', { message: (err && err.message) || String(err) }));
        draw();
      });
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
    if (code !== state.projectCode) { state.projectCode = code; state.fitted = false; state.focus = null; state.trail = []; state.sim.id = null; }
    syncFocusBar();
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
    // Simulation : le graphe, ses dates et son chemin critique sont ceux du planning simulé.
    var sim = null;
    if (state.sim.on && state.sim.id) {
      sim = G.simulateDelay(state.board, state.sim.id, state.sim.days);
      if (!sim) { state.sim.id = null; notify(t('simUnusable')); }
    }
    state.simResult = sim;
    var board = sim ? sim.board : state.board;
    var mapped = G.mapBoard(board);
    var focusing = state.focusMode && state.focus;
    var critical = criticalFor(board, focusing ? null : state.keep);
    var net = buildNetwork(mapped, critical, state.keep, {
      groupDepth: state.group,
      focus: focusing ? { id: state.focus, depth: state.depth, dir: state.dir } : null,
      time: state.time ? { pxPerDay: TIME_SCALES[state.timeScale] } : null
    });
    if (focusing && !net.focus) { // tâche supprimée, sortie du planning… : retour à tout le graphe
      state.focus = null;
      state.trail = [];
      syncFocusBar();
      return visData();
    }
    state.groups = net.groups;
    state.axis = net.axis;
    state.bars = net.axis ? net.nodes.filter(function (n) { return n.x1 !== undefined; }) : [];
    var timed = !!net.axis;
    var focusMode = state.focusMode;
    var simMode = state.sim.on;
    var lang = state.lang;
    var conflicts = {};
    if (sim) sim.conflicts.forEach(function (id) { conflicts[id] = true; });
    var nodes = net.nodes.map(function (n) {
      var r = n.row;
      if (sim) {
        var m = sim.moved[n.id];
        var seed = n.id === state.sim.id;
        if (m || seed || conflicts[n.id]) {
          n.sim = { seed: seed, shift: m ? m.shift : 0, before: m ? m.before.end : '', after: m ? m.end : '', conflict: !!conflicts[n.id] };
        }
      }
      var openEnd = state.openEnds && (n.noPred || n.noSucc);
      // Bordure neutre : la couleur du lot (celle du Gantt) se confondait avec le rouge du
      // chemin critique, un seul lot orange suffisait à tout teinter. Le rouge est réservé
      // au chemin critique, l'orange aux extrémités ouvertes. Hors filtre : grisé, mais
      // opaque (un nœud transparent laisse voir les liens qui passent dessous).
      // Sur les dates, les tâches à faible marge ressortent : c'est là que les chaînes se resserrent.
      n.near = timed && !n.critical && !r.done && n.slack !== undefined && n.slack <= NEAR_CRITICAL;
      var border = n.context ? CONTEXT : n.critical ? CRITICAL : openEnd ? OPEN_END : n.near ? NEAR : EDGE;
      var background = n.focus ? FOCUS_BG : n.context ? '#f7f8f9' : n.critical ? CRITICAL_BG : r.done ? '#f1f2f4' : n.near ? NEAR_BG : (r.kind === 'milestone' ? '#fff7d6' : '#ffffff');
      if (n.focus && !n.critical) border = FOCUS;
      var slipped = n.sim && !n.sim.seed && n.sim.shift > 0;
      if (n.sim && n.sim.seed) { border = SIM_SEED; background = SIM_SEED_BG; }
      else if (n.sim && n.sim.conflict) { border = CRITICAL; background = CRITICAL_BG; }
      else if (n.sim && n.sim.shift) { border = n.sim.shift > 0 ? SIM : '#22a06b'; background = n.sim.shift > 0 ? SIM_BG : '#e9f7ef'; }
      return {
        id: n.id,
        x: n.x,
        y: n.y,
        label: nodeLabel(n, lang, timed),
        title: nodeTip(n, lang, movable(), focusMode, simMode),
        shape: r.kind === 'milestone' ? (timed ? 'diamond' : 'ellipse') : 'box',
        size: 11,
        margin: 10,
        widthConstraint: timed && r.kind !== 'milestone' ? { minimum: TIME_NODE_WIDTH, maximum: TIME_NODE_WIDTH } : { minimum: 150, maximum: 190 },
        borderWidth: n.sim && (n.sim.seed || n.sim.conflict) ? 4 : n.focus ? 4 : n.critical || openEnd || slipped ? 3 : n.near ? 2 : 1,
        shapeProperties: { borderRadius: 6, borderDashes: (openEnd && !n.critical && !n.sim) || (n.sim && n.sim.conflict) ? [6, 4] : false },
        color: {
          background: background,
          border: border,
          highlight: { background: '#e9f2ff', border: border },
          hover: { background: '#f7f8f9', border: border }
        },
        font: { multi: 'html', size: 13, face: FONT, color: n.context || r.done ? '#8590a2' : '#172b4d', bold: { color: n.context ? '#8590a2' : n.critical ? '#ae2e24' : slipped ? '#a54800' : n.near ? '#7f5f01' : '#172b4d' } },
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
    state.container.querySelector('.pn-legend-sim').hidden = !state.simResult;
    state.container.querySelector('.pn-legend-near').hidden = !data.nodes.some(function (n) { return n.near; });
    syncSimBar();
    state.container.querySelector('.pn-legend-context').hidden = !data.nodes.some(function (n) { return n.context; });
    if (!data.nodes.length) {
      showMessage(t('empty'));
      if (state.network) state.network.setData({ nodes: [], edges: [] });
      return;
    }
    showMessage('');

    var vis = root.vis;
    if (!state.network) {
      state.network = new vis.Network(state.canvasEl, { nodes: data.nodes, edges: data.edges }, {
        autoResize: true,
        physics: false,
        layout: { hierarchical: false, randomSeed: 1 },
        interaction: { dragNodes: movable(), hover: true, tooltipDelay: 250, zoomView: true, dragView: true, keyboard: false, selectConnectedEdges: true },
        nodes: { fixed: !movable() },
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
      state.network.on('click', function (p) {
        if (!state || state.drawing) return;
        if (p.nodes && p.nodes.length) {
          var id = p.nodes[0];
          // Simulation : un clic choisit la tâche retardée ; sur elle, il ouvre sa fiche.
          if (state.sim.on) {
            if (id !== state.sim.id) setSimTask(id);
            else state.onOpen(id);
            return;
          }
          // Focus : un clic centre sur la tâche ; sur la tâche déjà centrée, il ouvre sa fiche.
          if (state.focusMode && id !== state.focus) setFocus(id);
          else state.onOpen(id);
          return;
        }
        // Clic sur une flèche : la fiche de la tâche qui porte le lien, où il se modifie ou se retire.
        var edge = p.edges && p.edges.length === 1 && state.edgeById[p.edges[0]];
        if (edge) { state.onOpen(edge.linkTarget, { deps: true }); return; }
        // Clic sur le titre d'un cadre : la fiche de la tâche parente.
        var group = p.pointer && groupAt(p.pointer.canvas);
        if (group) state.onOpen(group.id);
      });
      state.network.on('beforeDrawing', function (ctx) { drawAxis(ctx); drawGroups(ctx); });
      // Glisser une tâche d'un cadre à l'autre (Rangs + Regrouper) : le cadre visé
      // s'allume en bleu, ou en rouge si « Déplacer… » le refuserait.
      state.network.on('dragStart', function (p) {
        if (!state) return;
        state.dragging = movable() && p.nodes && p.nodes.length === 1 ? p.nodes[0] : null;
        state.dropTarget = null;
      });
      state.network.on('dragging', function (p) {
        if (!state || !state.dragging || !p.pointer) return;
        state.dropTarget = dropTargetFor(state.dragging, p.pointer.canvas);
      });
      state.network.on('dragEnd', function (p) {
        if (!state || !state.dragging) return;
        var id = state.dragging;
        state.dragging = null;
        state.dropTarget = null;
        if (p.pointer) onDropped(id, p.pointer.canvas);
        else draw();
      });
      state.network.once('afterDrawing', function () { if (state && state.network) fitAll(); });
      state.fitted = true;
      if (state.drawing) state.network.addEdgeMode();
      return;
    }
    // Nouveau rendu (écriture, filtre…) : on garde le cadrage de l'utilisateur.
    var view = { position: state.network.getViewPosition(), scale: state.network.getScale() };
    state.network.setData({ nodes: data.nodes, edges: data.edges });
    if (state.fitted) state.network.moveTo({ position: view.position, scale: view.scale, animation: false });
    else { fitAll(); state.fitted = true; }
    syncDrag(); // « Regrouper » ou le mode tracé ont pu changer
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
