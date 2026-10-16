// Actions récurrentes : l'appli est maître de la répétition, l'API Google Tasks
// ne donnant accès ni à la règle de récurrence ni à l'heure d'échéance. Passer
// à « Done » une action Daily, Weekly ou Monthly crée l'occurrence suivante
// (et sa Google Task si l'action était liée). Cœur pur, testable hors GAS.
//
// Échéance suivante : on avance depuis l'échéance de l'action (aujourd'hui si
// elle n'en a pas) jusqu'à dépasser aujourd'hui, pour qu'une action faite en
// retard ne recrée pas une occurrence déjà échue. Daily saute le week-end ;
// Monthly garde le jour d'origine, ramené au dernier jour des mois plus courts.

import { normalizeDueDate } from './dates';

type Step = 'Daily' | 'Weekly' | 'Monthly';

const STEPS: Step[] = ['Daily', 'Weekly', 'Monthly'];

const pad = (n: number) => String(n).padStart(2, '0');

function parse(iso: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : null;
}

function format(d: Date): string {
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

function addDays(d: Date, days: number): Date {
  return new Date(d.getTime() + days * 86400000);
}

/** Le `k`-ième mois après `base`, au même jour ou au dernier jour du mois s'il est plus court. */
function addMonths(base: Date, k: number): Date {
  const year = base.getUTCFullYear();
  const month = base.getUTCMonth() + k;
  const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month, Math.min(base.getUTCDate(), last)));
}

function nextWorkingDay(d: Date): Date {
  let next = addDays(d, 1);
  while (next.getUTCDay() === 0 || next.getUTCDay() === 6) next = addDays(next, 1);
  return next;
}

/** La fréquence porte-t-elle un pas de répétition (One-off ou vide : non) ? */
export function recurrenceStep(frequency: string | undefined): Step | null {
  return STEPS.find(s => s === (frequency || '').trim()) || null;
}

/** Échéance de l'occurrence suivante (`AAAA-MM-JJ`), ou vide si la fréquence ne se répète pas. */
export function nextDueDate(frequency: string | undefined, dueDate: string | undefined, today: string): string {
  const step = recurrenceStep(frequency);
  const now = parse(today);
  if (!step || !now) return '';
  const base = parse(normalizeDueDate(dueDate)) || now;
  // Au moins un pas : une tâche terminée en avance ne recrée pas la même échéance.
  let next = base;
  for (let k = 1; k === 1 || next.getTime() <= now.getTime(); k++) {
    if (step === 'Daily') next = nextWorkingDay(next);
    else if (step === 'Weekly') next = addDays(base, 7 * k);
    else next = addMonths(base, k);
  }
  return format(next);
}

export interface RecurringActionLite {
  id: string;
  projectCode: string;
  description: string;
  frequency: string;
  dueDate: string;
  done: boolean;
}

/**
 * Actions terminées → occurrences à créer `{ fromId, dueDate }`. Une occurrence
 * déjà ouverte (même projet, même libellé, même échéance) n'est pas recréée :
 * repasser une action de Done à ouverte puis à Done ne la double pas.
 */
export function planNextOccurrences(done: RecurringActionLite[], all: RecurringActionLite[], today: string): Array<{ fromId: string; dueDate: string }> {
  const key = (a: { projectCode: string; description: string }, due: string) =>
    `${(a.projectCode || '').trim().toLowerCase()}|${(a.description || '').trim().toLowerCase()}|${due}`;
  const open = new Set(all.filter(a => !a.done).map(a => key(a, normalizeDueDate(a.dueDate))));
  const out: Array<{ fromId: string; dueDate: string }> = [];
  done.forEach(a => {
    const dueDate = nextDueDate(a.frequency, a.dueDate, today);
    if (!dueDate) return;
    const k = key(a, dueDate);
    if (open.has(k)) return;
    open.add(k);
    out.push({ fromId: a.id, dueDate });
  });
  return out;
}
