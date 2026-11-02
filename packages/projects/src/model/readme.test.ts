import { describe, expect, it } from 'vitest';
import { asText, buildReadme, cleanDescription, readmeLang } from './readme';
import { TASKS_HEADERS } from './schema';

const base = {
  code: 'MIGR', name: 'Migration', description: '', lang: 'fr' as const, generatedOn: '2026-11-02', schemaVersion: 10,
  workingDays: [1, 2, 3, 4, 5], fields: [], tags: []
};

describe('README tab', () => {
  it('documents every Tasks column, in both languages', () => {
    (['fr', 'en'] as const).forEach(lang => {
      const labels = buildReadme({ ...base, lang }).map(r => r.label).join(', ');
      TASKS_HEADERS.forEach(h => expect(labels.split(/, /)).toContain(h));
    });
  });

  it('puts the description first, then the project fields, tags and working days', () => {
    const rows = buildReadme({
      ...base,
      description: 'Objectif : migrer le SI',
      fields: [{ id: 'F-1', name: 'Coût', type: 'number', options: [], onCard: true }, { id: 'F-2', name: 'Lot', type: 'select', options: ['A', 'B'], onCard: false }],
      tags: ['Infra', 'Risque']
    });
    expect(rows[0]).toEqual({ label: 'Projet MyAssistant MIGR : Migration', text: '', section: true });
    expect(rows[3].text).toBe('Objectif : migrer le SI');
    expect(rows).toContainEqual({ label: 'F-1', text: 'Coût ; nombre ; affiché sur la carte' });
    expect(rows).toContainEqual({ label: 'F-2', text: 'Lot ; liste ; valeurs : A, B' });
    expect(rows).toContainEqual({ label: '', text: 'Infra, Risque' });
    expect(rows[rows.length - 1].text).toMatch(/^lundi, mardi, mercredi, jeudi, vendredi\. /);
  });

  it('says when there is no description, field or tag', () => {
    const texts = buildReadme({ ...base, lang: 'en' }).map(r => r.text);
    expect(texts).toContain('(No description yet.)');
    expect(texts.filter(t => t === 'None.')).toHaveLength(2);
  });

  it('cleans the description and keeps formulas out', () => {
    expect(cleanDescription('  a\r\nb\rc  ')).toBe('a\nb\nc');
    expect(cleanDescription(undefined)).toBe('');
    expect(() => cleanDescription('x'.repeat(20001))).toThrow(/trop longue/);
    expect(asText('=SUM(A1)')).toBe('\'=SUM(A1)');
    expect(asText('-1')).toBe('\'-1');
    expect(asText('Texte')).toBe('Texte');
    expect(readmeLang('EN')).toBe('en');
    expect(readmeLang('de')).toBe('fr');
  });
});
