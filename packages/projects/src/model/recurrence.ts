/**
 * Tâches récurrentes, comme dans MS Project (DECISIONS.md D-033) — cœur pur.
 *
 * Une tâche récurrente est une « série » : un parent qui porte un rythme
 * (quotidien, hebdomadaire, mensuel) et une plage (début, puis « fin après N
 * occurrences » ou « fin le … »). Ses occurrences sont des sous-tâches
 * ordinaires (« Revue 1 », « Revue 2 »…), toutes générées à l'enregistrement
 * et datées : elles s'affichent sur le Kanban, le Gantt et partent dans Google
 * Tasks comme les autres, sauf celles trop lointaines (PUSH_HORIZON_DAYS).
 *
 * Le rythme se range dans la colonne `recurrence` de la série ; chaque
 * occurrence y porte `{ series, n }`. Changer le rythme régénère les
 * occurrences pas encore commencées ; celles commencées ou terminées restent.
 */

import { WorkCalendar } from './calendar';

export const PATTERNS = ['Daily', 'Weekly', 'Monthly'] as const;
export type RecurrencePattern = (typeof PATTERNS)[number];

/** Rythme et plage d'une série. */
export interface SeriesRule {
  pattern: RecurrencePattern;
  /** Tous les N jours travaillés, semaines ou mois. */
  every: number;
  /** Hebdomadaire : jours de la semaine, 1 = lundi … 7 = dimanche. */
  days: number[];
  /** Première date possible (AAAA-MM-JJ). */
  start: string;
  /** Fin après N occurrences (0 si la série finit à une date). */
  count: number;
  /** Fin le … (vide si la série finit après N occurrences). */
  until: string;
  /** Durée de chaque occurrence, en jours travaillés. */
  duration: number;
}

/** Une occurrence : sa série et son rang. */
export interface OccurrenceMark {
  series: string;
  n: number;
}

export type Recurrence = SeriesRule | OccurrenceMark;

/** Plafond d'occurrences par série, pour garder le classeur et le Gantt lisibles. */
export const MAX_OCCURRENCES = 100;
/** Seules les occurrences qui tombent d'ici là (ou en retard) partent dans Google Tasks. */
export const PUSH_HORIZON_DAYS = 7;

const DAY_MS = 86400000;
const ISO = /^\d{4}-\d{2}-\d{2}$/;

function parse(iso: string): Date {
  return new Date(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)));
}

