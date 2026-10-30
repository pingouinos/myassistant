/**
 * Ce que l'Activité dit des glissements (onglet « Glissements » du Gantt,
 * comparé à une version) : par tâche, entre le figeage de la Base et la Cible,
 * le nombre de reports d'échéance, les jours passés « Bloqué » ou « En
 * attente », et le dernier commentaire. Cœur pur : ni Sheet ni Apps Script ici.
 */

import { ActivityItem } from './activity';

export interface SlipFacts {
  /** Changements de fin ou d'échéance vers plus tard, recalages par les liens compris. */
  postponed: number;
  /** Jours calendaires. */
  blockedDays: number;
  waitingDays: number;
  lastComment: { at: string; by: string; text: string } | null;
}

const DAY = 86400000;

function time(iso: string): number | null {
  const t = Date.parse(iso || '');
  return isNaN(t) ? null : t;
}

/**
 * `since` et `until` : instants ISO (`until` vide = maintenant, `now`). Les
 * changements de statut antérieurs à `since` donnent le statut de départ.
 */
export function slipFacts(items: ActivityItem[], since: string, until: string, now: string): Record<string, SlipFacts> {
  const from = time(since);
  const to = time(until) ?? time(now) ?? Date.now();
  const byTask: Record<string, ActivityItem[]> = {};
  items.forEach(it => { (byTask[it.taskId] = byTask[it.taskId] || []).push(it); });
  const out: Record<string, SlipFacts> = {};
  Object.keys(byTask).forEach(id => {
    const list = byTask[id].map((it, i) => ({ it, i, t: time(it.at) }))
      .filter(x => x.t !== null)
      .sort((a, b) => (a.t as number) - (b.t as number) || a.i - b.i);
    const inWindow = (t: number) => (from === null || t >= from) && t <= to;
    let postponed = 0;
    let lastComment: SlipFacts['lastComment'] = null;
    const stretches: Record<string, number> = { Blocked: 0, Waiting: 0 };
    // Statut en cours au début de la fenêtre : le dernier connu avant, sinon le « avant » du premier changement.
    let state = '';
    let mark = from === null ? null : from;
    list.forEach(({ it, t }) => {
      const at = t as number;
      if (it.kind === 'comment') {
        if (inWindow(at) && it.text) lastComment = { at: it.at, by: it.by, text: it.text };
        return;
      }
      if ((it.field === 'end' || it.field === 'due') && inWindow(at) && it.before && it.after && it.after > it.before) postponed++;
      if (it.field !== 'state') return;
      if (at > to) return;
      if (from !== null && at < from) { state = it.after; return; }
      if (mark === null) mark = at;
      if (!state) state = it.before;
      if (state in stretches) stretches[state] += at - mark;
      state = it.after;
      mark = at;
    });
    if (mark !== null && state in stretches) stretches[state] += Math.max(0, to - mark);
    const days = (ms: number) => Math.round(ms / DAY);
    out[id] = { postponed, blockedDays: days(stretches.Blocked), waitingDays: days(stretches.Waiting), lastComment };
  });
  return out;
}
