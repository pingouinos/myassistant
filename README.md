# MyAssistant — suite PMO assistée par IA (Google Apps Script)

Suite d'applications de gestion de projet, pensée pour vivre entièrement dans
Google Workspace : chaque module est un projet **Google Apps Script**
autonome, avec une **Google Sheet comme base de données** et une interface
web (`HtmlService`). L'objectif est de les faire converger vers un même
outil de pilotage de projet augmenté par de l'IA — planning, backlog
d'actions et base de connaissance (RAG) partageant à terme les mêmes
données de projet.

Ce fichier donne la vue d'ensemble ; chaque module a (ou aura) son propre
README détaillé dans son dossier.

## Modules (`src/`)

| Module | Rôle | État |
|---|---|---|
| [`planner/`](src/planner/) | Diagramme de Gantt interactif (DHTMLX Gantt) : phases, dépendances, ressources, glisser-déposer. | ✅ Fonctionnel et documenté — voir [`src/planner/README.md`](src/planner/README.md). |
| [`backlog/`](src/backlog/) | Backlog d'actions PMO en vue Kanban ou tableau (statut, priorité, porteur, échéance), avec import automatique des actions depuis un compte-rendu de réunion (Google Doc). | 🟢 Front-end + backend + `appsscript.json` — voir détail ci-dessous. Référentiel/Sheet réelle pas encore créés. |
| [`rag/`](src/rag/) | Base de connaissance : indexation de documents référencés par URL dans une Google Sheet, classés par projet/thème/sous-thème via des métadonnées saisies manuellement ; ingestion de l'agenda (Calendar) et des mails (Gmail) comme sources complémentaires. | 🟢 `Code.gs` + `appsscript.json` (script lié à une Google Sheet) — voir détail ci-dessous. Référentiel/Sheet réelle pas encore créés. |

## Où en est chaque module

### `planner` — Gantt
Le plus avancé des trois : projet Apps Script autonome complet (`appsscript.json`,
`Code.gs`, services serveur, front-end DHTMLX Gantt), avec sa propre feuille
"Tasks" comme source de vérité, schéma de colonnes détecté dynamiquement, cache
serveur/client, verrouillage concurrentiel, et un mode multi-projets (bascule
d'une Google Sheet à une autre depuis l'appli). Voir son README pour le détail
de l'installation et de l'architecture.

### `backlog` — Actions PMO
`index.html` (1133 lignes) porte toute la logique front : vue Kanban et vue
tableau, filtres (projet, statut, fréquence, nature), mise à jour de statut
optimiste (glisser-déposer entre colonnes Kanban), formulaire de création/
édition d'une action (champs `projet`, `porteur`, `description`, `fréquence`,
`nature`, `dateEcheance`, `priorité`, `statut`, `commentaires`).

`Code.gs` implémente le backend correspondant :
- `getActionsData()` lit l'onglet `ACTIONS` de la Google Sheet active, dont
  l'ID est désormais stocké en propriété de script plutôt que codé en dur
  (`ProjectConfig.gs`, même principe que dans `planner`) — à connecter une
  fois via `setSpreadsheetId('URL_OU_ID')` depuis l'éditeur Apps Script (pas
  encore d'écran de configuration dans l'interface). Cache serveur
  (`CacheService`, 15 min, isolé par feuille active) invalidé à chaque
  écriture.
- `getColumnMapping()` détecte les colonnes par sous-chaîne dans les en-têtes
  (ex: tout en-tête contenant `"status"`/`"statut"` devient la colonne
  statut) — plus permissif que la table de synonymes exacts de
  `SchemaService.gs` dans `planner`, donc à surveiller si un en-tête contient
  accidentellement l'un de ces fragments (ex: un en-tête contenant "id" comme
  sous-chaîne serait pris pour la colonne identifiant).
- `createAction()` / `updateAction()` / `updateActionStatus()` écrivent dans
  la feuille ; les actions sans colonne ID explicite reçoivent un identifiant
  synthétique `ACT-<numéro de ligne>`.
- `extractGoogleMeetingNotesActions(docUrl)` : **aucun appel à un modèle
  d'IA** malgré l'intitulé — c'est un parseur structurel du Google Doc (repère
  une section "Tâches"/"Action items"/"Next steps", puis les puces qui
  suivent, et devine le porteur via un motif `[Nom]` ou "par/avec Nom") qui
  crée directement les actions via `createAction()`. Le projet associé n'est
  plus deviné via des noms codés en dur : voir `Registry.gs` et la section
  "Référentiel de projets" ci-dessous.

