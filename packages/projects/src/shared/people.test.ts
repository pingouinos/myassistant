import { describe, expect, it } from 'vitest';
import { directoryErrorHint, toCurrentUser, toDirectoryPeople } from './people';

describe('toDirectoryPeople', () => {
  it('keeps the primary name and email of each person', () => {
    expect(toDirectoryPeople([{
      names: [{ displayName: 'Old' }, { displayName: 'Diana Andronachi', metadata: { primary: true } }],
      emailAddresses: [{ value: 'diana@example.com' }]
    }])).toEqual([{ name: 'Diana Andronachi', email: 'diana@example.com' }]);
  });

  it('falls back to the email, drops empty entries and duplicates', () => {
    expect(toDirectoryPeople([
      { emailAddresses: [{ value: 'x@example.com' }] },
      { names: [{ displayName: 'X' }], emailAddresses: [{ value: 'X@example.com' }] },
      {}
    ])).toEqual([{ name: 'x@example.com', email: 'x@example.com' }]);
    expect(toDirectoryPeople(undefined)).toEqual([]);
  });
});

describe('directoryErrorHint', () => {
  it('explains a missing authorization', () => {
    expect(directoryErrorHint('Request had insufficient authentication scopes.')).toMatch(/appsscript\.json/);
  });
});

describe('toCurrentUser', () => {
  it('takes the name and real photo of the matching person', () => {
    expect(toCurrentUser('Seb@Example.com', [
      { names: [{ displayName: 'Other' }], emailAddresses: [{ value: 'other@example.com' }], photos: [{ url: 'x' }] },
      { names: [{ displayName: 'Sébastien C' }], emailAddresses: [{ value: 'seb@example.com' }], photos: [{ url: 'https://photo', metadata: { primary: true } }] }
    ])).toEqual({ email: 'seb@example.com', name: 'Sébastien C', photoUrl: 'https://photo' });
  });

  it('ignores a generic photo and falls back to the email', () => {
    expect(toCurrentUser('seb@example.com', [
      { emailAddresses: [{ value: 'seb@example.com' }], photos: [{ url: 'https://generic', default: true }] }
    ])).toEqual({ email: 'seb@example.com', name: 'seb@example.com', photoUrl: '' });
    expect(toCurrentUser('seb@example.com', undefined)).toEqual({ email: 'seb@example.com', name: 'seb@example.com', photoUrl: '' });
  });
});
