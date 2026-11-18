import { describe, expect, it } from 'vitest';
import { chipCell, cleanOwners, ownersFromText, planOwnerChips, addedOwners } from './owners';

const DIANA = { name: 'Diana Andronachi', email: 'diana@example.com' };

describe('chipCell', () => {
  it('puts an @ placeholder for each person with an email, the name otherwise', () => {
    expect(chipCell([DIANA, { name: 'Seb', email: '' }, { name: 'Paul', email: 'paul@example.com' }])).toEqual({
      text: '@, Seb, @',
      runs: [{ startIndex: 0, email: 'diana@example.com' }, { startIndex: 8, email: 'paul@example.com' }]
    });
  });

  it('is null when nobody comes from the directory', () => {
    expect(chipCell(ownersFromText('Seb; Diana'))).toBeNull();
  });
});

describe('cleanOwners', () => {
  it('drops blanks and duplicates', () => {
    expect(cleanOwners([DIANA, { name: ' ', email: '' }, { name: 'Diana', email: 'DIANA@example.com' }, { name: 'Seb', email: '' }]))
      .toEqual([DIANA, { name: 'Seb', email: '' }]);
  });
});

describe('planOwnerChips', () => {
  it('rewrites chips a text write erased', () => {
    expect(planOwnerChips([{ id: 'A', people: [DIANA], chipEmails: [] }]).write).toEqual([{ id: 'A', people: [DIANA] }]);
  });

  it('leaves cells whose chips match, and plain-text owners', () => {
    const plan = planOwnerChips([
      { id: 'A', people: [DIANA], chipEmails: ['diana@example.com'] },
      { id: 'B', people: ownersFromText('Seb'), chipEmails: [] }
    ]);
    expect(plan).toEqual({ write: [], adopt: [] });
  });

  it('adopts chips added by hand in the Sheet', () => {
    expect(planOwnerChips([{ id: 'A', people: [DIANA], chipEmails: ['diana@example.com', 'paul@example.com'] }]).adopt)
      .toEqual([{ id: 'A', people: [DIANA, { name: 'paul@example.com', email: 'paul@example.com' }] }]);
  });
});

describe('addedOwners', () => {
  it('keeps new people with an e-mail, not oneself', () => {
    const a = { name: 'A', email: 'a@x.com' };
    const b = { name: 'B', email: 'B@x.com' };
    expect(addedOwners([a], [a, b, { name: 'Me', email: 'me@x.com' }, { name: 'Free', email: '' }], 'ME@x.com')).toEqual([b]);
    expect(addedOwners([{ name: 'B', email: 'b@x.com' }], [b], '')).toEqual([]);
  });
});
