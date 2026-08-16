import { describe, expect, it } from 'vitest';
import {
  DRIVE_SOURCE_ITEM_TYPES,
  DRIVE_SOURCE_KINDS,
  DRIVE_SOURCES_SCHEMA,
  PROJECT_STATUS_VALUES,
  isProjectAutomationEnabled,
  isValidProjectStatus,
  projectStatusOrNull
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
      'themeCodes',
      'subThemeCodes',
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
