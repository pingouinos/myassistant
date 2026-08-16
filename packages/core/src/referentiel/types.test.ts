import { describe, expect, it } from 'vitest';
import {
  PROJECT_STATUS_VALUES,
  isProjectAutomationEnabled,
  isValidProjectStatus,
  projectStatusOrNull
} from './types';

describe('project status contract', () => {
  it('exposes the complete set of stored status codes', () => {
    expect(PROJECT_STATUS_VALUES).toEqual([
      'in_progress',
      'paused',
      'completed',
      'cancelled'
    ]);
  });

  it.each(PROJECT_STATUS_VALUES)('accepts the supported status %s', status => {
    expect(isValidProjectStatus(status)).toBe(true);
  });

  it.each([
    '',
    'In progress',
    'active',
    'deployed',
    null,
    undefined,
    1
  ])('rejects an unsupported project status (%s)', status => {
    expect(isValidProjectStatus(status)).toBe(false);
  });

  it('enables automations only for in_progress', () => {
    expect(isProjectAutomationEnabled('in_progress')).toBe(true);
    expect(isProjectAutomationEnabled('paused')).toBe(false);
    expect(isProjectAutomationEnabled('completed')).toBe(false);
    expect(isProjectAutomationEnabled('cancelled')).toBe(false);
  });

  it('normalizes sheet values to a canonical status or null', () => {
    expect(projectStatusOrNull('completed')).toBe('completed');
    expect(projectStatusOrNull('')).toBeNull();
    expect(projectStatusOrNull('active')).toBeNull();
  });

  it.each(['', 'active', 'In progress', null, undefined, 1])(
    'fails closed for an absent, legacy or unknown status (%s)',
    status => {
      expect(isProjectAutomationEnabled(status)).toBe(false);
    }
  );
});
