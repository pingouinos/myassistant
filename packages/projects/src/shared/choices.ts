// Valeurs proposées pour Fréquence et Nature, stockées en anglais dans le Sheet.
// Les anciennes saisies (souvent en français : « Hebdo », « Réunion »…) sont
// ramenées à la valeur anglaise ; une valeur inconnue est conservée telle quelle.
// Nature accepte plusieurs valeurs, séparées par des virgules (« Email, Meeting »).
// Priorité : échelle P0 (critique) à P3 (basse) ; High/Medium/Low sont ramenés à P1/P2/P3.

export type ChoiceField = 'frequency' | 'type' | 'priority';

export const CHOICE_VALUES: Record<ChoiceField, string[]> = {
  frequency: ['One-off', 'Daily', 'Weekly', 'Monthly'],
  type: ['Email', 'Meeting', 'Presentation', 'Files update'],
  priority: ['P0', 'P1', 'P2', 'P3']
};

export const DEFAULT_PRIORITY = 'P2';

const SYNONYMS: Record<ChoiceField, Record<string, string[]>> = {
  frequency: {
    'One-off': ['one off', 'once', 'ponctuelle', 'ponctuel', 'unique'],
    Daily: ['quotidienne', 'quotidien', 'journaliere', 'journalier'],
    Weekly: ['hebdo', 'hebdomadaire'],
    Monthly: ['mensuelle', 'mensuel']
  },
  type: {
    Email: ['e-mail', 'mail', 'courriel'],
    Meeting: ['reunion', 'point'],
    Presentation: ['pres', 'slides'],
    'Files update': ['file update', 'files', 'mise a jour fichiers', 'mise a jour des fichiers']
  },
  priority: {
    P0: ['critical', 'critique', 'urgent', 'urgente', 'bloquant', 'blocker'],
    P1: ['high', 'haute', 'elevee', 'eleve', 'important'],
    P2: ['medium', 'moyenne', 'moyen', 'normal', 'normale'],
    P3: ['low', 'basse', 'bas', 'faible']
  }
};

// Anciennes valeurs qui désignaient une provenance, pas une action à faire : retirées de Nature.
const NOT_A_TYPE = ['google tasks'];

// Ancienne fréquence « Recurring », sans rythme donc sans occurrence suivante possible : retirée (vidée).
const DROPPED_FREQUENCIES = ['recurring', 'recurrente', 'recurrent'];

const fold = (value: string) => value.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

function normalizeOne(field: ChoiceField, value: string): string {
  const text = value.trim();
  if (!text) return '';
  const key = fold(text);
  for (const canonical of CHOICE_VALUES[field]) {
    if (fold(canonical) === key || SYNONYMS[field][canonical].includes(key)) return canonical;
  }
  return text;
}

/** Fréquence : une valeur. Nature : plusieurs, sans doublon, dans l'ordre saisi. */
export function normalizeChoice(field: ChoiceField, value: string | undefined | null): string {
  const text = String(value || '');
  if (field === 'frequency' && DROPPED_FREQUENCIES.includes(fold(text))) return '';
  if (field !== 'type') return normalizeOne(field, text);
  const seen = new Set<string>();
  return text.split(',').map(v => normalizeOne(field, v)).filter(v => {
    const key = v.toLowerCase();
    if (!v || seen.has(key) || NOT_A_TYPE.includes(key)) return false;
    seen.add(key);
    return true;
  }).join(', ');
}
