import { describe, expect, it } from 'vitest';
// Comme gantt.js, network.js n'est pas un module : il expose sa partie pure sur
// l'objet global. Il s'appuie sur la sortie de mapBoard / computeCriticalPath.
import './gantt.js';
import './network.js';

interface Node { id: string; rank: number; x: number; y: number; critical: boolean; context: boolean; noPred: boolean; noSucc: boolean; loose: boolean; focus?: boolean; moreBefore?: number; moreAfter?: number; row: { kind: string } }
interface Edge { id: string; from: string; to: string; label: string; critical: boolean; viaParent: boolean; linkFrom: string; linkTo: string; linkTarget: string; fromParent: boolean; toParent: boolean }
interface Group { id: string; title: string; depth: number; tasks: number; x: number; y: number; width: number; height: number }
interface Net { nodes: Node[]; edges: Edge[]; groups: Group[]; focus: string | null; stats: { tasks: number; links: number; noPred: number; noSucc: number; loose: number; critical: number } }
interface NetworkMap {
  buildNetwork(mapped: unknown, critical: unknown, keep: Record<string, boolean> | null, opts?: { groupDepth?: number; focus?: { id: string; depth: number; dir: string } | null }): Net;
  addLink(board: unknown, source: string, target: string, type: string, lag: number): { error?: string; deps?: string[] };
  dropMove(board: unknown, groups: Group[], id: string, point: { x: number; y: number }): { error?: string; parent?: string; title?: string } | null;
  frameAt(groups: Group[], point: { x: number; y: number }): Group | null;
  criticalFor(board: unknown, keep: Record<string, boolean> | null): unknown;
  nodeLabel(node: Node, lang: string): string;
  linkLabel(type: string, lag?: number): string;
  edgeTip(edge: Edge, lang: string): string;
  COL_WIDTH: number;
  ROW_HEIGHT: number;
}
interface GanttMap {
  mapBoard(board: unknown): unknown;
  computeCriticalPath(mapped: unknown): unknown;
}

const N = (globalThis as unknown as { ProjectsNetworkMap: NetworkMap }).ProjectsNetworkMap;
const G = (globalThis as unknown as { ProjectsGanttMap: GanttMap }).ProjectsGanttMap;

function task(id: string, parentId = '', extra: Record<string, unknown> = {}) {
  return { id, parentId, title: id, state: 'Not started', inPlanning: true, start: '', end: '', progress: 0, order: 0, dependencies: [] as string[], milestone: false, owners: [], ...extra };
}

function net(tasks: unknown[], keep: Record<string, boolean> | null = null): Net {
  const mapped = G.mapBoard({ today: '2026-10-26', maxDepth: 4, tasks, rollups: {} });
  return N.buildNetwork(mapped, G.computeCriticalPath(mapped), keep);
}

const byId = (n: Net) => Object.fromEntries(n.nodes.map(x => [x.id, x]));

