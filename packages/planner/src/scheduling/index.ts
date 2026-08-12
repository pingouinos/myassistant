/**
 * Moteur de planification — porté depuis l'ancien DataService.gs
 * (cascadeSchedule_/recomputeParentRollups_/applyCascadeAndRollup_...),
 * avec un refactor délibéré : ces fonctions ne touchent plus jamais la
 * Sheet directement (pas de paramètre `sheet`, pas de `getRange`/
 * `setValue`) — elles mutent le tableau `tasks` en mémoire et RETOURNENT
 * la liste de ce qui a changé. C'est `service/tasks.ts` (qui a, lui,
 * accès à Apps Script) qui persiste ces changements dans la feuille.
 *
 * But du refactor (ARCHITECTURE.md §5.4 : "chemin critique calculé côté
 * serveur, testable hors GAS") : ce fichier n'importe rien de
 * `GoogleAppsScript.*`, il est donc exécutable et testable (vitest) sans
 * environnement Apps Script. L'algorithme lui-même est inchangé.
 */

export interface Task {
  id: string;
  name: string;
  start: string;
  end: string;
  progress: number;
  dependencies: string[];
  resource: string;
  color: string;
  parent: string;
  locked: boolean;
  conflict: boolean;
  extra: Record<string, unknown>;
  row?: number;
}

export interface ScheduleUpdate {
  id: string;
  start: string;
  end: string;
  progress?: number;
}

export interface ConflictUpdate {
  id: string;
  conflict: boolean;
}

export interface CascadeResult {
  updates: ScheduleUpdate[];
  conflicts: ConflictUpdate[];
}

function isoToDate(iso: string): Date {
  const parts = String(iso).split('-');
  return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
}

export function daysBetweenIso(startIso: string, endIso: string): number {
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((isoToDate(endIso).getTime() - isoToDate(startIso).getTime()) / msPerDay);
}

