# ARCHITECTURE.md — Spécification de référence

> Contrat d'architecture du projet. Toute contribution (humaine ou agent) doit s'y conformer. En cas de doute, ce document prime sur l'existant.
>
> **Révision 8 (2026-11-02, D-037)** : le dépôt ne contient plus que `projects` et la bibliothèque `core`. Les anciens modules `rag`, `backlog` et `planner`, et la révision 7 de ce document qui les décrivait, restent sur la branche `archive/modules-historiques`. `DECISIONS.md` garde l'historique de tous les choix.

---

## 1. Contexte

Outillage d'un chef de projet transverse. `projects` est une webapp Google Apps Script qui tient, pour chaque projet, une seule arborescence de tâches : actions du quotidien et planning y sont la même liste (D-030). Kanban, Gantt, graphe des dépendances, tableau de bord, timeline et charge en sont des vues.

Ce que l'outil vise (cadrage du 2026-10-24) : suffire à un projet généraliste, avec pour valeur propre le lien avec Google Tasks. Hors périmètre : charge multi-projets, congés par personne, nivellement. La charge par projet est une vue (D-039).

Tout vit dans Google Workspace : ni base de données, ni serveur, ni projet Google Cloud. Les données sont des Google Sheets, lisibles et modifiables à la main.

---

## 2. Structure technique

### 2.1 Un projet Apps Script, une webapp

`projects` est un projet Apps Script **standalone** (lié à aucun classeur), déployé en webapp :

- `executeAs: USER_ACCESSING` : chaque appel s'exécute avec les droits Google de la personne connectée. Un classeur qu'elle ne peut pas ouvrir n'existe pas pour elle.
- `access: DOMAIN` : toute personne du domaine peut ouvrir l'URL ; ce qu'elle voit dépend ensuite de ses droits (§3).

Deux déploiements distincts, sur deux comptes Google distincts, ne se mélangent jamais (D-011) : le déploiement réel (compte employeur, collage manuel) et un déploiement de test (compte personnel, `clasp push`). L'isolation test/prod vient de là, pas d'un réglage (D-021).

### 2.2 Monorepo TypeScript, un bundle

```
packages/
├── core/        # config, accès Sheets (SheetRepository), journal, erreurs
└── projects/
    ├── appsscript.json
    ├── build.mjs          # esbuild → dist/projects.gs
    └── src/
        ├── main.ts        # doGet, objet `api`, déclencheurs
        ├── model/         # cœur pur : règles, testées hors Apps Script
        ├── service/       # appels Apps Script : classeurs, Drive, Tasks, e-mails
        ├── shared/        # utilitaires purs partagés (dates, liens, porteurs, Markdown…)
        └── ui/            # pages HTML/CSS/JS, guide et notes de version
scripts/         # outillage Node local : modèles .xlsx, jeu de démo
templates/       # classeurs .xlsx vides de projects
```

`core` est bundlé dans `projects` à la compilation, jamais publié comme Bibliothèque Apps Script : une Bibliothèque perdrait le typage à la frontière, ajouterait de la latence à chaque appel et vivrait hors du dépôt.

### 2.3 Chaîne de build et déploiement

`npm run build` produit **un seul fichier**, `packages/projects/dist/projects.gs` : esbuild, format IIFE (`globalName: 'App'`), `core` inliné, pages HTML/CSS/JS et Markdown inlinés en texte. Le script de la page principale est découpé dans `ui/client/*.js` et recollé dans l'ordre des noms au build.

- Les fonctions globales qu'Apps Script appelle (`doGet`, chaque `api_<nom>` de `google.script.run`, les déclencheurs, `version()`) sont écrites dans le `footer` de `build.mjs`. Toute méthode de `api` dans `main.ts` doit y avoir sa ligne, avec tous ses arguments (vérifié par `api-footer.test.ts`).
- Les commentaires de chemin source qu'esbuild ajoute sont retirés (`scripts/lib/strip-source-paths.mjs`) : le bundle déployé n'expose pas l'arborescence du dépôt.
- `version()` renvoie le SHA et la date du build.
- Sur `main`, la GitHub Action `build.yml` vérifie (typecheck, tests, build) puis commite le bundle. Chaque PR passe `pr-checks.yml` (mêmes vérifications, sans commit).

Déploiement réel : copier tout `dist/projects.gs`, le coller dans l'unique fichier `.gs` du projet Apps Script, enregistrer, puis créer une nouvelle version de déploiement. `appsscript.json` n'est pas dans le bundle : le recopier à la main quand il change. **Le flux est à sens unique** : on ne modifie jamais le code dans l'éditeur Apps Script, le collage suivant l'écraserait.

### 2.4 Manifeste et configuration

`appsscript.json` déclare les scopes explicitement (`spreadsheets`, `drive`, `tasks`, `directory.readonly`, `script.scriptapp`, `script.send_mail`, identité) et les services avancés `Tasks` v1, `People` v1 et `Drive` v3. Un nouveau scope n'apparaît au consentement qu'après avoir exécuté une fonction depuis l'éditeur.

