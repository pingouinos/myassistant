# Backlog d'actions PMO — Apps Script Web App

Suivi d'actions façon Kanban/tableau, construit en **Google Apps Script
autonome** (standalone, non lié à une feuille), avec une **Google Sheet
comme base de données** — même modèle que [`planner`](../planner/). Une
"action" est une ligne de la feuille `ACTIONS` : projet, porteur,
description, statut, priorité, échéance, fréquence, nature, commentaires.

## Fonctionnalités

- **Vue Kanban** (colonnes par statut, glisser-déposer pour changer le
  statut d'une action — mise à jour optimiste côté client) et **vue
  tableau**, avec bascule entre les deux.
- **Filtres** par projet, statut, fréquence, nature.
- **Formulaire de création/édition** d'une action (modale).
- Cache serveur (`CacheService`, 15 min, isolé par feuille active).
- **API `doPost`** : point d'entrée HTTP authentifié par jeton partagé,
  appelé par `rag` pour créer des actions extraites de comptes-rendus de
  réunion — voir "Intégration avec `rag`" ci-dessous. Ce n'est **pas** un
  bouton dans l'interface : `backlog` ne fait plus lui-même de parsing de
  document, `rag` en est seul responsable.

## Structure des fichiers (dossier `src/backlog/`)

| Fichier | Rôle |
|---|---|
| `appsscript.json` | Manifeste du projet Apps Script (web app, `access: MYSELF`, `executeAs: USER_DEPLOYING`). |
| `ProjectConfig.gs` | Gère la Google Sheet **active** (ID stocké en propriété de script) — même principe que `planner`, pas encore d'écran de configuration dans l'interface. |
| `Registry.gs` | Référentiel partagé de projets (résolution nom/code/alias → entrée canonique) — copie identique de celui de `rag`, voir le README racine. |
| `RegistryValidation.gs` | Pose une liste déroulante de validation sur la colonne Projet de `ACTIONS`, à partir des noms du référentiel — voir "Listes déroulantes" ci-dessous. |
| `Code.gs` | Backend : `getActionsData`/`createAction`/`updateAction`/`updateActionStatus` (lecture/écriture de la feuille `ACTIONS`, détection de colonnes par sous-chaîne via `getColumnMapping`), et `doPost` (API pour `rag`). |
| `index.html` | Front-end complet (vues Kanban/tableau, filtres, modale de formulaire). |

## Installation

1. Sur [script.google.com](https://script.google.com), créez un **nouveau
   projet autonome**, puis recréez chaque fichier ci-dessus (même nom) en
   y copiant le contenu correspondant, y compris `appsscript.json`
   (**Paramètres du projet > afficher le fichier manifeste**).
2. **Déployer > Nouveau déploiement > Type : Application Web** — *Exécuter
   en tant que* : utilisateur qui déploie ; *Qui a accès* : `Uniquement moi`
   par défaut (le réglage n'empêche pas les appels serveur-à-serveur de
   `rag` vers `doPost`, voir plus bas).
3. Depuis l'éditeur Apps Script, exécutez une fois
   `setSpreadsheetId('URL_OU_ID_DE_LA_FEUILLE')` pour connecter la Google
   Sheet contenant l'onglet `ACTIONS` (colonnes : Projet, Porteur/Owner,
   Description/Action, Statut, Priorité, Échéance, Fréquence, Nature,
   Commentaires — noms détectés par sous-chaîne, voir `getColumnMapping`
   dans `Code.gs`, donc assez tolérants sur l'intitulé exact).
4. Ouvrez l'URL de la web app fournie après déploiement.

**Reste à faire** : un écran de configuration comme celui de `planner`
(voir le [GitHub Project](https://github.com/users/pingouinos/projects/3)
du dépôt pour le détail et le suivi).

## Intégration avec `rag`

`backlog` ne fait plus aucun parsing de document lui-même. `rag` scanne les
comptes-rendus de réunion (voir son README) et POSTe les actions qu'il y
trouve à l'endpoint `doPost` de ce module, qui les crée via
`createActionsDeduped_` — le même chemin de dédoublonnage (projet +
description normalisés, insensible aux accents/casse/ponctuation) que le
reste du module, pour ne jamais dupliquer une action déjà connue.

Corps JSON attendu par `doPost` :

```json
{
  "token": "...",
  "actions": [
    { "projet": "...", "description": "...", "porteur": "...", "sourceDocTitle": "..." }
  ]
}
```

Le `token` est la seule protection de cet endpoint : l'accès web app
`Uniquement moi` ne s'applique qu'aux appels de navigateur authentifiés,
pas aux appels serveur-à-serveur d'`UrlFetchApp` que fait `rag` — d'où le
jeton partagé plutôt qu'une dépendance à OAuth. Pour le configurer :

1. Depuis l'éditeur Apps Script de **`backlog`**, exécutez
   `generateApiToken()` et copiez le jeton affiché dans les journaux
   d'exécution.
2. Depuis l'éditeur Apps Script de **`rag`**, exécutez
   `setBacklogApiUrl('<URL /exec de ce déploiement backlog>')` puis
   `setBacklogApiToken('<jeton copié>')`.

`doPost` répond `{"created": [...], "skipped": [...]}` (mêmes formes que
les autres fonctions de création), ou `{"error": "..."}` si le jeton est
invalide ou le corps JSON malformé.

## Liste déroulante sur la colonne Projet

Pour limiter les fautes de frappe à la saisie plutôt que de compter
uniquement sur la résolution côté script (`resolveProject_`), la colonne
Projet de `ACTIONS` peut recevoir une liste déroulante de validation basée
sur les noms du référentiel. Google Sheets ne permettant pas de validation
de liste pointant directement vers un autre classeur, `refreshRegistryValidation()`
(`RegistryValidation.gs`) recopie les noms dans un onglet caché de cette
feuille (`_RegistryValidation`) avant de poser la validation.

Prérequis : un référentiel configuré (`setRegistrySpreadsheetId(...)`, voir
le README racine). À exécuter une fois depuis l'éditeur Apps Script
(`refreshRegistryValidation`), puis à **relancer manuellement après toute
modification du référentiel** (la copie locale n'est pas synchronisée en
direct). La validation n'invalide jamais rétroactivement une valeur déjà en
place (`setAllowInvalid(true)`) : elle guide la saisie, elle ne la
verrouille pas.
