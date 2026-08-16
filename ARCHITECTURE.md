# ARCHITECTURE.md — Spécification de référence

> Contrat d'architecture du projet. Toute contribution (humaine ou agent) doit s'y conformer. En cas de doute, ce document prime sur l'existant.
>
> **Révision 6** — gouvernance par projet : table `DEPARTEMENTS` (sigles organisationnels), `PERSONNES` recentrée sur l'identité, table d'association `AFFECTATIONS` (une personne, plusieurs projets, un rôle par projet). `planner` utilise `core/config` comme les deux autres modules — l'autonomie est écartée.

---

## 1. Contexte

Outillage personnel d'un chef de projet transverse sur un projet de déploiement d'outils digitaux dans un monde engineering. 

**Environnement imposé — non négociable :**

- Google Workspace d'entreprise. Pas de Vertex AI, pas de GCP, pas de serveur, pas de base de données.
- Runtime unique : **Google Apps Script** (V8).
- Persistance : **Google Sheets** (index/métadonnées) + **Google Drive** (contenu volumineux).
- Sources ingérées : **Drive** (Slides, Sheets, Docs, PDF, notes de réunion) et **Gmail** (fils de discussion).
- Restitution IA : **Gemini GEM** alimenté par des Markdown sur Drive, aux URLs stables.
- Développement sur **poste personnel** (VSCode) → push GitHub → **copier/coller manuel** dans l'éditeur Apps Script du poste professionnel. `clasp` indisponible.

**Contraintes plateforme à intégrer dès la conception :**

| Contrainte | Valeur | Impact |
|---|---|---|
| Durée max d'exécution | 6 min (script) / 30 min (Workspace, triggers) | Traitement par lots avec curseur obligatoire |
| Écritures Sheets | Très coûteuses à l'unité | Lecture/écriture en bloc uniquement |
| Taille cellule | 50 000 caractères | Le contenu ne va **jamais** en cellule |
| Cellules par classeur | 10 M | Un classeur par domaine, pas de classeur global |
| Concurrence intra-projet | Triggers + webapps | `LockService` sur toute séquence lecture→écriture |
| **Cloisonnement inter-projets** | `PropertiesService` et `LockService` sont **par projet** | Aucun verrou partagé entre modules — voir §4.4 |
| Quotas | Comptés **par utilisateur**, pas par script | Trois projets partagent la même enveloppe |
| Lecture Gmail | Quota journalier de lecture, coûteux en temps | Fenêtre + lots + curseur `historyId` |
| **Base de connaissance d'un GEM** | **10 fichiers max**, 100 Mo chacun | Plafond structurant du découpage Markdown — voir §6 |
| Contexte du GEM | ~1 M tokens (offres payantes) | ≈ 3,5 M caractères en français — budget à mesurer, pas à supposer |
| **Déploiement manuel** | Copier/coller | **Objectif : 1 fichier à coller par module** |

---

## 2. Objectif de l'architecture

Trois applications aujourd'hui cloisonnées :

- **`rag`** — découverte et scan des sources (Drive et Gmail), classification, génération des Markdown consommés par le GEM.
- **`backlog`** — webapp de gestion des actions, alimentée par les tâches natives des notes de réunion.
- **`planner`** — webapp de planning GANTT (DHTMLX), gestion des dépendances.

L'objectif n'est pas seulement de mutualiser du code : c'est de **rendre le graphe navigable**. Une action doit pointer vers la note de réunion ou le fil de mail qui l'a produite, et vers la tâche de planning qu'elle débloque.

**Règle directrice : référentiel unique, entités adressables globalement, modules interchangeables autour du `core`.**

---

## 3. Structure technique et déploiement

### 3.1 Trois projets Apps Script **standalone**

Les trois modules sont des projets **indépendants**, non liés à un classeur (*container-bound*).

Motifs :

- Un script lié n'apporte que `getActiveSpreadsheet()` et `onOpen`. Or les trois modules ouvrent de toute façon plusieurs classeurs par `openById()`.
- **Duplication silencieuse** : copier un classeur copie son script et ses triggers. Deux exemplaires du connecteur écrivant dans les mêmes documents est le scénario le plus dommageable du système.
- Partager le classeur en édition partagerait le code.
- Mettre le classeur à la corbeille supprimerait le projet, son historique et ses `ScriptProperties`.
- Scinder un classeur (limite des 10 M de cellules) laisserait le script attaché à un conteneur arbitraire.
- URL d'éditeur stable — appréciable en déploiement manuel.

Le classeur est de la **donnée**, le script est du **code** : cycles de vie distincts, conteneurs distincts.

**Contrepartie assumée** : plus de menu `onOpen`. Le déclenchement manuel de `rag` passe par une **webapp de contrôle**, qui porte aussi le tableau de bord de volumétrie — voir §5.6.

> Ne pas contourner par un mini-script lié appelant le standalone : l'appel cross-projet exigerait une Bibliothèque, écartée en §3.2.

### 3.2 Partage de code : bundling, pas Bibliothèque Apps Script

Le mécanisme natif « Bibliothèque » est **écarté**.

1. **Perte du typage à la frontière.** `core` deviendrait opaque vu des modules : plus d'autocomplétion, plus de vérification à la compilation — exactement ce que le développement en VSCode vise.
2. Latence de résolution à chaque appel traversant la frontière.
3. Traces d'erreur tronquées au bord de la bibliothèque.
4. Gestion de versions à repasser manuellement sur chaque consommateur.
5. La bibliothèque vivrait sur le compte professionnel, hors contrôle du repo.

**Retenu : monorepo TypeScript, `core` bundlé dans chaque module à la compilation.** Un code source, trois artefacts autonomes. Ce qui est collé est exactement ce qui s'exécute.

> **Plan B**, si la friction se confirme : un projet Apps Script **unique**, trois déploiements webapp routés par paramètre d'URL. Neutralise en outre tout le §4.4. Coût : perte d'isolation.
>
> **Réversibilité** : un `core` correctement isolé pourra être publié en bibliothèque native plus tard.

### 3.3 Arborescence

```
myassistant/
├── package.json                     # npm workspaces
├── tsconfig.base.json
├── ARCHITECTURE.md
├── .github/workflows/build.yml
├── packages/
│   ├── core/                        # librairie partagée — AUCUN point d'entrée GAS
│   │   ├── src/
│   │   │   ├── config/
│   │   │   ├── data/                # accès Sheets générique
│   │   │   ├── referentiel/         # projets, thèmes, logiciels, personnes, documents, threads
│   │   │   ├── ids/                 # génération et résolution d'identifiants
│   │   │   ├── links/               # graphe inter-entités
│   │   │   ├── jobs/                # file d'attente, curseur, triggers
│   │   │   ├── drive/               # lecture/écriture fichiers, hash
│   │   │   ├── log/
│   │   │   ├── errors/
│   │   │   └── index.ts
│   │   └── package.json
│   │
│   ├── rag/                         # découverte + scan Drive & Gmail + Markdown
│   │   ├── src/
│   │   │   ├── main.ts
│   │   │   ├── discovery/           # balayage des dossiers Drive
│   │   │   ├── extractors/          # un extracteur par type MIME
│   │   │   ├── mail/                # ingestion Gmail par fils
│   │   │   │   ├── fetch.ts         # requêtes, fenêtre, promotion
│   │   │   │   ├── clean.ts         # citations, signatures, disclaimers
│   │   │   │   └── labels.ts        # synchronisation labels ← PROJECTS
│   │   │   ├── classifier/
│   │   │   ├── renderer/            # génération Markdown
│   │   │   └── ui/                  # webapp de contrôle
│   │   ├── appsscript.json
│   │   ├── build.mjs
│   │   └── dist/rag.gs
│   │
│   ├── backlog/
│   │   ├── src/
│   │   │   ├── main.ts
│   │   │   ├── service/
│   │   │   ├── sync/                # extraction des tâches natives des notes
│   │   │   └── ui/
│   │   │       ├── index.html
│   │   │       ├── styles.css
│   │   │       └── client.js
│   │   ├── appsscript.json
│   │   ├── build.mjs
│   │   └── dist/backlog.gs
│   │
│   └── planner/
│       ├── src/
│       │   ├── main.ts
│       │   ├── service/
│       │   ├── scheduling/          # dépendances, cycles, chemin critique
│       │   └── ui/
│       │       ├── index.html
│       │       ├── styles.css
│       │       ├── client.js
│       │       └── gantt-adapter.js
│       ├── appsscript.json
│       ├── build.mjs
│       └── dist/planner.gs
└── scripts/
    ├── seed-referentiel.mjs         # création/migration des feuilles
    ├── sync-gmail-labels.mjs        # création/renommage des labels depuis PROJECTS
    ├── print-properties.mjs         # bloc de ScriptProperties à recopier par projet
    └── dump-doc-structure.mjs       # introspection d'une note de réunion réelle
```

### 3.4 Chaîne de build

- **TypeScript**, `@types/google-apps-script`, `strict: true`.
- **esbuild** : `bundle: true`, `format: "iife"`, `globalName: "App"`, `target: "es2019"`, sortie `dist/{module}.gs`.
- **Loaders texte** pour l'UI : `loader: { '.html': 'text', '.css': 'text', '.js': 'text' }`.
- **Un seul fichier de sortie par module.** Aucun fichier `.html` séparé côté Apps Script.
- `tsc --noEmit` en étape distincte : esbuild efface les types sans les vérifier.

**Exposition des points d'entrée** — `footer` de chaque `build.mjs` :

