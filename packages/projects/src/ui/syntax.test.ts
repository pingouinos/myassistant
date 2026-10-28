import { describe, expect, it } from 'vitest';
// @ts-ignore -- import « ?raw » de Vite : la source telle quelle
import clientSource from './client.js?raw';
// @ts-ignore
import adminSource from './admin.js?raw';
// @ts-ignore
import ganttSource from './gantt.js?raw';
// @ts-ignore
import networkSource from './network.js?raw';

// Les scripts des pages ne passent ni par tsc ni par esbuild : une virgule
// oubliée (#240) n'apparaît qu'en production, où la page reste sur
// « Chargement… ». new Function analyse la source sans l'exécuter.
describe('page scripts', () => {
  const sources: Record<string, unknown> = {
    'client.js': clientSource, 'admin.js': adminSource, 'gantt.js': ganttSource, 'network.js': networkSource
  };
  Object.keys(sources).forEach(name => it(`${name} parses`, () => {
    expect(() => new Function(String(sources[name]))).not.toThrow();
  }));
});
