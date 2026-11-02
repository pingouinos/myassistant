# ARCHITECTURE.md — Spécification de référence

> Contrat d'architecture du projet. Toute contribution (humaine ou agent) doit s'y conformer. En cas de doute, ce document prime sur l'existant.
>
> **Révision 7** — connaissance orientée entités : en politique fail-closed, le GEM est traité comme incapable de déréférencer dynamiquement les liens Drive/Gmail, donc l'extraction du contenu reste obligatoire. La taxonomie métier (labels multi-valués et liens explicites) est découplée du conditionnement en 10 fichiers : une unité de connaissance est extraite une fois, classée au niveau du chunk, puis injectée au plus une fois par scope dans des shards Markdown techniques. Les décisions deviennent des entités traçables et multi-sources.

> **2026-11-02 (D-037)** : `rag`, `backlog` et `planner` ont quitté le dépôt, et `core` ne garde que `config`, `data`, `log` et `errors`. Les sections qui les décrivent sont historiques, en attendant la réécriture de ce document autour de `projects`.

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
| **Base de connaissance d'un GEM** | **10 fichiers max**, 100 Mo chacun | Plafond de **publication**, jamais taxonomie métier — voir §6 |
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

**Règle de connaissance : une information est stockée une fois, décrite par plusieurs facettes, reliée explicitement aux autres entités, puis projetée selon le budget du consommateur.** Les fichiers Markdown du GEM sont des artefacts de publication reconstruisibles ; ils ne sont ni la source de vérité, ni l'emplacement canonique d'un thème.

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
│   │   │   ├── classifier/          # labels source + chunk, avec provenance
│   │   │   ├── renderer/            # manifest + décisions/RAID + shards corpus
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
- **`backlog`** (`packages/backlog/src/install/`, bouton "Installation" dans Réglages) et **`planner`** (`packages/planner/src/install/`, bouton "Create a workbook for me" sur l'écran de connexion — visible même sans classeur actif, contrairement aux Réglages partagés qui exigent déjà un projet actif) créent chacun leur propre classeur (`ACTIONS` pour l'un, `Tasks`+`Resources`+`Tags` pour l'autre — `planner` réutilise `setupSampleSheet` pour le jeu d'exemple, pas une troisième copie) dans le dossier publié par `rag` — jamais l'inverse, aucun des deux n'a besoin de connaître le schéma de l'autre ni celui de `rag`. Si `rag` n'a pas encore été installé, le classeur est quand même créé (à la racine du Drive plutôt que dans le bon dossier) — jamais bloquant.
- **Découverte** (`core/drive`'s `DriveIndex.writeSharedConfig`/`discoverSharedConfig`) : chaque installation publie ses propres ID dans un fichier `myassistant-config.json` sur le Drive du compte — retrouvé **par nom**, jamais par ID. `writeSharedConfig` **fusionne** à l'existant plutôt que d'écraser : les trois installations sont indépendantes et peuvent s'exécuter dans n'importe quel ordre sans s'effacer l'une l'autre. `backlog`/`planner` ont aussi un bouton "Découvrir la config partagée" pour relire manuellement ce fichier et pré-remplir un champ (utile si un ID a été saisi à la main plutôt que via Installation).

**Limite qui reste incompressible** : `ScriptProperties` est cloisonné par projet Apps Script (§4.4) — aucune des trois installations n'élimine le geste d'ouvrir chacun des trois écrans Réglages au moins une fois. Sans `clasp`, il n'y a pas de mécanisme pour écrire une `ScriptProperty` d'un projet Apps Script depuis un autre — mais chaque bouton "Installation" écrit désormais directement les siennes, un seul clic par module au lieu de "vérifier les champs puis cliquer Enregistrer".

### 3.9 Classeur unique `MyAssistant_Data` (D-020, D-022)

**Prime sur §3.8, §5.3 et §7 pour `backlog`.** backlog est autonome (D-022) : il ne lit que `MyAssistant_Data` (`DATA_SPREADSHEET_ID`, son seul réglage), jamais l'Index de rag ni les classeurs de planner. `core/referentiel`'s `referentielId()` et `pmoSpreadsheetId()` pointent vers ce classeur, de même que `ACTIONS`. Les onglets créés par l'installation (`ACTIONS`, `DECISIONS`) vivent dans un seul tableau, `DATA_SHEETS` (`packages/backlog/src/install/`), lu à la fois par l'installation et par « Vérifier l'installation » ; tout autre onglet (`STATUSES`, `LOGS`, `LINKS_BACKLOG` pour les remplacements de décisions) est facultatif, créé à la première écriture, et un onglet de référence absent se lit comme une table vide. Le connecteur notes de réunion, la file des fils Gmail, les preuves et labels de décisions et l'API RAID ont été retirés de backlog. Les projets de backlog sont les labels Gmail de l'utilisateur, et Gmail en est maître (D-024, `packages/backlog/src/service/projects.ts`) : on ne choisit qu'un label existant, et un renommage dans Gmail est répercuté sur les actions et décisions via l'ID du label ; `PROJECTS` n'est plus créé. La synchronisation avec Google Tasks de l'utilisateur (D-023, `packages/backlog/src/gtasks/`) lie une action à sa tâche par `sourceId`, et note dans `tasksAccount` le compte Google dont vient la tâche : seul ce compte peut la modifier, une autre session laisse sa synchro appliquer l'état (la dernière modification l'emporte). Une page Administration (`?page=admin`, `packages/backlog/src/service/admin.ts`) tient les onglets facultatifs `Users` (utilisateurs de l'app, rôle global `admin` | `member`, actif ; le déployeur est toujours admin) et `ProjectMembers` (membres de chaque projet, repéré par l'ID de son label Gmail, rôle `admin` | `editor` | `viewer`), créés à la première écriture ; les droits ne sont pas encore appliqués au tableau (étape suivante, voir D-030 proposée).

### 3.10 Droits par projet : classeur central et classeurs projet (D-030, proposée)

**Prime sur §3.9 dès sa mise en œuvre.** `MyAssistant_Data` devient le classeur central de gouvernance : onglets `Users` (rôle global `admin` | `member`, actif) et `Projects` (registre : code, nom, couleur, statut, ID du classeur projet, label Gmail facultatif, copie des membres). Chaque projet a son classeur : `ACTIONS`, `DECISIONS`, tags et `Users` (rôle `admin` | `editor` | `viewer`, modèle de `packages/planner/src/service/access.ts` passé dans `core`). La webapp `projects` (backlog et planning fusionnés) s'exécute en tant qu'utilisateur qui y accède : les droits réels sont les partages Drive des classeurs projet, que l'écran Administration écrit en même temps que l'onglet `Users` ; `?projet=<code>` ouvre un projet. Les classeurs vivent dans un Drive partagé ; le classeur central est lisible par tout le domaine. Projets et tags ne sont plus les labels Gmail : chacun peut pousser les tags vers ses propres labels, à sens unique, et synchronise ses propres Google Tasks.

**Qui crée quoi.** Installer l'application (créer le classeur central ou en reprendre un par son lien) fait de soi le premier administrateur global : c'est réservé à qui peut modifier le projet Apps Script, c'est-à-dire celui qui l'a déployé (`canInstall`, droit Drive sur le fichier du script, vérifié côté serveur). Créer un classeur projet et l'inscrire au registre est réservé aux administrateurs globaux. Dans les deux cas l'interface masque le bouton aux autres, et le serveur refuse de toute façon.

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
  contentFolderId: string;          // caches JSONL reconstruisibles de toutes les sources extraites
  scanFolderIds: string[];          // périmètres de découverte hérités — jamais une autorisation projet
  mailWindowDays: number;           // fenêtre glissante, défaut 120
  mailPermanentLabel: string;       // ex. 'PLM/Permanent'
  mailLabelPrefix: string;          // ex. 'PLM/'
  gemMaxFiles: number;              // plafond dur, défaut 10
  gemCorpusShardCount: number;      // défaut 7, plage 1..8 ; 8 consomme la réserve
  gemTokenBudgetPerFile: number;    // défaut 120_000 — voir §6.4
  gemTokenBudgetTotal: number;      // défaut conservateur 700_000 pour le corpus complet du scope
  gemTokenWarnRatio: number;        // défaut 0.70 — seuil d'alerte
}
export function getConfig(): AppConfig;
```

Pour `rag`, `contentFolderId` est obligatoire dès qu'un scan ou une génération est activé. Le mode dégradé « publier seulement l'URL quand le dossier de contenu manque » est supprimé par D-012 : il donnerait au GEM une référence qu'il ne peut pas lire. `markdownFolderId`, `gemMaxFiles`, `gemCorpusShardCount`, le budget par fichier **et le budget agrégé du scope** sont validés avant toute génération.

`scanFolderIds` ne définit pas une appartenance projet : il reste, transitoirement, un périmètre global de découverte. Les **sources individuelles** et tout fichier déjà inscrit dans `DRIVE_SOURCES` sont en revanche gouvernés avant lecture (§4.3.11) ; leur affectation explicite prévaut toujours sur leur emplacement physique. L'isolation complète des racines `scanFolderIds` nécessite encore les bindings `itemType: folder` de la phase suivante.

Un seul jeu de propriétés par projet (D-021) : l'isolation test/prod repose sur deux projets Apps Script distincts, sur deux comptes (D-011). Les anciennes clés `DEV_*` sont encore lues en repli.

> **Vérifier où atterrissent réellement les notes de réunion.** Selon le mode de création, Google les dépose parfois à la racine du Drive. Le dossier des notes doit être un dossier **explicite** de `scanFolderIds`.

### 4.2 `data` — accès Sheets générique

```ts
export interface Entity {
  id: string;
  createdAt: string;
  updatedAt: string;
  status: 'active' | 'deleted';       // cycle de vie technique commun
}

export class SheetRepository<T extends Entity> {
  constructor(spreadsheetId: string, sheetName: string, schema: Schema<T>);
  findAll(): T[];                       // un seul getValues(), mappé via en-têtes
  findById(id: string): T | null;
  findBy(predicate: (row: T) => boolean): T[];
  insert(entity: Omit<T, 'id'|'createdAt'|'updatedAt'|'status'>): T;
  insertMany(entities: Array<Omit<T, 'id'|'createdAt'|'updatedAt'|'status'>>): T[];
  update(id: string, patch: Partial<T>): T;
  updateMany(patches: Array<{ id: string } & Partial<T>>): void;  // un seul setValues()
  softDelete(id: string): void;
}
```

- **Mapping par nom d'en-tête**, jamais par index.
- `Schema<T>` déclare par champ : nom de colonne, type, sérialisation (dates ISO 8601, listes en CSV, objets en JSON).
- `updateMany` calcule la plage minimale englobante et effectue **une seule** écriture.
- Toute entité persistée porte ce `status` technique, distinct de son éventuel statut métier (`documentStatus`, `chunkStatus`, `decisionStatus`, etc.). Suppression = `status: 'deleted'`.

### 4.3 `referentiel`

Classeur **`MyAssistant_Reference`** — config curatée à la main, source de vérité partagée. Les registres générés ou enrichis par les modules (`DOCUMENTS`, `CHUNKS`, `MEETINGS`, `THREADS`, `EMAILS`, associations de labels, décisions/RAID et liens) vivent dans un second classeur, **`MyAssistant_Index`** — voir §4.3bis pour pourquoi les deux sont séparés.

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
| `GEM_SCOPES` | Scopes de publication : identité, budget, politique des non-classés et nombre de shards |
| `GEM_SCOPE_SELECTORS` | Expression des inclusions/exclusions de chaque scope par groupes de labels — §6.5 |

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
  static driveSources(includeDeleted?: boolean): DriveSourceEntry[];
  static chunks(filter?: ChunkFilter): ChunkEntry[];
  static chunkRevisions(filter?: ChunkRevisionFilter): ChunkRevision[];
  static threads(filter?: ThreadFilter): ThreadEntry[];
  static entityLabels(filter?: EntityLabelFilter): EntityLabel[];
  static decisions(filter?: DecisionFilter): Decision[];
  static raid(filter?: RaidFilter): RaidItem[];
  static gemScopes(): GemScope[];
  static gemScopeSelectors(scopeCode?: string): GemScopeSelector[];
  static gemSourceSummaries(scopeCode?: string): GemSourceSummary[];
  static resolve<T>(collection: string, code: string): T | null;
  static invalidateCache(): void;
}
```

#### 4.3.1 `PROJECTS` — et la projection Gmail

| Colonne | Description |
|---|---|
| `code` | `ESI_TRANSFO_STEP_2` |
| `label` | « ESI TRANSFO STEP 2 » |
| `scope`, `lead`, `startDate`, `endDate` | Métadonnées |
| `projectStatus` | Cycle de vie métier fermé : `in_progress` / `paused` / `completed` / `cancelled` |
| **`gmailLabelId`** | ID du label Gmail correspondant |
| `gmailLabelName` | Nom courant, pour information |

**Le référentiel est la source, Gmail est la projection.** `scripts/sync-gmail-labels.mjs` crée les labels manquants à partir de `PROJECTS`, renomme ceux dont le libellé a changé, et **signale** les labels existants sous `mailLabelPrefix` sans correspondance côté référentiel (sans jamais les supprimer).

**Éligibilité des automatismes.** Seul `projectStatus: in_progress` autorise le scan Gmail, la lecture d'une source Drive gouvernée pour ce projet et la génération de son corpus GEM. Une valeur vide, historique ou inconnue est inéligible (fail closed). Une source partagée reste lisible une seule fois si au moins un des codes de `DRIVE_SOURCES.projectCodes[]` désigne un projet `in_progress`, mais son contenu n'est rendu que pour les projets associés qui sont eux-mêmes `in_progress`. `paused` et `completed` figent le dernier corpus publié ; `cancelled` l'archive **logiquement** et produit une alerte demandant le retrait manuel des fichiers déjà attachés au Gem. Tant que `GEM_FILES` n'est pas implémenté, aucun déplacement ou détachement automatique n'est prétendu : le renderer ne peut pas retirer lui-même une pièce Knowledge du produit Gemini.

Les codes stockés restent anglais et stables ; les interfaces affichent des libellés traduits. La webapp, le serveur et la validation de données de la colonne Sheet partagent la même liste fermée ; la migration la pose aussi sur un classeur existant. Ce statut métier ne remplace jamais le `status: active | deleted` technique commun. Pour une source inscrite dans `DRIVE_SOURCES`, une affectation vide, un code inconnu ou l'absence de projet actif interdit toute lecture et aucun repli sur `DOCUMENTS.projectCode` n'est permis. Les fichiers ordinaires découverts par les dossiers globaux conservent temporairement leur comportement historique ; c'est la limite encore ouverte des bindings de dossiers.

Deux points d'implémentation :

- **Stocker l'`id` du label, pas son nom** : l'ID survit au renommage. Un rattachement fondé sur le nom casserait silencieusement le jour où « ESI TRANSFO STEP 2 » devient « ESI TRANSFO — Étape 2 ».
- **Hiérarchie `PLM/{code}`** pour ne pas polluer la liste de labels personnels.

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

**Second classeur partagé, distinct de `MyAssistant_Reference`.** Toute entité possède un seul registre canonique : deux registres signifieraient deux hashes et deux vérités. Les entités de connaissance transverses découvertes ou enrichies par plusieurs modules vivent dans `MyAssistant_Index`. Une entité strictement possédée par un domaine peut rester dans son classeur canonique — par exemple `ACTIONS` dans `backlog` — à condition que les autres modules y accèdent en lecture via le repository et l'ID configuré, sans copie locale. Par ailleurs, partagé ne veut pas dire même classeur que la config : `PROJECTS`/`THEMES`/`CLASSIFICATION_RULES` sont **curatés à la main**, changent rarement, et se relisent facilement d'un coup d'œil ; `DOCUMENTS`/`CHUNKS`/`THREADS`/`EMAILS`/`ENTITY_LABELS`/`LINKS` sont **générés ou enrichis par les modules**, ne contiennent jamais le texte intégral et grossissent sans borne. Les mélanger dans un seul classeur rend la config de plus en plus pénible à parcourir à mesure que l'index grossit — d'où la séparation, `INDEX_SPREADSHEET_ID` en plus de `REFERENTIEL_SPREADSHEET_ID`.

| Feuille | Rôle |
|---|---|
| **`DRIVE_SOURCES`** | Registre gouverné des fichiers Drive et de leur autorisation multi-projets avant ingestion — §4.3.11 |
| `DOCUMENTS` | Registre de tous les documents — §4.3.5 |
| **`CHUNKS`** | Unités de connaissance adressables issues des documents et fils — §4.3.9 |
| **`CHUNK_REVISIONS`** | Révisions immuables du texte des chunks — §4.3.9 bis |
| `MEETINGS` | Métadonnées de réunion — §4.3.6 |
| **`THREADS`** | Registre des fils de discussion — §4.3.7 |
| **`EMAILS`** | Messages, curseur d'incrémental — §4.3.8 |
| **`ENTITY_LABELS`** | Labels multi-valués, sourcés et validables sur toute entité — §4.3.10 |
| **`DECISIONS` / `RAID`** | Entités PMO partagées, écrites uniquement par `backlog` — §7 |
| `LINKS` | Graphe inter-entités — §4.5 |
| **`GEM_FILES`** | Registre des rôles et IDs Drive stables des fichiers publiés |
| **`GEM_GENERATIONS`** | Journal de publication des générations `preparing` / `committed` / `failed` |
| **`GEM_SOURCE_SUMMARIES`** | Résumés source × scope fondés uniquement sur les chunks retenus |
| **`VOLUMETRIE`** | Historique de volumétrie par génération — §6.4 |

`core/referentiel`'s `Referentiel` façade expose les deux classeurs de façon uniforme (`Referentiel.projects()` lit `MyAssistant_Reference`, `Referentiel.driveSources()` et `Referentiel.documents()` lisent `MyAssistant_Index`) — l'appelant n'a jamais à savoir lequel, seul `core/config` connaît les deux IDs.

`LINKS` et `ENTITY_LABELS` sont des **vues logiques**. Physiquement, chacun est partitionné par écrivain : `LINKS_RAG`, `LINKS_BACKLOG`, `LINKS_PLANNER` et `ENTITY_LABELS_RAG`, `ENTITY_LABELS_BACKLOG`, `ENTITY_LABELS_PLANNER`. Chaque feuille n'a ainsi qu'un projet Apps Script écrivain et son propre verrou est suffisant. Les façades `LinkGraph` et `Referentiel` lisent l'union des partitions, dédupliquée par ID dérivé ; les appelants ne manipulent jamais directement les noms physiques.

Les registres de publication ont `rag` comme écrivain unique :

- `GEM_FILES` : `id`, `scopeCode`, `role` (`manifest|decisions_raid|corpus`), `shardIndex`, `driveFileId`, `fileName`, `active`, `lastGenerationId`, `verifiedAttachedAt` ; l'ID est dérivé de `scopeCode|role|shardIndex` afin que le rôle et l'URL restent stables.
- `GEM_GENERATIONS` : `id`, `scopeCode`, `generationStatus`, `startedAt`, `committedAt`, `expectedFileIds[]`, `writtenFileIds[]`, `tokensTotal`, `buildSha`, `error`. C'est un journal de publication et de reprise, pas une transaction Drive.
- `GEM_SOURCE_SUMMARIES` : `id` dérivé de `scopeCode|sourceId`, `scopeCode`, `sourceId`, `selectedRevisionIdsHash`, `summary`, `producer`, `model`, `validationStatus`, `validatedBy`, `validatedAt`. Une modification du jeu de révisions invalide le résumé avant la génération suivante.
- `VOLUMETRIE` : `id`, `generationId`, `gemFileId`, `scopeCode` et les métriques du §6.4 ; l'ID est dérivé de `generationId|gemFileId`.

#### 4.3.5 `DOCUMENTS`

**Le registre vit dans `MyAssistant_Index`, pas dans le classeur de `rag`, ni dans `MyAssistant_Reference`.** Dès qu'une entité est lue par plus d'un module, elle appartient à un classeur partagé (§4.3bis). Deux registres signifieraient deux hashes et deux vérités sur le même fichier.

| Colonne | Description |
|---|---|
| `id` | `DOC-xxxxxx` |
| `driveId`, `url`, `title`, `mimeType` | Identification |
| `typeCode` | `NOTE_REUNION`, `PRESENTATION`, `SPEC`… |
| `projectCode` | Projet principal ; les projets secondaires éventuels sont des labels `project` dans `ENTITY_LABELS` |
| `themes[]`, `subThemes[]`, `software[]` | Vues dénormalisées des labels validés, conservées pendant la migration et pour les lectures fréquentes ; `ENTITY_LABELS` porte la provenance canonique |
| `documentDate`, `author` | Métadonnées source |
| `contentFileId`, `contentFormatVersion` | Cache JSONL canonique sur Drive et version de son format |
| `extractorVersion`, `chunkerVersion` | Versions techniques ; leur changement force une reconstruction même si la source est inchangée |
| `contentHash`, `classificationRulesHash`, `scanDate`, `classificationDate`, `scanStatus` | Suivi d'extraction et reclassification sans relire la source |
| `documentStatus` | `active` / `obsolete` / `superseded` |
| `replacedBy` | `DOC-xxxxxx` ou vide |
| `confidentiality` | `normal` / `restricted` |
| `writable` | Droits d'écriture constatés |
| `resume` | Résumé global de confort pour l'UI ; jamais publié tel quel dans un scope partiel |
| `synthese` | Synthèse globale de confort ; publiable seulement si le scope retient tous les chunks courants de la source |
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
| `summary` | Résumé global de confort pour l'UI ; jamais publié tel quel dans un scope partiel |
| `synthese` | Synthèse globale de confort ; publiable seulement si le scope retient tout le fil |
| `projectCode` | Projection principale déterministe (premier code trié) des projets résolus depuis les labels Gmail ; compatibilité uniquement |
| `themes[]`, `subThemes[]`, `software[]` | Vues dénormalisées des labels validés ; la classification canonique et ses preuves vivent dans `ENTITY_LABELS` |
| `participants[]` | Codes `PEOPLE` — non résolus en champ libre |
| `startDate`, `lastMessageDate` | Bornes du fil |
| `messageCount`, `lastHistoryId` | **Détection de changement** — voir §4.7 |
| `contentFileId`, `contentFormatVersion` | Cache JSONL canonique du fil nettoyé et version de son format |
| `extractorVersion`, `chunkerVersion` | Versions techniques ; leur changement force une reconstruction du cache |
| `regime` | `window` / `permanent` |
| `confidentiality` | `normal` / `restricted` — **défaut `restricted`** |
| `classificationRulesHash`, `scanStatus`, `scanDate`, `classificationDate` | Suivi ; une règle modifiée peut reclasser le cache sans relire Gmail |
| `threadStatus` | `active` / `obsolete` / `superseded` — distinct du `status` technique commun |
| `replacedBy` | `THR-xxxxxx` ou vide |
| `niveauInjection` | `integral` / `synthese` / `index_seul` — voir §6.2 |
| `tokensIntegral`, `tokensSynthese` | Volumétrie estimée |

Le `summary` global reste utile à l'opérateur, mais le manifest utilise un résumé `source × scope` : un objet de mail seul ne dit pas de quoi le fil traite, et un résumé global pourrait divulguer un autre projet.

Le périmètre projet canonique d'un fil vit dans ses associations `ENTITY_LABELS` validées d'origine `source_authorization`. Toutes les associations reconnues sont conservées, y compris pour un projet en pause ; le statut courant décide ensuite si le scan et la publication sont autorisés. Le renderer ne replie jamais ce périmètre multi-projet sur `THREADS.projectCode`.

#### 4.3.8 `EMAILS`

Sert de **curseur d'incrémental** : elle indique où l'on s'est arrêté dans chaque fil.

`id` (`MSG-`), `threadId` (`THR-`), `gmailMessageId`, `sender`, `date`, `hasAttachments`, `extractionDate`.

Aucun corps de message en cellule — le contenu nettoyé du fil part sur Drive.

#### 4.3.9 `CHUNKS`

Un chunk est l'**unité minimale adressable, classable et publiable**. Un document ou un fil reste l'unité source ; ses chunks permettent de représenter correctement plusieurs sujets sans recopier l'intégralité de la source dans chaque vue.

| Colonne | Description |
|---|---|
| `id` | `CHK-xxxxxx` |
| `sourceId` | `DOC-xxxxxx` ou `THR-xxxxxx` |
| `stableKey`, `ordinal`, `anchor` | Clé native si possible (`sheetId`, `objectId`, `gmailMessageId`), puis position et libellé humain |
| `currentRevisionId` | Révision immuable actuellement active (`CRV-`) |
| `contentFileId`, `contentKey` | Pointeur vers le cache extrait sur Drive et marqueur interne du passage ; jamais de texte intégral en cellule |
| `contentHash`, `classificationRulesHash` | Hash de la révision courante et version des règles appliquées |
| `summary`, `synthese` | Une phrase, puis 10 à 15 lignes au maximum ; facultatifs tant qu'aucun mécanisme autorisé ne les produit |
| `injectionLevelOverride` | `integral` / `synthese` / `index_seul` ou vide ; vide signifie hériter du `niveauInjection` de la source |
| `tokensIntegral`, `tokensSynthese` | Volumétrie estimée |
| `chunkStatus` | `active` / `superseded` — cycle de vie fonctionnel du passage |
| `status` | `active` / `deleted` — soft-delete technique standard |

**Écrivain : `rag`.** Au re-scan, `rag` rapproche les chunks par `sourceId` + `stableKey` avant d'en créer de nouveaux ; un changement de texte conserve le `CHK-id`, crée une nouvelle révision et déplace `currentRevisionId`. Une disparition passe le chunk à `superseded`, jamais de suppression physique. Pour Gmail, le fil reste l'entité : les corps nettoyés des messages ou segments cohérents deviennent des chunks internes au fil, jamais des documents ou Markdown autonomes.

Le fichier extrait d'une source est un **cache unique**, au format versionné JSONL : une ligne `{ revisionId, chunkId, stableKey, anchor, contentHash, text }` par révision conservée. Tous les chunks de la source pointent vers ce même `contentFileId`; le renderer le lit une fois, ne sélectionne que les `currentRevisionId` et groupe le résultat en mémoire. Lors d'une réécriture du fichier, les révisions historiques référencées sont obligatoirement préservées. Un fichier par chunk multiplierait inutilement les opérations Drive, et des offsets textuels seraient invalidés à chaque réécriture. Le renderer ne rappelle jamais les API Docs/Slides/Sheets/Gmail lors d'une génération Markdown.

#### 4.3.9 bis `CHUNK_REVISIONS`

Une révision fige le contenu qui a servi de preuve à une décision. `id` = `CRV-{hash(chunkId|contentHash)}`, puis `chunkId`, `sourceId`, `contentHash`, `contentFileId`, `contentKey`, `anchor`, `createdAt`, `status`. Les champs de contenu et d'ancrage sont **immuables** ; seul le `status` technique peut évoluer. `rag` en est l'écrivain unique. Un lien de simple navigation peut cibler `CHK`, mais toute relation probatoire (`derived_from`, `confirmed_by`, `supports`, `contradicts`) cible `CRV`. Une révision liée à une entité métier n'est jamais retirée du JSONL, même lorsque la source évolue.

#### 4.3.10 `ENTITY_LABELS`

**Compatibilité de l'implémentation actuelle (#81).** Le stockage existant conserve les labels de contenu plats, sans colonne `dimension`. Les autorisations Gmail utilisent l'origine réservée `source_authorization`, qui identifie la facette `project`, et un ID calculé sur `entityId|project|labelCode`. Les labels de contenu gardent leur ID historique `entityId|labelCode` : un code projet et un label homonyme peuvent coexister. La projection `THREADS.labels` exclut les autorisations. Cette représentation additive ne requiert aucun changement d'en-tête ; le schéma à facettes ci-dessous reste la cible générale.

Les référentiels typés (`PROJECTS`, `THEMES`, `SUBTHEMES`, `SOFTWARE`, `PEOPLE`, `DOC_TYPES`) restent les vocabulaires contrôlés. `ENTITY_LABELS` est la table d'association générique qui permet d'appliquer leurs codes à n'importe quelle entité globale sans transformer les attributs métier en texte libre.

| Colonne | Description |
|---|---|
| `id` | `LBL-{hash(entityId|dimension|labelCode)}` — idempotent dans l'union des partitions |
| `entityId` | `DOC-`, `CHK-`, `THR-`, `MTG-`, `ACT-`, `DEC-`, `RSK-` ou `TSK-` |
| `dimension` | `project` / `theme` / `sub_theme` / `software` / `person` / `doc_type` |
| `labelCode` | Code du référentiel correspondant, jamais son libellé |
| `origin` | `source_authorization` / `source_label` / `rule` / `manual` / `inherited` |
| `disposition` | `include` / `exclude` ; une exclusion validée sur un chunk neutralise l'héritage du même label |
| `propagation` | `self_only` / `to_chunks` ; pertinent pour les labels d'une source |
| `ruleIds[]`, `confidence` | Règles ayant proposé cette affectation et confiance maximale ; vides pour une saisie manuelle |
| `validationStatus` | `suggested` / `validated` / `rejected` |
| `evidenceRevisionIds[]` | Révisions de passages ayant motivé le label, dédupliquées ; plusieurs preuves ne créent pas plusieurs labels effectifs |
| `validatedBy`, `validatedAt` | Traçabilité de la validation humaine |
| `createdAt`, `updatedAt`, `status` | Cycle de vie standard |

Les modules écrivent uniquement les labels de leurs propres entités, dans leur partition physique. L'ID dérivé permet la déduplication à la lecture ; il ne remplace pas l'isolation des écritures Sheets. Une suggestion automatique ne remplace jamais silencieusement un label validé manuellement. Un rejet est conservé afin que la même règle ne recrée pas indéfiniment la suggestion ; une correction manuelle ultérieure peut changer sa `disposition` et la valider explicitement. Un label provenant d'une source gouvernée (`gmailLabelId` ou affectation validée dans `DRIVE_SOURCES`) peut être validé par politique ; une correspondance regex reste `suggested`. **Seuls un label de source manuel ou issu d'une source gouvernée peut porter `propagation: to_chunks`.** Pour Drive, les labels `project` projetés depuis `DRIVE_SOURCES.projectCodes[]` portent `origin: source_authorization` et cette propagation parce qu'ils matérialisent l'autorisation de la source entière, et non une conclusion du classifieur. Dans la première phase, une exclusion issue de la classification ne peut ni révoquer ni élargir cette autorisation ; la modifier exige une mise à jour gouvernée de `DRIVE_SOURCES`. Un label remonté par agrégation des chunks vers la source reste obligatoirement `self_only`, afin de ne pas redescendre ensuite sur tous les chunks et mélanger artificiellement leurs projets. Les colonnes tableaux présentes dans `DOCUMENTS` et `THREADS` sont des vues dénormalisées reconstruisibles pour compatibilité et performance, pas une seconde source de vérité.

**Partager un label ne crée pas une arête `LINKS`.** Le label exprime une appartenance ou une facette ; `LINKS` reste réservé à une relation sémantique explicite et prouvable.

`ENTITY_LABELS` constitue un **index structuré par facettes**, pas un index vectoriel. Sans serveur, base dédiée ni API d'embeddings autorisée, le projet ne prétend pas faire de retrieval sémantique à la requête ; le GEM effectue sa propre recherche uniquement dans le corpus statique effectivement publié.

#### 4.3.11 `DRIVE_SOURCES`

`DRIVE_SOURCES` est le registre d'autorisation **avant ingestion** des sources Drive gouvernées. Il vit dans `MyAssistant_Index`, car il est écrit uniquement par `rag`; `PROJECTS` reste dans `MyAssistant_Reference` et demeure le vocabulaire canonique. Une ligne représente l'élément cible entier, jamais un thème de son contenu. Dans le premier lot, toute source individuelle ajoutée par URL/ID doit avoir cette ligne avant son premier scan.

| Colonne | Description |
|---|---|
| `id` | `SRC-{SEQUENCE}` ; l'unicité métier est `(itemType, driveId)` et une ligne supprimée est réactivée plutôt que dupliquée |
| `driveId` | ID de la cible Drive ; pour un raccourci, ID de la cible et non du raccourci |
| `shortcutId` | Projection opérationnelle facultative pour l'UI ; jamais une identité ni une autorité |
| `itemType` | `file` / `folder`; seul `file` est éligible dans la première phase |
| `kind` | `document` / `meetingNote` |
| `displayName` | Libellé d'affichage mis en cache ; jamais utilisé pour autoriser ou classer |
| `projectCodes[]` | Ensemble non vide de codes `PROJECTS` autorisés pour la source entière |
| `createdAt`, `updatedAt`, `status` | Cycle de vie standard ; `status: deleted` révoque l'autorisation pour les générations futures |

L'invariant d'entrée est strict : `status: active`, `projectCodes[]` non vide, tous les codes résolus dans `PROJECTS`, et au moins un de ces projets en `in_progress`. Une source individuelle héritée sans ligne, une ligne vide/supprimée, un code inconnu ou un `itemType` non encore pris en charge échoue fermé : la cible n'est ni ouverte, ni extraite, ni reclassée, ni rendue. Une ligne valide partagée par A et B est lue une seule fois si A ou B est `in_progress`.

`projectCodes[]` est une **autorisation de lecture et de publication**, pas le résultat d'une classification sémantique. Après ingestion, `rag` la projette en labels `project` validés d'origine `source_authorization`, propagés à tous les chunks de la source. Les règles et corrections continuent à décrire ce dont chaque chunk parle (`theme`, `software`, personnes et éventuels projets suggérés), mais elles ne peuvent jamais élargir l'ensemble des projets autorisés par `DRIVE_SOURCES`. Inversement, affecter une source entière à A et B n'affirme pas que chaque passage parle sémantiquement des deux projets : cela affirme que la source complète peut être lue dans les deux contextes.

Cette granularité est volontairement grossière dans la première phase : une source `projectCodes: [A, B]` est publiée **en entier** dans les GEMs A et B lorsqu'ils sont `in_progress`. Le découpage en chunks évite la duplication à l'intérieur de chaque GEM et porte la classification fine, mais ne restreint pas encore l'autorisation projet d'une source partagée passage par passage. L'autorisation par chunk est une évolution ultérieure explicite ; elle ne doit pas être simulée par une règle regex ou par `DOCUMENTS.projectCode`.

La confidentialité reste un garde indépendant et plus fort : l'association à un ou plusieurs projets ne transforme jamais une source `restricted` en `normal`. Une source ou un chunk `restricted` reste exclu de tous les fichiers, même si sa ligne `DRIVE_SOURCES` est valide.

`itemType: folder` est réservé dès maintenant pour ne pas casser le schéma lorsque l'héritage dossier → descendants sera ajouté. Cette valeur ne prétend pas que l'isolation par dossier existe déjà : la première phase gouverne les fichiers individuels. Les fichiers ordinaires vus dans `scanFolderIds` restent donc sous le mode global historique. La résolution des dossiers imbriqués, des chevauchements, des déplacements et de la révocation d'un descendant sorti du dossier constitue une phase suivante, avec ses propres tests de non-fuite.

### 4.4 `ids` — identifiants globaux

```
Format : {PREFIXE}-{SEQUENCE}       ex. DOC-000412, THR-000073, ACT-000087
```

| Préfixe | Entité | Module écrivain |
|---|---|---|
| `DOC` | Document | `rag` |
| `CHK` | Chunk | `rag` |
| `CRV` | Révision immuable de chunk | `rag` — ID dérivé du hash de contenu |
| `THR` | Fil de discussion | `rag` |
| `MSG` | Message | `rag` |
| `AFF` | Affectation | `backlog` |
| `MTG` | Réunion | `backlog` |
| `ACT` | Action | `backlog` |
| `TSK` | Tâche de planning | `planner` |
| `DEC` | Décision | `backlog` |
| `RSK` | Élément RAID (`risk`, `assumption`, `issue`, `dependency`) | `backlog` |
| `GMF` | Fichier publié d'un scope GEM | `rag` — ID dérivé du rôle stable |
| `GEN` | Génération de corpus | `rag` |
| `GSS` | Résumé d'une source dans un scope | `rag` — ID dérivé |
| `VOL` | Mesure d'un fichier dans une génération | `rag` — ID dérivé |
| `SRC` | Autorisation d'une source Drive entière | `rag` — séquence |
| `LBL` | Association entité × label | module propriétaire de l'entité, partition dédiée — ID dérivé |
| `LNK` | Lien | partition dédiée par module — ID dérivé |

**Contrainte majeure : `PropertiesService` et `LockService` sont cloisonnés par projet Apps Script.** Trois projets standalone = trois jeux de propriétés et trois verrous mutuellement aveugles. Deux projets ne doivent donc jamais calculer `getLastRow()+1` puis écrire dans la même feuille, même si leurs IDs ne peuvent pas collisionner : ils pourraient viser la même ligne physique.

**Règle — un type d'entité ou une partition physique, un seul module écrivain.** Les séquences étant cloisonnées par préfixe, aucune collision n'est possible tant que la règle tient. Les types logiquement multi-écrivains (`LNK`, `LBL`) utilisent une feuille par module et une façade d'union.

**IDs logiques de `LNK` et `LBL`.** Bien que leurs écritures soient partitionnées, leur identifiant reste **dérivé du contenu** afin que l'union soit idempotente. Pour `LNK`, il dépend du triplet orienté source/relation/cible :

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

Pour `LBL`, la même règle s'applique à `entityId|dimension|labelCode`. La même arête ou association produit toujours le même ID et est dédupliquée à la lecture. **Cette propriété logique ne rend pas une feuille Sheets multi-écrivains sûre** ; la sécurité physique vient des partitions.

`next` et `nextBatch` restent protégés par `LockService.getScriptLock()` (timeout 30 s) contre la concurrence **intra-projet**. `nextBatch` réserve N valeurs sous un seul verrou : usage systématique en lot.

### 4.5 `links` — le graphe

Vue logique `LINKS`, union de `LINKS_RAG`, `LINKS_BACKLOG` et `LINKS_PLANNER`. C'est la pièce qui casse les silos sans créer de feuille multi-écrivains.

`id` (`LNK-{hash}`), `sourceId`, `targetId`, `relation` (`derived_from`, `confirmed_by`, `supports`, `contradicts`, `supersedes`, `implements`, `addresses`, `blocks`, `documents`, `replaces`, `mentions`), `createdAt`, `createdBy`.

Une relation affirme quelque chose de plus précis que « les deux entités parlent du même thème ». Les rapprochements par projet/thème/logiciel sont calculés via `ENTITY_LABELS` ; ils ne sont jamais matérialisés en liens paire-à-paire, ce qui ferait exploser le graphe sans ajouter de sens.

```ts
export class LinkGraph {
  static link(writer: 'rag'|'backlog'|'planner', sourceId: string, targetId: string, relation: Relation): void;
  static neighbors(id: string, relation?: Relation): LinkedEntity[];
  static backlinks(id: string, relation?: Relation): LinkedEntity[];
  static unlink(writer: 'rag'|'backlog'|'planner', sourceId: string, targetId: string, relation: Relation): void;
}
```

Cas d'usage attendus : `ACT-xxx --derived_from--> THR-xxx` (action née d'un mail), `TSK-xxx --documents--> THR-xxx` (report de jalon justifié par un fil), `DEC-xxx --confirmed_by--> MTG-xxx`, `DEC-xxx --derived_from--> CRV-xxx`, `DEC-xxx --supersedes--> DEC-yyy`. Lorsqu'une preuve textuelle précise existe, le lien cible sa révision immuable ; `CHUNK_REVISIONS.sourceId` permet ensuite de remonter à la source complète sans ajouter une colonne d'ancrage ambiguë dans `LINKS`.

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

