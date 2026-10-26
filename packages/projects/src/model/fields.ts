/**
 * Champs personnalisés d'un projet, à la manière de ClickUp. Leur définition
 * vit dans l'onglet `Fields` du classeur projet (un champ par ligne, dans
 * l'ordre d'affichage), gérée par les admins du projet. Les valeurs vont dans
 * une seule colonne JSON de Tasks (`customFields`, { id du champ: valeur }) :
 * ajouter, renommer ou retirer un champ ne change pas les colonnes de Tasks,
 * et un champ retiré garde ses valeurs dans le Sheet, simplement plus lues.
 */

import { normalizeDueDate } from '../shared/dates';

export const FIELD_TYPES = ['text', 'number', 'date', 'select', 'checkbox'] as const;
export type FieldType = (typeof FIELD_TYPES)[number];

export interface FieldDef {
  id: string;
  name: string;
  type: FieldType;
  /** Valeurs d'une liste (`select`), dans l'ordre proposé ; vide pour les autres types. */
  options: string[];
  /** Montré en pastille sur la carte du Kanban quand il a une valeur. */
  onCard: boolean;
}

export type FieldValue = string | number | boolean;
export type FieldValues = Record<string, FieldValue>;

export interface FieldInput {
  id?: string;
  name: string;
  type?: string;
  options?: string[] | string;
  onCard?: boolean;
}

/** Séparateur des valeurs d'une liste dans la cellule `Options` (lisible dans le Sheet). */
const OPTION_SEPARATOR = ', ';

const truthy = (v: unknown): boolean => v === true || /^(true|yes|oui|1|x)$/i.test(String(v === undefined || v === null ? '' : v).trim());

export function parseOptions(value: unknown): string[] {
  const list = Array.isArray(value) ? value : String(value === undefined || value === null ? '' : value).split(/[,\n]/);
  const seen = new Set<string>();
  return list.map(o => String(o).trim()).filter(o => {
    if (!o || seen.has(o.toLowerCase())) return false;
    seen.add(o.toLowerCase());
    return true;
  });
}

/** Lignes de l'onglet Fields (sans l'en-tête) → définitions ; une ligne sans ID ou au type inconnu est ignorée. */
export function parseFields(rows: unknown[][]): FieldDef[] {
  return rows
    .map(r => ({ id: String(r[0] || '').trim(), name: String(r[1] || '').trim(), type: String(r[2] || '').trim().toLowerCase(), options: r[3], onCard: r[4] }))
    .filter(r => r.id && r.name && (FIELD_TYPES as readonly string[]).indexOf(r.type) >= 0)
    .map(r => ({ id: r.id, name: r.name, type: r.type as FieldType, options: r.type === 'select' ? parseOptions(r.options) : [], onCard: truthy(r.onCard) }));
}

export function fieldRow(f: FieldDef): unknown[] {
  return [f.id, f.name, f.type, f.options.join(OPTION_SEPARATOR), f.onCard];
}

/**
 * Ajoute ou modifie un champ. Le type ne change plus une fois le champ créé :
 * les valeurs déjà saisies ne voudraient plus rien dire.
 */
export function upsertField(fields: FieldDef[], input: FieldInput, newId: () => string): FieldDef[] {
  const name = String(input.name || '').trim();
  if (!name) throw new Error('Donne un nom au champ.');
  const i = input.id ? fields.findIndex(f => f.id === input.id) : -1;
  if (input.id && i < 0) throw new Error('Champ introuvable.');
  if (fields.some((f, j) => j !== i && f.name.toLowerCase() === name.toLowerCase())) throw new Error(`Le champ « ${name} » existe déjà.`);
  const current = i >= 0 ? fields[i] : null;
  const type = current ? current.type : String(input.type || '').trim().toLowerCase();
  if ((FIELD_TYPES as readonly string[]).indexOf(type) < 0) throw new Error('Type de champ inconnu.');
  if (current && input.type !== undefined && String(input.type).trim().toLowerCase() !== current.type) {
    throw new Error('Le type d\'un champ ne change pas une fois créé : crée plutôt un autre champ.');
  }
  const options = type === 'select'
    ? parseOptions(input.options !== undefined ? input.options : current ? current.options : [])
    : [];
  if (type === 'select' && !options.length) throw new Error('Une liste a besoin d\'au moins une valeur.');
  const value: FieldDef = {
    id: current ? current.id : newId(),
    name,
    type: type as FieldType,
    options,
    onCard: input.onCard !== undefined ? !!input.onCard : current ? current.onCard : false
  };
  const next = fields.slice();
  if (current) next[i] = value;
  else next.push(value);
  return next;
}

