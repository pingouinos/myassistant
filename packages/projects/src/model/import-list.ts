/**
 * « Importer › Depuis un compte rendu » — cœur pur. Lit un texte collé (bloc
 * « Next steps » d'un compte rendu Gemini, réponse du skill
 * gemini-skills/extracteur-actions.md, ou simple liste) et en tire une ligne
 * d'aperçu par action ou décision. Aucune IA : seulement des règles de format.
 *
 * Format d'une ligne (tout est facultatif sauf le titre) :
 *   [Porteur] Titre : description #tag échéance:JJ/MM/AAAA P1
 *   Décision : Titre : description #tag
 *   Risque : Titre : description #tag
 *
 * Dès qu'une ligne suit ce format, les autres lignes du texte sont ignorées,
 * sauf celles qui ressemblent à une décision (« agreed », « validé »…) : elles
 * sont proposées décochées. Un texte sans aucune ligne au format est lu comme
 * une simple liste, une carte par ligne.
 */

import { NewTaskRow, copyBranch } from './templates';
import { TaskEntity } from './task';
import { WorkCalendar } from './calendar';
import { OwnerPerson, cleanOwners, ownerText } from '../shared/owners';

export type ImportKind = 'action' | 'decision' | 'risk';

/** Décisions et risques reçoivent un tag de leur type, pour le tableau de bord (tags suivis). */
export type TaggedKind = Exclude<ImportKind, 'action'>;
export const TAGGED_KINDS: TaggedKind[] = ['decision', 'risk'];
const KIND_TAG: Record<TaggedKind, { match: RegExp; name: string; template: RegExp }> = {
  decision: { match: /^d[ée]cisions?$/i, name: 'DECISION', template: /d[ée]cision/i },
  risk: { match: /^(risques?|risks?)$/i, name: 'RISK', template: /risque|risk/i }
};

/** Tag du projet qui désigne ce type (« DECISION », « Décisions »…), sinon le nom à créer (en anglais, en majuscules). */
export function kindTagName(kind: TaggedKind, tagNames: string[]): { name: string; exists: boolean } {
  const hit = tagNames.find(n => KIND_TAG[kind].match.test(String(n).trim()));
  return hit ? { name: hit, exists: true } : { name: KIND_TAG[kind].name, exists: false };
}

/** Le modèle d'un type se reconnaît à son nom (« Décision », « Fiche risque »…). */
export function isKindTemplate(kind: TaggedKind, title: string): boolean {
  return KIND_TAG[kind].template.test(String(title || ''));
}

export interface ImportLine {
  kind: ImportKind;
  title: string;
  description: string;
  /** Noms écrits entre crochets, tels quels. */
  ownerNames: string[];
  /** Tags écrits `#tag`, sans le #. */
  tags: string[];
  /** Échéance ISO, '' sans date précise. */
  due: string;
  /** P0 … P3, '' si rien n'est dit. */
  priority: string;
  /** Décision devinée d'après ses mots, pas écrite au format : proposée décochée. */
  guessed: boolean;
}

/** Au-delà, le texte collé est sans doute autre chose qu'un compte rendu. */
export const MAX_IMPORT_LINES = 100;

const fold = (v: string): string => String(v || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Porteurs qui désignent tout le monde : la carte n'a pas de porteur. */
const GROUP_NAMES = new Set(['the group', 'group', 'le groupe', 'groupe', 'all', 'everyone', 'everybody', 'team', 'the team', 'tous', 'toutes', 'equipe', "l'equipe", 'tout le monde']);

const BULLET = /^(?:[-*•▪◦·‣–—☐☑☒✓✔]|\d{1,2}[.)])\s*/;
const CHECKBOX = /^\[(?:\s|x|X)?\]\s+(?=\[)/;
const DECISION_PREFIX = /^(?:d[ée]cision|decision|D)\s*:\s*/i;
const RISK_PREFIX = /^(?:risques?|risks?|R)\s*:\s*/i;
const ACTION_PREFIX = /^action\s*:\s*/i;
const OWNER = /^\[([^\]]*)\]\s*/;
const DECISION_WORDS = /\b(agreed|agree|decided|decision|selected|confirmed|approved|validated|valid[ée]e?s?|act[ée]e?s?|d[ée]cid[ée]e?s?|retenue?s?|approuv[ée]e?s?|confirm[ée]e?s?|convenue?s?)\b/i;
/** Titres de section courants d'un compte rendu, jamais des cartes. */
const HEADINGS = /^(next steps|suggested next steps|[ée]tapes suivantes|summary|r[ée]sum[ée]|details|d[ée]tails|notes|actions?|d[ée]cisions?)\s*:?$/i;

