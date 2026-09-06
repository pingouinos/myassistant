import { describe, expect, it } from 'vitest';
import type { Project, ProjectStatus } from '@myassistant/core';
import { activeProjectLabels, projectCodesForLabelIds, projectLabels, sanitizeLabelCode } from './labels';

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

describe('multi-project label resolution', () => {
  const projects = [
    project('B', 'paused', ['Label_B', 'Shared']),
    project('A', 'in_progress', ['Label_A', 'Shared']),
    project('C', 'completed', [])
  ];

  it('keeps routing labels from active and inactive projects', () => {
    expect(projectLabels(projects).map(label => [label.project.code, label.labelId])).toEqual([
      ['B', 'Label_B'],
      ['B', 'Shared'],
      ['A', 'Label_A'],
      ['A', 'Shared']
    ]);
  });

  it('resolves every known project independently of status, deduplicated and sorted', () => {
    expect(projectCodesForLabelIds(projects, ['Label_B', 'Shared', 'unknown', 'Label_B'])).toEqual(['A', 'B']);
  });

  it('does not infer a project from an unknown label', () => {
    expect(projectCodesForLabelIds(projects, ['unknown'])).toEqual([]);
  });
});

describe('sanitizeLabelCode', () => {
  it('flattens a nested Gmail label into one code', () => {
    expect(sanitizeLabelCode('Projets/Migration')).toBe('PROJETS_MIGRATION');
  });

  it('strips accents', () => {
    expect(sanitizeLabelCode('Réunions équipe')).toBe('REUNIONS_EQUIPE');
  });

  it('collapses punctuation/whitespace runs and trims leading/trailing underscores', () => {
    expect(sanitizeLabelCode('  weird!! name__')).toBe('WEIRD_NAME');
  });

  it('returns an empty string for a name with no usable character', () => {
    expect(sanitizeLabelCode('###')).toBe('');
  });
});