**`rag` possède deux chemins de découverte.** Les fichiers directs des `scanFolderIds` restent balayés selon le mode global historique. Les sources individuelles sont énumérées depuis `DRIVE_SOURCES` sans ouvrir leur cible, puis revalidées juste avant le traitement : seuls `status: active`, `itemType: file`, des `projectCodes[]` tous connus et au moins un projet `in_progress` autorisent le premier `DriveApp.getFileById` sur la cible.

> **Découverte par agenda : écartée.** Elle aurait imposé de balayer toutes les réunions passées et à venir pour ne rien manquer, et de fonder la découverte sur l'objet le plus fragile de la chaîne : une série modifiée, une réunion annulée, une invitation retirée, et l'événement disparaît alors que le document subsiste. Le Drive, lui, ne perd jamais un fichier.

**Limite connue et assumée** : le balayage ne voit que ce qui est dans les dossiers déclarés. Un document — note de réunion comprise — partagé individuellement (sans accès au dossier qui le contient) n'apparaîtra pas. Parade retenue : un raccourci Drive, créé vers la cible par son ID/URL — un raccourci ne nécessite qu'un accès lecture sur le fichier visé, jamais sur son dossier parent. Le panneau "Sources individuelles" exige désormais une affectation multi-projet à l'ajout. Les raccourcis présents dans les dossiers globaux ne sont jamais résolus par le parcours récursif : seule leur ligne `DRIVE_SOURCES` peut déclencher la lecture. Un binding explicite, y compris supprimé, prévaut aussi si la même cible est physiquement rencontrée dans un dossier global, afin d'empêcher tout contournement. Les raccourcis hérités sans binding restent visibles dans l'UI comme « à affecter » et ne sont pas scannés.

