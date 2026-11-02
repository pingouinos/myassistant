import { describe, expect, it } from 'vitest';
import { clientSource as readClient } from './ui/client-source';
// @ts-ignore -- import « ?raw » de Vite : la source telle quelle
import buildSource from '../build.mjs?raw';
// @ts-ignore
import adminSource from './ui/admin.js?raw';
// @ts-ignore -- main.ts importe les pages HTML : on lit sa source
import mainSource from './main.ts?raw';

const clientSource = readClient();

// google.script.run n'appelle que des fonctions globales : chaque méthode de
// `api` a besoin de sa ligne `api_<nom>` dans le pied du bundle (build.mjs),
// sinon l'appel échoue en production seulement.
describe('api footer', () => {
  const exposed = new Set((String(buildSource).match(/function api_(\w+)\(/g) || []).map(m => m.slice('function api_'.length, -1)));

  it('exposes every api method to google.script.run', () => {
    const block = String(mainSource).match(/export const api = \{[\s\S]*?\n\};/);
    const methods = ((block && block[0]) || '').match(/^  (\w+)\(/gm) || [];
    expect(methods.length).toBeGreaterThan(30);
    methods.map(m => m.trim().slice(0, -1)).forEach(name => expect(exposed.has(name), name).toBe(true));
  });

  it('passes every argument of an api method through', () => {
    const block = String(mainSource).match(/export const api = \{[\s\S]*?\n\};/);
    const count = (params: string) => params.split(',').filter(x => x.trim()).length;
    (((block && block[0]) || '').match(/^  \w+\([^)]*\)/gm) || []).forEach(sig => {
      const [, name, params] = sig.trim().match(/^(\w+)\(([^)]*)\)/) as string[];
      const line = String(buildSource).match(new RegExp(`function api_${name}\\(([^)]*)\\)`));
      expect(line && count(line[1]), name).toBe(count(params));
    });
  });

  it('only calls exposed functions from the pages', () => {
    const called = (src: string) => (String(src).match(/\brun\('(\w+)'/g) || []).map(m => m.slice(5, -1));
    [...called(clientSource), ...called(adminSource)].forEach(name => expect(exposed.has(name), name).toBe(true));
  });
});