```js
footer: {
  js: [
    'function doGet(e) { return App.doGet(e); }',
    'function doPost(e) { return App.doPost(e); }',
    'function onScanDriveTrigger() { return App.onScanDriveTrigger(); }',
    'function onScanMailTrigger() { return App.onScanMailTrigger(); }',
    'function onSyncMeetingNotes() { return App.onSyncMeetingNotes(); }',
    'function api_listActions(p) { return App.api.listActions(p); }',
    'function api_saveAction(p) { return App.api.saveAction(p); }',
    'function version() { return BUILD_INFO; }',
  ].join('\n')
}
```

> Toute fonction appelée par un trigger, `google.script.run` ou une webapp **doit** figurer dans ce footer. Cause n°1 de « fonction introuvable » après bundling.

**Traçabilité du déployé** — `banner` :

```js
banner: { js: `/**
 * ⚠️ CODE GÉNÉRÉ — NE PAS MODIFIER DANS L'ÉDITEUR APPS SCRIPT
 * Source : github.com/<user>/myassistant
 * Build   : ${gitSha} — ${buildDate}
 */
var BUILD_INFO = { sha: '${gitSha}', date: '${buildDate}' };` }
```

**Règle absolue : le flux est à sens unique.** Un correctif tapé dans l'éditeur sera écrasé au prochain collage. Report dans le repo le jour même impératif.

### 3.5 Déploiement — GitHub Action

```yaml
# .github/workflows/build.yml
name: Build
on:
  push:
    branches: [main]
permissions:
  contents: write
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
      - run: npm ci
      - run: npm run typecheck
      - run: npm run build
      - name: Commit les bundles
        run: |
          git config user.name "github-actions"
          git config user.email "actions@github.com"
          git add -f packages/*/dist/*.gs
          git diff --staged --quiet || git commit -m "build: bundles [skip ci]"
          git push
```

Trois URLs stables :

```
https://raw.githubusercontent.com/<user>/myassistant/main/packages/rag/dist/rag.gs
https://raw.githubusercontent.com/<user>/myassistant/main/packages/backlog/dist/backlog.gs
https://raw.githubusercontent.com/<user>/myassistant/main/packages/planner/dist/planner.gs
```

Procédure : ouvrir l'URL → `Ctrl+A` → `Ctrl+C` → coller → enregistrer → **créer une nouvelle version de déploiement** pour les webapps.

Si `raw.githubusercontent.com` est filtré par le proxy, le bouton *Copy raw file* de l'interface GitHub remplit le même office.

### 3.6 Manifeste, scopes, configuration

`appsscript.json` n'est pas transporté par le copier/coller. Le fichier versionné est la **référence**, à recopier manuellement.

À maintenir : `oauthScopes` (dont Gmail en lecture et gestion des labels), `advancedServices` (Docs API v1, Gmail), `runtimeVersion: "V8"`, `timeZone`, `webapp.access` / `webapp.executeAs`. `backlog`/`planner` sont passés de `drive.readonly` à `drive` (accès complet) le 2026-09 : leur bouton "Installation" (§3.8) doit pouvoir créer un classeur et le déplacer dans un dossier existant, ce que `drive.readonly` interdit — l'utilisateur devra ré-accepter le consentement Apps Script au prochain lancement après ce changement.

`ScriptProperties` à saisir **dans chacun des trois projets** ; `scripts/print-properties.mjs` génère le bloc à recopier.

### 3.7 Vérification préalable (à faire une fois)

Lever le doute sur `clasp` :

1. `script.google.com/home/usersettings` → l'API Apps Script est-elle activable côté utilisateur ?
2. Node et npm sont-ils installables sur le poste professionnel ? *(le vrai point de blocage habituel)*

Si oui aux deux, `clasp push` remplace §3.5 et l'inlining de l'UI (§4.9) devient facultatif.

### 3.8 Installation distribuée et découverte de config

**Un bouton "Installation" par module, coordonnés par un fichier partagé — pas un script central qui connaîtrait les trois schémas.** Deux versions antérieures ont été essayées et écartées :

