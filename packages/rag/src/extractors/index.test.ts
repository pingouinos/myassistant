import { describe, expect, it } from 'vitest';
import { cleanExtractedText } from './index';

describe('cleanExtractedText', () => {
  it('returns an empty string for empty input', () => {
    expect(cleanExtractedText('')).toBe('');
  });

  it('strips Private Use Area glyphs (icon fonts leaking into extracted text)', () => {
    const withGlyph = `Before${String.fromCharCode(0xe000)}After`;
    expect(cleanExtractedText(withGlyph)).toBe('BeforeAfter');
  });

  it('replaces non-breaking spaces with regular spaces', () => {
    const nbsp = String.fromCharCode(160);
    expect(cleanExtractedText(`Hello${nbsp}world`)).toBe('Hello world');
  });

  it('collapses runs of spaces/tabs but leaves single newlines alone', () => {
    expect(cleanExtractedText('Hello   \t  world')).toBe('Hello world');
    expect(cleanExtractedText('Line one\nLine two')).toBe('Line one\nLine two');
  });

  it('drops blank/whitespace-only lines', () => {
    expect(cleanExtractedText('Line one\n   \nLine two')).toBe('Line one\nLine two');
  });

  it('collapses any run of blank lines between paragraphs down to a single newline', () => {
    // Le passage "lignes vides supprimées" (étape précédente) absorbe déjà
    // les lignes blanches intermédiaires ; le passage \n{3,} -> \n\n qui
    // suit ne voit donc jamais 3 retours consécutifs sur ce genre d'entrée
    // (uniquement des lignes vides) — comportement vérifié, pas supposé.
    expect(cleanExtractedText('Para one\n\n\n\nPara two')).toBe('Para one\nPara two');
  });

  it('trims leading and trailing whitespace', () => {
    expect(cleanExtractedText('  \n Hello world \n  ')).toBe('Hello world');
  });
});
