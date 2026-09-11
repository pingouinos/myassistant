import { describe, expect, it } from 'vitest';
import {
  addDaysIso,
  applyCascadeAndRollup,
  cascadeSchedule,
  collectDescendantIds,
  collectParentSeeds,
  computeCriticalPath,
  computeLockConflicts,
  computeTaskConflict,
  daysBetweenIso,
  recomputeParentRollups,
  taskDependsOn,
  wouldCreateParentCycle,
  Task
} from './index';

function task(overrides: Partial<Task> & { id: string }): Task {
  return {
    name: overrides.id,
    start: '2026-01-01',
    end: '2026-01-05',
    progress: 0,
    dependencies: [],
    resource: '',
    color: '',
    parent: '',
    locked: false,
    conflict: false,
    tags: [],
    extra: {},
    ...overrides
  };
}

describe('daysBetweenIso / addDaysIso', () => {
  it('counts whole days between two ISO dates', () => {
    expect(daysBetweenIso('2026-01-01', '2026-01-05')).toBe(4);
    expect(daysBetweenIso('2026-01-05', '2026-01-01')).toBe(-4);
    expect(daysBetweenIso('2026-01-01', '2026-01-01')).toBe(0);
  });

  it('adds (or subtracts) days and formats back to ISO', () => {
    expect(addDaysIso('2026-01-01', 4)).toBe('2026-01-05');
    expect(addDaysIso('2026-01-05', -4)).toBe('2026-01-01');
    // franchit un changement de mois
    expect(addDaysIso('2026-01-30', 3)).toBe('2026-02-02');
  });
});

describe('cascadeSchedule', () => {
  it('pushes a dependent task out when its dependency ends later', () => {
    const tasks = [
      task({ id: 'A', start: '2026-01-01', end: '2026-01-10' }),
      task({ id: 'B', start: '2026-01-05', end: '2026-01-08', dependencies: ['A'] })
    ];

    const updates = cascadeSchedule(tasks, ['A'], false);

    expect(updates).toEqual([{ id: 'B', start: '2026-01-10', end: '2026-01-13' }]);
    expect(tasks.find(t => t.id === 'B')!.start).toBe('2026-01-10');
  });

  it('never moves a locked task', () => {
    const tasks = [
      task({ id: 'A', start: '2026-01-01', end: '2026-01-10' }),
      task({ id: 'B', start: '2026-01-05', end: '2026-01-08', dependencies: ['A'], locked: true })
    ];

    const updates = cascadeSchedule(tasks, ['A'], false);

    expect(updates).toEqual([]);
    expect(tasks.find(t => t.id === 'B')!.start).toBe('2026-01-05');
  });

  it('never moves a summary task (one with children)', () => {
    const tasks = [
      task({ id: 'A', start: '2026-01-01', end: '2026-01-10' }),
      // "PARENT" a un enfant ("CHILD") : c'est ça qui la rend sommaire, pas un champ dédié.
      task({ id: 'PARENT', start: '2026-01-05', end: '2026-01-08', dependencies: ['A'] }),
      task({ id: 'CHILD', start: '2026-01-05', end: '2026-01-08', parent: 'PARENT' })
    ];

    const updates = cascadeSchedule(tasks, ['A'], false);

    expect(updates).toEqual([]);
  });

  it('does not move a dependent task that already starts on time', () => {
    const tasks = [
      task({ id: 'A', start: '2026-01-01', end: '2026-01-05' }),
      task({ id: 'B', start: '2026-01-05', end: '2026-01-08', dependencies: ['A'] })
    ];

    expect(cascadeSchedule(tasks, ['A'], false)).toEqual([]);
  });

  it('propagates transitively through a chain (A -> B -> C)', () => {
    const tasks = [
      task({ id: 'A', start: '2026-01-01', end: '2026-01-10' }),
      task({ id: 'B', start: '2026-01-05', end: '2026-01-08', dependencies: ['A'] }),
      task({ id: 'C', start: '2026-01-08', end: '2026-01-09', dependencies: ['B'] })
    ];

    const updates = cascadeSchedule(tasks, ['A'], false);

    expect(updates.map(u => u.id)).toEqual(['B', 'C']);
    expect(tasks.find(t => t.id === 'C')!.start).toBe('2026-01-13');
  });

  it('returns an empty array when there is no seed', () => {
    expect(cascadeSchedule([task({ id: 'A' })], [], false)).toEqual([]);
  });
});

