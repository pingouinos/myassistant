import { describe, expect, it } from 'vitest';
import type { DriveSourceEntry, Project, ProjectStatus } from '@myassistant/core';
import { automationEligibleProjectCodes, effectiveDriveProjectCodes, markdownFileOwner } from './index';

function project(code: string, projectStatus: ProjectStatus): Project {
  return {
    code,
    projectStatus,
    gmailLabelIds: [],
    gmailLabelNames: [],
    label: code,
    scope: '',
    startDate: '',
    endDate: '',
    spreadsheetId: '',
    parentCode: '',
    milestonesSpreadsheetId: ''
  };
}

function source(projectCodes: string[], status: 'active' | 'deleted' = 'active'): DriveSourceEntry {
  return {
    id: 'SRC-000001',
    driveId: 'drive-1',
    shortcutId: 'shortcut-1',
    itemType: 'file',
    kind: 'document',
    displayName: 'Source',
    projectCodes,
    themeCodes: [],
    subThemeCodes: [],
    createdAt: '2026-08-16T00:00:00.000Z',
    updatedAt: '2026-08-16T00:00:00.000Z',
    status
  };
}

describe('automationEligibleProjectCodes', () => {
  it('keeps only projects in progress', () => {
    expect(Array.from(automationEligibleProjectCodes([
      project('ACTIVE', 'in_progress'),
      project('PAUSED', 'paused'),
      project('COMPLETED', 'completed'),
      project('CANCELLED', 'cancelled')
    ]))).toEqual(['ACTIVE']);
  });

  it('fails closed for legacy or unknown runtime values', () => {
    const legacy = project('LEGACY', 'in_progress');
    (legacy as unknown as { projectStatus: string }).projectStatus = 'active';
    expect(Array.from(automationEligibleProjectCodes([legacy]))).toEqual([]);
  });
});

describe('effectiveDriveProjectCodes', () => {
  const projects = [project('A', 'in_progress'), project('B', 'in_progress'), project('PAUSED', 'paused')];

  it('publishes one governed document in every assigned active project', () => {
    expect(effectiveDriveProjectCodes('drive-1', 'A', projects, [source(['A', 'B'])])).toEqual(['A', 'B']);
  });

  it('filters inactive projects from a shared source', () => {
    expect(effectiveDriveProjectCodes('drive-1', 'A', projects, [source(['A', 'PAUSED'])])).toEqual(['A']);
  });

  it('never falls back to DOCUMENTS.projectCode for deleted or invalid bindings', () => {
    expect(effectiveDriveProjectCodes('drive-1', 'A', projects, [source(['A'], 'deleted')])).toEqual([]);
    expect(effectiveDriveProjectCodes('drive-1', 'A', projects, [source(['A', 'UNKNOWN'])])).toEqual([]);
  });

  it('fails closed when duplicate bindings exist for the same target', () => {
    expect(effectiveDriveProjectCodes('drive-1', 'A', projects, [source(['A']), { ...source(['B']), id: 'SRC-000002' }])).toEqual([]);
  });

  it('excludes a legacy curated shortcut until a binding is validated', () => {
    expect(effectiveDriveProjectCodes('legacy', 'A', projects, [], new Set(['legacy']))).toEqual([]);
  });

  it('keeps the legacy projection for ordinary globally scanned files', () => {
    expect(effectiveDriveProjectCodes('ordinary', 'A', projects, [])).toEqual(['A']);
  });
});

describe('markdownFileOwner', () => {
  it('resolves nested project code prefixes without retiring another project file', () => {
    expect(markdownFileOwner('A_B_THEME.md', ['A', 'A_B'])).toBe('A_B');
    expect(markdownFileOwner('INDEX_A.md', ['A', 'A_B'])).toBe('A');
    expect(markdownFileOwner('unrelated.md', ['A'])).toBeNull();
  });
});