**Extraction obligatoire — politique conservatrice actée pour le GEM cible.** Interrogé explicitement, Gemini indique qu'un GEM ne suit pas dynamiquement une URL Drive ou Gmail présente dans un fichier de connaissance pour en lire le contenu. Cet auto-report suffit à imposer un fonctionnement fail-closed, mais pas à prouver la capacité du produit : un test témoin reste à exécuter. Tant que ce test ne prouve pas le contraire, une URL n'est qu'une référence ouvrable par l'humain. Toute information attendue dans une réponse doit donc être présente dans l'un des fichiers attachés au GEM, sous forme intégrale, synthétique ou résumée. `rag` continue à extraire les sources via les API Workspace et conserve le résultat nettoyé sur Drive : la révision courante est un cache reconstruisible, les anciennes révisions citées comme preuves forment une archive immuable.

**Traitement :**

- L'énumération des sources individuelles part des lignes `DRIVE_SOURCES` et ne résout aucun raccourci. Le raccourci fournit seulement son `targetId` à l'UI ; la cible n'est ouverte dans `process()` qu'après revalidation du binding. Les raccourcis hérités sans ligne s'arrêtent à la file d'affectation.
- La liste du `JobRunner` porte une clé stable `SOURCE:<SRC-id>` et utilise une nouvelle version de job lors de la migration ; ajouter, retirer ou réaffecter une source remet aussi le curseur à zéro.
- L'association porte sur la source entière. Si elle autorise A et B, tous ses chunks héritent de A et B et la source complète entre dans les deux corpus actifs ; les labels de classification décrivent les passages mais ne peuvent pas accorder un troisième projet.
- Chaque document produit des **chunks persistés** (`CHK-`) : un chunk = une slide, une page, une section de titre ou, à défaut de structure exploitable, un segment borné. Conserver `sourceId` et `anchor` — c'est ce qui permet de citer une source en réunion et d'appliquer des labels précis à un document multi-sujets.
- Le texte intégral nettoyé est écrit **une seule fois** dans le dossier de contenu extrait, au format JSONL versionné. `DOCUMENTS` et `CHUNKS` n'en gardent que les pointeurs et hashes.
- La classification s'exécute sur chaque chunk puis s'agrège au document. Les règles produisent des `ENTITY_LABELS` en statut `suggested` avec provenance ; une validation manuelle n'est jamais écrasée par un re-scan.
- Front-matter obligatoire en tête de chaque bloc publié (voir §5.7), avec l'ID du chunk, sa source, son ancre et tous ses labels validés.
- **Markdown à deux étages, sans découpage thématique physique** : un manifest/index toujours chargé, un fichier décisions/RAID, puis des shards corpus techniques. Les thèmes sont des vues du manifest et des métadonnées, pas des fichiers.
- Dans un scope donné, un chunk apparaît dans **un seul** shard. Un document multi-label n'est jamais recopié intégralement pour chacun de ses thèmes.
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
- Les résultats de toutes les requêtes `(projet, gmailLabelId)` sont d'abord réunis par `gmailThreadId` : un fil rencontré sous plusieurs labels n'est extrait et mis en cache qu'une fois. Tous les projets reconnus deviennent des labels `project` validés ; `projectCode` n'est qu'une projection principale déterministe à valider, jamais le filtre canonique du renderer.
- Thèmes, sous-thèmes et logiciels par `CLASSIFICATION_RULES`, au niveau des chunks du fil puis agrégés sur `THREADS`, comme pour les documents.
- `participants[]` résolus contre `PEOPLE` ; non résolus conservés en champ libre et signalés.
- Le `summary` global du fil reste un champ de confort ; la publication exige un résumé source × scope fondé uniquement sur les révisions retenues (§6.2), afin qu'un fil multi-projets ne divulgue pas un autre scope.

