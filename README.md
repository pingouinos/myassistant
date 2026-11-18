# MyAssistant — gestion de projets transverses (Google Apps Script)

Outillage d'un chef de projet transverse : `projects`, une webapp Google Apps Script où chaque projet a sa propre arborescence de tâches (Kanban, Gantt, graphe des dépendances, Activité, synchronisation Google Tasks), avec un classeur Google Sheets par projet (DECISIONS.md D-030). Elle s'appuie sur une petite bibliothèque commune, `core`.

**`ARCHITECTURE.md` est la spécification de référence**, et `DECISIONS.md` garde l'historique des choix. Ce README ne fait qu'orienter.

Les anciens modules `rag`, `backlog` et `planner` ont été retirés avant la cession (D-037) et ne font pas partie de ce dépôt.

**Reprise du code : lire d'abord [`HANDOVER.md`](HANDOVER.md).** Propriété et licence : [`NOTICE.md`](NOTICE.md).

## Structure

```
packages/
├── core/        # config, accès Sheets, journal ; jamais déployé seul
└── projects/    # la webapp : Kanban, Gantt, Activité, Google Tasks (D-030)
scripts/         # outillage Node local : modèles xlsx, jeu de démo
templates/       # classeurs .xlsx vides de projects (npm run templates)
docs/            # guide d'administration (PDF, en anglais) et sa source
```

## Démarrage

```
npm install
npm run typecheck
npm test
npm run build        # produit packages/projects/dist/projects.gs
```

## Déploiement

1. `npm run build` génère `packages/projects/dist/projects.gs`, un seul fichier (tout le TypeScript, `core` et les pages HTML/CSS/JS bundlés dedans). Jenkins (`Jenkinsfile`) le construit à chaque push et l'archive en artefact du build.
2. Ouvrir ce fichier (local ou téléchargé depuis les artefacts du dernier build Jenkins de `main`), tout sélectionner, tout copier.
3. Dans l'éditeur Apps Script (`script.google.com`), coller dans l'unique fichier `.gs` du projet en remplaçant son contenu, puis enregistrer.
4. Si `packages/projects/appsscript.json` a changé, le recopier à la main dans le manifeste (**Paramètres du projet > afficher le fichier manifeste**).
5. **Déployer > Gérer les déploiements > nouvelle version**, sinon les visiteurs gardent l'ancien code.

**Règle absolue : le flux est à sens unique.** Ne jamais modifier le code directement dans l'éditeur Apps Script : le prochain collage l'écraserait. Un correctif se fait dans le repo, puis se recompile et se recolle.

Le seul réglage, l'ID du classeur central (`DATA_SPREADSHEET_ID`), est posé par le bouton d'installation de l'app au premier lancement.

Guide d'administration complet (en anglais) : [docs/admin-guide/MyAssistant-Admin-Guide.pdf](docs/admin-guide/MyAssistant-Admin-Guide.pdf).

Évolutions en attente au moment de la cession : [`BACKLOG.md`](BACKLOG.md).
