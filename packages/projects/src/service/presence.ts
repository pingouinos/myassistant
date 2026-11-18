/**
 * Qui est sur le projet ouvert en ce moment, et qui l'a modifié depuis le
 * chargement de l'écran. Chaque onglet ouvert envoie un signal (« heartbeat »)
 * toutes les minutes, toutes les cinq en arrière-plan ; tout tient dans le
 * cache du script, sans lecture ni écriture de classeur une fois l'accès vérifié.
 * Une personne disparaît quand son signal expire : un onglet fermé reste
 * affiché au plus 2 min 30 (11 min s'il était en arrière-plan).
 */
import { me, openProject, userNames } from './workspace';
import { changedSince, currentRev } from './revisions';
import { normalizeCode } from '../model/access';

export const PRESENCE_VIEWS = ['kanban', 'list', 'gantt', 'network', 'dashboard', 'timeline'];
const ACTIVE_SECONDS = 150;
const IDLE_SECONDS = 660;
const ACCESS_SECONDS = 600;
const INDEX_SECONDS = 21600;
const MAX_PEOPLE = 60;

export interface PresenceState {
  view?: unknown;
  /** Carte ouverte dans la fiche, ou vide. */
  card?: unknown;
  /** Onglet en arrière-plan depuis `idleMs` millisecondes. */
  idle?: unknown;
  idleMs?: unknown;
  /** Révision du tableau affiché (Board.rev), ou plus récente si le bandeau a été fermé. */
  rev?: unknown;
}

export interface PresentPerson {
  email: string;
  name: string;
  view: string;
  card: string;
  idle: boolean;
  /** Minutes depuis le passage en arrière-plan. */
  idleMinutes: number;
}

export interface Heartbeat {
  /** Les autres personnes sur ce projet, actives d'abord. */
  people: PresentPerson[];
  /** Les autres personnes qui ont modifié le projet depuis `rev`, par nom. */
  changedBy: string[];
  /** Révision actuelle : le client la retient si on ferme le bandeau. */
  rev: number;
}

interface Stored { name: string; view: string; card: string; idle: boolean; idleSince: number }
interface Access { code: string; workbookId: string; name: string }

const presenceKey = (code: string, email: string): string => 'projects:pres:v1:' + code + ':' + email;
const indexKey = (code: string): string => 'projects:presidx:v1:' + code;
const accessKey = (code: string): string => 'projects:presok:v1:' + code;

/** Droit de lecture vérifié par l'ouverture du projet, puis retenu dix minutes pour ce compte. */
function access(codeValue: unknown): Access {
  const userCache = CacheService.getUserCache();
  const key = accessKey(normalizeCode(codeValue));
  try {
    const hit = userCache.get(key);
    if (hit) return JSON.parse(hit) as Access;
  } catch {
    // Relu ci-dessous.
  }
  const p = openProject(codeValue);
  const email = me();
  const user = p.users.find(u => u.email === email);
  const out: Access = { code: p.entry.code, workbookId: p.entry.workbookId, name: (user && user.name) || '' };
  try {
    userCache.put(key, JSON.stringify(out), ACCESS_SECONDS);
  } catch {
    // Revérifié au prochain signal.
  }
  return out;
}

const clean = (v: unknown, max: number): string => String(v === undefined || v === null ? '' : v).trim().slice(0, max);

function parseJson<T>(raw: string | null | undefined): T | null {
  try {
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function heartbeat(codeValue: unknown, stateValue: PresenceState): Heartbeat {
  const a = access(codeValue);
  const email = me();
  const state = stateValue || {};
  const cache = CacheService.getScriptCache();
  const now = Date.now();
  const idle = state.idle === true;
  const view = clean(state.view, 20);
  const own: Stored = {
    name: a.name,
    view: PRESENCE_VIEWS.indexOf(view) >= 0 ? view : 'kanban',
    card: clean(state.card, 64),
    idle,
    idleSince: idle ? now - Math.max(0, Math.min(Number(state.idleMs) || 0, 86400000)) : 0
  };
  cache.put(presenceKey(a.code, email), JSON.stringify(own), idle ? IDLE_SECONDS : ACTIVE_SECONDS);

  // L'index n'est pas sous verrou : une mise à jour perdue n'efface quelqu'un que jusqu'à son prochain signal.
  const index = (parseJson<string[]>(cache.get(indexKey(a.code))) || []).filter(e => typeof e === 'string');
  const others = index.filter(e => e !== email);
  const found = others.length ? cache.getAll(others.map(e => presenceKey(a.code, e))) : {};
  const live = others.filter(e => !!found[presenceKey(a.code, e)]);
  const nextIndex = [email].concat(live).slice(0, MAX_PEOPLE);
  if (index.indexOf(email) < 0 || live.length !== others.length) cache.put(indexKey(a.code), JSON.stringify(nextIndex), INDEX_SECONDS);

  const changers = changedSince(a.workbookId, Number(state.rev) || 0).filter(e => e !== email);
  const names = live.length || changers.length ? userNames() : {};
  const nameOf = (e: string, stored?: string): string => stored || names[e] || e.split('@')[0];
  const people: PresentPerson[] = live.map(e => {
    const s = parseJson<Stored>(found[presenceKey(a.code, e)]) || { name: '', view: '', card: '', idle: false, idleSince: 0 };
    return {
      email: e,
      name: nameOf(e, s.name),
      view: s.view,
      card: s.card,
      idle: !!s.idle,
      idleMinutes: s.idle && s.idleSince ? Math.max(0, Math.round((now - s.idleSince) / 60000)) : 0
    };
  });
  people.sort((x, y) => Number(x.idle) - Number(y.idle) || x.name.localeCompare(y.name));
  return { people, changedBy: changers.map(e => nameOf(e)), rev: currentRev(a.workbookId) };
}