1. Un bouton "Bootstrap" unique dans `rag` — ne pouvait créer que ce que `rag` connaît (les classeurs partagés + ses propres dossiers), jamais `MyAssistant_Backlog`/`MyAssistant_Planner`, puisque `bootstrapRag()` vivait dans le module `rag`, un projet Apps Script strictement indépendant de `backlog`/`planner`.
2. `scripts/bootstrap-myassistant.mjs`, un script Node/OAuth GCP qui, lui, connaissait les trois schémas à la fois pour tout créer en un seul passage — retiré le 2026-09 : il recréait exactement ce que `core/data`'s `ensureWorkbook`/`core/drive`'s `DriveIndex.ensureFolder` savent déjà faire nativement en Apps Script (aucun scope OAuth externe requis, l'écran de consentement Apps Script standard suffit), pour un coût réel : un outil de plus à maintenir hors du repo TypeScript, et un installateur à un clic devenait un installateur "ouvre un terminal, configure un Client ID OAuth GCP" — à l'opposé du but (rendre l'installation accessible à quelqu'un de moins technique que le mainteneur d'origine).

**Retenu : chaque module installe uniquement ce qu'il connaît, dans son propre écran Réglages, coordonnés via `myassistant-config.json` :**

- **`rag`** (`packages/rag/src/install/`, bouton "Installation" dans Réglages) : crée l'arborescence Drive complète et les deux classeurs partagés — c'est le seul module qui a besoin de connaître les dossiers globaux, et créer un dossier ne viole aucune frontière de schéma.
  ```
  MyAssistant/
    ├── MyAssistant_Reference, MyAssistant_Index   (classeurs partagés, à la racine — aucun module n'en est seul propriétaire)
    ├── Rag/       MyAssistant_Rag_Logs, Documents to scan, Meeting notes, Individual sources, Markdown GEM, Extracted content
    ├── Backlog/   (backlog y crée MyAssistant_Backlog lui-même)
    └── Planner/   (planner y crée MyAssistant_Planner lui-même)
  ```
  Enregistre directement les ScriptProperties de rag (`setConfigValues`, plus besoin de vérifier puis cliquer "Enregistrer" séparément) et publie les classeurs partagés + les ID des dossiers `Backlog/`/`Planner/` dans le fichier de découverte.
- **`backlog`** (`packages/backlog/src/install/`, bouton "Installation" dans Réglages) et **`planner`** (`packages/planner/src/install/`, bouton "Create a workbook for me" sur l'écran de connexion — visible même sans classeur actif, contrairement aux Réglages partagés qui exigent déjà un projet actif) créent chacun leur propre classeur (`ACTIONS` pour l'un, `Tasks`+`Resources` pour l'autre — `planner` réutilise `setupSampleSheet` pour le jeu d'exemple, pas une troisième copie) dans le dossier publié par `rag` — jamais l'inverse, aucun des deux n'a besoin de connaître le schéma de l'autre ni celui de `rag`. Si `rag` n'a pas encore été installé, le classeur est quand même créé (à la racine du Drive plutôt que dans le bon dossier) — jamais bloquant.
- **Découverte** (`core/drive`'s `DriveIndex.writeSharedConfig`/`discoverSharedConfig`) : chaque installation publie ses propres ID dans un fichier `myassistant-config.json` sur le Drive du compte — retrouvé **par nom**, jamais par ID. `writeSharedConfig` **fusionne** à l'existant plutôt que d'écraser : les trois installations sont indépendantes et peuvent s'exécuter dans n'importe quel ordre sans s'effacer l'une l'autre. `backlog`/`planner` ont aussi un bouton "Découvrir la config partagée" pour relire manuellement ce fichier et pré-remplir un champ (utile si un ID a été saisi à la main plutôt que via Installation).

**Limite qui reste incompressible** : `ScriptProperties` est cloisonné par projet Apps Script (§4.4) — aucune des trois installations n'élimine le geste d'ouvrir chacun des trois écrans Réglages au moins une fois. Sans `clasp`, il n'y a pas de mécanisme pour écrire une `ScriptProperty` d'un projet Apps Script depuis un autre — mais chaque bouton "Installation" écrit désormais directement les siennes, un seul clic par module au lieu de "vérifier les champs puis cliquer Enregistrer".

### 3.8bis `clasp` — activé pour le déploiement de test (compte perso), pas pour le compte employeur

DECISIONS.md D-011 : deux comptes Google cloisonnés, deux politiques différentes. Le déploiement de test (compte Google personnel) utilise `clasp push` depuis le 2026-08-09 ; le déploiement réel (compte Workspace de l'employeur) reste sur le flux manuel du §3.5/CLAUDE.md, en attente d'un retour architecte — la politique qui bloquerait `clasp` est attachée au **compte**, pas à la machine qui s'y connecte, donc rien ne raccourcit l'attente côté employeur en passant par un autre poste.

- Un `.clasp.json` par module (`packages/<module>/.clasp.json`, gitignoré — jamais l'ID de script de quiconque commité), `rootDir: "./dist"`.
- Chaque `build.mjs` copie désormais `appsscript.json` dans `dist/` (jamais lu par esbuild, seulement pour que `clasp push` le pousse en même temps que le bundle) — le flux manuel documenté dans `CLAUDE.md` continue, lui, de dire de le recopier à la main.
- `npm run push` (racine) pousse les trois modules ; `npm run push` dans un module n'en pousse qu'un.
- **Piège du premier push** : le fichier `.gs` unique déjà présent dans chaque projet (collé à la main jusqu'ici) doit être renommé pour correspondre au nom du bundle (`rag`/`backlog`/`planner`) *avant* le premier `clasp push`, sinon `clasp` crée un second fichier à côté de l'ancien — déclarations dupliquées (`doGet` et consorts), erreur à l'exécution. Un renommage, une seule fois par module.

---

## 4. Le module `core`

### 4.1 `config`

Zéro identifiant en dur. Tous les IDs en `ScriptProperties`, accesseur typé, validation au démarrage.

```ts
export interface AppConfig {
  referentielSpreadsheetId: string;
  indexSpreadsheetId: string;       // classeur MyAssistant_Index — voir §4.3bis
  ragSpreadsheetId: string;
  backlogSpreadsheetId: string;
  plannerSpreadsheetId: string;
  markdownFolderId: string;
  contentFolderId: string;          // corps de mails nettoyés
  scanFolderIds: string[];          // dossiers Drive balayés — notes de réunion incluses
  mailWindowDays: number;           // fenêtre glissante, défaut 120
  mailPermanentLabel: string;       // ex. 'PLM/Permanent'
  mailLabelPrefix: string;          // ex. 'PLM/'
  gemMaxFiles: number;              // plafond dur, défaut 10
  gemTokenBudgetPerFile: number;    // défaut 120_000 — voir §6.1
  gemTokenWarnRatio: number;        // défaut 0.70 — seuil d'alerte
  environment: 'dev' | 'prod';
}
export function getConfig(): AppConfig;
```

Jeu de propriétés `dev` distinct obligatoire.

> **Vérifier où atterrissent réellement les notes de réunion.** Selon le mode de création, Google les dépose parfois à la racine du Drive. Le dossier des notes doit être un dossier **explicite** de `scanFolderIds`.

### 4.2 `data` — accès Sheets générique

```ts
export interface Entity { id: string; createdAt: string; updatedAt: string; }

export class SheetRepository<T extends Entity> {
  constructor(spreadsheetId: string, sheetName: string, schema: Schema<T>);
  findAll(): T[];                       // un seul getValues(), mappé via en-têtes
  findById(id: string): T | null;
  findBy(predicate: (row: T) => boolean): T[];
  insert(entity: Omit<T, 'id'|'createdAt'|'updatedAt'>): T;
  insertMany(entities: Array<Omit<T, 'id'|'createdAt'|'updatedAt'>>): T[];
  update(id: string, patch: Partial<T>): T;
  updateMany(patches: Array<{ id: string } & Partial<T>>): void;  // un seul setValues()
  softDelete(id: string): void;
}
```

- **Mapping par nom d'en-tête**, jamais par index.
- `Schema<T>` déclare par champ : nom de colonne, type, sérialisation (dates ISO 8601, listes en CSV, objets en JSON).
- `updateMany` calcule la plage minimale englobante et effectue **une seule** écriture.
- Suppression = `status: 'deleted'`.

### 4.3 `referentiel`

Classeur **`MyAssistant_Reference`** — config curatée à la main, source de vérité partagée. Les registres générés par les scans (`DOCUMENTS`, `MEETINGS`, `THREADS`, `EMAILS`, `LINKS`) vivent dans un second classeur, **`MyAssistant_Index`** — voir §4.3bis pour pourquoi les deux sont séparés.

| Feuille | Rôle |
|---|---|
| `PROJECTS` | Découpage projet — voir §4.3.1 |
| `THEMES` / `SUBTHEMES` | Classification niveaux 1 et 2 |
| `SOFTWARE` | `code`, `label`, `publisher`, `role`, `migrationStatus` |
| **`DEPARTEMENTS`** | Sigles organisationnels — §4.3.2 |
| `PEOPLE` | Identité et rattachement — §4.3.3 |
| **`AFFECTATIONS`** | Gouvernance projet — §4.3.4 |
| `STATUSES` | Machines à états par domaine |
| `DOC_TYPES` | `code`, `label`, `mimeTypes`, `extractor` |
| `CLASSIFICATION_RULES` | Pré-classification par regex |
| `CLEANING_RULES` | Motifs de coupure des mails — §5.2 |

**Règles impératives :**

1. Les entités métier stockent **le `code`, jamais le libellé**.
2. Codes stables, majuscules, sans accent ni espace : `WINDCHILL`, `CATIA_V5R33`, `CIRCE`, `CAPITAL`, `VPM`, `ESI_TRANSFO_STEP_2`.
3. Accès via `CacheService` (TTL 6 h), clé versionnée, invalidation explicite à chaque écriture.

```ts
export class Referentiel {
  static projects(): Project[];
  static projectByGmailLabelId(labelId: string): Project | null;
  static themes(): Theme[];
  static subThemes(themeCode?: string): SubTheme[];
  static software(role?: SoftwareRole): Software[];
  static people(): Person[];
  static personByEmail(email: string): Person | null;
  static departements(): Departement[];
  static affectations(f?: AffectationFiltre): Affectation[];
  static personnesParProjet(projetCode: string, aDate?: string): Personne[];
  static statuses(domain: Domain): Status[];
  static documents(filter?: DocFilter): DocumentEntry[];
  static threads(filter?: ThreadFilter): ThreadEntry[];
  static resolve<T>(collection: string, code: string): T | null;
  static invalidateCache(): void;
}
```

#### 4.3.1 `PROJECTS` — et la projection Gmail

| Colonne | Description |
|---|---|
| `code` | `ESI_TRANSFO_STEP_2` |
| `label` | « ESI TRANSFO STEP 2 » |
| `scope`, `projectStatus`, `startDate`, `endDate` | Métadonnées |
| **`gmailLabelId`** | ID(s) du/des label(s) Gmail associé(s) au projet — colonne texte, plusieurs IDs séparés par des virgules (un projet peut avoir plusieurs labels, issue #9) ; un ID seul reste le cas particulier d'une liste à un élément, aucune migration de colonne n'a été nécessaire pour passer de l'un à l'autre |
| `gmailLabelName` | Nom(s) courant(s), pour information, même ordre/format que `gmailLabelId` |
| `spreadsheetId` | Classeur `Tasks`/`Resources` `planner` dédié à ce (sous-)projet — vide tant qu'aucun n'est associé (issue #9/#22) |
| `parentCode` | Code d'un autre `PROJECTS` dont celui-ci est le sous-projet — vide = projet racine (issue #22) |
| `milestonesSpreadsheetId` | Fichier externe des jalons directeurs, porté par la ligne du master project uniquement (issue #22) |

**Le référentiel est la source, Gmail est la projection.** `scripts/sync-gmail-labels.mjs` crée les labels manquants à partir de `PROJECTS`, renomme ceux dont le libellé a changé, et **signale** les labels existants sous `mailLabelPrefix` sans correspondance côté référentiel (sans jamais les supprimer). Il ne gère jamais qu'UNE entrée de la liste — celle qu'il reconnaît comme la sienne (nom mappé exact, ou préfixe `mailLabelPrefix`) — pour ne jamais écraser un label associé à la main depuis l'écran d'administration.

Trois points d'implémentation :

- **Stocker l'`id` du label, pas son nom** : l'ID survit au renommage. Un rattachement fondé sur le nom casserait silencieusement le jour où « ESI TRANSFO STEP 2 » devient « ESI TRANSFO — Étape 2 ».
- **Hiérarchie `PLM/{code}`** pour ne pas polluer la liste de labels personnels.
- **Plusieurs labels par projet** : `Referentiel.projectByGmailLabelId` cherche l'ID dans la liste de chaque projet, et `rag/mail/fetch.ts` interroge Gmail une fois par (projet, label) — pas de limite à un label géré par convention.

#### 4.3.2 `DEPARTEMENTS` — sigles organisationnels

| Colonne | Description |
|---|---|
| `code` | Sigle organisationnel, tel qu'utilisé en interne |
| `libelle` | Intitulé complet |
| `parent` | `code` du département parent, vide si racine |
| `entite` | Société / entité juridique de rattachement |
| `statut` | `actif` / `obsolete` |

Le champ `parent` rend la hiérarchie interrogeable : les sigles sont généralement emboîtés, et pouvoir remonter d'un cran permet de regrouper des interlocuteurs par direction sans ressaisie. `Referentiel.departementsEnfants(code)` parcourt l'arbre.

Les sigles évoluent lors des réorganisations : ne jamais supprimer un code, passer son `statut` à `obsolete`. Les affectations historiques doivent rester lisibles.

#### 4.3.3 `PERSONNES` — identité seule

| Colonne | Description |
|---|---|
| `code` | Identifiant stable |
| `nom`, `email` | Identité |
| `departementCode` | Référence `DEPARTEMENTS` |
| `entite` | Société — utile pour les intervenants externes |
| `metier` | Métier stable : « architecte données », « responsable outillage » |
| `statut` | `actif` / `inactif` |

> **Renommage `role` → `metier`.** L'ancienne colonne mélangeait deux notions incompatibles : le métier (stable, indépendant du projet) et la position dans une gouvernance (temporaire, propre à un projet). La seconde part dans `AFFECTATIONS`. Prévoir un script de migration.

#### 4.3.4 `AFFECTATIONS` — gouvernance par projet

Relation **plusieurs-à-plusieurs** : une personne intervient sur plusieurs projets, un projet mobilise plusieurs personnes, et le rôle diffère de l'un à l'autre. D'où une table d'association plutôt qu'une colonne.

| Colonne | Description |
|---|---|
| `id` | `AFF-xxxxxx` |
| `personneCode`, `projetCode` | Les deux extrémités |
| `role` | Rôle dans la gouvernance du projet : « pilote lot reprise historique », « référent Capital » |
| `perimetreType` | `logiciel` / `theme` / `sous_theme` / vide |
| `perimetreCode` | Code correspondant dans le référentiel |
| `dateDebut`, `dateFin` | `dateFin` vide = affectation en cours |
| `statut` | `actif` / `termine` |

**Le couple `perimetreType` / `perimetreCode` est le champ le plus utile au quotidien.** L'information exploitable n'est pas « X est sur ESI TRANSFO STEP 2 » mais « X est référent Capital ». C'est ce qui permet de savoir qui interroger sur un sujet précis sans reconstituer l'information de mémoire.

`dateFin` compte tout autant : sur une migration longue, les gens tournent. Savoir qui *était* référent en mars, quand on relit une décision de mars, a de la valeur.

**Non bloquant par construction.** `AFFECTATIONS` reflète la vision du pilote, pas l'organigramme officiel : tolérante aux trous, alimentée au fil de l'eau. Une personne sans affectation reste utilisable partout dans le système. Aucun traitement ne doit échouer sur une affectation manquante.

**Écrivain : `backlog`** (règle du §4.4). Les autres modules lisent.

**Accesseurs :**

```ts
static departements(): Departement[];
static departementsEnfants(code: string): Departement[];
static affectations(f?: { projetCode?: string; personneCode?: string; aDate?: string }): Affectation[];
static personnesParProjet(projetCode: string, aDate?: string): Personne[];
static projetsParPersonne(personneCode: string, aDate?: string): Projet[];
static referentPour(projetCode: string, perimetreType: PerimetreType, perimetreCode: string): Personne | null;
```

Le paramètre `aDate` permet d'interroger la gouvernance telle qu'elle était à une date donnée — indispensable à la relecture d'archives.

**Usages attendus :**

| Module | Usage |
|---|---|
| `backlog` | Contrôle de cohérence : une action rattachée au projet A mais assignée à quelqu'un qui n'y est pas affecté est **signalée, jamais rejetée**. Soit l'affectation manque, soit l'action est mal classée — les deux méritent d'être vus. |
| `backlog` | Proposition d'affectation lorsqu'une personne apparaît de façon récurrente sur un projet — même logique que la pré-classification : proposer plutôt que faire saisir. |
| `planner` | Filtrage des tâches par personne et par projet ; détection de surcharge. |
| `rag` | Signal secondaire de classification des fils : les `participants[]` résolus contre les affectations affinent le rattachement projet au-delà du seul label Gmail. |
| GEM | « Qui pilote la reprise historique ? » — question à laquelle un pilote transverse doit répondre vite, et que le GEM ne peut pas déduire des documents. |

```ts
export class Referentiel {
  static departements(): Departement[];
  static departementsEnfants(code: string): string[];
  static affectations(filtre?: { projetCode?: string; personneCode?: string;
                                 aDate?: string }): Affectation[];
  static personnesParProjet(projetCode: string, role?: RoleProjet): Personne[];
  static referentPour(projetCode: string, logicielCode: string): Personne[];
}
```

`aDate` interroge la gouvernance **telle qu'elle était** à une date donnée : relire une décision de mars suppose de savoir qui était référent en mars, pas aujourd'hui.

**Alimentation assistée.** Même principe que la pré-classification : quand `backlog` constate qu'une personne revient régulièrement sur un projet sans y être affectée, il propose l'affectation dans la file de travail plutôt que de la faire saisir. L'humain valide.

### 4.3bis `MyAssistant_Index` — les registres générés

**Second classeur partagé, distinct de `MyAssistant_Reference`.** La règle qui place une entité dans un classeur partagé plutôt que dans celui d'un module reste celle du §4.3 : dès qu'une entité est lue par plus d'un module, deux registres signifieraient deux hashes et deux vérités sur le même fichier. Mais partagé ne veut pas dire même classeur que la config : `PROJECTS`/`THEMES`/`CLASSIFICATION_RULES` sont **curatés à la main**, changent rarement, et se relisent facilement d'un coup d'œil ; `DOCUMENTS`/`THREADS`/`EMAILS`/`LINKS` sont **générés à chaque scan**, ne sont jamais édités directement, et grossissent sans borne (§6.1 : des centaines, potentiellement des milliers de lignes). Les mélanger dans un seul classeur rend la config de plus en plus pénible à parcourir à mesure que l'index grossit — d'où la séparation, `INDEX_SPREADSHEET_ID` en plus de `REFERENTIEL_SPREADSHEET_ID`.

| Feuille | Rôle |
|---|---|
| `DOCUMENTS` | Registre de tous les documents — §4.3.5 |
| `MEETINGS` | Métadonnées de réunion — §4.3.6 |
| **`THREADS`** | Registre des fils de discussion — §4.3.7 |
| **`EMAILS`** | Messages, curseur d'incrémental — §4.3.8 |
| `LINKS` | Graphe inter-entités — §4.5 |
| **`VOLUMETRIE`** | Historique de volumétrie par génération — §6.3 |

`core/referentiel`'s `Referentiel` façade expose les deux classeurs de façon uniforme (`Referentiel.projects()` lit `MyAssistant_Reference`, `Referentiel.documents()` lit `MyAssistant_Index`) — l'appelant n'a jamais à savoir lequel, seul `core/config` connaît les deux IDs.

#### 4.3.5 `DOCUMENTS`

**Le registre vit dans `MyAssistant_Index`, pas dans le classeur de `rag`, ni dans `MyAssistant_Reference`.** Dès qu'une entité est lue par plus d'un module, elle appartient à un classeur partagé (§4.3bis). Deux registres signifieraient deux hashes et deux vérités sur le même fichier.

| Colonne | Description |
|---|---|
| `id` | `DOC-xxxxxx` |
| `driveId`, `url`, `title`, `mimeType` | Identification |
| `typeCode` | `NOTE_REUNION`, `PRESENTATION`, `SPEC`… |
| `projectCode`, `themes[]`, `subThemes[]`, `software[]` | Classification |
| `documentDate`, `author` | Métadonnées source |
| `contentHash`, `scanDate`, `scanStatus` | Suivi d'extraction |
| `documentStatus` | `active` / `obsolete` / `superseded` |
| `replacedBy` | `DOC-xxxxxx` ou vide |
| `confidentiality` | `normal` / `restricted` |
| `writable` | Droits d'écriture constatés |
| `resume` | **Une phrase** — alimente `INDEX.md` |
| `synthese` | **10 à 15 lignes** — voir §6.2 |
| `niveauInjection` | `integral` / `synthese` / `index_seul` |
| `tokensIntegral`, `tokensSynthese` | Volumétrie estimée |

Un document `restricted` est enregistré et classé mais **exclu de la génération Markdown**, donc du GEM.

#### 4.3.6 `MEETINGS`

Une note de réunion est un document ; une réunion n'en est pas un.

`id` (`MTG-`), `docId`, `series`, `date`, `participants[]`, `projectCode`, `eventId` (optionnel, jamais requis).

#### 4.3.7 `THREADS`

| Colonne | Description |
|---|---|
| `id` | `THR-xxxxxx` |
| `gmailThreadId` | Identifiant Gmail |
| `subject` | Objet du fil |
| `summary` | **Une phrase** — alimente `INDEX.md` |
| `synthese` | **10 à 15 lignes** — décisions, chiffres, points ouverts. Voir §6.2 |
| `projectCode` | Résolu depuis le label Gmail |
| `themes[]`, `subThemes[]`, `software[]` | Classification |
| `participants[]` | Codes `PEOPLE` — non résolus en champ libre |
| `startDate`, `lastMessageDate` | Bornes du fil |
| `messageCount`, `lastHistoryId` | **Détection de changement** — voir §4.7 |
| `contentFileId` | Fichier Drive du contenu nettoyé |
| `regime` | `window` / `permanent` |
| `confidentiality` | `normal` / `restricted` — **défaut `restricted`** |
| `scanStatus`, `scanDate` | Suivi |
| `niveauInjection` | `integral` / `synthese` / `index_seul` — voir §6.2 |
| `tokensIntegral`, `tokensSynthese` | Volumétrie estimée |

Sans `summary`, l'`INDEX.md` est illisible : un objet de mail seul ne dit pas de quoi le fil traite.

#### 4.3.8 `EMAILS`

Sert de **curseur d'incrémental** : elle indique où l'on s'est arrêté dans chaque fil.

`id` (`MSG-`), `threadId` (`THR-`), `gmailMessageId`, `sender`, `date`, `hasAttachments`, `extractionDate`.

Aucun corps de message en cellule — le contenu nettoyé du fil part sur Drive.

### 4.4 `ids` — identifiants globaux

```
Format : {PREFIXE}-{SEQUENCE}       ex. DOC-000412, THR-000073, ACT-000087
```

| Préfixe | Entité | Module écrivain |
|---|---|---|
| `DOC` | Document | `rag` |
| `CHK` | Chunk | `rag` |
| `THR` | Fil de discussion | `rag` |
| `MSG` | Message | `rag` |
| `AFF` | Affectation | `backlog` |
| `MTG` | Réunion | `backlog` |
| `ACT` | Action | `backlog` |
| `TSK` | Tâche de planning | `planner` |
| `DEC` | Décision | `backlog` |
| `RSK` | Risque | `backlog` |
| `AFF` | Affectation | `backlog` |
| `LNK` | Lien | **les trois** — voir ci-dessous |

**Contrainte majeure : `PropertiesService` et `LockService` sont cloisonnés par projet Apps Script.** Trois projets standalone = trois jeux de propriétés et trois verrous mutuellement aveugles, alors même que les trois peuvent écrire dans le même classeur partagé (`MyAssistant_Index`, pour `LINKS` — §4.3bis).

**Règle — un type d'entité, un seul module écrivain.** Les séquences étant cloisonnées par préfixe, aucune collision n'est possible tant que la règle tient.

**Exception `LNK`, écrit par les trois.** L'identifiant est **dérivé du contenu** :

```ts
// LNK-{hash court de sourceId|relation|targetId}
static linkId(s: string, r: Relation, t: string): string {
  const d = Utilities.computeDigest(
    Utilities.DigestAlgorithm.MD5, `${s}|${r}|${t}`
  );
  return 'LNK-' + d.slice(0, 6)
    .map(b => (b & 0xff).toString(16).padStart(2, '0')).join('');
}
```

Plus de compteur, plus de verrou inter-projets, et **l'idempotence est acquise par construction** : la même arête produit toujours le même ID.

`next` et `nextBatch` restent protégés par `LockService.getScriptLock()` (timeout 30 s) contre la concurrence **intra-projet**. `nextBatch` réserve N valeurs sous un seul verrou : usage systématique en lot.

### 4.5 `links` — le graphe

Feuille `LINKS`. C'est la pièce qui casse les silos.

`id` (`LNK-{hash}`), `sourceId`, `targetId`, `relation` (`derived_from`, `addresses`, `blocks`, `documents`, `replaces`, `mentions`), `createdAt`, `createdBy`.

```ts
export class LinkGraph {
  static link(sourceId: string, targetId: string, relation: Relation): void;  // idempotent
  static neighbors(id: string, relation?: Relation): LinkedEntity[];
  static backlinks(id: string, relation?: Relation): LinkedEntity[];
  static unlink(sourceId: string, targetId: string, relation: Relation): void;
}
```

Cas d'usage attendus : `ACT-xxx --derived_from--> THR-xxx` (action née d'un mail), `TSK-xxx --documents--> THR-xxx` (report de jalon justifié par un fil), `DEC-xxx --derived_from--> MTG-xxx`.

### 4.6 `jobs` — traitement par lots

```ts
export interface JobHandler<T> {
  name: string;
  enumerate(): T[];
  process(item: T): void;
  batchSize: number;
  maxRuntimeMs: number;               // ex. 4 min, marge de sécurité
}
export class JobRunner { static run<T>(handler: JobHandler<T>): JobResult; }
```

1. Curseur persisté en `ScriptProperties` (`job:{name}:cursor`).
2. Boucle jusqu'à épuisement du lot **ou** dépassement de `maxRuntimeMs`.
3. Sauvegarde du curseur et sortie propre ; le trigger suivant reprend où il s'est arrêté.
4. Une erreur sur un item **n'interrompt pas le lot** : journalisée, item marqué `error` avec compteur de tentatives. Au-delà de 3 → quarantaine.
5. `JobResult` remonte : traités, échecs, restants, durée.

> Quotas comptés par utilisateur : les trois modules puisent dans la même enveloppe. Décaler les triggers plutôt que les faire coïncider. Les jobs Drive et Gmail de `rag` sont deux jobs distincts, à ne pas déclencher simultanément.

### 4.7 `drive` et détection de changement

```ts
export class DriveIndex {
  static contentHash(extractedText: string): string;   // MD5 du TEXTE, pas des octets
  static hasChanged(docId: string, newText: string): boolean;
  static writeMarkdown(folderId: string, filename: string, content: string): string;
  static writeContent(folderId: string, filename: string, content: string): string;
  static isWritable(fileId: string): boolean;
}
```

**Documents — hasher le texte extrait et normalisé, jamais les octets.** `backlog` écrit des named ranges dans les notes de réunion ; un hash binaire déclencherait un re-scan à chaque écriture. Bénéfice collatéral : un reformatage sans changement de fond ne déclenche plus rien.

> Normalisation agressive au départ (texte brut, espaces réduits, aucune métadonnée) : tout élément qui bouge seul — horodatage de révision, numérotation automatique — provoquerait un re-scan en boucle. Desserrer ensuite si des changements réels passent inaperçus.

**Fils de discussion — la détection ne porte pas sur le contenu.** Un fil est un objet vivant : trois messages aujourd'hui, huit dans un mois. Comparer `messageCount` et `lastHistoryId` suffit à savoir qu'il a bougé, sans ré-extraire quoi que ce soit. Le re-traitement est ensuite **incrémental** : seuls les `gmailMessageId` absents de `EMAILS` sont extraits.

**URLs stables du GEM :** `writeMarkdown` **écrase le contenu d'un fichier existant** (`file.setContent()`) et n'en crée un que s'il n'existe pas. Jamais supprimer/recréer : cela changerait l'ID Drive et casserait silencieusement l'alimentation du GEM.

### 4.8 `log` et `errors`

- Journal en feuille `LOGS`, rotation à 10 000 lignes.
- Écriture **bufferisée**, vidée en fin d'exécution en un `setValues`.
- Erreurs typées : `ConfigError`, `SchemaError`, `LockTimeoutError`, `ExtractionError`, `ReferentielError`, `DocsApiError`, `GmailApiError`.
- Toute exception non capturée dans un trigger déclenche un mail récapitulatif. Un scan silencieusement cassé pendant trois semaines, c'est trois semaines de contexte perdu pour le GEM.

### 4.9 `ui` — convention de couche client

```
src/ui/
├── index.html      # structure + placeholders /*__CSS__*/ et /*__JS__*/
├── styles.css
└── client.js
```

Le découpage préserve coloration, linting et autocomplétion côté VSCode. L'assemblage a lieu à la compilation.

```ts
import html from './ui/index.html';
import css  from './ui/styles.css';
import js   from './ui/client.js';

export function doGet(): GoogleAppsScript.HTML.HtmlOutput {
  const page = html.replace('/*__CSS__*/', css).replace('/*__JS__*/', js);
  return HtmlService.createHtmlOutput(page)
    .setTitle('Backlog')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
```

Obligations : **`<base target="_top">`** ; `.setXFrameOptionsMode()` explicite ; **aucune balise `<form>`** ; DHTMLX depuis CDN, jamais bundlé ; contrat client↔serveur typé via les fonctions `api_*`.

---

## 5. Spécifications par module

### 5.1 `rag` — découvreur unique, source Drive

**`rag` découvre et enregistre TOUS les documents, notes de réunion comprises.** Une seule logique de découverte : le **balayage des dossiers Drive** déclarés dans `scanFolderIds`.

> **Découverte par agenda : écartée.** Elle aurait imposé de balayer toutes les réunions passées et à venir pour ne rien manquer, et de fonder la découverte sur l'objet le plus fragile de la chaîne : une série modifiée, une réunion annulée, une invitation retirée, et l'événement disparaît alors que le document subsiste. Le Drive, lui, ne perd jamais un fichier.

**Limite connue et assumée** : le balayage ne voit que ce qui est dans les dossiers déclarés. Un document — note de réunion comprise — partagé individuellement (sans accès au dossier qui le contient) n'apparaîtra pas. Parade retenue : un raccourci Drive, créé vers la cible par son ID/URL — un raccourci ne nécessite qu'un accès lecture sur le fichier visé, jamais sur son dossier parent, ce qui contourne la restriction propre à l'UI Drive elle-même ("Ajouter un raccourci" y exige de voir le fichier dans "Partagés avec moi"). Exposé dans l'onglet "Documents" de la webapp de contrôle (panneau "Sources individuelles" : coller une URL/ID, choisir document ou note de réunion — voir `packages/rag/src/sources/index.ts`), pas seulement au clic-droit Drive. Deux dossiers de destination, un raccourci = un fichier (pas une série) : `curatedFolderId` pour un document quelconque, `meetingNotesFolderId` pour une note — ce dernier doit déjà figurer dans `scanFolderIds`, puisqu'il reçoit aussi de vraies notes prises en direct.

**Traitement :**

- Chaque document produit des **chunks** (`CHK-`) : un chunk = une slide, une page, une section de titre. Conserver `ancre` (n° de slide/page, titre) — c'est ce qui permet de citer une source en réunion.
- Front-matter obligatoire en tête de chaque bloc Markdown (voir §5.4).
- **Markdown à deux étages** : un `INDEX.md` toujours chargé dans le GEM, plus un Markdown par axe thématique.
- **Exclusion systématique des entrées `restricted`.**
- **Pré-classification par règles** (`CLASSIFICATION_RULES`) avant validation humaine : l'humain corrige au lieu de saisir.
- **`rag` est en lecture seule sur les documents. Toujours.**

### 5.2 `rag` — source Gmail, ingestion par fils

**L'unité d'ingestion est le fil (`THREADS`), jamais le message isolé ni la concaténation par projet.**

Trois raisons : un message pris seul recite l'intégralité de l'échange, produisant autant de copies imbriquées que de réponses ; un fil est une unité de sens réelle (« la discussion sur le mapping d'attributs ») là où « les mails de mars » n'en est pas une ; et surtout un fil est un **objet adressable** — il a un ID, donc il peut être cité par le GEM et lié dans le graphe. Une concaténation ne peut être ni l'un ni l'autre.

#### 5.2.1 Périmètre — fenêtre **et** promotion

La fenêtre glissante (`mailWindowDays`) est un filtre de **volume**. Elle ne dit rien de la **valeur** : un arbitrage rendu il y a quatre mois vaut autant qu'au premier jour, et 80 % des mails ne valent rien à aucune date.

Le risque propre à la fenêtre seule est l'**amnésie non observable** : le GEM répond différemment le mois suivant sans que rien ne le signale.

Trois mécanismes combinés :

1. **Fenêtre glissante** — `mailWindowDays` (défaut 120), régime `window`.
2. **Promotion** — tout fil portant le label `mailPermanentLabel` est ingéré sans condition d'ancienneté et ne sort jamais du corpus. Régime `permanent`. Geste manuel de deux secondes, posé au moment où l'on sait que le fil compte.
3. **Journalisation des sorties** — chaque exécution consigne le nombre et la liste des fils sortis de la fenêtre, affichés dans la webapp de contrôle. La perte devient observable, donc repêchable.

> Ce qui mérite d'être permanent mérite souvent d'être une entrée `DECISIONS`. Un arbitrage reformulé en trois lignes structurées vaut plus pour le GEM que le fil brut. Le mail reste la source, la décision devient l'entité.

#### 5.2.2 Garde-fous — le mail est la source la plus risquée

Les documents sont écrits pour être lus par plusieurs personnes. Les mails contiennent des appréciations sur des collègues, des tensions entre entités, du RH, et des pièces jointes potentiellement sensibles au regard de l'export control.

- **Liste blanche d'expéditeurs et de domaines**, jamais de liste noire. Un mail hors périmètre n'entre pas.
- **`confidentiality` par défaut à `restricted`** pour tout fil — l'inverse du régime des documents. Passage à `normal` uniquement si le fil porte un label de projet reconnu. On n'inclut que ce qui est explicitement qualifié.
- **Aucune pièce jointe ingérée automatiquement.** `hasAttachments` est enregistré à titre de signal. Une pièce jointe intéressante se dépose manuellement dans un dossier de scan Drive : elle repasse alors par §5.1 avec sa classification.
- Garder à l'esprit qui pourrait, un jour, accéder aux Markdown déposés sur le Drive.

#### 5.2.3 Nettoyage

Trois traitements, dans cet ordre :

1. **Déduplication par `gmailThreadId`** — une entrée par fil.
2. **Retrait du texte cité** — blocs `>`, en-têtes de réponse (« De : … Envoyé : … », « Le … a écrit : »). Ne conserver que le contenu neuf de chaque message.
3. **Coupe des signatures et mentions légales** — volume considérable et sans valeur sur un compte d'entreprise.

**Les motifs de coupure vivent dans la feuille `CLEANING_RULES`** (`type`, `pattern`, `active`, `comment`), pas en dur dans le code.

> Il n'existe aucun format standard de bloc cité : Gmail, Outlook et les clients mobiles produisent chacun leur balisage, et le français ajoute ses variantes. Ne pas viser l'exhaustivité — une heuristique correcte sur les correspondants réels suffit, et le pire cas est un peu de redondance, pas une perte de données. D'où la configuration en feuille, ajustable à l'observation.

#### 5.2.4 Classification et rattachement

- `projectCode` résolu via `gmailLabelId` → `Referentiel.projectByGmailLabelId()`. **Jamais par comparaison de noms.**
- Thèmes, sous-thèmes et logiciels par `CLASSIFICATION_RULES`, comme pour les documents.
- `participants[]` résolus contre `PEOPLE` ; non résolus conservés en champ libre et signalés.
- `summary` en une phrase, obligatoire — sans lui l'`INDEX.md` est inexploitable.

#### 5.2.5 Incrémental

- Détection de changement par `messageCount` + `lastHistoryId` (§4.7).
- Extraction limitée aux `gmailMessageId` absents de `EMAILS`.
- Job distinct de celui du Drive, curseur propre, triggers décalés.

### 5.3 `backlog` — consommateur du registre *(priorité haute)*

**`backlog` ne découvre rien.** Il lit `DOCUMENTS`, filtre sur `typeCode = NOTE_REUNION`, et extrait les tâches. La découverte appartient à `rag`.

**Les tâches natives de Google Docs sont conservées.** Elles apportent ce qu'une convention maison n'apportera jamais : aucune convention à enseigner (une convention non respectée est une convention morte) ; l'assigné reçoit la tâche dans **ses** Google Tasks et son agenda, donc la relance est externalisée ; la case à cocher fournit un statut binaire fiable sans code ; assigné et échéance sont des chips structurés, pas du texte libre.

Ce qu'elles ne donnent pas — et qui définit le périmètre de l'app : classification, lien vers le planning, historique, statuts intermédiaires, vue consolidée multi-réunions.

**Répartition — une donnée, un propriétaire :**

| Donnée | Propriétaire | Sens de synchro |
|---|---|---|
| Texte de l'action | Doc | Doc → app |
| Assigné, échéance | Doc | Doc → app |
| Fait / pas fait (case) | Doc | Doc → app |
| Classification, liens, statut riche, historique | App | App uniquement |

Aucune synchronisation bidirectionnelle : rien à arbitrer, aucun conflit possible.

**Implémentation :**

1. **Lire le document, pas l'API Tasks.** L'API Tasks ne restitue que les tâches assignées à soi — rédhibitoire pour un pilote transverse.
2. **Service avancé Docs (API v1)**, pas `DocumentApp` : ce dernier gère mal les smart chips. L'API v1 expose les éléments `person` avec leur email → résolution du pilote contre `PEOPLE`.
3. **Métadonnées de réunion tirées du document**, par ordre de préférence : chips d'en-tête → convention de nommage du titre (« Série — AAAA-MM-JJ ») → recherche Calendar ciblée sur ± 1 jour comparant les pièces jointes au `driveId`. **L'agenda est un enrichissement facultatif.**
4. **Ancrage idempotent par named range.** Pas de marqueur textuel `[#ACT-xxx]` : le texte de l'item natif est synchronisé vers les Google Tasks de l'assigné, un marqueur polluerait sa liste. Named range sur le paragraphe via `documents.batchUpdate`, nommé `ACT-000087`.
5. **Fallback si `writable = false`** : créer l'action, identifier par hash normalisé du texte + `docId`, journaliser. Idempotence dégradée, synchro préservée.
6. Lien `ACT-xxx --derived_from--> MTG-xxx`. Une action saisie manuellement depuis un fil de mail crée `ACT-xxx --derived_from--> THR-xxx`.
7. **Fenêtre d'exécution hors heures de réunion** (fin de journée).
8. **`backlog` est le seul module autorisé à écrire dans un document.**

> **Préalable obligatoire.** La représentation des checklists dans `documents.get` (glyphe, marquage du coché, position du chip personne) a évolué plusieurs fois. Dumper le JSON brut d'une note réelle via `scripts/dump-doc-structure.mjs` et écrire le parser contre la structure observée, jamais supposée.

### 5.4 `planner`

**`planner` utilise `core/config` et `core/data` comme les deux autres modules.** Toute configuration locale (`service/config.ts` ou équivalent) est un résidu de portage à supprimer, pas un arbitrage.

> Motif : §5.4 fait vivre les dépendances de tâches dans `LINKS`, feuille de `MyAssistant_Index` (§4.3bis). Un `planner` autonome devrait soit renoncer au graphe — donc à l'objectif central du §2 — soit redéclarer `referentielSpreadsheetId` **et** `indexSpreadsheetId` de son côté, ce qui n'est pas de l'isolation mais de la duplication. Il consomme par ailleurs `PROJECTS`, `PEOPLE`, `AFFECTATIONS`, `SOFTWARE`, `THEMES`, `STATUSES` (référentiel), les registres `DOCUMENTS` / `THREADS` (index) / `ACTIONS` (backlog), et l'essentiel de la boîte à outils (`SheetRepository`, `IdGenerator`, `LinkGraph`, `JobRunner`, `log`, `errors`). Le besoin de partager `planner` sans ouvrir les classeurs partagés se traite par une vue en lecture seule ou un export, pas par une amputation de l'architecture.

- Une tâche GANTT référence les actions, documents et fils qui la justifient via `LinkGraph`.
- Au clic sur une tâche, panneau latéral : actions ouvertes rattachées, note de réunion fixant le jalon, fil de mail actant un report. C'est ce couplage qui justifie une webapp DHTMLX plutôt qu'un Sheet avec mise en forme conditionnelle.
- Filtrage par personne et par projet via `Referentiel.personnesParProjet()`.
- Le modèle DHTMLX est un **modèle de présentation** : ne jamais persister le format brut. Mapper explicite `TaskEntity ↔ DhtmlxTask` dans `ui/gantt-adapter.js`.
- Dépendances dans `LINKS`, relation `blocks`.
- **Détection de cycle obligatoire** avant enregistrement d'une dépendance.
- Chemin critique calculé côté serveur (`scheduling/`), testable hors GAS.

### 5.6 `rag` — webapp de contrôle et tableau de bord

Seule interface du module. Elle remplace le menu `onOpen` perdu avec les projets standalone, et porte le pilotage de la volumétrie.

**Bloc 1 — Exploitation**

- Boutons : lancer un scan Drive, lancer un scan Gmail, régénérer les Markdown.
- État du dernier job par source : traités / échecs / restants / durée / horodatage.
- File de quarantaine (≥ 3 échecs) avec le motif, et bouton de relance unitaire.
- Fils sortis de la fenêtre à la dernière exécution, avec lien Gmail — c'est le moment de les promouvoir en `permanent`.
- Documents et fils non classés (`projectCode` vide) : file de travail de classification.

**Bloc 2 — Volumétrie** *(voir §6)*

- **Une jauge par fichier Markdown** : tokens estimés / budget, code couleur au seuil `gemTokenWarnRatio`. Compteur `n/10` des fichiers générés.
- **Répartition** des tokens par source (Drive / Gmail), par projet, par thème.
- **Top 15 des entités les plus lourdes**, triable, avec action directe : basculer `niveauInjection` en `synthese` ou `index_seul`. C'est l'écran qui rend le budget actionnable plutôt que constaté.
- **Tendance** : courbe issue de `VOLUMETRIE` (§6.3). Savoir qu'on est à 65 % est peu utile ; savoir qu'on a pris 8 points en un mois l'est beaucoup plus — c'est ce qui donne le délai avant saturation.
- Compteurs de contrôle : entités `restricted` exclues, `obsolete` / `superseded` exclues, entités sans `summary`.

**Contraintes** : lecture seule sur les données métier hormis `niveauInjection` et la promotion de fils ; aucune régénération automatique déclenchée par un affichage ; toute action longue passe par `JobRunner`, jamais dans le cycle de requête.

### 5.7 Front-matter — format commun

```markdown
---
id: THR-000073
title: Mapping attributs CIRCE → Capital
source: gmail                       # gmail | drive
url: https://mail.google.com/...
type: thread
participants: [MARTIN_J, DUPONT_S]
start_date: 2026-02-18
last_message_date: 2026-03-04
message_count: 7
scan_date: 2026-08-06
project: ESI_TRANSFO_STEP_2
themes: [PLM, DATA_MIGRATION]
sub_themes: [REPRISE_HISTORIQUE]
software: [CIRCE, CAPITAL]
regime: permanent                   # window | permanent
niveau_injection: integral          # integral | synthese | index_seul
status: active                      # active | obsolete | superseded
replaced_by: null
---
```

Instruction à intégrer au GEM : en cas de contradiction entre sources, privilégier la date la plus récente **et signaler explicitement la contradiction**.

---

## 6. Budget contextuel du GEM

Contrainte omise dans les révisions précédentes, et pourtant structurante : toute la conception « deux étages » repose sur un plafond qui n'avait jamais été chiffré.

### 6.1 Les deux limites, et laquelle mord en premier

| Limite | Valeur | Effet |
|---|---|---|
| **Fichiers dans la base de connaissance d'un GEM** | **10** | Mord en premier. Dicte le découpage Markdown. |
| Contexte du modèle | ~1 M tokens (offres payantes) | ≈ 3,5 M caractères en français |

**Découpage imposé par le plafond de 10 :** 1 `INDEX.md` + 8 Markdown thématiques + 1 de réserve.

**Ordre de grandeur à vérifier tôt** : 500 documents à ~2 500 tokens (un deck de 20 slides extrait) représentent déjà ~1,25 M tokens, avant les fils de mail. La saturation n'est pas une hypothèse lointaine.

> **Trois points à vérifier sur le compte réel avant de dimensionner**, plutôt que de les supposer :
> 1. Les limites ci-dessus datent de 2024-2025 et l'accès aux fichiers dans les Gems a d'abord été restreint aux offres Business/Enterprise. Confirmer ce qui s'applique.
> 2. **Un Gem charge-t-il l'intégralité de ses fichiers en contexte, ou fait-il une récupération sélective en interne ?** La différence est décisive pour le dimensionnement. Test : placer une information distinctive au milieu d'un gros Markdown et la demander au GEM, en faisant croître le fichier.
> 3. La qualité de récupération se dégrade quand le contexte est rempli à ras bord — l'information au milieu d'un très long contexte ressort moins bien que celle des extrémités. **Viser 60 à 70 % du budget, pas 95 %**, et ordonner chaque Markdown avec l'essentiel en tête et en fin de fichier.

### 6.2 Compression à deux niveaux

**La compression bat la sélection : mieux vaut tout garder en condensé que garder peu en intégral.** Chaque entité (`DOCUMENTS`, `THREADS`) porte donc trois représentations :

| Niveau | Contenu | Destination |
|---|---|---|
| `summary` | Une phrase | `INDEX.md` — toujours présent |
| `synthese` | 10 à 15 lignes : décisions, chiffres, points ouverts, personnes | Markdown thématique |
| Contenu intégral | Chunks avec ancres | Markdown thématique |

`niveauInjection` arbitre par entité :

- `integral` — récent, ou marqué important, ou `regime: permanent`.
- `synthese` — par défaut au-delà d'un seuil d'ancienneté. Divise le volume par cinq à dix sans perdre l'essentiel.
- `index_seul` — l'entité reste citable et adressable, seul son `summary` est injecté.

Le passage `integral` → `synthese` est automatique par règle d'ancienneté, et **surchargeable manuellement** depuis le tableau de bord (§5.6). Même mécanisme de promotion que pour les fils de mail.

**État d'implémentation** : le niveau « Contenu intégral » est en place côté `rag` (`packages/rag/src/discovery/index.ts` : chunks avec ancres pour Sheets/Slides — un chunk sans ancre pour Docs/PDF, faute de pagination exploitable à coût raisonnable — texte nettoyé déposé sur Drive via `CONTENT_FOLDER_ID`, pointeur `DOCUMENTS.contentFileId`, relu tel quel par `renderer/index.ts` sans ré-extraction). `summary` existe (`THREADS.summary`, saisie manuelle — aucun appel modèle, §1). **`synthese` et `niveauInjection` restent à faire** : toute entité est aujourd'hui injectée en intégral, sans dégressif par ancienneté ni garde-fou de budget par fichier (§6.3, feuille `VOLUMETRIE` comprise) — chantier « 8 bis » du §9, non commencé.

### 6.3 Mesure et garde-fous

**Mesurer, pas supposer.** À chaque génération de Markdown :

```ts
// Français : ~3,5 caractères par token. Estimation volontairement conservatrice.
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 3.5);
}
```

- `tokensIntegral` et `tokensSynthese` stockés par entité, recalculés à chaque extraction.
- **Échec bruyant au dépassement de `gemTokenBudgetPerFile`** — jamais de troncature silencieuse. Le job échoue, journalise le fichier fautif et les entités les plus lourdes, et alerte. Même principe que la journalisation des sorties de fenêtre : rendre la perte observable.
- **Alerte au franchissement de `gemTokenWarnRatio`** (70 %) : il reste alors de la marge pour basculer des entités en `synthese`.
- Refus de générer un onzième fichier : `gemMaxFiles` est un plafond dur.

**Feuille `VOLUMETRIE`** — une ligne par fichier et par génération : `date`, `fichier`, `nbEntites`, `tokensEstimes`, `ratioBudget`, `nbIntegral`, `nbSynthese`, `nbIndexSeul`. C'est la source de la courbe de tendance, et la seule façon de connaître le délai avant saturation.

### 6.4 GEMs scopés

Le découpage multi-GEM passe d'élégant à nécessaire : **un GEM par axe** (Windchill, CATIA/VPM, Capital/CIRCE, transverse), chacun avec ses 10 fichiers et son propre budget.

Double bénéfice : la capacité totale est multipliée, et la pertinence des réponses s'améliore — un contexte restreint au bon périmètre produit de meilleures réponses qu'un contexte exhaustif.

`renderer/` doit donc produire des jeux de Markdown par **scope**, la table de correspondance scope → thèmes/logiciels vivant dans le référentiel et non dans le code.

### 6.5 Exclusions

Exclues de toute génération, sans exception : entités `restricted`, `obsolete`, `superseded`, `deleted`. Une règle d'ancienneté s'applique aux documents comme aux mails, avec le même mécanisme de promotion pour ce qui doit survivre.

---

## 7. Entités à créer

**`DECISIONS`** — `id`, `date`, `objet`, `decision`, `alternatives_ecartees`, `motif`, `decideur`, `projetCode`, `logiciels[]`, `sourceId` (`DOC-`, `MTG-` ou `THR-`). Écrivain : `backlog`.
Dans huit mois, quand on demandera pourquoi tel arbitrage a été rendu, c'est le seul document qui sauve. Input de qualité exceptionnelle pour le GEM, et destination naturelle des fils promus en `permanent`.

**`RAID`** — `id`, `type` (`risque`/`hypothese`/`issue`/`dependance`), `libelle`, `probabilite`, `impact`, `mitigation`, `proprietaire`, `statut`, `dateRevue`. Écrivain : `backlog`.

Hors périmètre immédiat : une **matrice d'interfaces** (quel outil échange quelle donnée, dans quel format, à quelle fréquence — la question CATIA V5/VPM ↔ Capital est typiquement là où ce type de projet déraille) et un **inventaire des objets à migrer** avec volumétrie et taux de qualité. Sur du legacy de 35 ans, la qualité de données est presque toujours le chemin critique réel, pas l'outillage.

---

## 8. Règles d'or

1. **Aucun ID de fichier, de classeur ou de label en dur** — tout passe par `core/config` ou le référentiel. **Les trois modules utilisent `core/config`, sans exception.**
2. **Aucun accès direct à `SpreadsheetApp` hors de `core/data`.**
3. **Aucun libellé stocké** dans une entité métier — uniquement des codes du référentiel, y compris les sigles de département.
3 bis. **Aucune configuration locale à un module** — les trois passent par `core/config`.
3 ter. **Aucun traitement ne doit échouer sur une affectation manquante** — `AFFECTATIONS` signale, ne bloque jamais.
4. **Aucun rattachement par nom de label Gmail** — toujours par `gmailLabelId`.
5. **Aucune boucle contenant `getValue()` / `setValue()`.**
6. **Aucune séquence lecture→écriture sans `LockService`** (protection intra-projet).
7. **Un type d'entité, un seul module écrivain.** Entité multi-écrivains → identifiant dérivé du contenu.
8. **`rag` découvre et lit. `backlog` seul écrit dans les documents.**
9. **Aucun message de mail ingéré isolément** — l'unité est le fil.
10. **Aucune pièce jointe ingérée automatiquement.**
11. **Aucun fil `restricted` dans les Markdown du GEM** — et `restricted` est le défaut côté mail.
11 bis. **Aucune troncature silencieuse** — un dépassement de budget fait échouer le job, jamais couper le contenu.
11 ter. **Jamais plus de 10 fichiers Markdown par GEM.**
12. **Aucun traitement long sans `JobRunner`.**
13. **Aucune suppression physique** — `status: deleted`.
14. **Aucune fonction d'entrée GAS hors du `footer`** de build.
15. **Aucun contenu volumineux en cellule** — Drive + pointeur.
16. **Aucun fichier `.html` séparé côté Apps Script.**
17. **Aucune modification dans l'éditeur Apps Script** — le flux est à sens unique.
18. Code, identifiants et commentaires en anglais ; libellés utilisateur et données métier en français.

---

## 9. Ordre de travail

1. **Préalable** — `scripts/dump-doc-structure.mjs` : dumper le JSON d'une note de réunion réelle avec tâches natives. Tout le §5.3 en dépend.
2. Monorepo, chaîne esbuild (loaders texte, banner, footer), `typecheck`, GitHub Action, squelette de `core`.
3. `config`, `data` (`SheetRepository`, `Schema`), `referentiel` avec cache — `DEPARTEMENTS`, `PEOPLE`, `AFFECTATIONS`, `DOCUMENTS`, `MEETINGS`, `THREADS`, `EMAILS` compris.
4. `ids` (verrou intra-projet + `linkId` dérivé), `links`, `jobs`, `drive`, `log`, `errors`.
5. `scripts/seed-referentiel.mjs` : création du classeur complet — en-têtes, validations, jeu initial (logiciels connus : Windchill, CATIA V5 R33, VPM, CIRCE, Capital). Inclut `DEPARTEMENTS`, `PERSONNES` (avec migration `role` → `metier`) et `AFFECTATIONS`. Puis `scripts/print-properties.mjs`.
6. `scripts/sync-gmail-labels.mjs` : création des labels `PLM/{code}` depuis `PROJECTS`, renseignement des `gmailLabelId`, rapport des labels orphelins.
7. `rag` source Drive : découverte, extracteurs, chunks + ancres, hash sur texte extrait, front-matter, index à deux étages, exclusion `restricted`.
8. `rag` source Gmail : fenêtre + promotion, liste blanche, dédup par fil, nettoyage configurable, incrémental par `historyId`, journalisation des sorties de fenêtre.
8 bis. Budget contextuel : `estimateTokens`, `synthese`, `niveauInjection`, feuille `VOLUMETRIE`, garde-fous, scopes multi-GEM.
8 ter. Webapp de contrôle de `rag` : exploitation + tableau de bord de volumétrie.
9. `backlog` sur `core` + couche `ui/` inlinée.
10. Connecteur notes de réunion : parser Docs v1, named ranges, résolution des personnes, fallback lecture seule.
11. `planner` : **migration vers `core/config`**, mapper DHTMLX, dépendances dans `LinkGraph`, détection de cycle, chemin critique, filtrage par affectation.
12. **`planner` — vue programme multi-sous-projets *(non traité, réflexion posée le 2026-08-12 suite à un retour terrain)*.** Aujourd'hui `planner` ne lie qu'un seul classeur (`plannerSpreadsheetId`). Besoin exprimé : piloter un programme entier en agrégeant plusieurs sous-projets, chacun avec son propre classeur `Tasks`/`Resources` et ses propres admins — pas un classeur global partagé (irait contre le §1 : *« un classeur par domaine, pas de classeur global »* — et casserait l'isolation par admin déjà en place dans `service/config.ts`). Choix retenu pour quand ce sera traité : fédération de classeurs indépendants.
    - `PROJECTS` (référentiel) gagne un champ `spreadsheetId` optionnel par sous-projet.
    - `planner` passe d'un `plannerSpreadsheetId` unique à une liste de sous-projets enregistrés.
    - Nouvelle vue « Programme » en lecture seule : ouvre chaque classeur enregistré, réutilise `getSchema`/`FIELD_SYNONYMS` existant (tolère des colonnes différentes par sous-projet), tague chaque tâche par son `projetCode`, un seul Gantt DHTMLX coloré par sous-projet.
    - Dépendances inter-sous-projets via `LINKS`/`LinkGraph` existant — pas de risque de collision d'ID : `Ids.next` verrouille au niveau du projet Apps Script `planner` (`PropertiesService`), pas du classeur, donc les `TSK-xxxxxx` restent uniques globalement tant que tous les sous-projets sont édités via ce même déploiement `planner`.
    - Écriture depuis la vue agrégée (proxy vers le bon classeur source) : hors scope de la première itération.

**Attendus de qualité :**

- TypeScript `strict`, aucun `any` implicite.
- Chaque fonction publique de `core` documentée en TSDoc, avec mention des limites GAS pertinentes.
- Tests des fonctions pures (parsing, mapping, sérialisation, `linkId`, nettoyage des citations, détection de cycle) exécutables hors GAS via `vitest`. Le nettoyage des mails doit avoir un jeu de cas réels anonymisés.
  **Fait (2026-08-09)** : `vitest` en place (`npm test`, porte CI), globals GAS minimalement émulés (`vitest.setup.ts`, seulement `Utilities.computeDigest`/`base64Decode`/`newBlob` — à étendre au cas par cas). Couvre `core/ids` (`linkId`), `core/drive` (`parseDriveFileId`, `contentHash`/`hasChanged`), `core/data` (`serializeValue`/`deserializeValue`, `schemaColumns`), `core/referentiel` (`coerce`), `rag/extractors` (`cleanExtractedText`), `rag/mail/clean` (nettoyage + décodage — jeu de cas fabriqués, **pas encore** le jeu de cas réels anonymisés demandé ci-dessus), `rag/classifier`, et l'intégralité de `planner/scheduling` (cascade, rollups, conflits, détection de cycle — module déjà conçu sans dépendance GAS, jamais testé jusqu'ici). Ce qui reste hors périmètre : `Ids.next`/`nextBatch` (état réel via `PropertiesService`/`LockService`, mocking plus lourd), `planner/service/schema.ts` (accès `SpreadsheetApp` direct, pas encore séparé d'une éventuelle logique pure).
- Script de migration pour toute évolution de schéma — jamais de modification manuelle des feuilles.
- Chaque module reste déployable et fonctionnel indépendamment.

**Comportement attendu :**

- Signaler toute contrainte Apps Script que cette spec aurait sous-estimée plutôt que de la contourner silencieusement.
- Proposer des alternatives quand une exigence complique inutilement l'implémentation — cette spec est un point de départ, pas un dogme.
- Ne pas surdimensionner : aucune abstraction sans au moins deux usages réels dans le code.

---

## 10. Definition of done

**Build et déploiement**

- [ ] `npm run typecheck && npm run build` produit trois `.gs` autonomes, sans erreur.
- [ ] La GitHub Action publie les bundles ; les trois URLs *raw* sont accessibles.
- [ ] Un bundle collé fonctionne **sans créer aucun fichier annexe** dans l'éditeur Apps Script.
- [ ] Les trois projets sont **standalone** ; aucun n'est lié à un classeur.
- [ ] `version()` retourne le SHA correspondant au commit déployé.
- [ ] Les webapps s'affichent correctement dans l'iframe Google (`<base target="_top">` vérifié).

**Référentiel et Drive**

- [ ] Le référentiel et l'index sont créés par script (`scripts/seed-referentiel.mjs`), jamais à la main.
- [ ] Une note de réunion déposée dans le dossier Drive est découverte par `rag` sans intervention.
- [ ] `backlog` ne fait **aucun** appel de découverte : il lit `DOCUMENTS`.
- [ ] L'écriture d'un named range par `backlog` ne déclenche **pas** de re-scan par `rag` (hash sur texte).
- [ ] Rejouer un scan complet ne duplique aucun lien (`linkId` dérivé vérifié).

**Gouvernance**

- [ ] `planner` ne contient plus aucune configuration locale ; `getConfig()` est son unique source.
- [ ] Une personne affectée à trois projets apparaît dans les trois, avec un rôle distinct par projet.
- [ ] `personnesParProjet(code, '2026-03-01')` restitue la gouvernance telle qu'elle était à cette date.
- [ ] Une action assignée à une personne non affectée au projet est **signalée sans être rejetée**.
- [ ] Un département passé à `obsolete` n'empêche pas la lecture des affectations historiques.

**Gmail**

- [ ] Renommer un projet dans `PROJECTS` renomme le label Gmail sans casser le rattachement des fils existants.
- [ ] Un fil de 7 messages produit **une** entrée `THREADS` et 7 entrées `EMAILS`.
- [ ] Le contenu généré ne contient aucun bloc cité ni signature.
- [ ] Un nouveau message dans un fil déjà ingéré ne retraite que ce message.
- [ ] Un fil labellisé `PLM/Permanent` reste dans le corpus au-delà de `mailWindowDays`.
- [ ] Les fils sortis de la fenêtre sont journalisés et visibles dans la webapp de contrôle.
- [ ] Un fil sans label de projet reconnu reste `restricted` et n'apparaît dans aucun Markdown.
- [ ] Aucune pièce jointe n'est ingérée automatiquement.

**Gouvernance**

- [ ] Une personne affectée à trois projets avec trois rôles distincts est représentée sans duplication.
- [ ] `referentPour(projet, logiciel)` retourne la bonne personne.
- [ ] `affectations({ aDate })` restitue la gouvernance telle qu'elle était à une date passée.
- [ ] `sigleDescendants()` remonte correctement une hiérarchie de sigles sur au moins deux niveaux.
- [ ] Une action assignée à une personne non affectée au projet est **signalée sans être rejetée**.
- [ ] `planner` démarre en lisant `core/config` — aucune configuration locale résiduelle.

**Backlog et graphe**

- [ ] Une tâche native créée dans une note remonte dans le backlog en moins d'une heure.
- [ ] Un second passage du connecteur ne crée aucun doublon (named ranges vérifiés).
- [ ] Une tâche cochée dans le Doc passe à l'état terminé côté app.
- [ ] Une action assignée à un tiers est bien capturée (et non filtrée comme le ferait l'API Tasks).
- [ ] Une action est traçable jusqu'à sa note de réunion **ou son fil de mail**, et jusqu'à sa tâche de planning.

**GEM**

- [ ] Un scan de 500 documents s'achève sans dépassement de quota, en plusieurs exécutions enchaînées.
- [ ] Les URLs des Markdown sont inchangées après un cycle complet de régénération.
- [ ] L'`INDEX.md` contient un résumé d'une phrase pour chaque fil et chaque document.

**Budget contextuel**

- [ ] Aucun scope ne génère plus de 10 fichiers Markdown.
- [ ] Le dépassement du budget d'un fichier fait **échouer** le job avec un message nommant le fichier et les entités les plus lourdes — aucune troncature silencieuse.
- [ ] Le franchissement de 70 % déclenche une alerte visible dans le tableau de bord.
- [ ] Basculer une entité en `synthese` depuis le tableau de bord réduit effectivement le volume à la génération suivante.
- [ ] La feuille `VOLUMETRIE` permet de tracer la courbe de tendance sur au moins trois générations.
- [ ] Le test d'accès profond au GEM (§6.1) a été réalisé et son résultat consigné dans le repo.