/** Déplace un champ d'un cran (ordre d'affichage dans la fiche, la carte et les filtres). */
export function moveField(fields: FieldDef[], id: string, delta: number): FieldDef[] {
  const i = fields.findIndex(f => f.id === id);
  const j = i + (delta < 0 ? -1 : 1);
  if (i < 0 || j < 0 || j >= fields.length) return fields;
  const next = fields.slice();
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

/**
 * Valeur saisie → valeur stockée, ou `null` pour « vide » (la clé disparaît).
 * Une valeur impossible (nombre illisible, choix absent de la liste) est refusée.
 */
export function normalizeFieldValue(f: FieldDef, raw: unknown): FieldValue | null {
  if (f.type === 'checkbox') return truthy(raw) ? true : null;
  const text = String(raw === undefined || raw === null ? '' : raw).trim();
  if (!text) return null;
  if (f.type === 'number') {
    const n = Number(text.replace(/\s/g, '').replace(',', '.'));
    if (!isFinite(n)) throw new Error(`« ${f.name} » attend un nombre.`);
    return n;
  }
  if (f.type === 'date') {
    const d = normalizeDueDate(text);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) throw new Error(`« ${f.name} » attend une date.`);
    return d;
  }
  if (f.type === 'select') {
    const hit = f.options.find(o => o.toLowerCase() === text.toLowerCase());
    if (!hit) throw new Error(`« ${text} » n'est pas une valeur de « ${f.name} ».`);
    return hit;
  }
  return text;
}

/** Valeurs lues d'une tâche, gardées seulement si leur forme est un objet. */
export function readValues(raw: unknown): FieldValues {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  return { ...(raw as FieldValues) };
}

/**
 * Applique une saisie ({ id du champ: valeur }) aux valeurs d'une tâche. Seuls
 * les champs définis et présents dans la saisie changent ; les valeurs d'un
 * champ retiré restent telles quelles, comme une valeur de liste inchangée
 * que l'admin a retirée de la liste depuis.
 */
export function mergeValues(fields: FieldDef[], before: FieldValues, input: Record<string, unknown>): FieldValues {
  const out = readValues(before);
  Object.keys(input || {}).forEach(id => {
    const f = fields.find(x => x.id === id);
    if (!f) return;
    // Valeur inchangée : gardée telle quelle, même si elle a quitté la liste depuis.
    if (out[id] !== undefined && String(out[id]) === String(input[id] === undefined || input[id] === null ? '' : input[id]).trim()) return;
    const v = normalizeFieldValue(f, input[id]);
    if (v === null) delete out[id];
    else out[id] = v;
  });
  return out;
}

/** Valeur lisible pour l'Activité (« oui » pour une case cochée). */
export function displayValue(v: FieldValue | undefined): string {
  if (v === undefined || v === null) return '';
  if (typeof v === 'boolean') return v ? 'oui' : '';
  return String(v);
}

/** Changements de valeurs à tracer dans l'Activité, nommés « cf:<nom du champ> ». */
export function valueChanges(fields: FieldDef[], before: FieldValues, after: FieldValues): Array<{ field: string; before: string; after: string }> {
  return fields
    .map(f => ({ field: 'cf:' + f.name, before: displayValue(before[f.id]), after: displayValue(after[f.id]) }))
    .filter(c => c.before !== c.after);
}