/** « 15/11/2026 », « 2026-11-15 » → ISO ; '' sinon. */
export function importDate(text: string): string {
  const v = String(text || '').trim();
  let m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(v);
  if (!m) return '';
  const d = Number(m[1]);
  const mo = Number(m[2]);
  if (d < 1 || d > 31 || mo < 1 || mo > 12) return '';
  return `${m[3]}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function splitOwners(raw: string): string[] {
  return raw.split(/\s*(?:,|;|&|\/|\bet\b|\band\b)\s*/i)
    .map(n => n.trim())
    .filter(n => n && !GROUP_NAMES.has(fold(n)));
}

/** Retire `#tag`, l'échéance et la priorité du texte ; renvoie ce qui reste. */
function takeTokens(text: string): { rest: string; tags: string[]; due: string; priority: string } {
  const tags: string[] = [];
  let due = '';
  let priority = '';
  let rest = text.replace(/(^|\s)(?:[ée]ch[ée]ance|due)\s*:\s*(\S+)/gi, (_m, sp, d) => {
    due = importDate(d) || due;
    return sp;
  });
  rest = rest.replace(/(^|\s)#([\p{L}\p{N}_-]+)/gu, (_m, sp, tag) => {
    if (!tags.some(t => fold(t) === fold(tag))) tags.push(tag);
    return sp;
  });
  rest = rest.replace(/(^|\s)P([0-3])(?=\s|$)/g, (_m, sp, n) => {
    priority = 'P' + n;
    return sp;
  });
  return { rest: rest.replace(/\s+/g, ' ').trim(), tags, due, priority };
}

/** « Titre : description » ; le deux-points d'une heure ou d'une URL ne coupe pas. */
function splitTitle(text: string): { title: string; description: string } {
  const m = /^(.+?)\s?:\s+(.+)$/.exec(text);
  if (m && m[1].trim()) return { title: m[1].trim(), description: m[2].trim() };
  return { title: text.replace(/\s?:\s*$/, '').trim(), description: '' };
}

/** Phrase longue → titre court, coupé sur un mot. */
function shortTitle(text: string, max = 80): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const space = cut.lastIndexOf(' ');
  return (space > 30 ? cut.slice(0, space) : cut).replace(/[\s,;:.]+$/, '') + '…';
}

