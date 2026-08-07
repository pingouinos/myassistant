# plm-toolkit — suite PMO assistée par IA (Google Apps Script)

Outillage personnel d'un chef de projet transverse sur une migration PLM (voir `ARCHITECTURE.md` §1 pour le contexte complet). Trois modules Google Apps Script — `rag` (découverte Drive/Gmail, génération de Markdown pour un GEM Gemini), `backlog` (actions PMO + connecteur notes de réunion), `planner` (planning Gantt) — partagent une bibliothèque commune (`core`) et un référentiel de projets/thèmes/documents unique.

**`ARCHITECTURE.md` est la spécification de référence.** Ce README ne fait qu'orienter ; toute question de conception (schéma du référentiel, règles d'or, definition of done) se répond là, pas ici.

## Structure

```
packages/
├── core/        # bibliothèque partagée, jamais déployée seule
├── rag/         # découverte + scan Drive & Gmail + Markdown
├── backlog/     # webapp actions PMO + connecteur notes de réunion
└── planner/     # webapp planning Gantt (DHTMLX)
scripts/         # outillage Node local (seed du référentiel, sync labels Gmail, dump de structure Docs)
```

## Démarrage

```
npm install
npm run typecheck
npm run build        # produit packages/*/dist/*.gs
```

Déploiement : voir `ARCHITECTURE.md` §3.5 (flux à sens unique — coller le `.gs` généré dans l'éditeur Apps Script, jamais l'inverse) et §3.6 pour les `ScriptProperties`/`appsscript.json` à recopier manuellement dans chacun des trois projets. `scripts/print-properties.mjs` génère le bloc de propriétés à partir d'un `plm-toolkit.local.json` local (jamais commité).

## État

Réécriture en cours vers l'architecture décrite dans `ARCHITECTURE.md` (monorepo TypeScript, référentiel partagé, graphe de liens). Points explicitement non vérifiés à ce stade — voir les commentaires d'en-tête des fichiers concernés avant de s'y appuyer :

- `packages/backlog/src/sync/index.ts` (connecteur notes de réunion, Docs API v1) : structure des checklists non confirmée contre un vrai document — préalable `scripts/dump-doc-structure.mjs` non encore fait.
- `packages/rag/src/mail/` (ingestion Gmail par fils) : nouvelle fonctionnalité, jamais exécutée contre un vrai compte.
- Le référentiel (`PLM_REFERENTIEL`) n'a pas encore été créé/peuplé sur un vrai classeur (`scripts/seed-referentiel.mjs`).

Suivi détaillé des tâches restantes : voir le [GitHub Project](https://github.com/users/pingouinos/projects/3) du dépôt.
