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

## D-011 — `clasp` non retenu pour l'instant côté compte pro, déploiement manuel maintenu là — activé côté compte perso

**Date** : 2026-08-09 · **Statut** : partiellement actée — activé pour le déploiement de test (compte Google perso), en attente d'un retour de l'architecte (IT) pour le déploiement réel (compte Workspace employeur) · **Réf.** : ARCHITECTURE.md §3.5, §3.7, §3.8bis · **Répond à** : O-1 (retiré des points ouverts)

**Précision importante, ajoutée après une nouvelle discussion.** L'utilisateur opère **deux espaces cloisonnés** : un déploiement de test sous son compte Google personnel (PC perso), et le déploiement réel sous le compte Google Workspace de son employeur (poste professionnel) — deux comptes Google distincts, chacun avec ses propres projets Apps Script, jamais mélangés. La politique qui bloque potentiellement `clasp` (API activée, app cliente autorisée) **est attachée au compte**, pas à la machine : s'authentifier avec le compte perso depuis n'importe quelle machine n'active jamais de politique Workspace employeur. Ça change la portée de cette décision : rien n'empêche `clasp` côté compte perso, où aucune contrainte IT ne s'applique — seul le côté compte pro reste soumis au retour de l'architecte.

**Décision.** Le flux de déploiement manuel (copier/coller `dist/*.gs` dans l'éditeur Apps Script, §3.5) est maintenu **pour le compte pro**. Pour le compte perso, `npm run push` (`clasp push` par module, voir CLAUDE.md) remplace le copier/coller — mis en place le 2026-08-09, sur la machine où Node/npm/`clasp` fonctionnaient déjà sans les frictions rencontrées sur le poste pro (voir plus bas).

**Décision.** Le flux de déploiement manuel (copier/coller `dist/*.gs` dans l'éditeur Apps Script, §3.5) est maintenu. La vérification préalable du §3.7 a été menée sur le poste professionnel de l'utilisateur ; `clasp` n'est pas retenu pour l'instant.

**Motivation à plus long terme, au-delà du confort personnel.** L'objectif affiché est de distribuer ce toolkit à d'autres chefs de projet. Le collage manuel dans trois éditeurs Apps Script, tolérable une fois pour soi-même, ne l'est plus dès qu'il faut le refaire à chaque nouvel utilisateur — l'utilisateur le formule comme "pas industriel" en l'état. `clasp` (création/push automatisés des projets Apps Script depuis le repo) est la voie identifiée pour lever ça. La faisabilité de principe n'est pas mise en doute — l'utilisateur a déjà vu `clasp` utilisé dans des ressources IT internes — seule la viabilité sur ce poste précis (droits, proxy) reste incertaine.

**Ce qui a été vérifié, dans l'ordre.**
1. API Apps Script activée côté compte Google utilisé — ✅.
2. Node/npm absents du poste pro (pas de droits admin) — installables sans installeur via l'archive `.zip` officielle, décompressée dans l'espace utilisateur, `PATH` utilisateur (pas système). Fonctionne, avec deux frictions Windows standard rencontrées et résolues en cours de route : blocage SmartScreen/"Mark of the Web" sur les binaires téléchargés (`Unblock-File` en PowerShell), puis erreur `SELF_SIGNED_CERT_IN_CHAIN` côté `npm`/`npx` — le réseau de l'entreprise intercepte le HTTPS (proxy d'inspection), et Node ne fait pas automatiquement confiance au certificat racine que le navigateur accepte déjà.

**Écarté — poursuivre les contournements (importer le certificat d'entreprise dans la config Node, ou désactiver `strict-ssl`) sans passer par l'IT.** Techniquement surmontable (voir ci-dessus). Mais l'utilisateur a jugé la démarche limite sur un poste professionnel sans validation de son service IT — jugement partagé : l'absence de droits admin et l'interception TLS sont vraisemblablement des contrôles volontaires, pas des oublis à contourner en silence. La dernière vérification du §3.7 (`npx clasp login`, qui aurait testé si l'organisation autorise l'app cliente `clasp` elle-même côté consentement OAuth) n'a donc pas été effectuée.

**Conséquence.** Côté compte pro : §3.5 et l'inlining de l'UI (§4.9) restent la norme, pas facultatifs — ne pas construire de flux qui suppose `clasp` disponible là. Côté compte perso : `clasp` est maintenant réellement utilisé (`.clasp.json` par module, gitignoré — jamais l'ID de script de quiconque commité) ; `appsscript.json` est copié dans `dist/` au build spécifiquement pour que `clasp push` le pousse aussi, sans changer le flux manuel documenté pour le pro.

**Prochaine étape.** L'utilisateur préfère en parler d'abord à son architecte plutôt que de relancer seul une démarche de contournement — décision explicitement mise en attente de ce retour, pas classée sans suite.

**Réversibilité.** À rouvrir dès ce retour, ou si l'utilisateur obtient le certificat d'entreprise et/ou un feu vert IT pour l'usage de `clasp`, ou si le collage manuel des trois modules devient une friction avérée à mesure que le nombre d'utilisateurs grandit (voir O-5, qui reste ouvert indépendamment).

---

## D-012 — Chemin critique du `planner` calculé à la demande, pas à chaque cascade

**Date** : 2026-08-12 · **Statut** : actée · **Réf.** : ARCHITECTURE.md §5.4

**Décision.** `computeCriticalPath` (`packages/planner/src/scheduling/index.ts`) n'est jamais appelé automatiquement par `applyCascadeAndRollup` ni par aucune des opérations d'écriture (`createTask`, `updateTask`, `updateTaskSchedule`, `addDependency`...). Il est exposé en lecture seule côté serveur (`service/tasks.ts#getCriticalPath`, aucun `LockService`) et déclenché uniquement par un clic sur le bouton "Critical Path" du toolbar (`ui/client.js#toggleCriticalPath_`), qui surligne les tâches sans marge dans le Gantt jusqu'au prochain clic ou changement de projet.

**Écarté — recalculer le chemin critique après chaque cascade/rollup**, comme le fait déjà `computeLockConflicts` (rappelé à chaque `getProjectData`, y compris en cache). Le chemin critique retraverse tout le graphe de dépendances (passe avant **et** arrière), contre un simple parcours des tâches verrouillées pour les conflits — un coût sensiblement plus élevé à payer sur *chaque* écriture (création, glissé de date, ajout de dépendance...), alors que Apps Script impose des quotas d'exécution stricts par requête et que l'information n'a de valeur que lorsque l'utilisateur regarde effectivement le planning.

**Conséquence assumée.** L'affichage peut devenir périmé si des tâches sont modifiées après le dernier clic sur le bouton, sans qu'aucun signal ne le rappelle à l'écran — même logique de compromis que D-008 (tout garder à jour coûterait plus cher que ce que ça rapporte), mais sans le garde-fou de journalisation que D-008 s'impose : ici, se tromper affiche juste un surlignage obsolète, pas une perte de données. Un changement de projet actif remet l'affichage à zéro plutôt que de montrer un chemin critique calculé sur les ID d'un autre classeur.

**Réversibilité.** Si l'usage montre que l'obsolescence silencieuse gêne en pratique, `applyCascadeAndRollup` pourra retourner le résultat de `computeCriticalPath` en plus de `cascaded`/`conflicts` sans changer la fonction pure elle-même — seul l'appelant (`service/tasks.ts`) changerait.

---

## Points ouverts

| # | Question | Comment trancher |
|---|---|---|
| O-2 | Quel est le flux de déploiement canonique ? | Dépend de la mise en place effective de la GitHub Action (§3.5). Aligner `README.md` et `CLAUDE.md` sur la réponse — ils décrivent aujourd'hui deux procédures différentes. |
| O-3 | Un Gem charge-t-il tout son contexte ? | Test décrit en §6.1. Conditionne tout le dimensionnement de D-008. |
| O-4 | Structure réelle des checklists dans `documents.get` | `scripts/dump-doc-structure.mjs` contre une note réelle. Préalable à D-005. |
| O-5 | Passer au plan B (projet Apps Script unique) ? | À rouvrir si les trois collages et le cloisonnement `ScriptProperties` créent une friction avérée. Neutraliserait D-002 et D-003. |
