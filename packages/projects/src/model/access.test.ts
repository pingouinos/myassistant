import { describe, expect, it } from 'vitest';
import {
  AppUser,
  Member,
  bootstrapUsers,
  canEdit,
  canManage,
  globalRoleOf,
  normalizeCode,
  nextProjectCode,
  parseMembers,
  parseRegistry,
  parseUsers,
  projectRoleOf,
  removeMember,
  sharingChanges,
  upsertMember,
  upsertUser
} from './access';

const NOW = '2026-10-16T12:00:00.000Z';
const user = (email: string, role: 'admin' | 'member' = 'member', active = true): AppUser =>
  ({ email, name: '', role, active, updatedAt: '', updatedBy: '' });
const member = (email: string, role: Member['role']): Member => ({ email, role, updatedAt: '', updatedBy: '' });

describe('parsing', () => {
  it('reads Users, defaulting to an active member', () => {
    const users = parseUsers([['Paul@Corp.com', 'Paul', '', ''], ['', '', '', ''], ['ann@corp.com', '', 'admin', 'non']]);
    expect(users).toMatchObject([{ email: 'paul@corp.com', role: 'member', active: true }, { email: 'ann@corp.com', role: 'admin', active: false }]);
  });

  it('refuses duplicates and unknown roles rather than widening rights', () => {
    expect(() => parseUsers([['a@x.com'], ['A@x.com']])).toThrow(/deux fois/);
    expect(() => parseMembers([['a@x.com', 'owner']])).toThrow(/Rôle projet inconnu/);
  });

  it('reads the registry and needs a workbook per project', () => {
    const reg = parseRegistry([['dep', 'Déploiement', '#16a765', '', 'wb1', '', NOW, 'ann@corp.com']]);
    expect(reg[0]).toMatchObject({ code: 'DEP', name: 'Déploiement', status: 'active', workbookId: 'wb1' });
    expect(() => parseRegistry([['DEP', 'x', '', '', '']])).toThrow(/classeur du projet manquant/);
  });

  it('keeps project codes URL-safe', () => {
    expect(normalizeCode(' migr-2026 ')).toBe('MIGR-2026');
    expect(nextProjectCode([])).toBe('PRJ-00001');
    expect(nextProjectCode(['MIGR', 'PRJ-00003', 'prj-00007', 'PRJ-X'])).toBe('PRJ-00008');
    expect(normalizeCode(nextProjectCode([]))).toBe('PRJ-00001');
    expect(() => normalizeCode('a b')).toThrow();
  });
});

describe('roles', () => {
  const users = [user('ann@corp.com', 'admin'), user('paul@corp.com'), user('old@corp.com', 'member', false)];
  const members = [member('paul@corp.com', 'editor'), member('old@corp.com', 'admin')];

  it('global admins administer any project they can open', () => {
    expect(projectRoleOf('ann@corp.com', users, [])).toBe('admin');
  });

  it('members get their project role; inactive or unknown users get nothing', () => {
    expect(projectRoleOf('paul@corp.com', users, members)).toBe('editor');
    expect(projectRoleOf('old@corp.com', users, members)).toBe('none');
    expect(projectRoleOf('stranger@corp.com', users, members)).toBe('none');
    expect(globalRoleOf('', users)).toBe('none');
  });

  it('a project readable by the whole domain makes any non-deactivated reader a viewer', () => {
    expect(projectRoleOf('stranger@corp.com', users, members, true)).toBe('viewer');
    expect(projectRoleOf('paul@corp.com', users, members, true)).toBe('editor');
    expect(projectRoleOf('old@corp.com', users, members, true)).toBe('none');
    expect(projectRoleOf('', users, members, true)).toBe('none');
  });

  it('maps roles to abilities', () => {
    expect([canEdit('viewer'), canEdit('editor'), canManage('editor'), canManage('admin')]).toEqual([false, true, false, true]);
  });
});

describe('transitions', () => {
  it('makes the first installer the global admin, once', () => {
    expect(bootstrapUsers([], 'Ann@corp.com', NOW)).toMatchObject([{ email: 'ann@corp.com', role: 'admin', active: true }]);
    const existing = [user('x@corp.com', 'admin')];
    expect(bootstrapUsers(existing, 'ann@corp.com', NOW)).toBe(existing);
  });

  it('keeps at least one active global admin', () => {
    expect(() => upsertUser([user('ann@corp.com', 'admin')], { email: 'ann@corp.com', role: 'member' }, NOW, 'ann@corp.com')).toThrow(/au moins un administrateur/);
    expect(upsertUser([user('ann@corp.com', 'admin')], { email: 'paul@corp.com', role: 'member' }, NOW, 'ann@corp.com')).toHaveLength(2);
  });

  it('only adds active users as members, and keeps a project admin', () => {
    const users = [user('ann@corp.com', 'admin'), user('paul@corp.com'), user('old@corp.com', 'member', false)];
    const members = [member('ann@corp.com', 'admin')];
    expect(() => upsertMember(members, users, { email: 'old@corp.com', role: 'viewer' }, NOW, 'ann@corp.com')).toThrow(/pas un utilisateur actif/);
    expect(upsertMember(members, users, { email: 'paul@corp.com', role: 'editor' }, NOW, 'ann@corp.com')).toHaveLength(2);
    expect(() => upsertMember(members, users, { email: 'ann@corp.com', role: 'editor' }, NOW, 'ann@corp.com')).toThrow(/au moins un administrateur/);
    expect(() => removeMember(members, 'ann@corp.com')).toThrow(/au moins un administrateur/);
  });
});

describe('sharingChanges', () => {
  it('shares, changes and unshares only what the member list implies', () => {
    const before = [member('ann@corp.com', 'admin'), member('paul@corp.com', 'viewer'), member('eve@corp.com', 'editor')];
    const after = [member('ann@corp.com', 'admin'), member('paul@corp.com', 'editor'), member('zoe@corp.com', 'viewer')];
    expect(sharingChanges(before, after)).toEqual([
      { email: 'paul@corp.com', to: 'editor' },
      { email: 'zoe@corp.com', to: 'viewer' },
      { email: 'eve@corp.com', to: null }
    ]);
  });

  it('does nothing when an editor becomes admin (same Drive role)', () => {
    expect(sharingChanges([member('a@x.com', 'editor')], [member('a@x.com', 'admin')])).toEqual([]);
  });
});