#### 5.2.5 Incrémental

- Détection de changement par `messageCount` + `lastHistoryId` (§4.7).
- Extraction limitée aux `gmailMessageId` absents de `EMAILS`.
- Le cache Drive représente néanmoins le **fil nettoyé complet** : les nouveaux messages sont ajoutés ou le fichier est reconstruit de façon idempotente. Ne conserver que les N derniers messages créerait une perte silencieuse incompatible avec une extraction obligatoire.
- Chaque nouveau corps nettoyé devient un chunk rattaché au fil ; aucun message isolé n'est publié comme entité autonome.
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

**Administration et profils d'accès.** L'administration de `planner` est une
page dédiée, distincte du Gantt, avec quatre sections : projet actif,
utilisateurs, tags et réglages partagés. Les accès propres à un classeur vivent dans
son onglet `Users` (`Email`, `Role`, `Updated At`, `Updated By`) et acceptent
exactement trois profils : `admin`, `editor`, `viewer`. `admin` gère le planning,
les utilisateurs et la configuration ; `editor` modifie uniquement le planning ;
`viewer` consulte, filtre et exporte. Chaque endpoint serveur de mutation applique
le profil requis : masquer un contrôle dans le navigateur n'est jamais une
autorisation. Une ACL structurée invalide échoue fermée et doit toujours garder
au moins un administrateur.

