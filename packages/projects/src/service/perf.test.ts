import { beforeEach, describe, expect, it } from 'vitest';
import { FakeGas } from './fake-gas';
import { createProject, install, saveMember, saveUser, session } from './workspace';
import { createTask, getBoard, updateTask } from './tasks';
import { getConfig } from '@myassistant/core';

const ANN = 'ann@corp.com';
const PAUL = 'paul@corp.com';

let gas: FakeGas;

beforeEach(() => {
  gas = new FakeGas();
  gas.install();
  gas.as(ANN);
  gas.deployedBy(ANN);
  const central = gas.createBook('MyAssistant_Data', ANN);
  gas.properties.DATA_SPREADSHEET_ID = central.id;
  getConfig(true);
  install();
  saveUser({ email: PAUL, role: 'member' });
  ['P1', 'P2', 'P3', 'P4', 'P5', 'P6'].forEach(code => {
    createProject({ code, name: 'Projet ' + code });
    saveMember(code, { email: PAUL, role: 'editor' });
  });
  gas.as(PAUL);
  for (let i = 0; i < 30; i++) createTask('P1', { title: 'Tâche ' + i });
});

/** Appels Sheets d'un appel au serveur, caches vidés ou non. */
function count(fn: () => unknown, cold: boolean): number {
  if (cold) {
    Object.keys(gas.scriptCache).filter(k => k.indexOf('projects:lock:') < 0).forEach(k => delete gas.scriptCache[k]);
    (globalThis as any).CacheService.getUserCache().remove('projects:mine:v2');
  }
  gas.as(gas.user); // un nouvel appel au serveur : aucun classeur encore ouvert
  gas.sheetCalls = 0;
  fn();
  return gas.sheetCalls;
}

// Chaque appel à Google Sheets est un aller-retour réseau (souvent 50 à 200 ms) :
// leur nombre fait l'essentiel du temps d'un appel au serveur. Mesurés sur six
// projets, dont un de trente tâches ; un plafond dépassé est une lenteur ajoutée.
describe('performance (allers-retours Sheets)', () => {
  it('opens the board with one read of the tasks tab and one opening of the workbook', () => {
    expect(count(() => getBoard('P1'), false)).toBeLessThanOrEqual(10);
    expect(count(() => getBoard('P1'), true)).toBeLessThanOrEqual(26);
  });

  it('lists my projects in about ten calls per project when the cache is cold, none when warm', () => {
    expect(count(() => session(), true)).toBeLessThanOrEqual(67);
    expect(count(() => session(), false)).toBe(0);
  });

  it('saves a card without reopening the workbook for each tab', () => {
    const id = getBoard('P1').tasks[3].id;
    expect(count(() => updateTask('P1', id, { title: 'x' }), false)).toBeLessThanOrEqual(14);
  });
});