Une seule propriété de script : `DATA_SPREADSHEET_ID`, l'ID du classeur central, écrite par le bouton d'installation de l'app. **Aucun ID de fichier, de classeur ou de dossier en dur dans le code** (D-009) : les classeurs projet se trouvent par le registre du classeur central.

---

## 3. Données et droits (D-030)

### 3.1 Classeur central

`MyAssistant_Data` (`DATA_SPREADSHEET_ID`) contient :

- `Users` : e-mail, nom, rôle global (`admin` | `member`), actif.
- `ProjectRegistry` : code, nom, couleur, statut (`active` | `archived`), ID du classeur projet, label Gmail facultatif.

Installer l'application (créer le classeur central ou en reprendre un par son lien) fait de soi le premier administrateur global. C'est réservé à qui peut modifier le projet Apps Script (`canInstall`, vérifié côté serveur).

### 3.2 Un classeur par projet

Chaque projet a son classeur, créé par un administrateur global dans le dossier du classeur central. Onglets : `Tasks`, `Members`, `Tags`, `Activity`, `Versions`, `Settings`, `Fields`, plus `_Meta` (caché, version du modèle). Les colonnes sont définies dans `model/schema.ts` et les schémas d'entités (`model/task.ts`, `model/activity.ts`…), avec un miroir dans `scripts/lib/sheet-schemas.mjs` pour les modèles .xlsx (vérifié par `schema.test.ts`).

### 3.3 Droits

Les droits réels sont des **partages Drive** : ce que Google refuse, l'app ne peut pas le faire. `model/access.ts` ajoute ce que Drive ne sait pas dire :

- un utilisateur doit être actif dans `Users` ;
- un admin global est admin de tout projet qu'il peut ouvrir ;
- sinon, son rôle est celui de l'onglet `Members` du projet : `viewer` = lecteur Drive, `editor` et `admin` = éditeurs Drive ;
- un projet garde toujours au moins un admin ;
- un projet « lisible par tout le domaine » (D-036) donne le rôle lecteur à quiconque l'ouvre.

L'Administration écrit l'onglet `Members` et le partage Drive ensemble ; « Réparer les accès » les réaligne. Chaque appel serveur revérifie le rôle : l'interface masque ce qu'un lecteur ne peut pas faire, le serveur le refuse de toute façon.

### 3.4 Évolutions du modèle

Chaque classeur projet porte la version de son modèle (`_Meta`). À l'ouverture par un éditeur ou un admin, et depuis l'Administration pour tous les projets (« Vérifier les classeurs »), les étapes en retard de `model/upgrades.ts` s'appliquent dans l'ordre. Toute modification de colonnes passe par une étape et un `SCHEMA_VERSION` incrémenté : un renommage = nouvelle `column` + ancien nom dans `aliases` + étape `renameColumn` ; on ne supprime jamais une colonne.

### 3.5 Sauvegarde

Chaque nuit (ou à la demande), une copie du classeur central et de chaque classeur projet part dans un dossier daté ; les N dernières sont gardées, et un projet peut être restauré en place (`service/backup.ts`).

---

## 4. Fonctions

### 4.1 Arbre des tâches

Une tâche est à la fois action et tâche de planning. L'arbre a six niveaux au plus (`model/tree.ts`). Le Kanban montre toutes les tâches ; le Gantt seulement celles cochées « Au planning ». Chaque carte a une Activité : commentaires et journal automatique des changements, en ajout seul (`model/activity.ts`). S'y ajoutent les champs personnalisés par projet (`model/fields.ts`) et les tâches modèles (`model/templates.ts`), tous deux D-034, et les tâches récurrentes en séries d'occurrences (`model/recurrence.ts`, D-033).

### 4.2 Planification

À la manière de MS Project en mode automatique « dès que possible » (`model/schedule.ts`, D-031) : quatre types de lien (FS, SS, FF, SF) avec décalage (`model/deps.ts`), jalons de 0 jour, jours travaillés par projet (`model/calendar.ts`, D-032), chemin critique. Versions figées du planning en arbre, comparables entre elles et au planning courant, et onglet « Glissements » (`model/versions.ts`, `model/slips.ts`, D-027).

### 4.3 Google Tasks

Chacun synchronise ses propres Google Tasks (D-023) : une liste nommée comme un projet alimente ce projet, les tâches des autres listes attendent dans « À trier », et les tâches de la personne partent dans sa liste « MyAssistant ». Le plan de synchronisation est un cœur pur (`model/gtasks.ts`), appliqué par `service/gtasks-sync.ts`, à la demande ou par un déclencheur propre à chaque utilisateur.

