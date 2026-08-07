# DECISIONS.md

Journal des arbitrages d'architecture. **Append-only** : on ajoute, on ne réécrit jamais. Une décision revenue en arrière fait l'objet d'une nouvelle entrée qui référence l'ancienne.

`ARCHITECTURE.md` dit *ce qui est décidé*. Ce fichier dit *pourquoi*, et surtout *ce qui a été écarté*. Sans lui, toute alternative rejetée est re-litigée à la première occasion.

Format : date / décision / alternatives écartées / motif / statut.

---

## D-001 — Bundling esbuild plutôt que Bibliothèque Apps Script

**Date** : 2026-08 · **Statut** : actée · **Réf.** : ARCHITECTURE.md §3.2

**Décision.** Le code partagé (`core`) est bundlé dans chaque module à la compilation. Un code source, trois artefacts autonomes.

**Écarté — le mécanisme « Bibliothèque » natif d'Apps Script.** Perte du typage à la frontière (`core` devient opaque : plus d'autocomplétion ni de vérification à la compilation, soit exactement ce que le développement en VSCode vise à obtenir) ; latence de résolution à chaque appel traversant la frontière ; traces d'erreur tronquées ; gestion de versions à repasser sur chaque consommateur ; la bibliothèque vivrait sur le compte professionnel, hors contrôle du repo.

Son seul avantage — un collage au lieu de trois en déploiement manuel — ne compense pas : publier une version puis bumper trois consommateurs coûte davantage que trois `Ctrl+V`.

**Réversibilité.** Un `core` correctement isolé pourra être publié en bibliothèque native plus tard, si l'outil se diffuse dans l'équipe et que des scripts tiers doivent le consommer.

---

## D-002 — Trois projets Apps Script standalone

**Date** : 2026-08 · **Statut** : actée · **Réf.** : ARCHITECTURE.md §3.1, §4.4

**Décision.** Les trois modules sont des projets indépendants, non liés à un classeur.

**Écarté — les scripts liés (*container-bound*).** Un script lié n'apporte que `getActiveSpreadsheet()` et `onOpen`, alors que les trois modules ouvrent de toute façon plusieurs classeurs. En face : copier un classeur copie son script et ses triggers (deux exemplaires du connecteur écrivant dans les mêmes documents est le scénario le plus dommageable du système) ; partager le classeur en édition partagerait le code ; le mettre à la corbeille supprimerait le projet et ses `ScriptProperties`.

**Conséquence assumée.** Perte du menu `onOpen` — remplacé par la webapp de contrôle de `rag` (§5.6). Et surtout : `PropertiesService` et `LockService` deviennent **cloisonnés par projet**, d'où D-003.

---

## D-003 — Identifiants de liens dérivés du contenu

**Date** : 2026-08 · **Statut** : actée · **Réf.** : ARCHITECTURE.md §4.4

**Décision.** `LNK` est écrit par les trois modules ; son identifiant est un hash de `sourceId|relation|targetId`, pas une séquence.

**Écarté — un compteur en `ScriptProperties`.** Les verrous étant cloisonnés par projet (D-002), deux modules pourraient générer le même identifiant simultanément — corruption silencieuse.

**Bénéfice.** L'idempotence est acquise par construction : la même arête produit toujours le même ID, donc rejouer un scan ne peut structurellement pas dupliquer un lien.

**Règle générale qui en découle.** Un type d'entité, un seul module écrivain. Toute entité multi-écrivains utilise un identifiant dérivé du contenu.

---

## D-004 — Découverte par balayage Drive uniquement

**Date** : 2026-08 · **Statut** : actée · **Réf.** : ARCHITECTURE.md §5.1

**Décision.** `rag` est le seul module qui découvre des documents, par balayage des dossiers Drive déclarés — notes de réunion comprises. `backlog` lit le registre `DOCUMENTS` et ne découvre rien.

**Écarté — la découverte des notes de réunion via Calendar.** Elle aurait imposé de balayer toutes les réunions passées et à venir pour ne rien manquer, et de fonder la découverte sur l'objet le plus fragile de la chaîne : une série modifiée, une réunion annulée, une invitation retirée, et l'événement disparaît alors que le document subsiste. Le Drive, lui, ne perd jamais un fichier.

