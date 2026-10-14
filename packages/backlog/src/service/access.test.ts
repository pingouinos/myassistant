import { describe, it, expect } from 'vitest';
import { resolveBacklogRole } from './access';

describe('backlog access', () => {
  const owner = 'Seb@Example.com';
  it('gives full rights to the owner only', () => {
    expect(resolveBacklogRole('seb@example.com', owner, [])).toBe('owner');
    expect(resolveBacklogRole('ana@example.com', owner, [])).toBe('none');
  });

  it('lets listed readers and whole domains view', () => {
    const readers = ['ana@example.com', '@team.org'];
    expect(resolveBacklogRole('ANA@example.com', owner, readers)).toBe('reader');
    expect(resolveBacklogRole('bob@team.org', owner, readers)).toBe('reader');
    expect(resolveBacklogRole('bob@other.org', owner, readers)).toBe('none');
    expect(resolveBacklogRole('bob@sub.team.org', owner, readers)).toBe('none');
  });

  it('denies an unknown identity', () => {
    expect(resolveBacklogRole('', owner, ['@example.com'])).toBe('none');
  });
});
