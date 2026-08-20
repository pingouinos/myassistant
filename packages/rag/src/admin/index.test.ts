import { describe, expect, it } from 'vitest';
import { PROJECT_STATUS_VALUES, ValidationError } from '@myassistant/core';
import { sanitizeProjectInput } from './index';

describe('sanitizeProjectInput', () => {
  it.each(PROJECT_STATUS_VALUES)('accepts the canonical status %s', projectStatus => {
    expect(sanitizeProjectInput({ code: 'TEST', projectStatus })).toMatchObject({ projectStatus });
  });

  it('defaults to in_progress only when the caller explicitly requests the creation default', () => {
    expect(sanitizeProjectInput({ code: 'TEST' }, 'in_progress')).toMatchObject({ projectStatus: 'in_progress' });
    expect(sanitizeProjectInput({ code: 'TEST' })).not.toHaveProperty('projectStatus');
  });

  it.each(['', 'active', 'In progress', 'deployed', 'terminé'])(
    'rejects a non-canonical explicit status (%s)',
    projectStatus => {
      expect(() => sanitizeProjectInput({ code: 'TEST', projectStatus })).toThrow(ValidationError);
    }
  );
});
