/**
 * CacheStore.gs
 * -----------------------------------------------------------------------
 * Fine couche au-dessus de CacheService qui permet de stocker des objets
 * JSON de taille arbitraire (CacheService limite chaque valeur à 100 Ko).
 * Les gros objets (ex: la liste complète des tâches) sont découpés en
 * plusieurs morceaux ("chunks") lors de l'écriture, puis réassemblés à
 * la lecture.
 *
 * C'est le cœur de la stratégie de performance de l'application : toute
 * lecture depuis la Google Sheet passe par ce cache pour éviter de
 * refaire des appels SpreadsheetApp coûteux (et lents) à chaque requête
 * du front-end.
 *
 * CacheService est partagé par TOUTES les exécutions du script, tous
 * projets/utilisateurs confondus (voir ProjectConfig.gs) : chaque clé est
 * donc automatiquement préfixée par l'ID de la feuille active, pour que
 * les données d'un projet ne puissent jamais "fuiter" vers un autre.
 * -----------------------------------------------------------------------
 */

/** Préfixe une clé de cache avec l'ID du projet actif pour isoler les données entre projets. */
function namespacedCacheKey_(key) {
  var id = getActiveSpreadsheetId_();
  return id ? (key + ':' + id) : key;
}

/**
 * Écrit un objet dans le cache de script, en le découpant si nécessaire.
 * @param {string} key Clé logique (sans suffixe).
 * @param {*} value Valeur sérialisable en JSON.
 * @param {number=} ttlSeconds Durée de vie en secondes (défaut: CACHE_TTL_SECONDS).
 */
function cacheSet_(key, value, ttlSeconds) {
  key = namespacedCacheKey_(key);
  var cache = CacheService.getScriptCache();
  var json = JSON.stringify(value);
  var chunkCount = Math.ceil(json.length / CACHE_CHUNK_SIZE) || 1;

  var payload = {};
  payload[key + '__meta'] = String(chunkCount);
  for (var i = 0; i < chunkCount; i++) {
    payload[key + '__' + i] = json.substring(i * CACHE_CHUNK_SIZE, (i + 1) * CACHE_CHUNK_SIZE);
  }

  cache.putAll(payload, ttlSeconds || CACHE_TTL_SECONDS);
}

/**
 * Relit un objet préalablement stocké avec cacheSet_.
 * @return {*} La valeur désérialisée, ou null si absente/expirée/corrompue.
 */
function cacheGet_(key) {
  key = namespacedCacheKey_(key);
  var cache = CacheService.getScriptCache();
  var metaStr = cache.get(key + '__meta');
  if (metaStr === null) return null;

  var chunkCount = parseInt(metaStr, 10);
  var chunkKeys = [];
  for (var i = 0; i < chunkCount; i++) chunkKeys.push(key + '__' + i);

  var parts = cache.getAll(chunkKeys);
  var json = '';
  for (var j = 0; j < chunkCount; j++) {
    var part = parts[key + '__' + j];
    // Si un seul morceau a expiré entre-temps, on considère le cache
    // entier comme invalide plutôt que de retourner un JSON tronqué.
    if (part === undefined) return null;
    json += part;
  }

  try {
    return JSON.parse(json);
  } catch (e) {
    return null;
  }
}

/** Supprime une entrée (et tous ses morceaux) du cache. */
function cacheRemove_(key) {
  key = namespacedCacheKey_(key);
  var cache = CacheService.getScriptCache();
  var metaStr = cache.get(key + '__meta');
  var keysToRemove = [key + '__meta'];
  if (metaStr !== null) {
    var chunkCount = parseInt(metaStr, 10);
    for (var i = 0; i < chunkCount; i++) keysToRemove.push(key + '__' + i);
  }
  cache.removeAll(keysToRemove);
}
