import { describe, expect, it } from 'vitest';
import { DriveIndex, parseDriveFileId } from './index';

describe('parseDriveFileId', () => {
  it('extracts the id from a /d/ document URL', () => {
    expect(parseDriveFileId('https://docs.google.com/document/d/1AbCdEfGhIjKlMnOp/edit')).toBe('1AbCdEfGhIjKlMnOp');
  });

  it('extracts the id from a ?id= query parameter', () => {
    expect(parseDriveFileId('https://drive.google.com/open?id=1AbCdEfGhIjKlMnOp')).toBe('1AbCdEfGhIjKlMnOp');
  });

  it('extracts the id from a /folders/ URL', () => {
    expect(parseDriveFileId('https://drive.google.com/drive/folders/1AbCdEfGhIjKlMnOp')).toBe('1AbCdEfGhIjKlMnOp');
  });

  it('accepts a bare id (10+ url-safe characters)', () => {
    expect(parseDriveFileId('1AbCdEfGhIjKlMnOp')).toBe('1AbCdEfGhIjKlMnOp');
  });

  it('trims surrounding whitespace before parsing', () => {
    expect(parseDriveFileId('  1AbCdEfGhIjKlMnOp  ')).toBe('1AbCdEfGhIjKlMnOp');
  });

  it('returns null for empty or unparseable input', () => {
    expect(parseDriveFileId('')).toBeNull();
    expect(parseDriveFileId('not a url or id')).toBeNull();
    expect(parseDriveFileId('short')).toBeNull();
  });
});

describe('DriveIndex.contentHash / hasChanged', () => {
  it('is deterministic for the same normalized text', () => {
    const a = DriveIndex.contentHash('Hello   world');
    const b = DriveIndex.contentHash('Hello   world');
    expect(a).toBe(b);
    expect(a).toMatch(/^[0-9a-f]{32}$/);
  });

  it('produces different hashes for different content', () => {
    expect(DriveIndex.contentHash('Hello world')).not.toBe(DriveIndex.contentHash('Goodbye world'));
  });

  it('hasChanged is false when the text hashes to the previously stored hash', () => {
    const previous = DriveIndex.contentHash('Some extracted text.');
    expect(DriveIndex.hasChanged(previous, 'Some extracted text.')).toBe(false);
  });

  it('hasChanged is true when the text differs from the previously stored hash', () => {
    const previous = DriveIndex.contentHash('Some extracted text.');
    expect(DriveIndex.hasChanged(previous, 'Some other text.')).toBe(true);
  });
});
