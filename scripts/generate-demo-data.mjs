#!/usr/bin/env node
/**
 * Jeu de données de démonstration pour `projects` (DECISIONS.md D-030) :
 * trois projets fictifs qui font voir chaque fonctionnalité de l'app (arbre à
 * quatre niveaux, Kanban, Gantt avec dépendances, jalons, verrous et conflit,
 * versions figées et dérive, Activité, tags, liens, séries récurrentes, porteurs,
 * tâche liée à Google Tasks, utilisateurs et rôles).
 *
 * Aucun appel réseau : écrit des .xlsx dont chaque onglet a exactement les
 * en-têtes de scripts/lib/sheet-schemas.mjs (miroir de
 * packages/projects/src/model/schema.ts). Les dates sont calculées à partir
 * du jour de génération, pour qu'il y ait toujours du passé, du retard et du
 * futur. Les lignes sont à coller dans des classeurs créés par l'app : voir
 * la notice scripts/demo-data-notice.md, copiée en README.md à côté.
 *
 * Usage : node scripts/generate-demo-data.mjs [dossier de sortie]  (ou `npm run demo-data`)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ExcelJS from 'exceljs';
import { PROJECTS_CENTRAL_SHEETS_SPEC, PROJECT_SHEETS_SPEC } from './lib/sheet-schemas.mjs';
import { aeroSpec, planXml, scheduleIdx, workdays } from './lib/demo-aero.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = path.resolve(process.argv[2] || path.join(ROOT, 'demo-data'));


// Emails fictifs : la notice fait remplacer le domaine et l'adresse « vous ».
const DOMAIN = 'votre-domaine.fr';
const ME = { name: 'Vous', email: `vous@${DOMAIN}` };
const P = {
  alice: { name: 'Alice Martin', email: `alice.martin@${DOMAIN}` },
  bob: { name: 'Bob Durand', email: `bob.durand@${DOMAIN}` },
  chloe: { name: 'Chloé Petit', email: `chloe.petit@${DOMAIN}` },
  david: { name: 'David Leroy', email: `david.leroy@${DOMAIN}` },
  emma: { name: 'Emma Bernard', email: `emma.bernard@${DOMAIN}` },
  hugo: { name: 'Hugo Moreau', email: `hugo.moreau@${DOMAIN}` },
  ines: { name: 'Inès Garnier', email: `ines.garnier@${DOMAIN}` },
  karim: { name: 'Karim Benali', email: `karim.benali@${DOMAIN}` }
};

const pad = n => String(n).padStart(2, '0');
const TODAY = new Date();
TODAY.setHours(12, 0, 0, 0);
/** Décalage en jours depuis aujourd'hui → `AAAA-MM-JJ` (texte, comme l'app l'écrit). */
const d = offset => {
  if (offset === undefined || offset === null || offset === '') return '';
  const x = new Date(TODAY);
  x.setDate(x.getDate() + offset);
  return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
};
/** Même jour à une heure donnée, en ISO (colonnes `at`, `createdAt`…). */
const at = (offset, hour = 9, minute = 0) => {
  const x = new Date(TODAY);
  x.setDate(x.getDate() + offset);
  x.setHours(hour, minute, 0, 0);
  return x.toISOString();
};

// ---------------------------------------------------------------------------
// Tâches : une entrée = une ligne de l'onglet Tasks. `s`/`e` = début/fin en
// jours depuis aujourd'hui (tâches au planning), `due` = échéance (hors
// planning ; au planning elle suit la fin, comme le fait le serveur).
// ---------------------------------------------------------------------------

