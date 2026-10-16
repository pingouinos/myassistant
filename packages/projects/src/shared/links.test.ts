import { describe, it, expect } from 'vitest';
import { driveFileId, formatLinks, parseLinks } from './links';

describe('action links', () => {
  it('reads the legacy single value and the multi-line format', () => {
    expect(parseLinks('https://x.org/a')).toEqual([{ title: '', url: 'https://x.org/a' }]);
    expect(parseLinks('Plan MRE1 v3.xlsx')).toEqual([{ title: 'Plan MRE1 v3.xlsx', url: '' }]);
    expect(parseLinks('CR comité | https://docs.google.com/document/d/abc\n\nhttps://x.org/b')).toEqual([
      { title: 'CR comité', url: 'https://docs.google.com/document/d/abc' },
      { title: '', url: 'https://x.org/b' }
    ]);
    expect(parseLinks('A | B')).toEqual([{ title: 'A | B', url: '' }]);
    expect(parseLinks('')).toEqual([]);
  });

  it('writes one link per line, dropping blanks and duplicate URLs', () => {
    const cell = formatLinks([
      { title: 'CR | comité', url: 'https://x.org/a' },
      { title: '', url: 'https://x.org/b' },
      { title: 'Doublon', url: 'https://x.org/a' },
      { title: 'Nom seul', url: '' },
      { title: '', url: '' },
      { title: '', url: 'pas une url' }
    ]);
    expect(cell).toBe('CR comité | https://x.org/a\nhttps://x.org/b\nNom seul\npas une url');
    expect(parseLinks(cell)).toHaveLength(4);
  });

  it('finds the Drive id of Google files and folders', () => {
    const id = '1AbCdEfGhIjKlMnOpQrStUvWxYz012345';
    expect(driveFileId(`https://docs.google.com/spreadsheets/d/${id}/edit#gid=0`)).toBe(id);
    expect(driveFileId(`https://drive.google.com/file/d/${id}/view`)).toBe(id);
    expect(driveFileId(`https://drive.google.com/drive/u/0/folders/${id}`)).toBe(id);
    expect(driveFileId('https://example.com/x')).toBe('');
  });
});
