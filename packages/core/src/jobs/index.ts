/**
 * Traitement par lots avec curseur (ARCHITECTURE.md §4.6) — obligatoire
 * pour tout traitement long (règle d'or #12), pour rester sous la limite
 * d'exécution Apps Script (6 min / 30 min en trigger).
 *
 * Le curseur (`job:{name}:cursor`) est un INDEX dans le tableau retourné
 * par `enumerate()` : la position est donc valide tant que l'ordre renvoyé
 * par `enumerate()` reste stable entre deux exécutions (un scan Drive/Gmail
 * doit énumérer dans un ordre déterministe, ex. par ID croissant).
 *
 * Note de conception (T non contraint par la spec) : le suivi des
 * tentatives par item a besoin d'une clé stable entre exécutions. `T`
 * devrait donc être soit une chaîne (ex. un ID Drive/Gmail), soit un objet
 * portant un champ `id` — `keyOf()` retombe sur `JSON.stringify` sinon,
 * ce qui casse la déduplication des tentatives si l'objet n'est pas
 * stable. Préférer des identifiants primitifs en entrée de job plutôt que
 * des objets API vivants.
 */

import { Logger_ } from '../log';

export interface JobHandler<T> {
  name: string;
  enumerate(): T[];
  process(item: T): void;
  batchSize: number;
  maxRuntimeMs: number;
}

export interface JobResult {
  processed: number;
  failed: number;
  remaining: number;
  quarantined: string[];
  durationMs: number;
  /** Map of quarantined item keys to their error messages. */
  quarantineReasons?: Record<string, string>;
  /** Échecs de CE run (clé item → message d'erreur), quarantaine ou pas — pour affichage immédiat dans l'UI. */
  failures?: Record<string, string>;
}

const MAX_ATTEMPTS = 3;

export class JobRunner {
  static run<T>(handler: JobHandler<T>): JobResult {
    const startTime = Date.now();
    const props = PropertiesService.getScriptProperties();
    const cursorKey = `job:${handler.name}:cursor`;
    const attemptsKey = `job:${handler.name}:attempts`;
    const quarantineKey = `job:${handler.name}:quarantine`;
    const quarantineReasonsKey = `job:${handler.name}:quarantine_reasons`;

    const items = handler.enumerate();
    let cursor = Number(props.getProperty(cursorKey) || '0');
    if (cursor >= items.length) cursor = 0; // pass précédent terminé : on repart du début

    const attempts: Record<string, number> = JSON.parse(props.getProperty(attemptsKey) || '{}');
    const quarantineSet = new Set<string>(JSON.parse(props.getProperty(quarantineKey) || '[]'));
    const quarantineReasons: Record<string, string> = JSON.parse(props.getProperty(quarantineReasonsKey) || '{}');

    let processed = 0;
    let failed = 0;
    let index = cursor;
    let batchCount = 0;
    const failures: Record<string, string> = {};

    while (index < items.length && batchCount < handler.batchSize) {
      if (Date.now() - startTime > handler.maxRuntimeMs) break;

      const item = items[index];
      const key = JobRunner.keyOf(item);

      if (quarantineSet.has(key)) {
        index++;
        continue; // en quarantaine : ignoré tant qu'elle n'est pas vidée manuellement (clearQuarantine)
      }

      try {
        handler.process(item);
        processed++;
        delete attempts[key]; // succès : on oublie les tentatives précédentes
      } catch (e) {
        failed++;
        attempts[key] = (attempts[key] || 0) + 1;
        const errorMsg = e instanceof Error ? e.message : String(e);
        failures[key] = errorMsg;
        // Logger_ (et non Logger.log) : bufferisé puis écrit dans la feuille
        // LOGS par le flush du trigger — sans quoi la cause d'un échec
        // n'était visible que dans Stackdriver, jamais côté utilisateur.
        Logger_.warn(`job:${handler.name}`, `item "${key}" failed (attempt ${attempts[key]})`, errorMsg);
        if (attempts[key] > MAX_ATTEMPTS) {
          quarantineSet.add(key);
          quarantineReasons[key] = errorMsg;
          delete attempts[key];
          Logger_.warn(`job:${handler.name}`, `item "${key}" quarantined after ${MAX_ATTEMPTS} failed attempts`, errorMsg);
        }
      }
      batchCount++;
      index++;
    }

    props.setProperty(cursorKey, String(index >= items.length ? 0 : index));
    props.setProperty(attemptsKey, JSON.stringify(attempts));
    props.setProperty(quarantineKey, JSON.stringify(Array.from(quarantineSet)));
    props.setProperty(quarantineReasonsKey, JSON.stringify(quarantineReasons));

    return {
      processed,
      failed,
      remaining: Math.max(items.length - index, 0),
      quarantined: Array.from(quarantineSet),
      durationMs: Date.now() - startTime,
      quarantineReasons,
      failures
    };
  }

  private static keyOf(item: unknown): string {
    if (typeof item === 'string') return item;
    if (item && typeof item === 'object' && 'id' in (item as Record<string, unknown>)) {
      return String((item as Record<string, unknown>).id);
    }
    return JSON.stringify(item);
  }

  /** Vide la quarantaine d'un job — geste manuel après correction du problème sous-jacent, jamais d'auto-résolution silencieuse. */
  static clearQuarantine(jobName: string): void {
    const props = PropertiesService.getScriptProperties();
    props.deleteProperty(`job:${jobName}:quarantine`);
    props.deleteProperty(`job:${jobName}:quarantine_reasons`);
  }

  /** Remet le curseur à zéro (ex: après un changement de périmètre de scan). */
  static resetCursor(jobName: string): void {
    PropertiesService.getScriptProperties().deleteProperty(`job:${jobName}:cursor`);
  }
}
