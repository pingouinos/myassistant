/**
 * « Importer › Depuis un fichier de planning » — cœur pur. Lit le fichier XML
 * de planning standard (celui que Celoxis produit par « Export Microsoft
 * Project », et que bien d'autres outils écrivent ou relisent) et en tire les
 * lignes de l'onglet Tasks : arborescence, dates, jalons, liens (4 types et
 * décalage), avancement, notes et personnes affectées.
 *
 * Lecture tolérante : un seul passage sur le texte, sans dépendre de
 * l'espace de noms ni de l'ordre des éléments ; ce qui manque est laissé vide.
 * Ce qui ne passe pas (calendriers, champs personnalisés, plus de 6 niveaux,
 * décalages en %) est compté dans des avertissements montrés dans l'aperçu.
 */

import { NewTaskRow } from './templates';
import { MAX_DEPTH } from './tree';
import { Dep, LinkType, formatDep } from './deps';
import { OwnerPerson, cleanOwners, ownerNameKey, ownerText } from '../shared/owners';

// --- XML minimal ------------------------------------------------------------------

export interface XmlNode {
  /** Nom local, sans préfixe d'espace de noms. */
  name: string;
  children: XmlNode[];
  text: string;
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: '\'' };

function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (all, e: string) => {
    if (e[0] === '#') {
      const code = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : all;
    }
    const hit = ENTITIES[e.toLowerCase()];
    return hit === undefined ? all : hit;
  });
}

const localName = (qname: string): string => {
  const i = qname.indexOf(':');
  return i >= 0 ? qname.slice(i + 1) : qname;
};

/** Arbre des éléments ; les attributs sont ignorés (le format met tout dans des éléments). */
export function parseXml(text: string): XmlNode {
  const root: XmlNode = { name: '#document', children: [], text: '' };
  const stack: XmlNode[] = [root];
  const src = String(text || '');
  let i = 0;
  const top = () => stack[stack.length - 1];
  while (i < src.length) {
    const lt = src.indexOf('<', i);
    if (lt < 0) { top().text += decodeEntities(src.slice(i)); break; }
    if (lt > i) top().text += decodeEntities(src.slice(i, lt));
    if (src.startsWith('<!--', lt)) {
      const end = src.indexOf('-->', lt + 4);
      i = end < 0 ? src.length : end + 3;
    } else if (src.startsWith('<![CDATA[', lt)) {
      const end = src.indexOf(']]>', lt + 9);
      top().text += src.slice(lt + 9, end < 0 ? src.length : end);
      i = end < 0 ? src.length : end + 3;
    } else if (src[lt + 1] === '?' || src[lt + 1] === '!') {
      const end = src.indexOf('>', lt);
      i = end < 0 ? src.length : end + 1;
    } else if (src[lt + 1] === '/') {
      const end = src.indexOf('>', lt);
      const name = localName(src.slice(lt + 2, end < 0 ? src.length : end).trim());
      // Remonte jusqu'à l'élément de ce nom ; une fermeture orpheline est ignorée.
      for (let k = stack.length - 1; k > 0; k--) {
        if (stack[k].name === name) { stack.length = k; break; }
      }
      i = end < 0 ? src.length : end + 1;
    } else {
      // Cherche la fin de la balise en sautant les valeurs d'attribut entre guillemets.
      let j = lt + 1;
      let quote = '';
      while (j < src.length) {
        const c = src[j];
        if (quote) { if (c === quote) quote = ''; } else if (c === '"' || c === '\'') quote = c; else if (c === '>') break;
        j++;
      }
      const raw = src.slice(lt + 1, j);
      const selfClosing = raw.endsWith('/');
      const m = /^[^\s/>]+/.exec(raw);
      const node: XmlNode = { name: localName(m ? m[0] : ''), children: [], text: '' };
      top().children.push(node);
      if (!selfClosing) stack.push(node);
      i = j + 1;
    }
  }
  return root;
}

