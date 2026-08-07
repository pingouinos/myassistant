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
}

const MAX_ATTEMPTS = 3;

export class JobRunner {
  static run<T>(handler: JobHandler<T>): JobResult {
    const startTime = Date.now();
    const props = PropertiesService.getScriptProperties();
    const cursorKey = `job:${handler.name}:cursor`;
    const attemptsKey = `job:${handler.name}:attempts`;
    const quarantineKey = `job:${handler.name}:quarantine`;

    const items = handler.enumerate();
    let cursor = Number(props.getProperty(cursorKey) || '0');
    if (cursor >= items.length) cursor = 0; // pass précédent terminé : on repart du début

    const attempts: Record<string, number> = JSON.parse(props.getProperty(attemptsKey) || '{}');
    const quarantineSet = new Set<string>(JSON.parse(props.getProperty(quarantineKey) || '[]'));

    let processed = 0;
    let failed = 0;
    let index = cursor;
    let batchCount = 0;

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
        Logger.log(`[job:${handler.name}] item "${key}" failed (attempt ${attempts[key]}): ${e instanceof Error ? e.message : String(e)}`);
        if (attempts[key] > MAX_ATTEMPTS) {
          quarantineSet.add(key);
          delete attempts[key];
          Logger.log(`[job:${handler.name}] item "${key}" quarantined after ${MAX_ATTEMPTS} failed attempts.`);
        }
      }
      batchCount++;
      index++;
    }

    props.setProperty(cursorKey, String(index >= items.length ? 0 : index));
    props.setProperty(attemptsKey, JSON.stringify(attempts));
    props.setProperty(quarantineKey, JSON.stringify(Array.from(quarantineSet)));

    return {
      processed,
      failed,
      remaining: Math.max(items.length - index, 0),
      quarantined: Array.from(quarantineSet),
      durationMs: Date.now() - startTime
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
    PropertiesService.getScriptProperties().deleteProperty(`job:${jobName}:quarantine`);
  }

  /** Remet le curseur à zéro (ex: après un changement de périmètre de scan). */
  static resetCursor(jobName: string): void {
    PropertiesService.getScriptProperties().deleteProperty(`job:${jobName}:cursor`);
  }
}