**Limite acceptée.** Une note prise par un tiers dans son propre Drive et partagée n'est pas vue. Parade : un raccourci dans le dossier de notes, une fois par série.

**L'agenda reste un enrichissement facultatif** pour les participants et la série, jamais une dépendance.

---

## D-005 — Tâches natives Google Docs, lues via l'API Docs

**Date** : 2026-08 · **Statut** : actée, **non vérifiée contre un document réel** · **Réf.** : ARCHITECTURE.md §5.3

**Décision.** Les tâches natives des notes de réunion sont conservées comme mécanisme de saisie. `backlog` les lit via le **service avancé Docs (API v1)** et ancre l'idempotence par **named range**.

**Écarté — une convention de saisie maison** (tableau à colonnes imposées, marqueur `@AI:`). Une convention que les participants ne respectent pas est une convention morte. Le natif ne demande rien à personne, envoie la tâche dans les Google Tasks de l'assigné (la relance est externalisée) et fournit des chips structurés plutôt que du texte libre.

**Écarté — la lecture via l'API Tasks.** Elle ne restitue que les tâches assignées à soi : rédhibitoire pour un pilote transverse qui suit les actions des autres.

**Écarté — un marqueur textuel `[#ACT-xxx]` dans le document.** Le texte de l'item natif est synchronisé vers les Google Tasks de l'assigné ; le marqueur polluerait sa liste.

**⚠ À vérifier avant de s'appuyer sur `packages/backlog/src/sync/`.** La représentation des checklists dans `documents.get` a évolué plusieurs fois. Exécuter `scripts/dump-doc-structure.mjs` contre une note réelle et écrire le parser contre la structure observée. Consigner le résultat ici.

---

## D-006 — Gmail : ingestion par fils, fenêtre glissante et promotion

**Date** : 2026-08 · **Statut** : actée, **non exécutée contre un compte réel** · **Réf.** : ARCHITECTURE.md §5.2

**Décision.** L'unité d'ingestion est le fil (`THREADS`), jamais le message isolé ni la concaténation par projet. Périmètre = fenêtre glissante **plus** promotion explicite par label.

**Écarté — la concaténation par projet** (pratique antérieure). Un fil est une unité de sens réelle et surtout un **objet adressable** : il a un ID, donc il peut être cité par le GEM et lié dans le graphe. Une concaténation ne peut être ni l'un ni l'autre.

**Écarté — la fenêtre glissante seule.** Elle règle un problème de volume, pas de valeur : un arbitrage rendu il y a quatre mois vaut autant qu'au premier jour, et 80 % des mails ne valent rien à aucune date. Son défaut propre est l'**amnésie non observable** — le GEM répond différemment le mois suivant sans que rien ne le signale. D'où la promotion, et la journalisation des sorties de fenêtre.

**Régime de confidentialité inversé.** `restreint` par défaut côté mail, `normal` seulement si le fil porte un label de projet reconnu — l'inverse des documents. Motif : le mail est la source la plus risquée (appréciations sur des personnes, tensions entre entités, RH, pièces jointes sensibles au regard de l'export control). Aucune pièce jointe n'est ingérée automatiquement.

---

## D-007 — Le référentiel produit les labels Gmail

**Date** : 2026-08 · **Statut** : actée · **Réf.** : ARCHITECTURE.md §4.3.1

**Décision.** `PROJETS` est la source ; les labels Gmail en sont la projection, créés et renommés par `scripts/sync-gmail-labels.mjs`. Le rattachement passe par `gmailLabelId`, jamais par le nom.

**Écarté — maintenir les deux listes en parallèle** (pratique antérieure). Le jour où un libellé change, le label devient orphelin et les mails ne se rattachent plus à rien. L'ID, lui, survit au renommage.

---

## D-008 — Budget contextuel du GEM traité comme contrainte de conception

**Date** : 2026-08 · **Statut** : actée, **hypothèse à valider** · **Réf.** : ARCHITECTURE.md §6

**Décision.** Plafond de 10 fichiers par GEM inscrit comme contrainte dure ; volumétrie mesurée et stockée à chaque génération ; compression à deux niveaux (`resume` / `synthese` / intégral) pilotée par `niveauInjection` ; découpage multi-GEM par axe.

**Écarté — sélectionner ce qui entre dans le corpus.** La compression bat la sélection : mieux vaut tout garder en condensé que garder peu en intégral.

