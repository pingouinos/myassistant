import { describe, expect, it } from 'vitest';
import { ValidationError } from '@myassistant/core';
import { validateSourceProjectCodes } from '.';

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
