import { describe, expect, it } from 'vitest';
import { ValidationError } from '@myassistant/core';
import { validateSourceProjectCodes, validateSourceLabelCodes, parseCsvRows } from '.';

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

describe('parseCsvRows', () => {
  it('resolves columns by header name, in any order, case-insensitively', () => {
    const csv = 'labelCodes,URL,kind,projectCodes\nMIGRATION,https://drive.google.com/file/d/abc/view,document,ALPHA';
    expect(parseCsvRows(csv)).toEqual([
      { url: 'https://drive.google.com/file/d/abc/view', kind: 'document', projectCodes: ['ALPHA'], labelCodes: ['MIGRATION'] }
    ]);
  });

  it('splits multi-value cells on the pipe separator', () => {
    const csv = 'url,projectCodes,labelCodes\nhttps://x,ALPHA|BETA,MIGRATION|CUTOVER';
    const [row] = parseCsvRows(csv);
    expect(row.projectCodes).toEqual(['ALPHA', 'BETA']);
    expect(row.labelCodes).toEqual(['MIGRATION', 'CUTOVER']);
  });

  it('defaults kind to document, including for an unrecognized value, and labelCodes to empty when the columns are absent', () => {
    const csv = 'url,projectCodes\nhttps://x,ALPHA';
    expect(parseCsvRows(csv)).toEqual([{ url: 'https://x', kind: 'document', projectCodes: ['ALPHA'], labelCodes: [] }]);
  });

  it('recognizes an explicit meetingNote kind', () => {
    const csv = 'url,kind,projectCodes\nhttps://x,meetingNote,ALPHA';
    expect(parseCsvRows(csv)[0].kind).toBe('meetingNote');
  });

  it('ignores blank lines, including a trailing one', () => {
    const csv = 'url,projectCodes\nhttps://x,ALPHA\n\n   \n';
    expect(parseCsvRows(csv)).toHaveLength(1);
  });

  it('returns an empty array for an empty file', () => {
    expect(parseCsvRows('')).toEqual([]);
  });

  it('throws a single clear error when the url column is missing, rather than failing every row individually', () => {
    expect(() => parseCsvRows('projectCodes\nALPHA')).toThrow(ValidationError);
    expect(() => parseCsvRows('projectCodes\nALPHA')).toThrow('url');
  });

  it('throws a single clear error when the projectCodes column is missing', () => {
    expect(() => parseCsvRows('url\nhttps://x')).toThrow(ValidationError);
    expect(() => parseCsvRows('url\nhttps://x')).toThrow('projectCodes');
  });
});
