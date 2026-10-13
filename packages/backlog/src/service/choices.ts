// Valeurs proposées pour Fréquence et Nature, stockées en anglais dans le Sheet.
// Les anciennes saisies (souvent en français : « Hebdo », « Réunion »…) sont
// ramenées à la valeur anglaise ; une valeur inconnue est conservée telle quelle.
// Nature accepte plusieurs valeurs, séparées par des virgules (« Email, Meeting »).

export type ChoiceField = 'frequency' | 'type';

export const CHOICE_VALUES: Record<ChoiceField, string[]> = {
  frequency: ['One-off', 'Daily', 'Weekly', 'Monthly', 'Recurring'],
  type: ['Email', 'Meeting', 'Presentation', 'Files update']
};

const SYNONYMS: Record<ChoiceField, Record<string, string[]>> = {
  frequency: {
    'One-off': ['one off', 'once', 'ponctuelle', 'ponctuel', 'unique'],
    Daily: ['quotidienne', 'quotidien', 'journaliere', 'journalier'],
    Weekly: ['hebdo', 'hebdomadaire'],
    Monthly: ['mensuelle', 'mensuel'],
    Recurring: ['recurrente', 'recurrent']
  },
  type: {
    Email: ['e-mail', 'mail', 'courriel'],
    Meeting: ['reunion', 'point'],
    Presentation: ['pres', 'slides'],
    'Files update': ['file update', 'files', 'mise a jour fichiers', 'mise a jour des fichiers']
  }
};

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
  if (field !== 'type') return normalizeOne(field, text);
  const seen = new Set<string>();
  return text.split(',').map(v => normalizeOne(field, v)).filter(v => {
    const key = v.toLowerCase();
    if (!v || seen.has(key)) return false;
    seen.add(key);
    return true;
  }).join(', ');
}
