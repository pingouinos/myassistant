/**
 * Point d'entrée du package `@myassistant/core`. AUCUN point d'entrée GAS
 * ici : ce package n'est jamais bundlé seul, seulement importé et bundlé
 * DANS `projects` (ARCHITECTURE.md §3.2).
 */

export * from './config';
export * from './data';
export * from './log';
export * from './errors';
