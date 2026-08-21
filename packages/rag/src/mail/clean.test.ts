/// <reference types="node" />
// Buffer (Node) sert uniquement à fabriquer des fixtures base64url dans ce
// fichier de test — jamais utilisé côté code de production (indisponible
// en Apps Script), d'où la référence scopée ici plutôt qu'un ajout global.
import { describe, expect, it } from 'vitest';
import type { CleaningRule } from '@myassistant/core';
import { cleanMailBodyWithRules, extractPlainTextBody, extractBodyText } from './clean';

function rule(overrides: Partial<CleaningRule> & Pick<CleaningRule, 'type' | 'pattern'>): CleaningRule {
  return { active: true, comment: '', ...overrides };
}

describe('cleanMailBodyWithRules', () => {
  it('cuts at the first quote pattern match', () => {
    const body = 'My reply.\nLe 3 janvier, Alice a écrit :\n> quoted text';
    const rules = [rule({ type: 'quote', pattern: '^Le .* a écrit :' })];
    expect(cleanMailBodyWithRules(body, rules)).toBe('My reply.');
  });

  it('cuts at the earliest of several signature/legal_notice matches', () => {
    const body = 'My reply.\n--\nJohn Doe\nConfidentiality notice: do not forward.';
    const rules = [
      rule({ type: 'legal_notice', pattern: 'Confidentiality notice:' }),
      rule({ type: 'signature', pattern: '^--$' })
    ];
    // La signature ("--") apparaît avant la mention légale dans le texte : c'est elle qui doit gagner.
    expect(cleanMailBodyWithRules(body, rules)).toBe('My reply.');
  });

  it('applies quote-cutting before signature/legal_notice-cutting', () => {
    const body = 'My reply.\n--\nJohn Doe\nLe 3 janvier, Alice a écrit :\n> quoted';
    const rules = [rule({ type: 'quote', pattern: '^Le .* a écrit :' }), rule({ type: 'signature', pattern: '^--$' })];
    expect(cleanMailBodyWithRules(body, rules)).toBe('My reply.');
  });

  it('ignores an invalid regex pattern instead of throwing', () => {
    const body = 'My reply.\n--\nJohn Doe';
    const rules = [rule({ type: 'signature', pattern: '(unterminated' })];
    expect(cleanMailBodyWithRules(body, rules)).toBe('My reply.\n--\nJohn Doe');
  });

  it('leaves the body untouched when no rule matches', () => {
    expect(cleanMailBodyWithRules('Just a plain reply.', [rule({ type: 'signature', pattern: 'NeverMatches' })])).toBe(
      'Just a plain reply.'
    );
  });

  it('trims the result', () => {
    expect(cleanMailBodyWithRules('  My reply.  \n\n', [])).toBe('My reply.');
  });
});

describe('extractPlainTextBody', () => {
  // Fixture fidèle à l'API Gmail : base64url SANS padding final — c'est ce
  // padding manquant qui faisait échouer Utilities.base64Decode en
  // production (voir decodeBase64Url dans clean.ts).
  function base64url(text: string): string {
    return Buffer.from(text, 'utf8').toString('base64url');
  }

  it('returns an empty string for an undefined payload', () => {
    expect(extractPlainTextBody(undefined)).toBe('');
  });

  it('decodes a single text/plain part (base64url)', () => {
    const payload = { mimeType: 'text/plain', body: { data: base64url('Hello world') } };
    expect(extractPlainTextBody(payload)).toBe('Hello world');
  });

  it('finds the first text/plain part among nested multipart parts', () => {
    const payload = {
      mimeType: 'multipart/alternative',
      parts: [
        { mimeType: 'multipart/related', parts: [{ mimeType: 'text/plain', body: { data: base64url('Nested plain text') } }] },
        { mimeType: 'text/html', body: { data: base64url('<p>ignored</p>') } }
      ]
    };
    expect(extractPlainTextBody(payload)).toBe('Nested plain text');
  });

  it('returns an empty string when no text/plain part exists', () => {
    const payload = { mimeType: 'text/html', body: { data: base64url('<p>only html</p>') } };
    expect(extractPlainTextBody(payload)).toBe('');
  });

  it('decodes unpadded base64url exactly as the Gmail API sends it', () => {
    // Régression : corps toujours vides en production — "Hello" encode en
    // "SGVsbG8" (7 caractères, padding retiré), que Utilities.base64Decode
    // rejette ; seul base64DecodeWebSafe l'accepte.
    const unpadded = Buffer.from('Hello', 'utf8').toString('base64url');
    expect(unpadded.length % 4).not.toBe(0);
    const payload = { mimeType: 'text/plain', body: { data: unpadded } };
    expect(extractPlainTextBody(payload)).toBe('Hello');
  });

  it('handles text/plain with charset parameter', () => {
    const payload = { mimeType: 'text/plain; charset=utf-8', body: { data: base64url('Hello world') } };
    expect(extractPlainTextBody(payload)).toBe('Hello world');
  });

  it('never throws when body.data is present but not a string — a malformed Gmail payload loses its body, not the whole scan', () => {
    // Régression : "TypeError: data.replace is not a function" en production
    // — body.data truthy mais pas une chaîne pour un message Gmail réel.
    const payload = { mimeType: 'text/plain', body: { data: { unexpected: 'shape' } as unknown as string } };
    expect(() => extractPlainTextBody(payload)).not.toThrow();
    expect(extractPlainTextBody(payload)).toBe('');
  });
});

describe('extractBodyText', () => {
  function base64url(text: string): string {
    return Buffer.from(text, 'utf8').toString('base64url');
  }

  it('returns text/plain when available', () => {
    const payload = {
      mimeType: 'multipart/alternative',
      parts: [
        { mimeType: 'text/plain', body: { data: base64url('Plain text') } },
        { mimeType: 'text/html', body: { data: base64url('<p>HTML content</p>') } }
      ]
    };
    expect(extractBodyText(payload)).toBe('Plain text');
  });

  it('falls back to HTML when text/plain is not available', () => {
    const payload = { mimeType: 'text/html', body: { data: base64url('<p>HTML content</p>') } };
    expect(extractBodyText(payload)).toBe('HTML content');
  });

  it('strips HTML tags and decodes entities', () => {
    const htmlWithTags = '<p>Hello &amp; <b>goodbye</b></p><br/><div>New line</div>';
    const payload = { mimeType: 'text/html', body: { data: base64url(htmlWithTags) } };
    expect(extractBodyText(payload)).toBe('Hello & goodbye\nNew line');
  });

  it('returns empty string when no text or html is found', () => {
    const payload = { mimeType: 'application/pdf', body: { data: base64url('dummy') } };
    expect(extractBodyText(payload)).toBe('');
  });
});
