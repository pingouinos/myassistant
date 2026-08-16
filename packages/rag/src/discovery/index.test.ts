import { describe, expect, it } from 'vitest';
import type { DriveSourceEntry, Project, ProjectStatus } from '@myassistant/core';
import { governedSourceEligibility, isDriveScanEnabled } from './index';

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

describe('isDriveScanEnabled', () => {
  it('enables the global Drive scan when at least one project is in progress', () => {
    expect(isDriveScanEnabled([
      project('PAUSED', 'paused'),
      project('ACTIVE', 'in_progress')
    ])).toBe(true);
  });

  it('disables the global Drive scan when no project is in progress', () => {
    expect(isDriveScanEnabled([
      project('PAUSED', 'paused'),
      project('COMPLETED', 'completed'),
      project('CANCELLED', 'cancelled')
    ])).toBe(false);
  });

  it('fails closed for empty, legacy and unknown runtime values', () => {
    const legacy = project('LEGACY', 'in_progress');
    (legacy as unknown as { projectStatus: string }).projectStatus = '';
    expect(isDriveScanEnabled([legacy])).toBe(false);
  });
});

describe('governedSourceEligibility', () => {
  it('reads a shared source once when at least one assigned project is active', () => {
    expect(governedSourceEligibility(
      source(['ACTIVE', 'PAUSED']),
      [project('ACTIVE', 'in_progress'), project('PAUSED', 'paused')]
    )).toEqual({ eligibleProjectCodes: ['ACTIVE'], valid: true, reason: 'eligible' });
  });

  it('does not enable inactive or deleted sources', () => {
    expect(governedSourceEligibility(source(['PAUSED']), [project('PAUSED', 'paused')]).reason).toBe('inactive');
    expect(governedSourceEligibility(source(['ACTIVE'], 'deleted'), [project('ACTIVE', 'in_progress')]).reason).toBe('deleted');
  });

  it('fails closed if even one assigned project code is unknown', () => {
    expect(governedSourceEligibility(
      source(['ACTIVE', 'UNKNOWN']),
      [project('ACTIVE', 'in_progress')]
    )).toEqual({ eligibleProjectCodes: [], valid: false, reason: 'unknown_project' });
  });

  it('rejects an unassigned source before any target access', () => {
    expect(governedSourceEligibility(source([]), [project('ACTIVE', 'in_progress')]).reason).toBe('unassigned');
  });
});
