import { describe, expect, it } from 'vitest';
import { coerce, defaultForType, INDEX_SHEET_SCHEMAS } from './index';

describe('index workbook contract', () => {
  it('installs the governed Drive source registry additively with the index sheets', () => {
    const driveSources = INDEX_SHEET_SCHEMAS.find(([name]) => name === 'DRIVE_SOURCES');
    expect(driveSources).toBeDefined();
    expect(Object.values(driveSources![1]).map(field => field.column)).toEqual([
      'id',
      'driveId',
      'shortcutId',
      'itemType',
      'kind',
      'displayName',
      'projectCodes',
      'themeCodes',
      'subThemeCodes',
      'createdAt',
      'updatedAt',
      'status'
    ]);
  });
});

describe('coerce', () => {
  it('splits a stringArray on commas, trimming and dropping empties', () => {
    expect(coerce('WINDCHILL, CATIA_V5R33 ,, CIRCE', 'stringArray')).toEqual(['WINDCHILL', 'CATIA_V5R33', 'CIRCE']);
    expect(coerce('', 'stringArray')).toEqual([]);
    expect(coerce(null, 'stringArray')).toEqual([]);
  });

  it('reads boolean from the literal boolean or the string "true" (case-insensitive)', () => {
    expect(coerce(true, 'boolean')).toBe(true);
    expect(coerce('TRUE', 'boolean')).toBe(true);
    expect(coerce('true', 'boolean')).toBe(true);
    expect(coerce('false', 'boolean')).toBe(false);
    expect(coerce('', 'boolean')).toBe(false);
  });

  it('reads number, returning null for empty/missing rather than 0', () => {
    expect(coerce('42', 'number')).toBe(42);
    expect(coerce('', 'number')).toBeNull();
    expect(coerce(null, 'number')).toBeNull();
    expect(coerce(undefined, 'number')).toBeNull();
  });

  it('defaults to a plain string for any other type, empty string for null/undefined', () => {
    expect(coerce(42, 'string')).toBe('42');
    expect(coerce(null, 'string')).toBe('');
    expect(coerce(undefined, 'unknown-type')).toBe('');
    expect(coerce('WINDCHILL', 'unrecognized')).toBe('WINDCHILL');
  });
});

describe('defaultForType', () => {
  it('matches what coerce(missing-value) would produce for each type, so a column absent from the sheet still yields the type the caller expects', () => {
    expect(defaultForType('stringArray')).toEqual([]);
    expect(defaultForType('boolean')).toBe(false);
    expect(defaultForType('number')).toBeNull();
    expect(defaultForType('string')).toBe('');
    expect(defaultForType('unrecognized')).toBe('');
  });
});