const DEMO_TASKS = [
  // Lot 1 — terminé
  { id: 'L1', title: 'Lot 1 · Cadrage', plan: true, state: 'Done', owners: [ME], tags: ['COPIL'], created: -45,
    description: 'Cadrage du projet : périmètre, gouvernance, planning directeur.' },
  { id: 'L1-1', parent: 'L1', title: 'Kick-off projet', plan: true, milestone: true, s: -40, e: -40, state: 'Done', owners: [ME], tags: ['COPIL'],
    type: 'Meeting, Presentation', links: ['Support kick-off | https://docs.google.com/presentation/d/1DEMOkickoffSupportXXXXXXXXXXXXXXXX/edit'] },
  { id: 'L1-2', parent: 'L1', title: 'Note de cadrage', plan: true, s: -40, e: -26, state: 'Done', owners: [ME, P.alice],
    type: 'Files update', links: ['Note de cadrage v1.2 | https://docs.google.com/document/d/1DEMOnoteCadrageXXXXXXXXXXXXXXXXXXXX/edit'] },
  { id: 'L1-2-1', parent: 'L1-2', title: 'Recueil des besoins métier', plan: true, s: -40, e: -30, state: 'Done', owners: [P.alice] },
  { id: 'L1-2-1-1', parent: 'L1-2-1', title: 'Envoyer le questionnaire aux key users', due: -38, state: 'Done', owners: [P.alice], type: 'Email', priority: 'P2' },

  // Lot 2 — en cours
  { id: 'L2', title: 'Lot 2 · Conception', plan: true, state: 'In progress', owners: [ME], tags: ['SI'], created: -45 },
  { id: 'L2-1', parent: 'L2', title: 'Ateliers processus', plan: true, s: -25, e: 5, progress: 60, state: 'In progress', owners: [P.alice], deps: ['L1-2'], tags: ['Achats', 'Finance'],
    description: 'Un atelier par domaine.\nLivrable : cartographie cible des processus, validée par chaque responsable métier.' },
  { id: 'L2-1-1', parent: 'L2-1', title: 'Atelier Achats', plan: true, s: -25, e: -15, state: 'Done', owners: [P.alice], tags: ['Achats'] },
  { id: 'L2-1-1-1', parent: 'L2-1-1', title: 'Préparer le support atelier Achats', due: -27, state: 'Done', owners: [P.alice], type: 'Presentation', tags: ['Achats'] },
  { id: 'L2-1-1-2', parent: 'L2-1-1', title: 'Envoyer le compte rendu atelier Achats', due: -3, state: 'In progress', priority: 'P1', owners: [ME], type: 'Email', tags: ['Achats'],
    links: ['https://mail.google.com/mail/u/0/#inbox', 'Notes atelier (papier)'] },
  { id: 'L2-1-2', parent: 'L2-1', title: 'Atelier Finance', plan: true, s: -12, e: 5, progress: 40, effort: 8, state: 'In progress', owners: [P.chloe, P.alice], deps: ['L2-1-1'], tags: ['Finance'] },
  { id: 'L2-1-2-1', parent: 'L2-1-2', title: 'Réserver la salle et envoyer l\'invitation', due: 2, state: 'Not started', owners: [P.chloe], type: 'Meeting, Email', tags: ['Finance'] },
  { id: 'L2-1-2-2', parent: 'L2-1-2', title: 'Récupérer le plan de comptes actuel', due: -1, state: 'Waiting', priority: 'P1', owners: [P.chloe], type: 'Files update', tags: ['Finance', 'Data'],
    description: 'En attente du service comptable (relancé deux fois).' },
  { id: 'L2-2', parent: 'L2', title: 'Dossier d\'architecture', plan: true, s: -20, e: 8, progress: 30, effort: 15, state: 'Waiting', priority: 'P1', owners: [P.bob], deps: ['L1-2'], tags: ['SI'],
    cf: { Fournisseur: 'Intégrateur', 'Budget (k€)': 45, 'Contrat signé': true },
    description: 'En attente de la validation du schéma d\'interfaces par la DSI.',
    links: ['Dossier d\'architecture | https://docs.google.com/document/d/1DEMOarchiDossierXXXXXXXXXXXXXXXXXXX/edit', 'Schéma interfaces | https://docs.google.com/drawings/d/1DEMOschemaInterfacesXXXXXXXXXXXXXXX/edit'] },
  { id: 'L2-3', parent: 'L2', title: 'Validation de la conception', plan: true, milestone: true, s: 10, e: 10, state: 'Not started', priority: 'P0', owners: [ME], deps: ['L2-1', 'L2-2'], tags: ['COPIL'] },

  // Lot 3 — à venir, avec un conflit de verrou
  { id: 'L3', title: 'Lot 3 · Réalisation', plan: true, state: 'Not started', owners: [P.bob], tags: ['SI'], created: -44 },
  { id: 'L3-1', parent: 'L3', title: 'Paramétrage', plan: true, s: 11, e: 35, effort: 30, state: 'Not started', owners: [P.bob, P.david], deps: ['L2-3'], tags: ['SI'],
    cf: { Fournisseur: 'Éditeur ERP', 'Budget (k€)': 120, 'Contrat signé': true, 'Recette prévue': d(38) } },
  { id: 'L3-2', parent: 'L3', title: 'Interfaces', plan: true, state: 'Blocked', priority: 'P1', owners: [P.bob], tags: ['SI'],
    description: 'Bloqué : contrat du connecteur comptable pas encore signé (voir « Relancer le fournisseur »).' },
  { id: 'L3-2-1', parent: 'L3-2', title: 'Interface comptable', plan: true, s: 8, e: 25, effort: 14, state: 'Not started', owners: [P.david], deps: ['L2-3'], locked: 'yes', tags: ['SI', 'Finance'],
    cf: { Fournisseur: 'Intégrateur', 'Budget (k€)': 60 },
    description: 'Verrouillée sur la date de disponibilité du prestataire : commence avant la fin de sa dépendance, d\'où le ⚠ dans le Gantt.' },
  { id: 'L3-2-2', parent: 'L3-2', title: 'Interface paie', plan: true, s: 26, e: 40, state: 'Not started', owners: [P.david], deps: ['L3-2-1'], tags: ['SI'] },
  { id: 'L3-3', parent: 'L3', title: 'Reprise de données', plan: true, state: 'Not started', owners: [P.chloe], tags: ['Data'] },
  { id: 'L3-3-1', parent: 'L3-3', title: 'Extraction des articles', plan: true, s: 20, e: 30, state: 'Not started', owners: [P.chloe], tags: ['Data'] },
  { id: 'L3-3-2', parent: 'L3-3', title: 'Chargement à blanc n°1', plan: true, s: 31, e: 36, state: 'Not started', owners: [P.chloe, P.david], deps: ['L3-3-1'], tags: ['Data'] },
  { id: 'L3-3-3', parent: 'L3-3', title: 'Dédoublonner le fichier fournisseurs', due: 15, state: 'Not started', priority: 'P2', owners: [{ name: 'Prestataire intégrateur', email: '' }], type: 'Files update', tags: ['Data', 'Achats'],
    description: 'Hors planning : action du Kanban rattachée au lot, sans barre dans le Gantt.' },

  // Lot 4 — jalons de fin
  { id: 'L4', title: 'Lot 4 · Recette et bascule', plan: true, state: 'Not started', owners: [ME], tags: ['COPIL'], created: -44 },
  { id: 'L4-1', parent: 'L4', title: 'Recette utilisateurs', plan: true, s: 41, e: 55, state: 'Not started', owners: [P.alice, P.chloe], deps: ['L3-1', 'L3-3-2', 'L3-2-2'] },
  { id: 'L4-2', parent: 'L4', title: 'Go / No-go', plan: true, milestone: true, s: 57, e: 57, locked: 'no', state: 'Not started', priority: 'P0', owners: [ME], deps: ['L4-1'], tags: ['COPIL'],
    description: 'Jalon déverrouillé (verrou « no ») : il se glisse dans le Gantt, contrairement aux autres jalons.' },
  { id: 'L4-3', parent: 'L4', title: 'Bascule en production', plan: true, milestone: true, s: 60, e: 60, state: 'Not started', priority: 'P0', owners: [ME, P.bob], deps: ['L4-2'], tags: ['COPIL', 'SI'] },

  // Actions hors planning, à la racine (Kanban seulement)
  { id: 'A1', title: 'COPIL mensuel', state: 'Not started', priority: 'P1', type: 'Meeting, Presentation', owners: [ME], tags: ['COPIL'],
    rec: { pattern: 'Monthly', start: -21, count: 4 }, occStates: ['Done'],
    description: 'Série mensuelle hors planning : quatre occurrences en sous-tâches, la première terminée.' },
  { id: 'A2', title: 'Point hebdo équipe projet', plan: true, state: 'Not started', type: 'Meeting', owners: [ME, P.alice, P.bob],
    rec: { pattern: 'Weekly', start: 'monday-7', count: 6 }, occStates: ['Done', 'In progress'],
    description: 'Série hebdomadaire au planning : repliée dans le Gantt, comme dans MS Project.' },
  { id: 'A3', title: 'Mettre à jour le tableau de bord projet', due: 1, state: 'In progress', priority: 'P2', type: 'Files update', owners: [ME],
    links: ['Tableau de bord | https://docs.google.com/spreadsheets/d/1DEMOtableauDeBordXXXXXXXXXXXXXXXXXXX/edit'] },
  { id: 'A4', title: 'Relancer le fournisseur pour le contrat du connecteur', due: -5, state: 'Blocked', priority: 'P0', type: 'Email', owners: [ME], tags: ['Risque', 'SI'] },
  { id: 'A5', title: 'Vérifier les sauvegardes de l\'environnement de recette', due: 0, state: 'Not started', priority: 'P3', owners: [P.david], tags: ['SI'] },
  { id: 'A6', title: 'Préparer la convocation du comité utilisateurs', due: 12, state: 'Not started', priority: 'P2', type: 'Email', owners: [P.alice],
    source: 'Google Tasks', sourceId: 'GTASK:demoListAlice:demoTaskAlice01', tasksAccount: P.alice.email,
    description: 'Venue de la liste Google Tasks d\'Alice : seule sa session la modifie dans Google.' },
  { id: 'A7', title: 'Identifier les risques de bascule', state: 'Not started', priority: 'P2', owners: [], tags: ['Risque'],
    description: 'Sans porteur ni échéance.' },
  { id: 'A8', title: 'Ancienne action supprimée', due: -20, state: 'Not started', owners: [ME], status: 'deleted',
    description: 'Suppression douce : la ligne reste dans le Sheet, l\'app ne la montre plus.' },

  // Modèle (D-034) : caché des vues, proposé par « Depuis un modèle ».
  { id: 'TPL1', title: 'Atelier métier', plan: true, state: 'Not started', owners: [P.alice], tags: ['COPIL'], template: true, created: -20,
    description: 'Modèle : un atelier par domaine, du support au compte rendu.', cf: { Fournisseur: 'Interne' } },
  { id: 'TPL1-1', parent: 'TPL1', title: 'Préparer le support', plan: true, s: 30, e: 32, state: 'Not started', owners: [P.alice], type: 'Presentation', template: true, created: -20 },
  { id: 'TPL1-2', parent: 'TPL1', title: 'Animer l\'atelier', plan: true, s: 35, e: 35, milestone: true, state: 'Not started', owners: [P.alice], type: 'Meeting', deps: ['TPL1-1'], template: true, created: -20 },
  { id: 'TPL1-3', parent: 'TPL1', title: 'Envoyer le compte rendu', due: 37, state: 'Not started', owners: [P.alice], type: 'Email', template: true, created: -20 }
];