describe('buildNetwork', () => {
  // A → B → D (critique) ; A → C → D avec du jeu ; Z sans lien ; L parent de A et B.
  const tasks = () => [
    task('L', '', { order: 0 }),
    task('A', 'L', { order: 0, start: '2026-11-02', end: '2026-11-04' }),
    task('B', 'L', { order: 1, start: '2026-11-05', end: '2026-11-10', dependencies: ['A'] }),
    task('C', '', { order: 1, start: '2026-11-05', end: '2026-11-05', dependencies: ['A'] }),
    task('D', '', { order: 2, start: '2026-11-11', end: '2026-11-11', milestone: true, dependencies: ['B', 'C:SS+2'] }),
    task('Z', '', { order: 3, start: '2026-11-02', end: '2026-11-03' })
  ];

  it('one node per leaf, ranked left to right by longest path', () => {
    const n = net(tasks());
    const nodes = byId(n);
    expect(Object.keys(nodes).sort()).toEqual(['A', 'B', 'C', 'D', 'Z']); // pas le parent L
    expect([nodes.A.rank, nodes.B.rank, nodes.C.rank, nodes.D.rank]).toEqual([0, 1, 1, 2]);
    expect(nodes.D.x).toBe(2 * N.COL_WIDTH);
    expect(nodes.D.row.kind).toBe('milestone');
  });

  it('keeps a simple chain on one row and does not stack two nodes', () => {
    const nodes = byId(net(tasks()));
    expect(nodes.B.y).toBe(nodes.A.y);
    expect(nodes.C.y).not.toBe(nodes.B.y);
    const seen = new Set(Object.values(nodes).map(x => x.x + ':' + x.y));
    expect(seen.size).toBe(5);
  });

  it('labels only links that are not plain FS+0, and marks the critical path', () => {
    const n = net(tasks());
    const edge = (a: string, b: string) => n.edges.find(e => e.from === a && e.to === b)!;
    expect(edge('A', 'B').label).toBe('');
    expect(edge('C', 'D').label).toBe('SS+2');
    expect(edge('A', 'B').critical).toBe(true);
    expect(edge('B', 'D').critical).toBe(true);
    expect(edge('A', 'C').critical).toBe(false);
    const nodes = byId(n);
    expect(nodes.B.critical).toBe(true);
    expect(nodes.C.critical).toBe(false);
  });

  it('counts open ends and puts unlinked tasks apart, below the graph', () => {
    const n = net(tasks());
    const nodes = byId(n);
    expect(nodes.A.noPred).toBe(true);
    expect(nodes.D.noSucc).toBe(true);
    expect(nodes.Z.loose).toBe(true);
    expect(n.stats).toEqual({ tasks: 5, links: 4, noPred: 1, noSucc: 1, loose: 1, critical: 3 });
    const bottom = Math.max(...['A', 'B', 'C', 'D'].map(id => nodes[id].y));
    expect(nodes.Z.y).toBeGreaterThan(bottom);
  });

  it('a task ending after the whole chain takes the critical path alone, as in MS Project', () => {
    // Z (sans lien) finit après D : la fin du projet est Z, la chaîne A → B → D a du jeu.
    const late = tasks().map(t => (t.id === 'Z' ? { ...t, end: '2026-12-31' } : t));
    const nodes = byId(net(late));
    expect(nodes.Z.critical).toBe(true);
    expect(['A', 'B', 'C', 'D'].filter(id => nodes[id].critical)).toEqual([]);
  });

  it('with a filter, computes the critical path on the filtered tasks, like the Gantt', () => {
    // Z masqué par le filtre finit le dernier : sur tout le projet il prendrait le chemin critique seul.
    const board = { today: '2026-10-26', maxDepth: 4, rollups: {}, tasks: tasks().map(t => (t.id === 'Z' ? { ...t, end: '2026-12-31' } : t)) };
    const keep = { L: true, C: true, D: true };
    const mapped = G.mapBoard(board);
    const nodes = byId(N.buildNetwork(mapped, N.criticalFor(board, keep), keep));
    expect(nodes.Z).toBeUndefined();
    expect(['A', 'B', 'D'].every(id => nodes[id].critical)).toBe(true);
    expect(nodes.C.critical).toBe(false);
    // Sans filtre, même calcul que le Gantt non filtré.
    const all = byId(N.buildNetwork(mapped, N.criticalFor(board, null), null));
    expect(all.Z.critical).toBe(true);
    expect(all.B.critical).toBe(false);
  });

  it('a link set on a parent leaves from its last leaves and lands on its first ones, dashed', () => {
    const n = net([
      task('L', '', { order: 0 }),
      task('A', 'L', { order: 0, start: '2026-11-02', end: '2026-11-03' }),
      task('B', 'L', { order: 1, start: '2026-11-04', end: '2026-11-05', dependencies: ['A'] }),
      task('M', '', { order: 1 }),
      task('X', 'M', { order: 0, start: '2026-11-06', end: '2026-11-06' }),
      task('Y', 'M', { order: 1, start: '2026-11-09', end: '2026-11-09', dependencies: ['X'] }),
      task('Q', '', { order: 2, start: '2026-11-06', end: '2026-11-06', dependencies: ['L'] })
    ].map(t => (t.id === 'M' ? { ...t, dependencies: ['L'] } : t)));
    const pairs = n.edges.map(e => e.from + '>' + e.to + (e.viaParent ? '*' : '')).sort();
    expect(pairs).toEqual(['A>B', 'B>Q*', 'B>X*', 'X>Y']);
    // L'infobulle nomme la tâche parente ; un clic ouvre la fiche de la tâche qui porte le lien.
    const bq = n.edges.find(e => e.from === 'B' && e.to === 'Q')!;
    expect(N.edgeTip(bq, 'fr')).toBe('« L » → « Q »\nLien posé sur la tâche parente « L » : il relie ses premières ou dernières sous-tâches.\nCliquer pour ouvrir ce lien dans la fiche de « Q »');
    expect(bq.linkTarget).toBe('Q');
    expect(n.edges.find(e => e.from === 'B' && e.to === 'X')!.linkTarget).toBe('M'); // posé sur le parent M
    expect(N.edgeTip(n.edges.find(e => e.id === 'A__B')!, 'fr')).toBe('« A » → « B »\nCliquer pour ouvrir ce lien dans la fiche de « B »');
  });

  it('with a filter, shows the matches plus their direct neighbours greyed', () => {
    const n = net(tasks(), { C: true });
    const nodes = byId(n);
    expect(Object.keys(nodes).sort()).toEqual(['A', 'C', 'D']);
    expect(nodes.C.context).toBe(false);
    expect(nodes.A.context).toBe(true);
    expect(nodes.D.context).toBe(true);
    expect(n.stats.tasks).toBe(1);
    // A → B → D ne passe pas par C : pas de lien A → D inventé.
    expect(n.edges.map(e => e.id).sort()).toEqual(['A__C', 'C__D']);
  });

  it('a filter on a parent shows all its leaves', () => {
    const nodes = byId(net(tasks(), { L: true }));
    expect(nodes.A.context).toBe(false);
    expect(nodes.B.context).toBe(false);
    expect(nodes.C.context).toBe(true);
  });

  it('ignores tasks outside the planning and survives an empty board', () => {
    const n = net([task('A', '', { start: '2026-11-02', end: '2026-11-02' }), task('K', '', { inPlanning: false, dependencies: ['A'] })]);
    expect(n.nodes.map(x => x.id)).toEqual(['A']);
    expect(net([]).nodes).toEqual([]);
  });
});