**Reste à faire** : ajouter le `appsscript.json` manquant, et éventuellement
un écran de configuration comme celui de `planner` (voir "À faire pour
harmoniser la suite").

### `rag` — Base de connaissance / recherche augmentée
Contrairement à `planner`, ce module est un **script lié à une Google Sheet**
(container-bound, pas de web app/`doGet`) : il s'utilise depuis un menu
personnalisé ("🤖 Parsing PMO") ajouté à la feuille via `onOpen()`. Trois
onglets pilotent le pipeline :

- **`Documents`** : une ligne par document (lien Drive), avec métadonnées
  posées à la main — projet, thème, sous-thème, logiciel, mode de parsing
  (`auto`/`manuel`) — et deux colonnes remplies par le script : `Statut`
  (horodatage ou message d'erreur) et `Content` (texte extrait, nettoyé,
  tronqué à 49 000 caractères). L'extraction gère Google Docs, Sheets,
  Slides, et les PDF (converti en Google Doc via l'API Drive avancée pour
  en extraire le texte, OCR).
- **`Emails`** : **une ligne par thread Gmail** (pas par requête) — Thread ID,
  Projet, Dernier message, Expéditeur, Objet, Contenu (3 derniers messages de
  *ce* thread), Lien Gmail, Statut. `processEmails()` ne lit plus de requête
  Gmail définie à la main dans cet onglet : elle cherche `label:"<label>"`
  pour chaque label listé dans la colonne `Labels Gmail` de chaque projet
  actif du référentiel (`Registry.gs`), et n'écrit/mets à jour une ligne que
  si le thread est nouveau ou a reçu un message depuis le dernier passage
  (anti-doublon par Thread ID, même logique que `processDocuments()` pour
  les fichiers Drive). Objectif : un thread identifiable individuellement,
  pour pouvoir un jour le relier à une action du backlog — pas encore fait
  (voir "À faire").
- **`Agenda`** : liste des projets actifs/inactifs, utilisée pour filtrer les
  événements Google Calendar à venir (fenêtre de `DAYS_AHEAD_CALENDAR` jours)
  par mots-clés tirés du nom du projet — enrichis par les alias du
  référentiel quand le projet y est référencé (`Registry.gs`).

`generateMarkdownFile()` regroupe ensuite tout ce contenu par **code projet**
(agenda + documents traités + flux Gmail) dans un fichier
`Connaissances_<code>.md` sur Drive, avec une estimation du nombre de tokens
et du pourcentage de la limite d'1 million de tokens — regrouper par code
plutôt que par nom brut assaini évite que deux variantes d'orthographe du
même projet produisent deux fichiers séparés. **Le script ne fait aucun appel API à un
modèle d'IA** — c'est volontaire : l'usage prévu est de charger ce `.md`
comme contexte dans un **Gem** (Gemini personnalisé), faute d'accès à
Vertex AI dans le contexte professionnel actuel. Un déclencheur temporel
(`setup15MinCron`, toutes les 15 min) peut automatiser le pipeline complet
(`runFullPipeline`), avec une limite de 4,5 min par exécution et reprise
automatique via trigger pour rester sous les quotas Apps Script.

À terme, c'est probablement le module qui alimentera `planner` et `backlog`
en contexte (résumés, actions suggérées, réponses aux questions sur un
projet donné) — pour l'instant, il produit ce contexte sous forme de
fichiers `.md` indépendants, sans lien programmatique avec les deux autres
modules.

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
`parseFileContent`).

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
  (`resolveProjectDisplayName_`). `extractGoogleMeetingNotesActions()` ne
  devine plus le projet via des noms codés en dur ('Lean PLM', 'ESI...') :
  `guessProjectFromTitle_()` compare le titre du compte-rendu au nom/code/
  alias de chaque projet du référentiel, et retombe sur `'Non classé'`
  (au lieu de l'ancien défaut fixe `'ESI'`) si rien ne correspond.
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

Pas encore branché : `planner` (qui n'a pas de champ "Projet" en texte libre
à résoudre — un projet y est une Sheet entière) et aucune liste déroulante
Google Sheets pointant vers l'onglet `Themes` (validation de données à poser
manuellement une fois le référentiel créé, sur le même principe que
l'onglet `Resources` optionnel de `planner`).

Points encore ouverts :
- `Thème`/`Sous-thème` mono-valué ou multi-valué par document (un document
  peut couvrir plusieurs thèmes — si oui, valeurs séparées par virgule, même
  convention que les dépendances dans `planner`).
- `Nature` (`backlog`, ex: Technique/Risque/Gouvernance) reste-t-elle une
  taxonomie séparée de `Thème`/`Sous-thème` (probable, ce sont deux
  dimensions différentes : type d'action PMO vs domaine documentaire), ou
  faut-il les aligner dans un même vocabulaire ?
- Portée du référentiel : un seul référentiel global (adapté à un usage
  solo), ou un référentiel par portefeuille si ces outils sont partagés à
  plusieurs un jour ?
- Gouvernance : la résolution est souple partout aujourd'hui ; passer à une
  liste fermée sur `Projet` (rejet d'une valeur non référencée) reste à
  décider si les variantes orthographiques deviennent un problème réel en
  pratique.

## À faire pour harmoniser la suite

1. ~~Ajouter les manifestes `appsscript.json` manquants pour `backlog`
   (web app) et `rag` (script lié, avec le service Drive avancé activé pour
   la conversion PDF)~~ — fait. Reste à créer les onglets
   `Documents`/`Emails`/`Agenda` attendus par `rag` dans une Google Sheet
   dédiée (`Emails` : Thread ID, Projet, Dernier message, Expéditeur,
   Objet, Contenu, Lien, Statut — plus de colonne de requête, elle vient
   désormais du référentiel).
2. Éventuellement ajouter à `backlog` un écran de configuration comme celui
   de `planner` (actuellement, connecter une Google Sheet ne se fait qu'en
   exécutant `setSpreadsheetId(...)` depuis l'éditeur Apps Script).
3. Le chaînon IA manquant n'est pas un accès Vertex AI (indisponible dans le
   contexte pro actuel) : `rag` est justement conçu pour produire des
   fichiers `.md` par projet, pensés pour être chargés comme contexte dans
   un **Gem** (Gemini personnalisé, limite ~1M tokens) plutôt que d'appeler
   une API — `generateMarkdownFile()` calcule déjà le volume de tokens estimé
   pour suivre cette limite. `extractGoogleMeetingNotesActions` dans
   `backlog` reste lui un parseur structurel (pas d'appel IA), à améliorer
   éventuellement via le même Gem si besoin d'une extraction plus robuste.
4. Créer concrètement la Sheet référentiel (`createRegistrySpreadsheet()`
   depuis l'un des deux modules, puis `setRegistrySpreadsheetId(...)` dans
   l'autre) et la peupler ; sans ça, `resolveProject_` retourne toujours
   `null` et tout retombe sur l'ancien comportement (texte brut).
5. Poser une validation de données Google Sheets sur les colonnes
   `Projet`/`Thème`/`Sous-thème` des Sheets `backlog`/`rag`, pointant vers
   les onglets du référentiel, pour limiter les fautes de frappe à la
   saisie plutôt que de compter uniquement sur la résolution côté script.
6. Revoir `getColumnMapping()` dans `backlog` (détection de colonnes par
   sous-chaîne) si des en-têtes réels génèrent des faux positifs (ex: un
   en-tête contenant "id" comme fragment).
7. Relier un thread email (`Emails` de `rag`) à une action du backlog —
   reporté volontairement : détecter une action dans du texte libre d'email
   sans IA est peu fiable, et le dédoublonnage avec les actions existantes
   l'est encore moins. Piste envisagée : passer par le Gem plutôt que du
   code de détection fait main, plutôt qu'un lien 100% automatique.
8. Webapp d'administration dédiée, en 4ᵉ module rattaché à la Sheet
   référentiel : édition confortable de `Projets`/`Themes`, et à terme les
   réglages opérationnels de `rag` (labels Gmail, fréquence de récupération,
   volume de tokens estimé, ID de Sheet). Nécessite d'abord de rendre ces
   réglages pilotables par la donnée côté `rag` (la fréquence du cron et les
   stats de tokens ne sont aujourd'hui ni configurables ni persistées) —
   chantier à part, séquencé après les points ci-dessus.

## Installation

Voir [`src/planner/README.md`](src/planner/README.md) pour la procédure
d'installation détaillée d'un module **standalone** (création d'un projet
Apps Script autonome, déploiement en web app, connexion à une Google Sheet)
— applicable à `backlog` une fois son backend écrit. `rag` s'installe
différemment puisqu'il est **lié à une Google Sheet** : depuis cette feuille,
**Extensions > Apps Script**, y coller `Code.gs`, ajouter le service Drive
avancé (**Services > Drive API**), créer les onglets `Documents`/`Emails`/
`Agenda` attendus, puis recharger la feuille pour voir apparaître le menu
"🤖 Parsing PMO".
