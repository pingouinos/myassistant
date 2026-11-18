import { describe, expect, it } from 'vitest';
import { deserializeValue } from '@myassistant/core';
// @ts-expect-error — script Node en JS pur, pas de types (même import que migrate-links-partitions.test.ts).
import { buildDemo } from './generate-demo-data.mjs';
import { TASKS_SCHEMA, TaskEntity, toNode, toPayload, isLocked, TASK_STATES } from '../packages/projects/src/model/task';
import { buildTree, depthOf, rollup, MAX_DEPTH } from '../packages/projects/src/model/tree';
import { parseMembers, parseUsers } from '../packages/projects/src/model/access';
import { parseVersions } from '../packages/projects/src/model/versions';
import { normalizeChoice } from '../packages/projects/src/shared/choices';
import { parseGtaskSourceId } from '../packages/projects/src/model/gtasks';
import { isSeriesRule, planSeries } from '../packages/projects/src/model/recurrence';
import { occurrenceLite } from '../packages/projects/src/model/occurrence';
import { DEFAULT_WORKING_DAYS, workCalendar } from '../packages/projects/src/model/calendar';
import { normalizeFieldValue, parseFields } from '../packages/projects/src/model/fields';

type Sheet = [string, string[], Array<Record<string, unknown>>];
const books: Record<string, Sheet[]> = buildDemo();
const sheet = (book: string, name: string) => books[book].find(([n]) => n === name)!;
const cells = ([, headers, rows]: Sheet) => rows.map(r => headers.map(h => r[h] ?? ''));

/** Lit l'onglet Tasks comme SheetRepository : chaque colonne passe par son type du schéma. */
function readTasks(book: string): TaskEntity[] {
  const [, , rows] = sheet(book, 'Tasks');
  return rows.map(r => {
    const e: Record<string, unknown> = {};
    Object.entries(TASKS_SCHEMA).forEach(([field, def]) => { e[field] = deserializeValue(r[(def as { column: string }).column], (def as { type: never }).type); });
    return e as unknown as TaskEntity;
  });
}

const today = new Date().toISOString().slice(0, 10);

describe.each(['Demo_Project_DEMO.xlsx', 'Demo_Project_DEMO2.xlsx'])('%s', book => {
  const all = readTasks(book);
  const live = all.filter(t => t.status !== 'deleted');
  const payloads = live.map(toPayload);
  const tree = buildTree(payloads.map(toNode));
  const ids = new Set(live.map(t => t.id));

  it('has a sound tree: known parents, at most MAX_DEPTH levels', () => {
    expect(new Set(all.map(t => t.id)).size).toBe(all.length);
    live.forEach(t => {
      if (t.parentId) expect(ids.has(t.parentId), t.id).toBe(true);
      expect(depthOf(tree, t.id)).toBeLessThanOrEqual(MAX_DEPTH);
    });
  });

  it('uses only canonical choice values, known tags and known dependencies', () => {
    const tagIds = new Set(cells(sheet(book, 'Tags')).map(r => r[0]));
    live.forEach(t => {
      expect(TASK_STATES as readonly string[]).toContain(t.state);
      expect(normalizeChoice('priority', t.priority)).toBe(t.priority);
      expect(normalizeChoice('type', t.type)).toBe(t.type);
      expect(normalizeChoice('frequency', t.frequency)).toBe(t.frequency);
      t.tags.forEach(g => expect(tagIds.has(g), `${t.id} ${g}`).toBe(true));
      t.dependencies.forEach(dep => expect(ids.has(dep), `${t.id} → ${dep}`).toBe(true));
      if (t.inPlanning && t.end) expect(t.due).toBe(t.end);
    });
  });

  it('respects every dependency except on the locked task meant to show the ⚠ conflict', () => {
    const end = (id: string) => rollup(tree, id, today).end;
    const conflicts = payloads.filter(t => t.inPlanning && t.start && t.dependencies.some(dep => end(dep) && end(dep) >= t.start));
    conflicts.forEach(t => expect(isLocked(live.find(e => e.id === t.id)!), t.id).toBe(true));
    expect(conflicts.map(t => t.id)).toEqual(book === 'Demo_Project_DEMO.xlsx' ? ['L3-2-1'] : []);
  });

  it('fills custom fields with values their definition accepts', () => {
    const fields = parseFields(cells(sheet(book, 'Fields')));
    expect(fields.length).toBe(sheet(book, 'Fields')[2].length);
    live.forEach(t => Object.entries(toPayload(t).fields).forEach(([id, v]) => {
      const f = fields.find(x => x.id === id);
      expect(f, `${t.id} ${id}`).toBeTruthy();
      expect(normalizeFieldValue(f!, v), `${t.id} ${f!.name}`).toBe(v);
    }));
    if (book === 'Demo_Project_DEMO.xlsx') expect(live.filter(t => Object.keys(toPayload(t).fields).length).length).toBeGreaterThan(0);
  });

  it('has members and activity the app can read', () => {
    expect(parseMembers(cells(sheet(book, 'Members'))).length).toBeGreaterThan(0);
    cells(sheet(book, 'Activity')).forEach(r => expect(ids.has(String(r[1])), String(r[1])).toBe(true));
  });
});

describe('DEMO project', () => {
  const live = readTasks('Demo_Project_DEMO.xlsx').filter(t => t.status !== 'deleted');
  const tree = buildTree(live.map(toPayload).map(toNode));

  it('covers the features it is meant to show', () => {
    expect(new Set(live.map(t => t.state))).toEqual(new Set(TASK_STATES));
    expect(new Set(live.map(t => t.priority))).toEqual(new Set(['P0', 'P1', 'P2', 'P3']));
    expect(Math.max(...live.map(t => depthOf(tree, t.id)))).toBe(4); // la démo montre lot › tâche › sous-tâche › action
    expect(live.some(t => t.milestone && t.locked === 'no')).toBe(true);
    expect(live.some(t => !t.inPlanning && t.parentId)).toBe(true);
    expect(new Set(live.filter(t => isSeriesRule(t.recurrence)).map(t => t.frequency))).toEqual(new Set(['Weekly', 'Monthly']));
    // Les occurrences sont celles que l'app générerait : rien à créer ni à retirer en enregistrant la série.
    live.filter(t => isSeriesRule(t.recurrence)).forEach(series => {
      const plan = planSeries(series.id, series.title, series.recurrence as never, live.filter(t => t.parentId === series.id).map(occurrenceLite), workCalendar(DEFAULT_WORKING_DAYS));
      expect([plan.create, plan.remove], series.id).toEqual([[], []]);
    });
    expect(live.some(t => parseGtaskSourceId(t.sourceId))).toBe(true);
    expect(live.some(t => toPayload(t).links.length > 1)).toBe(true);
    expect(live.some(t => t.due && t.due < today && t.state !== 'Done')).toBe(true);
  });

  it('has two frozen versions, the second descending from the first', () => {
    const { versions, tasksByVersion } = parseVersions(cells(sheet('Demo_Project_DEMO.xlsx', 'Versions')));
    expect(versions.map(v => [v.id, v.parentId])).toEqual([['V1', ''], ['V2', 'V1']]);
    expect(tasksByVersion.V1.length).toBe(live.filter(t => t.inPlanning).length);
  });
});

it('central Users rows parse, with one inactive user', () => {
  const users = parseUsers(cells(sheet('Demo_Central_Users.xlsx', 'Users')));
  expect(users.filter(u => !u.active).length).toBe(1);
});
