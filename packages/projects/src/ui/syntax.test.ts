import { describe, expect, it } from 'vitest';
import { clientSource as readClient } from './client-source';
// @ts-ignore -- import « ?raw » de Vite : la source telle quelle
import adminSource from './admin.js?raw';
// @ts-ignore
import ganttSource from './gantt.js?raw';
// @ts-ignore
import networkSource from './network.js?raw';
// @ts-ignore
import dashboardSource from './dashboard.js?raw';
// @ts-ignore
import timelineSource from './timeline.js?raw';
// @ts-ignore
import workloadSource from './workload.js?raw';

const clientSource = readClient();

// Les scripts des pages ne passent ni par tsc ni par esbuild : une virgule
// oubliée (#240) n'apparaît qu'en production, où la page reste sur
// « Chargement… ». new Function analyse la source sans l'exécuter.
describe('page scripts', () => {
  const sources: Record<string, unknown> = {
    'client.js': clientSource, 'admin.js': adminSource, 'gantt.js': ganttSource, 'network.js': networkSource,
    'dashboard.js': dashboardSource, 'timeline.js': timelineSource, 'workload.js': workloadSource
  };
  Object.keys(sources).forEach(name => it(`${name} parses`, () => {
    expect(() => new Function(String(sources[name]))).not.toThrow();
  }));
});

// Les fichiers de ui/client/ sont recollés en un seul script : une fonction
// déclarée deux fois remplace la première sans erreur (le shortDate de
// l'import, au format JJ/MM/AAAA, avait pris la place de celui des fiches).
describe('client.js', () => {
  it('declares each top-level function once', () => {
    const names = (clientSource.match(/^(?:async )?function (\w+)\(/gm) || []).map(m => m.replace(/^(?:async )?function /, '').slice(0, -1));
    const twice = names.filter((n, i) => names.indexOf(n) !== i);
    expect(twice).toEqual([]);
  });
});