function format(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function addDaysIso(iso: string, days: number): string {
  return format(new Date(parse(iso).getTime() + days * DAY_MS));
}

/** 1 = lundi … 7 = dimanche. */
function weekday(iso: string): number {
  return ((parse(iso).getUTCDay() + 6) % 7) + 1;
}

export function isSeriesRule(r: unknown): r is SeriesRule {
  return !!r && typeof r === 'object' && PATTERNS.indexOf((r as SeriesRule).pattern) >= 0;
}

export function isOccurrenceMark(r: unknown): r is OccurrenceMark {
  return !!r && typeof r === 'object' && !!String((r as OccurrenceMark).series || '').trim();
}

const int = (v: unknown): number => {
  const n = Math.round(Number(v));
  return isFinite(n) ? n : 0;
};

/** Saisie du client → règle propre, ou erreur lisible. */
export function normalizeRule(input: Partial<SeriesRule> | null | undefined, cal: WorkCalendar): SeriesRule {
  const value = input || {};
  const pattern = PATTERNS.find(p => p === value.pattern);
  if (!pattern) throw new Error('Choisis un rythme : quotidien, hebdomadaire ou mensuel.');
  const start = String(value.start || '').trim();
  if (!ISO.test(start)) throw new Error('Donne une date de début à la récurrence.');
  const every = Math.max(1, int(value.every) || 1);
  const days = pattern === 'Weekly'
    ? (value.days || []).map(int).filter((d, i, all) => d >= 1 && d <= 7 && all.indexOf(d) === i).sort()
    : [];
  if (pattern === 'Weekly' && !days.length) days.push(weekday(start));
  const until = String(value.until || '').trim();
  const count = int(value.count);
  const rule: SeriesRule = { pattern, every, days, start, count: 0, until: '', duration: Math.max(1, int(value.duration) || 1) };
  if (ISO.test(until) && !(count > 0)) {
    if (until < start) throw new Error('La fin de la récurrence précède son début.');
    rule.until = until;
  } else {
    if (!(count >= 1)) throw new Error('Indique quand la récurrence s\'arrête : un nombre d\'occurrences ou une date.');
    if (count > MAX_OCCURRENCES) throw new Error(`${MAX_OCCURRENCES} occurrences au plus par série.`);
    rule.count = count;
  }
  const dates = occurrenceDates(rule, cal);
  if (!dates.length) throw new Error('Ce rythme ne donne aucune occurrence entre le début et la fin.');
  if (rule.until && dates.length > MAX_OCCURRENCES) {
    throw new Error(`Cette plage donne plus de ${MAX_OCCURRENCES} occurrences : rapproche la date de fin.`);
  }
  return rule;
}

/**
 * Dates de début des occurrences, dans l'ordre. Quotidien : un jour travaillé
 * sur N du calendrier du projet. Hebdomadaire : les jours cochés, une semaine
 * sur N à partir de celle du début. Mensuel : le jour du début, un mois sur N,
 * ramené au dernier jour des mois plus courts. Une date chômée passe au jour
 * travaillé suivant, comme dans MS Project (deux dates qui s'y retrouvent n'en
 * font qu'une). Au plus MAX_OCCURRENCES + 1 dates, pour qu'une plage trop
 * longue se détecte.
 */
export function occurrenceDates(rule: SeriesRule, cal: WorkCalendar): string[] {
  const limit = rule.count > 0 ? Math.min(rule.count, MAX_OCCURRENCES) : MAX_OCCURRENCES + 1;
  const inRange = (iso: string) => !rule.until || iso <= rule.until;
  const out: string[] = [];
  const push = (iso: string) => {
    const i = cal.startIdx(iso);
    const day = i === null ? iso : cal.fromIdx(i);
    if (out[out.length - 1] !== day) out.push(day);
  };
  if (rule.pattern === 'Daily') {
    const first = cal.startIdx(rule.start);
    for (let i = first === null ? 0 : first; out.length < limit; i += rule.every) {
      const iso = cal.fromIdx(i);
      if (!inRange(iso)) break;
      push(iso);
    }
  } else if (rule.pattern === 'Weekly') {
    const monday = addDaysIso(rule.start, 1 - weekday(rule.start));
    for (let w = 0; out.length < limit; w += rule.every) {
      const base = addDaysIso(monday, 7 * w);
      if (!inRange(base)) break;
      for (const d of rule.days) {
        const iso = addDaysIso(base, d - 1);
        if (iso < rule.start) continue;
        if (!inRange(iso) || out.length >= limit) break;
        push(iso);
      }
    }
  } else {
    const s = parse(rule.start);
    for (let k = 0; out.length < limit; k += rule.every) {
      const month = s.getUTCMonth() + k;
      const last = new Date(Date.UTC(s.getUTCFullYear(), month + 1, 0)).getUTCDate();
      const iso = format(new Date(Date.UTC(s.getUTCFullYear(), month, Math.min(s.getUTCDate(), last))));
      if (!inRange(iso)) break;
      push(iso);
    }
  }
  return out;
}

/** Fin d'une occurrence de `duration` jours travaillés qui commence à `start`. */
export function occurrenceEnd(start: string, duration: number, cal: WorkCalendar): string {
  const s = cal.startIdx(start);
  return s === null ? start : cal.fromIdx(s + Math.max(1, duration) - 1);
}

export function occurrenceTitle(seriesTitle: string, n: number): string {
  return `${String(seriesTitle || '').trim()} ${n}`;
}

/** Une sous-tâche telle que la voit la régénération. */
export interface OccurrenceLite {
  id: string;
  title: string;
  start: string;
  end: string;
  /** Pas commencée : « Not started » et 0 %. Seules celles-là sont régénérées. */
  untouched: boolean;
  mark: OccurrenceMark | null;
}

export interface SeriesPlan {
  create: Array<{ n: number; title: string; start: string; end: string }>;
  /** Occurrences pas commencées qui ne tombent plus sur le rythme : retirées. */
  remove: string[];
  /** Occurrences pas commencées gardées : titre, rang et champs repris de la série. */
  refresh: Array<{ id: string; title: string; n: number }>;
}

/**
 * Ce qu'il faut créer, retirer et rafraîchir pour que les occurrences d'une
 * série suivent sa règle. Une occurrence commencée ou terminée n'est jamais
 * retirée, et sa date reste prise ; une occurrence pas commencée déjà à la
 * bonne date est gardée (avec son lien Google Tasks).
 */
export function planSeries(seriesId: string, title: string, rule: SeriesRule, children: OccurrenceLite[], cal: WorkCalendar): SeriesPlan {
  const mine = children.filter(c => c.mark && c.mark.series === seriesId);
  const started = mine.filter(c => !c.untouched);
  const free = mine.filter(c => c.untouched);
  const plan: SeriesPlan = { create: [], remove: [], refresh: [] };
  const kept = new Set<string>();
  occurrenceDates(rule, cal).slice(0, MAX_OCCURRENCES).forEach((start, i) => {
    const n = i + 1;
    const end = occurrenceEnd(start, rule.duration, cal);
    const name = occurrenceTitle(title, n);
    const done = started.find(c => c.start === start);
    const same = done || free.find(c => !kept.has(c.id) && c.start === start && c.end === end);
    if (same) {
      kept.add(same.id);
      if (!done) plan.refresh.push({ id: same.id, title: name, n });
      return;
    }
    plan.create.push({ n, title: name, start, end });
  });
  plan.remove = free.filter(c => !kept.has(c.id)).map(c => c.id);
  return plan;
}

/** L'occurrence est-elle trop lointaine pour partir dans Google Tasks ? */
export function beyondPushHorizon(due: string, today: string): boolean {
  return ISO.test(due || '') && ISO.test(today || '') && due > addDaysIso(today, PUSH_HORIZON_DAYS);
}