describe('labels', () => {
  it('escapes what the html label mode would read as markup', () => {
    const n = net([task('A', '', { title: 'R&D <b>x</b> <urgent>', start: '2026-11-02', end: '2026-11-04', progress: 40, owners: [{ name: 'Ana', email: 'a@x' }] })]);
    const label = N.nodeLabel(n.nodes[0], 'fr');
    expect(label).toBe('<b>R\uff06D <\u200bb>x<\u200b/b> <urgent></b>\n02/11 → 04/11 · 3 j\nAna · 40 %');
  });

  it('leaves no "&" for vis-network, which turns the whole label into a regexp on one', () => {
    // Titre réel : coupé à 60 caractères, sa parenthèse reste ouverte -> RegExp invalide.
    const title = 'VCB: Reassign the right validities (inverted between P&W and the other suppliers)';
    const n = net([task('A', '', { title, start: '2026-11-02', end: '2026-11-04', owners: [{ name: 'R&D team', email: 'a@x' }] })]);
    const label = N.nodeLabel(n.nodes[0], 'fr');
    expect(label).not.toContain('&');
    expect(label).toContain('P\uff06W');
  });

  it('formats link types and lags', () => {
    expect(N.linkLabel('0')).toBe('');
    expect(N.linkLabel('0', -1)).toBe('FS-1');
    expect(N.linkLabel('3', 0)).toBe('SF');
  });
});

