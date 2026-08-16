import { describe, expect, it } from 'vitest';
import type { Project, ProjectStatus } from '@myassistant/core';
import { automationEligibleProjectCodes } from './index';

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
