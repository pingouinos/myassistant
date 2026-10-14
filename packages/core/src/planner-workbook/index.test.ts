import { describe, it, expect } from 'vitest';
import { parsePlanningTasks, plannerFieldOf } from './index';

describe('plannerFieldOf', () => {
  it('recognizes French and English headers', () => {
    expect(plannerFieldOf('Tâche')).toBe('name');
    expect(plannerFieldOf('Date début')).toBe('start');
    expect(plannerFieldOf('Parent Task')).toBe('parent');
    expect(plannerFieldOf('Notes')).toBeNull();
  });
});

describe('parsePlanningTasks', () => {
  const values = [
    ['ID', 'Task', 'Parent', 'Start Date'],
    ['1', 'Lot 1', '', ''],
    ['2', 'Conception', '1', ''],
    ['3', 'Spec', '2', ''],
    ['', 'sans id', '', ''],
    ['4', 'Boucle', '4', '']
  ];
  it('builds refs and parent paths', () => {
    const tasks = parsePlanningTasks('WB', values);
    expect(tasks.map(t => t.ref)).toEqual(['WB:1', 'WB:2', 'WB:3', 'WB:4']);
    expect(tasks[2].path).toBe('Lot 1 › Conception › Spec');
  });
  it('survives a task that is its own parent', () => {
    expect(parsePlanningTasks('WB', values)[3].path).toBe('Boucle');
  });
  it('returns nothing without ID and name columns', () => {
    expect(parsePlanningTasks('WB', [['Foo', 'Bar'], ['1', 'x']])).toEqual([]);
  });
});
