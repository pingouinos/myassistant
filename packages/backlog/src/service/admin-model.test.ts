import { describe, expect, it } from 'vitest';
import {
  parseUsers, parseMembers, globalRoleOf, projectRoleOf, upsertUser, removeUser, upsertMember, removeMember, AppUser, ProjectMember
} from './admin-model';

const DEP = 'owner@example.com';
const user = (email: string, role: 'admin' | 'member' = 'member', active = true): AppUser => ({ email, name: '', role, active, updatedAt: '', updatedBy: '' });
const member = (projectLabelId: string, email: string, role: 'admin' | 'editor' | 'viewer'): ProjectMember => ({ projectLabelId, project: '', email, role, updatedAt: '', updatedBy: '' });

describe('parseUsers / parseMembers', () => {
  it('reads rows, skips blank ones, defaults to an active member', () => {
    expect(parseUsers([['Paul@Example.com', 'Paul', '', ''], ['', '', '', ''], ['ann@example.com', 'Ann', 'admin', false]])).toEqual([
      { email: 'paul@example.com', name: 'Paul', role: 'member', active: true, updatedAt: '', updatedBy: '' },
      { email: 'ann@example.com', name: 'Ann', role: 'admin', active: false, updatedAt: '', updatedBy: '' }
    ]);
  });

  it('refuses duplicates, bad addresses and unknown roles', () => {
    expect(() => parseUsers([['a@example.com'], ['A@example.com']])).toThrow(/deux fois/);
    expect(() => parseUsers([['nope']])).toThrow(/ligne 2/);
    expect(() => parseMembers([['L1', 'P', 'a@example.com', 'boss']])).toThrow(/Rôle projet/);
    expect(() => parseMembers([['L1', 'P', 'a@example.com', 'editor'], ['L1', 'P', 'a@example.com', 'viewer']])).toThrow(/deux fois/);
  });
});

describe('roles', () => {
  const users = [user('ann@example.com', 'admin'), user('paul@example.com'), user('old@example.com', 'member', false)];
  const members = [member('L1', 'paul@example.com', 'editor'), member('L1', 'old@example.com', 'admin')];

  it('the deployer is always admin; unknown or inactive users have no role', () => {
    expect(globalRoleOf('OWNER@example.com', DEP, [])).toBe('admin');
    expect(globalRoleOf('ann@example.com', DEP, users)).toBe('admin');
    expect(globalRoleOf('paul@example.com', DEP, users)).toBe('member');
    expect(globalRoleOf('old@example.com', DEP, users)).toBe('none');
    expect(globalRoleOf('x@example.com', DEP, users)).toBe('none');
    expect(globalRoleOf('', DEP, users)).toBe('none');
  });

  it('project role comes from membership, global admins administer every project', () => {
    expect(projectRoleOf('ann@example.com', DEP, users, members, 'L2')).toBe('admin');
    expect(projectRoleOf('paul@example.com', DEP, users, members, 'L1')).toBe('editor');
    expect(projectRoleOf('paul@example.com', DEP, users, members, 'L2')).toBe('none');
    expect(projectRoleOf('old@example.com', DEP, users, members, 'L1')).toBe('none');
  });
});

describe('changes', () => {
  it('adds and updates users, keeping a known name', () => {
    let users = upsertUser([], { email: 'Paul@example.com', name: 'Paul', role: 'member' }, DEP, 'now', 'owner@example.com');
    users = upsertUser(users, { email: 'paul@example.com', role: 'admin', active: false }, DEP, 'later', 'owner@example.com');
    expect(users).toEqual([{ email: 'paul@example.com', name: 'Paul', role: 'admin', active: false, updatedAt: 'later', updatedBy: 'owner@example.com' }]);
  });

  it('never demotes, deactivates or removes the deployer', () => {
    expect(() => upsertUser([], { email: DEP, role: 'member' }, DEP, '', '')).toThrow(/reste administrateur/);
    expect(() => upsertUser([], { email: DEP, role: 'admin', active: false }, DEP, '', '')).toThrow(/reste administrateur/);
    expect(() => removeUser([user(DEP, 'admin')], [], DEP, DEP)).toThrow(/ne peut pas être retiré/);
  });

  it('removing a user also removes their memberships', () => {
    const res = removeUser([user('paul@example.com')], [member('L1', 'paul@example.com', 'viewer'), member('L1', 'ann@example.com', 'admin')], 'paul@example.com', DEP);
    expect(res.users).toEqual([]);
    expect(res.members.map(m => m.email)).toEqual(['ann@example.com']);
  });

  it('a member must be a user first; roles can change; removal checks presence', () => {
    expect(() => upsertMember([], [], { projectLabelId: 'L1', email: 'x@example.com', role: 'viewer' }, DEP, '', '')).toThrow(/pas encore un utilisateur/);
    let members = upsertMember([], [user('paul@example.com')], { projectLabelId: 'L1', project: 'PLM', email: 'paul@example.com', role: 'viewer' }, DEP, 'now', DEP);
    members = upsertMember(members, [user('paul@example.com')], { projectLabelId: 'L1', email: 'paul@example.com', role: 'admin' }, DEP, 'later', DEP);
    expect(members).toHaveLength(1);
    expect(members[0].role).toBe('admin');
    expect(upsertMember([], [], { projectLabelId: 'L1', email: DEP, role: 'admin' }, DEP, '', '')).toHaveLength(1);
    expect(removeMember(members, 'L1', 'paul@example.com')).toEqual([]);
    expect(() => removeMember(members, 'L2', 'paul@example.com')).toThrow(/n'est pas membre/);
  });
});
