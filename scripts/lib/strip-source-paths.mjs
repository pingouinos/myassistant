import { readFileSync, writeFileSync } from 'node:fs';

// esbuild annote chaque module inliné d'un commentaire `// src/…` ou
// `// ../core/src/…` donnant son chemin dans le repo, sans option pour le
// désactiver hors minification. Le bundle déployé ne doit pas exposer
// l'arborescence du repo : on retire ces lignes après le build.
const SOURCE_PATH_COMMENT = /^ {2}\/\/ (?:\.\.\/)*[\w@.-]+(?:\/[\w@.-]+)*\.(?:ts|html|css|js|md)\n/gm;

export function stripSourcePaths(file) {
  const code = readFileSync(file, 'utf8');
  writeFileSync(file, code.replace(SOURCE_PATH_COMMENT, ''));
}
