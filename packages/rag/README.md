# Base de connaissance PMO / générateur de contexte Gemini — Script lié

Contrairement à [`planner`](../planner/) et [`backlog`](../backlog/), ce
module est un **script Apps Script lié à une Google Sheet précise**
(container-bound) : pas de web app, pas de `doGet`, il s'utilise depuis un
menu personnalisé ("🤖 Parsing PMO") ajouté à la feuille via `onOpen()`, ou
depuis un déclencheur temporel toutes les 15 minutes. Il lit trois onglets
(`Documents`/`Emails`/`Agenda`), en extrait le contenu, et écrit un fichier
Markdown par projet sur Drive — pensé pour être chargé comme contexte dans
un **Gem** Gemini personnalisé, pas pour appeler une IA lui-même.

## Fonctionnalités

- **`Documents`** : une ligne par document Drive (lien), avec métadonnées
  posées à la main (projet, thème, sous-thème, logiciel, mode de parsing
  `auto`/`manuel`) et deux colonnes remplies par le script — `Statut`
  (horodatage ou message d'erreur) et `Content` (texte extrait, nettoyé,
  tronqué à 49 000 caractères). Gère Google Docs, Sheets, Slides, et les
  PDF (converti en Google Doc via l'API Drive avancée pour en extraire le
  texte, OCR). Un document déjà traité n'est ré-extrait que si son fichier
  Drive a été modifié depuis (comparaison avec l'horodatage embarqué dans
  `Statut`).
- **`Emails`** : une ligne **par thread Gmail** (pas par message). Les
  recherches Gmail sont construites automatiquement à partir de la colonne
  `Labels Gmail` de chaque projet actif du référentiel (`Registry.gs`), pas
  d'une requête codée en dur dans la feuille — un thread n'est ré-écrit que
  s'il a reçu un nouveau message depuis le dernier passage.
- **`Agenda`** : liste des projets actifs/inactifs, utilisée pour filtrer
  les événements Google Calendar à venir (fenêtre `DAYS_AHEAD_CALENDAR`
  jours) par mots-clés du projet (enrichis par ses alias si référencé).
- **Extraction des actions de réunion** (`MeetingActions.gs`) : voir
  section dédiée ci-dessous — `rag` est seul responsable de repérer les
  actions dans les comptes-rendus et de les envoyer à `backlog`.
- **`generateMarkdownFile()`** regroupe le tout par **code projet stable**
  (pas par nom brut, pour que deux variantes d'orthographe convergent vers
  un seul fichier) dans `Connaissances_<code>.md` sur Drive, avec une
  estimation du volume de tokens par rapport à la limite d'1M d'un Gem.
- **Pipeline chunké** (`MAX_EXECUTION_TIME` = 4,5 min) : `processDocuments`/
  `processEmails` s'interrompent avant la limite d'exécution Apps Script et
  se reprogramment automatiquement via un déclencheur à +1 min, pour
  traiter un grand nombre de documents/threads sans erreur de timeout.

## Structure des fichiers (dossier `src/rag/`)

| Fichier | Rôle |
|---|---|
| `appsscript.json` | Manifeste (script lié, pas de bloc `webapp`) ; déclare le service Drive avancé (`enabledAdvancedServices`) nécessaire à la conversion PDF → texte. |
| `Code.gs` | Menu (`onOpen`), pipeline d'extraction (`processDocuments`/`processEmails`), agenda (`fetchUpcomingEventsForProject`), génération des `.md` (`generateMarkdownFile`), utilitaires de parsing/limites. |
| `MeetingActions.gs` | Extraction des actions de réunion et envoi à l'API de `backlog` — voir ci-dessous. |
| `Registry.gs` | Référentiel partagé de projets — copie identique de celui de `backlog`, voir le README racine. |
| `RegistryValidation.gs` | Pose des listes déroulantes de validation sur Projet/Thème/Sous-thème de `Documents`, à partir du référentiel — voir "Listes déroulantes" ci-dessous. |
| `Setup.gs` | Création des onglets `Documents`/`Emails`/`Agenda` manquants avec les bons en-têtes, sans jamais toucher un onglet déjà présent. |

## Installation

1. Depuis la Google Sheet à utiliser comme base : **Extensions > Apps
   Script**.
2. Supprimez le fichier vide créé par défaut, puis recréez chaque fichier
   du tableau ci-dessus (même nom) en y copiant le contenu correspondant,
   y compris `appsscript.json` (**Paramètres du projet > afficher le
   fichier manifeste**).