describe('computeTaskConflict / computeLockConflicts', () => {
  it('flags a locked task whose dependency ends after its own start', () => {
    const tasks = [
      task({ id: 'A', start: '2026-01-01', end: '2026-01-10' }),
      task({ id: 'B', start: '2026-01-05', end: '2026-01-08', dependencies: ['A'], locked: true })
    ];
    const byId = { A: tasks[0], B: tasks[1] };

    expect(computeTaskConflict(tasks[1], byId)).toBe(true);
  });

  it('never flags a conflict on a task that is not locked', () => {
    const tasks = [
      task({ id: 'A', start: '2026-01-01', end: '2026-01-10' }),
      task({ id: 'B', start: '2026-01-05', end: '2026-01-08', dependencies: ['A'] })
    ];
    const byId = { A: tasks[0], B: tasks[1] };

    expect(computeTaskConflict(tasks[1], byId)).toBe(false);
  });

  it('computeLockConflicts only reports locked tasks, mutating task.conflict in place', () => {
    const tasks = [
      task({ id: 'A', start: '2026-01-01', end: '2026-01-10' }),
      task({ id: 'B', start: '2026-01-05', end: '2026-01-08', dependencies: ['A'], locked: true }),
      task({ id: 'C', start: '2026-01-01', end: '2026-01-02' })
    ];

    const report = computeLockConflicts(tasks);

    expect(report).toEqual([{ id: 'B', conflict: true }]);
    expect(tasks.find(t => t.id === 'B')!.conflict).toBe(true);
    expect(tasks.find(t => t.id === 'C')!.conflict).toBe(false);
  });
});

describe('collectParentSeeds / collectDescendantIds', () => {
  const tasks = [
    task({ id: 'ROOT' }),
    task({ id: 'MID', parent: 'ROOT' }),
    task({ id: 'LEAF1', parent: 'MID' }),
    task({ id: 'LEAF2', parent: 'MID' })
  ];

  it('collects the direct parents of the given task ids, deduplicated by caller if needed', () => {
    expect(collectParentSeeds(tasks, ['LEAF1', 'LEAF2'])).toEqual(['MID', 'MID']);
    expect(collectParentSeeds(tasks, ['ROOT'])).toEqual([]);
  });

  it('collects a root id and all of its descendants, breadth-first', () => {
    expect(collectDescendantIds(tasks, 'ROOT')).toEqual(['ROOT', 'MID', 'LEAF1', 'LEAF2']);
    expect(collectDescendantIds(tasks, 'LEAF1')).toEqual(['LEAF1']);
  });
});

describe('recomputeParentRollups', () => {
  it('derives a parent\'s start/end from the min/max of its children', () => {
    const parent = task({ id: 'P', start: '2026-01-01', end: '2026-01-01', progress: 0 });
    const childA = task({ id: 'A', parent: 'P', start: '2026-01-03', end: '2026-01-05', progress: 100 });
    const childB = task({ id: 'B', parent: 'P', start: '2026-01-01', end: '2026-01-10', progress: 0 });
    const tasks = [parent, childA, childB];

    const updates = recomputeParentRollups(tasks, ['P']);

    expect(updates).toEqual([{ id: 'P', start: '2026-01-01', end: '2026-01-10', progress: expect.any(Number) }]);
    expect(parent.start).toBe('2026-01-01');
    expect(parent.end).toBe('2026-01-10');
  });

  it('weights progress by each child\'s duration', () => {
    // A dure 9 jours à 100%, B dure 1 jour à 0% (poids plancher à 1, jamais 0)
    // -> la moyenne pondérée penche fortement vers A, pas 50/50.
    const parent = task({ id: 'P' });
    const childA = task({ id: 'A', parent: 'P', start: '2026-01-01', end: '2026-01-10', progress: 100 });
    const childB = task({ id: 'B', parent: 'P', start: '2026-01-10', end: '2026-01-10', progress: 0 });
    const tasks = [parent, childA, childB];

    recomputeParentRollups(tasks, ['P']);

    expect(parent.progress).toBeGreaterThan(80);
  });

  it('returns nothing for a task with no children', () => {
    const tasks = [task({ id: 'LONER' })];
    expect(recomputeParentRollups(tasks, ['LONER'])).toEqual([]);
  });

  it('climbs the hierarchy, recomputing grandparents too', () => {
    const grandparent = task({ id: 'GP' });
    const parent = task({ id: 'P', parent: 'GP' });
    const child = task({ id: 'C', parent: 'P', start: '2026-02-01', end: '2026-02-10', progress: 50 });
    const tasks = [grandparent, parent, child];

    const updates = recomputeParentRollups(tasks, ['P']);

    expect(updates.map(u => u.id).sort()).toEqual(['GP', 'P']);
    expect(grandparent.start).toBe('2026-02-01');
    expect(grandparent.end).toBe('2026-02-10');
  });
});

describe('applyCascadeAndRollup', () => {
  it('cascades a dependency change and rolls the new dates up to the parent in one pass', () => {
    const parent = task({ id: 'P', start: '2026-01-01', end: '2026-01-08' });
    const a = task({ id: 'A', parent: 'P', start: '2026-01-01', end: '2026-01-10' });
    const b = task({ id: 'B', parent: 'P', start: '2026-01-05', end: '2026-01-08', dependencies: ['A'] });
    const tasks = [parent, a, b];

    const result = applyCascadeAndRollup(tasks, ['A'], true);

    // B a été repoussée par la cascade, puis P a été recalculée pour englober B.
    expect(b.start).toBe('2026-01-10');
    expect(parent.end).toBe(b.end);
    expect(result.updates.length).toBeGreaterThan(0);
  });

  it('always returns a conflicts report, even when nothing cascades', () => {
    const tasks = [task({ id: 'A', locked: true })];
    const result = applyCascadeAndRollup(tasks, [], false);
    expect(result.conflicts).toEqual([{ id: 'A', conflict: false }]);
  });
});

