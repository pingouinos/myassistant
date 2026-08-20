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
  base64Decode: (data: string): number[] => {
    // Contrairement à Node (tolérant), Apps Script exige un base64 correctement paddé
    // (longueur multiple de 4) et lève sinon — imité ici pour ne pas masquer ce bug.
    if (data.length % 4 !== 0) throw new Error('Invalid base64 (missing padding)');
    return Array.from(Buffer.from(data, 'base64'));
  },
  newBlob: (bytes: number[]) => ({
    getDataAsString: (_charset?: string) => Buffer.from(bytes).toString('utf8')
  })
};