function cleanLine(raw: string): string {
  let line = String(raw || '').replace(/\*\*/g, '').trim();
  if (/^```/.test(line)) return '';
  for (let i = 0; i < 2; i++) line = line.replace(BULLET, '').replace(CHECKBOX, '').trim();
  return line;
}

interface Candidate {
  structured: boolean;
  line: ImportLine | null;
}

function readLine(raw: string): Candidate {
  const line = cleanLine(raw);
  if (!line || HEADINGS.test(line)) return { structured: false, line: null };
  const prefixed: Array<[RegExp, ImportKind]> = [[DECISION_PREFIX, 'decision'], [RISK_PREFIX, 'risk']];
  for (const [prefix, kind] of prefixed) {
    if (!prefix.test(line)) continue;
    const body = line.replace(prefix, '');
    const owner = OWNER.exec(body);
    const { rest, tags, due, priority } = takeTokens(body.replace(OWNER, ''));
    const { title, description } = splitTitle(rest);
    if (!title) return { structured: false, line: null };
    return { structured: true, line: { kind, title, description, ownerNames: owner ? splitOwners(owner[1]) : [], tags, due, priority, guessed: false } };
  }
  const owner = OWNER.exec(line.replace(ACTION_PREFIX, ''));
  if (owner || ACTION_PREFIX.test(line)) {
    const body = line.replace(ACTION_PREFIX, '').replace(OWNER, '');
    const { rest, tags, due, priority } = takeTokens(body);
    const { title, description } = splitTitle(rest);
    if (!title) return { structured: false, line: null };
    return {
      structured: true,
      line: { kind: 'action', title, description, ownerNames: owner ? splitOwners(owner[1]) : [], tags, due, priority, guessed: false }
    };
  }
  return { structured: false, line: plainLine(line) };
}

/** Ligne hors format : décision devinée si ses mots le disent, sinon simple action. */
function plainLine(line: string): ImportLine {
  const { rest, tags, due, priority } = takeTokens(line);
  if (DECISION_WORDS.test(fold(rest)) || DECISION_WORDS.test(rest)) {
    const split = splitTitle(rest);
    const topic = split.description && split.title.length <= 60 ? split.title : '';
    return {
      kind: 'decision', title: topic || shortTitle(rest), description: topic ? split.description : rest.length > 80 ? rest : '',
      ownerNames: [], tags, due, priority, guessed: true
    };
  }
  const { title, description } = splitTitle(rest);
  return { kind: 'action', title, description, ownerNames: [], tags, due, priority, guessed: false };
}

/** Le texte collé → lignes d'aperçu, dans l'ordre du texte. */
export function parseImportText(text: string): ImportLine[] {
  const candidates = String(text || '').split(/\r?\n/).map(readLine);
  const structured = candidates.some(c => c.structured);
  return candidates
    .filter(c => c.line && c.line.title && (!structured || c.structured || c.line.guessed))
    .map(c => c.line as ImportLine)
    .slice(0, MAX_IMPORT_LINES);
}

const titleKey = (v: string): string => fold(v).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/**
 * Carte existante au titre identique, ou dont le titre contient l'autre (au
 * moins 10 caractères) : l'import a sans doute déjà eu lieu. '' sinon.
 */
export function duplicateOf(title: string, existing: string[]): string {
  const key = titleKey(title);
  if (!key) return '';
  const hit = existing.find(other => {
    const k = titleKey(other);
    if (!k) return false;
    if (k === key) return true;
    const [short, long] = k.length < key.length ? [k, key] : [key, k];
    return short.length >= 10 && long.indexOf(short) === 0;
  });
  return hit || '';
}

/** Élément retenu dans l'aperçu, tel que le client le renvoie. */
export interface ImportItem {
  kind: ImportKind;
  title: string;
  description?: string;
  owners?: OwnerPerson[];
  tags?: string[];
  due?: string;
  priority?: string;
}

export interface ImportRowOptions {
  parentId: string;
  /** Rang de la première carte parmi ses frères. */
  order: number;
  /** « Au planning » des actions (celui du parent, comme une nouvelle carte du Kanban). */
  inPlanning: boolean;
  /** Provenance écrite dans l'Origine de chaque carte. */
  source: string;
  sourceUrl: string;
  /** Noms des tags du projet : un tag inconnu est écarté. */
  knownTags: string[];
  /** Racine du modèle de chaque type (« Décision », « Risque »), s'il existe. */
  templates?: Partial<Record<TaggedKind, TaskEntity>>;
  /** Tag ajouté à chaque décision ou risque (voir kindTagName). */
  kindTags?: Partial<Record<TaggedKind, string>>;
  by: string;
  newId: () => string;
  cal: WorkCalendar;
}

const PRIORITIES = ['P0', 'P1', 'P2', 'P3'];

/**
 * Lignes à écrire dans l'onglet Tasks. Une décision ou un risque part du
 * modèle de son type (sa racine seule : tags, champs, nature, description en
 * dessous de celle collée), sans ses dates, et porte le tag de son type.
 */
export function importRows(items: ImportItem[], opts: ImportRowOptions): NewTaskRow[] {
  const known = new Map(opts.knownTags.map(t => [fold(t), t]));
  return items.map((item, i) => {
    const title = String(item.title || '').trim();
    if (!title) throw new Error('Une ligne de l\'import n\'a pas de titre.');
    const description = String(item.description || '').trim();
    const owners = cleanOwners(item.owners || []);
    const kind: ImportKind = item.kind === 'decision' || item.kind === 'risk' ? item.kind : 'action';
    const tags = (item.tags || []).map(t => known.get(fold(String(t).trim()))).filter((t): t is string => !!t);
    const kindTag = kind !== 'action' && opts.kindTags ? opts.kindTags[kind] : '';
    if (kindTag) tags.unshift(kindTag);
    const template = kind !== 'action' && opts.templates ? opts.templates[kind] : undefined;
    const due = importDate(item.due || '');
    const priority = PRIORITIES.indexOf(String(item.priority || '')) >= 0 ? String(item.priority) : '';
    const base: NewTaskRow = template
      ? copyBranch([template], { parentId: opts.parentId, template: false, order: 0, by: opts.by, newId: opts.newId, cal: opts.cal })[0]
      : {
        id: opts.newId(), parentId: opts.parentId, title, description: '', state: 'Not started', priority: '', owner: '', ownerPeople: [],
        tags: [], inPlanning: opts.inPlanning, start: '', end: '', due: '', progress: null, order: 0, dependencies: [], milestone: false,
        locked: '', type: '', frequency: '', recurrence: null, source: '', sourceId: '', sourceUrl: '', tasksAccount: '', links: '',
        customFields: null, activeFields: [], watchers: null, effort: null, assignments: null, template: false, createdBy: opts.by, updatedBy: opts.by, status: 'active'
      };
    const mergedTags = base.tags.slice();
    tags.forEach(t => { if (!mergedTags.some(m => fold(m) === fold(t))) mergedTags.push(t); });
    return {
      ...base,
      parentId: opts.parentId,
      title,
      description: [description, base.description].filter(Boolean).join('\n\n'),
      priority: priority || base.priority || 'P2',
      owner: owners.length ? ownerText(owners) : base.owner,
      ownerPeople: owners.length ? owners : base.ownerPeople,
      tags: mergedTags,
      start: '',
      end: '',
      due,
      milestone: false,
      order: opts.order + i,
      source: String(opts.source || '').trim(),
      sourceUrl: String(opts.sourceUrl || '').trim()
    };
  });
}
