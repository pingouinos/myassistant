import { describe, expect, it } from 'vitest';
import type { Project, ProjectStatus } from '@myassistant/core';
import { isDriveScanEnabled } from './index';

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