**Tags colorés.** Chaque classeur `planner` a son propre onglet `Tags`
(`Name`, `Color`) faisant la correspondance nom de tag → couleur, affichée en
étiquette dans la grille du Gantt. Un tag saisi sur une tâche sans encore
figurer dans ce registre s'y auto-enregistre avec une couleur de palette
cyclique ; un administrateur peut ensuite l'ajuster (ou supprimer l'entrée —
le tag reste alors en texte libre sur les tâches, simplement sans couleur)
depuis la section "Tags" de l'administration. Volontairement scopé au
classeur d'un seul projet (comme `Resources`), pas dans `core/referentiel` :
contrairement à `LABELS`, ce n'est pas un vocabulaire partagé entre
`rag`/`backlog`/`planner`.

L'ancien onglet `Admins` reste lisible temporairement et chaque ligne y vaut
`admin`. Son absence ou une liste vide conserve le mode ouvert historique. La
première modification d'accès migre atomiquement le classeur vers `Users` et
inscrit l'appelant comme premier administrateur si nécessaire. Pour une bascule
préparée avant déploiement, `scripts/migrate-planner-users.mjs` réalise la même
migration en dry-run par défaut. Les permissions Drive du classeur et de la
webapp restent une frontière externe : un profil Planner ne les accorde pas.

### 5.6 `rag` — webapp de contrôle et tableau de bord

Seule interface du module. Elle remplace le menu `onOpen` perdu avec les projets standalone, et porte le pilotage de la volumétrie.

**Bloc 1 — Exploitation**

- Boutons : lancer un scan Drive, lancer un scan Gmail, régénérer les Markdown.
- État du dernier job par source : traités / échecs / restants / durée / horodatage.
- File de quarantaine (≥ 3 échecs) avec le motif, et bouton de relance unitaire.
- Fils sortis de la fenêtre à la dernière exécution, avec lien Gmail — c'est le moment de les promouvoir en `permanent`.
- Sources et chunks non classés, ainsi que labels `suggested` : file de travail de validation. L'interface montre la règle, la confiance et le passage justificatif ; accepter/rejeter ne modifie jamais le document source.

**Bloc 2 — Volumétrie** *(voir §6)*

- **Une jauge par scope puis par fichier Markdown** : budget total du GEM, manifest, décisions/RAID et shards corpus ; tokens estimés / budget, code couleur au seuil `gemTokenWarnRatio`. Compteur `n/10` des fichiers générés.
- **Répartition** des tokens par source (Drive / Gmail), par projet, par thème, avec compteur des chunks sans scope et des chunks exclus par sélecteur.
- **Top 15 des sources et chunks les plus lourds**, triable, avec action directe : basculer `niveauInjection` en `synthese` ou `index_seul`. C'est l'écran qui rend le budget actionnable plutôt que constaté.
- **Tendance** : courbe issue de `VOLUMETRIE` (§6.4). Savoir qu'on est à 65 % est peu utile ; savoir qu'on a pris 8 points en un mois l'est beaucoup plus — c'est ce qui donne le délai avant saturation.
- Compteurs de contrôle : entités `restricted` exclues, `obsolete` / `superseded` exclues, entités sans `summary`, chunks sans projet validé et IDs réellement vérifiés comme attachés au GEM.

**Contraintes** : lecture seule sur les sources métier ; seules la validation des labels, `niveauInjection` et la promotion de fils sont modifiables. Aucune régénération automatique déclenchée par un affichage ; toute action longue passe par `JobRunner`, jamais dans le cycle de requête.

### 5.7 Front-matter — format commun

```markdown
---
id: CHK-001284
revision_id: CRV-a81f09c2b7d4
source_id: THR-000073
scope_code: GEM_ESI_TRANSFO_STEP_2
title: Mapping attributs CIRCE → Capital
source_type: gmail                  # gmail | drive
url: https://mail.google.com/...
entity_type: chunk
anchor: "Message du 2026-03-04 — DUPONT_S"
participants: [MARTIN_J, DUPONT_S]
start_date: 2026-02-18
last_message_date: 2026-03-04
message_count: 7
scan_date: 2026-08-06
labels:
  project: [ESI_TRANSFO_STEP_2]
  theme: [PLM, DATA_MIGRATION]
  sub_theme: [REPRISE_HISTORIQUE]
  software: [CIRCE, CAPITAL]
  person: [MARTIN_J, DUPONT_S]
  doc_type: [EMAIL_THREAD]
regime: permanent                   # window | permanent
injection_level: integral           # integral | synthese | index_seul
source_status: active               # active | obsolete | superseded
chunk_status: active                # active | superseded
replaced_by: null
---
```