describe('addLink', () => {
  const board = () => ({
    today: '2026-10-26', maxDepth: 4, rollups: {}, tasks: [
      task('L', '', { order: 0 }),
      task('A', 'L', { order: 0, start: '2026-11-02', end: '2026-11-03' }),
      task('B', 'L', { order: 1, start: '2026-11-04', end: '2026-11-05', dependencies: ['A'] }),
      task('C', '', { order: 1, start: '2026-11-06', end: '2026-11-06', dependencies: ['B:SS+1'] }),
      task('K', '', { order: 2, inPlanning: false })
    ]
  });

  it('appends the new link to the successor, keeping its other links', () => {
    expect(N.addLink(board(), 'A', 'C', 'FS', 0)).toEqual({ deps: ['B:SS+1', 'A'] });
    expect(N.addLink(board(), 'A', 'C', 'FF', -2)).toEqual({ deps: ['B:SS+1', 'A:FF-2'] });
    expect(N.addLink(board(), 'A', 'C', 'XX', 0)).toEqual({ deps: ['B:SS+1', 'A'] }); // type inconnu : FS
  });

  it('refuses what the Gantt refuses', () => {
    expect(N.addLink(board(), 'A', 'B', 'FS', 0).error).toBe('duplicate');
    expect(N.addLink(board(), 'C', 'A', 'FS', 0).error).toBe('cycle');
    expect(N.addLink(board(), 'L', 'A', 'FS', 0).error).toBe('family');
    expect(N.addLink(board(), 'A', 'K', 'FS', 0).error).toBe('hidden');
    expect(N.addLink(board(), 'A', 'A', 'FS', 0).error).toBe('self');
  });
});

describe('grouping by parent task', () => {
  // Lot P (niveau 1) : sous-lot Q (A → B) et C ; lot R : D, E ; F sans parent. Liens entre lots.
  const tasks = () => [
    task('P', '', { order: 0 }),
    task('Q', 'P', { order: 0 }),
    task('A', 'Q', { order: 0, start: '2026-11-02', end: '2026-11-03' }),
    task('B', 'Q', { order: 1, start: '2026-11-04', end: '2026-11-05', dependencies: ['A'] }),
    task('C', 'P', { order: 1, start: '2026-11-02', end: '2026-11-02' }),
    task('R', '', { order: 1 }),
    task('D', 'R', { order: 0, start: '2026-11-02', end: '2026-11-02' }),
    task('E', 'R', { order: 1, start: '2026-11-06', end: '2026-11-06', dependencies: ['B', 'D'] }),
    task('F', '', { order: 2, start: '2026-11-09', end: '2026-11-09', dependencies: ['E'] })
  ];
  const grouped = (depth: number) => {
    const mapped = G.mapBoard({ today: '2026-10-26', maxDepth: 4, tasks: tasks(), rollups: {} });
    return N.buildNetwork(mapped, G.computeCriticalPath(mapped), null, { groupDepth: depth });
  };
  const inside = (n: Node, g: Group) => n.x > g.x && n.x < g.x + g.width && n.y > g.y && n.y < g.y + g.height;

  it('no grouping by default: same layout, no frame', () => {
    const mapped = G.mapBoard({ today: '2026-10-26', maxDepth: 4, tasks: tasks(), rollups: {} });
    const plain = N.buildNetwork(mapped, null, null);
    expect(plain.groups).toEqual([]);
    expect(N.buildNetwork(mapped, null, null, { groupDepth: 0 }).nodes).toEqual(plain.nodes);
  });

  it('level 1: one frame per lot holding exactly its leaves, columns kept', () => {
    const n = grouped(1);
    expect(n.groups.map(g => [g.id, g.depth, g.tasks])).toEqual([['P', 1, 3], ['R', 1, 2]]);
    const nodes = byId(n);
    const [p, r] = n.groups;
    for (const id of ['A', 'B', 'C']) expect(inside(nodes[id], p), id).toBe(true);
    for (const id of ['D', 'E', 'F']) expect(inside(nodes[id], p), id).toBe(false);
    for (const id of ['D', 'E']) expect(inside(nodes[id], r), id).toBe(true);
    expect(inside(nodes.F, r)).toBe(false);
    expect(p.y + p.height).toBeLessThan(r.y); // bandes l'une sous l'autre, sans chevauchement
    expect(nodes.E.x).toBe(2 * N.COL_WIDTH); // les rangs ne changent pas
    // C sans lien reste dans la bande de son lot, pas en grille sous le graphe.
    expect(nodes.C.y).toBeLessThan(r.y);
  });

  it('level 2: sub-lot frames nest inside their lot', () => {
    const n = grouped(2);
    expect(n.groups.map(g => [g.id, g.depth])).toEqual([['P', 1], ['Q', 2], ['R', 1]]);
    const [p, q] = n.groups;
    expect(q.x).toBeGreaterThan(p.x);
    expect(q.y).toBeGreaterThan(p.y);
    expect(q.x + q.width).toBeLessThan(p.x + p.width);
    expect(q.y + q.height).toBeLessThan(p.y + p.height);
    const nodes = byId(n);
    expect(inside(nodes.A, q) && inside(nodes.B, q)).toBe(true);
    expect(inside(nodes.C, q)).toBe(false);
    const seen = new Set(n.nodes.map(x => x.x + ':' + x.y));
    expect(seen.size).toBe(n.nodes.length);
  });

  it('up to level 5: one frame per parent level of a 6-level tree, each inside the previous', () => {
    const deep = [
      task('L1', '', { order: 0 }),
      task('L2', 'L1', { order: 0 }),
      task('L3', 'L2', { order: 0 }),
      task('L4', 'L3', { order: 0 }),
      task('L5', 'L4', { order: 0 }),
      task('X', 'L5', { order: 0, start: '2026-11-02', end: '2026-11-03' }),
      task('Y', 'L5', { order: 1, start: '2026-11-04', end: '2026-11-05', dependencies: ['X'] }),
      task('Z', 'L1', { order: 1, start: '2026-11-06', end: '2026-11-06', dependencies: ['Y'] })
    ];
    const mapped = G.mapBoard({ today: '2026-10-26', maxDepth: 6, tasks: deep, rollups: {} });
    const n = N.buildNetwork(mapped, null, null, { groupDepth: 5 });
    expect(n.groups.map(g => [g.id, g.depth])).toEqual([['L1', 1], ['L2', 2], ['L3', 3], ['L4', 4], ['L5', 5]]);
    for (let i = 1; i < n.groups.length; i++) {
      const [outer, inner] = [n.groups[i - 1], n.groups[i]];
      expect(inner.x).toBeGreaterThan(outer.x);
      expect(inner.y).toBeGreaterThan(outer.y);
      expect(inner.x + inner.width).toBeLessThan(outer.x + outer.width);
      expect(inner.y + inner.height).toBeLessThan(outer.y + outer.height);
    }
    const nodes = byId(n);
    expect(inside(nodes.X, n.groups[4]) && inside(nodes.Y, n.groups[4])).toBe(true);
    expect(inside(nodes.Z, n.groups[1])).toBe(false);
    expect(inside(nodes.Z, n.groups[0])).toBe(true);
    // Au-delà de 5, on s'arrête à 5.
    expect(N.buildNetwork(mapped, null, null, { groupDepth: 9 }).groups.length).toBe(5);
  });
});

