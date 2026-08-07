/**
 * Accesseur typé aux ScriptProperties (ARCHITECTURE.md §4.1). Zéro
 * identifiant en dur dans le code : tout passe par ici (règle d'or #1).
 *
 * `ScriptProperties` étant cloisonnées par projet Apps Script (§4.4), CE
 * fichier tourne dans les trois modules mais chacun ne renseigne que les
 * clés qui le concernent — `getConfig()` ne lève que sur les clés
 * réellement requises pour fonctionner (voir REQUIRED_KEYS), pas sur les
 * trois `*_SPREADSHEET_ID` à la fois.
 *
 * Jeu de propriétés `dev` distinct **obligatoire** : en environnement
 * `dev`, seules les clés préfixées `DEV_` sont lues, sans repli silencieux
 * sur les clés de prod — un module en `dev` sans sa propre configuration
 * doit échouer bruyamment, pas écrire dans le classeur de production par
 * accident.
 */

import { ConfigError } from '../errors';

export interface AppConfig {
  referentielSpreadsheetId: string;
  ragSpreadsheetId: string;
  backlogSpreadsheetId: string;
  plannerSpreadsheetId: string;
  markdownFolderId: string;
  contentFolderId: string;
  scanFolderIds: string[];
  /**
   * Un des `scanFolderIds`, désigné comme LE dossier des notes de réunion
   * (§4.1 : "le dossier des notes doit être un dossier explicite de
   * scanFolderIds" ; §5.1 : le raccourci de série y est déposé). Absent de
   * la liste du §4.1 mais nécessaire pour que la découverte sache assigner
   * `typeCode = NOTE_REUNION` sans deviner sur le nom du fichier — voir
   * discovery/index.ts. Optionnel : vide, aucun fichier n'est reconnu
   * comme note de réunion (backlog n'aura simplement rien à lire).
   */
  meetingNotesFolderId: string;
  mailWindowDays: number;
  mailPermanentLabel: string;
  mailLabelPrefix: string;
  /**
   * Liste blanche d'expéditeurs/domaines Gmail (§5.2.2 : "jamais de liste
   * noire"). Absente de la liste de clés du §4.1 mais nécessaire à ce
   * garde-fou — ajoutée ici plutôt qu'inventée ailleurs (voir §8,
   * "signaler une contrainte sous-estimée"). Un domaine s'écrit
   * `@entreprise.com`, un expéditeur précis `nom@entreprise.com`.
   */
  mailSenderWhitelist: string[];
  notifyEmail: string;
  environment: 'dev' | 'prod';
}

/** Clés obligatoires pour TOUT module (le référentiel est toujours lu, même par planner). */
const REQUIRED_KEYS = ['REFERENTIEL_SPREADSHEET_ID', 'NOTIFY_EMAIL'] as const;

let cached: AppConfig | null = null;

export function getConfig(forceRefresh = false): AppConfig {
  if (cached && !forceRefresh) return cached;

  const props = PropertiesService.getScriptProperties();
  const environment = (props.getProperty('ENVIRONMENT') || 'prod').trim() as 'dev' | 'prod';
  const prefix = environment === 'dev' ? 'DEV_' : '';

  const get = (key: string): string | null => props.getProperty(prefix + key);

  const missing = REQUIRED_KEYS.filter(k => !get(k));
  if (missing.length > 0) {
    throw new ConfigError(
      `Propriétés de script manquantes (environnement "${environment}") : ` +
      missing.map(k => prefix + k).join(', ') +
      `. Voir scripts/print-properties.mjs pour générer le bloc à saisir dans ce projet.`
    );
  }

  cached = {
    referentielSpreadsheetId: get('REFERENTIEL_SPREADSHEET_ID')!,
    ragSpreadsheetId: get('RAG_SPREADSHEET_ID') || '',
    backlogSpreadsheetId: get('BACKLOG_SPREADSHEET_ID') || '',
    plannerSpreadsheetId: get('PLANNER_SPREADSHEET_ID') || '',
    markdownFolderId: get('MARKDOWN_FOLDER_ID') || '',
    contentFolderId: get('CONTENT_FOLDER_ID') || '',
    scanFolderIds: (get('SCAN_FOLDER_IDS') || '').split(',').map(s => s.trim()).filter(Boolean),
    meetingNotesFolderId: get('MEETING_NOTES_FOLDER_ID') || '',
    mailWindowDays: Number(get('MAIL_WINDOW_DAYS')) || 120,
    mailPermanentLabel: get('MAIL_PERMANENT_LABEL') || 'PLM/Permanent',
    mailLabelPrefix: get('MAIL_LABEL_PREFIX') || 'PLM/',
    mailSenderWhitelist: (get('MAIL_SENDER_WHITELIST') || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean),
    notifyEmail: get('NOTIFY_EMAIL')!,
    environment
  };
  return cached;
}

/** À appeler après toute modification manuelle des ScriptProperties dans l'éditeur. */
export function invalidateConfigCache(): void {
  cached = null;
}