const DEMO2_TASKS = [
  { id: 'M1', title: 'Préparation', plan: true, state: 'In progress', owners: [P.bob], created: -15 },
  { id: 'M1-1', parent: 'M1', title: 'Inventaire des boîtes partagées', plan: true, s: -10, e: -3, state: 'Done', owners: [P.bob] },
  { id: 'M1-2', parent: 'M1', title: 'Plan de communication', plan: true, s: -2, e: 6, progress: 50, state: 'In progress', owners: [P.emma], deps: ['M1-1'], type: 'Email', tags: ['Communication'] },
  { id: 'M2', title: 'Migration pilote', plan: true, s: 7, e: 14, state: 'Not started', owners: [P.bob], deps: ['M1-2'], tags: ['Pilote'] },
  { id: 'M3', title: 'Fin de migration', plan: true, milestone: true, s: 21, e: 21, state: 'Not started', priority: 'P1', owners: [P.bob], deps: ['M2'] },
  { id: 'M4', title: 'Répondre aux questions du support', due: 4, state: 'Not started', type: 'Email', owners: [ME] }
];

/** Champs personnalisés de DEMO : [nom, type, valeurs d'une liste, sur la carte]. Les tâches les remplissent par nom (`cf`). */
const DEMO_FIELDS = [
  ['Fournisseur', 'select', ['Éditeur ERP', 'Intégrateur', 'Interne'], true],
  ['Budget (k€)', 'number', [], false],
  ['Contrat signé', 'checkbox', [], true],
  ['Recette prévue', 'date', [], false]
];
/** Id d'un champ : préfixe du projet + rang dans sa liste. */
const fieldIdIn = (fields, prefix) => name => {
  const i = fields.findIndex(([n]) => n === name);
  if (i < 0) throw new Error(`Champ inconnu : ${name}`);
  return prefix + pad(i + 1);
};
const fieldId = fieldIdIn(DEMO_FIELDS, 'F-demo');

