/**
 * Vue unifiée des documents explorés et des sources Drive individuelles.
 * Une source gouvernée est visible dès son ajout, avant même son premier
 * scan, afin que son affectation projet soit administrable depuis la même
 * liste que les documents déjà extraits.
 */

import { Referentiel } from '@myassistant/core';
import { listCuratedSources } from '../sources';

export interface DocumentSummary {
  id: string;
  driveId: string;
  url: string;
  title: string;
  typeCode: string;
  typeLabel: string;
  /** Projection historique conservée pour compatibilité. */
  projectCode: string;
  projectLabel: string;
  /** Affectation gouvernée multi-projet pour une source individuelle. */
  projectCodes: string[];
  projectLabels: string[];
  labels: string[];
  labelLabels: string[];
  software: string[];
  softwareLabels: string[];
  documentStatus: string;
  confidentiality: string;
  scanDate: string;
  /** Origine de découverte affichée dans la liste unifiée. */
  sourceOrigin: 'gdrive' | 'individual';
  /** Clé acceptée par les API d'administration des sources individuelles. */
  sourceKey: string;
  sourceKind: 'document' | 'meetingNote';
  explored: boolean;
  assigned: boolean;
  broken: boolean;
  shortcutMissing: boolean;
  /** Alias historique conservé pendant la transition de l'UI. */
  curated: boolean;
}

function labelMap_<T extends { code: string; label: string }>(rows: T[]): Map<string, string> {
  return new Map(rows.map(row => [row.code, row.label]));
}

function labelsFor_(codes: string[], map: Map<string, string>): string[] {
  return codes.map(code => map.get(code) || code);
}

export function buildDocumentSummaries(): DocumentSummary[] {
  const labelNames = labelMap_(Referentiel.labels());
  const softwareLabels = labelMap_(Referentiel.software());
  const projectLabels = labelMap_(Referentiel.projects());
  const typeLabels = labelMap_(Referentiel.docTypes());

  // Une seule lecture de DRIVE_SOURCES, partagée avec listCuratedSources :
  // SheetRepository n'a pas de cache, la lire deux fois par affichage
  // coûtait un getValues() complet de plus pour rien.
  const driveSources = Referentiel.driveSources(true);
  const curatedSourceList = listCuratedSources(driveSources);
  const curatedSources = new Map(curatedSourceList.map(source => [source.targetId, source]));
  const governedSources = new Map(driveSources.map(source => [source.driveId, source]));
  const exploredDriveIds = new Set<string>();

  const summaries = Referentiel.documents().map(doc => {
    exploredDriveIds.add(doc.driveId);
    const curatedSource = curatedSources.get(doc.driveId);
    const governedSource = governedSources.get(doc.driveId);
    const effectiveProjectCodes = governedSource
      ? (governedSource.status === 'deleted' ? [] : governedSource.projectCodes)
      : (curatedSource ? curatedSource.projectCodes : (doc.projectCode ? [doc.projectCode] : []));
    // Même priorité que projectCodes : une affectation éditoriale sur la
    // source gouvernée/individuelle prévaut sur les labels du classifieur —
    // ce dernier reste la seule source pour un document découvert par
    // dossier global, jamais associé à une source individuelle.
    const effectiveLabelCodes = governedSource
      ? (governedSource.status === 'deleted' ? [] : governedSource.labelCodes)
      : (curatedSource ? curatedSource.labelCodes : doc.labels);
    return {
      id: doc.id,
      driveId: doc.driveId,
      url: doc.url,
      title: doc.title,
      typeCode: doc.typeCode,
      typeLabel: typeLabels.get(doc.typeCode) || doc.typeCode,
      projectCode: doc.projectCode,
      projectLabel: projectLabels.get(doc.projectCode) || doc.projectCode,
      projectCodes: effectiveProjectCodes,
      projectLabels: labelsFor_(effectiveProjectCodes, projectLabels),
      labels: effectiveLabelCodes,
      labelLabels: labelsFor_(effectiveLabelCodes, labelNames),
      software: doc.software,
      softwareLabels: labelsFor_(doc.software, softwareLabels),
      documentStatus: doc.documentStatus,
      confidentiality: doc.confidentiality,
      scanDate: doc.scanDate,
      sourceOrigin: curatedSource ? 'individual' as const : 'gdrive' as const,
      sourceKey: curatedSource ? (curatedSource.sourceId || curatedSource.shortcutId) : '',
      sourceKind: curatedSource?.kind || 'document',
      explored: true,
      assigned: curatedSource?.assigned ?? false,
      broken: curatedSource?.broken ?? false,
      shortcutMissing: curatedSource?.shortcutMissing ?? false,
      curated: !!curatedSource || (!!governedSource && governedSource.status !== 'deleted')
    };
  });

  curatedSourceList.forEach(source => {
    if (source.targetId && exploredDriveIds.has(source.targetId)) return;
    const projectCodes = source.projectCodes;
    const typeCode = source.kind === 'meetingNote' ? 'NOTE_REUNION' : '';
    summaries.push({
      id: source.sourceId || source.shortcutId || source.targetId,
      driveId: source.targetId,
      url: source.targetUrl,
      title: source.targetName || source.targetId,
      typeCode,
      typeLabel: typeLabels.get(typeCode) || '',
      projectCode: projectCodes[0] || '',
      projectLabel: projectCodes.length ? (projectLabels.get(projectCodes[0]) || projectCodes[0]) : '',
      projectCodes,
      projectLabels: labelsFor_(projectCodes, projectLabels),
      labels: source.labelCodes,
      labelLabels: labelsFor_(source.labelCodes, labelNames),
      software: [],
      softwareLabels: [],
      documentStatus: 'active',
      confidentiality: 'normal',
      scanDate: '',
      sourceOrigin: 'individual',
      sourceKey: source.sourceId || source.shortcutId,
      sourceKind: source.kind,
      explored: false,
      assigned: source.assigned,
      broken: source.broken,
      shortcutMissing: source.shortcutMissing,
      curated: true
    });
  });

  return summaries.sort((a, b) => a.title.localeCompare(b.title));
}
