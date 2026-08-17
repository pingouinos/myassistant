import { describe, expect, it } from 'vitest';
import {
  DRIVE_SOURCE_ITEM_TYPES,
  DRIVE_SOURCE_KINDS,
  DRIVE_SOURCES_SCHEMA,
  PROJECT_STATUS_VALUES,
  isProjectAutomationEnabled,
  isValidProjectStatus,
  projectStatusOrNull,
  planLabelSyncFromGmail,
  Label
} from './types';

describe('Drive source contract', () => {
  it('exposes the supported item types and content kinds', () => {
    expect(DRIVE_SOURCE_ITEM_TYPES).toEqual(['file', 'folder']);
    expect(DRIVE_SOURCE_KINDS).toEqual(['document', 'meetingNote']);
  });

  it('persists project associations as a multi-valued field', () => {
    expect(DRIVE_SOURCES_SCHEMA.projectCodes).toEqual({
      column: 'projectCodes',
      type: 'stringArray'
    });
    expect(Object.values(DRIVE_SOURCES_SCHEMA).map(field => field.column)).toEqual([
      'id',
      'driveId',
      'shortcutId',
      'itemType',
      'kind',
      'displayName',
      'projectCodes',
      'labelCodes',
      'createdAt',
      'updatedAt',
      'status'
    ]);
  });
});

describe('project status contract', () => {
  it('exposes the complete set of stored status codes', () => {
    expect(PROJECT_STATUS_VALUES).toEqual([
      'in_progress',
      'paused',
      'completed',
      'cancelled'
    ]);
  });

  it.each(PROJECT_STATUS_VALUES)('accepts the supported status %s', status => {
    expect(isValidProjectStatus(status)).toBe(true);
  });

  it.each([
    '',
    'In progress',
    'active',
    'deployed',
    null,
    undefined,
    1
  ])('rejects an unsupported project status (%s)', status => {
    expect(isValidProjectStatus(status)).toBe(false);
  });

  it('enables automations only for in_progress', () => {
    expect(isProjectAutomationEnabled('in_progress')).toBe(true);
    expect(isProjectAutomationEnabled('paused')).toBe(false);
    expect(isProjectAutomationEnabled('completed')).toBe(false);
    expect(isProjectAutomationEnabled('cancelled')).toBe(false);
  });

  it('normalizes sheet values to a canonical status or null', () => {
    expect(projectStatusOrNull('completed')).toBe('completed');
    expect(projectStatusOrNull('')).toBeNull();
    expect(projectStatusOrNull('active')).toBeNull();
  });

  it.each(['', 'active', 'In progress', null, undefined, 1])(
    'fails closed for an absent, legacy or unknown status (%s)',
    status => {
      expect(isProjectAutomationEnabled(status)).toBe(false);
    }
  );
});

describe('planLabelSyncFromGmail', () => {
  function label(overrides: Partial<Label> = {}): Label {
    return { code: 'MIGRATION', label: 'Migration', gmailLabelId: 'Label_1', ...overrides };
  }

  it('inserts a Gmail label never imported before', () => {
    const plan = planLabelSyncFromGmail([], [label()]);
    expect(plan).toEqual({ toRename: [], toInsert: [label()], toDelete: [] });
  });

  it('renames the existing row in place when a known Gmail label id now has a different name — never a duplicate', () => {
    const existing = [label({ code: 'MIGRATION', label: 'Migration' })];
    const plan = planLabelSyncFromGmail(existing, [label({ code: 'MIGRATION_ATA92', label: 'Migration ATA92' })]);
    expect(plan.toInsert).toEqual([]);
    expect(plan.toRename).toEqual([{ rowIndex: 0, code: 'MIGRATION_ATA92', label: 'Migration ATA92' }]);
  });

  it('does nothing when the Gmail label is unchanged — a true no-op re-import', () => {
    const existing = [label()];
    const plan = planLabelSyncFromGmail(existing, [label()]);
    expect(plan).toEqual({ toRename: [], toInsert: [], toDelete: [] });
  });

  it('never matches by code/name — only by gmailLabelId, since a name can collide by coincidence', () => {
    const existing = [label({ gmailLabelId: 'Label_1' })];
    const plan = planLabelSyncFromGmail(existing, [label({ gmailLabelId: 'Label_2' })]);
    expect(plan.toRename).toEqual([]);
    expect(plan.toInsert).toEqual([label({ gmailLabelId: 'Label_2' })]);
  });

  it('ignores a manually-created row (no gmailLabelId) entirely', () => {
    const existing = [label({ gmailLabelId: '' })];
    const plan = planLabelSyncFromGmail(existing, [label({ gmailLabelId: 'Label_1' })]);
    expect(plan.toRename).toEqual([]);
    expect(plan.toInsert).toEqual([label({ gmailLabelId: 'Label_1' })]);
  });

  it('deletes a label whose gmailLabelId no longer exists in Gmail', () => {
    const existing = [
      label({ gmailLabelId: 'Label_1' }),
      label({ gmailLabelId: 'Label_2', code: 'OTHER', label: 'Other' })
    ];
    const plan = planLabelSyncFromGmail(existing, [label({ gmailLabelId: 'Label_1' })]);
    expect(plan.toRename).toEqual([]);
    expect(plan.toInsert).toEqual([]);
    expect(plan.toDelete).toEqual([1]);
  });

  it('preserves manually-created rows (no gmailLabelId) when deleting orphaned imports', () => {
    const existing = [
      label({ gmailLabelId: 'Label_1' }),
      label({ gmailLabelId: '', code: 'CUSTOM', label: 'Custom' })
    ];
    const plan = planLabelSyncFromGmail(existing, [label({ gmailLabelId: 'Label_1' })]);
    expect(plan.toDelete).toEqual([]);
  });

  it('handles multiple deletions and insertions in one sync', () => {
    const existing = [
      label({ gmailLabelId: 'Label_1' }),
      label({ gmailLabelId: 'Label_2', code: 'REMOVED', label: 'Removed' })
    ];
    const plan = planLabelSyncFromGmail(existing, [
      label({ gmailLabelId: 'Label_1' }),
      label({ gmailLabelId: 'Label_3', code: 'NEW', label: 'New' })
    ]);
    expect(plan.toDelete).toEqual([1]);
    expect(plan.toInsert).toEqual([label({ gmailLabelId: 'Label_3', code: 'NEW', label: 'New' })]);
  });
});