export function addDaysIso(iso: string, days: number): string {
  const d = isoToDate(iso);
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Recalcule automatiquement les dates des tâches en aval (successeurs,
 * directs ou indirects) d'une ou plusieurs tâches modifiées, règle
 * "fin -> début". Les tâches sommaires (ayant des enfants) et verrouillées
 * ne sont jamais déplacées ici.
 */
export function cascadeSchedule(tasks: Task[], seedIds: string[], includeSeedItself: boolean): ScheduleUpdate[] {
  if (!seedIds.length) return [];

  const byId: Record<string, Task> = {};
  tasks.forEach(t => (byId[t.id] = t));

  const hasChildrenIds: Record<string, boolean> = {};
  tasks.forEach(t => {
    if (t.parent) hasChildrenIds[t.parent] = true;
  });

  const dependents: Record<string, string[]> = {};
  tasks.forEach(t => {
    (t.dependencies || []).forEach(depId => {
      if (!dependents[depId]) dependents[depId] = [];
      dependents[depId].push(t.id);
    });
  });

  const affected: Record<string, boolean> = {};
  const queue: string[] = includeSeedItself ? seedIds.slice() : [];
  if (!includeSeedItself) {
    seedIds.forEach(id => (dependents[id] || []).forEach(d => queue.push(d)));
  }
  while (queue.length) {
    const current = queue.shift()!;
    if (affected[current]) continue;
    affected[current] = true;
    (dependents[current] || []).forEach(d => queue.push(d));
  }

  const affectedIds = Object.keys(affected);
  if (!affectedIds.length) return [];

  const indegree: Record<string, number> = {};
  affectedIds.forEach(id => (indegree[id] = 0));
  affectedIds.forEach(id => {
    (byId[id].dependencies || []).forEach(depId => {
      if (affected[depId]) indegree[id]++;
    });
  });
  const ready = affectedIds.filter(id => indegree[id] === 0);
  const order: string[] = [];
  while (ready.length) {
    const id = ready.shift()!;
    order.push(id);
    (dependents[id] || []).forEach(nextId => {
      if (affected[nextId]) {
        indegree[nextId]--;
        if (indegree[nextId] === 0) ready.push(nextId);
      }
    });
  }

  const updated: ScheduleUpdate[] = [];
  order.forEach(id => {
    const t = byId[id];
    if (!t) return;
    if (hasChildrenIds[t.id]) return; // tâche sommaire : dates dérivées de ses enfants
    if (t.locked) return; // tâche verrouillée : jamais déplacée automatiquement

    const deps = (t.dependencies || []).map(d => byId[d]).filter(Boolean) as Task[];
    if (!deps.length) return;

    // for...of plutôt que .forEach : TypeScript perd le rétrécissement de
    // type (string | null -> string) d'une variable réassignée dans une
    // closure de callback, et infère `never` à l'usage — limitation connue
    // de l'analyse de flux de contrôle à travers les fermetures.
    let maxEnd: string | null = null;
    for (const d of deps) {
      if (!maxEnd || d.end > maxEnd) maxEnd = d.end;
    }
    // maxEnd <= t.start : la tâche démarre déjà à temps, ne pas la faire reculer.
    if (!maxEnd || maxEnd <= t.start) return;

    const durationDays = daysBetweenIso(t.start, t.end);
    const newStart = maxEnd;
    const newEnd = addDaysIso(newStart, durationDays);
    if (newStart === t.start && newEnd === t.end) return;

    t.start = newStart;
    t.end = newEnd;
    updated.push({ id: t.id, start: newStart, end: newEnd });
  });

  return updated;
}

/** Vrai si `t` (verrouillée) est en conflit avec ses dépendances (l'une d'elles finit après son propre début). */
export function computeTaskConflict(t: Task, byId: Record<string, Task>): boolean {
  if (!t.locked) return false;
  let maxEnd: string | null = null;
  for (const depId of t.dependencies || []) {
    const d = byId[depId];
    if (d && (!maxEnd || d.end > maxEnd)) maxEnd = d.end;
  }
  return !!maxEnd && maxEnd > t.start;
}

/** Recalcule task.conflict pour toutes les tâches (mutation en place) et retourne les tâches verrouillées avec leur statut. */
export function computeLockConflicts(tasks: Task[]): ConflictUpdate[] {
  const byId: Record<string, Task> = {};
  tasks.forEach(t => (byId[t.id] = t));
  const lockedStatus: ConflictUpdate[] = [];
  tasks.forEach(t => {
    t.conflict = computeTaskConflict(t, byId);
    if (t.locked) lockedStatus.push({ id: t.id, conflict: t.conflict });
  });
  return lockedStatus;
}

/** IDs des tâches parentes (directes) des tâches listées. */
export function collectParentSeeds(tasks: Task[], ids: string[]): string[] {
  const byId: Record<string, Task> = {};
  tasks.forEach(t => (byId[t.id] = t));
  const seeds: string[] = [];
  ids.forEach(id => {
    const t = byId[id];
    if (t && t.parent) seeds.push(t.parent);
  });
  return seeds;
}

/** IDs de rootId et de toute sa descendance (récursivement). */
export function collectDescendantIds(tasks: Task[], rootId: string): string[] {
  const childrenOf: Record<string, string[]> = {};
  tasks.forEach(t => {
    if (t.parent) {
      if (!childrenOf[t.parent]) childrenOf[t.parent] = [];
      childrenOf[t.parent].push(t.id);
    }
  });

  const result = [rootId];
  const queue = [rootId];
  while (queue.length) {
    const current = queue.shift()!;
    (childrenOf[current] || []).forEach(childId => {
      result.push(childId);
      queue.push(childId);
    });
  }
  return result;
}

/** Recalcule et persiste (en mémoire) les dates min/max + avancement pondéré des tâches sommaires affectées, en remontant la hiérarchie. */
export function recomputeParentRollups(tasks: Task[], seedParentIds: string[]): ScheduleUpdate[] {
  if (!seedParentIds.length) return [];

  const byId: Record<string, Task> = {};
  tasks.forEach(t => (byId[t.id] = t));

  const childrenOf: Record<string, string[]> = {};
  tasks.forEach(t => {
    if (t.parent && byId[t.parent]) {
      if (!childrenOf[t.parent]) childrenOf[t.parent] = [];
      childrenOf[t.parent].push(t.id);
    }
  });

  const toRecompute: Record<string, boolean> = {};
  const queue = seedParentIds.filter(id => byId[id]);
  while (queue.length) {
    const pid = queue.shift()!;
    if (toRecompute[pid]) continue;
    toRecompute[pid] = true;
    const grandparent = byId[pid].parent;
    if (grandparent && byId[grandparent]) queue.push(grandparent);
  }

  const depthCache: Record<string, number> = {};
  function depthOf(id: string): number {
    if (depthCache[id] !== undefined) return depthCache[id];
    const t = byId[id];
    const d = t && t.parent && byId[t.parent] ? depthOf(t.parent) + 1 : 0;
    depthCache[id] = d;
    return d;
  }
  const ordered = Object.keys(toRecompute).sort((a, b) => depthOf(b) - depthOf(a));

  const updated: ScheduleUpdate[] = [];
  ordered.forEach(id => {
    const t = byId[id];
    const children = (childrenOf[id] || []).map(cid => byId[cid]).filter(Boolean) as Task[];
    if (!children.length) return;

    let minStart: string | null = null;
    let maxEnd: string | null = null;
    let weightedSum = 0;
    let weightTotal = 0;
    children.forEach(c => {
      if (!minStart || c.start < minStart) minStart = c.start;
      if (!maxEnd || c.end > maxEnd) maxEnd = c.end;
      const weight = Math.max(daysBetweenIso(c.start, c.end), 1);
      weightedSum += weight * clamp(Number(c.progress) || 0, 0, 100);
      weightTotal += weight;
    });
    const newProgress = weightTotal > 0 ? Math.round(weightedSum / weightTotal) : 0;

    if (t.start === minStart && t.end === maxEnd && t.progress === newProgress) return;

    t.start = minStart!;
    t.end = maxEnd!;
    t.progress = newProgress;
    updated.push({ id: t.id, start: minStart!, end: maxEnd!, progress: newProgress });
  });

  return updated;
}

/**
 * Enchaîne cascadeSchedule + recomputeParentRollups jusqu'à stabilité (max
 * 10 tours, garde-fou — la détection de cycles empêche déjà toute boucle
 * infinie réelle), puis recalcule les conflits de verrouillage sur
 * l'ensemble des tâches.
 */
export function applyCascadeAndRollup(
  tasks: Task[],
  seedIds: string[],
  includeSeedItself: boolean,
  extraParentSeeds: string[] = []
): CascadeResult {
  let allUpdates: ScheduleUpdate[] = [];
  let currentSeeds = seedIds.slice();
  let currentIncludeSeed = includeSeedItself;
  let pendingExtraSeeds = extraParentSeeds;

  for (let pass = 0; pass < 10; pass++) {
    const cascaded = currentSeeds.length ? cascadeSchedule(tasks, currentSeeds, currentIncludeSeed) : [];
    const changedIds = (currentIncludeSeed ? currentSeeds : []).concat(cascaded.map(c => c.id));
    const parentSeeds = collectParentSeeds(tasks, changedIds).concat(pendingExtraSeeds);
    pendingExtraSeeds = [];

    const rollup = recomputeParentRollups(tasks, parentSeeds);
    allUpdates = allUpdates.concat(cascaded, rollup);

    if (!rollup.length) break;

    currentSeeds = rollup.map(r => r.id);
    currentIncludeSeed = true;
  }

  const conflicts = computeLockConflicts(tasks);
  return { updates: allUpdates, conflicts };
}

/** Indique si `startId` dépend, directement ou indirectement, de `targetId` — détection de cycles avant création d'une dépendance. */
export function taskDependsOn(tasks: Task[], startId: string, targetId: string, visited: Record<string, boolean> = {}): boolean {
  if (startId === targetId) return true;
  if (visited[startId]) return false;
  visited[startId] = true;

  const t = tasks.find(x => x.id === startId);
  if (!t || !t.dependencies) return false;
  return t.dependencies.some(depId => taskDependsOn(tasks, depId, targetId, visited));
}

/** Indique si assigner `newParentId` comme parent de `taskId` créerait un cycle. */
export function wouldCreateParentCycle(tasks: Task[], taskId: string, newParentId: string): boolean {
  if (!newParentId) return false;
  if (newParentId === taskId) return true;

  const byId: Record<string, Task> = {};
  tasks.forEach(t => (byId[t.id] = t));

  let current: Task | undefined = byId[newParentId];
  const visited: Record<string, boolean> = {};
  while (current && current.parent) {
    if (current.parent === taskId) return true;
    if (visited[current.id]) break;
    visited[current.id] = true;
    current = byId[current.parent];
  }
  return false;
}

export interface CriticalPathTaskResult {
  id: string;
  earliestStart: string;
  earliestFinish: string;
  latestStart: string;
  latestFinish: string;
  slackDays: number;
  critical: boolean;
}

/**
 * Chemin critique (CPM) — calculé À LA DEMANDE (DECISIONS.md D-012), jamais
 * après chaque cascade/rollup : contrairement à cascadeSchedule, cette
 * fonction ne mute rien et ne s'appuie sur aucun état persisté, donc un
 * recalcul supplémentaire par sauvegarde n'aurait apporté qu'un coût CPU
 * GAS (quotas d'exécution stricts) sans bénéfice avant que l'utilisateur ne
 * regarde effectivement le planning.
 *
 * Passe avant (dates au plus tôt) puis arrière (dates au plus tard) sur
 * l'ensemble des tâches, sommaires comprises : une tâche sommaire peut être
 * la source d'une dépendance (§ addDependency ne bloque que la cible, pas
 * la source, d'avoir des enfants), et ses propres dates sont déjà tenues à
 * jour par recomputeParentRollups — donc directement réutilisables ici
 * comme n'importe quelle autre durée.
 */
export function computeCriticalPath(tasks: Task[]): CriticalPathTaskResult[] {
  const byId: Record<string, Task> = {};
  tasks.forEach(t => (byId[t.id] = t));

  // Dépendances filtrées des références rompues (ID inconnu) : ignorées
  // pour ce calcul plutôt que de faire échouer tout le chemin critique.
  const validDeps: Record<string, string[]> = {};
  tasks.forEach(t => {
    validDeps[t.id] = (t.dependencies || []).filter(d => byId[d]);
  });

  const dependents: Record<string, string[]> = {};
  tasks.forEach(t => {
    validDeps[t.id].forEach(depId => {
      if (!dependents[depId]) dependents[depId] = [];
      dependents[depId].push(t.id);
    });
  });

  // Tri topologique (Kahn). Un cycle résiduel (déjà bloqué à la création
  // par taskDependsOn, mais possible sur des données antérieures à cette
  // vérification) laisse des tâches non ordonnées : on les ajoute en fin
  // d'ordre plutôt que de faire échouer tout le calcul.
  const indegree: Record<string, number> = {};
  tasks.forEach(t => (indegree[t.id] = validDeps[t.id].length));
  const ready = tasks.filter(t => indegree[t.id] === 0).map(t => t.id);
  const order: string[] = [];
  while (ready.length) {
    const id = ready.shift()!;
    order.push(id);
    (dependents[id] || []).forEach(nextId => {
      indegree[nextId]--;
      if (indegree[nextId] === 0) ready.push(nextId);
    });
  }
  if (order.length < tasks.length) {
    tasks.forEach(t => {
      if (order.indexOf(t.id) === -1) order.push(t.id);
    });
  }

  const durationDays: Record<string, number> = {};
  tasks.forEach(t => (durationDays[t.id] = Math.max(daysBetweenIso(t.start, t.end), 0)));

  const earliestStart: Record<string, string> = {};
  const earliestFinish: Record<string, string> = {};
  order.forEach(id => {
    const t = byId[id];
    let start = t.start;
    validDeps[id].forEach(depId => {
      const depFinish = earliestFinish[depId];
      if (depFinish && depFinish > start) start = depFinish;
    });
    earliestStart[id] = start;
    earliestFinish[id] = addDaysIso(start, durationDays[id]);
  });

  let projectEnd = '';
  tasks.forEach(t => {
    if (!projectEnd || earliestFinish[t.id] > projectEnd) projectEnd = earliestFinish[t.id];
  });

  const latestStart: Record<string, string> = {};
  const latestFinish: Record<string, string> = {};
  for (let i = order.length - 1; i >= 0; i--) {
    const id = order[i];
    // for...of plutôt que .forEach() : voir la remarque équivalente plus
    // haut sur cascadeSchedule (limitation du rétrécissement de type de
    // TypeScript à travers une fermeture de callback).
    let finish: string | null = null;
    for (const nextId of dependents[id] || []) {
      const nextStart = latestStart[nextId];
      if (nextStart && (!finish || nextStart < finish)) finish = nextStart;
    }
    if (!finish) finish = projectEnd;
    latestFinish[id] = finish;
    latestStart[id] = addDaysIso(finish, -durationDays[id]);
  }

  return tasks.map(t => {
    const slackDays = daysBetweenIso(earliestStart[t.id], latestStart[t.id]);
    return {
      id: t.id,
      earliestStart: earliestStart[t.id],
      earliestFinish: earliestFinish[t.id],
      latestStart: latestStart[t.id],
      latestFinish: latestFinish[t.id],
      slackDays,
      critical: slackDays <= 0
    };
  });
}

function clamp(num: number, min: number, max: number): number {
  if (isNaN(num)) return min;
  return Math.max(min, Math.min(max, num));
}