Le mapping `labels` est canonique et contient toutes les dimensions validées effectives, y compris celles ajoutées plus tard au référentiel ; des champs de confort peuvent être calculés, jamais devenir une seconde source. Les labels `suggested` peuvent alimenter la file de validation et les diagnostics, jamais orienter silencieusement une réponse du GEM.

Instruction à intégrer au GEM : en cas de contradiction entre sources, privilégier la date la plus récente **et signaler explicitement la contradiction**.

---

## 6. Corpus statique et budget contextuel du GEM

La limite de 10 fichiers est structurante pour la **publication**, mais ne doit jamais déterminer la taxonomie. Les thèmes, logiciels, projets et personnes sont des labels ; les fichiers Markdown ne sont que des shards reconstruisibles.

### 6.1 Modèle de récupération retenu en mode fail-closed

**Hypothèse produit non vérifiée ; politique fail-closed actée en 2026-08 après interrogation ciblée de Gemini.** Si un manifest mentionne un document Drive ou un fil Gmail non attaché, le GEM est considéré incapable d'en parser le contenu pour répondre. Un test empirique avec une information témoin absente du manifest reste ouvert ; jusqu'à preuve contraire, l'architecture reste volontairement fail-closed.

Conséquences non négociables :

1. `rag` doit extraire le contenu via les API Workspace avant publication.
2. Le cache extrait sur Drive est nécessaire même si le GEM ne reçoit ensuite qu'une synthèse.
3. `index_seul` signifie réellement « le GEM ne connaît que le résumé » ; il ne doit jamais prétendre avoir consulté la source liée.
4. Les URLs servent à la traçabilité et à la vérification humaine, jamais de mécanisme de retrieval.

Une question reste ouverte et distincte : **parmi les fichiers effectivement attachés, le GEM charge-t-il tout en contexte ou effectue-t-il une récupération sélective interne ?** Ce point conditionne le budget optimal, mais pas l'obligation d'extraire.

| Limite | Valeur de conception | Effet |
|---|---|---|
| Fichiers Knowledge par GEM | **10 maximum** | Dicte le nombre de shards, pas leur sémantique |
| Contexte du modèle | ~1 M tokens, à confirmer sur le compte réel | Dicte le niveau `integral` / `synthese` / `index_seul` |
| Budget agrégé de publication | **700 000 tokens par défaut**, configurable | Garde une marge tant que le contexte réel et la récupération interne ne sont pas mesurés |

**Ordre de grandeur à vérifier tôt** : 500 documents à ~2 500 tokens représentent déjà ~1,25 M tokens, avant les fils de mail. Viser 60 à 70 % du budget mesuré, pas 95 %, et tester l'accès à une information distinctive au milieu de chaque gros shard.

### 6.2 Trois représentations, extraction unique

L'extraction et l'injection sont deux décisions indépendantes. Le texte nettoyé complet est toujours conservé comme cache reconstruisible ; `niveauInjection` décide seulement de ce qui entre dans le corpus du GEM.

| Niveau | Contenu publié | Destination |
|---|---|---|
| `summary` | Une phrase par source **et par scope**, fondée seulement sur les révisions retenues, avec labels et URL | Manifest — toujours présent |
| `synthese` | 10 à 15 lignes : décisions, chiffres, points ouverts, personnes | Shard corpus ou fichier décisions/RAID |
| `integral` | Texte du chunk avec ID, ancre et labels | Un unique shard corpus |

`niveauInjection` est résolu au niveau du chunk, avec héritage depuis la source :

- `integral` — récent, important ou explicitement promu ;
- `synthese` — niveau courant pour l'historique utile ;
- `index_seul` — seul le résumé de la source reste dans le manifest.

Le passage `integral` → `synthese` peut être automatique par ancienneté, mais toute surcharge manuelle est conservée. Une décision structurée n'est pas considérée comme une duplication de son passage source : c'est une entité métier distincte, avec statut et provenance.

Le renderer ne fabrique jamais silencieusement une représentation manquante : une source du scope sans résumé `GEM_SOURCE_SUMMARIES` valide pour le hash exact des révisions sélectionnées empêche le commit du manifest, et un chunk en niveau `synthese` sans synthèse empêche le commit du corpus. Le `resume`/`summary` global de `DOCUMENTS`/`THREADS` n'est jamais substitué, car un document A+B pourrait divulguer B dans le GEM A. La provenance et la validation de ces textes doivent être visibles. Le mécanisme initial de production — saisie humaine, résumé extractif déterministe ou modèle explicitement autorisé — reste à trancher en O-7.

**État d'implémentation au moment de cette révision** : l'extraction intégrale et le cache Drive existent ; les chunks ne sont pas persistés dans `CHUNKS`, les labels ne portent pas leur provenance, `synthese`/`niveauInjection` ne sont pas opérationnels, et le renderer recopie encore un document entier dans chacun de ses thèmes. Voir §9 pour la migration.

### 6.3 Conditionnement stable dans 10 fichiers

Pour chaque scope, `renderer/` produit au maximum neuf fichiers et garde une place de réserve :

| Fichier | Nombre | Contenu |
|---|---:|---|
| `<scope>_00_MANIFEST.md` | 1 | Instructions, taxonomie, catalogue des sources, résumés et index label → IDs/chunks |
| `<scope>_01_DECISIONS_RAID.md` | 1 | Décisions confirmées, risques, hypothèses, issues et dépendances avec liens de preuve |
| `<scope>_02_CORPUS_00.md` … `<scope>_08_CORPUS_06.md` | 7 par défaut | Chunks intégraux ou synthétiques, chacun présent une seule fois |
| Réserve | 1 | Non générée avec les 7 shards par défaut ; consommée seulement si un scope demande explicitement un 8e shard |

Invariant de configuration : `2 + gemCorpusShardCount <= gemMaxFiles`, avec `gemMaxFiles <= 10` et `gemCorpusShardCount` compris entre 1 et 8. Le manifest et le fichier décisions/RAID sont toujours générés, même vides, afin de conserver leurs IDs et rôles. Toute valeur utilisant le dixième emplacement doit être explicite dans `GEM_SCOPES`; il n'existe aucun fichier « réserve » vide attaché au GEM.

L'affectation est **déterministe et pilotée par la taille, jamais par les labels** : les sources sont triées par volume décroissant (égalité départagée par `sourceId`) puis placées dans le shard le moins chargé. Tous les chunks d'une source restent ensemble par défaut ; une source trop grosse est répartie à ses frontières de chunks. Le packer ne change jamais silencieusement `niveauInjection` : si un chunk ou le corpus reste hors budget, la génération échoue en proposant les candidats à basculer manuellement en `synthese`/`index_seul`. Aucun contenu n'est copié ni tronqué. Le placement peut évoluer entre deux générations lorsque le volume change ; les noms/IDs Drive des shards restent stables et le manifest est régénéré avec la nouvelle correspondance.

Les URLs Drive des neuf fichiers restent stables : `GEM_FILES` est l'autorité sur leurs `driveFileId`, et l'écriture se fait par ID, jamais en prenant arbitrairement le premier fichier portant un nom. Une génération porte un `generationId` commun, inscrit dans chaque fichier : validation complète en mémoire, écriture des shards et décisions, puis écriture du manifest **en dernier** comme marqueur de commit. Cela ne rend pas Drive transactionnel : pendant les écritures, le GEM peut momentanément voir deux générations. `GEM_GENERATIONS` rend l'état visible, l'instruction du GEM lui demande de signaler tout mélange de `generationId`, et une reprise se fait toujours en *roll-forward* de la génération incomplète. Les publications sont planifiées hors période d'usage sensible. Le manifest fournit autant de vues logiques que nécessaire — par thème, projet, logiciel, personne ou type — sans recopier le contenu référencé.

### 6.4 Mesure et garde-fous

**Mesurer, pas supposer.** À chaque génération de Markdown :

```ts
// Français : ~3,5 caractères par token. Estimation volontairement conservatrice.
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 3.5);
}
```

- `tokensIntegral` et `tokensSynthese` sont stockés par chunk et agrégés par source/shard.
- Un contrôle vérifie qu'un même `CHK-id` n'apparaît pas dans deux shards du même scope.
- **Échec bruyant au dépassement de `gemTokenBudgetPerFile`** — jamais de troncature silencieuse. Le job nomme le shard fautif et les chunks les plus lourds.
- **Échec bruyant au dépassement de `gemTokenBudgetTotal`**, même si chaque fichier respecte isolément son plafond. Neuf fichiers à 120 000 tokens ne constituent pas automatiquement un corpus admissible.
- **Alerte au franchissement de `gemTokenWarnRatio`** (70 %).
- Refus de générer un dixième fichier actif sans décision explicite, et refus absolu d'un onzième fichier.

**Feuille `VOLUMETRIE`** — une ligne par fichier et génération : `date`, `scope`, `fichier`, `nbSources`, `nbChunks`, `tokensEstimes`, `tailleOctets`, `ratioBudgetFichier`, `tokensScope`, `ratioBudgetScope`, `nbIntegral`, `nbSynthese`, `nbIndexSeul`, `nbChunksDupliques`, `nbChunksSansScope`. `nbChunksDupliques` doit toujours valoir zéro ; le contrôle en octets protège aussi la limite de 100 Mo, indépendamment de l'estimation des tokens.

### 6.5 GEMs scopés

Le stockage canonique est global, mais **chaque corpus publié est isolé avant le sharding**. Le cas courant est un GEM par projet ; des GEMs programme, logiciel ou transverse restent possibles. Chacun possède son propre scope, ses propres fichiers Drive dans `GEM_FILES` et son propre `gemTokenBudgetTotal`. Pour une source Drive gouvernée, l'isolation commence par l'autorisation de source entière portée par `DRIVE_SOURCES`, puis applique les autres sélecteurs ; aucune classification automatique ne peut l'élargir. Les sources issues des dossiers globaux ne bénéficieront du même invariant qu'après la phase `itemType: folder`.

