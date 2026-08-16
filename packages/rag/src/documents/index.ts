/**
 * Vue lecture seule de DOCUMENTS pour l'onglet "Documents" de la webapp de
 * contrôle de rag — affiche la classification automatique (§5.1) sous
 * forme de tags (libellés référentiel, pas les codes bruts). N'écrit rien :
 * `curated` est calculé par jointure en lecture contre le dossier des
 * sources curées à chaque appel (pas de colonne DOCUMENTS supplémentaire,
 * pas de flag qui pourrait devenir obsolète si un raccourci est retiré).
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
  themes: string[];
  themeLabels: string[];
  subThemes: string[];
  subThemeLabels: string[];
  software: string[];
  softwareLabels: string[];
  documentStatus: string;
  confidentiality: string;
  scanDate: string;
  curated: boolean;
}

function labelMap_<T extends { code: string; label: string }>(rows: T[]): Map<string, string> {
  return new Map(rows.map(row => [row.code, row.label]));
}

function labelsFor_(codes: string[], map: Map<string, string>): string[] {
  return codes.map(code => map.get(code) || code);
}

export function buildDocumentSummaries(): DocumentSummary[] {
  const themeLabels = labelMap_(Referentiel.themes());
  const subThemeLabels = labelMap_(Referentiel.subThemes());
  const softwareLabels = labelMap_(Referentiel.software());
  const projectLabels = labelMap_(Referentiel.projects());
  const typeLabels = labelMap_(Referentiel.docTypes());

  const curatedSources = new Map(listCuratedSources().map(source => [source.targetId, source]));
  const governedSources = new Map(Referentiel.driveSources(true).map(source => [source.driveId, source]));

  return Referentiel.documents().map(doc => {
    const curatedSource = curatedSources.get(doc.driveId);
    const governedSource = governedSources.get(doc.driveId);
    const effectiveProjectCodes = governedSource
      ? (governedSource.status === 'deleted' ? [] : governedSource.projectCodes)
      : (curatedSource ? curatedSource.projectCodes : (doc.projectCode ? [doc.projectCode] : []));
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
      themes: doc.themes,
      themeLabels: labelsFor_(doc.themes, themeLabels),
      subThemes: doc.subThemes,
      subThemeLabels: labelsFor_(doc.subThemes, subThemeLabels),
      software: doc.software,
      softwareLabels: labelsFor_(doc.software, softwareLabels),
      documentStatus: doc.documentStatus,
      confidentiality: doc.confidentiality,
      scanDate: doc.scanDate,
      curated: !!curatedSource || (!!governedSource && governedSource.status !== 'deleted')
    };
  });
}
