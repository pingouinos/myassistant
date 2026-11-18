# Reprise du code — guide pour l'équipe de maintenance

Ce document est le point d'entrée pour qui reprend MyAssistant. Il dit dans quel ordre lire, comment construire, tester et déployer, et quelles conventions garder.

## 1. Ce qu'est l'application

`projects` est une webapp Google Apps Script de gestion de projets transverses : arbre de tâches sur six niveaux, Kanban, Liste, Gantt (liens, versions figées, glissements), graphe des dépendances, Timeline, Tableau de bord, Charge, Activité par carte, synchronisation avec Google Tasks, sauvegardes nocturnes.

- Aucune base de données ni serveur : un classeur Google Sheets central (utilisateurs, registre des projets) et **un classeur par projet**.
- La webapp s'exécute **en tant que l'utilisateur qui y accède** : les droits sont les partages Drive des classeurs.
- Un seul réglage : la propriété de script `DATA_SPREADSHEET_ID`, posée par l'écran d'installation au premier lancement.

## 2. Dans quel ordre lire

1. `README.md` : orientation et déploiement en cinq étapes.
2. `ARCHITECTURE.md` : **la spécification de référence**. En cas de doute, elle prime sur le code.
3. `docs/admin-guide/MyAssistant-Admin-Guide.pdf` (anglais) : installation, administration, droits, sauvegardes, dépannage.
4. `DECISIONS.md` : le registre des décisions (D-001 à D-039), avec les options écartées et pourquoi. Les décisions sur les anciens modules (`rag`, `backlog`, `planner`) sont historiques.
5. `BACKLOG.md` : les évolutions demandées et pas encore faites.
6. `CLAUDE.md` : consignes de travail lues par Claude Code ; elles résument aussi les règles ci-dessous.

## 3. Construire et tester

Prérequis : Node.js 20 ou plus, npm, git (le build lit le SHA du commit).

```sh
npm ci
npm run typecheck
npm test
npm run build      # produit packages/projects/dist/projects.gs
```

Derrière un proxy d'entreprise, configurer npm vers le miroir interne (`.npmrc`) plutôt que de désactiver `strict-ssl` (D-011).

| Dossier | Contenu |
|---|---|
| `packages/core/` | config, accès Sheets, journal, erreurs ; bundlé dans `projects`, jamais déployé seul |
| `packages/projects/src/model/` | règles métier pures, testées hors Apps Script (la majorité des tests) |
| `packages/projects/src/service/` | appels Apps Script (classeurs, Drive, Tasks, e-mails) ; `fake-gas.ts` simule Apps Script pour les tests |
| `packages/projects/src/ui/` | pages HTML/CSS/JS, aide et notes de version FR/EN ; `ui/client/*.js` est recollé dans l'ordre des noms au build |
| `packages/projects/build.mjs` | esbuild : un seul fichier `.gs`, pages inlinées |
| `scripts/` | génération des modèles `.xlsx` (`npm run templates`) et d'un jeu de démo (`npm run demo-data`) |

## 4. Intégration continue (Jenkins)

Le projet GitLab n'a pas de runner : la CI passe par Jenkins, avec le `Jenkinsfile` à la racine. Il installe, lance typecheck, tests et build, puis archive `projects.gs` et `appsscript.json` en artefacts.

À demander aux administrateurs Jenkins :
- un job **Multibranch Pipeline** sur ce dépôt GitLab, qui lit le `Jenkinsfile` à la racine, avec un identifiant de lecture du dépôt ;
- un agent Linux avec **Docker** (image `node:20`) ou avec **Node.js 20** installé ; le `Jenkinsfile` indique quoi changer dans ce second cas ;
- l'accès à `registry.npmjs.org` ou au miroir npm interne ;
- le **webhook GitLab** et le plugin GitLab, pour que chaque push lance un build et que son statut s'affiche sur les merge requests.

Conseil : une fois Jenkins branché, exiger un build vert avant fusion (Settings › Merge requests › « Pipelines must succeed »).

## 5. Déployer