describe('taskDependsOn', () => {
  const tasks = [
    task({ id: 'A' }),
    task({ id: 'B', dependencies: ['A'] }),
    task({ id: 'C', dependencies: ['B'] })
  ];

  it('is true for a direct dependency', () => {
    expect(taskDependsOn(tasks, 'B', 'A')).toBe(true);
  });

  it('is true for a transitive dependency', () => {
    expect(taskDependsOn(tasks, 'C', 'A')).toBe(true);
  });

  it('is true when start and target are the same id', () => {
    expect(taskDependsOn(tasks, 'A', 'A')).toBe(true);
  });

  it('is false when there is no dependency path', () => {
    expect(taskDependsOn(tasks, 'A', 'C')).toBe(false);
  });
});

describe('computeCriticalPath', () => {
  it('returns nothing for an empty task list', () => {
    expect(computeCriticalPath([])).toEqual({ criticalTaskIds: [], criticalLinks: [], projectEnd: null });
  });

  it('flags a diamond graph\'s longer branch as critical, leaving slack on the shorter one', () => {
    // A -> B (3j) -> D
    // A -> C (1j) -> D   : C a 2 jours de marge par rapport à B, jamais critique.
    const a = task({ id: 'A', start: '2026-01-01', end: '2026-01-05' }); // 4j
    const b = task({ id: 'B', start: '2026-01-05', end: '2026-01-08', dependencies: ['A'] }); // 3j
    const c = task({ id: 'C', start: '2026-01-05', end: '2026-01-06', dependencies: ['A'] }); // 1j
    const d = task({ id: 'D', start: '2026-01-08', end: '2026-01-10', dependencies: ['B', 'C'] }); // 2j
    const tasks = [a, b, c, d];

    const result = computeCriticalPath(tasks);

    expect(result.criticalTaskIds.sort()).toEqual(['A', 'B', 'D']);
    expect(result.projectEnd).toBe('2026-01-10');
    // Seules les arêtes tendues A->B et B->D sont mises en évidence, pas C->D
    // (C n'est pas critique) ni une A->D qui n'existe pas.
    expect(result.criticalLinks.sort((x, y) => x.source.localeCompare(y.source))).toEqual([
      { source: 'A', target: 'B' },
      { source: 'B', target: 'D' }
    ]);
  });

  it('excludes summary tasks (with children) from the graph entirely', () => {
    const parent = task({ id: 'P', start: '2026-01-01', end: '2026-01-10' });
    const child = task({ id: 'C', parent: 'P', start: '2026-01-01', end: '2026-01-10' });
    const tasks = [parent, child];

    const result = computeCriticalPath(tasks);

    expect(result.criticalTaskIds).toEqual(['C']);
  });

  it('does not mark an isolated task as critical when a longer chain determines the project end', () => {
    const a = task({ id: 'A', start: '2026-01-01', end: '2026-01-10' }); // 9j, seule sur sa chaîne
    const isolated = task({ id: 'ISO', start: '2026-01-01', end: '2026-01-03' }); // 2j, aucune dépendance
    const tasks = [a, isolated];

    const result = computeCriticalPath(tasks);

    expect(result.criticalTaskIds).toEqual(['A']);
    expect(result.projectEnd).toBe('2026-01-10');
  });
});

describe('wouldCreateParentCycle', () => {
  it('detects a direct cycle (assigning a task as its own parent)', () => {
    const tasks = [task({ id: 'A' })];
    expect(wouldCreateParentCycle(tasks, 'A', 'A')).toBe(true);
  });

  it('detects an indirect cycle (assigning a descendant as the parent)', () => {
    const tasks = [task({ id: 'A' }), task({ id: 'B', parent: 'A' }), task({ id: 'C', parent: 'B' })];
    // Réassigner A sous C créerait A -> C -> B -> A.
    expect(wouldCreateParentCycle(tasks, 'A', 'C')).toBe(true);
  });

  it('allows a legitimate reparenting that does not create a cycle', () => {
    const tasks = [task({ id: 'A' }), task({ id: 'B' }), task({ id: 'C', parent: 'A' })];
    expect(wouldCreateParentCycle(tasks, 'C', 'B')).toBe(false);
  });

  it('treats an empty new parent as never a cycle (unparenting)', () => {
    const tasks = [task({ id: 'A', parent: 'B' }), task({ id: 'B' })];
    expect(wouldCreateParentCycle(tasks, 'A', '')).toBe(false);
  });
});
