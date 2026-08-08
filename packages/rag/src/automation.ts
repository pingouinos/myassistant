/** Gestion des déclencheurs temporels configurables depuis la webapp RAG. */

export type AutomationJobId = 'drive' | 'mail' | 'markdown';

export interface AutomationSetting {
  id: AutomationJobId;
  handler: string;
  frequencyMinutes: number;
  triggerCount: number;
}

const AUTOMATION_JOBS: Array<{ id: AutomationJobId; handler: string }> = [
  { id: 'drive', handler: 'onScanDriveTrigger' },
  { id: 'mail', handler: 'onScanMailTrigger' },
  { id: 'markdown', handler: 'onRenderMarkdownTrigger' }
];

// Valeurs compatibles avec ClockTriggerBuilder. -1 signifie qu'un trigger
// créé manuellement existe et doit être conservé tel quel ; 0 le désactive.
const ALLOWED_FREQUENCIES = new Set([-1, 0, 15, 30, 60, 120, 240, 360, 720, 1440]);

function propertyKey_(handler: string): string {
  return `automation:${handler}:frequencyMinutes`;
}

export function getAutomationSettings(): AutomationSetting[] {
  const props = PropertiesService.getScriptProperties();
  const triggers = ScriptApp.getProjectTriggers();

  return AUTOMATION_JOBS.map(job => {
    const triggerCount = triggers.filter(trigger => trigger.getHandlerFunction() === job.handler).length;
    const stored = props.getProperty(propertyKey_(job.handler));
    const parsed = stored === null ? NaN : Number(stored);
    return {
      ...job,
      // Un trigger créé hors de l'UI reste visible sans prétendre connaître
      // sa fréquence, que l'API Apps Script ne permet pas de relire.
      frequencyMinutes: triggerCount > 0 && parsed === 0
        ? -1
        : Number.isFinite(parsed) && ALLOWED_FREQUENCIES.has(parsed)
        ? parsed
        : triggerCount > 0 ? -1 : 0,
      triggerCount
    };
  });
}

export function setAutomationSettings(values: Record<string, number>): AutomationSetting[] {
  const requested = AUTOMATION_JOBS.map(job => {
    const frequencyMinutes = Number(values[job.id]);
    if (!ALLOWED_FREQUENCIES.has(frequencyMinutes)) {
      throw new Error(`Fréquence non prise en charge pour ${job.id}: ${values[job.id]}`);
    }
    return { ...job, frequencyMinutes };
  });

  const lock = LockService.getScriptLock();
  lock.waitLock(30_000);
  try {
    const props = PropertiesService.getScriptProperties();
    requested.forEach(job => {
      if (job.frequencyMinutes === -1) return; // trigger manuel : ne rien modifier

      ScriptApp.getProjectTriggers()
        .filter(trigger => trigger.getHandlerFunction() === job.handler)
        .forEach(trigger => ScriptApp.deleteTrigger(trigger));

      if (job.frequencyMinutes > 0) createClockTrigger_(job.handler, job.frequencyMinutes);
      props.setProperty(propertyKey_(job.handler), String(job.frequencyMinutes));
    });
  } finally {
    lock.releaseLock();
  }

  return getAutomationSettings();
}

function createClockTrigger_(handler: string, frequencyMinutes: number): void {
  const builder = ScriptApp.newTrigger(handler).timeBased();
  if (frequencyMinutes < 60) {
    builder.everyMinutes(frequencyMinutes).create();
  } else if (frequencyMinutes < 1440) {
    builder.everyHours(frequencyMinutes / 60).create();
  } else {
    builder.everyDays(frequencyMinutes / 1440).create();
  }
}
