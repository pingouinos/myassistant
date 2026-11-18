/**
 * Jours travaillés d'un projet (DECISIONS.md D-032) : les jours de la semaine
 * où l'on travaille, du lundi au vendredi par défaut. Durées et décalages des
 * liens se comptent en jours travaillés ; les dates restent des dates.
 *
 * Le calendrier numérote les jours travaillés à la suite (`startIdx`) : le
 * moteur de planification (model/schedule.ts) calcule sur ces numéros comme
 * sur des jours calendaires, puis les ramène à des dates (`fromIdx`). Un jour
 * chômé prend le numéro du jour travaillé suivant comme début, du précédent
 * comme fin. Même calcul côté navigateur : workCalendar dans ui/gantt.js.
 */

/** Jours ISO : 1 = lundi … 7 = dimanche. */
export const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const;
export const DEFAULT_WORKING_DAYS = [1, 2, 3, 4, 5];

/** « 1,2,3,4,5 » (ou une liste) → jours triés et dédoublonnés ; vide ou invalide → lundi-vendredi. */
export function parseWorkingDays(value: unknown): number[] {
  const raw = Array.isArray(value) ? value : String(value === undefined || value === null ? '' : value).split(/[,;\s]+/);
  const days = WEEKDAYS.filter(d => raw.some(v => String(v).trim() !== '' && Number(v) === d));
  return days.length ? days : DEFAULT_WORKING_DAYS.slice();
}

export const formatWorkingDays = (days: number[]): string => parseWorkingDays(days).join(',');

export interface WorkCalendar {
  /** Numéro du jour comme début : un jour chômé prend celui du jour travaillé suivant. */
  startIdx(iso: string): number | null;
  /** Numéro du jour comme fin : un jour chômé prend celui du jour travaillé précédent. */
  endIdx(iso: string): number | null;
  /** Date du jour travaillé de ce numéro. */
  fromIdx(i: number): string;
}

const DAY_MS = 86400000;

function dayNum(iso: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) / DAY_MS : null;
}

export function workCalendar(workingDays?: number[]): WorkCalendar {
  const days = workingDays ? parseWorkingDays(workingDays) : WEEKDAYS.slice();
  const works = WEEKDAYS.map(d => days.indexOf(d) >= 0); // 0 = lundi
  const perWeek = days.length;
  // prefix[r] : jours travaillés du lundi à la veille du jour r de la semaine.
  const prefix = [0];
  works.forEach((w, r) => prefix.push(prefix[r] + (w ? 1 : 0)));
  // Le jour 0 (1970-01-01) est un jeudi : le lundi précédent est le jour -3.
  const before = (n: number): number => {
    const m = n + 3;
    const weeks = Math.floor(m / 7);
    return weeks * perWeek + prefix[m - weeks * 7];
  };
  return {
    startIdx(iso) { const n = dayNum(iso); return n === null ? null : before(n); },
    endIdx(iso) { const n = dayNum(iso); return n === null ? null : before(n + 1) - 1; },
    fromIdx(i) {
      const weeks = Math.floor(i / perWeek);
      const rem = i - weeks * perWeek;
      let r = 0;
      while (!(works[r] && prefix[r] === rem)) r++;
      return new Date((weeks * 7 + r - 3) * DAY_MS).toISOString().slice(0, 10);
    }
  };
}

/** Tous les jours travaillés : le calcul en jours calendaires. */
export const ALL_DAYS: WorkCalendar = workCalendar();
