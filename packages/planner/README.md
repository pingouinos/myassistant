# Planning de projet — Apps Script Web App

Application de planning façon Microsoft Project (diagramme de Gantt,
dépendances entre tâches, glisser-déposer) construite en **Google Apps
Script autonome** (standalone, non lié à une feuille), avec une **Google
Sheet comme base de données** et
[**DHTMLX Gantt (édition Community, MIT)**](https://github.com/DHTMLX/gantt)
pour l'affichage — une librairie de Gantt dédiée, pas une timeline générique
détournée : dépendances, jalons et hiérarchie de tâches repliable y sont
natifs, sans code de rendu personnalisé à maintenir. Comme dans Microsoft
Project, il n'existe **qu'un seul mécanisme de hiérarchie** : une "phase"
n'est rien de plus qu'une tâche sans parent (voir "Sous-tâches et rollup"
ci-dessous).

Le code est géré indépendamment de vos Google Sheets (versionné ici, sur
GitHub) : le projet Apps Script se contente de pointer vers la feuille de
calcul à utiliser, et peut **basculer d'une Google Sheet à une autre**
sans rien redéployer, depuis un écran de configuration intégré à
l'application (le "mode admin").

## Fonctionnalités

- Diagramme de Gantt interactif : glisser-déposer pour déplacer/redimensionner une tâche.
- Dépendances entre tâches : glissez depuis le bord d'une barre vers une autre pour créer
  un lien, avec détection des cycles côté serveur.
- Réordonnancement des tâches par glisser-déposer, au sein d'une même tâche parente.
- Sous-tâches : un bouton "+" (colonne dédiée dans le panneau de gauche — fait
  maison, pas la colonne `{name:"add"}` native de DHTMLX, qui crée réellement
  une tâche côté client sans passer de façon fiable par un événement
  interceptable) crée une sous-tâche de la tâche cliquée (le bouton "New Task"
  de la barre d'outils sert lui à créer une tâche de premier niveau, sans
  parent — une "phase"). Une tâche ayant des sous-tâches devient une
  tâche "sommaire" :
  ses dates et son avancement sont recalculés automatiquement à partir de ses
  enfants (min/max des dates, moyenne pondérée par la durée pour l'avancement),
  aussi bien à l'affichage qu'à l'enregistrement — voir "Sous-tâches et rollup"
  ci-dessous. Supprimer une tâche supprime aussi toute sa descendance.
- Formulaire de tâche **généré dynamiquement à partir des en-têtes de la feuille** :
  ajoutez une colonne dans la Google Sheet (ex: "Budget"), elle apparaît automatiquement
  comme champ dans le formulaire — sans toucher au code.
- **Multi-projets** : un seul déploiement peut servir plusieurs de vos Google Sheets ;
  changez de feuille source à tout moment via le bouton des paramètres de la barre d'outils.
- **Export en PNG** (bouton téléchargement de la barre d'outils) : choisissez une plage de
  dates à exporter, indépendante du zoom/défilement affiché à l'écran — pratique pour
  coller le planning dans une présentation (Google Slides...). Capture 100% côté
  navigateur (`html2canvas`) : aucune donnée n'est envoyée à un service tiers,
  contrairement à l'API d'export cloud native de DHTMLX (`export.dhtmlx.com`).
- **Masquage de phases** (bouton "Phases" de la barre d'outils, visible dès qu'il y a
  au moins 2 tâches de premier niveau) : décochez une phase pour la masquer entièrement,
  elle et toute sa descendance, aussi bien à l'écran qu'à l'export PNG — pratique pour
  préparer des exports "scénario" ne montrant qu'une partie du planning.
- **Administrateurs / lecture seule** : restreignez l'édition à une liste
  d'adresses e-mail (onglet "Admins", gérable depuis les paramètres) — les
  autres visiteurs voient le planning en lecture seule, restriction appliquée
  aussi bien côté interface que côté serveur. Voir "Contrôle d'accès" ci-dessous.
- Cache serveur (`CacheService`, isolé par feuille) pour limiter les allers-retours
  vers la feuille, et cache client (`sessionStorage`, style *stale-while-revalidate*)
  + mises à jour optimistes pour masquer la latence réseau.
- Verrouillage (`LockService`) pour éviter les collisions entre utilisateurs simultanés.

## Structure des fichiers (dossier `src/`)

| Fichier | Rôle |
|---|---|
| `appsscript.json` | Manifeste du projet Apps Script (fuseau horaire, mode d'exécution web app). |
| `Config.gs` | Constantes globales : nom de la feuille, synonymes de colonnes, clés/TTL de cache. |
| `ProjectConfig.gs` | Gère la Google Sheet **active** (ID stocké en propriété de script) : c'est ce qui permet de réutiliser ce même code sur plusieurs projets. |
| `Utils.gs` | Fonctions utilitaires (dates, normalisation de texte, génération d'ID). |
| `CacheStore.gs` | Wrapper au-dessus de `CacheService`, avec découpage automatique des grosses valeurs et isolation du cache par projet actif. |
| `SchemaService.gs` | Détection dynamique des colonnes de la feuille à partir des en-têtes. |
| `DataService.gs` | CRUD des tâches (lecture, création, mise à jour, suppression, dépendances). |
| `Setup.gs` | Création d'une feuille "Tasks" d'exemple dans le projet actif. |
| `Code.gs` | Point d'entrée `doGet()` de la web app. |
| `Index.html` | Structure HTML de la page, y compris l'écran de configuration. |
| `CSS.html` | Feuille de style. |
| `JavaScript.html` | Logique front-end (rendu du Gantt, formulaire dynamique, sélection du projet actif, appels serveur). |

## Installation

1. Sur [script.google.com](https://script.google.com), créez un **nouveau projet
   autonome** (Nouveau projet — ne partez pas d'une Google Sheet).
2. Supprimez le fichier `Code.gs` vide créé par défaut, puis recréez un fichier par
   fichier du dossier `src/` de ce dépôt, avec exactement le même nom (créez un
   fichier script `ProjectConfig`, un fichier HTML `Index`, etc.), et copiez-collez
   le contenu correspondant.
   - Remplacez aussi le contenu de `appsscript.json` (**Paramètres du projet >
     cocher "Afficher le fichier manifeste appsscript.json"**, puis l'éditer).
   - *(Alternative recommandée si vous êtes à l'aise en ligne de commande :
     utilisez [`clasp`](https://github.com/google/clasp) — `clasp create --type standalone
     --rootDir src --title "Planning de projet"` puis `clasp push` depuis ce dépôt.
     C'est le workflow le plus adapté pour garder le code versionné sur GitHub tout
     en le synchronisant avec Apps Script.)*
3. **Déployer > Nouveau déploiement > Type : Application Web**.
   - *Exécuter en tant que* : `Utilisateur qui déploie l'application` (par défaut) —
     seul votre compte a besoin d'un accès aux Google Sheets utilisées ; les autres
     visiteurs de l'appli passeront par vos droits.
   - *Qui a accès* : `Uniquement moi` par défaut dans `appsscript.json`, **à dessein** :
     l'écran de configuration permet de changer la feuille source pour tout le monde
     utilisant ce déploiement (voir "Sécurité" ci-dessous), mieux vaut donc restreindre
     l'accès tant que vous ne partagez pas volontairement l'outil. ⚠️ **Ne choisissez
     jamais "Anyone, even anonymous"** si vous comptez utiliser la gestion
     d'administrateurs (voir "Contrôle d'accès" ci-dessous) : Apps Script ne peut
     identifier personne en accès anonyme, la restriction ne fonctionnerait pas.
     Préférez "Uniquement moi"/des comptes précis, ou "Anyone with a Google account".
4. Ouvrez l'URL de la web app fournie après déploiement.
5. Au premier lancement, l'écran **Connexion à une Google Sheet** s'affiche : collez
   l'URL de la Google Sheet à utiliser comme source de données (elle peut être
   totalement vide), cliquez sur **Se connecter**, puis **Créer un exemple ici**
   pour générer la feuille `Tasks` avec un exemple de planning sur 4 phases (14
   tâches au total, dont une sous-tâche imbriquée sur 2 niveaux pour illustrer
   que la profondeur de hiérarchie est libre)
   (ou **Charger le planning** si vous avez déjà préparé vos propres colonnes).
6. Pour changer de projet plus tard (une autre Google Sheet), utilisez le bouton
   des **paramètres** (icône engrenage) dans la barre d'outils : cela rouvre le
   même écran de configuration.

## Structure attendue de la feuille "Tasks"

La première ligne contient les en-têtes de colonnes. L'application reconnaît les
noms de colonnes ci-dessous (insensible aux accents/majuscules) — voir
`FIELD_SYNONYMS` dans `Config.gs` pour la liste complète des synonymes acceptés :

| Colonne | Obligatoire | Rôle |
|---|---|---|
| ID | ✅ | Identifiant unique de la tâche (généré automatiquement à la création). |
| Tâche | ✅ | Nom de la tâche. |
| Parent | — | ID d'une autre tâche : fait de la ligne courante une sous-tâche, et **seul mécanisme de hiérarchie** de l'application (il n'y a pas de colonne "Phase/Groupe" séparée — une phase est simplement une tâche sans parent). Voir "Sous-tâches et rollup" ci-dessous. |
| Date Début | ✅ | Date de début (format date Sheets). |
| Date Fin | ✅ | Date de fin. |
| Avancement | — | Pourcentage d'avancement (0-100). |
| Dépendances | — | Liste d'IDs séparés par des virgules (ex: `T1,T2`). |
| Ressource | — | Personne(s) assignée(s), séparées par des virgules (ex: `Alice, Bob`). |
| Couleur | — | Couleur hexadécimale de la barre (ex: `#4f8cff`), sinon une couleur est déduite de la tâche racine. |
| Locked | — | Case à cocher : si cochée, la tâche n'est **jamais déplacée automatiquement** par la cascade de dépendances (utile pour une échéance externe fixe — contractuelle, réglementaire). Si une dépendance la viole malgré tout, un conflit est signalé (⚠️ sur la barre + dans la modale) plutôt qu'ignoré en silence. |

*(Ordre indicatif : celui généré par **Créer un exemple ici**. L'application ne se base que sur les noms d'en-têtes, jamais sur leur position — vous pouvez réordonner/renommer légèrement vos colonnes librement.)*

**Toute autre colonne** (ex: "Notes", "Budget", "Client"...) est automatiquement
traitée comme un champ personnalisé : elle s'affiche dans le formulaire d'édition
et est lue/écrite sans aucune modification de code. C'est ce qui rend la gestion
des colonnes dynamique.

### Onglet "Resources" (facultatif)

Un onglet nommé `Resources` (une ressource par ligne, en dessous de l'en-tête)
sert de liste de référence : s'il existe, le champ "Resource" du formulaire de
tâche devient une liste à cocher (une à plusieurs ressources par tâche) au lieu
d'un champ texte libre. Sans cet onglet, la colonne "Ressource" reste éditable
en texte libre (toujours avec la convention "valeurs séparées par des
virgules" pour en assigner plusieurs). Le menu **Créer un exemple** de
l'écran de configuration crée cet onglet automatiquement s'il n'existe pas
encore ; sinon, créez-le vous-même — vous pouvez par exemple y ajouter une
validation de données Google Sheets ("Liste à partir d'une plage") pointant
vers cet onglet pour éditer la colonne "Ressource" directement depuis la
feuille, en plus du sélecteur intégré à l'application.

Après avoir ajouté/renommé/réordonné des colonnes directement dans la feuille,
cliquez sur **Actualiser** dans la barre d'outils pour forcer la relecture du
schéma — il expire de toute façon automatiquement au bout de 5 minutes.

## Multi-projets : comment ça marche

L'ID de la Google Sheet active n'est **jamais codé en dur** : il est stocké dans
une propriété de script (`PropertiesService.getScriptProperties()`, clé
`ACTIVE_SPREADSHEET_ID`, voir `ProjectConfig.gs`), modifiable :
- depuis l'application, via le bouton des paramètres (appelle `setActiveSpreadsheet(url)`) ;
- ou manuellement depuis l'éditeur Apps Script, en exécutant une fois la fonction
  `setSpreadsheetId("URL_OU_ID_DE_LA_FEUILLE")`.

Le cache serveur (`CacheStore.gs`) préfixe automatiquement chaque clé avec l'ID de
la feuille active, pour qu'il n'y ait jamais de mélange entre deux projets.

⚠️ **Sécurité** : ce réglage est **global au déploiement**, pas par visiteur — tant
que vous êtes seul·e à utiliser l'URL de la web app (accès `Uniquement moi`), pas de
souci. Si vous partagez cette web app avec d'autres personnes **sans configurer de
liste d'administrateurs** (voir section suivante), gardez à l'esprit qu'elles
pourraient changer la feuille source pour tout le monde via le bouton des
paramètres ; dans ce cas, envisagez plutôt un déploiement séparé par équipe/projet,
ou configurez une liste d'administrateurs pour empêcher ça.

## Contrôle d'accès : lecture seule / administrateurs

Par défaut, **tout visiteur ayant accès à la web app peut tout modifier**. Pour
partager le planning en lecture seule (utile pour communiquer, sans risquer de
casser quelque chose) :

1. Ouvrez le bouton des **paramètres** (icône engrenage) dans la barre d'outils :
   une section **Project Admins** apparaît en bas de l'écran de configuration.
2. Listez-y les adresses e-mail (une par ligne) des personnes autorisées à
   éditer le projet, puis cliquez **Save Admins**. Cela crée/met à jour un onglet
   `Admins` dans votre Google Sheet (une adresse par ligne), comme l'onglet
   `Resources` facultatif.
3. Une fois cette liste non vide, **tous les autres visiteurs passent automatiquement
   en lecture seule** : contrôles d'édition masqués/désactivés (pas de création,
   pas de glisser-déposer, formulaire de détail en lecture seule), et — c'est
   le point important — **la restriction est aussi appliquée côté serveur**
   (`assertIsAdmin_` dans `DataService.gs`, appelé par chaque fonction d'écriture) :
   un visiteur en lecture seule ne peut pas non plus contourner l'interface en
   appelant directement les fonctions serveur.
4. Laisser la liste **vide** désactive toute restriction (comportement par défaut,
   pour ne jamais se retrouver bloqué·e dehors dès la création d'un nouveau projet).

⚠️ **Prérequis** : ça repose sur `Session.getActiveUser().getEmail()` pour
identifier qui accède à l'appli, qui ne fonctionne **que** si le déploiement n'est
pas en accès "Anyone, even anonymous" (voir étape 3 de l'installation ci-dessus).
En accès totalement anonyme, personne n'est identifiable et la liste
d'administrateurs n'aurait aucun effet.

## Sous-tâches et rollup

Une tâche peut avoir une autre tâche comme parent (colonne "Parent", voir
tableau ci-dessus) : elle devient alors sa **sous-tâche**. Dès qu'une tâche a
au moins une sous-tâche, elle devient elle-même une tâche **sommaire**
("summary task", même principe qu'un projet dans MS Project) :

- Ses dates (début = la plus précoce de ses enfants, fin = la plus tardive)
  et son avancement (moyenne pondérée par la durée de chaque enfant, un jalon
  comptant pour 1 jour) sont **recalculés automatiquement côté serveur**
  (`recomputeParentRollups_` dans `DataService.gs`) à chaque création,
  modification, déplacement ou suppression touchant l'un de ses enfants —
  et propagés vers le haut si elle est elle-même la sous-tâche d'une autre
  (hiérarchie sur plusieurs niveaux).
- Ses propres champs Date/Durée/Avancement deviennent **non éditables** dans
  le formulaire (toute valeur saisie serait immédiatement écrasée par le
  recalcul) — le formulaire les affiche en lecture seule avec une note
  explicative plutôt que de les cacher.
- Elle ne peut pas être déplacée/redimensionnée directement sur le
  diagramme (ses dates suivent ses enfants, pas l'inverse), et ne peut pas
  non plus **dépendre** directement d'une autre tâche (la case correspondante
  est désactivée dans le formulaire) : liez plutôt la dépendance à la ou aux
  sous-tâches concernées.
- **Supprimer une tâche supprime toute sa descendance** (sous-tâches,
  sous-sous-tâches...), comportement volontaire aligné sur celui de DHTMLX
  Gantt — la boîte de confirmation indique le nombre de sous-tâches
  concernées.

Pour créer une sous-tâche : cliquez sur le "+" qui apparaît au survol d'une
ligne de tâche dans le panneau de gauche (colonne dédiée à côté de "Task") —
la modale s'ouvre avec le Parent déjà pré-rempli. Le champ "Parent Task" du
formulaire permet aussi de rattacher/détacher une tâche existante (ou de la
laisser vide pour en faire une tâche de premier niveau, une "phase") ; toute
affectation qui créerait un cycle (une tâche devenant sa propre ancêtre) est
refusée côté serveur.

## Verrouillage de tâches (échéances fixes)

Par défaut, l'auto-scheduling par dépendances (cascade "fin → début") s'applique
à *toutes* les tâches, jalons compris — exactement comme dans MS Project, où un
jalon est planifié "Dès que possible" et bouge librement avec ses prédécesseurs.
Ce n'est pas toujours souhaitable : un jalon peut aussi représenter un
**engagement externe fixe** (échéance contractuelle, réglementaire...) qu'on ne
veut jamais voir se décaler silencieusement au fil des glissements amont.

La case **"Locked"** (colonne facultative, voir tableau ci-dessus) répond à ce
besoin — applicable à n'importe quelle tâche, pas seulement aux jalons :

- Une tâche verrouillée n'est **jamais déplacée automatiquement** par la
  cascade de dépendances ; seule une modification manuelle (formulaire ou
  glisser-déposer direct sur le diagramme) change sa date.
- Elle continue de fonctionner normalement comme **prédécesseur** d'autres
  tâches (rien ne change pour celles qui dépendent d'elle).
- Si une de ses dépendances finit malgré tout après sa date de début — la
  contrainte est violée puisqu'elle ne peut pas bouger pour s'y adapter —
  un **conflit** est signalé plutôt qu'ignoré en silence : icône ⚠️ devant
  son nom sur le diagramme, contour pointillé rouge sur sa barre, et message
  d'avertissement dans sa modale d'édition (voir `computeLockConflicts_`
  dans `DataService.gs`, recalculé à chaque lecture/écriture).

## Notes de conception

- **DHTMLX Gantt plutôt que vis-timeline** : le projet utilisait initialement
  vis-timeline (une librairie de timeline générique) avec un rendu de flèches et
  une hiérarchie de phases entièrement faits maison. Après plusieurs bugs
  récurrents à l'interface entre notre code et le CSS/DOM interne de
  vis-timeline, le projet est passé à DHTMLX Gantt (Community Edition, MIT),
  une librairie conçue nativement pour ce cas d'usage. `currentTasksById` reste
  la source de vérité côté client (voir `JavaScript.html`) ; la vue DHTMLX n'est
  qu'une **projection** reconstruite à partir de cet état
  (`renderGanttFromState_` / `buildGanttPayload_`), jamais l'inverse.
- **Hiérarchie unifiée (pas de colonne Phase/Groupe séparée)** : le projet a
  démarré avec deux mécanismes de hiérarchie distincts — une colonne
  "Groupe/Phase" en texte libre (avec syntaxe `>` pour les sous-phases,
  projetée côté client en tâches DHTMLX synthétiques de type `"project"`) et
  la colonne "Parent" pour les sous-tâches. Comme dans MS Project, une phase
  n'étant conceptuellement qu'une tâche récapitulative de plus haut niveau,
  les deux mécanismes ont été fusionnés en un seul : la colonne "Parent" est
  désormais l'unique source de vérité de la hiérarchie, à profondeur libre
  (`buildGanttPayload_` dans `JavaScript.html` n'a donc plus besoin de
  synthétiser un arbre de phases séparé). Côté serveur, `applyCascadeAndRollup_`
  (`DataService.gs`) boucle sur l'auto-scheduling par dépendances et le rollup
  des tâches parentes jusqu'à stabilisation, pour rester correct même quand
  une tâche dépend d'une tâche sommaire (un cas nouveau une fois les phases
  unifiées avec les tâches). Cette simplification a aussi permis de retirer
  le panneau de filtre "Phases" dédié : les triangles de repli natifs de
  DHTMLX (dont l'état est mémorisé pour toute tâche ayant des enfants, pas
  seulement les anciennes phases) couvrent le même besoin plus simplement.
- **Détection de cycles** : toute tentative de créer une dépendance — ou une
  relation parent/sous-tâche — qui formerait une boucle est refusée côté
  serveur (`taskDependsOn_` / `wouldCreateParentCycle_` dans `DataService.gs`).
- **Résilience concurrentielle** : les écritures utilisent `LockService`, et la
  résolution ID → ligne de la feuille est vérifiée avant chaque écriture (avec
  reconstruction automatique de l'index en cas d'incohérence), pour rester
  robuste si plusieurs personnes modifient la feuille en même temps.
