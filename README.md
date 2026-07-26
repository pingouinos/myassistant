# Planning de projet — Apps Script Web App

Application de planning façon Microsoft Project (diagramme de Gantt,
dépendances entre tâches, glisser-déposer) construite en **Google Apps
Script**, avec une **Google Sheet comme base de données** et
[**vis-timeline**](https://visjs.github.io/vis-timeline/docs/timeline/)
(+ le plugin [**timeline-arrows**](https://github.com/javdome/timeline-arrows))
pour l'affichage.

## Fonctionnalités

- Diagramme de Gantt interactif : glisser-déposer pour déplacer/redimensionner une tâche.
- Dépendances entre tâches, affichées sous forme de flèches, avec détection des cycles.
- Mode "🔗 Lier des tâches" : clic sur deux barres pour créer/supprimer une dépendance.
- Formulaire de tâche **généré dynamiquement à partir des en-têtes de la feuille** :
  ajoutez une colonne dans la Google Sheet (ex: "Budget"), elle apparaît automatiquement
  comme champ dans le formulaire — sans toucher au code.
- Cache serveur (`CacheService`) pour limiter les allers-retours vers la feuille, et
  cache client (`sessionStorage`, style *stale-while-revalidate*) + mises à jour
  optimistes pour masquer la latence réseau.
- Verrouillage (`LockService`) pour éviter les collisions entre utilisateurs simultanés.

## Structure des fichiers (dossier `src/`)

| Fichier | Rôle |
|---|---|
| `appsscript.json` | Manifeste du projet Apps Script (fuseau horaire, mode d'exécution web app). |
| `Config.gs` | Constantes globales : nom de la feuille, synonymes de colonnes, clés/TTL de cache. |
| `Utils.gs` | Fonctions utilitaires (dates, normalisation de texte, génération d'ID). |
| `CacheStore.gs` | Wrapper au-dessus de `CacheService` avec découpage automatique des grosses valeurs. |
| `SchemaService.gs` | Détection dynamique des colonnes de la feuille à partir des en-têtes. |
| `DataService.gs` | CRUD des tâches (lecture, création, mise à jour, suppression, dépendances). |
| `Setup.gs` | Menu Google Sheets et création d'une feuille d'exemple. |
| `Code.gs` | Point d'entrée `doGet()` de la web app. |
| `Index.html` | Structure HTML de la page. |
| `CSS.html` | Feuille de style. |
| `JavaScript.html` | Logique front-end (rendu du Gantt, formulaire dynamique, appels serveur). |

## Installation

1. **Créez une Google Sheet** (vide) qui servira de base de données, par exemple
   "Planning de projet".
2. Ouvrez **Extensions > Apps Script**.
3. Dans l'éditeur Apps Script, supprimez le fichier `Code.gs` par défaut (vide) et
   créez un fichier pour chacun des fichiers du dossier `src/` de ce dépôt, avec
   exactement le même nom (par ex. créez un fichier script `DataService`, un fichier
   HTML `Index`, etc.), puis copiez-collez le contenu correspondant.
   - Remplacez aussi le contenu de `appsscript.json` (visible via **Paramètres du
     projet > Afficher le fichier manifeste "appsscript.json"**).
4. Enregistrez, puis **revenez sur la Google Sheet** et rafraîchissez la page :
   un menu **📅 Planning** apparaît.
5. Cliquez sur **📅 Planning > Initialiser la feuille "Tasks"** : cela crée la
   feuille `Tasks` avec les en-têtes attendus et un exemple de planning sur
   4 phases / 8 tâches.
6. Dans l'éditeur Apps Script : **Déployer > Nouveau déploiement > Type : Application Web**.
   - *Exécuter en tant que* : `Utilisateur qui déploie l'application` (par défaut dans
     `appsscript.json`) — seul le compte qui déploie a besoin d'un accès à la Sheet ;
     tous les autres utilisateurs de l'appli passeront par lui. Pour une attribution
     "par utilisateur" (chacun doit alors avoir accès à la Sheet), changez cette
     valeur pour `Utilisateur accédant à l'application`.
   - *Qui a accès* : `Tout le monde` par défaut (nécessite un compte Google connecté) ;
     restreignez à `Uniquement moi` ou `Utilisateurs de [votre domaine]` si besoin.
7. Ouvrez l'URL de la web app fournie après déploiement : le planning s'affiche.

> Astuce : pour tester rapidement sans déployer, utilisez le menu
> **📅 Planning > Ouvrir l'application (aperçu)**, qui ouvre l'app dans une boîte
> de dialogue directement depuis Google Sheets.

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
| Groupe | — | Phase / catégorie (affichée en libellé de ligne). |
| Avancement | — | Pourcentage d'avancement (0-100). |
| Dépendances | — | Liste d'IDs séparés par des virgules (ex: `T1,T2`). |
| Ressource | — | Personne assignée. |
| Couleur | — | Couleur hexadécimale de la barre (ex: `#4f8cff`), sinon une couleur est déduite du groupe. |

**Toute autre colonne** (ex: "Notes", "Budget", "Client"...) est automatiquement
traitée comme un champ personnalisé : elle s'affiche dans le formulaire d'édition
et est lue/écrite sans aucune modification de code. C'est ce qui rend la gestion
des colonnes dynamique.

Après avoir ajouté/renommé/réordonné des colonnes directement dans la feuille,
cliquez sur **🔄 Actualiser** dans la barre d'outils de l'application (ou
**📅 Planning > Vider le cache serveur**) pour forcer la relecture du schéma —
le cache du schéma expire de toute façon automatiquement au bout de 5 minutes.

## Notes de conception

- **Une tâche = une ligne** : chaque tâche est à la fois un "item" (la barre) et
  son propre "groupe" vis-timeline, ce qui reproduit la présentation en tableau
  de MS Project sans code de rendu personnalisé complexe.
- **Détection de cycles** : toute tentative de créer une dépendance qui formerait
  une boucle (A dépend de B qui dépend de A) est refusée côté serveur.
- **Résilience concurrentielle** : les écritures utilisent `LockService`, et la
  résolution ID → ligne de la feuille est vérifiée avant chaque écriture (avec
  reconstruction automatique de l'index en cas d'incohérence), pour rester
  robuste si plusieurs personnes modifient la feuille en même temps.
