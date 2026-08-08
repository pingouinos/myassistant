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
  titre: string;
  typeCode: string;
  typeLabel: string;
  projetCode: string;
  projetLabel: string;
  themes: string[];
  themeLabels: string[];
  sousThemes: string[];
  sousThemeLabels: string[];
  logiciels: string[];
  logicielLabels: string[];
  statutDocument: string;
  confidentialite: string;
  dateScan: string;
  curated: boolean;
}

function labelMap_<T extends { code: string; libelle: string }>(rows: T[]): Map<string, string> {
  return new Map(rows.map(row => [row.code, row.libelle]));
}

function labelsFor_(codes: string[], map: Map<string, string>): string[] {
  return codes.map(code => map.get(code) || code);
}

export function buildDocumentSummaries(): DocumentSummary[] {
  const themeLabels = labelMap_(Referentiel.themes());
  const sousThemeLabels = labelMap_(Referentiel.sousThemes());
  const logicielLabels = labelMap_(Referentiel.logiciels());
  const projetLabels = labelMap_(Referentiel.projets());
  const typeLabels = labelMap_(Referentiel.typesDoc());

  const curatedTargetIds = new Set(
    listCuratedSources()
      .filter(source => !source.broken)
      .map(source => source.targetId)
  );

  return Referentiel.documents().map(doc => ({
    id: doc.id,
    driveId: doc.driveId,
    url: doc.url,
    titre: doc.titre,
    typeCode: doc.typeCode,
    typeLabel: typeLabels.get(doc.typeCode) || doc.typeCode,
    projetCode: doc.projetCode,
    projetLabel: projetLabels.get(doc.projetCode) || doc.projetCode,
    themes: doc.themes,
    themeLabels: labelsFor_(doc.themes, themeLabels),
    sousThemes: doc.sousThemes,
    sousThemeLabels: labelsFor_(doc.sousThemes, sousThemeLabels),
    logiciels: doc.logiciels,
    logicielLabels: labelsFor_(doc.logiciels, logicielLabels),
    statutDocument: doc.statutDocument,
    confidentialite: doc.confidentialite,
    dateScan: doc.dateScan,
    curated: curatedTargetIds.has(doc.driveId)
  }));
}