Le menu « Importer » de l'en-tête regroupe les entrées de l'app : « Depuis Google Tasks » (synchro puis « À trier ») et « Depuis un compte rendu » : un texte collé (bloc « Next steps » d'un compte rendu Gemini ou réponse du skill `gemini-skills/extracteur-actions.md`) est lu sans IA par `model/import-list.ts`, montré en aperçu, puis créé en lot avec sa source dans l'Origine de chaque carte ; décisions et risques y reçoivent le tag de leur type (DECISION, RISK), créé au besoin. Pas d'API Google Chat : elle exige une application Chat déclarée dans un projet Google Cloud. Troisième entrée, « Depuis un fichier de planning » : le fichier XML de planning standard (celui de l'export « Microsoft Project » de Celoxis) est lu dans le navigateur, envoyé au serveur et converti par `model/plan-import.ts` (petit lecteur XML pur, testable hors Apps Script) : arborescence ramenée à 6 niveaux, feuilles datées au planning, 4 types de lien et décalage en jours, avancement, notes, personnes affectées rapprochées comme pour un compte rendu ; calendriers et champs personnalisés non repris, aucun e-mail, version figée juste après si demandé. Pas d'import par API (UrlFetch vers l'extérieur bloqué chez l'employeur).

### 4.4 Présence

Chaque onglet ouvert sur un projet envoie un signal par minute (toutes les cinq en arrière-plan) : vue, carte ouverte, révision du tableau affiché (`service/presence.ts`). Tout tient dans le cache du script, sans lecture de classeur une fois l'accès vérifié (dix minutes par compte). Chaque écriture sous `withLock` note son auteur dans la révision du classeur (`service/revisions.ts`) : le signal répond qui d'autre est là et qui d'autre a écrit depuis, d'où les avatars de l'en-tête, la barre « Rafraîchir » et le bandeau « aussi ouverte par » de la fiche. Pas de « vu pour la dernière fois » durable : un lecteur ne peut pas écrire dans les classeurs, et le cache expire.

### 4.5 Pages

`doGet` sert trois pages : l'app (`?projet=<code>`, `&carte=<id>`, `?vue=gantt|kanban|graphe|tableau|timeline|charge`, `&embed=1` pour intégrer le Gantt en lecture dans Google Sites), l'Administration (`?page=admin`) et le guide (`?page=aide`). Le guide (`ui/help.md`, `help.en.md`) et les notes de version (`ui/releases.md`, `releases.en.md`) existent en français et en anglais, rendus côté serveur.

### 4.6 Annuler

« Annuler » (Ctrl+Z, bouton de l'en-tête, lien du message de confirmation) ne garde rien dans les classeurs : la pile vit dans la page, par projet et par espace, pour la session (20 étapes). Les écritures annulables (`updateTask`, `updateTasks`, `moveTask`, `setInPlanning`) passent par `api.tracked`, qui relit les tâches avant et après sous le verrou du projet et renvoie ce qui a changé, cascades comprises (`model/undo.ts`). `api.undo` remet ces valeurs en une écriture, sauf si une des tâches a changé de date de modification depuis : alors rien n'est écrit et l'auteur du changement est nommé. Une suppression s'annule par la corbeille. La création d'une carte, les commentaires et les e-mails déjà partis ne s'annulent pas.

---

## 5. Règles d'or

1. **Aucun ID de fichier, de classeur ou de dossier en dur** : `core/config` ou le registre du classeur central.
2. **Les règles vivent dans `model/`**, pures et testées hors Apps Script. `service/` ne fait qu'ouvrir les classeurs, vérifier les droits et appliquer.
3. **Les droits sont des partages Drive**, revérifiés côté serveur à chaque appel ; l'interface ne fait que masquer.
4. **Aucune boucle de `getValue()` / `setValue()`** : on lit et on écrit par plages.
5. **Aucune séquence lecture → écriture sans verrou.** Le verrou est par classeur (bail nommé posé sous le verrou du script, `service/sheets.ts`) : deux projets ne s'attendent pas.
6. **Aucune suppression physique de tâche** : `status: deleted`.
7. **Aucune colonne supprimée ni renommée sans étape de migration** (§3.4).
8. **Aucune fonction d'entrée hors du `footer`** de `build.mjs`.
9. **Aucun fichier `.html` séparé côté Apps Script** : tout est inliné dans le bundle.
10. **Aucune modification dans l'éditeur Apps Script** : le flux est à sens unique.
11. **Pages** : `<base target="_top">`, `setXFrameOptionsMode` explicite, bibliothèques tierces (DHTMLX Gantt) chargées depuis un CDN, jamais bundlées.
12. **Identifiants en anglais, valeurs stockées en anglais, libellés en français et en anglais** (`STRINGS` du client). Pas de nom d'outil du marché dans les textes vus par l'utilisateur.
13. **Chaque PR visible pour l'utilisateur** ajoute une ligne aux notes de version dans les deux langues, et met à jour le guide si une fonction change.

---

## 6. Definition of done

- [ ] `npm run typecheck && npm test && npm run build` passent sans erreur.
- [ ] Le bundle collé fonctionne sans aucun fichier annexe dans l'éditeur Apps Script.
- [ ] `version()` renvoie le SHA du commit déployé.
- [ ] Une personne sans partage sur un classeur projet ne voit pas ce projet ; un lecteur ne peut rien écrire, même en appelant l'API directement.
- [ ] Un classeur projet à une version de modèle antérieure est mis à niveau à l'ouverture, sans perte de colonne.
- [ ] Un changement de modèle met à jour `sheet-schemas.mjs` et les modèles `.xlsx` dans la même PR.
- [ ] Un changement visible met à jour le guide et les notes de version, en français et en anglais.
