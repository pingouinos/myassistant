/**
 * Dépendances entre tâches, à la manière de MS Project : quatre types de lien
 * et un décalage en jours (positif = délai, négatif = avance).
 *
 * Stockées dans la colonne `dependencies`, un jeton par précédente :
 * « T-1 » (fin → début sans décalage, la forme d'origine, toujours lue),
 * « T-1:SS », « T-1:FS+2 », « T-1:FF-1 ». Un seul lien par précédente.
 */

export type LinkType = 'FS' | 'SS' | 'FF' | 'SF';

export const LINK_TYPES: LinkType[] = ['FS', 'SS', 'FF', 'SF'];

export interface Dep {
  id: string;
  type: LinkType;
  /** Jours calendaires ; négatif = la suivante peut empiéter. */
  lag: number;
}

const TOKEN = /^(.+?)(?::(FS|SS|FF|SF)([+-]\d+)?)?$/;

export function parseDep(token: unknown): Dep | null {
  const text = String(token ?? '').trim();
  const m = TOKEN.exec(text);
  if (!m || !m[1].trim()) return null;
  return { id: m[1].trim(), type: (m[2] as LinkType) || 'FS', lag: m[3] ? parseInt(m[3], 10) : 0 };
}

export function formatDep(d: Dep): string {
  const lag = Math.round(Number(d.lag) || 0);
  if (d.type === 'FS' && !lag) return d.id;
  return d.id + ':' + d.type + (lag ? (lag > 0 ? '+' : '') + lag : '');
}

/** Jetons valides, sans doublon de précédente ni lien vers soi ; le premier l'emporte. */
export function parseDeps(tokens: unknown[] | undefined, selfId = ''): Dep[] {
  const seen = new Set<string>();
  const out: Dep[] = [];
  (tokens || []).forEach(t => {
    const d = parseDep(t);
    if (!d || d.id === selfId || seen.has(d.id)) return;
    seen.add(d.id);
    out.push(d);
  });
  return out;
}

export function normalizeDeps(tokens: unknown[] | undefined, selfId = ''): string[] {
  return parseDeps(tokens, selfId).map(formatDep);
}

export function depIds(tokens: unknown[] | undefined): string[] {
  return parseDeps(tokens).map(d => d.id);
}

/**
 * Vrai si `a` est un ancêtre ou un descendant de `b` : comme dans MS Project,
 * une tâche ne se lie pas à sa propre tâche récapitulative ni à ses sous-tâches.
 */
export function isRelative(tasks: Array<{ id: string; parentId?: string }>, a: string, b: string): boolean {
  const parent = new Map(tasks.map(t => [t.id, String(t.parentId || '')]));
  const isAncestor = (anc: string, of: string): boolean => {
    let cur = parent.get(of) || '';
    for (let i = 0; cur && i < 20; i++, cur = parent.get(cur) || '') if (cur === anc) return true;
    return false;
  };
  return isAncestor(a, b) || isAncestor(b, a);
}
