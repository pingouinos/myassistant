import { describe, expect, it } from 'vitest';
import {
  assertHasAdministrator,
  deleteProjectMemberFromList,
  normalizeMemberEmail,
  normalizeProjectRole,
  parseProjectMemberRows,
  resolveProjectRole,
  roleCanAdminister,
  roleCanEdit,
  upsertProjectMemberList,
  type ProjectMember
} from './access';

const members: ProjectMember[] = [
  { email: 'admin@example.com', role: 'admin', updatedAt: '', updatedBy: '' },
  { email: 'editor@example.com', role: 'editor', updatedAt: '', updatedBy: '' },
  { email: 'viewer@example.com', role: 'viewer', updatedAt: '', updatedBy: '' }
];

describe('planner project access', () => {
  it('normalizes emails and accepts the three supported roles', () => {
    expect(normalizeMemberEmail(' Alice@Example.com ')).toBe('alice@example.com');
    expect(normalizeProjectRole('ADMIN')).toBe('admin');
    expect(normalizeProjectRole('editor')).toBe('editor');
    expect(normalizeProjectRole('viewer')).toBe('viewer');
  });

  it('rejects malformed emails and unknown roles', () => {
    expect(() => normalizeMemberEmail('not-an-email')).toThrow(/valid email/i);
    expect(() => normalizeProjectRole('owner')).toThrow(/invalid project role/i);
  });

  it('reads legacy Admins rows as administrators', () => {
    expect(parseProjectMemberRows([['Alice@Example.com'], ['bob@example.com']], true)).toEqual([
      { email: 'alice@example.com', role: 'admin', updatedAt: '', updatedBy: '' },
      { email: 'bob@example.com', role: 'admin', updatedAt: '', updatedBy: '' }
    ]);
  });

  it('fails closed on duplicate members or invalid Users rows', () => {
    expect(() => parseProjectMemberRows([
      ['alice@example.com', 'admin'],
      ['ALICE@example.com', 'viewer']
    ])).toThrow(/duplicate/i);
    expect(() => parseProjectMemberRows([['alice@example.com', 'owner']])).toThrow(/invalid project role/i);
  });

  it('keeps legacy open mode permissive and managed mode fail-closed', () => {
    expect(resolveProjectRole('open', [], '')).toBe('admin');
    expect(resolveProjectRole('managed', members, 'editor@example.com')).toBe('editor');
    expect(resolveProjectRole('managed', members, 'unknown@example.com')).toBe('viewer');
    expect(roleCanEdit('admin')).toBe(true);
    expect(roleCanEdit('editor')).toBe(true);
    expect(roleCanEdit('viewer')).toBe(false);
    expect(roleCanAdminister('editor')).toBe(false);
  });

  it('adds and updates members while keeping an administrator', () => {
    const added = upsertProjectMemberList(members, { email: 'new@example.com', role: 'editor' }, '2026-09-12T12:00:00.000Z', 'admin@example.com');
    expect(added.find(member => member.email === 'new@example.com')?.role).toBe('editor');

    const updated = upsertProjectMemberList(added, { email: 'new@example.com', role: 'viewer' }, '2026-09-12T13:00:00.000Z', 'admin@example.com');
    expect(updated.find(member => member.email === 'new@example.com')?.role).toBe('viewer');
  });

  it('prevents deletion or demotion of the last administrator', () => {
    const onlyAdmin = [members[0], members[1]];
    expect(() => deleteProjectMemberFromList(onlyAdmin, 'admin@example.com')).toThrow(/at least one administrator/i);
    expect(() => upsertProjectMemberList(onlyAdmin, { email: 'admin@example.com', role: 'viewer' }, '', '')).toThrow(/at least one administrator/i);
    expect(() => assertHasAdministrator([members[1], members[2]])).toThrow(/at least one administrator/i);
  });

  it('allows self-removal when another administrator remains', () => {
    const twoAdmins = [members[0], { ...members[1], role: 'admin' as const }];
    expect(deleteProjectMemberFromList(twoAdmins, 'admin@example.com')).toEqual([
      { ...members[1], role: 'admin' }
    ]);
  });
});
