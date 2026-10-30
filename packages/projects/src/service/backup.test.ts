import { beforeEach, describe, expect, it } from 'vitest';
import { FakeGas } from './fake-gas';
import { createProject, install, saveMember, saveUser } from './workspace';
import { createTask, getBoard } from './tasks';
import { getConfig } from '@myassistant/core';
import {
  BACKUP_FOLDER_NAME, BACKUP_TRIGGER_HANDLER, backupTrigger, folderIdFrom, getBackupStatus, normalizeKeep, restoreProject, runBackup,
  setBackupFolder, setBackupSchedule, setsToPrune
} from './backup';

const ANN = 'ann@corp.com'; // admin global
const BOB = 'bob@corp.com'; // second admin global
const PAUL = 'paul@corp.com'; // éditeur du projet

let gas: FakeGas;

beforeEach(() => {
  gas = new FakeGas();
  gas.install();
  gas.as(ANN);
  gas.deployedBy(ANN);
  const central = gas.createBook('MyAssistant_Data', ANN);
  central.parent = 'shared-drive-folder';
  gas.properties.DATA_SPREADSHEET_ID = central.id;
  getConfig(true);
  install();
  saveUser({ email: PAUL, role: 'member' });
  saveUser({ email: BOB, role: 'admin' });
  createProject({ code: 'migr', name: 'Migration' });
  createProject({ code: 'infra', name: 'Infra' });
  saveMember('MIGR', { email: PAUL, role: 'editor' });
});

const titles = (code: string): string[] => getBoard(code).tasks.map(t => t.title).sort();

