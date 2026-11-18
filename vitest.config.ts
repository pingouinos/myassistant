import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // `scripts/` compte aussi : migrate-project-statuses.test.ts existait
    // depuis un moment sans jamais être collecté, donc sans jamais rien
    // garantir. Les scripts de migration exportent leurs fonctions pures
    // (routage, remappage de colonnes) exactement pour être testables ici.
    include: ['packages/*/src/**/*.test.ts', 'scripts/**/*.test.ts'],
    setupFiles: ['./vitest.setup.ts'],
    environment: 'node'
  }
});