`GEM_SCOPES` décrit le scope (`code`, `label`, `gemCorpusShardCount?`, `gemTokenBudgetTotal?`, `unclassifiedPolicy` `fail|exclude_with_warning|include_with_warning`, `status`). Les valeurs du scope, lorsqu'elles sont renseignées, remplacent les valeurs par défaut homonymes de `AppConfig` ; sinon les valeurs globales s'appliquent. `include_with_warning` est réservé à un scope transverse explicitement assumé ; le défaut d'un scope projet est `fail`. Ses conditions vivent dans `GEM_SCOPE_SELECTORS` :

| Colonne | Description |
|---|---|
| `scopeCode` | Code du scope parent |
| `groupCode` | Groupe booléen stable, par exemple `PROJECT` ou `SOFTWARE` |
| `dimension`, `labelCode` | Facette à tester, par exemple `project:PROJET_A` |
| `polarity` | `include` / `exclude` ; toute exclusion correspondante gagne |
| `status` | `active` / `deleted` |

Les inclusions d'un même `groupCode` sont reliées par **OU** ; les groupes sont reliés par **ET**. Ainsi « projet A ET (Capital OU Circe) » se représente par un groupe `PROJECT` contenant `project:PROJET_A`, puis un groupe `SOFTWARE` contenant `software:CAPITAL` et `software:CIRCE`. Cette forme évite de coder des conditions dans `renderer/` et reste éditable dans Sheets.

Le filtre est évalué **chunk par chunk**, avant le calcul des volumes et avant l'affectation aux shards. Les labels effectifs d'un chunk sont ses affectations `validated`, complétées par les labels validés de sa source portant `propagation: to_chunks`, moins ses exclusions validées directes. Les suggestions ne comptent jamais. Pour une source Drive gouvernée, les `projectCodes[]` vérifiés de `DRIVE_SOURCES` constituent toutefois l'autorisation externe de la source entière et sont projetés sur tous ses chunks avec `origin: source_authorization` : un label de classification ne peut ni ajouter un projet absent de cette liste, ni en retirer un dans la première phase. `projectCode` et les tableaux historiques de `DOCUMENTS`/`THREADS` ne sont pas utilisés pour le scoping.

Exemple de la granularité retenue pour Drive : le scope `GEM_PROJET_A` sélectionne `project:PROJET_A`. Si une source entière porte `DRIVE_SOURCES.projectCodes: [PROJET_A, PROJET_B]`, tous ses chunks entrent dans les GEMs A et B tant que chacun de ces projets est `in_progress`, même si la classification sémantique distingue un passage propre à A d'un passage propre à B. Cette duplication **entre deux GEMs** est volontaire et constitue la limite connue de l'autorisation au niveau source ; à l'intérieur d'un même scope, chaque chunk reste présent une seule fois. Une future autorisation au niveau chunk pourra réduire ce partage, mais elle n'est pas incluse dans la phase `DRIVE_SOURCES` initiale.

Une source ou un chunk sans projet validé n'est jamais absorbé silencieusement par un GEM projet. Pour une source individuelle, `unclassifiedPolicy` ne contourne jamais un binding `DRIVE_SOURCES` absent ou vide : la cible n'a alors même pas franchi l'ingestion. Pour les entités déjà ingérées, les non-classés alimentent `nbChunksSansScope` dans le tableau de bord et suivent `unclassifiedPolicy`. Seul `include_with_warning` exprime l'inclusion explicite des non-classés dans un scope transverse, sans accorder pour autant une autorisation Drive manquante. Lorsque le total sélectionné dépasse le million de tokens ou, plus strictement, le `gemTokenBudgetTotal` effectif, le renderer échoue : la remédiation est de resserrer le scope (projet, sous-projet, période ou autre groupe de labels), ou de valider des niveaux `synthese`/`index_seul`, pas de créer davantage de fichiers dans le même GEM.

`DECISIONS` et `RAID` sont filtrés par la **même expression de scope**, sur leurs propres labels validés. Les labels de leurs preuves peuvent alimenter une suggestion, mais ne les font jamais entrer automatiquement dans un projet. Une décision réellement commune porte explicitement plusieurs labels projet et apparaît alors dans les scopes concernés. Les références de preuve publiées sont limitées aux révisions de chunks sélectionnées dans le même scope ; les autres sont comptées comme preuves omises, sans titre ni extrait. La confidentialité effective reste malgré tout calculée sur toutes les preuves, publiées ou non. Une décision historique `superseded`/`revoked` n'est publiée intégralement que si elle satisfait elle-même le scope ; si seule sa remplaçante le satisfait, le manifest peut exposer un stub opaque (`id`, date, statut, relation), jamais son objet ni son motif.

### 6.6 Exclusions

La politique dépend du type d'entité :

- `restricted` et `deleted` sont exclus de **tous** les fichiers, sans exception ; seuls des compteurs anonymes peuvent signaler leur exclusion.
- Documents, fils et chunks `obsolete` ou `superseded` n'entrent pas dans les shards corpus ; leur remplacement actif porte l'information courante.
- Décisions `candidate` ne sont pas publiées. Les décisions `confirmed` sont courantes ; les décisions `superseded` ou `revoked` restent dans une section historique compacte de `DECISIONS_RAID`, explicitement marquées et reliées à la décision qui les remplace.
- Les labels `suggested` ne servent ni au scoping ni au front-matter publié. Ils restent visibles dans la file de validation.

La confidentialité effective d'une décision au rendu est le niveau maximal entre son propre champ et **toutes** ses preuves liées. `rag` calcule cette valeur sans modifier la ligne appartenant à `backlog`; toute preuve `restricted` exclut la décision de cette génération. Une règle d'ancienneté s'applique aux documents comme aux mails, avec le même mécanisme de promotion pour ce qui doit survivre.

---

## 7. Entités à créer

**`DECISIONS`** — dans `MyAssistant_Index`, car `backlog`, `rag` et `planner` doivent la lire. Champs : `id`, `objet`, `decision`, `alternativesEcartees`, `motif`, `statut` (`candidate` / `confirmed` / `superseded` / `revoked`), `dateDecision`, `dateEffet`, `dateRevue`, `decideurs[]`, `projetPrincipal`, `confidentiality`. **Écrivain unique : `backlog`.**

Les thèmes, logiciels et projets secondaires passent par `ENTITY_LABELS`. Il n'existe **aucun `sourceId` unique** : une décision peut être proposée dans un fil, confirmée en réunion puis documentée dans une spécification. Ses preuves sont des liens multiples (`derived_from`, `confirmed_by`, `supports`) ciblant une `CHUNK_REVISION` lorsque l'ancrage textuel précis est connu ; son historique utilise `supersedes`. Un candidat est éditable, mais le contenu d'une décision confirmée est immuable : une correction crée une nouvelle décision qui la remplace, seuls le statut et l'audit de l'ancienne évoluent. `backlog` seul crée les candidats, notamment depuis une action explicite de son UI sur une source ; un futur détecteur dans `rag` devra écrire une file de suggestions séparée, jamais `DECISIONS` directement. `backlog` initialise prudemment la confidentialité ; au rendu, `rag` recalcule la confidentialité effective comme le maximum de la décision et de toutes ses preuves, sans réécrire l'entité.

Dans huit mois, quand on demandera pourquoi tel arbitrage a été rendu, c'est l'entité qui sauve. C'est aussi une entrée de qualité exceptionnelle pour le GEM et la destination naturelle des fils promus en `permanent`.

**`RAID`** — dans `MyAssistant_Index`, champs `id`, `type` (`risque`/`hypothese`/`issue`/`dependance`), `libelle`, `probabilite`, `impact`, `mitigation`, `proprietaire`, `statut`, `dateRevue`, `confidentiality`. Écrivain unique : `backlog`.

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
7. **Un type d'entité ou une partition physique, un seul module écrivain.** Un type logique multi-écrivains est partitionné par module ; l'identifiant dérivé sert à l'idempotence et à la déduplication de l'union, jamais à sécuriser des écritures concurrentes dans une même feuille.
7 bis. **Tout label automatique conserve son origine, sa confiance et son état de validation.** Un re-scan ne remplace jamais une validation humaine.
7 ter. **Un label est une facette, pas un lien.** `LINKS` ne contient que des relations explicites entre entités.
8. **`rag` découvre et lit. `backlog` seul écrit dans les documents.**
8 bis. **Toute connaissance attendue du GEM doit être extraite et publiée.** Une URL Drive/Gmail n'est jamais considérée comme un contenu accessible dynamiquement.
9. **Aucun message de mail ingéré isolément** — l'unité est le fil.
10. **Aucune pièce jointe ingérée automatiquement.**
11. **Aucun fil `restricted` dans les Markdown du GEM** — et `restricted` est le défaut côté mail.
11 bis. **Aucune troncature silencieuse** — un dépassement de budget fait échouer le job, jamais couper le contenu.
11 ter. **Jamais plus de 10 fichiers Markdown par GEM.**
11 quater. **Aucun fichier Markdown par thème.** Les fichiers sont des shards techniques ; les thèmes sont des labels et des vues du manifest.
11 quinquies. **Le contenu d'un chunk apparaît dans un seul shard corpus par scope GEM.** Le manifest peut référencer son ID, mais toute duplication de son contenu entre shards est une erreur de génération.
12. **Aucun traitement long sans `JobRunner`.**
13. **Aucune suppression physique** — `status: deleted`.
14. **Aucune fonction d'entrée GAS hors du `footer`** de build.
15. **Aucun contenu volumineux en cellule** — Drive + pointeur.
16. **Aucun fichier `.html` séparé côté Apps Script.**
17. **Aucune modification dans l'éditeur Apps Script** — le flux est à sens unique.
18. Code, identifiants et commentaires en anglais ; libellés utilisateur et données métier en français.
19. **Aucun automatisme projet hors `in_progress`.** Les valeurs absentes ou inconnues sont inéligibles ; les corpus déjà publiés suivent la politique de gel/archivage définie en §4.3.1.
19 bis. **Aucune source Drive gouvernée lue avant autorisation.** Une ligne `DRIVE_SOURCES` active, non vide et entièrement résolue est requise avant l'extraction d'une source individuelle ; la classification n'accorde jamais une autorisation projet.

---

## 9. Ordre de travail

