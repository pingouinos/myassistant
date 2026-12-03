import { beforeEach, describe, expect, it } from 'vitest';
import { FakeGas } from './fake-gas';
import { checkWorkbooks, createProject, deleteMember, getProject, getProjectsFolder, setProjectsFolder, getProjectDescription, install, listUsers, saveMember, saveProjectIdentity, saveProjectSettings, saveUser, session, repairAccess, MISSING_CONSENT, NO_CENTRAL_ACCESS } from './workspace';
import {
  addComment, applyTemplate, createFromTemplate, createTask, deleteComment, deleteTask, deleteTemplate, editComment, getBoard, listActivity, listTemplates,
  moveTask, createTemplate, replaceTemplate, updateTasks, deleteTasks, duplicateTasks, listTrash, saveAsTemplate, saveTag, setInPlanning, updateTask, previewImport, importTasks, previewPlanImport, importPlan
} from './tasks';
import { getConfig } from '@myassistant/core';
import { SCHEMA_VERSION } from '../model/upgrades';
import { freezeVersion, getVersion, listVersions } from './versions';
import { deleteField, listFields, moveField, saveField } from './fields';

const ANN = 'ann@corp.com'; // admin global
const PAUL = 'paul@corp.com'; // éditeur du projet
const VERA = 'vera@corp.com'; // lectrice du projet
const EVE = 'eve@corp.com'; // utilisatrice sans projet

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
});

const book = (name: string) => [...gas.books.values()].find(b => b.name === name)!;

function setUpProject(): string {
  gas.as(ANN);
  install();
  [PAUL, VERA, EVE].forEach(email => saveUser({ email, role: 'member' }));
  createProject({ code: 'migr', name: 'Migration' });
  saveMember('MIGR', { email: PAUL, role: 'editor' });
  saveMember('MIGR', { email: VERA, role: 'viewer' });
  return 'MIGR';
}

/** Tous les jours travaillés : les dates des tests restent en jours calendaires. */
function everyDay(code: string): void {
  gas.as(ANN);
  saveProjectSettings(code, { workingDays: [1, 2, 3, 4, 5, 6, 7] });
  gas.as(PAUL);
}

