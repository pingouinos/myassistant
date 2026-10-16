# MyAssistant — suite PMO assistée par IA (Google Apps Script)

Outillage personnel d'un chef de projet transverse. 
Modules Google Apps Script, qui partagent une bibliothèque commune (`core`) :
- `projects` (une seule arborescence de tâches par projet, Kanban et Gantt, un classeur par projet — en construction, DECISIONS.md D-030 ; remplacera `backlog` et `planner`),
- `backlog` (actions et décisions PMO dans `MyAssistant_Data`, synchronisées avec Google Tasks — tourne jusqu'à la reprise des données dans `projects`),
- `planner` (planning Gantt — même sort que `backlog`),
- `rag` (découverte Drive/Gmail, génération de Markdown pour un GEM Gemini — gelé depuis D-020, plus d'évolution).

**`ARCHITECTURE.md` est la spécification de référence.** Ce README ne fait qu'orienter ; toute question de conception (schéma du référentiel, règles d'or, definition of done) se répond là, pas ici.

## Structure

```
packages/
├── core/        # bibliothèque partagée, jamais déployée seule
├── projects/    # webapp tâches par projet : Kanban, Gantt, Activité (D-030)
├── backlog/     # webapp actions/décisions PMO (sera retirée après reprise)
├── planner/     # webapp planning Gantt (sera retirée après reprise)
└── rag/         # découverte + scan Drive & Gmail + Markdown (gelé)
scripts/         # outillage Node local (seed du référentiel, sync labels Gmail, dump de structure Docs)
```

## Démarrage

```
npm install
npm run typecheck
npm run build        # produit packages/*/dist/*.gs
```

## Déploiement

**Ce qui marche aujourd'hui, sans rien pousser sur GitHub ni installer `clasp`** — le même geste qu'avant l'introduction du monorepo TypeScript (copier/coller dans l'éditeur Apps Script), juste précédé d'une compilation :

1. `npm run build` — génère `packages/<module>/dist/<module>.gs`, **un seul fichier par module** (tout le TypeScript du module + `core` bundlés dedans).
2. Ouvrir ce fichier, tout sélectionner, tout copier.
3. Dans l'éditeur Apps Script du module concerné (`script.google.com`), coller dans l'unique fichier `.gs` du projet (en remplaçant son contenu), enregistrer.
4. Si `packages/<module>/appsscript.json` a changé : le recopier à la main dans le manifeste (**Paramètres du projet > afficher le fichier manifeste**) — il n'est jamais transporté par le build.
5. Pour une webapp (`projects`, `backlog`, `planner`, `rag`) : **Déployer > Gérer les déploiements > créer une nouvelle version**, sinon les visiteurs continuent de voir l'ancien code. Cette étape est notamment indispensable pour publier le sélecteur fermé de statut dans l'UI RAG.

**Règle absolue : le flux est à sens unique.** Ne jamais modifier le code directement dans l'éditeur Apps Script — le prochain collage l'écraserait silencieusement. Un correctif se fait dans le repo, puis se recompile/recolle.

`ScriptProperties` (IDs de classeurs/dossiers, jamais en dur dans le code) : à saisir une fois par projet, dans **Paramètres du projet > Propriétés du script** — `scripts/print-properties.mjs` génère le bloc exact à partir d'un `plm-toolkit.local.json` local (jamais commité, voir son en-tête pour le format).

**Migration du statut des projets.** Avant de déployer une version qui applique le vocabulaire fermé de l'issue #33, exécuter `npm run migrate:project-status` pour auditer `PROJECTS.projectStatus`, puis `npm run migrate:project-status -- --apply` pour appliquer les conversions annoncées et la liste déroulante de validation dans la Sheet. Le second appel considère explicitement les cellules vides comme des projets `in_progress`, crée une sauvegarde locale ignorée par Git et refuse toute écriture si une valeur inconnue exige une décision humaine. Déployer ensuite les nouveaux bundles : leur clé de cache du référentiel est différente, les anciennes valeurs en cache ne restent donc pas actives pendant six heures.

**Migration des fils Gmail multi-projets.** Avant de déployer le renderer de l'issue #81, exécuter `npm run migrate:thread-project-labels` pour auditer les projections `THREADS.projectCode`, puis `npm run migrate:thread-project-labels -- --apply` pour les matérialiser dans `ENTITY_LABELS_RAG` comme autorisations projet validées. La migration est idempotente, ignore les codes inconnus et ne modifie pas `THREADS`. Relancer ensuite le scan Gmail : lui seul peut retrouver les éventuels projets secondaires depuis les vrais labels du fil.

**Ce qui n'est *pas* encore en place** (décrit dans `ARCHITECTURE.md` §3.5/§3.7 comme la cible, mais pas câblé) : la GitHub Action qui compilerait et commiterait les bundles à chaque push (donnerait des URLs `raw.githubusercontent.com` stables à copier), et `clasp` (présent en dépendance, mais aucun `.clasp.json` ne relie encore les trois projets Apps Script existants). Ni l'un ni l'autre n'est nécessaire pour déployer aujourd'hui — l'étape manuelle ci-dessus suffit.

## État

- `projects` est en construction : V1 figée dans DECISIONS.md D-030 (étapes et liste « Après V1 »). Son déploiement attend le point ouvert O-9 (partage dans le Drive partagé, consentement DSI).
- `backlog` et `planner` reçoivent encore des correctifs et de petits ajouts ; les nouvelles fonctions vont dans `projects`.
- `rag` est gelé (D-020) : le code reste, rien n'en dépend. `packages/rag/src/mail/` (ingestion Gmail par fils) n'a jamais été exécuté contre un vrai compte.

Suivi des tâches restantes : les [issues ouvertes](https://github.com/pingouinos/myassistant/issues) du dépôt ; celles préfixées `[projects]` portent la suite de l'app fusionnée.
