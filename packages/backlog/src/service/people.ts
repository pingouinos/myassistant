/**
 * Recherche de personnes pour le champ Owner (« @… ») dans l'annuaire Google
 * Workspace du compte (API People, `searchDirectoryPeople`, scope
 * directory.readonly). Ce que l'annuaire montre dépend des réglages de
 * l'administrateur du domaine ; une erreur est rendue lisible, pas levée.
 */

import { Logger_ } from '@myassistant/core';

export interface DirectoryPerson {
  name: string;
  email: string;
}

export interface DirectorySearch {
  people: DirectoryPerson[];
  /** Vide si la recherche a réussi ; sinon, quoi faire. */
  error: string;
}

const MAX_RESULTS = 10;

interface RawPerson {
  names?: { displayName?: string; metadata?: { primary?: boolean } }[];
  emailAddresses?: { value?: string; metadata?: { primary?: boolean } }[];
}

function primary<T extends { metadata?: { primary?: boolean } }>(items: T[] | undefined): T | undefined {
  return (items || []).find(i => i.metadata && i.metadata.primary) || (items || [])[0];
}

/** Cœur pur : nom affiché + email principal, sans doublon d'email, sans entrée vide. */
export function toDirectoryPeople(raw: RawPerson[] | undefined): DirectoryPerson[] {
  const seen = new Set<string>();
  const people: DirectoryPerson[] = [];
  (raw || []).forEach(p => {
    const email = String(primary(p.emailAddresses)?.value || '').trim();
    const name = String(primary(p.names)?.displayName || '').trim() || email;
    const key = (email || name).toLowerCase();
    if (!name || seen.has(key)) return;
    seen.add(key);
    people.push({ name, email });
  });
  return people.slice(0, MAX_RESULTS);
}

export function directoryErrorHint(message: string): string {
  if (/permission|insufficient|scope|autoris/i.test(message)) {
    return "L'autorisation de lire l'annuaire manque : recopie appsscript.json, puis lance une fonction depuis l'éditeur pour accepter la nouvelle autorisation.";
  }
  if (/has not been used|is disabled|not enabled/i.test(message)) {
    return "L'API People n'est pas activée pour ce projet : ajoute le service People API dans l'éditeur Apps Script. " + message;
  }
  return 'Annuaire illisible : ' + message;
}

export function searchDirectory(query: string): DirectorySearch {
  const q = String(query || '').trim();
  if (q.length < 2) return { people: [], error: '' };
  try {
    const response = People.People!.searchDirectoryPeople({
      query: q,
      readMask: 'names,emailAddresses',
      sources: ['DIRECTORY_SOURCE_TYPE_DOMAIN_PROFILE', 'DIRECTORY_SOURCE_TYPE_DOMAIN_CONTACT'],
      pageSize: MAX_RESULTS
    });
    return { people: toDirectoryPeople(response.people as RawPerson[] | undefined), error: '' };
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    Logger_.warn('backlog.people', 'Annuaire illisible', message);
    return { people: [], error: directoryErrorHint(message) };
  }
}

/** Utilisateur connecté, pour la pastille de l'en-tête. */
export interface CurrentUser {
  email: string;
  name: string;
  /** Vide si l'annuaire n'a pas de vraie photo : le client affiche alors les initiales. */
  photoUrl: string;
}

interface RawPersonWithPhoto extends RawPerson {
  photos?: { url?: string; default?: boolean; metadata?: { primary?: boolean } }[];
}

/** Cœur pur : la fiche dont l'email est celui de l'utilisateur ; une photo générique ne compte pas. */
export function toCurrentUser(email: string, raw: RawPersonWithPhoto[] | undefined): CurrentUser {
  const wanted = String(email || '').trim().toLowerCase();
  const person = (raw || []).find(p => (p.emailAddresses || []).some(e => String(e.value || '').trim().toLowerCase() === wanted));
  const name = String(primary(person?.names)?.displayName || '').trim() || wanted;
  const photo = primary(person?.photos);
  return { email: wanted, name, photoUrl: photo && !photo.default ? String(photo.url || '') : '' };
}

const CURRENT_USER_CACHE_SECONDS = 6 * 60 * 60;

/**
 * Nom et photo de l'utilisateur connecté, lus dans l'annuaire du domaine
 * (cache par utilisateur, 6 h). Sans email visible (compte hors du domaine du
 * déployeur), renvoie une fiche vide ; sans annuaire, seulement l'email.
 */
export function currentUser(): CurrentUser {
  const email = String(Session.getActiveUser().getEmail() || '').trim().toLowerCase();
  if (!email) return { email: '', name: '', photoUrl: '' };
  const cache = CacheService.getUserCache();
  const key = 'currentUser:' + email;
  const cached = cache ? cache.get(key) : null;
  if (cached) return JSON.parse(cached) as CurrentUser;
  let user: CurrentUser = { email, name: email, photoUrl: '' };
  try {
    const response = People.People!.searchDirectoryPeople({
      query: email,
      readMask: 'names,emailAddresses,photos',
      sources: ['DIRECTORY_SOURCE_TYPE_DOMAIN_PROFILE'],
      pageSize: 5
    });
    user = toCurrentUser(email, response.people as RawPersonWithPhoto[] | undefined);
  } catch (e) {
    Logger_.warn('backlog.people', 'Photo de l\'utilisateur illisible', e instanceof Error ? e.message : String(e));
  }
  if (cache) cache.put(key, JSON.stringify(user), CURRENT_USER_CACHE_SECONDS);
  return user;
}