describe('workspace', () => {
  it('makes the first installer the global admin, then refuses others', () => {
    expect(session().setupError).toMatch(/pas encore installée/);
    expect(install().globalRole).toBe('admin');
    saveUser({ email: PAUL, role: 'member' });
    gas.as(PAUL);
    expect(() => install()).toThrow(/administrateurs de l'application/);
  });

  it('lets only someone who can edit the script install the app', () => {
    // Classeur central partagé mais sans utilisateur : il ne fait pas d'EVE l'admin.
    gas.book(gas.properties.DATA_SPREADSHEET_ID).editors.add(EVE);
    gas.as(EVE);
    expect(session()).toMatchObject({ setupStep: 'users', canInstall: false });
    expect(() => install()).toThrow(/déployé l'application/);
    delete gas.properties.DATA_SPREADSHEET_ID;
    getConfig(true);
    expect(session()).toMatchObject({ setupStep: 'workbook', canInstall: false });
    expect(() => install()).toThrow(/déployé l'application/);
    expect(gas.books.size).toBe(2);
    gas.book(gas.scriptId).editors.add(PAUL);
    gas.as(PAUL);
    expect(session().canInstall).toBe(true);
    expect(install().globalRole).toBe('admin');
  });

  it('creates the central workbook on first launch and remembers its ID', () => {
    delete gas.properties.DATA_SPREADSHEET_ID;
    getConfig(true);
    expect(session().setupStep).toBe('workbook');
    expect(install().globalRole).toBe('admin');
    const id = gas.properties.DATA_SPREADSHEET_ID;
    const central = gas.book(id);
    expect(central.name).toBe('MyAssistant_Projects_Central');
    expect(central.getSheets().map(s => s.getName())).toEqual(['Users', 'ProjectRegistry']);
    expect(session().setupError).toBe('');
    // Déjà configuré : un second passage ne crée rien et reste réservé aux admins.
    gas.as(PAUL);
    expect(() => install()).toThrow(/pas accès au classeur central/);
    expect(gas.properties.DATA_SPREADSHEET_ID).toBe(id);
  });

  it('can take over an existing workbook from its link', () => {
    delete gas.properties.DATA_SPREADSHEET_ID;
    getConfig(true);
    const shared = gas.createBook('Central (shared drive)', ANN);
    const longId = 'x'.repeat(30);
    gas.books.set(longId, shared);
    shared.id = longId;
    expect(() => install('not a link')).toThrow(/Colle le lien/);
    gas.book(gas.scriptId).editors.add(PAUL);
    gas.as(PAUL);
    expect(() => install(`https://docs.google.com/spreadsheets/d/${longId}/edit#gid=0`)).toThrow(/ne s'ouvre pas/);
    expect(gas.properties.DATA_SPREADSHEET_ID).toBeUndefined();
    gas.as(ANN);
    install(`https://docs.google.com/spreadsheets/d/${longId}/edit#gid=0`);
    expect(gas.properties.DATA_SPREADSHEET_ID).toBe(longId);
    expect(shared.getSheets().map(s => s.getName())).toEqual(['Sheet1', 'Users', 'ProjectRegistry']);
  });

  it('creates a project workbook next to the central one, shared through Drive', () => {
    setUpProject();
    const reg = gas.book(gas.properties.DATA_SPREADSHEET_ID).getSheetByName('ProjectRegistry');
    expect(reg && reg.getLastRow()).toBe(2);
    const wb = [...gas.books.values()].find(b => b.name === 'MyAssistant_Project_MIGR')!;
    expect(wb.parent).toBe('shared-drive-folder');
    expect(wb.getSheets().map(s => s.getName())).toEqual(['README', 'Tasks', 'Members', 'Tags', 'Activity', 'Versions', 'Settings', 'Fields', '_Meta']);
    expect([...wb.editors]).toEqual([PAUL]);
    expect([...wb.viewers]).toEqual([VERA]);
  });

  it('creates new project workbooks in the folder chosen by an admin', () => {
    setUpProject();
    expect(getProjectsFolder()).toMatchObject({ name: 'shared-drive-folder', custom: false, lost: false });
    gas.as(PAUL);
    expect(() => setProjectsFolder('x')).toThrow();
    gas.as(ANN);
    expect(() => setProjectsFolder('https://example.com/x')).toThrow(/dossier Google Drive/);
    expect(() => setProjectsFolder('https://drive.google.com/drive/folders/doesNotExist1')).toThrow(/ne s'ouvre pas/);
    const projects = gas.createFolder('MyAssistant_Projects', 'shared-drive-folder');
    expect(setProjectsFolder('https://drive.google.com/drive/folders/' + projects.id + '?usp=sharing')).toMatchObject({ name: 'MyAssistant_Projects', custom: true });
    createProject({ code: 'next', name: 'Next' });
    expect(book('MyAssistant_Project_NEXT').parent).toBe(projects.id);
    // Projet déjà créé : il ne bouge pas.
    expect(book('MyAssistant_Project_MIGR').parent).toBe('shared-drive-folder');
    // Dossier supprimé : retour à côté du classeur central, signalé.
    projects.trashed = true;
    expect(getProjectsFolder()).toMatchObject({ name: 'shared-drive-folder', custom: false, lost: true });
    createProject({ code: 'other', name: 'Other' });
    expect(book('MyAssistant_Project_OTHER').parent).toBe('shared-drive-folder');
    expect(setProjectsFolder('')).toMatchObject({ custom: false, lost: false });
  });

  it('numbers the project code PRJ-00001… when left empty', () => {
    setUpProject();
    expect(createProject({ code: '', name: 'Migration ERP' }).code).toBe('PRJ-00001');
    expect(createProject({ code: '  ', name: 'Site web' }).code).toBe('PRJ-00002');
    expect(createProject({ name: 'Autre' }).code).toBe('PRJ-00003');
    expect(book('MyAssistant_Project_PRJ-00001')).toBeDefined();
  });

  it('can create one project in its own folder, without changing the default', () => {
    setUpProject();
    const def = gas.createFolder('MyAssistant_Projects', 'shared-drive-folder');
    const other = gas.createFolder('Ailleurs', 'root');
    setProjectsFolder('https://drive.google.com/drive/folders/' + def.id);
    expect(() => createProject({ code: 'bad', name: 'Bad', folder: 'https://drive.google.com/drive/folders/doesNotExist1' })).toThrow(/ne s'ouvre pas/);
    expect(book('MyAssistant_Project_BAD')).toBeUndefined();
    createProject({ code: 'own', name: 'Own', folder: 'https://drive.google.com/drive/folders/' + other.id });
    expect(book('MyAssistant_Project_OWN').parent).toBe(other.id);
    createProject({ code: 'next', name: 'Next', folder: '' });
    expect(book('MyAssistant_Project_NEXT').parent).toBe(def.id);
    expect(getProjectsFolder()).toMatchObject({ name: 'MyAssistant_Projects', custom: true });
  });

  it('shows each user only the projects they belong to', () => {
    setUpProject();
    gas.as(PAUL);
    expect(session().projects).toEqual([{ code: 'MIGR', name: 'Migration', color: '', role: 'editor' }]);
    gas.as(EVE);
    expect(session().projects).toEqual([]);
    expect(() => getProject('MIGR')).toThrow(/pas accès/);
    gas.as('stranger@corp.com');
    expect(session().setupError).toMatch(/pas accès au classeur central/);
  });

  it('lets a global admin rename a project and change its colour, keeping its code', () => {
    setUpProject();
    gas.as(PAUL);
    session();
    expect(() => saveProjectIdentity('MIGR', { name: 'Hijack' })).toThrow(/administrateurs de l'application/);
    gas.as(ANN);
    expect(() => saveProjectIdentity('MIGR', { name: '  ' })).toThrow(/nom/);
    expect(() => saveProjectIdentity('NOPE', { name: 'X' })).toThrow(/inconnu/);
    const p = saveProjectIdentity('migr', { name: 'Migration ERP', color: '#22a06b' });
    expect([p.code, p.name, p.color]).toEqual(['MIGR', 'Migration ERP', '#22a06b']);
    expect(saveProjectIdentity('MIGR', { name: 'Migration SI' }).color).toBe('#22a06b');
    gas.as(PAUL);
    expect(session().projects).toEqual([{ code: 'MIGR', name: 'Migration SI', color: '#22a06b', role: 'editor' }]);
  });

  it('writes the project description into a first README tab that follows tags, fields and renames', () => {
    const code = setUpProject();
    const wb = [...gas.books.values()].find(b => b.name === 'MyAssistant_Project_MIGR')!;
    const readme = () => wb.getSheetByName('README')!.getRange(1, 1, wb.getSheetByName('README')!.getLastRow(), 2).getValues().map(r => r.join(' | ')).join('\n');
    expect(readme()).toContain('Pas encore de description');
    gas.as(PAUL);
    expect(() => saveProjectSettings(code, { description: 'Hijack' })).toThrow(/administrateurs de ce projet/);
    gas.as(ANN);
    saveProjectSettings(code, { description: '=Objectif : migrer le SI\r\nPérimètre : finance', lang: 'en' });
    expect(readme()).toContain('Project description');
    expect(readme()).toContain("'=Objectif : migrer le SI\nPérimètre : finance");
    gas.as(VERA);
    expect(getProjectDescription(code)).toEqual({ description: '=Objectif : migrer le SI\nPérimètre : finance', lang: 'en' });
    gas.as(PAUL);
    saveTag(code, { name: 'Infra' });
    gas.as(ANN);
    saveField(code, { name: 'Lot SAP', type: 'select', options: 'Finance, RH' });
    saveProjectIdentity(code, { name: 'Migration SI' });
    expect(readme()).toContain('Infra');
    expect(readme()).toMatch(/F-\w+ \| Lot SAP; list; values: Finance, RH/);
    expect(readme()).toContain('MIGR: Migration SI');
    expect(wb.getSheets()[0].getName()).toBe('README');
    expect(() => saveProjectSettings(code, { description: 'x'.repeat(20001) })).toThrow(/trop longue/);
  });

  it('shows a project to a member as soon as they are added, despite the cache', () => {
    setUpProject();
    gas.as(EVE);
    expect(session().projects).toEqual([]);
    gas.as(ANN);
    saveMember('MIGR', { email: EVE, role: 'editor' });
    createProject({ code: 'next', name: 'Next' });
    saveMember('NEXT', { email: EVE, role: 'viewer' });
    gas.as(EVE);
    expect(session().projects.map(p => p.code)).toEqual(['MIGR', 'NEXT']);
    gas.as(ANN);
    deleteMember('NEXT', EVE);
    gas.as(EVE);
    expect(session().projects.map(p => p.code)).toEqual(['MIGR']);
  });

  it('lets only a project admin manage members, and keeps Drive in step', () => {
    setUpProject();
    gas.as(PAUL);
    expect(() => saveMember('MIGR', { email: EVE, role: 'viewer' })).toThrow(/administrateurs de ce projet/);
    expect(getProject('MIGR').members).toEqual([]);
    gas.as(ANN);
    deleteMember('MIGR', VERA);
    const wb = [...gas.books.values()].find(b => b.name === 'MyAssistant_Project_MIGR')!;
    expect(wb.viewers.has(VERA)).toBe(false);
    gas.as(VERA);
    expect(() => getProject('MIGR')).toThrow(/pas accès/);
  });

  it('gives global admins Drive access to every project, and takes it back', () => {
    setUpProject();
    const wb = () => [...gas.books.values()].find(b => b.name === 'MyAssistant_Project_MIGR')!;
    saveUser({ email: VERA, role: 'admin' });
    expect(wb().editors.has(VERA)).toBe(true);
    gas.as(VERA);
    expect(session().projects.map(p => p.role)).toEqual(['admin']);
    createProject({ code: 'erp', name: 'ERP' });
    const erp = [...gas.books.values()].find(b => b.name === 'MyAssistant_Project_ERP')!;
    expect(erp.editors.has(ANN)).toBe(true);
    gas.as(ANN);
    saveUser({ email: VERA, role: 'member' });
    expect(wb().editors.has(VERA)).toBe(false);
    expect(wb().viewers.has(VERA)).toBe(true); // reste lectrice de MIGR
    expect(erp.canRead(VERA)).toBe(true); // propriétaire du classeur qu'elle a créé
  });

  it('shares the central workbook with every user', () => {
    setUpProject();
    gas.as(EVE);
    expect(listUsers().map(u => u.email)).toEqual([ANN, PAUL, VERA, EVE]);
  });

  it('shares the central workbook again with a member who lost it, when added to a project or on repair', () => {
    setUpProject();
    const central = gas.book(gas.properties.DATA_SPREADSHEET_ID);
    // Comme un utilisateur ajouté à la main dans l'onglet Users, ou un partage retiré dans Drive.
    central.viewers.delete(EVE);
    central.viewers.delete(VERA);
    gas.as(EVE);
    for (const k of Object.keys(gas.scriptCache)) delete gas.scriptCache[k]; // cache de deux minutes expiré
    const refused = session().setupError;
    expect(refused.startsWith(NO_CENTRAL_ACCESS)).toBe(true);
    expect(refused).toContain('Compte connecté : ' + EVE);
    expect(refused).toContain('(Google : You do not have permission');
    // Partagé dans Drive, mais Sheets refuse (autorisation) : on ne parle pas de partage manquant.
    gas.as(PAUL);
    gas.sheetsUnauthorized.add(PAUL);
    for (const k of Object.keys(gas.scriptCache)) delete gas.scriptCache[k];
    // Accès aux classeurs décoché sur l'écran de Google : on le redemande, sans parler de partage.
    const denied = session();
    expect(denied.setupError).toBe(MISSING_CONSENT);
    expect(denied.authUrl).toBe('https://script.google.com/macros/s/APP/auth');
    expect(denied.refused).toBeUndefined();
    gas.sheetsUnauthorized.delete(PAUL);

    gas.as(ANN);
    saveMember('MIGR', { email: EVE, role: 'viewer' });
    expect(central.viewers.has(EVE)).toBe(true);
    expect(gas.googleShareMails).not.toContain(EVE);
    gas.as(EVE);
    expect(session().projects.map(p => p.code)).toEqual(['MIGR']);

    gas.as(ANN);
    const wb = gas.book(String(getProject('MIGR').workbookUrl).split('/d/')[1]);
    wb.viewers.delete(VERA);
    const res = repairAccess();
    expect(res.errors).toEqual([]);
    expect(res.fixed).toEqual([VERA + ' → MyAssistant_Data (lecteur)', VERA + ' → MIGR (lecteur)']);
    expect(central.viewers.has(VERA) && wb.viewers.has(VERA)).toBe(true);
    expect(repairAccess().fixed).toEqual([]);
    // Classeur central lisible, mais pas celui du projet : liste vide expliquée, et pas gardée en cache.
    gas.as(ANN);
    repairAccess();
    wb.viewers.delete(EVE);
    gas.as(EVE);
    const s1 = session();
    expect(s1.projects).toEqual([]);
    expect(s1.refused && s1.refused.map(r => r.code)).toEqual(['MIGR']);
    wb.viewers.add(EVE);
    expect(session().projects.map(p => p.code)).toEqual(['MIGR']);
    expect(session().refused).toBeUndefined();
    gas.as(PAUL);
    expect(() => repairAccess()).toThrow();
  });
});

describe('member invitations', () => {
  it('shares without Google\'s e-mail and sends the app\'s invitation only when asked', () => {
    gas.as(ANN);
    install();
    [PAUL, VERA, EVE].forEach(email => saveUser({ email, role: 'member' }));
    createProject({ code: 'migr', name: 'Migration' });
    gas.mails = [];
    saveMember('MIGR', { email: PAUL, role: 'editor', notify: true });
    saveMember('MIGR', { email: VERA, role: 'viewer' });
    saveMember('MIGR', { email: PAUL, role: 'viewer', notify: true }); // changement de rôle : pas de nouvel e-mail
    expect(gas.googleShareMails).toEqual([]);
    expect(gas.mails.map(m => [m.from, m.to])).toEqual([[ANN, PAUL]]);
    expect(gas.mails[0].subject).toContain('Migration');
    expect(gas.mails[0].body).toContain('Éditeur');
    expect(gas.mails[0].body).toContain('https://script.google.com/macros/s/APP/exec?projet=MIGR');
    const wb = gas.book(getProjectBookId('MIGR'));
    expect([wb.viewers.has(PAUL), wb.editors.has(PAUL), wb.viewers.has(VERA)]).toEqual([true, false, true]);
  });

  it('sends the first-opening steps until the person has opened the app, then a short invitation', () => {
    gas.as(ANN);
    install();
    saveUser({ email: PAUL, role: 'member' });
    createProject({ code: 'migr', name: 'Migration' });
    createProject({ code: 'data', name: 'Data' });
    gas.mails = [];
    saveMember('MIGR', { email: PAUL, role: 'editor', notify: true });
    expect(gas.mails[0].body).toContain('Google vous demande d\'autoriser');
    gas.as(PAUL);
    session();
    gas.as(ANN);
    saveMember('DATA', { email: PAUL, role: 'editor', notify: true });
    expect(gas.mails[1].body).toContain('« Data »');
    expect(gas.mails[1].body).not.toContain('autoriser');
  });

  it('adds nobody and returns the consent link while the admin has not allowed sending e-mails', () => {
    gas.as(ANN);
    install();
    saveUser({ email: PAUL, role: 'member' });
    createProject({ code: 'migr', name: 'Migration' });
    gas.mailUnauthorized.add(ANN);
    expect(() => saveMember('MIGR', { email: PAUL, role: 'editor', notify: true }))
      .toThrow(/autorisé MyAssistant à envoyer des e-mails.*\[mail-auth:https:\/\/script\.google\.com\/macros\/s\/APP\/auth\]/);
    expect(getProject('MIGR').members.map(m => m.email)).not.toContain(PAUL);
    saveMember('MIGR', { email: PAUL, role: 'editor' }); // sans invitation : rien à autoriser
    expect(session().authUrl).toBeUndefined(); // l'envoi d'e-mails refusé n'empêche pas d'ouvrir l'appli
    gas.mailUnauthorized.delete(ANN);
    expect(gas.mails).toEqual([]);
  });

  it('falls back to DriveApp (and Google\'s e-mail) without the Drive advanced service', () => {
    gas.driveService = false;
    gas.install();
    gas.as(ANN);
    install();
    saveUser({ email: PAUL, role: 'member' });
    createProject({ code: 'migr', name: 'Migration' });
    saveMember('MIGR', { email: PAUL, role: 'editor' });
    expect(gas.googleShareMails).toEqual([PAUL, PAUL]);
    expect(gas.book(getProjectBookId('MIGR')).editors.has(PAUL)).toBe(true);
  });
});

function getProjectBookId(code: string): string {
  return getProject(code).workbookUrl.split('/d/')[1];
}

describe('domain read (D-036)', () => {
  const OUT = 'out@corp.com'; // du domaine, inscrit nulle part

  it('opens a project read-only to anyone in the domain, and closes it again', () => {
    const code = setUpProject();
    createTask(code, { title: 'Lot 1', origin: 'gantt', start: '2026-10-01', end: '2026-10-31' });
    gas.as(OUT);
    expect(session().setupError).toMatch(/classeur central/);
    expect(() => getBoard(code)).toThrow();

    gas.as(ANN);
    expect(saveProjectSettings(code, { domainRead: true }).domainRead).toBe(true);
    expect(gas.book(gas.properties.DATA_SPREADSHEET_ID).domainRead).toBe(true);
    gas.as(OUT);
    expect(session()).toMatchObject({ globalRole: 'none', setupError: '', projects: [{ code, role: 'viewer' }] });
    expect(getBoard(code).tasks.map(t => t.title)).toEqual(['Lot 1']);
    expect(() => createTask(code, { title: 'Non', origin: 'kanban' })).toThrow(/Lecture seule|lecteur/);

    gas.as(ANN);
    expect(saveProjectSettings(code, { domainRead: false }).domainRead).toBe(false);
    expect(gas.book(gas.properties.DATA_SPREADSHEET_ID).domainRead).toBe(false);
    gas.as(OUT);
    expect(session().projects).toEqual([]);
    expect(() => getBoard(code)).toThrow();
  });

  it('keeps deactivated users out and the switch for global admins', () => {
    const code = setUpProject();
    gas.as(ANN);
    saveProjectSettings(code, { domainRead: true });
    saveUser({ email: EVE, role: 'member', active: false });
    gas.as(EVE);
    expect(session().setupError).toMatch(/utilisateur actif/);
    expect(() => getBoard(code)).toThrow(/pas membre/);
    gas.as(ANN);
    saveMember(code, { email: PAUL, role: 'admin' });
    gas.as(PAUL);
    expect(() => saveProjectSettings(code, { domainRead: false })).toThrow(/administrateurs de l'application/);
  });

  it('keeps the central workbook open while another project still is', () => {
    const code = setUpProject();
    gas.as(ANN);
    createProject({ code: 'next', name: 'Next' });
    saveProjectSettings(code, { domainRead: true });
    saveProjectSettings('NEXT', { domainRead: true });
    saveProjectSettings(code, { domainRead: false });
    expect(gas.book(gas.properties.DATA_SPREADSHEET_ID).domainRead).toBe(true);
    saveProjectSettings('NEXT', { domainRead: false });
    expect(gas.book(gas.properties.DATA_SPREADSHEET_ID).domainRead).toBe(false);
  });
});

describe('owner e-mails', () => {
  const paul = { name: 'Paul', email: PAUL };
  const vera = { name: 'Vera', email: VERA };

  it('e-mails each owner added by someone else, once, with a link to the card', () => {
    const code = setUpProject();
    gas.as(ANN);
    saveUser({ email: ANN, name: 'Ann Admin', role: 'admin' });
    gas.mails = [];
    const task = createTask(code, { title: 'Recette', origin: 'kanban', due: '2026-11-30', owners: [paul, { name: 'Ann', email: ANN }, { name: 'Bob', email: '' }] });
    expect(gas.mails.map(m => [m.from, m.to])).toEqual([[ANN, PAUL]]);
    expect(gas.mails[0].subject).toBe('[MyAssistant] Ann Admin vous a confié « Recette »');
    expect(gas.mails[0].body).toContain('30/11/2026');
    expect(gas.mails[0].body).toContain(`https://script.google.com/macros/s/APP/exec?projet=MIGR&carte=${task.id}`);
    expect(gas.mails[0].body).not.toContain('pas encore membre');

    gas.mails = [];
    expect(updateTask(code, task.id, { title: 'Recette v2', owners: [paul] }).notified).toBeUndefined();
    expect(updateTask(code, task.id, { priority: 'P1' }).notified).toBeUndefined();
    expect(gas.mails).toEqual([]);
    expect(updateTask(code, task.id, { owners: [paul, vera] }).notified).toEqual(['Vera']);
    expect(gas.mails.map(m => m.to)).toEqual([VERA]);
  });

  it('tells an owner outside the project, and never fails the save on a mail error', () => {
    const code = setUpProject();
    gas.as(PAUL);
    const task = createTask(code, { title: 'Audit', origin: 'kanban' });
    gas.mails = [];
    updateTask(code, task.id, { owners: [{ name: 'Zoé', email: 'zoe@corp.com' }] });
    expect(gas.mails[0].from).toBe(PAUL);
    expect(gas.mails[0].body).toContain('Vous n\'êtes pas encore membre de ce projet');

    const send = (globalThis as unknown as { MailApp: { sendEmail: unknown } }).MailApp;
    send.sendEmail = () => { throw new Error('quota'); };
    const res = updateTask(code, task.id, { owners: [vera] });
    expect(res.notified).toBeUndefined();
    expect(getBoard(code).tasks.find(t => t.id === task.id)!.owners).toEqual([vera]);
  });

  it('saves the card and returns the consent link when the user has not allowed sending e-mails', () => {
    const code = setUpProject();
    gas.as(PAUL);
    gas.mailUnauthorized.add(PAUL);
    const created = createTask(code, { title: 'Audit', origin: 'kanban', owners: [vera] });
    expect(created.unnotified).toEqual(['Vera']);
    expect(created.mailAuthError).toMatch(/\[mail-auth:https:\/\/script\.google\.com\/macros\/s\/APP\/auth\]$/);
    const res = updateTask(code, created.id, { owners: [vera, { name: 'Zoé', email: 'zoe@corp.com' }] });
    expect([res.notified, res.unnotified]).toEqual([undefined, ['Zoé']]);
    expect(getBoard(code).tasks.find(t => t.id === created.id)!.owners.map(o => o.name)).toEqual(['Vera', 'Zoé']);
    expect(gas.mails).toEqual([]);
  });
});

describe('watcher e-mails', () => {
  const vera = { name: 'Vera', email: VERA };
  const zoe = { name: 'Zoé', email: 'zoe@corp.com' };

  it('e-mails the watchers once when the card moves to Done, with its last comment, and logs it', () => {
    const code = setUpProject();
    gas.as(PAUL);
    const task = createTask(code, { title: 'Recette', origin: 'kanban', watchers: [vera, { name: 'Paul', email: PAUL }, { name: 'Libre', email: '' }] });
    expect(task.watchers).toEqual([vera, { name: 'Paul', email: PAUL }]);
    addComment(code, task.id, 'PV signé, en ligne vendredi');
    gas.mails = [];
    expect(updateTask(code, task.id, { state: 'In progress' }).notified).toBeUndefined();
    const res = updateTask(code, task.id, { state: 'Done' });
    expect(res.notified).toEqual(['Vera']);
    expect(gas.mails.map(m => [m.from, m.to])).toEqual([[PAUL, VERA]]);
    expect(gas.mails[0].subject).toBe('[MyAssistant] « Recette » est terminée');
    expect(gas.mails[0].body).toContain('PV signé, en ligne vendredi');
    expect(gas.mails[0].body).toContain(`exec?projet=MIGR&carte=${task.id}`);
    expect(listActivity(code, task.id).some(a => a.field === 'watchersNotified' && a.after === 'Vera')).toBe(true);

    gas.mails = [];
    updateTask(code, task.id, { state: 'Done', title: 'Recette OK' });
    expect(gas.mails).toEqual([]);
  });

  it('sends one e-mail per watcher for a bulk close, and tells a watcher outside the project', () => {
    const code = setUpProject();
    gas.as(PAUL);
    const a = createTask(code, { title: 'A', origin: 'kanban', watchers: [zoe, vera] });
    const b = createTask(code, { title: 'B', origin: 'kanban', watchers: [zoe] });
    gas.mails = [];
    const res = updateTasks(code, [{ id: a.id, input: { state: 'Done' } }, { id: b.id, input: { state: 'Done' } }]);
    expect(res.notified).toEqual(['Zoé', 'Vera']);
    expect(gas.mails.map(m => m.to)).toEqual(['zoe@corp.com', VERA]);
    expect(gas.mails[0].subject).toBe('[MyAssistant] 2 cartes terminées dans « Migration »');
    expect(gas.mails[0].body).toContain('Vous n\'êtes pas membre de ce projet');
    expect(gas.mails[1].body).not.toContain('pas membre');
  });

  it('keeps the save and returns the consent link when e-mails are not allowed', () => {
    const code = setUpProject();
    gas.as(PAUL);
    const task = createTask(code, { title: 'Audit', origin: 'kanban', watchers: [vera] });
    gas.mailUnauthorized.add(PAUL);
    const res = updateTask(code, task.id, { state: 'Done' });
    expect(res.task.state).toBe('Done');
    expect(res.unnotified).toEqual(['Vera']);
    expect(res.mailAuthError).toMatch(/mail-auth:/);
    expect(gas.mails).toEqual([]);
  });
});

describe('tasks', () => {
  it('builds the tree with the planning rules', () => {
    const code = setUpProject();
    gas.as(PAUL);
    const lot = createTask(code, { title: 'Lot 1', origin: 'gantt', start: '2026-10-01', end: '2026-10-31' });
    expect(lot.inPlanning).toBe(true);
    const action = createTask(code, { title: 'Relancer François', origin: 'kanban' });
    expect(action.inPlanning).toBe(false);
    const sub = createTask(code, { title: 'Recette', parentId: lot.id, start: '2026-10-05', end: '2026-10-10', progress: 50 });
    expect(sub.inPlanning).toBe(true); // hérite du parent
    moveTask(code, action.id, sub.id);

    const board = getBoard(code);
    expect(board.tasks).toHaveLength(3);
    expect(board.rollups[lot.id]).toMatchObject({ start: '2026-10-05', end: '2026-10-10', progress: 50, openOutside: 1 });
  });

  it('cascades the planning flag and refuses a seventh level', () => {
    const code = setUpProject();
    gas.as(PAUL);
    const a = createTask(code, { title: 'A', origin: 'kanban' });
    const b = createTask(code, { title: 'B', parentId: a.id });
    const c = createTask(code, { title: 'C', parentId: b.id });
    const d = createTask(code, { title: 'D', parentId: c.id });
    const e = createTask(code, { title: 'E', parentId: d.id });
    const f = createTask(code, { title: 'F', parentId: e.id });
    expect(() => createTask(code, { title: 'G', parentId: f.id })).toThrow(/6 niveaux au plus/);
    expect(setInPlanning(code, f.id, true).map(t => t.id).sort()).toEqual([a.id, b.id, c.id, d.id, e.id, f.id].sort());
    expect(setInPlanning(code, b.id, false).map(t => t.id).sort()).toEqual([b.id, c.id, d.id, e.id, f.id].sort());
    expect(deleteTask(code, b.id).ids.sort()).toEqual([b.id, c.id, d.id, e.id, f.id].sort());
    expect(getBoard(code).tasks.map(t => t.id)).toEqual([a.id]);
  });

  it('dates a dependent task from its duration alone', () => {
    const code = setUpProject();
    everyDay(code);
    const a = createTask(code, { title: 'A', origin: 'gantt', start: '2099-03-01', end: '2099-03-10' });
    const b = createTask(code, { title: 'B', origin: 'gantt' });
    updateTask(code, b.id, { dependencies: [a.id] });
    const res = updateTask(code, b.id, { start: '', end: '', duration: 5 });
    expect(res.task).toMatchObject({ start: '2099-03-11', end: '2099-03-15', due: '2099-03-15' });

    const c = createTask(code, { title: 'C', origin: 'gantt', dependencies: [b.id], duration: 2 });
    expect(c).toMatchObject({ start: '2099-03-16', end: '2099-03-17' });
    // Sans prédécesseur daté : à partir d'aujourd'hui, pour pouvoir la relier.
    const d = createTask(code, { title: 'D', origin: 'gantt', duration: 1 });
    expect(d.start).toBe(d.end);
    expect(d.start).not.toBe('');
  });

  it('dates a new milestone without asking for a duration', () => {
    const code = setUpProject();
    gas.as(PAUL);
    const a = createTask(code, { title: 'A', origin: 'gantt', start: '2099-03-01', end: '2099-03-10' });
    const m = createTask(code, { title: 'M', origin: 'gantt', milestone: true, dependencies: [a.id] });
    // Comme dans MS Project : le jour même de la fin de sa précédente, et pas verrouillé.
    expect(m).toMatchObject({ start: '2099-03-10', end: '2099-03-10', locked: false });
    // Il suit sa précédente quand elle bouge.
    updateTask(code, a.id, { start: '2099-03-01', end: '2099-03-12' });
    expect(getBoard(code).tasks.find(x => x.id === m.id)).toMatchObject({ start: '2099-03-12', end: '2099-03-12' });
    const alone = createTask(code, { title: 'Go', origin: 'gantt', milestone: true });
    expect(alone.start).not.toBe('');
    expect(alone.end).toBe(alone.start);
    // Coché « jalon » plus tard sur une tâche sans dates : elle se date aussi.
    const t = createTask(code, { title: 'T', origin: 'gantt' });
    expect(updateTask(code, t.id, { milestone: true }).task.start).not.toBe('');
  });

  it('counts durations and lags in the project\'s working days (D-032)', () => {
    const code = setUpProject();
    expect(getProject(code).workingDays).toEqual([1, 2, 3, 4, 5]);
    gas.as(PAUL);
    expect(() => saveProjectSettings(code, { workingDays: [1, 2, 3, 4] })).toThrow(/administrateurs/);
    // A : du lundi 2 au vendredi 6 novembre 2026.
    const a = createTask(code, { title: 'A', origin: 'gantt', start: '2026-11-02', end: '2026-11-06' });
    const b = createTask(code, { title: 'B', origin: 'gantt', duration: 3, dependencies: [a.id] });
    expect(b).toMatchObject({ start: '2026-11-09', end: '2026-11-11' });
    const c = createTask(code, { title: 'C', origin: 'gantt', duration: 1, dependencies: [a.id + ':FS+2'] });
    expect(c).toMatchObject({ start: '2026-11-11', end: '2026-11-11' });
    const m = createTask(code, { title: 'M', origin: 'gantt', milestone: true, dependencies: [a.id] });
    expect(m).toMatchObject({ start: '2026-11-06', end: '2026-11-06' });
    // A finit un jour plus tard (le lundi) : B garde ses 3 jours travaillés.
    updateTask(code, a.id, { start: '2026-11-02', end: '2026-11-09' });
    const byId = new Map(getBoard(code).tasks.map(t => [t.id, t]));
    expect(byId.get(b.id)).toMatchObject({ start: '2026-11-10', end: '2026-11-12' });
    expect(byId.get(m.id)).toMatchObject({ start: '2026-11-09' });

    // Le samedi devient travaillé : seules les modifications suivantes en tiennent compte.
    gas.as(ANN);
    expect(saveProjectSettings(code, { workingDays: [6, 1, 2, 3, 4, 5] }).workingDays).toEqual([1, 2, 3, 4, 5, 6]);
    expect(() => saveProjectSettings(code, { workingDays: [] })).toThrow(/au moins un jour/);
    updateTask(code, a.id, { start: '2026-11-02', end: '2026-11-06' });
    expect(getBoard(code).tasks.find(t => t.id === b.id)).toMatchObject({ start: '2026-11-07', end: '2026-11-10' });
  });

  it('keeps each person\'s capacity and each task\'s effort for the Workload view', () => {
    const code = setUpProject();
    expect(getProject(code).capacity).toEqual({});
    gas.as(PAUL);
    expect(() => saveProjectSettings(code, { capacity: { 'paul@x.com': 50 } })).toThrow(/administrateurs/);
    const t = createTask(code, { title: 'Estimée', effort: 2.5 } as never);
    expect(t.effort).toBe(2.5);
    expect(updateTask(code, t.id, { effort: null } as never).task.effort).toBeNull();
    expect(() => updateTask(code, t.id, { effort: -1 } as never)).toThrow(/nombre de jours positif/);
    expect(updateTask(code, t.id, { assignments: { 'Paul@Corp.com': 50, ann: '' } } as never).task.assignments).toEqual({ 'paul@corp.com': 50 });
    expect(updateTask(code, t.id, { assignments: {} } as never).task.assignments).toEqual({});
    expect(() => updateTask(code, t.id, { assignments: { paul: 250 } } as never)).toThrow(/entre 0 et 200/);
    gas.as(ANN);
    expect(saveProjectSettings(code, { capacity: { 'Paul@X.com': 50, Prestataire: '20' } }).capacity).toEqual({ 'paul@x.com': 50, prestataire: 20 });
    expect(saveProjectSettings(code, { capacity: { prestataire: 100 } }).capacity).toEqual({ 'paul@x.com': 50 });
    expect(() => saveProjectSettings(code, { capacity: { x: 300 } })).toThrow(/entre 0 et 100/);
    expect(getProject(code).capacity).toEqual({ 'paul@x.com': 50 });
  });

  it('links tasks whose dates Sheets stores as real dates', () => {
    const code = setUpProject();
    gas.as(PAUL);
    // Relue de la feuille, la fin (« Sun Jan 10 … ») précède le début (« Tue Dec 22 … ») dans l'ordre alphabétique.
    const a = createTask(code, { title: 'Tests intégrations', origin: 'gantt', start: '2026-12-05', end: '2026-12-09' });
    const b = createTask(code, { title: 'Tests fonctionnels', origin: 'gantt', start: '2026-12-22', end: '2027-01-10' });
    const res = updateTask(code, b.id, { dependencies: [a.id] });
    // Dès que possible (D-031) : le lendemain de la fin de sa précédente, à durée égale.
    expect(res.task).toMatchObject({ start: '2026-12-10', end: '2026-12-29', dependencies: [a.id] });
    expect(listActivity(code, b.id).filter(i => i.kind === 'change').map(i => [i.field, i.before, i.after])).toEqual(
      expect.arrayContaining([['start', '2026-12-22', '2026-12-10'], ['end', '2027-01-10', '2026-12-29']]));
  });

  it('schedules linked tasks as soon as possible, with link types and lags (D-031)', () => {
    const code = setUpProject();
    everyDay(code);
    const a = createTask(code, { title: 'A', origin: 'gantt', start: '2099-03-01', end: '2099-03-10' });
    const b = createTask(code, { title: 'B', origin: 'gantt', start: '2099-04-01', end: '2099-04-03', dependencies: [a.id + ':FS+2'] });
    expect(b).toMatchObject({ start: '2099-03-13', end: '2099-03-15' });
    const c = createTask(code, { title: 'C', origin: 'gantt', duration: 4, dependencies: [a.id + ':SS'] });
    expect(c).toMatchObject({ start: '2099-03-01', end: '2099-03-04' });

    // La précédente avance : les suivantes avancent aussi.
    expect(updateTask(code, a.id, { start: '2099-02-20', end: '2099-03-01' }).rescheduled).toBe(2);
    const byId = () => new Map(getBoard(code).tasks.map(t => [t.id, t]));
    expect(byId().get(b.id)).toMatchObject({ start: '2099-03-04', end: '2099-03-06' });
    expect(byId().get(c.id)).toMatchObject({ start: '2099-02-20', end: '2099-02-23' });

    // Déplacée à la main, une tâche liée garde sa place : le décalage du lien l'absorbe.
    const moved = updateTask(code, b.id, { start: '2099-03-09', end: '2099-03-11' });
    expect(moved.task).toMatchObject({ start: '2099-03-09', dependencies: [a.id + ':FS+7'] });
    updateTask(code, a.id, { start: '2099-02-21', end: '2099-03-02' });
    expect(byId().get(b.id)).toMatchObject({ start: '2099-03-10', end: '2099-03-12' });

    expect(() => updateTask(code, a.id, { dependencies: [b.id] })).toThrow(/boucle/);
  });

  it('refuses a link between a task and its own parent or subtask, but keeps an old one', () => {
    const code = setUpProject();
    everyDay(code);
    const p = createTask(code, { title: 'P', origin: 'gantt' });
    const k = createTask(code, { title: 'K', origin: 'gantt', parentId: p.id, start: '2099-03-01', end: '2099-03-02' });
    const o = createTask(code, { title: 'O', origin: 'gantt', start: '2099-03-01', end: '2099-03-02' });
    expect(() => updateTask(code, k.id, { dependencies: [p.id] })).toThrow(/parente/);
    expect(() => updateTask(code, p.id, { dependencies: [k.id] })).toThrow(/parente/);
    // Lien devenu parent/enfant par un déplacement : la fiche s'enregistre encore avec lui.
    updateTask(code, k.id, { dependencies: [o.id] });
    moveTask(code, o.id, k.id);
    expect(updateTask(code, k.id, { dependencies: [o.id + ':SS+1'] }).task.dependencies).toEqual([o.id + ':SS+1']);
  });

  it('logs changes and comments in the activity, newest first', () => {
    const code = setUpProject();
    gas.as(PAUL);
    const t = createTask(code, { title: 'Budget voyage' });
    updateTask(code, t.id, { state: 'In progress', description: 'pas tracé' });
    const comment = addComment(code, t.id, 'Demander à François');
    const items = listActivity(code, t.id);
    expect(items.map(i => i.kind + ':' + (i.field || i.text))).toEqual(['comment:Demander à François', 'change:state', 'change:created']);
    expect(items[0].by).toBe(PAUL);

    gas.as(ANN);
    expect(() => editComment(code, comment.id, 'x')).toThrow(/Seul l'auteur/);
    gas.as(PAUL);
    expect(editComment(code, comment.id, 'Demander à François (budget)').text).toMatch(/budget/);
    deleteComment(code, comment.id);
    expect(listActivity(code, t.id).some(i => i.kind === 'comment')).toBe(false);
  });

  it('keeps viewers read-only, in the app and in Drive', () => {
    const code = setUpProject();
    gas.as(PAUL);
    createTask(code, { title: 'x' });
    gas.as(VERA);
    expect(getBoard(code).tasks).toHaveLength(1);
    expect(() => createTask(code, { title: 'y' })).toThrow(/Lecture seule/);
    expect(() => saveTag(code, { name: 'Infra' })).toThrow(/Lecture seule/);
  });

  it('manages the project tags', () => {
    const code = setUpProject();
    gas.as(PAUL);
    const tags = saveTag(code, { name: 'Infra', color: '#16a765' });
    expect(tags).toMatchObject([{ name: 'Infra', color: '#16a765' }]);
    expect(() => saveTag(code, { name: 'infra' })).toThrow(/existe déjà/);
    expect(getBoard(code).tags).toHaveLength(1);
  });

  it('saves a branch as a template, hidden everywhere, and creates copies from it', () => {
    const code = setUpProject();
    everyDay(code);
    const lot = createTask(code, { title: 'Recette', inPlanning: true });
    const a = createTask(code, { title: 'Préparer', parentId: lot.id, inPlanning: true, start: '2026-11-02', end: '2026-11-06' });
    createTask(code, { title: 'Exécuter', parentId: lot.id, inPlanning: true, start: '2026-11-09', end: '2026-11-10', dependencies: [a.id] });
    gas.as(VERA);
    expect(() => saveAsTemplate(code, lot.id)).toThrow(/Lecture seule/);
    gas.as(PAUL);
    const [tpl] = saveAsTemplate(code, lot.id);
    expect(tpl).toMatchObject({ title: 'Recette', count: 3, start: '2026-11-02' });
    // Le modèle n'est ni dans le tableau, ni modifiable comme une tâche.
    expect(getBoard(code).tasks).toHaveLength(3);
    expect(getBoard(code).templates).toEqual([tpl]);
    expect(() => updateTask(code, tpl.id, { title: 'x' })).toThrow(/introuvable/);

    const host = createTask(code, { title: 'Phase 2' });
    const created = createFromTemplate(code, tpl.id, { parentId: host.id, start: '2026-12-07' });
    expect(created.filter(t => t.title !== 'Phase 2').map(t => [t.title, t.start, t.end])).toEqual([
      ['Recette', '', ''], ['Préparer', '2026-12-07', '2026-12-11'], ['Exécuter', '2026-12-12', '2026-12-13']
    ]);
    const copyA = created.find(t => t.title === 'Préparer')!;
    expect(created.find(t => t.title === 'Exécuter')!.dependencies).toEqual([copyA.id]);
    // « Exécuter » suivait « Préparer » au plus tôt (tous les jours travaillés) : l'écart est gardé.
    // Une branche au planning y fait entrer son nouveau parent.
    expect(getBoard(code).tasks.find(t => t.id === host.id)!.inPlanning).toBe(true);
    expect(getBoard(code).tasks).toHaveLength(7);

    // Deux niveaux de modèle : sous un niveau 4, oui ; sous un niveau 5, ce serait un septième.
    const l4 = createTask(code, { title: 'L4', parentId: copyA.id });
    const l5 = createTask(code, { title: 'L5', parentId: l4.id });
    expect(() => createFromTemplate(code, tpl.id, { parentId: l4.id })).not.toThrow();
    expect(() => createFromTemplate(code, tpl.id, { parentId: l5.id })).toThrow(/6 niveaux au plus/);

    expect(deleteTemplate(code, tpl.id)).toEqual([]);
    expect(listTemplates(code)).toEqual([]);
    expect(getBoard(code).tasks).toHaveLength(12);
  });

  it('edits templates in their own space, like tasks, without touching the project', () => {
    const code = setUpProject();
    everyDay(code);
    gas.as(PAUL);
    const T = 'templates' as const;
    // Un modèle se crée et se remplit directement dans l'espace des modèles.
    const root = createTask(code, { title: 'Recette', inPlanning: true }, T);
    const a = createTask(code, { title: 'Préparer', parentId: root.id, inPlanning: true, start: '2026-11-02', end: '2026-11-06' }, T);
    const b = createTask(code, { title: 'Exécuter', parentId: root.id, inPlanning: true, start: '2026-11-03', end: '2026-11-03' }, T);
    const deep = createTask(code, { title: 'Vérifier', parentId: root.id }, T);
    expect(getBoard(code).tasks).toEqual([]);
    expect(getBoard(code, T).tasks.map(t => t.title)).toEqual(['Recette', 'Préparer', 'Exécuter', 'Vérifier']);
    expect(listTemplates(code)).toMatchObject([{ id: root.id, title: 'Recette', count: 4 }]);

    // Liens et report comme dans le projet, entre tâches du modèle seulement : « Exécuter » passe après « Préparer ».
    const res = updateTask(code, b.id, { dependencies: [a.id] }, T);
    expect(res.task.dependencies).toEqual([a.id]);
    expect(getBoard(code, T).tasks.find(t => t.id === b.id)!.start).toBe('2026-11-07');
    moveTask(code, deep.id, a.id, null, T);
    expect(getBoard(code, T).tasks.find(t => t.id === deep.id)!.parentId).toBe(a.id);

    // Un modèle ne prévient personne et ne porte pas de récurrence.
    gas.mails = [];
    updateTask(code, a.id, { owners: [{ name: 'Ann', email: ANN }] }, T);
    expect(gas.mails).toEqual([]);
    expect(() => updateTask(code, a.id, { recurrence: { pattern: 'weekly' } as never }, T)).toThrow(/récurrent/);

    // Les deux espaces ne se voient pas.
    const task = createTask(code, { title: 'Vraie tâche' });
    expect(() => updateTask(code, task.id, { title: 'x' }, T)).toThrow(/introuvable/);
    expect(() => updateTask(code, a.id, { title: 'x' })).toThrow(/introuvable/);
    expect(() => moveTask(code, a.id, task.id)).toThrow(/introuvable/);
    expect(() => createTask(code, { title: 'x', parentId: task.id }, T)).toThrow(/introuvable/);
    gas.as(VERA);
    expect(() => createTask(code, { title: 'x' }, T)).toThrow(/Lecture seule/);
    gas.as(PAUL);

    // La copie reprend le modèle modifié ; retirer une sous-tâche la retire du modèle.
    deleteTask(code, deep.id, false, T);
    const created = createFromTemplate(code, root.id, { start: '2026-12-07' });
    expect(created.map(t => [t.title, t.start, t.end])).toEqual([
      ['Recette', '', ''], ['Préparer', '2026-12-07', '2026-12-11'], ['Exécuter', '2026-12-12', '2026-12-12']
    ]);
    expect(getBoard(code).tasks.map(t => t.title).sort()).toEqual(['Exécuter', 'Préparer', 'Recette', 'Vraie tâche']);
    expect(listTemplates(code)).toMatchObject([{ id: root.id, count: 3 }]);
  });

  it('replaces a template from a card and applies its subtasks to an existing card, ClickUp style', () => {
    const code = setUpProject();
    everyDay(code);
    gas.as(PAUL);
    const T = 'templates' as const;
    const first = createTemplate(code, { title: 'Décision' })[0];
    const other = createTemplate(code, { title: 'Risque' })[1];
    const lot = createTask(code, { title: 'Recette', inPlanning: true });
    createTask(code, { title: 'Préparer', parentId: lot.id, inPlanning: true, start: '2026-11-02', end: '2026-11-03' });
    createTask(code, { title: 'Exécuter', parentId: lot.id, inPlanning: true, start: '2026-11-04', end: '2026-11-04' });

    // « Remplacer » : même nom, même place dans la liste, nouveau contenu, l'ancien retiré.
    const list = replaceTemplate(code, first.id, lot.id);
    expect(list.map(x => [x.title, x.count])).toEqual([['Décision', 3], ['Risque', 1]]);
    expect(getBoard(code, T).tasks.map(t => t.title).sort()).toEqual(['Décision', 'Exécuter', 'Préparer', 'Risque']);
    expect(() => replaceTemplate(code, 'nope', lot.id)).toThrow(/Modèle introuvable/);
    expect(() => applyTemplate(code, other.id, lot.id)).toThrow(/pas de sous-tâches/);

    // « Appliquer » : les sous-tâches sous la carte, datées à partir de son début.
    const host = createTask(code, { title: 'Recette lot 2', start: '2026-12-07' });
    const added = applyTemplate(code, list[0].id, host.id);
    expect(added.filter(t => t.id !== host.id).map(t => [t.title, t.parentId, t.start, t.end])).toEqual([
      ['Préparer', host.id, '2026-12-07', '2026-12-08'], ['Exécuter', host.id, '2026-12-09', '2026-12-09']
    ]);
    // Une branche au planning y emmène la carte.
    expect(getBoard(code).tasks.find(t => t.id === host.id)).toMatchObject({ title: 'Recette lot 2', inPlanning: true });
    gas.as(VERA);
    expect(() => applyTemplate(code, list[0].id, host.id)).toThrow(/Lecture seule/);
  });

  it('creates a template straight from the new-card form, with no card in the project', () => {
    const code = setUpProject();
    gas.as(VERA);
    expect(() => createTemplate(code, { title: 'Décision' })).toThrow(/Lecture seule/);
    gas.as(PAUL);
    expect(() => createTemplate(code, { title: '  ' })).toThrow(/Titre/);
    const [tpl] = createTemplate(code, { title: 'Décision', tags: ['Décision'], description: 'Contexte :', priority: 'P1' });
    expect(tpl).toMatchObject({ title: 'Décision', count: 1, start: '' });
    expect(tpl.task).toMatchObject({ title: 'Décision', tags: ['Décision'], description: 'Contexte :', priority: 'P1', inPlanning: false });
    expect(getBoard(code).tasks).toHaveLength(0);

    // La racine de la copie revient en tête : le formulaire lui applique ses retouches.
    const host = createTask(code, { title: 'Pilotage' });
    const created = createFromTemplate(code, tpl.id, { parentId: host.id });
    expect(created[0]).toMatchObject({ title: 'Décision', parentId: host.id, tags: ['Décision'] });
  });

  it('keeps the fields a template shows on the cards created from it', () => {
    const code = setUpProject();
    gas.as(ANN);
    const [kind, owner, cost] = [
      saveField(code, { name: 'Type', type: 'select', options: 'Décision, Risque' }),
      saveField(code, { name: 'Décidé par', type: 'text' }),
      saveField(code, { name: 'Coût', type: 'number' })
    ].map(list => list[list.length - 1]);
    gas.as(PAUL);
    const [tpl] = createTemplate(code, { title: 'Décision', activeFields: [kind.id, owner.id, kind.id, ' '] });
    expect(tpl.task.activeFields).toEqual([kind.id, owner.id]);
    const [copy] = createFromTemplate(code, tpl.id, {});
    expect(copy.activeFields).toEqual([kind.id, owner.id]);
    // Une carte ordinaire montre tous les champs ; on peut lui en retirer.
    const plain = createTask(code, { title: 'Contrat' });
    expect(plain.activeFields).toEqual([]);
    expect(updateTask(code, plain.id, { activeFields: [cost.id] }).task.activeFields).toEqual([cost.id]);
    expect(updateTask(code, plain.id, { activeFields: [] }).task.activeFields).toEqual([]);
  });

  it('lets project admins define custom fields and editors fill them in', () => {
    const code = setUpProject();
    gas.as(PAUL);
    expect(() => saveField(code, { name: 'Fournisseur', type: 'select', options: 'Acme' })).toThrow(/administrateurs/);
    gas.as(ANN);
    saveField(code, { name: 'Fournisseur', type: 'select', options: 'Acme, Globex', onCard: true });
    const fields = saveField(code, { name: 'Coût', type: 'number' });
    const [supplier, cost] = fields;
    expect(moveField(code, cost.id, -1).map(f => f.name)).toEqual(['Coût', 'Fournisseur']);

    gas.as(PAUL);
    const t = createTask(code, { title: 'Contrat', fields: { [supplier.id]: 'acme' } });
    expect(t.fields).toEqual({ [supplier.id]: 'Acme' });
    const res = updateTask(code, t.id, { fields: { [supplier.id]: 'Globex', [cost.id]: '1500' } });
    expect(res.task.fields).toEqual({ [supplier.id]: 'Globex', [cost.id]: 1500 });
    expect(() => updateTask(code, t.id, { fields: { [cost.id]: 'cher' } })).toThrow(/nombre/);
    expect(listActivity(code, t.id).filter(i => i.field && i.field.indexOf('cf:') === 0).map(i => i.field + '=' + i.after))
      .toEqual(['cf:Fournisseur=Globex', 'cf:Coût=1500']);
    // Un enregistrement de fiche sans les champs ne touche pas aux valeurs.
    expect(updateTask(code, t.id, { title: 'Contrat cadre' }).task.fields[cost.id]).toBe(1500);

    // Champ retiré : plus proposé, mais sa valeur reste dans le classeur.
    gas.as(ANN);
    deleteField(code, supplier.id);
    gas.as(VERA);
    const board = getBoard(code);
    expect(board.fields.map(f => f.name)).toEqual(['Coût']);
    expect(listFields(code)).toHaveLength(1);
    expect(board.tasks[0].fields[supplier.id]).toBe('Globex');
  });
});

describe('duplicating cards', () => {
  it('puts each copy right after its original, with its subtasks, without Google link or comments', () => {
    const code = setUpProject();
    gas.as(PAUL);
    const lot = createTask(code, { title: 'Lot', origin: 'kanban' });
    const sub = createTask(code, { title: 'Sub', parentId: lot.id });
    const next = createTask(code, { title: 'Next', origin: 'kanban' });
    addComment(code, lot.id, 'Note');
    const res = duplicateTasks(code, [sub.id, lot.id], { withChildren: true, suffix: '(copie)' });
    expect(res.roots).toHaveLength(1);
    expect(res.created).toBe(2);
    const tasks = getBoard(code).tasks;
    const copy = tasks.find(t => t.id === res.roots[0]);
    expect(copy).toMatchObject({ title: 'Lot (copie)', parentId: '', state: 'Not started' });
    const roots = tasks.filter(t => !t.parentId).sort((a, b) => Number(a.order) - Number(b.order)).map(t => t.title);
    expect(roots).toEqual(['Lot', 'Lot (copie)', 'Next']);
    expect(tasks.filter(t => t.parentId === copy!.id).map(t => t.title)).toEqual(['Sub']);
    expect(listActivity(code, copy!.id).some(x => x.kind === 'comment')).toBe(false);
    expect(tasks.find(t => t.id === next.id)!.order).toBe(2);
    gas.as(VERA);
    expect(() => duplicateTasks(code, [lot.id], {})).toThrow(/Lecture seule/);
  });

  it('copies a card alone, and recreates the occurrences of a series', () => {
    const code = setUpProject();
    gas.as(PAUL);
    const lot = createTask(code, { title: 'Lot', origin: 'kanban' });
    createTask(code, { title: 'Sub', parentId: lot.id });
    const alone = duplicateTasks(code, [lot.id], { withChildren: false });
    expect(alone.created).toBe(1);
    expect(getBoard(code).tasks.find(t => t.id === alone.roots[0])!.title).toBe('Lot');
    const series = createTask(code, { title: 'Revue', recurrence: { pattern: 'Weekly', every: 1, days: [1], start: '2026-10-12', count: 3, duration: 1 } });
    const res = duplicateTasks(code, [series.id], { withChildren: true });
    expect(res.created).toBe(4);
    const occ = getBoard(code).tasks.filter(t => t.parentId === res.roots[0]);
    expect(occ).toHaveLength(3);
    const first = getBoard(code).tasks.find(t => t.parentId === series.id)!;
    expect(() => duplicateTasks(code, [first.id], { withChildren: true })).toThrow(/occurrence/);
  });
});

describe('bulk actions (List view)', () => {
  it('updates several cards in one call, logs each change, and keeps the due date of planned cards', () => {
    const code = setUpProject();
    gas.as(PAUL);
    const a = createTask(code, { title: 'A', origin: 'kanban', tags: ['Old'] });
    const b = createTask(code, { title: 'B', origin: 'kanban' });
    const lot = createTask(code, { title: 'Lot', origin: 'gantt', start: '2026-10-01', end: '2026-10-09' });
    const res = updateTasks(code, [
      { id: a.id, input: { state: 'Blocked', due: '2026-12-01', tags: ['Old', 'Risque'], title: 'ignored' } as never },
      { id: b.id, input: { state: 'Blocked', due: '2026-12-01' } },
      { id: lot.id, input: { state: 'Blocked', due: '2026-12-01' } }
    ]);
    expect(res.plannedKept).toBe(1);
    const byId = new Map(getBoard(code).tasks.map(t => [t.id, t]));
    expect(byId.get(a.id)).toMatchObject({ title: 'A', state: 'Blocked', due: '2026-12-01', tags: ['Old', 'Risque'] });
    expect(byId.get(b.id)).toMatchObject({ state: 'Blocked', due: '2026-12-01' });
    expect(byId.get(lot.id)).toMatchObject({ state: 'Blocked', due: '2026-10-09' });
    expect(listActivity(code, b.id).some(x => x.field === 'state' && x.after === 'Blocked')).toBe(true);
  });

  it('e-mails each new owner, refuses readers and unknown cards', () => {
    const code = setUpProject();
    gas.as(ANN);
    const a = createTask(code, { title: 'A', origin: 'kanban' });
    const b = createTask(code, { title: 'B', origin: 'kanban' });
    gas.mails = [];
    const res = updateTasks(code, [a, b].map(t => ({ id: t.id, input: { owners: [{ name: 'Paul', email: PAUL }] } })));
    expect(res.notified).toEqual(['Paul']);
    expect(gas.mails.map(m => m.to)).toEqual([PAUL, PAUL]);
    expect(() => updateTasks(code, [{ id: 'nope', input: { state: 'Done' } }])).toThrow(/introuvable/);
    gas.as(VERA);
    expect(() => updateTasks(code, [{ id: a.id, input: { state: 'Done' } }])).toThrow(/Lecture seule/);
  });

  it('deletes several cards with their branches, one trash entry per removed card', () => {
    const code = setUpProject();
    gas.as(PAUL);
    const lot = createTask(code, { title: 'Lot', origin: 'kanban' });
    const sub = createTask(code, { title: 'Sub', parentId: lot.id });
    const other = createTask(code, { title: 'Other', origin: 'kanban' });
    const keep = createTask(code, { title: 'Keep', origin: 'kanban' });
    const res = deleteTasks(code, [sub.id, lot.id, other.id]);
    expect(res.roots).toEqual([lot.id, other.id]);
    expect(res.ids.sort()).toEqual([lot.id, sub.id, other.id].sort());
    expect(getBoard(code).tasks.map(t => t.id)).toEqual([keep.id]);
    expect(listTrash(code).map(e => [e.title, e.subtasks]).sort()).toEqual([['Lot', 1], ['Other', 0]]);
  });
});

describe('model upgrades', () => {
  const projectBook = () => [...gas.books.values()].find(b => b.name === 'MyAssistant_Project_MIGR')!;

  it('stamps new workbooks with the current version', () => {
    setUpProject();
    expect(checkWorkbooks(false).projects).toMatchObject([{ code: 'MIGR', version: SCHEMA_VERSION, upToDate: true, error: '' }]);
  });

  it('brings an old workbook up to date when an editor opens it, not a viewer', () => {
    const code = setUpProject();
    const wb = projectBook();
    // Classeur « ancien » : sans version, et sans la colonne milestone.
    wb.sheets = wb.sheets.filter(s => s.getName() !== '_Meta');
    const tasks = wb.getSheetByName('Tasks')!;
    const i = (tasks.data[0] as string[]).indexOf('milestone');
    tasks.data[0].splice(i, 1);
    gas.as(VERA);
    getProject(code);
    expect(wb.getSheetByName('_Meta')).toBeNull();
    gas.as(ANN);
    const before = checkWorkbooks(false).projects[0];
    expect(before).toMatchObject({ version: 0, upToDate: false, missing: { Tasks: ['milestone'] } });
    gas.as(PAUL);
    getProject(code);
    expect((tasks.data[0] as string[]).indexOf('milestone')).toBeGreaterThan(-1);
    gas.as(ANN);
    expect(checkWorkbooks(false).projects[0]).toMatchObject({ version: SCHEMA_VERSION, upToDate: true });
  });

  it('adds the Gantt lock column to a v1 workbook', () => {
    const code = setUpProject();
    const wb = projectBook();
    const tasks = wb.getSheetByName('Tasks')!;
    tasks.data[0].splice((tasks.data[0] as string[]).indexOf('locked'), 1);
    const meta = wb.getSheetByName('_Meta')!;
    meta.data = meta.data.map(r => (r[0] === 'schemaVersion' ? ['schemaVersion', 1] : r));
    gas.as(ANN);
    expect(checkWorkbooks(false).projects[0]).toMatchObject({ version: 1, upToDate: false, missing: { Tasks: ['locked'] } });
    gas.as(PAUL);
    getProject(code);
    expect((tasks.data[0] as string[]).indexOf('locked')).toBeGreaterThan(-1);
    gas.as(ANN);
    expect(checkWorkbooks(false).projects[0]).toMatchObject({ version: SCHEMA_VERSION, upToDate: true });
  });

  it('lets a global admin update every workbook at once', () => {
    setUpProject();
    projectBook().sheets = projectBook().sheets.filter(s => s.getName() !== '_Meta');
    const out = checkWorkbooks(true).projects[0];
    expect(out.applied?.[0]).toBe('v1 : Modèle initial : Tasks, Members, Tags, Activity.');
    expect(out.applied).toHaveLength(SCHEMA_VERSION);
    expect(out.upToDate).toBe(true);
    gas.as(PAUL);
    expect(() => checkWorkbooks(false)).toThrow(/administrateurs de l'application/);
  });
});

describe('planning versions', () => {
  it('freezes what the Gantt shows, in a tree of versions, editors only', () => {
    const code = setUpProject();
    gas.as(PAUL);
    const lot = createTask(code, { title: 'Lot', origin: 'gantt' });
    const a = createTask(code, { title: 'A', parentId: lot.id, origin: 'gantt', start: '2026-10-05', end: '2026-10-09' });
    const m = createTask(code, { title: 'Go', parentId: lot.id, origin: 'gantt', start: '2026-10-12', end: '2026-10-12', milestone: true });
    createTask(code, { title: 'Hors planning', due: '2026-10-20' });
    const v1 = freezeVersion(code, { name: 'Baseline COPIL' });
    expect(v1).toMatchObject({ id: 'V1', name: 'Baseline COPIL', parentId: '', frozenBy: PAUL, taskCount: 3 });
    const base = getVersion(code, 'V1').tasks;
    expect(base.find(t => t.id === lot.id)).toMatchObject({ start: '2026-10-05', end: '2026-10-12' });
    expect(base.find(t => t.id === m.id)).toMatchObject({ start: '2026-10-12', end: '2026-10-12', milestone: true });
    updateTask(code, a.id, { start: '2026-10-07', end: '2026-10-14' });
    expect(freezeVersion(code, {})).toMatchObject({ id: 'V2', parentId: 'V1' });
    expect(getVersion(code, 'V2').tasks.find(t => t.id === a.id)).toMatchObject({ end: '2026-10-14' });
    gas.as(VERA);
    expect(listVersions(code).map(v => v.id)).toEqual(['V1', 'V2']);
    expect(() => freezeVersion(code, {})).toThrow(/Lecture seule/);
  });
});

describe('import from meeting notes', () => {
  it('previews owners, tags, duplicates and guessed decisions, then creates the checked items with their origin', () => {
    const code = setUpProject();
    gas.as(ANN);
    saveUser({ email: PAUL, name: 'Paul Leroy', role: 'member' });
    saveTag(code, { name: 'Infra' });
    createTemplate(code, { title: 'Décision', description: 'Contexte :', tags: ['Infra'] });
    gas.as(PAUL);
    const lot = createTask(code, { title: 'Lot 2', origin: 'kanban' });
    createTask(code, { title: 'Garder l\'ancien VPN', origin: 'kanban' });
    const preview = previewImport(code, [
      '[Paul LEROY] Relancer le fournisseur : date des switchs #infra #autre échéance:15/11/2026 P1',
      '[Zoé Inconnue] Envoyer le CR',
      'Décision : Garder l\'ancien VPN jusqu\'en janvier',
      'Routing: the team agreed to keep two sites.'
    ].join('\n'));
    expect(preview.templates).toEqual({ decision: 'Décision', risk: '' });
    expect(preview.kindTags).toEqual({ decision: { name: 'DECISION', exists: false }, risk: { name: 'RISK', exists: false } });
    expect(preview.items.map(i => [i.kind, i.title, i.checked])).toEqual([
      ['action', 'Relancer le fournisseur', true],
      ['action', 'Envoyer le CR', true],
      ['decision', 'Garder l\'ancien VPN jusqu\'en janvier', false],
      ['decision', 'Routing', false]
    ]);
    expect(preview.items[0].owners).toEqual([{ name: 'Paul Leroy', email: PAUL, member: true }]);
    expect(preview.items[0].tags).toEqual([{ name: 'Infra', known: true }, { name: 'autre', known: false }]);
    expect(preview.items[1].owners).toEqual([{ name: 'Zoé Inconnue', email: '', member: false }]);
    expect(preview.items[2].duplicate).toBe('Garder l\'ancien VPN');

    gas.as(ANN);
    gas.mails = [];
    const res = importTasks(code, {
      parentId: lot.id, source: 'Comité du 03/11/2026', sourceUrl: 'https://docs.google.com/document/d/x',
      items: [
        { kind: 'action', title: 'Relancer le fournisseur', owners: [{ name: 'Paul Leroy', email: PAUL }], tags: ['Infra', 'autre'], due: '2026-11-15', priority: 'P1' },
        { kind: 'decision', title: 'Bascule le 20/11', description: 'go validé' },
        { kind: 'risk', title: 'Retard des switchs' }
      ]
    });
    expect(res.created).toBe(3);
    expect(res.notified).toEqual(['Paul Leroy']);
    expect(gas.mails.map(m => m.to)).toEqual([PAUL]);
    const tasks = getBoard(code).tasks;
    const action = tasks.find(t => t.title === 'Relancer le fournisseur')!;
    expect(action).toMatchObject({ parentId: lot.id, tags: ['Infra'], due: '2026-11-15', priority: 'P1', source: 'Comité du 03/11/2026', sourceUrl: 'https://docs.google.com/document/d/x' });
    const decision = tasks.find(t => t.title === 'Bascule le 20/11')!;
    expect(decision).toMatchObject({ parentId: lot.id, description: 'go validé\n\nContexte :', tags: ['Infra', 'DECISION'] });
    expect(tasks.find(t => t.title === 'Retard des switchs')!.tags).toEqual(['RISK']);
    expect(getBoard(code).tags.map(t => t.name)).toEqual(['Infra', 'DECISION', 'RISK']);
    expect(listActivity(code, action.id).map(a => [a.field, a.after])).toContainEqual(['imported', 'Comité du 03/11/2026']);
  });

  it('refuses readers, empty imports and non-https links', () => {
    const code = setUpProject();
    gas.as(VERA);
    expect(() => previewImport(code, '[A] B')).toThrow(/Lecture seule/);
    gas.as(PAUL);
    expect(() => importTasks(code, { items: [] })).toThrow(/Rien à importer/);
    expect(() => importTasks(code, { sourceUrl: 'javascript:x', items: [{ kind: 'action', title: 'A' }] })).toThrow(/https/);
  });
});

describe('import from a plan file', () => {
  const XML = `<?xml version="1.0" encoding="UTF-8"?><Project xmlns="http://schemas.microsoft.com/project"><Title>Banc</Title><Tasks>
    <Task><UID>0</UID><OutlineLevel>0</OutlineLevel><Name>Banc</Name></Task>
    <Task><UID>1</UID><OutlineLevel>1</OutlineLevel><Name>Conception</Name></Task>
    <Task><UID>2</UID><OutlineLevel>2</OutlineLevel><Name>Plans</Name><Start>2026-01-05T08:00:00</Start><Finish>2026-01-09T17:00:00</Finish></Task>
    <Task><UID>3</UID><OutlineLevel>2</OutlineLevel><Name>Revue</Name><Milestone>1</Milestone><Start>2026-01-09T17:00:00</Start>
      <PredecessorLink><PredecessorUID>2</PredecessorUID><Type>1</Type></PredecessorLink></Task>
  </Tasks><Resources><Resource><UID>1</UID><Name>Paul Leroy</Name></Resource></Resources>
  <Assignments><Assignment><TaskUID>2</TaskUID><ResourceUID>1</ResourceUID><Units>1</Units></Assignment></Assignments></Project>`;

  it('previews, then creates the tree with links, owners and a frozen version, without e-mails', () => {
    const code = setUpProject();
    gas.as(ANN);
    saveUser({ email: PAUL, name: 'Paul Leroy', role: 'member' });
    everyDay(code);
    const lot = createTask(code, { title: 'Lot 1', origin: 'kanban' });
    const preview = previewPlanImport(code, XML, lot.id);
    expect(preview).toMatchObject({ name: 'Banc', tasks: 3, parents: 1, milestones: 1, links: 1, start: '2026-01-05', end: '2026-01-09' });
    expect(preview.people).toEqual([{ name: 'Paul Leroy', email: PAUL, member: true }]);
    expect(getBoard(code).tasks).toHaveLength(1);

    gas.mails = [];
    const res = importPlan(code, { text: XML, fileName: 'banc', parentId: lot.id, freeze: true });
    expect(res.created).toBe(3);
    expect(res.version).toMatch(/^banc — /);
    expect(gas.mails).toEqual([]);
    const tasks = getBoard(code).tasks;
    const by = (title: string) => tasks.find(t => t.title === title)!;
    expect(by('Conception')).toMatchObject({ parentId: lot.id, inPlanning: true });
    expect(by('Plans')).toMatchObject({ parentId: by('Conception').id, start: '2026-01-05', end: '2026-01-09', inPlanning: true });
    expect(by('Plans').owners).toEqual([{ name: 'Paul Leroy', email: PAUL }]);
    expect(by('Revue')).toMatchObject({ milestone: true, dependencies: [by('Plans').id] });
    expect(by('Lot 1').inPlanning).toBe(true);
    expect(listVersions(code).map(v => v.name)).toEqual([res.version]);
  });

  it('refuses readers and files that are not plans', () => {
    const code = setUpProject();
    gas.as(VERA);
    expect(() => previewPlanImport(code, XML)).toThrow(/Lecture seule/);
    gas.as(PAUL);
    expect(() => previewPlanImport(code, '<html></html>')).toThrow(/planning XML/);
  });
});