const DEMO_TAGS = [
  ['COPIL', '#8e24aa'], ['SI', '#4285f4'], ['Finance', '#e67c73'], ['Achats', '#f6bf26'], ['Data', '#33b679'], ['Risque', '#d50000']
];

// ---------------------------------------------------------------------------

/** Ligne `Tasks` (objet colonne → valeur) à partir d'une entrée ci-dessus. */
function taskRow(t, index, siblingsOrder, tagIds, fieldOf = fieldId) {
  const planned = !!t.plan;
  // Occurrence ou série : datée par sa règle, même hors planning.
  const start = t.sIso !== undefined ? t.sIso : planned ? d(t.s) : '';
  const end = t.eIso !== undefined ? t.eIso : planned ? d(t.e) : '';
  const owners = t.owners || [];
  const createdOffset = t.created ?? Math.min(planned && t.s !== undefined ? t.s - 5 : -10, -1);
  const by = (owners.find(o => o.email) || ME).email;
  return {
    id: t.id,
    parentId: t.parent || '',
    title: t.title,
    description: t.description || '',
    state: t.state || 'Not started',
    priority: t.priority || 'P2',
    owner: owners.map(o => o.name).join(', '),
    ownerPeople: owners.length ? JSON.stringify(owners) : '',
    tags: (t.tags || []).map(n => tagIds[n]).join(', '),
    inPlanning: planned,
    start,
    end,
    due: planned || t.eIso !== undefined ? end : d(t.due),
    progress: t.state === 'Done' ? 100 : t.progress || 0,
    order: siblingsOrder,
    dependencies: (t.deps || []).join(', '),
    milestone: !!t.milestone,
    locked: t.locked || '',
    type: t.type || '',
    frequency: t.frequency || '',
    recurrence: t.recurrence ? JSON.stringify(t.recurrence) : '',
    source: t.source || '',
    sourceId: t.sourceId || '',
    sourceUrl: t.sourceId ? 'https://tasks.google.com/' : '',
    tasksAccount: t.tasksAccount || '',
    links: (t.links || []).join('\n'),
    effort: t.effort === undefined ? '' : t.effort,
    customFields: t.cf ? JSON.stringify(Object.fromEntries(Object.entries(t.cf).map(([name, v]) => [fieldOf(name), v]))) : '',
    activeFields: (t.activeFields || []).map(fieldOf).join(', '),
    watchers: t.watchers && t.watchers.length ? JSON.stringify(t.watchers) : '',
    assignments: t.assign ? JSON.stringify(t.assign) : '',
    createdBy: ME.email,
    updatedBy: by,
    createdAt: at(createdOffset, 9, index % 60),
    updatedAt: at(Math.min(createdOffset + 3, 0), 17, index % 60),
    template: !!t.template,
    status: t.status || 'active'
  };
}

