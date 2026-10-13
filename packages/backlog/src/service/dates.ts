// Échéance des actions au format AAAA-MM-JJ, quelle que soit la façon dont le
// Sheet la rend : une cellule date arrive en texte long (« Tue Oct 27 2026
// 00:00:00 GMT+0100 (…) »), une saisie à la main en JJ/MM/AAAA. On lit le jour
// affiché tel quel, sans conversion de fuseau (minuit à Paris = la veille en UTC).

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

const pad = (n: number) => String(n).padStart(2, '0');

function isoDate(year: number, month: number, day: number): string {
  const d = new Date(Date.UTC(year, month - 1, day));
  if (d.getUTCFullYear() !== year || d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) return '';
  return `${year}-${pad(month)}-${pad(day)}`;
}

/** Texte de cellule → `AAAA-MM-JJ` ; une valeur non reconnue est rendue telle quelle. */
export function normalizeDueDate(value: unknown): string {
  const text = String(value ?? '').trim();
  if (!text) return '';
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(text);
  if (m) return isoDate(+m[1], +m[2], +m[3]) || text;
  m = /^(\d{1,2})[/.](\d{1,2})[/.](\d{4})$/.exec(text);
  if (m) return isoDate(+m[3], +m[2], +m[1]) || text;
  m = /^[A-Za-z]{3} ([A-Za-z]{3}) (\d{1,2}) (\d{4})/.exec(text);
  if (m) {
    const month = MONTHS.indexOf(m[1].toLowerCase()) + 1;
    if (month) return isoDate(+m[3], month, +m[2]) || text;
  }
  return text;
}
