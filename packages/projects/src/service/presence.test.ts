import { beforeEach, describe, expect, it } from 'vitest';
import { FakeGas } from './fake-gas';
import { createProject, install, saveMember, saveUser } from './workspace';
import { createTask, getBoard } from './tasks';
import { heartbeat } from './presence';
import { getConfig } from '@myassistant/core';

const ANN = 'ann@corp.com';
const PAUL = 'paul@corp.com';
const LEA = 'lea@corp.com';
const OUT = 'out@corp.com';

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
  saveUser({ email: ANN, name: 'Ann Admin', role: 'admin' });
  saveUser({ email: PAUL, name: 'Paul Bernard', role: 'member' });
  saveUser({ email: LEA, name: 'Léa Petit', role: 'member' });
  saveUser({ email: OUT, name: 'Out Sider', role: 'member' });
  createProject({ code: 'migr', name: 'Migration' });
  saveMember('MIGR', { email: PAUL, role: 'editor' });
  saveMember('MIGR', { email: LEA, role: 'viewer' });
});

describe('presence', () => {
  it('lists the other people on the project with their view and open card, active first', () => {
    gas.as(LEA);
    heartbeat('MIGR', { view: 'gantt', idle: true, idleMs: 6 * 60000 });
    gas.as(PAUL);
    heartbeat('MIGR', { view: 'kanban', card: 'T1' });
    gas.as(ANN);
    const res = heartbeat('migr', { view: 'list' });
    expect(res.people).toEqual([
      { email: PAUL, name: 'Paul Bernard', view: 'kanban', card: 'T1', idle: false, idleMinutes: 0 },
      { email: LEA, name: 'Léa Petit', view: 'gantt', card: '', idle: true, idleMinutes: 6 }
    ]);
    gas.as(PAUL);
    expect(heartbeat('MIGR', {}).people.map(p => p.email).sort()).toEqual([ANN, LEA]);
  });

  it('forgets someone whose signal expired', () => {
    gas.as(PAUL);
    heartbeat('MIGR', {});
    delete gas.scriptCache['projects:pres:v1:MIGR:' + PAUL];
    gas.as(ANN);
    expect(heartbeat('MIGR', {}).people).toEqual([]);
    expect(JSON.parse(gas.scriptCache['projects:presidx:v1:MIGR'])).toEqual([ANN]);
  });

  it('tells who else changed the project since the board was loaded, never oneself', () => {
    gas.as(ANN);
    const rev = getBoard('MIGR').rev;
    createTask('MIGR', { title: 'Mine' });
    expect(heartbeat('MIGR', { rev }).changedBy).toEqual([]);
    gas.as(PAUL);
    createTask('MIGR', { title: 'His' });
    createTask('MIGR', { title: 'His again' });
    gas.as(ANN);
    const res = heartbeat('MIGR', { rev });
    expect(res.changedBy).toEqual(['Paul Bernard']);
    // Tableau rechargé (ou bandeau fermé) : plus rien à signaler.
    expect(heartbeat('MIGR', { rev: getBoard('MIGR').rev }).changedBy).toEqual([]);
    expect(heartbeat('MIGR', { rev: res.rev }).changedBy).toEqual([]);
  });

  it('refuses someone who is not on the project', () => {
    gas.as(OUT);
    expect(() => heartbeat('MIGR', {})).toThrow(/membre|accès/);
  });
});
