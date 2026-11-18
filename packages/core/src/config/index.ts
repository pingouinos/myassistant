/**
 * Accesseur typé aux ScriptProperties. Zéro identifiant en dur dans le code :
 * tout passe par ici (DECISIONS.md D-009).
 *
 * `getConfig()` ne lève jamais d'erreur par elle-même : elle retourne ce qui
 * est configuré, chaîne vide sinon. Celui qui a besoin d'un champ le valide à
 * l'usage.
 *
 * Un seul jeu de propriétés par projet Apps Script (D-021) : l'isolation
 * test/prod vient de ce que les deux déploiements sont deux projets distincts,
 * sur deux comptes Google distincts (D-011). Les anciennes clés `DEV_*`
 * restent lues en repli tant qu'aucune clé sans préfixe n'existe.
 */

export interface AppConfig {
  /** Classeur central `MyAssistant_Data` : utilisateurs et registre des projets (D-030). */
  dataSpreadsheetId: string;
}

let cached: AppConfig | null = null;

/** Clé sans préfixe d'abord, puis l'ancienne clé `DEV_*` (projets de test d'avant D-021). */
function readProperty_(props: GoogleAppsScript.Properties.Properties, bareKey: string): string | null {
  const value = props.getProperty(bareKey);
  return value !== null ? value : props.getProperty(`DEV_${bareKey}`);
}

export function getConfig(forceRefresh = false): AppConfig {
  if (cached && !forceRefresh) return cached;
  const props = PropertiesService.getScriptProperties();
  cached = { dataSpreadsheetId: readProperty_(props, 'DATA_SPREADSHEET_ID') || '' };
  return cached;
}

/** À appeler après toute modification manuelle des ScriptProperties dans l'éditeur, ou après setConfigValue. */
export function invalidateConfigCache(): void {
  cached = null;
}

/** Écrit une propriété de script (toujours sans préfixe), puis invalide le cache. */
export function setConfigValue(bareKey: string, value: string): void {
  PropertiesService.getScriptProperties().setProperty(bareKey, value);
  invalidateConfigCache();
}
