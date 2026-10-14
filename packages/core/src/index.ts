/**
 * Point d'entrée du package `@myassistant/core` (ARCHITECTURE.md §4).
 * AUCUN point d'entrée GAS ici — ce package n'est jamais bundlé seul,
 * seulement importé et bundlé DANS chaque module (§3.2).
 */

export * from './config';
export * from './data';
export * from './referentiel';
export * from './ids';
export * from './tokens';
export * from './links';
export * from './labels';
export * from './jobs';
export * from './drive';
export * from './log';
export * from './errors';
export * from './planner-workbook';
export * from './gmail-labels';
