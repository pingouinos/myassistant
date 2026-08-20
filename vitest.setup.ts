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
  // GAS lève sur une longueur non multiple de 4 (pas de padding toléré), contrairement à
  // Buffer.from Node qui décoderait quand même — reproduire ce comportement strict ici,
  // sans quoi ce mock masquerait une régression déjà rencontrée en production (voir clean.ts).
  base64Decode: (data: string): number[] => {
    if (data.length % 4 !== 0) throw new Error('Invalid argument: base64 string is not padded to a multiple of 4');
    return Array.from(Buffer.from(data, 'base64'));
  },
  newBlob: (bytes: number[]) => ({
    getDataAsString: (_charset?: string) => Buffer.from(bytes).toString('utf8')
  })
};
