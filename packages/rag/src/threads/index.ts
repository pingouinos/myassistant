/**
 * Vue en lecture seule des fils Gmail et de leurs labels. Contrairement
 * aux documents, un thread n'a pas de gestion de label côté MyAssistant :
 * Gmail est l'unique référentiel — ses labels réellement appliqués sont
 * importés tels quels au scan mail (voir mail/fetch.ts, origin:'gmail'),
 * jamais édités ici.
 */

import { EntityLabel, EntityLabels, getConfig, Referentiel, validatedProjectAuthorizationCodes } from '@myassistant/core';

export interface ThreadSummary {
  id: string;
  subject: string;
  summary: string;
  projectCode: string;
  projectLabel: string;
  projectCodes: string[];
  projectLabels: string[];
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
  const projects = Referentiel.projects();
  const projectNames = labelMap_(projects);
  const authorizationRows = groupByEntity_(EntityLabels.list(getConfig().indexSpreadsheetId, {
    entityIdPrefix: 'THR-',
    origin: 'source_authorization',
    writers: ['rag']
  }));
  const knownProjectCodes = projects.map(project => project.code);

  return Referentiel.threads()
    .map(thread => {
      const projectCodes = validatedProjectAuthorizationCodes(authorizationRows.get(thread.id) || [], knownProjectCodes);
      return {
        id: thread.id,
        subject: thread.subject,
        summary: thread.summary,
        projectCode: thread.projectCode,
        projectLabel: projectNames.get(thread.projectCode) || thread.projectCode,
        projectCodes,
        projectLabels: projectCodes.map(code => projectNames.get(code) || code),
        labels: thread.labels,
        labelLabels: thread.labels.map(code => labelNames.get(code) || code),
        participants: thread.participants,
        startDate: thread.startDate,
        lastMessageDate: thread.lastMessageDate,
        messageCount: thread.messageCount,
        regime: thread.regime,
        confidentiality: thread.confidentiality
      };
    })
    .sort((a, b) => b.lastMessageDate.localeCompare(a.lastMessageDate));
}

function groupByEntity_(rows: EntityLabel[]): Map<string, EntityLabel[]> {
  const grouped = new Map<string, EntityLabel[]>();
  rows.forEach(row => {
    if (!grouped.has(row.entityId)) grouped.set(row.entityId, []);
    grouped.get(row.entityId)!.push(row);
  });
  return grouped;
}