describe('backup', () => {
  it('copies the central workbook and every project into a dated folder next to the central one', () => {
    const run = runBackup();
    expect(run).toMatchObject({ complete: true, copied: 3, errors: [], by: ANN });
    const root = Array.from(gas.folders.values()).find(f => f.name === BACKUP_FOLDER_NAME)!;
    expect(root.parent).toBe('shared-drive-folder');
    const status = getBackupStatus();
    expect(status.sets).toHaveLength(1);
    expect(status.sets[0].projects.map(p => p.code).sort()).toEqual(['INFRA', 'MIGR']);
    const copies = Array.from(gas.books.values()).filter(b => b.parent === status.sets[0].id).map(b => b.name).sort();
    expect(copies).toEqual(['MyAssistant_Data', 'MyAssistant_Project_INFRA', 'MyAssistant_Project_MIGR']);
  });

  it('keeps the last N complete backups and trashes the older ones', () => {
    setBackupSchedule(false, 2);
    runBackup();
    runBackup();
    runBackup();
    expect(getBackupStatus().sets).toHaveLength(2);
    expect(Array.from(gas.folders.values()).filter(f => f.trashed)).toHaveLength(1);
  });

  it('never lets failed backups push out the good ones', () => {
    const sets = [{ complete: false }, { complete: true }, { complete: false }, { complete: true }, { complete: true }];
    expect(setsToPrune(sets, 2)).toEqual([sets[4]]);
    expect(setsToPrune(sets, 5)).toEqual([]);
  });

  it('reports a workbook it cannot copy and marks the backup incomplete', () => {
    const migr = Array.from(gas.books.values()).find(b => b.name === 'MyAssistant_Project_MIGR')!;
    migr.editors.delete(ANN);
    migr.owner = PAUL;
    const run = runBackup();
    expect(run.complete).toBe(false);
    expect(run.errors.join()).toMatch(/MIGR/);
    expect(getBackupStatus().last).toMatchObject({ complete: false });
  });

  it('is reserved to application admins', () => {
    gas.as(PAUL);
    expect(() => runBackup()).toThrow(/administrateurs/);
    expect(() => getBackupStatus()).toThrow(/administrateurs/);
    expect(() => setBackupSchedule(true)).toThrow(/administrateurs/);
  });

  it('runs one nightly trigger for the whole app, owned by the admin who enabled it', () => {
    const s = setBackupSchedule(true, 7);
    expect(s).toMatchObject({ owner: ANN, mine: true, keep: 7 });
    expect(gas.triggers.get(ANN)).toEqual([expect.objectContaining({ handler: BACKUP_TRIGGER_HANDLER, hour: 2 })]);
    gas.as(BOB);
    expect(setBackupSchedule(true)).toMatchObject({ owner: BOB, mine: true, keep: 7 });
    // L'ancien déclencheur d'ANN se retire de lui-même, sans sauvegarder.
    gas.as(ANN);
    backupTrigger();
    expect(gas.triggers.get(ANN)).toEqual([]);
    expect(getBackupStatus().sets).toHaveLength(0);
    gas.as(BOB);
    backupTrigger();
    expect(getBackupStatus().sets).toHaveLength(1);
  });

  it('fails the trigger run when a workbook was not saved, so Google mails its owner', () => {
    setBackupSchedule(true);
    const migr = Array.from(gas.books.values()).find(b => b.name === 'MyAssistant_Project_MIGR')!;
    migr.editors.delete(ANN);
    migr.owner = PAUL;
    expect(() => backupTrigger()).toThrow(/incomplète/);
  });

  it('can store backups in another folder', () => {
    expect(folderIdFrom('https://drive.google.com/drive/folders/abcDEF12345?usp=sharing')).toBe('abcDEF12345');
    expect(() => setBackupFolder('https://example.com/x')).toThrow(/dossier Google Drive/);
    expect(() => setBackupFolder('https://drive.google.com/drive/folders/doesNotExist1')).toThrow(/ne s'ouvre pas/);
    const elsewhere = gas.createFolder('Backups', 'root');
    expect(setBackupFolder('https://drive.google.com/drive/folders/' + elsewhere.id).folderName).toBe('Backups');
    runBackup();
    expect(Array.from(gas.folders.values()).filter(f => f.parent === elsewhere.id)).toHaveLength(1);
    // Lien vide : retour au dossier à côté du classeur central, repris s'il existe déjà.
    expect(setBackupFolder('').folderName).toBe('');
    runBackup();
    runBackup();
    expect(Array.from(gas.folders.values()).filter(f => f.name === BACKUP_FOLDER_NAME)).toHaveLength(1);
  });

  it('restores a project content in place, keeping its members and a copy of the state before', () => {
    gas.as(PAUL);
    createTask('MIGR', { title: 'Avant' });
    gas.as(ANN);
    const set = (runBackup(), getBackupStatus().sets[0]);
    gas.as(PAUL);
    createTask('MIGR', { title: 'Après' });
    expect(titles('MIGR')).toEqual(['Après', 'Avant']);
    gas.as(ANN);
    const result = restoreProject('migr', set.id);
    expect(result.code).toBe('MIGR');
    expect(result.beforeUrl).toMatch(/spreadsheets/);
    gas.as(PAUL);
    expect(titles('MIGR')).toEqual(['Avant']);
    const before = Array.from(gas.books.values()).find(b => /avant restauration/.test(b.name))!;
    expect(before.getSheetByName('Tasks')!.data.some(r => r.indexOf('Après') >= 0)).toBe(true);
    gas.as(PAUL);
    expect(() => restoreProject('MIGR', set.id)).toThrow(/administrateurs/);
  });

  it('refuses a project missing from the chosen backup', () => {
    runBackup();
    const set = getBackupStatus().sets[0];
    createProject({ code: 'new', name: 'Nouveau' });
    expect(() => restoreProject('NEW', set.id)).toThrow(/pas dans la sauvegarde/);
    expect(() => restoreProject('MIGR', 'nope')).toThrow(/introuvable/);
  });

  it('bounds the number of backups kept', () => {
    expect(normalizeKeep('')).toBe(14);
    expect(normalizeKeep(0)).toBe(14);
    expect(normalizeKeep(500)).toBe(90);
    expect(normalizeKeep('7')).toBe(7);
  });
});