describe('moving a task to another parent by dropping it in a frame', () => {
  const tasks = () => [
    task('P', '', { order: 0 }),
    task('Q', 'P', { order: 0 }),
    task('A', 'Q', { order: 0, start: '2026-11-02', end: '2026-11-03' }),
    task('B', 'Q', { order: 1, start: '2026-11-04', end: '2026-11-05', dependencies: ['A'] }),
    task('C', 'P', { order: 1, start: '2026-11-02', end: '2026-11-02' }),
    task('R', '', { order: 1 }),
    task('D', 'R', { order: 0, start: '2026-11-02', end: '2026-11-02' }),
    task('E', 'R', { order: 1, start: '2026-11-06', end: '2026-11-06', dependencies: ['B', 'D'] }),
    task('F', '', { order: 2, start: '2026-11-09', end: '2026-11-09', dependencies: ['E'] })
  ];
  const board = (maxDepth = 4) => ({ today: '2026-10-26', maxDepth, tasks: tasks(), rollups: {} });
  const groups = (depth: number) => N.buildNetwork(G.mapBoard(board()), null, null, { groupDepth: depth }).groups;
  const center = (g: Group) => ({ x: g.x + g.width / 2, y: g.y + g.height / 2 });
  const corner = (g: Group) => ({ x: g.x + 3, y: g.y + 3 });
  const frame = (gs: Group[], id: string) => gs.find(g => g.id === id) as Group;

  it('finds the innermost frame under the point', () => {
    const gs = groups(2);
    expect(N.frameAt(gs, center(frame(gs, 'Q')))?.id).toBe('Q');
    expect(N.frameAt(gs, corner(frame(gs, 'P')))?.id).toBe('P');
    expect(N.frameAt(gs, { x: -10000, y: -10000 })).toBeNull();
  });

  it('moves the task under the frame it is dropped in', () => {
    const gs = groups(2);
    expect(N.dropMove(board(), gs, 'A', center(frame(gs, 'R')))).toEqual({ parent: 'R', title: 'R' });
    expect(N.dropMove(board(), gs, 'F', center(frame(gs, 'Q')))).toEqual({ parent: 'Q', title: 'Q' });
    expect(N.dropMove(board(), gs, 'C', center(frame(gs, 'Q')))).toEqual({ parent: 'Q', title: 'Q' });
  });

  it('does nothing outside the frames or inside a frame that already holds the task', () => {
    const gs = groups(2);
    expect(N.dropMove(board(), gs, 'A', { x: -10000, y: -10000 })).toBeNull();
    expect(N.dropMove(board(), gs, 'A', center(frame(gs, 'Q')))).toBeNull();
    expect(N.dropMove(board(), gs, 'A', corner(frame(gs, 'P')))).toBeNull(); // grand-parent : déjà dedans
    const level1 = groups(1);
    expect(N.dropMove(board(), level1, 'A', center(frame(level1, 'P')))).toBeNull();
  });

  it('refuses what « Déplacer… » refuses', () => {
    const gs = groups(2);
    expect(N.dropMove(board(2), gs, 'F', center(frame(gs, 'Q')))).toEqual({ error: 'depth', parent: 'Q' });
  });

  it('moves a whole frame, never into itself or one of its own sub-frames', () => {
    const gs = groups(2);
    expect(N.dropMove(board(), gs, 'Q', center(frame(gs, 'R')))).toEqual({ parent: 'R', title: 'R' });
    // Le pointeur sur son propre cadre : le cadre visé est celui de dessous (P, son parent) : rien à faire.
    expect(N.dropMove(board(), gs, 'Q', center(frame(gs, 'Q')))).toBeNull();
    expect(N.dropMove(board(), gs, 'P', center(frame(gs, 'Q')))).toBeNull();
    expect(N.dropMove(board(), gs, 'P', center(frame(gs, 'R')))).toEqual({ parent: 'R', title: 'R' });
    expect(N.dropMove(board(3), gs, 'P', center(frame(gs, 'R')))).toEqual({ error: 'depth', parent: 'R' });
  });
});

