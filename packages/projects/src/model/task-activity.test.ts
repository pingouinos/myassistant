import { describe, expect, it } from 'vitest';
import { inputToPatch, normalizeState, toPayload, trackedChanges, TaskEntity } from './task';
import { sortActivity, splitDatedNotes, ActivityItem } from './activity';

describe('splitDatedNotes', () => {
  it('turns hand-written dated notes into dated comments', () => {
    const notes = [
      '- 14/08/2026: Ask to François how the budget is managed for travel even is the budget is budgeted at project level.',
      'Can be mitigated by putting in place a "warm room" in Toulouse to support FE activities remotely => to be proposed to Fabien, Quentin, Tatiana.',
      ' - 01/10/2026: As we cannot secure Quentin travel to FE, a 2hours working session has been planned on October 29.'
    ].join('\n');
    const out = splitDatedNotes(notes);
    expect(out.description).toBe('');
    expect(out.comments.map(c => c.date)).toEqual(['2026-08-14', '2026-10-01']);
    expect(out.comments[0].text).toMatch(/^Ask to François.*\nCan be mitigated.*Tatiana\.$/s);
    expect(out.comments[1].text).toMatch(/^As we cannot secure/);
  });

  it('keeps text before the first date as the description', () => {
    expect(splitDatedNotes('Context line\n\n5.9.2026 - follow up')).toEqual({
      description: 'Context line',
      comments: [{ date: '2026-09-05', text: 'follow up' }]
    });
  });

  it('leaves undated notes whole', () => {
    expect(splitDatedNotes('just a note')).toEqual({ description: 'just a note', comments: [] });
  });
});

describe('inputToPatch', () => {
  it('only returns fields that were sent', () => {
    expect(inputToPatch({ state: 'in progress' })).toEqual({ state: 'In progress' });
  });

  it('normalizes dates, priority, progress and owners', () => {
    const patch = inputToPatch({
      due: '27/10/2026', start: '2026-10-01', end: '', priority: 'high', progress: 140,
      owners: [{ name: 'Paul', email: 'paul@corp.com' }, { name: 'Paul', email: 'paul@corp.com' }]
    });
    expect(patch).toMatchObject({ due: '2026-10-27', start: '2026-10-01', end: '', priority: 'P1', progress: 100, owner: 'Paul' });
    expect(patch.ownerPeople).toHaveLength(1);
  });

  it('refuses an empty title and an end before the start', () => {
    expect(() => inputToPatch({ title: '  ' })).toThrow(/titre/);
    expect(() => inputToPatch({ start: '2026-10-10', end: '2026-10-01' })).toThrow(/fin/);
  });
});

describe('payload and tracking', () => {
  it('falls back to safe defaults for a row typed by hand', () => {
    const p = toPayload({ id: 'T1', title: 'x', state: '', owner: 'Ann, Bob' } as unknown as TaskEntity);
    expect(p).toMatchObject({ state: 'Not started', priority: 'P2', inPlanning: false, progress: 0, googleTaskLinked: false });
    expect(p.owners.map(o => o.name)).toEqual(['Ann', 'Bob']);
    expect(normalizeState('DONE')).toBe('Done');
  });

  it('tracks only meaningful changes to followed fields', () => {
    const before = { state: 'Not started', due: '2026-10-01', description: 'a', inPlanning: false };
    expect(trackedChanges(before, { state: 'Done', due: '2026-10-01', description: 'b', inPlanning: true })).toEqual([
      { field: 'state', before: 'Not started', after: 'Done' },
      { field: 'inPlanning', before: 'non', after: 'oui' }
    ]);
  });
});

describe('sortActivity', () => {
  it('shows the most recent first', () => {
    const item = (id: string, at: string) => ({ id, at } as ActivityItem);
    expect(sortActivity([item('a', '2026-08-14'), item('b', '2026-10-01T10:00:00Z'), item('c', '2026-10-01T10:00:00Z')]).map(i => i.id)).toEqual(['c', 'b', 'a']);
  });
});
