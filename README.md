# MyAssistant — suite PMO assistée par IA (Google Apps Script)

Suite d'applications de gestion de projet, pensée pour vivre entièrement dans
Google Workspace : chaque module est un projet **Google Apps Script**
autonome, avec une **Google Sheet comme base de données** et une interface
web (`HtmlService`). L'objectif est de les faire converger vers un même
outil de pilotage de projet augmenté par de l'IA — planning, backlog
d'actions et base de connaissance (RAG) partageant à terme les mêmes
données de projet.

Ce fichier donne la vue d'ensemble et les préoccupations transverses aux
trois modules (référentiel de projets partagé, conventions communes) ;
chaque module a son propre README détaillé dans son dossier pour tout ce
qui est spécifique à son installation/architecture.

## Modules (`src/`)

| Module | Rôle | État |
|---|---|---|
| [`planner/`](src/planner/) | Diagramme de Gantt interactif (DHTMLX Gantt) : phases, dépendances, ressources, glisser-déposer. | ✅ Fonctionnel et documenté — voir [`src/planner/README.md`](src/planner/README.md). |
| [`backlog/`](src/backlog/) | Backlog d'actions PMO en vue Kanban ou tableau (statut, priorité, porteur, échéance). Expose aussi une API (`doPost`) que `rag` appelle pour y créer les actions qu'il extrait des comptes-rendus de réunion. | 🟢 Front-end + backend + `appsscript.json` — voir détail ci-dessous. Référentiel/Sheet réelle pas encore créés. |
| [`rag/`](src/rag/) | Base de connaissance : indexation de documents référencés par URL dans une Google Sheet, classés par projet/thème/sous-thème via des métadonnées saisies manuellement ; ingestion de l'agenda (Calendar) et des mails (Gmail) comme sources complémentaires. Extrait aussi les actions des comptes-rendus de réunion (`Sous-thème = "Minutes of Meeting"`) et les envoie à `backlog`. | 🟢 `Code.gs` + `appsscript.json` (script lié à une Google Sheet) — voir détail ci-dessous. Référentiel/Sheet réelle pas encore créés. |

## Où en est chaque module

### `planner` — Gantt
Le plus avancé des trois : projet Apps Script autonome complet (`appsscript.json`,
`Code.gs`, services serveur, front-end DHTMLX Gantt), avec sa propre feuille
"Tasks" comme source de vérité, schéma de colonnes détecté dynamiquement, cache
serveur/client, verrouillage concurrentiel, et un mode multi-projets (bascule
d'une Google Sheet à une autre depuis l'appli). Voir son README pour le détail
de l'installation et de l'architecture.