**Écarté — la troncature au dépassement.** Un dépassement fait échouer le job bruyamment. Même principe que la journalisation des sorties de fenêtre : rendre la perte observable.

**⚠ Trois points à vérifier sur le compte réel.** Les limites relevées datent de 2024-2025 et l'accès aux fichiers dans les Gems a d'abord été réservé aux offres Business/Enterprise. Surtout : **un Gem charge-t-il l'intégralité de ses fichiers en contexte, ou fait-il une récupération sélective ?** La différence est décisive pour le dimensionnement. Test décrit en §6.1 — consigner le résultat ici.

---

## D-009 — `planner` utilise `core`

**Date** : 2026-08 · **Statut** : actée · **Réf.** : ARCHITECTURE.md §5.4

**Décision.** `planner` passe par `core/config` et `core/data` comme les deux autres modules. Toute configuration locale est un résidu de portage à supprimer.

**Écarté — un `planner` autonome** avec son propre `service/config.ts`. Les dépendances de tâches vivent dans `LIENS`, feuille du référentiel : un `planner` isolé devrait soit renoncer au graphe — donc à l'objectif central du §2 — soit redéclarer `referentielSpreadsheetId`, ce qui n'est pas de l'isolation mais de la duplication.

L'inventaire de ce que `planner` consomme a tranché : `PROJETS`, `PERSONNES`, `AFFECTATIONS`, `LOGICIELS`, `THEMES`, `STATUTS`, les registres `DOCUMENTS` / `THREADS` / `ACTIONS`, le graphe, et l'essentiel de la boîte à outils. Ce n'est pas un consommateur marginal.

**Argument de fond.** Un GANTT sans liens vers le reste du système se tiendrait aussi bien dans un Sheet avec mise en forme conditionnelle. Ce qui justifie une webapp DHTMLX, c'est précisément le couplage.

**Besoin résiduel** — partager `planner` sans ouvrir le référentiel : à traiter par une vue en lecture seule ou un export, pas par une amputation de l'architecture.

---

## D-010 — Gouvernance projet : table d'affectations

**Date** : 2026-08 · **Statut** : actée · **Réf.** : ARCHITECTURE.md §4.3.6 à §4.3.8

**Décision.** Trois tables : `DEPARTEMENTS` (sigles organisationnels, hiérarchiques), `PERSONNES` recentrée sur l'identité, `AFFECTATIONS` en table d'association personne × projet, avec rôle, périmètre et dates.

**Écarté — une colonne `projetCode` dans `PERSONNES`.** La relation est plusieurs-à-plusieurs : une personne intervient sur plusieurs projets, avec un rôle différent sur chacun.

**Écarté — conserver `role` dans `PERSONNES`.** La colonne mélangeait deux notions incompatibles : le métier (stable, indépendant du projet) et la position dans une gouvernance (temporaire, propre à un projet). Renommée en `metier` ; la gouvernance part dans `AFFECTATIONS`.

**Non bloquant par construction.** `AFFECTATIONS` reflète la vision du pilote, pas l'organigramme officiel. Aucun traitement ne doit échouer sur une affectation manquante ; les incohérences sont signalées, jamais rejetées.

---

## Points ouverts

| # | Question | Comment trancher |
|---|---|---|
| O-1 | `clasp` est-il réellement inaccessible ? | ARCHITECTURE.md §3.7 — deux vérifications, une fois. Si oui, §3.5 et l'inlining UI deviennent facultatifs. |
| O-2 | Quel est le flux de déploiement canonique ? | Dépend de la mise en place effective de la GitHub Action (§3.5). Aligner `README.md` et `CLAUDE.md` sur la réponse — ils décrivent aujourd'hui deux procédures différentes. |
| O-3 | Un Gem charge-t-il tout son contexte ? | Test décrit en §6.1. Conditionne tout le dimensionnement de D-008. |
| O-4 | Structure réelle des checklists dans `documents.get` | `scripts/dump-doc-structure.mjs` contre une note réelle. Préalable à D-005. |
| O-5 | Passer au plan B (projet Apps Script unique) ? | À rouvrir si les trois collages et le cloisonnement `ScriptProperties` créent une friction avérée. Neutraliserait D-002 et D-003. |
