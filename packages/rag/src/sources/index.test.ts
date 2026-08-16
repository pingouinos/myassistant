import { describe, expect, it } from 'vitest';
import { ValidationError } from '@myassistant/core';
import { validateSourceProjectCodes, validateSourceLabelCodes } from '.';

describe('validateSourceProjectCodes', () => {
  it('normalizes, deduplicates and sorts known project codes', () => {
    expect(validateSourceProjectCodes([' beta ', 'ALPHA', 'beta'], ['ALPHA', 'BETA'])).toEqual(['ALPHA', 'BETA']);
  });

  it('requires at least one explicit project', () => {
    expect(() => validateSourceProjectCodes([], ['ALPHA'])).toThrow(ValidationError);
    expect(() => validateSourceProjectCodes(['  '], ['ALPHA'])).toThrow(ValidationError);
  });

  it('rejects unknown project codes instead of expanding the scope implicitly', () => {
    expect(() => validateSourceProjectCodes(['ALPHA', 'UNKNOWN'], ['ALPHA'])).toThrow('UNKNOWN');
  });
});

describe('validateSourceLabelCodes', () => {
  it('normalizes, deduplicates and sorts known codes', () => {
    expect(validateSourceLabelCodes([' elec ', 'MECA', 'elec'], ['ELEC', 'MECA'])).toEqual(['ELEC', 'MECA']);
  });

  it('is optional — an empty or missing list is valid, unlike projects', () => {
    expect(validateSourceLabelCodes([], ['ELEC'])).toEqual([]);
    expect(validateSourceLabelCodes(undefined, ['ELEC'])).toEqual([]);
  });

  it('rejects unknown codes instead of expanding the scope implicitly', () => {
    expect(() => validateSourceLabelCodes(['ELEC', 'UNKNOWN'], ['ELEC'])).toThrow('UNKNOWN');
  });
});
