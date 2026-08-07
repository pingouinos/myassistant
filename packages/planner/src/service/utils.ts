/** Fonctions utilitaires — porté depuis l'ancien Utils.gs, inchangé. */

// Regex construite depuis une chaîne (plutôt qu'un littéral /-/ inline) :
// évite tout souci d'échappement Unicode à l'édition de ce fichier — voir
// la même précaution dans packages/rag/src/extractors/index.ts.
const DIACRITIC_PATTERN = new RegExp('\\p{Diacritic}', 'gu');

export function normalizeKey(str: string): string {
  return String(str || '')
    .normalize('NFD')
    .replace(DIACRITIC_PATTERN, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

export function formatDateForClient(cellValue: unknown): string | null {
  if (!cellValue) return null;
  const tz = Session.getScriptTimeZone();
  if (Object.prototype.toString.call(cellValue) === '[object Date]') {
    const d = cellValue as Date;
    if (isNaN(d.getTime())) return null;
    return Utilities.formatDate(d, tz, 'yyyy-MM-dd');
  }
  const str = String(cellValue).trim();
  if (!str) return null;
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.substring(0, 10);

  const eu = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(str);
  if (eu) {
    const day = parseInt(eu[1], 10);
    const month = parseInt(eu[2], 10);
    const year = parseInt(eu[3], 10);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      const euDate = new Date(year, month - 1, day);
      if (!isNaN(euDate.getTime())) return Utilities.formatDate(euDate, tz, 'yyyy-MM-dd');
    }
  }

  const parsed = new Date(str);
  if (!isNaN(parsed.getTime())) return Utilities.formatDate(parsed, tz, 'yyyy-MM-dd');
  return null;
}

export function formatDateForSheet(isoDateString: string): Date | '' {
  if (!isoDateString) return '';
  const parts = String(isoDateString).split('-');
  if (parts.length !== 3) return '';
  const y = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10);
  const d = parseInt(parts[2], 10);
  if (!y || !m || !d) return '';
  return new Date(y, m - 1, d);
}

export function parseDependencies(cellValue: unknown): string[] {
  const str = String(cellValue || '').trim();
  if (!str) return [];
  return str
    .split(',')
    .map(s => s.trim())
    .filter(s => s !== '');
}

export function joinDependencies(depsArray: string[]): string {
  if (!depsArray || !depsArray.length) return '';
  return depsArray.join(',');
}

export function parseBoolean(cellValue: unknown): boolean {
  if (typeof cellValue === 'boolean') return cellValue;
  const s = String(cellValue || '').trim().toLowerCase();
  return s === 'true' || s === 'x' || s === 'yes' || s === 'oui' || s === '1';
}

export function clamp(num: number, min: number, max: number): number {
  if (isNaN(num)) return min;
  return Math.max(min, Math.min(max, num));
}
