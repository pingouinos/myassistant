import { describe, expect, it } from 'vitest';
import type { ClassificationRule } from '@myassistant/core';
import { classifyDocumentWithRules } from './index';

function rule(overrides: Partial<ClassificationRule> & Pick<ClassificationRule, 'field' | 'pattern' | 'value'>): ClassificationRule {
  return { id: 'CLS-1', active: true, ...overrides };
}

describe('classifyDocumentWithRules', () => {
  it('assigns projectCode on the first matching rule, ignoring later matches', () => {
    const rules = [
      rule({ field: 'projectCode', pattern: 'Windchill', value: 'MIGRATION_PLM' }),
      rule({ field: 'projectCode', pattern: 'Windchill', value: 'OTHER_PROJECT' })
    ];
    const result = classifyDocumentWithRules({ title: 'Windchill rollout plan', text: '' }, rules);
    expect(result.projectCode).toBe('MIGRATION_PLM');
  });

  it('collects themes/subThemes/software as deduplicated arrays', () => {
    const rules = [
      rule({ field: 'themes', pattern: 'CATIA', value: 'CAO' }),
      rule({ field: 'themes', pattern: 'CATIA', value: 'CAO' }), // doublon volontaire
      rule({ field: 'subThemes', pattern: 'V5', value: 'CATIA_V5' }),
      rule({ field: 'software', pattern: 'CATIA', value: 'CATIA_V5R33' })
    ];
    const result = classifyDocumentWithRules({ title: 'CATIA V5 migration', text: '' }, rules);
    expect(result.themes).toEqual(['CAO']);
    expect(result.subThemes).toEqual(['CATIA_V5']);
    expect(result.software).toEqual(['CATIA_V5R33']);
  });

  it('matches case-insensitively against title + text combined', () => {
    const rules = [rule({ field: 'themes', pattern: 'confidential', value: 'SENSITIVE' })];
    expect(classifyDocumentWithRules({ title: 'Report', text: 'This is CONFIDENTIAL.' }, rules).themes).toEqual(['SENSITIVE']);
  });

  it('ignores an invalid regex pattern instead of throwing', () => {
    const rules = [rule({ field: 'projectCode', pattern: '(unterminated', value: 'X' })];
    expect(() => classifyDocumentWithRules({ title: 'Anything', text: '' }, rules)).not.toThrow();
    expect(classifyDocumentWithRules({ title: 'Anything', text: '' }, rules).projectCode).toBe('');
  });

  it('returns all-empty result when no rule matches', () => {
    const rules = [rule({ field: 'projectCode', pattern: 'NeverMatches', value: 'X' })];
    expect(classifyDocumentWithRules({ title: 'Something else', text: '' }, rules)).toEqual({
      projectCode: '',
      themes: [],
      subThemes: [],
      software: []
    });
  });
});