1. **Préalable** — `scripts/dump-doc-structure.mjs` : dumper le JSON d'une note de réunion réelle avec tâches natives. Tout le §5.3 en dépend.
2. Monorepo, chaîne esbuild (loaders texte, banner, footer), `typecheck`, GitHub Action, squelette de `core`.
3. `config`, `data` (`SheetRepository`, `Schema`), `referentiel` avec cache — `DEPARTEMENTS`, `PEOPLE`, `AFFECTATIONS`, `GEM_SCOPES`, `GEM_SCOPE_SELECTORS`, `DRIVE_SOURCES`, `DOCUMENTS`, `CHUNKS`, `CHUNK_REVISIONS`, `MEETINGS`, `THREADS`, `EMAILS`, `DECISIONS`, `RAID`, `GEM_FILES`, `GEM_GENERATIONS`, `GEM_SOURCE_SUMMARIES`, `VOLUMETRIE` et les partitions physiques `ENTITY_LABELS_RAG`, `ENTITY_LABELS_BACKLOG`, `ENTITY_LABELS_PLANNER` compris. `ENTITY_LABELS` reste le nom de la vue logique exposée au code.
4. `ids` (verrou intra-projet + IDs dérivés `LNK`/`LBL`), `links`, `jobs`, `drive`, `log`, `errors` — création des partitions physiques `LINKS_RAG`, `LINKS_BACKLOG`, `LINKS_PLANNER`, exposées comme une vue logique `LINKS`.
5. `scripts/seed-referentiel.mjs` : création du classeur complet — en-têtes, validations, jeu initial (logiciels connus : Windchill, CATIA V5 R33, VPM, CIRCE, Capital). Inclut `DEPARTEMENTS`, `PERSONNES` (avec migration `role` → `metier`) et `AFFECTATIONS`. Puis `scripts/print-properties.mjs`.
6. `scripts/sync-gmail-labels.mjs` : création des labels `PLM/{code}` depuis `PROJECTS`, renseignement des `gmailLabelId`, rapport des labels orphelins.
7. `rag` source Drive : découverte des candidats, registre `DRIVE_SOURCES` et file d'affectation multi-projets, garde fail-closed **avant lecture**, puis extraction intégrale, chunker déterministe (`stableKey` + ancre), réconciliation de `CHUNKS`, création de `CHUNK_REVISIONS` immuables, cache JSONL par source préservant les révisions référencées, hash et exclusion `restricted`. Première phase : `itemType: file` seulement ; l'héritage `folder` et l'isolation des descendants forment la phase suivante.
7 bis. Classification : candidats multi-label au niveau chunk, `rulesHash`/version de classification, réconciliation sans écraser le manuel, projection de compatibilité dans `DOCUMENTS`/`THREADS`, job de reclassification sans ré-extraction.
8. `rag` source Gmail : fenêtre + promotion, liste blanche, dédup par fil, **cache complet** du fil, un chunk stable par `gmailMessageId`, nettoyage configurable, incrémental par `historyId`, journalisation des sorties de fenêtre.
8 bis. Renderer : filtrage du scope sur les chunks/révisions et décisions/RAID, résumés source × scope, manifest + décisions/RAID + shards corpus, packer déterministe par volume, invariant d'unicité des chunks, `generationId`, prévalidation complète et écriture du manifest en dernier.
8 ter. Scopes et budget contextuel : évaluation chunk par chunk de `GEM_SCOPE_SELECTORS`, `estimateTokens`, `synthese`, `niveauInjection`, `GEM_FILES`, `GEM_GENERATIONS`, `VOLUMETRIE` et garde-fous multi-GEM.
8 quater. Webapp de contrôle de `rag` : validation des labels, exploitation, backfill/reclassification et tableau de bord de volumétrie par shard.
8 quinquies. Migration révision 7 : feuilles ajoutées sans casser les schémas existants. Les raccourcis individuels hérités restent visibles comme « à affecter », sans projet inféré depuis leur nom, leur dossier ou `DOCUMENTS.projectCode`; le scan les ignore jusqu'à la saisie humaine de `projectCodes[]`, qui crée leur ligne `DRIVE_SOURCES`. Après validation viennent le backfill idempotent des labels historiques, la ré-extraction par lots pour créer les chunks, la génération du nouveau corpus sous des noms distincts, la comparaison de couverture/volume, puis le remplacement **manuel** des fichiers Knowledge du GEM. Les anciens Markdown thématiques ne sont archivés qu'après validation ; les laisser attachés au GEM après la bascule constituerait une source obsolète concurrente.
9. `backlog` sur `core` + couche `ui/` inlinée ; CRUD `DECISIONS`/`RAID` dans l'index partagé, liens multi-sources et validation humaine.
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
- La révision 7 ajoute des tests obligatoires hors GAS : découpage et `stableKey`, réconciliation de chunks et révisions immuables, round-trip JSONL avec conservation des révisions citées, labels automatiques/manuels et `rulesHash`, fil Gmail multi-label traité une seule fois, garde `DRIVE_SOURCES` avant extraction (vide/supprimé/code inconnu/tous projets inactifs), source entière A+B lue une fois et rendue dans les deux scopes actifs, impossibilité pour une classification d'élargir l'autorisation, refus explicite de `itemType: folder` tant que sa phase n'est pas livrée, héritage/exclusion des autres labels de source sans boucle d'agrégation, sélecteurs de scope (OU intra-groupe, ET inter-groupes, exclusion prioritaire), isolation de deux projets et résumés sans fuite inter-scope, sharding déterministe par volume, unicité d'un `CHK-id` par scope, budgets/fichiers maximum, références du manifest et héritage de confidentialité des décisions.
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

- [ ] Le référentiel et l'index, feuille `DRIVE_SOURCES` comprise, sont créés par l'installation, `scripts/seed-referentiel.mjs` et les modèles `.xlsx` avec les mêmes en-têtes et validations — jamais à la main.
- [ ] Une note de réunion déposée directement dans un dossier global reste découverte par `rag`; une note ajoutée comme source individuelle exige une affectation projet avant lecture.
- [ ] Une source individuelle héritée sans affectation, liée à un code projet inconnu ou uniquement à des projets inactifs n'est ni extraite ni rendue et produit un diagnostic actionnable.
- [ ] Une source Drive affectée à A et B n'est extraite qu'une fois ; sa source entière est rendue dans les deux scopes lorsque A et B sont `in_progress`, et dans aucun scope inactif.
- [ ] Un label proposé par le classifieur ne peut jamais publier une source Drive dans un projet absent de `DRIVE_SOURCES.projectCodes[]`.
- [ ] Une source `restricted` reste exclue même lorsqu'elle possède une affectation `DRIVE_SOURCES` valide.
- [ ] `itemType: folder` est reconnu par le schéma mais refusé avec un diagnostic explicite tant que l'héritage et la révocation des descendants ne sont pas implémentés et testés.
- [ ] Chaque source extraite possède un cache JSONL unique, des lignes `CHUNKS` stables après un re-scan sans changement et des `CHUNK_REVISIONS` immuables lorsqu'un contenu évolue.
- [ ] Modifier `CLASSIFICATION_RULES` permet de reclasser une source inchangée sans rappeler l'API d'extraction et sans écraser les labels manuels.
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
- [ ] Le cache et les chunks de ce fil contiennent les 7 corps nettoyés, pas seulement les derniers messages.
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
- [ ] Une décision peut être reliée à plusieurs sources et à leurs chunks précis, puis être remplacée par une autre décision sans perdre l'historique.
- [ ] Modifier ultérieurement une source ne modifie ni le hash ni le texte de la `CHUNK_REVISION` déjà citée comme preuve d'une décision.
- [ ] Une décision dérivée d'une source `restricted` n'apparaît dans aucun fichier GEM.

**GEM**

- [ ] Un scan de 500 documents s'achève sans dépassement de quota, en plusieurs exécutions enchaînées.
- [ ] Les URLs des Markdown sont inchangées après un cycle complet de régénération.
- [ ] Le manifest contient un résumé d'une phrase par source × scope, fondé uniquement sur les révisions sélectionnées, ainsi que les vues label → source/chunk.
- [ ] Un document portant trois thèmes n'est pas recopié trois fois : chacun de ses chunks apparaît dans un seul shard du scope.
- [ ] Deux scopes projet A et B construits depuis le même index ne publient que des sources autorisées pour eux. Une source Drive autorisée entière pour A+B apparaît intégralement dans les deux corpus actifs ; chacun de ses chunks n'apparaît qu'une fois par corpus.
- [ ] Un chunk sans projet validé est compté et provoque l'échec ou l'avertissement configuré ; il n'entre jamais silencieusement dans un GEM projet.
- [ ] Chaque bloc publié contient `chunk_id`, `revision_id`, `source_id`, ancre, URL et mapping canonique de tous les labels validés effectifs.
- [ ] Le manifest est écrit en dernier et tous les fichiers d'une génération exposent le même `generationId`.
- [ ] La liste des `driveFileId` vérifiés comme attachés au GEM correspond exactement aux lignes actives de `GEM_FILES` pour son scope ; aucun ancien Markdown thématique ne reste attaché après la bascule.

**Corpus et budget contextuel**

- [ ] Aucun scope ne génère plus de 9 fichiers par défaut ni plus de 10 après décision explicite.
- [ ] Le dépassement du budget d'un fichier fait **échouer** le job avec un message nommant le fichier et les entités les plus lourdes — aucune troncature silencieuse.
- [ ] Le dépassement de `gemTokenBudgetTotal` fait également échouer le job, même lorsque chaque fichier respecte son plafond individuel.
- [ ] La taille réelle de chaque fichier reste inférieure à 100 Mo, indépendamment de l'estimation des tokens.
- [ ] Le franchissement de 70 % déclenche une alerte visible dans le tableau de bord.
- [ ] Basculer une source ou un chunk en `synthese` depuis le tableau de bord réduit effectivement le volume à la génération suivante.
- [ ] La feuille `VOLUMETRIE` permet de tracer la courbe de tendance sur au moins trois générations.
- [ ] `nbChunksDupliques` vaut zéro pour chaque génération validée.
- [ ] Le test témoin de déréférencement d'une URL Drive/Gmail non attachée a été exécuté et son protocole, son résultat et le modèle testé sont consignés ; quel que soit le résultat, D-012 reste applicable tant qu'une nouvelle décision ne la remplace pas.
- [ ] Le test restant d'accès profond **dans les fichiers attachés** (§6.1) a été réalisé et son résultat consigné dans le repo.