/** Jour de la semaine, 1 = lundi … 7 = dimanche. */
const weekday = iso => ((new Date(iso + 'T00:00:00Z').getUTCDay() + 6) % 7) + 1;
const plusDays = (iso, n) => new Date(Date.parse(iso + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);
/** Jour d'une occurrence d'un jour : un week-end passe au lundi (calendrier par défaut, lundi-vendredi). */
const workEnd = iso => (weekday(iso) === 6 ? plusDays(iso, 2) : weekday(iso) === 7 ? plusDays(iso, 1) : iso);

/**
 * Une série (`rec`) devient sa ligne, qui porte la règle (model/recurrence.ts),
 * suivie d'une sous-tâche par occurrence, comme les génère l'app.
 */
function expandSeries(tasks) {
  return tasks.flatMap(t => {
    if (!t.rec) return [t];
    const start = t.rec.start === 'monday-7' ? plusDays(d(0), 1 - weekday(d(0)) - 7) : d(t.rec.start);
    const dates = [];
    for (let k = 0; k < t.rec.count; k++) {
      if (t.rec.pattern === 'Weekly') dates.push(plusDays(start, 7 * k));
      else {
        const [y, m, day] = start.split('-').map(Number);
        const last = new Date(Date.UTC(y, m - 1 + k + 1, 0)).getUTCDate();
        dates.push(new Date(Date.UTC(y, m - 1 + k, Math.min(day, last))).toISOString().slice(0, 10));
      }
    }
    const rule = { pattern: t.rec.pattern, every: 1, days: t.rec.pattern === 'Weekly' ? [weekday(start)] : [], start, count: t.rec.count, until: '', duration: 1 };
    const { rec, occStates, ...series } = t;
    const lastEnd = workEnd(dates[dates.length - 1]);
    return [
      { ...series, frequency: rule.pattern, recurrence: rule, sIso: workEnd(dates[0]), eIso: lastEnd },
      ...dates.map((iso, i) => ({
        id: `${t.id}-${i + 1}`, parent: t.id, title: `${t.title} ${i + 1}`, plan: t.plan, sIso: workEnd(iso), eIso: workEnd(iso),
        state: (occStates || [])[i] || 'Not started', priority: t.priority, type: t.type, owners: t.owners, tags: t.tags,
        recurrence: { series: t.id, n: i + 1 }, created: -30
      }))
    ];
  });
}

function buildTaskRows(tasks, tagIds, fieldOf, expanded = false) {
  const counters = {};
  return (expanded ? tasks : expandSeries(tasks)).map((t, i) => {
    const key = t.parent || '';
    counters[key] = (counters[key] || 0);
    return taskRow(t, i, counters[key]++, tagIds, fieldOf);
  });
}

/** Dates et avancement montrés par le Gantt (même règle que rollup, model/tree.ts). */
function rollupAll(rows) {
  const kids = {};
  rows.forEach(r => { (kids[r.parentId] = kids[r.parentId] || []).push(r); });
  const days = (a, b) => Math.max(1, Math.round((Date.parse(b) - Date.parse(a)) / 86400000) + 1);
  const memo = {};
  const roll = r => {
    if (memo[r.id]) return memo[r.id];
    const planned = (kids[r.id] || []).filter(c => c.inPlanning && c.status !== 'deleted');
    if (!planned.length) return (memo[r.id] = { start: r.start, end: r.end, progress: r.state === 'Done' ? 100 : r.progress });
    let start = '', end = '', w = 0, wp = 0;
    planned.forEach(c => {
      const x = roll(c);
      if (x.start && (!start || x.start < start)) start = x.start;
      if (x.end && (!end || x.end > end)) end = x.end;
      const weight = x.start && x.end ? days(x.start, x.end) : 1;
      w += weight; wp += weight * x.progress;
    });
    return (memo[r.id] = { start, end, progress: w ? Math.round(wp / w) : 0 });
  };
  return roll;
}

/** Une version figée : dates d'alors = dates actuelles décalées de `shift` jours pour ce qui n'était pas fini. */
function versionRows(rows, version, shift, progressFactor) {
  const shifted = rows.filter(r => r.status !== 'deleted').map(r => {
    if (!r.inPlanning || !r.start || r.state === 'Done') return r;
    const move = s => d(Math.round((Date.parse(s) - Date.parse(d(0))) / 86400000) + shift);
    return { ...r, start: move(r.start), end: move(r.end), progress: Math.round(r.progress * progressFactor) };
  });
  const roll = rollupAll(shifted);
  return shifted.filter(r => r.inPlanning).map(r => {
    const x = roll(r);
    const hasPlannedKids = shifted.some(c => c.parentId === r.id && c.inPlanning);
    const milestone = !hasPlannedKids && r.milestone;
    return {
      versionId: version.id, versionName: version.name, parentId: version.parentId, frozenAt: version.frozenAt, frozenBy: version.frozenBy, note: version.note,
      taskId: r.id, taskTitle: r.title, taskParent: r.parentId, start: milestone ? x.end : x.start, end: x.end, progress: String(x.progress || 0), milestone: milestone ? 'yes' : ''
    };
  });
}

let activitySeq = 0;
const activity = (taskId, offset, hour, who, kind, extra) => ({
  id: `A-demo${String(++activitySeq).padStart(4, '0')}`, taskId, at: at(offset, hour), by: who.email, kind,
  field: '', before: '', after: '', text: '', createdAt: at(offset, hour), updatedAt: at(offset, hour), status: 'active', ...extra
});
const change = (taskId, offset, hour, who, field, before, after) => activity(taskId, offset, hour, who, 'change', { field, before, after });
const comment = (taskId, offset, hour, who, text, editedOffset) => {
  const a = activity(taskId, offset, hour, who, 'comment', { text });
  if (editedOffset !== undefined) a.updatedAt = at(editedOffset, hour + 1);
  return a;
};

function demoActivity(rows) {
  const out = rows.filter(r => r.status !== 'deleted').map(r => {
    const a = activity(r.id, 0, 0, ME, 'change', { field: 'created', after: r.title });
    a.at = a.createdAt = a.updatedAt = r.createdAt;
    a.by = r.createdBy;
    return a;
  });
  out.push(
    change('L1-1', -40, 18, ME, 'state', 'Not started', 'Done'),
    comment('L1-1', -40, 18, ME, 'Kick-off tenu, 22 participants. Support partagé dans les liens.'),
    change('L1-2', -27, 11, P.alice, 'state', 'In progress', 'Done'),
    comment('L1-2', -27, 11, P.alice, 'Version 1.2 validée par le sponsor.'),
    change('L2-1', -25, 9, P.alice, 'state', 'Not started', 'In progress'),
    comment('L2-1', -14, 16, P.alice, 'Atelier Achats terminé, Finance à planifier avec Chloé.'),
    comment('L2-1', -13, 10, P.chloe, 'Je prends l\'atelier Finance, première session lundi.'),
    change('L2-1-2', -12, 9, P.chloe, 'owner', 'Alice Martin', 'Chloé Petit, Alice Martin'),
    change('L2-1-2', -12, 9, P.chloe, 'end', d(1), d(5)),
    change('L2-2', -6, 14, P.bob, 'state', 'In progress', 'Waiting'),
    comment('L2-2', -6, 14, P.bob, 'Envoyé à la DSI pour validation du schéma d\'interfaces. Réponse attendue sous 10 jours.', -5),
    comment('L2-2', -2, 9, ME, '@Bob relance faite en comité d\'architecture, ils reviennent vers nous vendredi.'),
    change('L3-2', -4, 15, P.bob, 'state', 'Not started', 'Blocked'),
    comment('L3-2', -4, 15, P.bob, 'Bloqué par le contrat du connecteur, voir l\'action de relance fournisseur.'),
    change('L3-2-1', -3, 10, P.david, 'locked', 'non', 'oui'),
    change('A4', -6, 9, ME, 'state', 'In progress', 'Blocked'),
    change('A4', -6, 9, ME, 'priority', 'P1', 'P0'),
    comment('A4', -5, 17, ME, 'Deuxième relance envoyée, escalade prévue au prochain COPIL si pas de réponse.'),
    change('L4-2', -10, 11, ME, 'due', d(55), d(57)),
    change('L4-2', -10, 11, ME, 'locked', 'oui', 'non'),
    change('L2-1-1-2', -8, 9, ME, 'inPlanning', 'oui', 'non'),
    comment('L2-1-1-2', -4, 18, ME, 'Brouillon prêt, à relire par Alice avant envoi.')
  );
  return out;
}

function demo2Activity(rows) {
  return rows.map(r => {
    const a = activity(r.id, 0, 0, P.bob, 'change', { field: 'created', after: r.title });
    a.at = a.createdAt = a.updatedAt = r.createdAt;
    a.by = P.bob.email;
    return a;
  }).concat([comment('M1-2', -1, 10, P.emma, 'Premier mail d\'annonce envoyé à tous les services.')]);
}

// ---------------------------------------------------------------------------
// Projet AERO (scripts/lib/demo-aero.mjs) : dates calculées en jours travaillés.
// ---------------------------------------------------------------------------

/** Décalage en jours calendaires d'un numéro de jour travaillé, pour at(). */
const calOffset = idx => Math.round((Date.parse(workdays.fromIdx(idx)) - Date.parse(d(0))) / 86400000);

/** Avancement d'une feuille au jour `day` : fini avant, au prorata pendant. */
const progressAt = (sp, day, milestone) => {
  if (sp.e < day) return 100;
  if (milestone || sp.s > day) return 0;
  return Math.round((100 * (day - sp.s)) / (sp.e - sp.s + 1));
};

function buildAero() {
  const spec = aeroSpec(ME, P);
  const todayIdx = workdays.startIdx(d(0));
  const tasks = expandSeries(spec.tasks.map(t => ({ created: -125, ...t, plan: t.plan ?? (!t.action && !t.rec) })))
    .map(t => (t.recurrence && t.recurrence.series ? { ...t, fixedIdx: workdays.startIdx(t.sIso), dur: 1 } : t));
  const lockedIds = tasks.filter(t => t.locked === 'yes').map(t => t.id);
  const free = scheduleIdx(tasks, todayIdx, 'dur');
  const fixed = Object.fromEntries(lockedIds.map(id => [id, free[id].s + (tasks.find(t => t.id === id).lockShift || 0)]));
  const cur = scheduleIdx(tasks, todayIdx, 'dur', fixed);
  const plannedKids = new Set(tasks.filter(t => t.plan && t.parent).map(t => t.parent));
  const isLeaf = t => t.plan && !plannedKids.has(t.id);

  // Dates, état et avancement des feuilles au planning ; les parents suivent leurs descendants.
  const dated = tasks.map(t => {
    if (!isLeaf(t) || t.recurrence) return t;
    const sp = cur[t.id];
    const pct = progressAt(sp, todayIdx, t.milestone);
    const state = t.state || (pct === 100 ? 'Done' : pct > 0 ? 'In progress' : 'Not started');
    return { ...t, sIso: workdays.fromIdx(t.milestone ? sp.e : sp.s), eIso: workdays.fromIdx(sp.e), state,
      progress: state === 'Done' ? 100 : t.progress ?? (state === 'Not started' ? 0 : pct) };
  });
  const kidsOf = id => dated.filter(t => t.parent === id);
  const stateOf = t => {
    if (t.state) return t.state;
    const ks = kidsOf(t.id).map(stateOf);
    if (!ks.length) return 'Not started';
    return ks.every(s => s === 'Done') ? 'Done' : ks.every(s => s === 'Not started') ? 'Not started' : 'In progress';
  };
  const all = dated.map(t => ({ ...t, state: stateOf(t) }));

  const settings = [
    { Key: 'workingDays', Value: '1,2,3,4,5' },
    { Key: 'capacity', Value: JSON.stringify(spec.capacity) },
    { Key: 'description', Value: spec.description }
  ];
  const sheets = projectSheets(all, spec.members, spec.tags, rows => aeroVersions(rows, tasks, spec, todayIdx), rows => aeroActivity(rows, tasks, spec, todayIdx, cur),
    spec.fields, { prefix: 'aero', expanded: true, settings });
  const rows = sheets.find(([n]) => n === 'Tasks')[2];
  return { sheets, xml: planXml('Démonstrateur propulsion électrique', rows) };
}

function aeroVersions(rows, tasks, spec, todayIdx) {
  const live = rows.filter(r => r.status !== 'deleted' && r.inPlanning && !r.template);
  const kids = {};
  live.forEach(r => { (kids[r.parentId] = kids[r.parentId] || []).push(r); });
  return spec.versions.flatMap(v => {
    const sched = scheduleIdx(tasks, todayIdx, v.durKey);
    const day = todayIdx + v.at;
    const prog = r => {
      const ks = kids[r.id];
      if (!ks) return progressAt(sched[r.id], day, r.milestone);
      let w = 0, wp = 0;
      ks.forEach(k => { const sp = sched[k.id]; const weight = sp.e - sp.s + 1; w += weight; wp += weight * prog(k); });
      return w ? Math.round(wp / w) : 0;
    };
    return live.map(r => {
      const sp = sched[r.id];
      const milestone = !kids[r.id] && r.milestone;
      return {
        versionId: v.id, versionName: v.name, parentId: v.parentId || '', frozenAt: at(calOffset(day), 18), frozenBy: ME.email, note: v.note,
        taskId: r.id, taskTitle: r.title, taskParent: r.parentId, start: workdays.fromIdx(milestone ? sp.e : sp.s), end: workdays.fromIdx(sp.e),
        progress: String(prog(r)), milestone: milestone ? 'yes' : '', dependencies: r.dependencies, order: r.order
      };
    });
  });
}

function aeroActivity(rows, tasks, spec, todayIdx, cur) {
  const live = rows.filter(r => r.status !== 'deleted');
  const byId = Object.fromEntries(live.map(r => [r.id, r]));
  const who = id => { const o = JSON.parse(byId[id].ownerPeople || '[]').find(p => p.email); return o || ME; };
  const out = live.map(r => {
    const a = activity(r.id, 0, 0, ME, 'change', { field: 'created', after: r.title });
    a.at = a.createdAt = a.updatedAt = r.createdAt;
    return a;
  });
  // Reports de fin entre deux versions, puis depuis la dernière : ce que lit l'onglet « Glissements ».
  const steps = spec.versions.map(v => ({ sched: scheduleIdx(tasks, todayIdx, v.durKey), at: v.at }));
  steps.push({ sched: cur, at: 0 });
  // Entre deux versions : au milieu de l'intervalle ; depuis la dernière : avant-hier. Les parents n'ont pas de dates à eux.
  for (let k = 1; k < steps.length; k++) {
    const before = steps[k - 1].sched, after = steps[k].sched;
    const when = k === steps.length - 1 ? -2 : Math.round((steps[k - 1].at + steps[k].at) / 2);
    live.filter(r => r.inPlanning && !r.template && r.start && before[r.id] && after[r.id] && before[r.id].e !== after[r.id].e)
      .forEach(r => out.push(change(r.id, calOffset(todayIdx + when), 10, who(r.id), 'end', workdays.fromIdx(before[r.id].e), workdays.fromIdx(after[r.id].e))));
  }
  spec.states.forEach(([id, wd, person, b, a]) => out.push(change(id, calOffset(todayIdx + wd), 11, person, 'state', b, a)));
  out.push(change('F1d', calOffset(todayIdx - 20), 15, P.karim, 'locked', 'non', 'oui'));
  spec.comments.forEach(([id, wd, person, text], i) => out.push(comment(id, calOffset(todayIdx + wd), 14 + (i % 4), person, text)));
  return out;
}

// ---------------------------------------------------------------------------

function writeWorkbook(file, sheets) {
  const wb = new ExcelJS.Workbook();
  sheets.forEach(([name, headers, rows]) => {
    const ws = wb.addWorksheet(name);
    ws.addRow(headers).font = { bold: true };
    rows.forEach(obj => {
      const unknown = Object.keys(obj).filter(k => headers.indexOf(k) === -1);
      if (unknown.length) throw new Error(`${name} : colonnes absentes du modèle : ${unknown.join(', ')}`);
      // Tout en texte sauf booléens et nombres : l'app relit ce qu'elle a écrit.
      ws.addRow(headers.map(h => (obj[h] === undefined ? '' : obj[h])));
    });
    ws.views = [{ state: 'frozen', ySplit: 1 }];
    ws.columns.forEach(c => { c.width = 18; });
  });
  return wb.xlsx.writeFile(file);
}

const spec = (all, name) => all.find(([n]) => n === name)[1];

function projectSheets(tasks, members, tags, versions, activityOf, fields = [], opts = {}) {
  const prefix = opts.prefix || 'demo';
  const tagIds = Object.fromEntries(tags.map(([name], i) => [name, `G-${prefix}${pad(i + 1)}`]));
  const fieldOf = fieldIdIn(fields, `F-${prefix}`);
  const rows = buildTaskRows(tasks, tagIds, fields.length ? fieldOf : fieldId, !!opts.expanded);
  const memberRows = members.map(([who, role]) => ({ Email: who.email, Role: role, 'Updated At': at(-30), 'Updated By': ME.email }));
  const tagRows = tags.map(([name, color]) => ({ ID: tagIds[name], Name: name, Color: color, 'Gmail Label ID': '' }));
  return [
    ['Tasks', spec(PROJECT_SHEETS_SPEC, 'Tasks'), rows],
    ['Members', spec(PROJECT_SHEETS_SPEC, 'Members'), memberRows],
    ['Tags', spec(PROJECT_SHEETS_SPEC, 'Tags'), tagRows],
    ['Activity', spec(PROJECT_SHEETS_SPEC, 'Activity'), activityOf(rows)],
    ['Versions', spec(PROJECT_SHEETS_SPEC, 'Versions'), versions(rows)],
    ['Fields', spec(PROJECT_SHEETS_SPEC, 'Fields'), fields.map(([name, type, options, onCard]) => (
      { ID: fieldOf(name), Name: name, Type: type, Options: options.join(', '), 'On Card': onCard }
    ))],
    ...(opts.settings ? [['Settings', spec(PROJECT_SHEETS_SPEC, 'Settings'), opts.settings]] : [])
  ];
}

/** Classeurs de démo : nom de fichier → onglets [nom, en-têtes, lignes]. Exportée pour le test. */
export function buildDemo() {
  activitySeq = 0;
  const aero = buildAero();
  const users = [
    [P.alice, 'member', true], [P.bob, 'member', true], [P.chloe, 'member', true], [P.david, 'member', true], [P.emma, 'member', false],
    [P.hugo, 'member', true], [P.ines, 'member', true], [P.karim, 'member', true]
  ].map(([who, role, active]) => ({ Email: who.email, Name: who.name, Role: role, Active: active, 'Updated At': at(-45), 'Updated By': ME.email }));
  return {
    'Demo_Central_Users.xlsx': [['Users', spec(PROJECTS_CENTRAL_SHEETS_SPEC, 'Users'), users]],
    // Le créateur du projet (vous) est déjà admin dans Members : seules les autres lignes sont à coller.
    'Demo_Project_DEMO.xlsx': projectSheets(
      DEMO_TASKS,
      [[P.alice, 'admin'], [P.bob, 'editor'], [P.chloe, 'editor'], [P.david, 'viewer']],
      DEMO_TAGS,
      rows => [
        ...versionRows(rows, { id: 'V1', name: 'Planning initial (COPIL de lancement)', parentId: '', frozenAt: at(-30, 18), frozenBy: ME.email, note: 'Validé au COPIL de lancement.' }, -12, 0.3),
        ...versionRows(rows, { id: 'V2', name: 'Re-planification après ateliers', parentId: 'V1', frozenAt: at(-9, 18), frozenBy: ME.email, note: 'Ateliers Finance décalés, architecture en attente DSI.' }, -4, 0.8)
      ],
      demoActivity,
      DEMO_FIELDS
    ),
    'Demo_Project_DEMO2.xlsx': projectSheets(
      DEMO2_TASKS,
      [[P.bob, 'admin'], [P.emma, 'editor'], [P.alice, 'viewer']],
      [['Pilote', '#0b8043'], ['Communication', '#f4511e']],
      () => [],
      demo2Activity
    ),
    'Demo_Project_AERO.xlsx': aero.sheets,
    'Demo_Project_AERO.xml': aero.xml
  };
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const books = buildDemo();
  for (const [file, sheets] of Object.entries(books)) {
    if (typeof sheets === 'string') fs.writeFileSync(path.join(OUT_DIR, file), sheets);
    else await writeWorkbook(path.join(OUT_DIR, file), sheets);
  }
  fs.copyFileSync(path.join(ROOT, 'scripts', 'demo-data-notice.md'), path.join(OUT_DIR, 'README.md'));
  console.log(`Écrit dans ${path.relative(process.cwd(), OUT_DIR) || '.'} : ${Object.keys(books).join(', ')}, README.md`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch(e => {
    console.error(e);
    process.exit(1);
  });
}
