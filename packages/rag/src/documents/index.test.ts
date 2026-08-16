import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CuratedSource } from '../sources';

const mocks = vi.hoisted(() => ({
  documents: [] as Array<Record<string, unknown>>,
  driveSources: [] as Array<Record<string, unknown>>,
  curatedSources: [] as CuratedSource[]
}));

vi.mock('@myassistant/core', () => ({
  Referentiel: {
    themes: () => [],
    subThemes: () => [],
    software: () => [],
    projects: () => [
      { code: 'ALPHA', label: 'Projet Alpha' },
      { code: 'BETA', label: 'Projet Beta' }
    ],
    docTypes: () => [{ code: 'NOTE_REUNION', label: 'Note de réunion' }],
    documents: () => mocks.documents,
    driveSources: () => mocks.driveSources
  }
}));

vi.mock('../sources', () => ({
  listCuratedSources: () => mocks.curatedSources
}));

import { buildDocumentSummaries } from '.';

function documentEntry(driveId: string, title: string): Record<string, unknown> {
  return {
    id: `DOC-${driveId}`,
    driveId,
    url: `https://drive.google.com/open?id=${driveId}`,
    title,
    typeCode: 'DOC',
    projectCode: 'ALPHA',
    themes: [],
    subThemes: [],
    software: [],
    documentStatus: 'active',
    confidentiality: 'normal',
    scanDate: '2026-08-16T10:00:00.000Z'
  };
}

function individualSource(targetId: string, projectCodes: string[]): CuratedSource {
  return {
    sourceId: `SRC-${targetId}`,
    shortcutId: `shortcut-${targetId}`,
    targetId,
    targetName: `Source ${targetId}`,
    targetMimeType: 'application/vnd.google-apps.document',
    targetUrl: `https://drive.google.com/open?id=${targetId}`,
    addedAt: '2026-08-16T09:00:00.000Z',
    kind: 'document',
    projectCodes,
    themeCodes: [],
    subThemeCodes: [],
    assigned: projectCodes.length > 0,
    broken: false,
    shortcutMissing: false
  };
}

describe('buildDocumentSummaries', () => {
  beforeEach(() => {
    mocks.documents = [];
    mocks.driveSources = [];
    mocks.curatedSources = [];
  });

  it('includes unscanned individual sources in the unified document list', () => {
    mocks.curatedSources = [individualSource('pending', ['BETA'])];

    const summaries = buildDocumentSummaries();

    expect(summaries).toHaveLength(1);
    expect(summaries[0]).toMatchObject({
      driveId: 'pending',
      sourceOrigin: 'individual',
      sourceKey: 'SRC-pending',
      explored: false,
      projectCodes: ['BETA'],
      projectLabels: ['Projet Beta']
    });
  });

  it('keeps a broken legacy shortcut visible so it can be fixed or removed', () => {
    mocks.curatedSources = [{
      ...individualSource('', []),
      sourceId: '',
      shortcutId: 'broken-shortcut',
      broken: true
    }];

    expect(buildDocumentSummaries()[0]).toMatchObject({
      sourceOrigin: 'individual',
      sourceKey: 'broken-shortcut',
      explored: false,
      broken: true
    });
  });

  it('merges an explored individual source without duplicating its document', () => {
    mocks.documents = [
      documentEntry('global', 'Document global'),
      documentEntry('individual', 'Document individuel')
    ];
    mocks.curatedSources = [
      individualSource('individual', ['ALPHA', 'BETA']),
      individualSource('pending', ['BETA'])
    ];

    const summaries = buildDocumentSummaries();

    expect(summaries).toHaveLength(3);
    expect(summaries.find(row => row.driveId === 'global')).toMatchObject({
      sourceOrigin: 'gdrive',
      explored: true
    });
    expect(summaries.find(row => row.driveId === 'individual')).toMatchObject({
      sourceOrigin: 'individual',
      explored: true,
      projectCodes: ['ALPHA', 'BETA']
    });
  });
});
