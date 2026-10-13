// Valeurs proposées pour Fréquence et Nature, stockées en anglais dans le Sheet.
// Les anciennes saisies (souvent en français : « Hebdo », « Technique »…) sont
// ramenées à la valeur anglaise ; une valeur inconnue est conservée telle quelle.

export type ChoiceField = 'frequency' | 'type';

export const CHOICE_VALUES: Record<ChoiceField, string[]> = {
  frequency: ['One-off', 'Daily', 'Weekly', 'Monthly', 'Recurring'],
  type: ['Technical', 'Functional', 'Governance', 'Organization', 'Risk']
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
    Technical: ['technique', 'tech'],
    Functional: ['fonctionnelle', 'fonctionnel'],
    Governance: ['gouvernance'],
    Organization: ['organisation', 'organisationnelle', 'orga'],
    Risk: ['risque']
  }
};

const fold = (value: string) => value.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export function normalizeChoice(field: ChoiceField, value: string | undefined | null): string {
  const text = String(value || '').trim();
  if (!text) return '';
  const key = fold(text);
  for (const canonical of CHOICE_VALUES[field]) {
    if (fold(canonical) === key || SYNONYMS[field][canonical].includes(key)) return canonical;
  }
  return text;
}