describe('focus on one task', () => {
  // Chaîne A → B → C → D → E, plus X → C (une autre entrée de C) et C → Y ; Z sans lien.
  const tasks = () => [
    task('A', '', { order: 0, start: '2026-11-02', end: '2026-11-02' }),
    task('B', '', { order: 1, start: '2026-11-03', end: '2026-11-03', dependencies: ['A'] }),
    task('X', '', { order: 2, start: '2026-11-03', end: '2026-11-03' }),
    task('C', '', { order: 3, start: '2026-11-04', end: '2026-11-04', dependencies: ['B', 'X'] }),
    task('D', '', { order: 4, start: '2026-11-05', end: '2026-11-05', dependencies: ['C'] }),
    task('Y', '', { order: 5, start: '2026-11-05', end: '2026-11-05', dependencies: ['C'] }),
    task('E', '', { order: 6, start: '2026-11-06', end: '2026-11-06', dependencies: ['D'] }),
    task('Z', '', { order: 7, start: '2026-11-02', end: '2026-11-02' })
  ];
  const focusNet = (id: string, depth: number, dir: string, keep: Record<string, boolean> | null = null) => {
    const mapped = G.mapBoard({ today: '2026-10-26', maxDepth: 4, tasks: tasks(), rollups: {} });
    return N.buildNetwork(mapped, G.computeCriticalPath(mapped), keep, { focus: { id, depth, dir } });
  };

  it('shows the task, its predecessors and successors up to the depth', () => {
    const n = focusNet('C', 1, 'both');
    expect(n.focus).toBe('C');
    expect(n.nodes.map(x => x.id).sort()).toEqual(['B', 'C', 'D', 'X', 'Y']);
    const nodes = byId(n);
    expect(nodes.C.focus).toBe(true);
    expect(nodes.B.focus).toBe(false);
    expect(nodes.B.moreBefore).toBe(1); // A, au-delà de la profondeur
    expect(nodes.D.moreAfter).toBe(1); // E
    expect(nodes.X.moreBefore).toBe(0);
    expect(nodes.B.rank).toBeLessThan(nodes.C.rank);
    expect(nodes.D.rank).toBeGreaterThan(nodes.C.rank);
  });

  it('depth 0 follows the whole chain, and never walks back up from a successor', () => {
    const n = focusNet('D', 0, 'both');
    // D : précédentes A, B, C, X ; suivante E. Y (autre suivante de C) n'est pas une dépendance de D.
    expect(n.nodes.map(x => x.id).sort()).toEqual(['A', 'B', 'C', 'D', 'E', 'X']);
    expect(n.nodes.every(x => !x.moreBefore && !x.moreAfter)).toBe(true);
  });

  it('one direction only', () => {
    expect(focusNet('C', 0, 'up').nodes.map(x => x.id).sort()).toEqual(['A', 'B', 'C', 'X']);
    const down = focusNet('C', 0, 'down');
    expect(down.nodes.map(x => x.id).sort()).toEqual(['C', 'D', 'E', 'Y']);
    expect(byId(down).C.moreBefore).toBe(2); // la tâche centrale dit ce qui est masqué des deux côtés
    expect(byId(down).D.moreBefore).toBe(0); // une suivante ne compte pas ses autres précédentes
  });

  it('ignores the filter, and an unknown or parent task', () => {
    expect(focusNet('C', 1, 'both', { Z: true }).nodes.map(x => x.id).sort()).toEqual(['B', 'C', 'D', 'X', 'Y']);
    const none = focusNet('nope', 1, 'both');
    expect(none.focus).toBe(null);
    expect(none.nodes.length).toBe(8);
  });

  it('labels say how many tasks the depth hides', () => {
    const nodes = byId(focusNet('C', 1, 'both'));
    expect(N.nodeLabel(nodes.B, 'fr')).toContain('◀ +1 avant');
    expect(N.nodeLabel(nodes.D, 'en')).toContain('+1 after ▶');
    expect(N.nodeLabel(nodes.C, 'fr')).not.toContain('+');
  });
});

