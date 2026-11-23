import { defineConfig } from 'vitest/config';

// Filet de sécurité : sans TZ explicite, les tests tournent à l'heure de
// Paris (celle du déploiement réel et de Session.getScriptTimeZone() dans le
// faux Apps Script), quel que soit le fuseau de la machine. Les tests doivent
// pourtant passer dans tous les fuseaux : la CI les relance aussi à UTC+14 et
// UTC-11 (TZ explicite, donc ce défaut ne s'applique pas).
process.env.TZ ||= 'Europe/Paris';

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