1. Télécharger `projects.gs` depuis les artefacts du dernier build Jenkins de `main` (ou `npm run build` en local).
2. Dans l'éditeur Apps Script, coller tout le fichier à la place du contenu de l'unique fichier `.gs`, enregistrer.
3. Si `packages/projects/appsscript.json` a changé, le recopier dans le manifeste, puis lancer `version` depuis l'éditeur pour faire valider les nouveaux scopes.
4. **Déployer › Gérer les déploiements** › modifier le déploiement existant › Nouvelle version. Modifier le déploiement existant garde la même URL `/exec`.
5. Vérifier le numéro de build (SHA et date) en bas du menu avatar.
6. Si la mise à jour change le schéma : Administration › Modèle de classeur › Vérifier les classeurs › Tout mettre à jour (faire « Sauvegarder maintenant » avant).

**Ne jamais modifier le code dans l'éditeur Apps Script** : le collage suivant l'écrase sans prévenir.

Déploiement de test (facultatif) : un second projet Apps Script alimenté par `clasp`. Créer `packages/projects/.clasp.json` (ignoré par git) avec `{"scriptId": "<ID du projet de test>", "rootDir": "./dist"}`, `npx @google/clasp@3 login`, puis `npm run build && npm run push` (clasp n'est pas installé dans le dépôt : `npx` le télécharge à la demande). Ne jamais commiter de `.clasp.json` ni d'ID de script.

## 6. Conventions à garder

- **Aucun ID de classeur ou de dossier en dur** : tout passe par `getConfig()` ou le registre du classeur central (D-009).
- **Schéma des classeurs projet** : toute colonne ajoutée ou renommée dans `model/task.ts`, `activity.ts` ou `schema.ts` demande une étape dans `model/upgrades.ts` et une hausse de `SCHEMA_VERSION`. Renommer = nouvelle colonne + ancien nom en alias + étape `renameColumn`. Ne jamais supprimer de colonne. Mettre aussi à jour `scripts/lib/sheet-schemas.mjs` et régénérer `templates/` (`npm run templates`). Les tests vérifient la cohérence.
- **Règles dans `model/`**, pures et testées ; `service/` ne fait qu'ouvrir, vérifier les droits et écrire, sous verrou par classeur.
- **Aide utilisateur** FR (`ui/help.md`) et EN (`ui/help.en.md`) : à mettre à jour dans la même merge request que toute fonction visible ; un test vérifie que les deux gardent la même structure.
- **Notes de version** FR (`ui/releases.md`) et EN (`ui/releases.en.md`) : une ligne par changement visible, en haut de la section du jour, terminée par un numéro entre parenthèses. **Ce numéro est un compteur** : prendre le plus grand numéro existant plus un (le premier après la cession est `#331`). Ne pas utiliser le numéro de merge request GitLab : il repart de 1, et la pastille « Nouveautés » compare le plus grand numéro avec celui que le navigateur a vu.
- **Pas de nom d'outil du marché** (MS Project, ClickUp…) dans les textes visibles (aide, notes de version, libellés).

## 7. Points d'attention en exploitation

- **Consentement Google par utilisateur** : chacun doit cocher toutes les cases à la première ouverture. Sinon l'app affiche « Autoriser l'accès ».
- **Déclencheurs personnels** : la sauvegarde nocturne et la synchronisation Google Tasks automatique appartiennent au compte qui les a activés. Si cette personne part, les réactiver depuis un autre compte.
- **Services avancés** à activer dans l'éditeur (Services) : Tasks, People, Drive (voir `appsscript.json`).
- **Quotas Apps Script** : 6 minutes par exécution ; les lectures Sheets sont regroupées et mises en cache. Mesurer avant d'ajouter des lectures par carte.
- **Bibliothèques chargées depuis un CDN public** (dhtmlx-gantt sous GPL v2, vis-network) : voir `NOTICE.md`. Si les CDN publics sont bloqués, le Gantt et le Graphe ne s'affichent plus.
- **Export Zoho** : seul l'export CSV existe ; la synchro par API a été retirée (D-038).
- **Skills Gemini** : `gemini-skills/` contient les instructions des skills utilisés autour de l'app (extraction d'actions depuis un compte rendu). L'app n'appelle aucune IA.

## 8. Sécurité des dépendances

L'application déployée n'embarque aucune dépendance npm : toutes les dépendances du dépôt servent à construire et tester. Au 18 novembre 2026, `npm audit` ne signale plus que `picomatch` (ReDoS, GHSA-fc5q-39xc-vjpf), tiré par Vitest et Vite, pour lequel aucune version corrigée n'existe encore. Relancer `npm audit fix` dès qu'elle paraît. `uuid` est forcé en 11.1.1 (`overrides` dans `package.json`) pour corriger la version tirée par ExcelJS.
