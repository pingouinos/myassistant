import { describe, expect, it } from 'vitest';
// @ts-ignore -- module .mjs sans types, partagé avec les scripts Node
import { PROJECT_SHEETS_SPEC, PROJECTS_CENTRAL_SHEETS_SPEC } from '../../../../scripts/lib/sheet-schemas.mjs';
import { PROJECT_SHEETS, REGISTRY_HEADERS, REGISTRY_SHEET, USERS_HEADERS, USERS_SHEET } from './schema';

describe('xlsx templates', () => {
  it('mirror the project workbook model', () => {
    expect(PROJECT_SHEETS_SPEC).toEqual(PROJECT_SHEETS);
  });

  it('mirror the central workbook tabs', () => {
    expect(PROJECTS_CENTRAL_SHEETS_SPEC).toEqual([[USERS_SHEET, USERS_HEADERS], [REGISTRY_SHEET, REGISTRY_HEADERS]]);
  });
});
