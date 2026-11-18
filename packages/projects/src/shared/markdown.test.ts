import { describe, expect, it } from 'vitest';
// @ts-ignore -- import « ?raw » de Vite : la source telle quelle
import helpSource from '../ui/help.md?raw';
// @ts-ignore
import helpEnSource from '../ui/help.en.md?raw';
import { inline, renderMarkdown, slugify } from './markdown';

describe('slugify', () => {
  it('drops accents and punctuation', () => {
    expect(slugify('Modèles de tâches')).toBe('modeles-de-taches');
    expect(slugify('Le Gantt — barre d\'outils')).toBe('le-gantt-barre-d-outils');
  });
});

describe('inline', () => {
  it('formats bold, italic, code and links', () => {
    expect(inline('**gras** et *italique*')).toBe('<strong>gras</strong> et <em>italique</em>');
    expect(inline('`?projet=CODE` et `**a**`')).toBe('<code>?projet=CODE</code> et <code>**a**</code>');
    expect(inline('[voir](#planifier)')).toBe('<a href="#planifier" data-help-anchor="planifier">voir</a>');
    expect(inline('[site](https://example.com)')).toBe('<a href="https://example.com" target="_blank" rel="noopener">site</a>');
  });

  it('escapes HTML and drops unsafe link targets', () => {
    expect(inline('<script>a & b</script>')).toBe('&lt;script&gt;a &amp; b&lt;/script&gt;');
    expect(inline('[x](javascript:alert(1))')).not.toContain('href');
  });
});

describe('renderMarkdown', () => {
  it('renders headings with anchors, lists, tables and tips', () => {
    const { html, sections } = renderMarkdown([
      '# Titre', '', 'Un paragraphe', 'sur deux lignes.', '', '## Première partie', '',
      '- un', '  - sous-point', '- deux', '', '1. a', '2. b', '',
      '| A | B |', '|---|---|', '| 1 | **2** |', '', '> Astuce', '', '## Première partie'
    ].join('\n'));
    expect(html).toContain('<h1 id="titre">Titre</h1>');
    expect(html).toContain('<p>Un paragraphe sur deux lignes.</p>');
    expect(html).toContain('<ul><li>un<ul><li>sous-point</li></ul></li><li>deux</li></ul>');
    expect(html).toContain('<ol><li>a</li><li>b</li></ol>');
    expect(html).toContain('<table><thead><tr><th>A</th><th>B</th></tr></thead><tbody><tr><td>1</td><td><strong>2</strong></td></tr></tbody></table>');
    expect(html).toContain('<div class="help-tip">Astuce</div>');
    expect(sections).toEqual([{ id: 'premiere-partie', title: 'Première partie' }, { id: 'premiere-partie-2', title: 'Première partie' }]);
  });
});

describe('help.md', () => {
  const { html, sections } = renderMarkdown(String(helpSource));

  it('has a table of contents', () => {
    expect(sections.length).toBeGreaterThan(8);
    expect(sections.map(s => s.id)).toContain('le-gantt');
  });

  it('only links to anchors that exist', () => {
    const ids = new Set((html.match(/ id="([^"]+)"/g) || []).map(m => m.slice(5, -1)));
    const anchors = (html.match(/data-help-anchor="([^"]+)"/g) || []).map(m => m.slice(18, -1));
    expect(anchors.length).toBeGreaterThan(0);
    anchors.forEach(a => expect(ids.has(a), a).toBe(true));
  });

  it('leaves no raw Markdown behind', () => {
    const text = html.replace(/<code>[\s\S]*?<\/code>/g, '');
    expect(text).not.toMatch(/\*\*|^#|\]\(/m);
  });
});

describe('help.en.md', () => {
  const { html, sections } = renderMarkdown(String(helpEnSource));
  const fr = renderMarkdown(String(helpSource));

  it('mirrors the French guide section by section', () => {
    expect(sections.length).toBe(fr.sections.length);
    expect(sections.map(s => s.id)).toContain('the-gantt');
    const count = (h: string, tag: string) => (h.match(new RegExp('<' + tag + '[ >]', 'g')) || []).length;
    ['h3', 'table', 'li'].forEach(tag => expect(count(html, tag), tag).toBe(count(fr.html, tag)));
  });

  it('only links to anchors that exist', () => {
    const ids = new Set((html.match(/ id="([^"]+)"/g) || []).map(m => m.slice(5, -1)));
    const anchors = (html.match(/data-help-anchor="([^"]+)"/g) || []).map(m => m.slice(18, -1));
    expect(anchors.length).toBeGreaterThan(0);
    anchors.forEach(a => expect(ids.has(a), a).toBe(true));
  });

  it('leaves no raw Markdown behind', () => {
    const text = html.replace(/<code>[\s\S]*?<\/code>/g, '');
    expect(text).not.toMatch(/\*\*|^#|\]\(/m);
  });
});
