# Planning de projet — Apps Script Web App

Application de planning façon Microsoft Project (diagramme de Gantt,
dépendances entre tâches, glisser-déposer) construite en **Google Apps
Script autonome** (standalone, non lié à une feuille), avec une **Google
Sheet comme base de données** et
[**DHTMLX Gantt (édition Community, MIT)**](https://github.com/DHTMLX/gantt)
pour l'affichage — une librairie de Gantt dédiée, pas une timeline générique
détournée : dépendances, jalons et hiérarchie de phases repliable y sont
natifs, sans code de rendu personnalisé à maintenir.

Le code est géré indépendamment de vos Google Sheets (versionné ici, sur
GitHub) : le projet Apps Script se contente de pointer vers la feuille de
calcul à utiliser, et peut **basculer d'une Google Sheet à une autre**
sans rien redéployer, depuis un écran de configuration intégré à
l'application (le "mode admin").

## Fonctionnalités

- Diagramme de Gantt interactif : glisser-déposer pour déplacer/redimensionner une tâche.
- Dépendances entre tâches : glissez depuis le bord d'une barre vers une autre pour créer
  un lien, avec détection des cycles côté serveur.
- Réordonnancement des tâches par glisser-déposer, au sein d'une même phase.
- Formulaire de tâche **généré dynamiquement à partir des en-têtes de la feuille** :
  ajoutez une colonne dans la Google Sheet (ex: "Budget"), elle apparaît automatiquement
  comme champ dans le formulaire — sans toucher au code.
- **Multi-projets** : un seul déploiement peut servir plusieurs de vos Google Sheets ;
  changez de feuille source à tout moment via le bouton des paramètres de la barre d'outils.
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
     l'accès tant que vous ne partagez pas volontairement l'outil.
4. Ouvrez l'URL de la web app fournie après déploiement.
5. Au premier lancement, l'écran **Connexion à une Google Sheet** s'affiche : collez
   l'URL de la Google Sheet à utiliser comme source de données (elle peut être
   totalement vide), cliquez sur **Se connecter**, puis **Créer un exemple ici**
   pour générer la feuille `Tasks` avec un exemple de planning sur 4 phases / 8 tâches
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
| Date Début | ✅ | Date de début (format date Sheets). |
| Date Fin | ✅ | Date de fin. |
| Groupe | — | Phase (regroupe les tâches, panneau repliable). Sous-phases imbriquées via `>` (ex: `Construction > Fondations`). |
| Avancement | — | Pourcentage d'avancement (0-100). |
| Dépendances | — | Liste d'IDs séparés par des virgules (ex: `T1,T2`). |
| Ressource | — | Personne(s) assignée(s), séparées par des virgules (ex: `Alice, Bob`). |
| Couleur | — | Couleur hexadécimale de la barre (ex: `#4f8cff`), sinon une couleur est déduite du groupe. |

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
souci. Si vous partagez cette web app avec d'autres personnes, gardez à l'esprit
qu'elles pourraient changer la feuille source pour tout le monde via le bouton des paramètres ;
dans ce cas, envisagez plutôt un déploiement séparé par équipe/projet.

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
- **Phases = tâches "project" synthétiques** : la colonne Phase/Groupe (avec sa
  syntaxe `>` pour les sous-phases) est toujours un simple champ texte de la
  feuille ; côté client, elle est transformée en tâches DHTMLX de type
  `"project"` (identifiants préfixés `phase::`) servant de parents aux tâches
  réelles — la hiérarchie repliable de DHTMLX fait le reste nativement.
- **Détection de cycles** : toute tentative de créer une dépendance qui formerait
  une boucle (A dépend de B qui dépend de A) est refusée côté serveur.
- **Résilience concurrentielle** : les écritures utilisent `LockService`, et la
  résolution ID → ligne de la feuille est vérifiée avant chaque écriture (avec
  reconstruction automatique de l'index en cas d'incohérence), pour rester
  robuste si plusieurs personnes modifient la feuille en même temps.