3. **Services > Ajouter un service > Drive API** (service avancé, requis
   pour l'extraction des PDF).
4. Rechargez la feuille pour voir apparaître le menu **"🤖 Parsing PMO"**.
5. Utilisez l'entrée **"🗂️ Créer les onglets manquants"** du menu pour
   générer `Documents`/`Emails`/`Agenda` avec les bons en-têtes
   (`setupRagSheets()` dans `Setup.gs`).
6. **"⏱️ Activer la mise à jour auto (Toutes les 15 min)"** installe le
   déclencheur temporel (`runFullPipeline`) ; sinon, lancez l'extraction à
   la demande via **"⬇️ Lancer l'extraction manuelle"**.

## Structure attendue des onglets

En-têtes reconnus **insensibles à la casse mais sensibles aux accents**
(contrairement à `SchemaService.gs` de `planner`, voir `getHeaderMap` dans
`Code.gs`) :

**`Documents`** : `Projet`, `Thème`, `Sous-thème`, `Logiciel`,
`Parsing Mode` (`auto`/`manuel`), `URL Fichier`, `Nom du fichier`,
`Content`, `Statut`.

**`Emails`** : `Thread ID`, `Projet`, `Dernier message`, `Expéditeur`,
`Objet`, `Contenu`, `Lien`, `Statut`.

**`Agenda`** : `Projet`, `Actif`.

## Extraction des actions de réunion (`rag` → `backlog`)

`rag` est **seul responsable** de repérer les actions dans les
comptes-rendus de réunion — pas de bouton manuel côté `backlog`. Dans
`processDocuments()`, toute ligne `Documents` dont la colonne `Sous-thème`
vaut exactement **`Minutes of Meeting`** (valeur de catégorisation déjà
saisie à la main, jamais déduite) et dont le fichier est un **Google Doc
natif** (l'extraction s'appuie sur la structure du document — titres,
listes — pas sur du texte brut) est scannée par
`extractMeetingActionItems_` (`MeetingActions.gs`) : repère une section
"Tâches"/"Action items"/"Next steps", puis ses puces, et devine le porteur
via un motif `[Nom]` ou "par/avec Nom".

Les candidats trouvés sont envoyés à l'API `doPost` de `backlog` (voir son
README) via `UrlFetchApp`, qui les crée avec sa propre déduplication —
`rag` transmet le nom de projet brut (colonne `Projet` de la ligne) sans le
résoudre lui-même, `backlog` s'en charge via le référentiel partagé.

C'est le seul lien programmatique entre les deux modules à ce jour, et il
suppose une configuration manuelle une fois (à faire depuis l'éditeur Apps
Script de **ce** module, après avoir généré un jeton côté `backlog` via
`generateApiToken()`) :

```
setBacklogApiUrl('<URL /exec du déploiement backlog>')
setBacklogApiToken('<jeton copié depuis backlog>')
```

Sans ces deux propriétés configurées, l'extraction est simplement ignorée
(avec une ligne de journal) — ça ne bloque jamais le reste du pipeline.

## Listes déroulantes (Projet/Thème/Sous-thème)

Pour limiter les fautes de frappe à la saisie plutôt que de compter
uniquement sur la résolution côté script (`resolveProject_`), les colonnes
Projet/Thème/Sous-thème de `Documents` peuvent recevoir une liste
déroulante de validation basée sur le référentiel (`Registry.gs`). Google
Sheets ne permettant pas de validation de liste pointant directement vers
un autre classeur, `refreshRegistryValidation()` (`RegistryValidation.gs`)
recopie d'abord les valeurs dans un onglet caché de cette feuille
(`_RegistryValidation`) avant de poser la validation.

Prérequis : un référentiel configuré (`setRegistrySpreadsheetId(...)`, voir
le README racine). Menu **"🔽 Mettre à jour les listes déroulantes"**, à
**relancer manuellement après toute modification du référentiel** (la
copie locale n'est pas synchronisée en direct). La validation n'invalide
jamais rétroactivement une valeur déjà en place (`setAllowInvalid(true)`) :
elle guide la saisie, elle ne la verrouille pas.

## Notes de conception

- **Aucun appel à un modèle d'IA** : ce n'est pas un oubli, il n'y a pas
  d'accès Vertex AI dans le contexte professionnel actuel. Le pipeline
  entier existe pour produire des `.md` destinés à être chargés comme
  contexte dans un Gem Gemini plutôt que d'appeler une API de complétion.
- **Détection par sous-thème plutôt que par titre** : l'extraction des
  actions de réunion cible une valeur de métadonnée déjà maintenue par
  l'utilisateur (`Sous-thème = "Minutes of Meeting"`) plutôt que de deviner
  à partir du nom du fichier — plus fiable, et cohérent avec le reste du
  module qui ne fait aucune classification automatique.