const kid = (n: XmlNode | undefined, name: string): XmlNode | undefined => n ? n.children.find(c => c.name === name) : undefined;
const kids = (n: XmlNode | undefined, name: string): XmlNode[] => n ? n.children.filter(c => c.name === name) : [];
const val = (n: XmlNode | undefined, name: string): string => {
  const c = kid(n, name);
  return c ? c.text.trim() : '';
};
const flag = (n: XmlNode, name: string): boolean => /^(1|true)$/i.test(val(n, name));

function findDeep(n: XmlNode, name: string): XmlNode | undefined {
  if (n.name === name) return n;
  for (const c of n.children) {
    const hit = findDeep(c, name);
    if (hit) return hit;
  }
  return undefined;
}

// --- Le fichier de planning -------------------------------------------------------

export interface PlanLink {
  uid: string;
  type: LinkType;
  /** Jours entiers ; null si le décalage est exprimé en % (non repris). */
  lag: number | null;
}

export interface PlanPerson {
  name: string;
  email: string;
  /** 1 = 100 %. */
  units: number;
}

export interface PlanTask {
  uid: string;
  /** Numéro de ligne dans l'outil d'origine. */
  num: string;
  name: string;
  /** 1 = premier niveau. */
  level: number;
  milestone: boolean;
  /** AAAA-MM-JJ ou ''. */
  start: string;
  end: string;
  percent: number;
  notes: string;
  links: PlanLink[];
  people: PlanPerson[];
}

export interface PlanFile {
  name: string;
  tasks: PlanTask[];
  /** Tâches inactives ou lignes vides du fichier, non reprises. */
  skipped: number;
  /** Le fichier porte des champs personnalisés (non repris). */
  customFields: boolean;
}

/** Au-delà, le fichier est trop gros pour un import en une fois dans un classeur. */
export const MAX_PLAN_TASKS = 3000;

const LINK_TYPES: Record<string, LinkType> = { '0': 'FF', '1': 'FS', '2': 'SF', '3': 'SS' };

/** Formats de décalage « écoulés » (jours calendaires de 24 h), estimés compris. */
const ELAPSED_LAG = new Set([4, 6, 8, 10, 12, 36, 38, 40, 42, 44]);
const PERCENT_LAG = new Set([19, 20, 51, 52]);

/** « 2026-01-05T08:00:00 » → « 2026-01-05 » ; '' si illisible. */
function dayOf(value: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value || '');
  return m ? `${m[1]}-${m[2]}-${m[3]}` : '';
}

