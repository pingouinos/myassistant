import { describe, expect, it } from 'vitest';
import { watcherMails } from './watchers';

describe('watcherMails', () => {
  const ann = { name: 'Ann', email: 'ann@corp.com' };
  const bob = { name: 'Bob', email: 'Bob@corp.com' };

  it('sends one mail per watcher, listing every card they follow', () => {
    const mails = watcherMails([
      { id: 'T-1', watchers: [ann, bob] },
      { id: 'T-2', watchers: [{ name: 'Bob', email: 'bob@corp.com ' }] },
      { id: 'T-3', watchers: null }
    ], 'me@corp.com');
    expect(mails).toEqual([
      { person: ann, taskIds: ['T-1'] },
      { person: { name: 'Bob', email: 'Bob@corp.com' }, taskIds: ['T-1', 'T-2'] }
    ]);
  });

  it('never mails the person who closes the cards, nor watchers without an e-mail', () => {
    const mails = watcherMails([{ id: 'T-1', watchers: [ann, { name: 'Free text', email: '' }] }], 'ANN@corp.com');
    expect(mails).toEqual([]);
  });
});
