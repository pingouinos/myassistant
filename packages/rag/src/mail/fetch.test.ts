import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ resolvePermanentLabelId: vi.fn() }));

vi.mock('./labels', () => ({
  listActiveProjectLabels: () => [],
  resolvePermanentLabelId: mocks.resolvePermanentLabelId
}));

vi.mock('@myassistant/core', () => ({
  getConfig: () => ({
    mailPermanentLabel: 'PLM/Permanent',
    mailWindowDays: 30
  }),
  Referentiel: {},
  threadsRepo: vi.fn(),
  emailsRepo: vi.fn(),
  DriveIndex: {}
}));

import { fetchAndIngestMailThreads } from './fetch';

describe('fetchAndIngestMailThreads project guard', () => {
  beforeEach(() => mocks.resolvePermanentLabelId.mockClear());

  it('returns an empty result before any Gmail label lookup when no project is in progress', () => {
    expect(fetchAndIngestMailThreads()).toEqual({
      threadsUpdated: 0,
      messagesIngested: 0,
      promoted: 0,
      windowExits: [],
      skippedNotWhitelisted: 0
    });
    expect(mocks.resolvePermanentLabelId).not.toHaveBeenCalled();
  });
});