function previousDay(iso: string): string {
  const d = new Date(iso + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

/** Une fin à minuit appartient au jour d'avant (fin de journée). */
function endDay(finish: string, start: string): string {
  const day = dayOf(finish);
  if (!day) return '';
  return /T00:00(:00)?/.test(finish) && start && day > start ? previousDay(day) : day;
}

function lagDays(link: XmlNode, minutesPerDay: number): number | null {
  const raw = Number(val(link, 'LinkLag') || 0);
  if (!raw) return 0;
  const format = Number(val(link, 'LagFormat') || 7);
  if (PERCENT_LAG.has(format)) return null;
  const minutes = raw / 10;
  return Math.round(minutes / (ELAPSED_LAG.has(format) ? 1440 : minutesPerDay));
}

/** Le texte du fichier → ses tâches dans l'ordre du fichier ; lève une erreur lisible si ce n'en est pas un. */
export function readPlanFile(text: string): PlanFile {
  const doc = parseXml(text);
  const project = findDeep(doc, 'Project');
  const tasksNode = project && kid(project, 'Tasks');
  if (!project || !tasksNode) throw new Error('Ce fichier n\'est pas un planning XML : aucune liste de tâches trouvée.');
  const minutesPerDay = Number(val(project, 'MinutesPerDay')) || 480;

  const resources = new Map<string, { name: string; email: string }>();
  kids(kid(project, 'Resources'), 'Resource').forEach(r => {
    const uid = val(r, 'UID');
    const name = val(r, 'Name');
    if (uid && name && !flag(r, 'IsNull')) resources.set(uid, { name, email: val(r, 'EmailAddress') });
  });
  const people = new Map<string, PlanPerson[]>();
  kids(kid(project, 'Assignments'), 'Assignment').forEach(a => {
    const res = resources.get(val(a, 'ResourceUID'));
    const taskUid = val(a, 'TaskUID');
    if (!res || !taskUid) return;
    const units = val(a, 'Units') === '' ? 1 : Number(val(a, 'Units'));
    const list = people.get(taskUid) || [];
    if (!list.some(p => p.name === res.name)) list.push({ name: res.name, email: res.email, units: Number.isFinite(units) ? units : 1 });
    people.set(taskUid, list);
  });

  let skipped = 0;
  const tasks: PlanTask[] = [];
  kids(tasksNode, 'Task').forEach(t => {
    const uid = val(t, 'UID');
    const outline = val(t, 'OutlineNumber');
    const levelText = val(t, 'OutlineLevel');
    const level = levelText !== '' ? Number(levelText) : outline ? outline.split('.').length : 1;
    // Tâche 0 : le récapitulatif du projet entier, pas une vraie tâche.
    if (level === 0 || (uid === '0' && levelText === '')) return;
    if (flag(t, 'IsNull') || val(t, 'Active') === '0' || /^false$/i.test(val(t, 'Active'))) { skipped++; return; }
    const start = dayOf(val(t, 'Start'));
    const milestone = flag(t, 'Milestone');
    const percent = Math.max(0, Math.min(100, Math.round(Number(val(t, 'PercentComplete')) || 0)));
    tasks.push({
      uid: uid || `#${tasks.length + 1}`,
      num: val(t, 'ID'),
      name: val(t, 'Name'),
      level: Number.isFinite(level) && level > 0 ? Math.floor(level) : 1,
      milestone,
      start,
      end: milestone ? start : endDay(val(t, 'Finish'), start),
      percent,
      notes: val(t, 'Notes'),
      links: kids(t, 'PredecessorLink').map(l => ({
        uid: val(l, 'PredecessorUID'),
        type: LINK_TYPES[val(l, 'Type')] || 'FS',
        lag: lagDays(l, minutesPerDay)
      })).filter(l => !!l.uid),
      people: people.get(uid) || []
    });
  });
  if (!tasks.length) throw new Error('Ce planning ne contient aucune tâche.');
  if (tasks.length > MAX_PLAN_TASKS) throw new Error(`${tasks.length} tâches : ${MAX_PLAN_TASKS} au plus par import.`);
  const extended = kid(project, 'ExtendedAttributes');
  return {
    name: val(project, 'Title') || val(project, 'Name'),
    tasks,
    skipped,
    customFields: !!extended && extended.children.length > 0
  };
}

// --- Conversion en tâches ---------------------------------------------------------

export interface PlanRowOptions {
  parentId: string;
  /** Profondeur du parent (0 = racine). */
  parentDepth: number;
  /** Rang du premier élément de premier niveau parmi ses frères. */
  order: number;
  /** Personne connue pour chaque nom du fichier (clé ownerNameKey) ; à défaut, le nom seul. */
  people: Map<string, OwnerPerson>;
  source: string;
  by: string;
  newId: () => string;
}

export interface PlanWarnings {
  /** Tâches remontées pour tenir dans les niveaux. */
  flattened: number;
  /** Décalages exprimés en %, non repris. */
  percentLags: number;
  /** Liens vers une tâche absente du fichier, non repris. */
  missingLinks: number;
}

export interface PlanRows {
  rows: NewTaskRow[];
  warnings: PlanWarnings;
}

/**
 * Lignes à écrire, parent avant enfant. Un parent prend ses dates de ses
 * enfants (comme toute carte de l'appli) : seules les feuilles gardent les
 * leurs. Une tâche datée est au planning, et ses parents avec elle.
 */
export function planRows(plan: PlanFile, opts: PlanRowOptions): PlanRows {
  const maxLevel = Math.max(1, MAX_DEPTH - opts.parentDepth);
  const warnings: PlanWarnings = { flattened: 0, percentLags: 0, missingLinks: 0 };
  const idOf = new Map<string, string>();
  plan.tasks.forEach(t => { if (!idOf.has(t.uid)) idOf.set(t.uid, opts.newId()); });

  // Parent de chaque tâche d'après les niveaux ; trop profond : rattachée au dernier niveau permis.
  const parentOf: string[] = [];
  const stack: Array<{ level: number; index: number }> = [];
  plan.tasks.forEach((t, i) => {
    while (stack.length && stack[stack.length - 1].level >= t.level) stack.pop();
    const ancestors = stack.slice(0, maxLevel - 1);
    if (stack.length > ancestors.length) warnings.flattened++;
    const parent = ancestors.length ? ancestors[ancestors.length - 1] : null;
    parentOf[i] = parent ? idOf.get(plan.tasks[parent.index].uid) as string : opts.parentId;
    stack.push({ level: t.level, index: i });
  });

  const ids = plan.tasks.map(t => idOf.get(t.uid) as string);
  const hasChildren = new Set(parentOf);
  const indexOf = new Map(ids.map((id, i) => [id, i]));
  const planned = new Set<string>();
  plan.tasks.forEach((t, i) => {
    if (hasChildren.has(ids[i]) || !t.start) return;
    // Remonte la chaîne des parents importés.
    let cur: string | undefined = ids[i];
    while (cur && cur !== opts.parentId && !planned.has(cur)) {
      planned.add(cur);
      const k = indexOf.get(cur);
      cur = k === undefined ? undefined : parentOf[k];
    }
  });

  const order = new Map<string, number>();
  const rows = plan.tasks.map((t, i) => {
    const id = ids[i];
    const parentId = parentOf[i];
    const rank = order.get(parentId) || 0;
    order.set(parentId, rank + 1);
    const leaf = !hasChildren.has(id);
    const deps: Dep[] = [];
    t.links.forEach(l => {
      const target = idOf.get(l.uid);
      if (!target || target === id) { warnings.missingLinks++; return; }
      if (l.lag === null) warnings.percentLags++;
      if (!deps.some(d => d.id === target)) deps.push({ id: target, type: l.type, lag: l.lag || 0 });
    });
    const resolved = t.people.map(p => ({ person: opts.people.get(ownerNameKey(p.name)) || { name: p.name, email: p.email }, units: p.units }));
    const owners = cleanOwners(resolved.map(r => r.person));
    // Affectation à 100 % : la valeur par défaut de l'appli, rien à écrire.
    const assignments: Record<string, number> = {};
    if (leaf) resolved.forEach(r => {
      if (!(r.units >= 0) || Math.abs(r.units - 1) < 0.005) return;
      assignments[(r.person.email || r.person.name).toLowerCase()] = Math.round(r.units * 100);
    });
    const done = t.percent >= 100;
    const row: NewTaskRow = {
      id, parentId,
      title: (t.name || `#${t.num || i + 1}`).slice(0, 500),
      description: t.notes.slice(0, 20000),
      state: done ? 'Done' : t.percent > 0 ? 'In progress' : 'Not started',
      priority: '',
      owner: ownerText(owners),
      ownerPeople: owners,
      tags: [],
      inPlanning: planned.has(id),
      start: leaf ? t.start : '',
      end: leaf ? (t.end && t.end >= t.start ? t.end : t.start) : '',
      due: '',
      progress: leaf && t.percent > 0 && !done ? t.percent : null,
      order: parentId === opts.parentId ? opts.order + rank : rank,
      dependencies: deps.map(formatDep),
      milestone: leaf && t.milestone,
      locked: '', type: '', frequency: '', recurrence: null,
      source: opts.source, sourceId: '', sourceUrl: '', tasksAccount: '', links: '',
      customFields: null, activeFields: [], watchers: null, effort: null,
      assignments: Object.keys(assignments).length ? assignments : null,
      template: false, createdBy: opts.by, updatedBy: opts.by, status: 'active'
    };
    return row;
  });
  return { rows, warnings };
}

/** Noms de personnes du fichier, une fois chacun, avec l'e-mail que le fichier donne. */
export function planPeople(plan: PlanFile): OwnerPerson[] {
  const seen = new Map<string, OwnerPerson>();
  plan.tasks.forEach(t => t.people.forEach(p => {
    const key = ownerNameKey(p.name);
    if (!seen.has(key)) seen.set(key, { name: p.name, email: p.email });
  }));
  return Array.from(seen.values());
}
