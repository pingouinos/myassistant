import { describe, expect, it } from 'vitest';
import { ActivityItem } from './activity';
import { slipFacts } from './slips';

const item = (at: string, kind: 'comment' | 'change', field = '', before = '', after = '', text = '', taskId = 'T'): ActivityItem =>
  ({ id: at, taskId, at, by: 'claire@corp.com', kind, field, before, after, text, edited: false });

describe('slipFacts', () => {
  const items = [
    item('2026-09-01T09:00:00Z', 'change', 'state', 'Blocked', 'In progress'),
    item('2026-09-05T09:00:00Z', 'change', 'state', 'In progress', 'Blocked'),
    item('2026-09-05T10:00:00Z', 'comment', '', '', '', 'Export LDAP incomplet'),
    item('2026-09-08T09:00:00Z', 'change', 'end', '2026-09-12', '2026-09-22'),
    item('2026-09-09T09:00:00Z', 'change', 'end', '2026-09-22', '2026-09-20'),
    item('2026-09-16T09:00:00Z', 'change', 'state', 'Blocked', 'Waiting'),
    item('2026-09-20T09:00:00Z', 'change', 'state', 'Waiting', 'Done'),
    item('2026-09-25T09:00:00Z', 'comment', '', '', '', 'Clos'),
    item('2026-09-06T09:00:00Z', 'change', 'due', '2026-09-10', '2026-09-30', '', 'U')
  ];

  it('compte les reports, les jours bloqués et en attente, et garde le dernier commentaire de la fenêtre', () => {
    const f = slipFacts(items, '2026-09-02T00:00:00Z', '2026-09-24T00:00:00Z', '2026-10-30T00:00:00Z');
    expect(f.T).toEqual({ postponed: 1, blockedDays: 11, waitingDays: 4, lastComment: { at: '2026-09-05T10:00:00Z', by: 'claire@corp.com', text: 'Export LDAP incomplet' } });
    expect(f.U.postponed).toBe(1);
  });

  it('part du statut connu avant la fenêtre et compte jusqu\'à maintenant sans fin de fenêtre', () => {
    const f = slipFacts([item('2026-09-01T00:00:00Z', 'change', 'state', 'In progress', 'Blocked')], '2026-09-10T00:00:00Z', '', '2026-09-13T00:00:00Z');
    expect(f.T.blockedDays).toBe(3);
  });
});
