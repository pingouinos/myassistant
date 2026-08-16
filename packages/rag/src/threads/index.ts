/**
 * Vue et édition des labels des fils Gmail — miroir de `documents/index.ts`
 * pour les threads. Contrairement aux documents, un thread n'a ni source
 * gouvernée ni classification automatique (voir mail/fetch.ts) : ses
 * labels sont toujours `origin:'manual'`, saisis ici plutôt que dans la
 * feuille THREADS directement.
 */

import { Referentiel, getConfig, threadsRepo, EntityLabels, ValidationError } from '@myassistant/core';

export interface ThreadSummary {
  id: string;
  subject: string;
  summary: string;
  projectCode: string;
  projectLabel: string;
  labels: string[];
  labelLabels: string[];
  participants: string[];
  startDate: string;
  lastMessageDate: string;
  messageCount: number;
  regime: string;
  confidentiality: string;
}

function labelMap_<T extends { code: string; label: string }>(rows: T[]): Map<string, string> {
  return new Map(rows.map(row => [row.code, row.label]));
}

export function buildThreadSummaries(): ThreadSummary[] {
  const labelNames = labelMap_(Referentiel.labels());
  const projectLabels = labelMap_(Referentiel.projects());

  return Referentiel.threads()
    .map(thread => ({
      id: thread.id,
      subject: thread.subject,
      summary: thread.summary,
      projectCode: thread.projectCode,
      projectLabel: projectLabels.get(thread.projectCode) || thread.projectCode,
      labels: thread.labels,
      labelLabels: thread.labels.map(code => labelNames.get(code) || code),
      participants: thread.participants,
      startDate: thread.startDate,
      lastMessageDate: thread.lastMessageDate,
      messageCount: thread.messageCount,
      regime: thread.regime,
      confidentiality: thread.confidentiality
    }))
    .sort((a, b) => b.lastMessageDate.localeCompare(a.lastMessageDate));
}

/** Édition manuelle des labels d'un thread — toujours `origin:'manual'`, jamais écrasée par un mécanisme automatique (aucun n'existe pour les threads). */
export function updateThreadLabels(threadId: string, labelCodes: string[]): void {
  const knownCodes = new Set(Referentiel.labels().map(label => label.code));
  const normalized = Array.from(new Set(labelCodes.map(code => String(code || '').trim().toUpperCase()).filter(Boolean))).sort();
  const unknown = normalized.filter(code => !knownCodes.has(code));
  if (unknown.length) throw new ValidationError(`Unknown code(s): ${unknown.join(', ')}.`);

  const indexSpreadsheetId = getConfig().indexSpreadsheetId;
  normalized.forEach(code => EntityLabels.setManualValidated(indexSpreadsheetId, threadId, code));
  EntityLabels.retireManual(indexSpreadsheetId, threadId, normalized);

  threadsRepo().update(threadId, { labels: EntityLabels.effectiveCodes(indexSpreadsheetId, threadId) });
}
