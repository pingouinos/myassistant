import { describe, expect, it } from 'vitest';
import type { DriveSourceEntry, Project, ProjectStatus } from '@myassistant/core';
import { applySourceBudget, automationEligibleProjectCodes, effectiveDriveProjectCodes, estimateTokens, markdownFileOwner } from './index';
import type { BudgetCollector } from './index';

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
    labelCodes: [],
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

describe('applySourceBudget', () => {
  function collector(tokensPerSource: number): BudgetCollector {
    return { tokensPerSource, truncated: new Map(), weights: new Map() };
  }

  // 10 lignes de 100 caractères ≈ 1000 caractères ≈ 286 tokens à 3,5 c/token.
  const longText = Array.from({ length: 10 }, (_, i) => `${i}`.repeat(100)).join('\n');

  it('leaves a source under budget untouched and still weighs it', () => {
    const budget = collector(1000);
    expect(applySourceBudget('DOC-1', 'Court', 'url', longText, budget)).toBe(longText);
    expect(budget.truncated.size).toBe(0);
    expect(budget.weights.get('DOC-1')!.tokens).toBe(estimateTokens(longText));
  });

  it('treats a zero budget as "no cap" rather than "cut everything"', () => {
    const budget = collector(0);
    expect(applySourceBudget('DOC-1', 'Illimité', 'url', longText, budget)).toBe(longText);
    expect(budget.truncated.size).toBe(0);
  });

  it('cuts at a line boundary and marks the truncation in the output', () => {
    const budget = collector(100);
    const out = applySourceBudget('DOC-1', 'Long', 'https://drive/1', longText, budget);

    expect(out).toContain('[EXTRAIT TRONQUÉ]');
    expect(out).toContain('https://drive/1');
    // Le texte conservé s'arrête net sur une fin de ligne, jamais au milieu.
    const kept = out.split('\n\n> **[EXTRAIT TRONQUÉ]**')[0];
    expect(longText.startsWith(kept)).toBe(true);
    expect(longText[kept.length]).toBe('\n');
  });

  it('reports what was kept and what was dropped', () => {
    const budget = collector(100);
    applySourceBudget('DOC-1', 'Long', 'url', longText, budget);

    const truncated = budget.truncated.get('DOC-1')!;
    expect(truncated.keptTokens).toBeLessThanOrEqual(100);
    expect(truncated.droppedTokens).toBeGreaterThan(0);
    expect(truncated.keptTokens + truncated.droppedTokens).toBe(estimateTokens(longText));
    // Le poids retenu est celui réellement publié, pas celui d'avant la coupe.
    expect(budget.weights.get('DOC-1')!.tokens).toBe(truncated.keptTokens);
  });
});

describe('estimateTokens', () => {
  it('uses the conservative French ratio of §6.4, not the English one', () => {
    expect(estimateTokens('a'.repeat(350))).toBe(100);
  });
});
