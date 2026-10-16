import { describe, expect, it } from 'vitest';
import { pickDirectoryMatch, planOwnerResolution, ownersWithoutEmail, ownerNameKey } from './owners';

const diana = { name: 'Diana Martin', email: 'diana.martin@example.com' };
const didier = { name: 'Didier Martin', email: 'didier.martin@example.com' };

describe('pickDirectoryMatch', () => {
  it('takes the only person the directory returns', () => {
    expect(pickDirectoryMatch('DIANA MARTIN', [diana])).toEqual(diana);
  });

  it('takes the one whose name matches when several come back', () => {
    expect(pickDirectoryMatch('didier martin', [diana, didier])).toEqual(didier);
  });

  it('gives up when the name is ambiguous or unknown', () => {
    expect(pickDirectoryMatch('Martin', [diana, didier])).toBeNull();
    expect(pickDirectoryMatch('Nobody', [])).toBeNull();
  });
});

describe('planOwnerResolution', () => {
  it('fills the email of names found and leaves the others', () => {
    const found = new Map([[ownerNameKey('DIANA MARTIN'), diana]]);
    const plan = planOwnerResolution([
      { id: 'A1', people: [{ name: 'DIANA MARTIN', email: '' }, { name: 'Inconnu', email: '' }] },
      { id: 'A2', people: [{ name: 'Inconnu', email: '' }] }
    ], found);
    expect(plan).toEqual([{ id: 'A1', people: [diana, { name: 'Inconnu', email: '' }] }]);
  });
});

describe('ownersWithoutEmail', () => {
  it('lists each name without email once, ignoring case and accents', () => {
    expect(ownersWithoutEmail([
      { people: [{ name: 'Sébastien Couet', email: '' }, diana] },
      { people: [{ name: 'SEBASTIEN COUET', email: '' }] }
    ])).toEqual(['Sébastien Couet']);
  });
});
