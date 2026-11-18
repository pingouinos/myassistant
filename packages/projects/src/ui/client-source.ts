/// <reference types="node" />
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Script de la page principale, tel que build.mjs l'injecte : les fichiers de
 * ui/client/ mis bout à bout dans l'ordre de leur nom. Les tests lisent la
 * source par ici plutôt que fichier par fichier.
 */
export const CLIENT_DIR = join(__dirname, 'client');

export function clientSource(): string {
  return readdirSync(CLIENT_DIR).filter(f => f.endsWith('.js')).sort()
    .map(f => readFileSync(join(CLIENT_DIR, f), 'utf8')).join('');
}
