/**
 * Fine couche au-dessus de CacheService (limite 100 Ko/clé) — porté depuis
 * l'ancien CacheStore.gs. Découpe les grosses valeurs JSON (ex: la liste
 * complète des tâches) en plusieurs morceaux à l'écriture, réassemblés à
 * la lecture. Chaque clé est préfixée par l'ID du projet actif pour isoler
 * les données entre projets (CacheService est partagé par toutes les
 * exécutions du script, tous projets confondus).
 */

import { getActiveSpreadsheetId } from './config';

const CACHE_CHUNK_SIZE = 40000;
export const CACHE_TTL_SECONDS = 21600; // 6h max autorisé par CacheService
export const SCHEMA_CACHE_TTL_SECONDS = 300;

export const CACHE_KEYS = {
  SCHEMA: 'planner_schema_v1',
  TASKS: 'planner_tasks_v1',
  IDROWMAP: 'planner_idrowmap_v1',
  RESOURCES: 'planner_resources_v1',
  MEMBERS: 'planner_members_v1',
  TAGS: 'planner_tags_v1'
};

function namespacedCacheKey(key: string): string {
  const id = getActiveSpreadsheetId();
  return id ? `${key}:${id}` : key;
}

export function cacheSet(key: string, value: unknown, ttlSeconds?: number): void {
  const namespacedKey = namespacedCacheKey(key);
  const cache = CacheService.getScriptCache();
  const json = JSON.stringify(value);
  const chunkCount = Math.ceil(json.length / CACHE_CHUNK_SIZE) || 1;

  const payload: Record<string, string> = {};
  payload[namespacedKey + '__meta'] = String(chunkCount);
  for (let i = 0; i < chunkCount; i++) {
    payload[namespacedKey + '__' + i] = json.substring(i * CACHE_CHUNK_SIZE, (i + 1) * CACHE_CHUNK_SIZE);
  }

  cache.putAll(payload, ttlSeconds || CACHE_TTL_SECONDS);
}

export function cacheGet<T>(key: string): T | null {
  const namespacedKey = namespacedCacheKey(key);
  const cache = CacheService.getScriptCache();
  const metaStr = cache.get(namespacedKey + '__meta');
  if (metaStr === null) return null;

  const chunkCount = parseInt(metaStr, 10);
  const chunkKeys: string[] = [];
  for (let i = 0; i < chunkCount; i++) chunkKeys.push(namespacedKey + '__' + i);

  const parts = cache.getAll(chunkKeys);
  let json = '';
  for (let j = 0; j < chunkCount; j++) {
    const part = parts[namespacedKey + '__' + j];
    if (part === undefined) return null; // un morceau expiré : cache entier invalide plutôt qu'un JSON tronqué
    json += part;
  }

  try {
    return JSON.parse(json) as T;
  } catch {
    return null;
  }
}

export function cacheRemove(key: string): void {
  const namespacedKey = namespacedCacheKey(key);
  const cache = CacheService.getScriptCache();
  const metaStr = cache.get(namespacedKey + '__meta');
  const keysToRemove = [namespacedKey + '__meta'];
  if (metaStr !== null) {
    const chunkCount = parseInt(metaStr, 10);
    for (let i = 0; i < chunkCount; i++) keysToRemove.push(namespacedKey + '__' + i);
  }
  cache.removeAll(keysToRemove);
}

export function clearAllCaches(): void {
  cacheRemove(CACHE_KEYS.SCHEMA);
  cacheRemove(CACHE_KEYS.TASKS);
  cacheRemove(CACHE_KEYS.IDROWMAP);
  cacheRemove(CACHE_KEYS.RESOURCES);
  cacheRemove(CACHE_KEYS.MEMBERS);
  cacheRemove(CACHE_KEYS.TAGS);
}
