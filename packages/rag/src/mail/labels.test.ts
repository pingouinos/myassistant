import { describe, expect, it } from 'vitest';
import type { Project, ProjectStatus } from '@myassistant/core';
import { activeProjectLabels } from './labels';

function project(code: string, projectStatus: ProjectStatus, gmailLabelIds: string[]): Project {
  return {
    code,
    projectStatus,
    gmailLabelIds,
    label: code,
    scope: '',
    startDate: '',
    endDate: '',
    gmailLabelNames: [],
    spreadsheetId: '',
    parentCode: '',
    milestonesSpreadsheetId: ''
  };
}

describe('activeProjectLabels', () => {
  it('returns every Gmail label of projects in progress', () => {
    const labels = activeProjectLabels([
      project('ACTIVE', 'in_progress', ['Label_1', 'Label_2']),
      project('WITHOUT_LABEL', 'in_progress', [])
    ]);

    expect(labels.map(label => [label.project.code, label.labelId])).toEqual([
      ['ACTIVE', 'Label_1'],
      ['ACTIVE', 'Label_2']
    ]);
  });

  it.each(['paused', 'completed', 'cancelled'] as const)(
    'does not scan Gmail labels when the project is %s',
    projectStatus => {
      expect(activeProjectLabels([project('INACTIVE', projectStatus, ['Label_1'])])).toEqual([]);
    }
  );

  it('fails closed for a legacy or unknown runtime value', () => {
    const legacy = project('LEGACY', 'in_progress', ['Label_1']);
    (legacy as unknown as { projectStatus: string }).projectStatus = 'active';
    expect(activeProjectLabels([legacy])).toEqual([]);
  });
});
