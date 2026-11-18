/**
 * Observateurs d'une carte : prévenus par e-mail quand elle passe à Done.
 * Cœur pur : qui prévenir, et de quelles cartes, pour un même geste.
 */

import { OwnerPerson, cleanOwners } from '../shared/owners';

export interface WatchedCard {
  id: string;
  watchers: OwnerPerson[] | null;
}

export interface WatcherMail {
  person: OwnerPerson;
  /** Cartes terminées que suit cette personne, dans l'ordre reçu. */
  taskIds: string[];
}

/**
 * Un e-mail par observateur, quel que soit le nombre de cartes terminées
 * d'un même geste (une carte et ses sous-tâches, une sélection de la Liste,
 * une synchro) : c'est ce qui évite le bruit. Seuls les observateurs avec
 * une adresse sont prévenus, jamais la personne qui termine les cartes.
 */
export function watcherMails(closed: WatchedCard[], closer: string): WatcherMail[] {
  const key = (e: string) => String(e || '').trim().toLowerCase();
  const self = key(closer);
  const byEmail = new Map<string, WatcherMail>();
  closed.forEach(card => cleanOwners(card.watchers || []).forEach(person => {
    const e = key(person.email);
    if (!e || e === self) return;
    const mail = byEmail.get(e) || { person: { name: person.name, email: person.email.trim() }, taskIds: [] };
    if (mail.taskIds.indexOf(card.id) < 0) mail.taskIds.push(card.id);
    byEmail.set(e, mail);
  }));
  return Array.from(byEmail.values());
}
