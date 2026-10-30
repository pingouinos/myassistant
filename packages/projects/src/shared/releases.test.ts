import { describe, expect, it } from 'vitest';
// @ts-ignore -- import « ?raw » de Vite : la source telle quelle
import releasesSource from '../ui/releases.md?raw';
// @ts-ignore
import releasesEnSource from '../ui/releases.en.md?raw';
import { renderMarkdown } from './markdown';
import { latestRelease, releaseNumbers } from './releases';

describe('releaseNumbers', () => {
  it('reads the PR numbers at the end of a line', () => {
    expect(releaseNumbers('- **Six niveaux** (#238)')).toEqual([238]);
    expect(releaseNumbers('- Dépendances (#233, #235)')).toEqual([233, 235]);
    expect(releaseNumbers('- voir #12 plus haut')).toEqual([]);
  });
});

describe('releases.md', () => {
  const source = String(releasesSource);
  const lines = source.split('\n');

  it('has a dated section per day, newest first', () => {
    const { sections } = renderMarkdown(source);
    expect(sections.length).toBeGreaterThan(0);
    sections.forEach(s => expect(s.title).toMatch(/^\d{1,2} \S+ 20\d\d$/));
  });

  it('ends every item with its PR number', () => {
    const items = lines.filter(l => /^- /.test(l));
    expect(items.length).toBeGreaterThan(0);
    items.forEach(l => expect(releaseNumbers(l).length, l).toBeGreaterThan(0));
  });

  it('starts with the latest PR', () => {
    const first = lines.find(l => /^- /.test(l)) || '';
    expect(Math.max(...releaseNumbers(first))).toBe(latestRelease(source));
  });
});

describe('releases.en.md', () => {
  const fr = String(releasesSource);
  const en = String(releasesEnSource);
  const items = (src: string) => src.split('\n').filter(l => /^- /.test(l));

  it('has the same dated sections as the French notes', () => {
    const titles = (src: string) => renderMarkdown(src).sections.map(s => s.title.replace(/\D+/g, ' '));
    expect(titles(en)).toEqual(titles(fr));
  });

  it('translates every line, in the same order', () => {
    expect(items(en).map(releaseNumbers)).toEqual(items(fr).map(releaseNumbers));
  });
});