### `backlog` — Actions PMO
Web app Apps Script autonome (Kanban + vue tableau, formulaire de création/
édition), avec la même logique de Sheet active que `planner`
(`ProjectConfig.gs`) et une détection de colonnes plus permissive
(par sous-chaîne, `getColumnMapping()`, à surveiller si un en-tête contient
un fragment ambigu). Expose aussi une API (`doPost`) pour recevoir les
actions extraites par `rag`. Voir
[`src/backlog/README.md`](src/backlog/README.md) pour le détail
(installation, structure de la feuille `ACTIONS`, configuration de
l'intégration avec `rag`).

**Reste à faire** : un écran de configuration comme celui de `planner` (voir
le [GitHub Project](https://github.com/users/pingouinos/projects/3) du dépôt
pour le détail et le suivi).

### `rag` — Base de connaissance / recherche augmentée
Contrairement à `planner`/`backlog`, ce module est un **script lié à une
Google Sheet** (container-bound, pas de web app/`doGet`) : il s'utilise
depuis un menu personnalisé ("🤖 Parsing PMO") ajouté à la feuille via
`onOpen()`, ou un déclencheur temporel toutes les 15 min. Lit trois onglets
(`Documents`/`Emails`/`Agenda`), en extrait le contenu (Docs/Sheets/Slides/
PDF, threads Gmail par label, événements Calendar), et écrit un fichier
`Connaissances_<code>.md` par projet sur Drive — pensé pour être chargé
comme contexte dans un **Gem** Gemini personnalisé (**aucun appel à un
modèle d'IA** dans le script lui-même, faute d'accès Vertex AI dans le
contexte professionnel actuel). Il est aussi seul responsable de repérer
les actions dans les comptes-rendus de réunion et de les envoyer à
l'API de `backlog`. Voir [`src/rag/README.md`](src/rag/README.md) pour le
détail (installation, structure des onglets, configuration de
l'intégration avec `backlog`).

À terme, c'est probablement le module qui alimentera aussi `planner` en
contexte (résumés, actions suggérées, réponses aux questions sur un projet
donné) — pas encore fait.

## Socle technique commun

`planner` et `backlog` sont tous les deux des web apps Apps Script
(`doGet` + `HtmlService`) communiquant avec le serveur via
`google.script.run`, avec mise à jour optimiste côté client, gestion des
erreurs (`withFailureHandler`), un cache serveur (`CacheService`) isolé par
feuille active, et — désormais dans les deux modules — un `ProjectConfig.gs`
qui référence la Google Sheet active via `PropertiesService` plutôt qu'un ID
codé en dur (bascule possible sans redéployer, via `setSpreadsheetId(...)`
depuis l'éditeur Apps Script ; `planner` va plus loin en exposant aussi cette
bascule dans un écran de configuration intégré à l'application, que
`backlog` n'a pas encore).

Ils diffèrent surtout sur la résolution du schéma de colonnes : `planner`
utilise une table de synonymes exacte (`SchemaService.gs`), `backlog`
détecte les colonnes par sous-chaîne dans les en-têtes
(`getColumnMapping()`) — plus permissif, donc à surveiller si un en-tête
contient un fragment ambigu (ex: "id" dans un mot).

`rag` suit un modèle différent, et c'est cohérent avec son usage (pas
d'interface web, un pilotage depuis la feuille elle-même) : **script lié**
(container-bound) à une Google Sheet précise, déclenché par menu (`onOpen`)
ou trigger temporel, sans `HtmlService` ni cache — il lit/écrit directement
dans les onglets `Documents`/`Emails`/`Agenda` de la feuille à laquelle il est
attaché. Pas de bascule multi-projets ici : une feuille = un espace de
classement.

Chaque module reste un **projet Apps Script séparé** avec son propre
déploiement. `backlog` a désormais un `appsscript.json` identique à celui de
`planner` (web app, `access: MYSELF`) ; `rag`, en script lié (pas de bloc
`webapp`), déclare le service Drive avancé (`enabledAdvancedServices`)
nécessaire à la conversion PDF → texte (`Drive.Files.create` dans
`parseFileContent`). Une exception à l'indépendance totale des modules :
`rag` appelle l'URL web app déployée de `backlog` via `UrlFetchApp` pour
l'extraction des actions de réunion (voir ci-dessus) — un jeton partagé
(pas OAuth) sert d'authentification, l'accès web app `MYSELF` ne
s'appliquant qu'aux appels de navigateur, pas aux appels serveur-à-serveur.

`backlog` et `rag` partagent aussi désormais `Registry.gs` (voir section
suivante), dupliqué à l'identique dans les deux modules plutôt que factorisé
en **Apps Script Library** — ces trois projets étant indépendants, Apps
Script ne permet pas de partager du code entre eux sans passer par une
Library (étape de publication manuelle dans l'éditeur). La duplication est
le choix le plus simple pour l'instant ; en cas de modification de
`Registry.gs`, reporter le changement dans les deux copies.

## Référentiel de projets

Avant : "Projet" était un champ texte libre à trois endroits différents et
sans vocabulaire partagé : le nom de la Sheet dans `planner`, une colonne
`projet` dans `backlog` (onglet `ACTIONS`), une colonne `projet` (+ `thème`/
`sous-thème`) dans `rag` (onglets `Documents`/`Emails`/`Agenda`) — et des noms
de projets carrément codés en dur dans `extractGoogleMeetingNotesActions`
(`backlog/Code.gs`) et dans le matching par mots-clés de `rag`
(`fetchUpcomingEventsForProject`). Deux variantes d'orthographe suffisaient à
fragmenter les données et à casser tout enrichissement croisé.

**Décision de granularité retenue** : on part sur **1 projet = 1 code stable
= 1 Google Sheet `planner`** (le mapping le plus simple, qui correspond à
l'usage actuel). Ce n'est pas un plafond : une colonne `Programme` laissée
vide pour l'instant permettra plus tard de regrouper plusieurs codes projet
sous un même chapeau — façon "master project" dans MS Project — sans revoir
le schéma.

Le référentiel vit dans une Google Sheet dédiée (son propre ID, résolu via
un mécanisme équivalent à `ProjectConfig.gs`), avec deux onglets séparés —
l'identité d'un projet et la taxonomie de contenu n'ont pas la même durée de
vie ni le même propriétaire :

**Onglet `Projets`**

| Colonne | Rôle |
|---|---|
| Code projet | clé stable, ex: `ESI-T2` — jamais affichée, jamais renommée |
| Nom affiché | libellé courant, modifiable sans casser les jointures |
| Programme | optionnel, vide aujourd'hui — point d'ancrage pour l'agrégation multi-projets future |
| Sheet ID planner | ID de la Google Sheet Gantt associée (relation 1:1) |
| Alias / mots-clés | enrichit le matching Calendar dans `rag` (`fetchUpcomingEventsForProject`) |
| Labels Gmail | liste de labels Gmail (séparés par virgule) que `rag` interroge pour ce projet — remplace la requête libre codée à la main dans l'ancien onglet `Emails` |
| Actif | remplace la colonne "Active" de l'onglet `Agenda` de `rag` ; contrôle aussi si `rag` cherche les emails de ce projet |

**Onglet `Themes`**

| Colonne | Rôle |
|---|---|
| Thème | valeur de premier niveau |
| Sous-thème | rattaché à un thème parent |

### Implémentation (`Registry.gs`)

`Registry.gs` existe désormais à l'identique dans `backlog/` et `rag/`
(dupliqué, pas une Library Apps Script — voir "Socle technique commun"
ci-dessus pour le compromis). Il expose :

- `createRegistrySpreadsheet(name)` — à exécuter **une seule fois**, depuis
  l'éditeur Apps Script de n'importe lequel des deux modules : crée une
  nouvelle Google Sheet avec les onglets `Projets` et `Themes` (en-têtes
  posés), et la configure comme référentiel actif du module où on l'a
  lancée.
- `setRegistrySpreadsheetId('URL_OU_ID')` — à exécuter dans **l'autre**
  module pour qu'il pointe vers le même référentiel (l'ID n'est jamais codé
  en dur, même principe que `ProjectConfig.gs`).
- `resolveProject_(rawNameOrCode)` — résout un texte libre (code, nom
  affiché, ou alias) vers l'entrée canonique `{code, nom, programme,
  sheetIdPlanner, alias, labelsGmail, actif}`, avec cache (`CacheService`,
  5 min). Retourne `null` (jamais une erreur) si le référentiel n'est pas
  configuré ou si rien ne correspond — la résolution est **souple** partout
  pour l'instant : une valeur non référencée est conservée telle quelle
  plutôt que rejetée, la gouvernance stricte reste un point ouvert (voir
  ci-dessous).
- `getProjectsRegistry_()` — liste tous les projets (avec cache) ; utilisé
  directement par `rag` pour itérer sur les projets actifs ayant des
  `labelsGmail` configurés (voir `processEmails()` ci-dessous).

Branché à plusieurs endroits concrets :
- **`backlog`** : `createAction()`/`updateAction()` résolvent
  `actionData.projet` vers son nom canonique avant écriture
  (`resolveProjectDisplayName_`) — y compris pour les actions créées via
  `doPost` par `rag`, qui transmet le nom de projet brut (colonne `Projet`
  de l'onglet `Documents`) sans le résoudre lui-même.
- **`rag`** : `fetchUpcomingEventsForProject()` enrichit les mots-clés de
  matching Calendar avec les alias du projet résolu (au lieu de découper
  seulement le nom brut). `processEmails()` construit ses recherches Gmail
  directement à partir de la colonne `Labels Gmail` de chaque projet actif
  (plus aucune requête définie à la main dans une Sheet de `rag`).
  `generateMarkdownFile()` regroupe désormais les documents/emails par
  **code projet** (stable) plutôt que par nom brut assaini, et utilise le
  nom affiché canonique pour le titre du `.md` et l'appel à
  `fetchUpcomingEventsForProject` — deux variantes d'orthographe du même
  projet convergent donc vers un seul fichier `Connaissances_*.md`.
- **`backlog`/`rag`** : `RegistryValidation.gs` (une version par module,
  pas un fichier partagé — la colonne cible diffère) pose des listes
  déroulantes de validation sur Projet (`backlog`) et Projet/Thème/
  Sous-thème (`rag`), à partir d'une copie locale du référentiel dans un
  onglet caché — Google Sheets ne permet pas de validation de liste
  pointant directement vers un autre classeur. Voir la section "Listes
  déroulantes" de chaque README de module ; à relancer manuellement après
  toute modification du référentiel.

Pas encore branché : `planner` (qui n'a pas de champ "Projet" en texte libre
à résoudre — un projet y est une Sheet entière).

Points encore ouverts et tâches restantes : voir le
[GitHub Project "MyAssistant"](https://github.com/users/pingouinos/projects/3)
du dépôt (issues étiquetées `question` pour les décisions de conception,
`enhancement` pour le reste) — c'est la source de vérité pour l'état
d'avancement, ce README ne duplique plus cette liste.

## Installation

Chaque module a sa propre procédure d'installation détaillée dans son
README : [`src/planner/README.md`](src/planner/README.md),
[`src/backlog/README.md`](src/backlog/README.md),
[`src/rag/README.md`](src/rag/README.md). En résumé : `planner`/`backlog`
sont des projets Apps Script **autonomes** à déployer en web app ;
`rag` est **lié à une Google Sheet** (Extensions > Apps Script depuis cette
feuille).
