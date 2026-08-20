/**
 * Vue en lecture seule des fils Gmail et de leurs labels. Contrairement
 * aux documents, un thread n'a pas de gestion de label côté MyAssistant :
 * Gmail est l'unique référentiel — ses labels réellement appliqués sont
 * importés tels quels au scan mail (voir mail/fetch.ts, origin:'gmail'),
 * jamais édités ici.
 */

import { Referentiel } from '@myassistant/core';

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
