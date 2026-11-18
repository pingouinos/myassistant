/**
 * Émulation minimale des globals Apps Script utilisés par les fonctions
 * pures couvertes ici (ARCHITECTURE.md §9 : "exécutables hors GAS via
 * vitest") — seulement les appels réellement exercés par les tests, pas
 * une émulation complète de l'environnement GAS. À étendre au cas par cas
 * si une future fonction pure en a besoin, jamais par anticipation.
 */
import { createHash } from 'node:crypto';

(globalThis as unknown as { Utilities: unknown }).Utilities = {
  DigestAlgorithm: { MD5: 'MD5' },
  computeDigest: (_algorithm: string, value: string): number[] => Array.from(createHash('md5').update(value, 'utf8').digest()),
  // Fidèle au vrai Utilities.base64Decode de GAS, qui rejette une chaîne
  // sans padding (ce que renvoie l'API Gmail) — le Buffer de Node est
  // laxiste, et c'est ce laxisme qui a masqué en test un décodage qui
  // échouait systématiquement en production (corps de mails vides).
  base64Decode: (data: string): number[] => {
    if (data.length % 4 !== 0 || /[-_]/.test(data)) throw new Error('Could not decode string.');
    return Array.from(Buffer.from(data, 'base64'));
  },
  base64DecodeWebSafe: (data: string): number[] => Array.from(Buffer.from(data, 'base64url')),
  newBlob: (bytes: number[]) => ({
    getDataAsString: (_charset?: string) => Buffer.from(bytes).toString('utf8')
  })
};