describe('simSummary (simulation d\'un retard)', () => {
  const S = (globalThis as unknown as { ProjectsNetworkMap: { simSummary(res: unknown, seed: string, lang: string): string[] } }).ProjectsNetworkMap;
  const M = (globalThis as unknown as { ProjectsGanttMap: { simulateDelay(board: unknown, id: string, days: number): unknown } }).ProjectsGanttMap;
  const tasks = [
    task('A', '', { start: '2026-03-02', end: '2026-03-04' }),
    task('B', '', { start: '2026-03-05', end: '2026-03-06', dependencies: ['A'] }),
    task('J', '', { start: '2026-03-06', end: '2026-03-06', dependencies: ['B'], milestone: true, title: 'Livraison' })
  ];
  const board = { project: { code: 'P', workingDays: [1, 2, 3, 4, 5] }, tasks, rollups: {} };

  it('compte les tâches qui glissent, la nouvelle fin et les jalons', () => {
    expect(S.simSummary(M.simulateDelay(board, 'A', 2), 'A', 'fr')).toEqual([
      '2 autre(s) tâche(s) glissent',
      'Fin du projet : 06/03 → 10/03 (+2 j)',
      'Jalons : « Livraison » +2 j (10/03)'
    ]);
    expect(S.simSummary(M.simulateDelay(board, 'J', -1), 'J', 'en')).toEqual([
      'no other task slips',
      'project end unchanged (06/03)' // B finit aussi le 06/03
    ]);
  });

  it('montre le glissement sur le nœud', () => {
    const N2 = (globalThis as unknown as { ProjectsNetworkMap: { nodeLabel(n: unknown, lang: string): string } }).ProjectsNetworkMap;
    const row = { text: 'B', kind: 'task', start: '2026-03-09', endExclusive: '2026-03-11', days: 2, owners: [], progress: 0 };
    expect(N2.nodeLabel({ row, sim: { shift: 2 } }, 'fr')).toContain('<b>⏱ +2 j</b>');
    expect(N2.nodeLabel({ row, sim: { shift: 0, conflict: true } }, 'fr')).toContain('⚠ conflit');
  });
});
