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

## D-012 — Corpus GEM statique, extraction des sources obligatoire

**Date** : 2026-08-16 · **Statut** : politique fail-closed actée, capacité produit à valider empiriquement · **Réf.** : ARCHITECTURE.md §5.1, §6.1

**Décision.** `rag` continue à lire les documents et fils autorisés via les API Google Workspace, à en extraire/nettoyer le contenu et à conserver sur Drive la révision courante reconstruisible ainsi que les anciennes révisions citées comme preuves. Toute information dont le GEM a besoin doit être présente dans un fichier Knowledge attaché, sous forme intégrale, synthétique ou résumée.

**Hypothèse produit conservatrice.** Interrogé sur cette capacité, Gemini indique qu'un GEM ne suit pas une URL mentionnée dans un fichier Knowledge pour ouvrir et parser dynamiquement une source Drive/Gmail non attachée. Cet auto-report ne constitue pas une preuve expérimentale. Jusqu'au test témoin décrit en O-6, l'architecture traite donc une URL comme un moyen de traçabilité humaine, jamais comme un mécanisme de retrieval.

**Écarté — ne publier qu'un index de métadonnées et de liens.** Sans retrieval dynamique, cette option transforme le GEM en catalogue documentaire : il sait qu'une source existe, mais ne peut répondre sur un fait absent de l'index. Elle crée en outre un risque de réponse trompeuse si le GEM laisse entendre qu'il a consulté le lien.

**Conséquence.** Extraction et injection sont séparées : le cache complet est maintenu même lorsqu'un chunk est publié seulement en `synthese` ou `index_seul`. Le point ouvert sur la récupération **interne aux fichiers effectivement attachés** reste distinct.

---

## D-013 — Classification logique découplée des fichiers Markdown

**Date** : 2026-08-16 · **Statut** : actée · **Réf.** : ARCHITECTURE.md §4.3.9, §4.3.10, §6.3 · **Remplace partiellement** : D-008

**Décision.** Les thèmes, sous-thèmes, logiciels, projets et personnes sont des facettes multi-valuées portées par `ENTITY_LABELS`. Les relations causales ou historiques restent dans `LINKS`. Le renderer produit un manifest, un fichier décisions/RAID et des shards corpus techniques équilibrés par volume. Dans un scope donné, un chunk n'apparaît que dans un seul shard.

**Partie de D-008 remplacée.** Le plafond de 10 fichiers, la mesure de volumétrie et les niveaux `integral` / `synthese` / `index_seul` sont conservés. Est abandonné le conditionnement « 1 index + 8 Markdown thématiques » : la taxonomie métier ne doit pas être limitée à huit axes ni gouverner l'emplacement physique du contenu.

**Écarté — recopier une source dans chaque thème auquel elle appartient.** Un document multi-sujets serait dupliqué, consommerait plusieurs fois le contexte et rendrait son emplacement canonique ambigu. La classification au niveau document seule est également trop grossière ; les chunks deviennent les unités adressables et classables.

**Migration.** Les colonnes `projectCode`, `themes[]`, `subThemes[]` et `software[]` restent temporairement des vues dénormalisées pour compatibilité. Les affectations de labels portent origine, confiance et validation, de sorte qu'un re-scan ne puisse pas écraser une correction humaine.

---

## D-014 — Décisions métier partagées, multi-sources et historisées par supersession

**Date** : 2026-08-16 · **Statut** : actée · **Réf.** : ARCHITECTURE.md §4.5, §7

**Décision.** `DECISIONS` et `RAID` vivent dans `MyAssistant_Index`, avec `backlog` comme écrivain unique et `rag`/`planner` comme lecteurs. Une décision n'a pas un `sourceId` unique : elle est reliée à autant de révisions de chunks, réunions et fils que nécessaire par des arêtes typées. `supersedes` conserve l'historique d'un arbitrage remplacé.

**Immuabilité métier.** Un candidat reste éditable jusqu'à confirmation. Après confirmation, l'objet, la décision, le motif, les alternatives et la date d'effet sont figés ; une correction crée une nouvelle décision reliée par `supersedes`. Seuls le statut de l'ancienne ligne et ses champs d'audit peuvent alors évoluer. Une preuve textuelle cible une révision `CRV` immuable, jamais un `CHK` dont le contenu courant peut changer.

**Écarté — un label « décision » posé sur une source.** Il ne représente ni le statut, ni le motif, ni la date d'effet, ni les alternatives, ni la succession des arbitrages. La décision est une entité métier de premier rang. `backlog` seul crée un candidat ; un futur détecteur appartenant à `rag` devra émettre une suggestion séparée que `backlog` transforme après validation, jamais écrire directement dans `DECISIONS`.

**Confidentialité.** `backlog` initialise le niveau prudemment. À chaque rendu, `rag` calcule le maximum entre la confidentialité propre de la décision et celle de toutes ses preuves, sans réécrire l'entité : une seule preuve `restricted` exclut la décision. Sa reformulation ne doit jamais devenir une voie de contournement de l'exclusion du corpus GEM.

---

## D-015 — Partition physique des associations multi-écrivains

**Date** : 2026-08-16 · **Statut** : actée · **Réf.** : ARCHITECTURE.md §4.3, §4.4 · **Corrige la conclusion physique de** : D-003

**Décision.** Les types logiques écrits par plusieurs projets Apps Script sont physiquement partitionnés par écrivain : `LINKS_RAG`, `LINKS_BACKLOG`, `LINKS_PLANNER`, ainsi que `ENTITY_LABELS_RAG`, `ENTITY_LABELS_BACKLOG`, `ENTITY_LABELS_PLANNER`. Chaque projet n'écrit que dans sa partition ; les façades du `core` lisent l'union et la dédupliquent par identifiant dérivé.

**Pourquoi D-003 ne suffit pas.** Un identifiant déterministe empêche deux associations logiquement identiques d'avoir deux identités, mais n'ordonne pas deux séquences concurrentes `getLastRow() → append` lancées par des projets différents. Le `LockService` étant cloisonné par projet, une feuille Sheets commune resterait exposée aux collisions ou écrasements de lignes.

**Conséquence.** La règle « identifiant dérivé pour toute entité multi-écrivains » de D-003 est conservée pour l'idempotence logique, mais elle n'est plus considérée comme une protection de concurrence. Toute nouvelle vue logique multi-écrivains doit recevoir une partition physique par écrivain, ou passer par un service d'écriture unique explicitement arbitré.

---

## D-016 — Isolation des GEMs par scope de chunks

**Date** : 2026-08-16 · **Statut** : actée · **Réf.** : ARCHITECTURE.md §6.5 · **Remplace partiellement** : D-008

**Décision.** Les caches extraits et l'index restent globaux, mais chaque corpus GEM est construit séparément. Le renderer calcule les labels effectifs de chaque chunk, applique le scope, contrôle le budget total du résultat, puis seulement répartit les chunks retenus dans des shards techniques. `DECISIONS` et `RAID` doivent satisfaire la même expression sur leurs propres labels validés. Un GEM spécialisé projet n'attache que les fichiers de son propre scope.

**Partie de D-008 remplacée.** D-008 écartait la sélection de contenu pour un corpus monolithique. La limite contextuelle et le besoin d'isolation rendent au contraire le scoping préalable obligatoire. La sélection n'est ni opaque ni silencieuse : elle repose sur des labels validés, publie ses exclusions et échoue en cas de non-classés selon la politique du scope.

**Sémantique des scopes.** Les sélecteurs sont groupés : OU dans un groupe, ET entre groupes, et une exclusion l'emporte toujours. Le filtrage utilise les labels validés directs du chunk et les labels de source explicitement propagés, jamais les seules colonnes dénormalisées du document ou du fil.

**Conséquence.** Les thèmes peuvent être physiquement mélangés à l'intérieur des shards d'un GEM projet sans casser l'isolation : ils restent identifiés dans chaque bloc et dans le manifest. Un chunk partagé peut apparaître dans deux GEMs aux scopes recouvrants, mais jamais deux fois dans un même GEM. Les résumés du manifest sont calculés par source × scope à partir des seules révisions retenues, jamais depuis un résumé global potentiellement multi-projets. Le plafond contextuel s'applique indépendamment à chaque scope ; un dépassement impose de resserrer le scope ou de réduire le niveau d'injection, pas de dépasser dix fichiers.

---

## D-017 — Statut projet fermé et garde unique des automatismes

**Date** : 2026-08-16 · **Statut** : actée · **Réf.** : ARCHITECTURE.md §4.3.1 · **Issue** : #33

**Décision.** `PROJECTS.projectStatus` n'est plus un texte libre. Les seuls codes persistés sont `in_progress`, `paused`, `completed` et `cancelled`. Seul `in_progress` autorise le scan Gmail, le scan Drive gouverné par le projet et la génération de son corpus GEM. Une valeur absente, historique ou inconnue échoue fermée et n'active aucun automatisme.

**Cycle du corpus.** `paused` et `completed` conservent le dernier corpus comme instantané figé, sans nouvelle génération. `cancelled` l'archive logiquement et déclenche dès l'enregistrement une alerte demandant le retrait manuel des fichiers Knowledge déjà attachés : ne plus écrire un fichier Drive ne le détache pas du Gem. L'archivage physique attend le registre `GEM_FILES`. Les codes métier sont distincts du `status: active | deleted` technique commun.

**Sources partagées.** Une source associée à plusieurs projets continue d'être scannée si au moins un projet est `in_progress`, puis le renderer l'exclut de tous les scopes inactifs. Le déploiement intermédiaire, où `scanFolderIds` reste global et sans association projet, ne peut garantir qu'une coupure globale lorsque aucun projet n'est actif ; le filtrage Drive par projet dépend des sources gouvernées prévues par D-013/D-016.

**Migration.** Les créations explicites prennent `in_progress` par défaut. Les mises à jour refusent toute valeur non canonique. Les cellules existantes vides ou historiques sont migrées par un outil idempotent avant activation stricte ; cet outil pose aussi une validation de données fermée sur la colonne et le déploiement change la version du cache. Aucun alias historique ne reste accepté au runtime.

---

## D-018 — Registre `DRIVE_SOURCES` et autorisation multi-projets avant ingestion

**Date** : 2026-08-16 · **Statut** : actée · **Réf.** : ARCHITECTURE.md §4.3.11, §5.1, §6.5 · **Complète et précise** : D-013, D-016, D-017

**Décision.** `MyAssistant_Index` reçoit un registre `DRIVE_SOURCES`, écrit uniquement par `rag`. Une ligne identifie la cible Drive entière par `driveId`, indique son `itemType` (`file` ou `folder`), son `kind` et porte un ensemble `projectCodes[]`. Pour une source gouvernée, avant tout appel de lecture ou d'extraction, la ligne doit être active, non vide et tous ses codes doivent se résoudre dans `PROJECTS`. Un raccourci n'est qu'une projection de navigation : son emplacement, son nom et son propre ID ne sont jamais l'autorité ; l'identité canonique est celle de sa cible.

**Fail-closed et cycle projet.** Une source individuelle héritée sans affectation, une ligne supprimée/vide, un code inconnu ou l'absence de projet `in_progress` interdit l'ouverture de la cible, son extraction, son reclassement et son rendu. Une source partagée A+B est lue une seule fois dès qu'au moins A ou B est `in_progress`, puis rendue seulement dans chacun de ses projets associés actuellement `in_progress`. Les corpus `paused`/`completed` restent figés et `cancelled` suit l'archivage logique de D-017.

**Autorisation, pas classification.** `projectCodes[]` répond à « quels projets ont le droit de lire cette source ? », pas à « de quoi parle ce passage ? ». `rag` projette cette autorisation en labels `project` validés d'origine `source_authorization`, propagés à tous les chunks. Les règles et validations de classification continuent à décrire thèmes, logiciels, personnes et contenu des chunks, mais elles ne peuvent ni accorder un projet absent de `DRIVE_SOURCES`, ni retirer l'autorisation de la source entière dans cette première phase. La confidentialité est orthogonale et prioritaire : une affectation projet ne déclassifie jamais une source `restricted`.

**Granularité assumée.** Une source autorisée pour A+B est publiée **en entier** dans les GEMs A et B lorsqu'ils sont actifs, même si certains chunks parlent sémantiquement davantage de A ou de B. Le chunking évite les doublons à l'intérieur d'un scope et conserve la classification fine, mais l'autorisation projet par chunk n'est pas livrée dans cette phase. D-016 reste applicable au sharding et aux autres facettes ; D-018 précise que, pour Drive, le registre de source entière est le garde externe préalable au scoping.

**Dossiers.** Le schéma réserve `itemType: folder`, mais la première phase ne rend éligibles que les lignes `file`. Les fichiers directs des `scanFolderIds` restent dans le mode global historique. L'héritage d'une autorisation vers les descendants, les dossiers imbriqués, les chevauchements, les déplacements et la révocation d'un fichier sorti d'un dossier constituent une phase suivante. Une ligne `folder` doit donc échouer explicitement et ne jamais donner l'illusion que l'isolation par dossier est déjà assurée.

**Écarté — porter les sources dans `PROJECTS`.** Une source partagée serait dupliquée sur plusieurs lignes projet et ses affectations pourraient diverger. **Écarté — utiliser `DOCUMENTS.projectCode`.** Cette donnée n'existe qu'après ingestion, arrive trop tard pour protéger l'appel d'extraction et reste une vue de compatibilité singulière. **Écarté — déduire le projet du dossier, du nom ou du raccourci.** Ces métadonnées sont mutables et ne constituent ni une validation ni une frontière de confidentialité.

**Migration.** Les raccourcis individuels hérités restent visibles comme « à affecter » mais ne créent pas de ligne tant que l'humain n'a pas choisi au moins un projet ; aucun projet n'est inféré du dossier, du raccourci ou de l'ancien `DOCUMENTS.projectCode`. Le contenu et les caches existants ne sont pas supprimés, mais le renderer exclut ces sources jusqu'à leur affectation. L'onglet est créé de façon additive à la première utilisation et fait aussi partie de l'installation, du seed et des modèles `.xlsx`. La bascule du corpus conserve le remplacement manuel des pièces Knowledge prévu par D-013.

---

## D-019 — Profils Planner dans un onglet `Users` et administration dédiée

**Date** : 2026-09-12 · **Statut** : actée · **Réf.** : ARCHITECTURE.md §5.4 · **Issue** : #94

**Décision.** `planner` remplace la popup de configuration et la zone de texte
des administrateurs par une page d'administration dédiée. L'ACL canonique est
l'onglet `Users`, avec les colonnes `Email`, `Role`, `Updated At`, `Updated By`
et trois profils fermés : `admin`, `editor`, `viewer`. Le premier administre le
projet et ses accès, le deuxième modifie le Gantt, le troisième consulte et
exporte. Tous les contrôles sont appliqués côté serveur ; l'interface ne fait
que refléter les capacités reçues.

**Migration et compatibilité.** Un onglet historique `Admins` non vide est lu
comme une liste d'admins puis renommé et enrichi au premier changement d'accès,
ou explicitement avec `scripts/migrate-planner-users.mjs`. Sans onglet ou avec
une liste vide, le mode ouvert historique est conservé. Sa première mutation
crée `Users` et inscrit l'appelant comme administrateur avant d'ajouter le
membre demandé. Créer un onglet `Users` vide dans les modèles est donc écarté :
il verrouillerait immédiatement tout nouveau classeur.

**Garde-fous.** Une fois `Users` présent, une ligne invalide, un rôle inconnu,
un doublon, la coexistence de `Users` et `Admins`, ou l'absence d'admin bloque
les accès gérés. Les mutations utilisent un verrou Apps Script, invalident le
cache et refusent la suppression ou la rétrogradation du dernier admin. Les
droits Drive et le contrôle d'accès de la webapp restent nécessaires et ne sont
jamais remplacés par cette ACL applicative.

---

## D-020 — `rag` gelé, `backlog` recentré sur un classeur unique `MyAssistant_Data`

**Date** : 2026-10-07 · **Statut** : actée (étape 1 : backlog) · **Réf.** : ARCHITECTURE.md §3.9

**Contexte.** Gemini dans Drive (projets, sources individuelles) couvre désormais
ce que `rag` construisait : découverte Drive/Gmail, extraction, chunks, corpus
GEM. En parallèle, `backlog` dépendait de trois classeurs (Reference, Index,
Backlog), d'un fichier `myassistant-config.json` et de la découverte partagée ;
une mise à jour de cette découverte a suffi à le rendre inutilisable sans dire
quel fichier manquait.

**Décision.** Gemini lit les documents, MyAssistant tient le registre.
- `rag` est **gelé** : code conservé, plus d'évolution, plus aucune dépendance
  entrante obligatoire.
- `backlog` lit et écrit tout dans **`MyAssistant_Data`** (`DATA_SPREADSHEET_ID`) :
  PROJECTS, PEOPLE, STATUSES, LABELS, ACTIONS, DECISIONS, RAID, LINKS_BACKLOG
  (+ LINKS hérité), ENTITY_LABELS_BACKLOG, LOGS. Ce classeur est ajouté comme
  source du projet Gemini.
- Les deux fonctions alimentées par les scans de `rag` (actions depuis les notes
  de réunion, file des fils Gmail sans décision) restent actives seulement si
  `INDEX_SPREADSHEET_ID` est renseigné ; sinon elles se taisent, sans erreur.

**Migration et retour arrière.** Le bouton Installation de backlog crée Data et
y recopie chaque onglet depuis l'ancien classeur, seulement si l'onglet cible
est vide ; les anciens classeurs ne sont jamais modifiés. Vider
`DATA_SPREADSHEET_ID` ramène exactement l'ancien fonctionnement. Un bouton
« Vérifier l'installation » liste chaque onglet attendu et ses colonnes
manquantes (`describeSheets`).

**Conséquences.** Avec Data configuré, `getConfig()` ne tente plus la découverte
partagée. Restent à faire : planner (PROJECTS et LINKS dans Data), puis retrait
de `myassistant-config.json` et de la découverte. Supersède D-014 sur un seul
point : DECISIONS et RAID quittent l'Index pour Data quand celui-ci est configuré.

---

## D-021 — Fin du double jeu de propriétés `dev`/`prod`

**Date** : 2026-10-07 · **Statut** : actée · **Réf.** : ARCHITECTURE.md §4.1

**Décision.** La clé `ENVIRONMENT` et les clés préfixées `DEV_*` disparaissent :
chaque projet Apps Script lit une seule série de clés, sans préfixe. L'isolation
entre test et production est déjà assurée par D-011 (déploiement de test sur le
compte personnel, déploiement réel sur le compte employeur, donc deux projets et
deux Drive distincts) ; un second interrupteur dans le même projet doublait les
réglages sans protéger davantage.

**Compatibilité.** Une clé `DEV_X` reste lue tant que `X` n'existe pas, si bien
qu'un projet de test configuré en `dev` continue de fonctionner tel quel ; le
premier enregistrement depuis les Réglages écrit la clé sans préfixe.

---

## D-022 — backlog autonome, sans lien avec les autres modules

**Date** : 2026-10-08 · **Statut** : actée · **Réf.** : ARCHITECTURE.md §3.9 · **Remplace en partie** : D-014, D-020

**Décision.** backlog ne lit plus que `MyAssistant_Data` (`DATA_SPREADSHEET_ID`, seul
réglage) et n'a plus aucune dépendance vers rag, son Index ou planner :

- le connecteur notes de réunion (`sync/`, lecture des `DOCUMENTS` de l'Index) est retiré ;
- les décisions perdent la file des fils Gmail « permanent », les preuves pointant vers
  les scans de rag et les labels (et donc l'obligation d'un label pour confirmer) ;
  restent l'immuabilité après confirmation et la succession par `supersedes`, seule
  arête encore écrite (onglet `LINKS_BACKLOG`, créé au premier remplacement) ;
- l'API RAID, sans écran, est retirée de backlog ; l'onglet n'est plus créé ;
- l'installation crée `PROJECTS`, `ACTIONS` et `DECISIONS`, sans recopier les anciens
  classeurs ; les actions d'un ancien fichier passent par l'import dédié.

**Pourquoi.** rag est gelé (D-020) et ces liens rendaient backlog difficile à comprendre
et à réparer pour un gain devenu nul. Un module = un classeur = un réglage.

---

## D-023 — Synchronisation Google Tasks ↔ actions de backlog

**Date** : 2026-10-08 · **Statut** : actée · **Réf.** : ARCHITECTURE.md §3.9

**Décision.** backlog lit les listes Google Tasks de l'utilisateur (service avancé
`Tasks`, API v1) et :

- importe chaque tâche **ouverte** encore inconnue comme action (une tâche déjà terminée
  n'est jamais importée) ; le lien est `sourceId = GTASK:<listId>:<taskId>` ; une liste
  nommée comme un label Gmail (D-024) range ses tâches dans ce projet ;
- synchronise uniquement l'état terminé / pas terminé, dans les deux sens. En cas de
  divergence, le côté modifié le plus récemment l'emporte (`updated` de la tâche contre
  `updatedAt` de l'action) : aucun état à mémoriser entre deux passages ;
- ne pousse jamais vers Google une action créée dans backlog.
- garde dans `sourceUrl` le lien d'origine de la tâche, affiché 🔗 dans la web app : le
  mail d'où elle a été créée, sinon le document ou l'espace Chat qui l'a assignée, sinon
  la tâche elle-même. Les actions déjà liées le reçoivent au passage suivant.

Déclenchement : bouton « Synchroniser maintenant » et déclencheur facultatif toutes les
15 minutes, tous deux dans les Réglages. Ne contredit pas D-022 : Google Tasks est un
service de l'utilisateur, pas un autre module de MyAssistant.

**Limite connue.** L'API ne voit que les listes de l'utilisateur qui exécute le script ;
les tâches assignées depuis Docs ou Chat n'y figurent que si Google les range dans ces listes.

---

## D-024 — Les projets de backlog sont les labels Gmail

**Date** : 2026-10-13 · **Statut** : actée · **Réf.** : ARCHITECTURE.md §3.9

**Décision.** Le champ Projet d'une action ou d'une décision propose les labels Gmail
créés par l'utilisateur, lus par le service avancé Gmail avec le seul scope
`gmail.labels` (aucun mail n'est lu), chacun avec sa couleur Gmail. L'onglet
`PROJECTS` n'est plus créé à l'installation et n'est plus proposé : si l'API Gmail est
inaccessible, la liste est vide et l'écran affiche la cause et quoi faire (le plus
souvent, `appsscript.json` pas recopié), plutôt que de proposer des projets qui ne sont
pas des labels.

**Gmail est maître.** Le champ Projet est une liste de labels, pas un texte libre :
backlog refuse un nom qui n'est pas un label existant (on crée le label dans Gmail
d'abord). Seule exception, une action ou décision historique dont le projet n'est pas
un label garde sa valeur tant qu'on n'y touche pas, affichée « hors Gmail ».

**Nom et ID.** Chaque ligne garde le nom complet du label (`PLM/Migration`), lisible à
la main et par Gemini, et son ID (`projectLabelId` dans `ACTIONS`, `projetLabelId` dans
`DECISIONS`, colonnes créées à la volée). À chaque affichage de la liste, backlog
compare les ID aux labels Gmail : un label renommé dans Gmail renomme le projet des
lignes qui le portent, en une seule écriture. Une ligne sans ID dont le nom est
exactement celui d'un label (saisie dans la feuille, import) reçoit cet ID. Un label
supprimé dans Gmail laisse les lignes telles quelles.

**Autres labels.** Une action peut porter, en plus de son projet, d'autres labels Gmail
(colonnes `labels` et `labelIds`, alignées par position), soumis aux mêmes règles :
choisis parmi les labels existants, renommés quand Gmail les renomme.

**Pourquoi.** L'utilisateur classe déjà ses mails par label ; tenir une seconde liste
de projets dans `PROJECTS` faisait double emploi. Ne contredit pas D-022 : Gmail est un
service de l'utilisateur, pas un autre module de MyAssistant.

## D-025 — Le backlog est maître de la récurrence des actions

**Date** : 2026-10-14 · **Statut** : actée · **Réf.** : D-023

**Décision.** Une action dont la fréquence est `Daily`, `Weekly` ou `Monthly` reçoit,
quand elle passe à « Done » (carte, formulaire ou synchro Google Tasks), une occurrence
suivante : mêmes champs, statut « Not started », échéance avancée d'un pas jusqu'à
dépasser aujourd'hui (Daily saute le week-end, Monthly garde le jour d'origine). Si
l'action était liée à une Google Task, une nouvelle tâche est créée dans la même liste
et liée à l'occurrence. Une occurrence déjà ouverte (même projet, libellé, échéance)
n'est pas recréée.

**Pourquoi.** L'API Google Tasks n'expose ni la règle de récurrence ni l'heure
d'échéance (seule la date est gardée) : la répétition ne peut pas être synchronisée.
Une tâche répétée côté Google remonterait à chaque occurrence comme une nouvelle
action ; la répétition doit donc n'être réglée que côté backlog.

## D-026 — Une action peut être reliée à une tâche du planning

**Date** : 2026-10-14 · **Statut** : actée · **Réf.** : D-022, D-020

**Décision.** Actions et tâches de planning restent deux entités distinctes (pas de
fusion façon outil unique) : une action porte au plus une tâche planning
(`planningTaskRef` = `<ID classeur>:<ID tâche>`, et `planningTask` = son nom au moment
du lien). Les classeurs planning restent séparés de MyAssistant_Data ; backlog les
connaît par un réglage `PLANNING_SPREADSHEET_IDS` et les lit en lecture seule (feuille
Tasks, en-têtes reconnus par `core/planner-workbook`). Étape suivante : planner lit
ACTIONS pour montrer, par tâche, ses actions ouvertes, en retard ou bloquées.

**Pourquoi.** Les deux n'ont pas la même maille (lots de plusieurs semaines avec
dépendances contre actions de quelques jours synchronisées avec Google Tasks) ; le
besoin est de voir pourquoi une tâche dérive, ce qu'un lien suffit à montrer. Assouplit
D-022 : backlog lit un autre classeur, mais n'y écrit jamais.


## D-027 — Versions figées du planning, en arbre, sans l'historique de Google Sheets

**Date** : 2026-10-14 · **Statut** : actée (étape 1) · **Réf.** : D-026

**Décision.** Figer un planning enregistre l'état de chaque tâche (nom, parent, dates,
avancement, ressource) dans un onglet `Versions` du classeur planning, créé au premier
figeage : une ligne par tâche et par version, avec `versionId` (`V1`, `V2`…), nom,
`parentId`, date, auteur et note. Le `parentId` (par défaut la dernière version figée)
forme un arbre, comme des commits. Comparer le planning courant à une version donne
l'écart de fin par tâche (jours calendaires), la dérive de la fin du projet, les tâches
ajoutées ou supprimées ; les actions de backlog liées en retard ou bloquées (D-026)
expliquent ce qui glisse. Étape 2 prévue : scénarios = branches créées depuis une
version, que l'on adopte (devient le planning courant) ou abandonne ; pas de fusion
ligne à ligne.

**Pourquoi.** L'historique de Google Sheets ne convient pas : l'API ne permet ni de
nommer une révision ni d'en lire le contenu de façon fiable, Google regroupe les
révisions à sa guise, et il couvre tout le classeur. La fusion façon git est écartée :
des dates en cascade donnent des conflits pénibles pour un gain faible, on choisit un
scénario plutôt qu'on n'en fusionne deux.

---

## D-028 — Les tags de planner sont les labels Gmail

**Date** : 2026-10-14 · **Statut** : actée · **Réf.** : D-024

**Décision.** Comme les projets de backlog (D-024), les tags des tâches de planner sont
les labels Gmail du compte qui exécute planner (le déployeur), avec leurs couleurs
Gmail. On ne crée plus de tag dans planner : l'onglet `Tags` et l'écran
d'administration « Tags » disparaissent, le formulaire de tâche ne propose que les
labels (avec un filtre). Une tâche garde le nom du label en texte ; un ancien tag qui
n'est pas un label reste affiché en gris. La lecture des labels passe dans
`core/gmail-labels`, partagée par backlog et planner ; planner demande le service avancé
Gmail et le scope `gmail.labels` (aucun mail lu).

**Pourquoi.** Un seul référentiel de classement pour le mail, les actions et le
planning, et un écran d'administration de moins. Un label renommé dans Gmail est
renommé sur les tâches : un onglet masqué `TagLabels` garde le dernier nom connu de
chaque label (par ID) ; à chaque lecture de Gmail (rafraîchissement ou cache expiré,
6 h), les noms changés sont remplacés dans la colonne Tags. Les tâches gardent le nom
en texte, lisible dans le Sheet. Un label supprimé dans Gmail reste sur les tâches, en
gris.

---

## D-030 — Droits par projet : un classeur central, un classeur par projet

**Date** : 2026-10-16 · **Statut** : acceptée · **Réf.** : remplace D-024 et D-028, et D-020 pour backlog ; absorbe la PR #165 (lecture seule globale, jamais fusionnée) ; ARCHITECTURE.md §3.10 ; exécution en tant qu'utilisateur choisie le 2026-10-16

**Décision.** Comme dans Trello ou ClickUp, la frontière des droits est le projet.

- **Classeur central** (l'actuel `MyAssistant_Data`, même réglage
  `DATA_SPREADSHEET_ID`) : gouvernance de l'application. Onglet `Users` (adresse,
  nom, rôle global `admin` | `member`, actif oui/non) et onglet `Projects`, le
  registre (code, nom, couleur, statut, ID du classeur projet, lien facultatif vers
  un label Gmail ; onglet `ProjectRegistry`). « Mes projets » s'obtient en ouvrant
  chaque classeur du registre avec les droits de l'utilisateur (résultat gardé
  quelques minutes en cache) : une copie des membres dans le classeur central ne
  pourrait pas être tenue à jour par un admin de projet, qui n'y écrit pas.
- **Un classeur par projet** : ses tâches, ses tags, son activité et ses membres
  (onglet `Members` : adresse, rôle `admin` | `editor` | `viewer`). C'est le modèle que
  planner applique déjà par classeur (`packages/planner/src/service/access.ts`) : il
  passe dans `core` et sert aux deux modules.
- **Rôles.** Admin global : tout, y compris créer un projet et gérer les
  utilisateurs. Sur un projet : `admin` (chef de projet, gère aussi les membres),
  `editor` (modifie), `viewer` (consulte). Un utilisateur inactif n'a plus accès à
  rien. On ne voit que les projets dont on est membre ; rien n'est public par défaut.
- **Contrôle côté serveur.** Chaque appel `api_*` vérifie le rôle de
  `Session.getActiveUser()` sur le projet visé ; masquer un bouton n'est jamais une
  autorisation. Une liste invalide échoue fermée et garde au moins un admin.
- **URL par projet.** La même webapp avec `?projet=<code>` ouvre directement ce
  projet, droits vérifiés comme ailleurs. Un seul déploiement.
- **Tags maîtres dans le projet.** Chaque projet a sa liste de tags (nom, couleur
  dans la palette Gmail). Projets et tags ne sont plus les labels Gmail. Une
  synchronisation facultative, à sens unique (projet vers Gmail), crée ou renomme les
  labels dans la boîte du compte qui exécute ; un renommage fait dans Gmail est ignoré.

**Backlog et planning fusionnés, en arbre (choisi le 2026-10-16).** Une seule liste de
tâches par projet ; le Kanban, la Table et le Gantt en sont des vues. Règles proposées :

- *Arbre.* Toute tâche peut avoir des sous-tâches (`parentId`), sur quatre niveaux au plus
  (lot › tâche › sous-tâche › action, choisi le 2026-10-16), portés à six le 2026-10-27
  pour les cas qui en demandent un ou deux de plus (`MAX_DEPTH`, la même borne pour
  tous les projets, sans réglage par projet) ; au-delà, un projet séparé (les listes
  de contrôle d'une carte, à la ClickUp, n'existent pas encore). On change de parent depuis le formulaire
  (« Déplacer vers… ») ou par glisser-déposer dans le Gantt.
- *Case « Au planning ».* Cochée par défaut pour une tâche créée dans le Gantt ou qui
  a des sous-tâches, décochée pour une action créée dans le Kanban ou importée de
  Google Tasks. Cocher une tâche coche ses ancêtres (le Gantt a besoin de la branche
  entière) ; décocher un parent décoche ses descendants, après confirmation.
- *Dates et avancement.* Un parent au planning tient ses dates et son avancement de
  ses enfants au planning seulement. Les enfants hors planning ne bougent pas la
  barre : ils s'affichent comme compteur (« 3 actions ouvertes, 1 en retard ») et une
  action en retard marque la barre de son lot.
- *Dépendances et versions figées* : seulement entre tâches au planning.
- *Kanban (à la ClickUp).* Une carte parente porte un compteur « ☐ 2/5 » ; un clic
  déplie ses sous-tâches sous la carte (case à cocher, statut, avatar du responsable).
  Un réglage du tableau choisit l'affichage des sous-tâches : repliées sous le parent
  (par défaut), dépliées, ou en cartes séparées avec le chemin du parent
  (« Lot 2 › Recette ») et un filtre par lot. Création : « + Sous-tâche » dans le
  détail de la carte et au survol de la carte (titre puis Entrée) ; la sous-tâche
  hérite du projet, des tags et de la case « Au planning » du parent, et démarre
  dans la première colonne. Déplacer un parent de colonne ne déplace pas ses enfants. Le statut d'un parent n'est jamais
  calculé : quand tous ses enfants sont terminés, l'app propose de le terminer.
- *Historique à côté de la carte (à la ClickUp, demandé le 2026-10-16).* Le détail
  d'une tâche a un panneau Activité. On y trouve les commentaires (texte, auteur,
  date posée par l'app) et, intercalés, les changements faits par l'app (statut,
  responsable, échéance, dates, parent, « Au planning »), du plus récent au plus
  ancien. Chaque classeur projet a un onglet `Activity` (ID de tâche, date, auteur,
  type commentaire ou changement, champ, avant, après, texte), en ajout seul ; il
  n'est lu qu'à l'ouverture d'une carte. L'auteur peut corriger ou supprimer son
  commentaire, pas les changements. Le champ Notes devient une Description (ce
  qu'est la tâche) ; le suivi daté va dans l'Activité.
- *Plusieurs projets dans une vue, dépendances entre projets (demandé le 2026-10-16,
  après le reste).* Une vue Portefeuille montre le Kanban ou le Gantt de plusieurs
  projets choisis, avec le projet sur chaque carte. L'app ouvre chaque classeur avec
  les droits de la personne connectée, donc chacun ne voit que les projets qu'il peut
  lire. Ceux qui suivent un déploiement deviennent `viewer` des projets concernés. Une
  dépendance vers un autre projet est une référence `<code projet>:<ID tâche>` dans la
  tâche qui attend. Elle ne vise qu'un jalon ou une tâche au planning de l'autre
  projet, jamais une action : à la maille action, les liens entre projets ne se
  maintiennent pas. Le Gantt dessine la tâche visée en barre fantôme avec ses dates
  lues à l'ouverture, et signale le retard quand elle finit après le début de la
  tâche qui attend. Sans droit de lecture sur l'autre projet, la dépendance s'affiche
  « projet non accessible », sans dates. Le sens inverse (« qui dépend de moi ») n'est
  calculé que dans le Portefeuille, sur les projets ouverts.
- *Évolutions du modèle (demandé le 2026-10-16, dans la V1).* Avec un classeur par
  projet, un changement de colonnes doit atteindre tous les classeurs. Chacun porte
  la version de son modèle (onglet caché `_Meta`). Quand un éditeur ou un admin ouvre
  le projet, l'app applique dans l'ordre les étapes en retard
  (`packages/projects/src/model/upgrades.ts`). L'Administration liste la version et
  les colonnes manquantes de chaque classeur et peut tous les mettre à jour. Ajouter
  un champ crée la colonne ; renommer passe par une étape écrite une fois, l'ancien
  nom restant lu entre-temps ; aucune colonne n'est supprimée.
- *Emplacement (choisi le 2026-10-16).* L'app fusionnée sera un nouveau package
  `packages/projects` du monorepo, avec son propre déploiement Apps Script. Elle
  réutilise `core` et la page Administration du backlog. `backlog` et `planner`
  continuent de tourner pendant la construction, puis sont retirés après migration
  des données. Un nouveau repository a été écarté : il aurait fallu dupliquer `core`,
  le build et la CI.

**Exécution (choisie le 2026-10-16).** La webapp `projects` s'exécute en tant
qu'utilisateur qui y accède, en accès « tous les utilisateurs du domaine ». Chaque
appel lit et écrit avec les droits Google de la personne connectée, donc :

- *Les droits réels sont les partages Drive.* `viewer` = lecteur du classeur projet,
  `editor` et `admin` = éditeurs. L'onglet `Members` du projet décrit les rôles pour
  l'app ; quand un admin ajoute ou retire un membre dans l'écran Administration,
  l'app change en même temps le partage Drive du classeur, avec les droits de cet
  admin. Ce que Google refuse, l'app le refuse aussi, sans liste à tenir à jour.
- *Limite assumée.* Un éditeur peut ouvrir le Sheet et le modifier hors de l'app,
  comme il le pourrait dans l'app. Il ne peut pas pour autant s'ajouter des droits :
  changer le partage exige le droit de partager, que l'app réserve aux admins du
  projet (voir O-9).
- *Classeur central.* Lisible par tout le domaine, modifiable par les seuls admins
  globaux. Il ne contient ni action ni décision, seulement les utilisateurs et le
  registre des projets.
- *Google Tasks et Gmail.* Chacun synchronise ses propres Google Tasks et pousse, s'il
  le veut, les tags du projet dans ses propres labels Gmail. Une action liée à une
  tâche garde son `tasksAccount` : seule la session de ce compte modifie la tâche.
- *Plus de dépendance au compte du déployeur.* Le script tourne sous chaque
  utilisateur ; les classeurs sont dans un Drive partagé et un second admin est
  éditeur du script pour pouvoir redéployer.
- *Consentement.* Chaque utilisateur accepte une fois l'écran de consentement
  (Sheets, Drive, Tasks, labels Gmail, annuaire). La DSI peut bloquer ces scopes pour
  un script interne : à vérifier avant le déploiement (O-9).

**Origine des Google Tasks.** Avec plusieurs éditeurs par projet, une action liée à
une tâche Google Tasks garde le compte dont elle vient (nouvelle colonne
`tasksAccount`, l'adresse ; `sourceId` seul ne dit pas de quelle boîte Tasks il
s'agit). La carte l'affiche (« Tasks de Paul »). Seule une session de ce compte peut
modifier la tâche : quand un autre coche l'action, le backlog la marque « à
synchroniser » et la synchro de ce compte applique l'état à son prochain passage.
Les actions déjà liées reçoivent l'adresse du déployeur à la migration.

**Un seul tri, dans l'app (2026-10-16).** Ranger ses tâches dans des listes Google
puis dans les lots de l'app faisait trier deux fois, et les tâches assignées depuis
un document ou Chat ne se renomment pas. Google Tasks n'est donc qu'une boîte
d'entrée et un pense-bête : une tâche Google ouverte qu'aucun projet ne connaît
attend dans « À trier », propre à chacun, où on lui choisit un projet et un lot (ou
on l'écarte, pour soi seul) ; elle reste liée à sa tâche Google. En sens inverse,
les tâches ouvertes sans sous-tâche dont on est responsable partent dans une seule
liste Google, « MyAssistant », titre préfixé par le code du projet ; l'app y reste
maître du titre et de l'échéance. Une liste dont le titre est le nom ou le code
d'un projet continue d'alimenter ce projet directement.

**Écarté — exécuter en tant que déployeur.** Les droits n'auraient existé que dans
l'app (les utilisateurs n'ayant aucun accès Drive), mais tout passait par un seul
compte : synchro Google Tasks et labels Gmail du seul déployeur, et une app
inutilisable si ce compte est désactivé. Proposé d'abord, écarté par l'utilisateur
le 2026-10-16.

**Écarté — un onglet de droits dans le seul `MyAssistant_Data`.** Moins de travail
pour les mêmes droits, mais un projet ne s'archive pas, ne se transfère pas et ne
sert pas de source Gemini isolément.

**Écarté — rôles portés par les seules permissions Drive.** Drive ne distingue pas
un admin de projet d'un éditeur et ne dit pas qui est membre sans lire les partages
de chaque fichier : l'onglet `Members` du projet reste la liste affichée, le partage
Drive celle que Google applique, et l'app écrit toujours les deux ensemble.

**Migration (revue le 2026-10-16).** Pas de code de migration dans le dépôt : Sébastien
reprend lui-même ses actions et ses tâches planner dans les classeurs projet, en
s'appuyant sur les en-têtes des modèles `.xlsx`. L'app n'a ni colonne ni écran
propres à cette reprise.

**Étapes (package `packages/projects`).** V1, figée le 2026-10-16 : 1) squelette
et modèle de l'arbre ; 2) classeurs central et projet, rôles et partage Drive,
sélecteur de projet, URL par projet ; 3) écran Administration (utilisateurs, projets,
membres, tags), repris de celui du backlog ; 4) vues Kanban et Gantt, détail de carte
avec Activité ; 5) synchro Google Tasks par utilisateur, sans laquelle le backlog ne
peut pas être retiré ; 6) reprise des données par Sébastien (sans code dédié),
puis retrait de `backlog` et `planner`.

Les décisions restent dans le backlog, qui ne sert plus qu'à elles après la
migration des actions (choisi le 2026-10-16).

Après V1, dans l'ordre où ils sont arrivés, sans engagement : vue Portefeuille et
dépendances entre projets ; vue Table ; synchro facultative des tags vers Gmail ;
registre des décisions par projet ; types de tâches par projet (champs propres à
chaque type). Pour ces types, un onglet `TaskTypes` dans le classeur projet (type,
champ, libellé, nature, valeurs) est proposé plutôt que des fichiers JSON dans un
sous-dossier Drive : il voyage et se partage avec le classeur, se modifie sans
éditeur JSON, et suit les mêmes versions de modèle. Toute
nouvelle idée s'ajoute à cette liste plutôt qu'au chantier en cours.

---

## D-031 — Dépendances de `projects` à la manière de MS Project

**Date** : 2026-10-24 · **Statut** : acceptée · **Réf.** : revient sur « rien n'est jamais avancé » (#191) ; `packages/projects/src/model/deps.ts`, `model/schedule.ts`

**Décision.** Les liens entre tâches de `projects` suivent MS Project en mode
automatique « dès que possible », sans calendrier :

- quatre types de lien (fin → début, début → début, fin → fin, début → fin) et un
  décalage en jours calendaires par lien, négatif pour une avance ;
- une tâche liée et non verrouillée démarre au plus tôt que permettent ses liens :
  si une précédente avance, elle avance aussi (avant, elle ne faisait que reculer) ;
- une tâche liée déplacée à la main garde sa place : là où MS Project poserait une
  contrainte de date, on ajuste le décalage du lien qui la tient, visible sur le lien ;
- le verrou reste le mode manuel : la tâche ne bouge pas et passe en conflit ;
- un jalon dure 0 jour, comme dans MS Project : il se date sans durée saisie, tombe
  le jour même de la fin de sa précédente (fin → début) et ses suivantes démarrent
  le lendemain. Il n'est plus verrouillé par défaut : il suit ses liens comme une
  tâche (ajout du 2026-10-24, à la demande de Sébastien).

Stockage : la colonne `dependencies` garde un jeton par précédente, `T-1` (fin →
début, la forme d'origine) ou `T-1:SS`, `T-1:FS+2`, `T-1:FF-1`. Les anciennes
valeurs restent valides, sans changement de colonne ni de version de modèle.

**Hors périmètre** : jours ouvrés et calendriers, contraintes de date (« au plus tôt
le », « doit commencer le »). Choix de Sébastien sur une carte, le 2026-10-24.
Les jours ouvrés sont revenus le même jour avec D-032.

---

## D-032 — Jours travaillés par projet dans `projects`

**Date** : 2026-10-24 · **Statut** : acceptée (choix de Sébastien sur une carte :
« Maintenant, version simple »).

Chaque projet a ses jours travaillés de la semaine, du lundi au vendredi par
défaut, réglés par ses administrateurs dans l'Administration. Durées et décalages
des liens (D-031) se comptent en jours travaillés : la colonne « Jours » du Gantt,
la durée de la fiche, le calcul « dès que possible », le conflit d'une tâche
verrouillée et le chemin critique. Le Gantt grise les jours chômés au zoom « jour ».

- Stockage : onglet `Settings` (`Key`, `Value`) du classeur projet, clé
  `workingDays` = `1,2,3,4,5` (1 = lundi). Étape 4 du modèle.
- Les dates restent des dates : rien ne bouge quand on change le réglage ; la
  modification suivante du planning en tient compte. Une tâche posée à la main sur
  un jour chômé y reste ; recalée, elle part du jour travaillé suivant.
- Calcul : les jours travaillés sont numérotés à la suite (model/calendar.ts, et
  `workCalendar` dans ui/gantt.js) ; le moteur de D-031 calcule sur ces numéros.

**Hors périmètre** : jours fériés et congés (une liste de dates chômées par projet
s'ajouterait au même calendrier), calendrier par personne, heures.

## D-033 — Tâches récurrentes de `projects` à la manière de MS Project

**Date** : 2026-10-24 · **Statut** : acceptée (choix de Sébastien sur une carte :
« Série MS Project »). **Remplace** D-025 dans `projects` (le backlog garde D-025).

Une tâche récurrente est une **série** : un parent qui porte un rythme et une plage,
et dont chaque occurrence est une sous-tâche ordinaire générée à l'enregistrement
(« Point hebdo 1 », « Point hebdo 2 »…), datée et visible tout de suite dans le
Kanban et le Gantt.

- Rythme : quotidien (tous les N jours travaillés du projet, D-032), hebdomadaire
  (toutes les N semaines, jours cochés), mensuel (même jour tous les N mois, ramené au
  dernier jour des mois courts). Durée de chaque occurrence en jours travaillés.
- Plage obligatoire : début, puis « fin après N occurrences » ou « fin le … » ;
  100 occurrences au plus par série.
- Modifier la série régénère les occurrences pas encore commencées (« Not started »,
  0 %) ; celles commencées ou terminées restent, avec leur date. Retirer la récurrence
  laisse les sous-tâches en place.
- La série consomme un niveau de l'arbre : pas de série au 4ᵉ niveau, ni sur un
  jalon, une occurrence ou une tâche qui a déjà ses propres sous-tâches.
- Gantt : la série est un parent ordinaire (barre cumulée), affichée repliée tant
  qu'on ne l'ouvre pas.
- Google Tasks : une occurrence ne part dans la liste « MyAssistant » que lorsqu'elle
  est en retard ou tombe dans les 7 jours ; le reste de la synchro est inchangé.
- Stockage : colonne `recurrence` (JSON) de l'onglet Tasks, étape 5 du modèle :
  la règle sur la série, `{ series, n }` sur chaque occurrence. `frequency` recopie le
  rythme de la série (badge ↻). Une ancienne tâche avec seulement une fréquence ne crée
  plus d'occurrence suivante en passant à Done ; sa fiche invite à choisir un rythme.

**Pourquoi.** Sébastien prend MS Project comme référence : une tâche hebdomadaire doit
donner tout de suite ses occurrences, planifiées. Limiter la poussée vers Google Tasks
évite de noyer sa liste de dizaines d'occurrences lointaines.

**Hors périmètre** : motifs « le premier lundi du mois », annuel, et décalage des
occurrences sur les jours fériés.

## D-034 — Champs personnalisés par projet dans `projects`

**Date** : 2026-10-26 · **Statut** : acceptée (choix de Sébastien sur une carte :
« Oui, champs d'abord »). Première tranche ; l'issue #187 (types de tâches) reste
ouverte, les tâches modèles viendront dans une tranche suivante.

À la manière de ClickUp, chaque projet définit ses propres champs, proposés dans la
fiche de toutes ses tâches.

- Définition : onglet `Fields` du classeur projet (ID, nom, type, valeurs d'une liste,
  « sur la carte »), une ligne par champ dans l'ordre d'affichage. Seuls les admins du
  projet les créent, renomment, ordonnent ou retirent (Administration) ; les éditeurs
  remplissent les valeurs, les lecteurs les voient.
- Types : texte, nombre, date, liste à choix unique, case à cocher. Le type ne change
  plus une fois le champ créé.
- Valeurs : une seule colonne JSON `customFields` de Tasks (`{ id du champ: valeur }`),
  étape 6 du modèle. Ajouter, renommer ou retirer un champ ne touche pas aux colonnes ;
  un champ retiré n'est plus affiché mais ses valeurs restent dans le Sheet. Une valeur
  de liste retirée depuis reste sur les tâches qui l'ont.
- Affichage : section dans la fiche, pastilles sur la carte pour les champs « sur la
  carte », recherche avancée par type (liste, nombre, date, case, texte). Changements
  tracés dans l'Activité. Les occurrences d'une série (D-033) reprennent ses valeurs
  à leur création.

**Pourquoi une colonne JSON et pas une colonne par champ.** Les champs changent au fil
du projet ; des colonnes créées et renommées à la volée feraient dériver les classeurs
(voir `upgrades.ts`), alors que le JSON garde le modèle fixe. Le prix : les valeurs
sont moins lisibles directement dans le Sheet.

- Gantt (tranche 2) : des colonnes de champs au choix dans la grille ont été livrées (#224)
  puis retirées le 2026-10-26 à la demande de Sébastien, qui ne les jugeait pas utiles.
  Les champs restent dans la fiche, sur les cartes et dans la recherche avancée.

- Fiche (2026-10-27, demande de Sébastien) : section « Champs personnalisés » à la manière
  de ClickUp, repliable, une ligne par champ (icône du type et nom, puis la valeur), compteur
  des champs remplis, « Masquer les vides » retenu par navigateur, et « + » pour qu'un admin
  du projet crée un champ sans quitter la fiche (même `saveField` que l'Administration).

- Tâches modèles (tranche 3) : un modèle est une branche de Tasks marquée `template`
  (étape 7 du modèle), que `TaskRepository.findAll` ne renvoie jamais : ni Kanban, ni Gantt,
  ni versions, ni Google Tasks, ni recalage ne la voient. « Enregistrer comme modèle » (fiche)
  copie une carte et ses sous-tâches ; « Depuis un modèle » (en-tête) recrée la branche sous
  la tâche choisie, état « À faire », sans lien Google ni récurrence (les occurrences d'une
  série ne sont pas copiées), liens internes remappés, dates décalées en jours travaillés
  pour commencer le jour choisi. Éditeurs et admins. ~~Un modèle ne se modifie pas en place :
  on le recrée depuis une carte et on retire l'ancien.~~ Remplacé le 2026-10-29 : un espace
  « Modèles » (bouton de la barre d'outils) ouvre les mêmes vues et la même fiche sur les
  modèles. Les appels sur les tâches (`getBoard`, `createTask`, `updateTask`, `moveTask`,
  `setInPlanning`, `deleteTask`, `addComment`) prennent un dernier argument `space`
  (`'templates'`) qui ouvre `TaskRepository` sur les lignes `template` au lieu des autres :
  les deux espaces ne se voient jamais. Dans l'espace des modèles, pas d'e-mail aux porteurs
  ni de récurrence (refusée) ; versions et Google Tasks sont masqués.
- Accès aux modèles à la ClickUp (2026-10-29, même jour) : plus de bouton dans la barre
  d'outils. Un menu « ⋯ » dans la fiche ouvre une fenêtre de recherche des modèles pour
  « Enregistrer comme modèle » (nouveau, ou `replaceTemplate` : le modèle garde son nom et
  sa place), « Appliquer un modèle » (`applyTemplate` : les sous-tâches du modèle sous la
  carte, datées depuis son début) et « Modèles du projet ». Dans cette liste, « Modifier »
  ouvre l'espace Modèles sur la fiche du modèle ; c'est sa seule entrée.
- Le modèle se choisit dans le formulaire de nouvelle carte, à la ClickUp (#239) : la liste
  « Modèle » pré-remplit le formulaire, la case « Enregistrer seulement comme modèle » crée un
  modèle sans carte ; le bouton « Depuis un modèle » de l'en-tête a disparu.
- Champs affichés par carte (étape 8, colonne Tasks `activeFields`, vide = tous) : le × d'une
  ligne retire un champ de la carte (valeur effacée), « Afficher un champ… » le remet. Un modèle
  transmet sa liste aux cartes créées depuis lui : c'est la version légère des types de tâches
  (#187), le modèle tenant lieu de type, sans icône ni type à part.

**Hors périmètre** : colonnes du Gantt, multi-choix, personne, URL, cumul des nombres sur les parents,
types de tâches à part entière (#187), édition d'un modèle en place.

---

## D-035 — Vue « Graphe » des dépendances dans `projects`

**Date** : 2026-10-26 · **Statut** : acceptée (choix de Sébastien sur une carte :
« Graphe complet, après les champs » ; bibliothèque vis.js proposée par lui).

Troisième vue à côté du Kanban et du Gantt, à la manière du Diagramme réseau de
MS Project : elle montre la logique des liens (D-031) plutôt que le temps.

- Une seule écriture : le bouton « Tracer un lien » (éditeurs du projet) fait glisser
  d'un nœud vers sa suivante, puis demande type et décalage ; mêmes contrôles que le
  Gantt (`checkLink` : doublon, boucle, parente/sous-tâche) et même écriture
  (`updateTask` sur la colonne `dependencies` de la suivante). Modifier ou retirer un
  lien reste dans la fiche ou le Gantt : un clic sur une flèche ouvre la fiche de la
  tâche qui porte le lien, rubrique Dépendances dépliée (ajout du 2026-10-27,
  choix de Sébastien « Tracer seulement, fiche pour le reste », pour ne pas dupliquer
  la rubrique Dépendances de la fiche). Un clic sur un nœud ouvre la fiche.
- Un nœud par feuille « Au planning » (titre, dates, durée, responsable, avancement) ;
  les tâches parentes ne sont pas des nœuds. Un lien posé sur une parente part de ses
  dernières feuilles et arrive sur ses premières, tracé en pointillé. Jalons en ellipse.
- Colonnes de gauche à droite par rang de dépendance (plus long chemin), ordre dans
  la colonne par barycentre des voisines ; les tâches sans aucun lien sont rangées à
  part, sous le graphe. Disposition calculée par `network.js` (partie pure, testée),
  pas par la bibliothèque : stable d'un rendu à l'autre.
- Réglage « Disposition » (retenu par navigateur) : Rangs par défaut, ou Libre (graphe
  « network » de vis.js : physique activée en partant des rangs, nœuds déplaçables à la
  souris, places gardées d'un rendu à l'autre tant que la vue reste ouverte).
- Chemin critique en rouge (bordure et fond), même calcul que le Gantt ; les autres
  nœuds ont une bordure neutre, pas la couleur de leur lot (un lot orange noyait le rouge).
  Le compteur dit combien de tâches montrées sont critiques. Compteurs et bouton
  « Extrémités ouvertes » pour les tâches sans précédente ou sans suivante.
- Réglage « Regrouper » (2026-10-30, disposition Rangs seulement, retenu par navigateur) :
  Aucun, Niveau 1, Niveaux 1 et 2, Niveaux 1 à 3. Les feuilles d'une même tâche parente
  occupent des lignes qui se suivent, dans l'ordre du Gantt, et un cadre à son nom (teinté
  de la couleur du lot) les entoure ; les sous-lots s'emboîtent dans leur lot. Les colonnes
  restent celles des rangs. Préféré à des cadres posés sur la disposition sans regroupement,
  où les tâches d'un lot sont mêlées aux autres et les cadres se chevaucheraient. Un clic
  sur le titre d'un cadre ouvre la fiche de la tâche parente.
- Filtres appliqués : les tâches trouvées, plus leurs voisines directes en grisé.
- Dessin par vis-network, version figée (10.1.2), chargée depuis jsDelivr (unpkg en
  secours) à la première ouverture de la vue seulement, comme DHTMLX : rien de plus
  dans le bundle.

**Hors périmètre** : modification et suppression des liens dans le graphe, liens
tracés vers ou depuis une tâche parente, places des nœuds retenues
d'une session à l'autre, tâches parentes en nœuds de synthèse (un lot replié en une
seule boîte : piste suivante si les gros projets le demandent), export PDF.

---

## D-036 — Projet lisible par tout le domaine dans `projects`

**Date** : 2026-10-28 · **Statut** : acceptée (choix de Sébastien sur une carte :
« Case "tout le domaine" », après avoir écarté un groupe Google, qu'il ne peut pas créer).

But : le Gantt intégré dans un Google Site (`?projet=CODE&vue=gantt&embed=1`) doit
s'afficher pour des collègues qui ne sont ni utilisateurs ni membres du projet.

- Une case par projet dans l'administration, réservée aux administrateurs de
  l'application : réglage `domainRead` de l'onglet `Settings` du classeur projet.
- Elle met l'accès général du classeur projet en « Toute personne du domaine disposant
  du lien », en lecture (`setSharing(DOMAIN_WITH_LINK, VIEW)`), et celui du classeur
  central aussi tant qu'un projet au moins l'est : une personne non inscrite y lit le
  registre. La décocher remet « Restreint » ; les partages nominatifs ne bougent pas.
  Aucun e-mail n'est envoyé. Les partages sont posés avant d'écrire le réglage : si
  Google refuse (compte hors domaine, Drive partagé fermé aux non-membres), rien ne change.
- Les droits restent des partages Drive (D-030) : `projectRoleOf` donne **Lecteur** à
  quiconque ouvre un projet `domainRead`, inscrit ou non, sauf un utilisateur désactivé ;
  un membre garde son rôle. Une personne non inscrite n'a aucun rôle global et ne voit
  que ces projets.
- Contrepartie acceptée : avec le lien, tout le domaine peut aussi ouvrir le classeur
  brut (et la liste des utilisateurs du classeur central). Écartés : un groupe Google
  lecteur (pas de droit de création de groupe) et un second déploiement exécuté sous le
  compte du propriétaire (toutes les fonctions y tourneraient avec ses droits).

---

## D-037 — Retrait de `rag`, `backlog` et `planner` du dépôt

**Date** : 2026-11-02 · **Statut** : acceptée (choix de Sébastien sur une carte :
« Tout retirer (rag, backlog, planner) »).

- `projects` (D-030) est en production et remplace `backlog` et `planner` ; `rag` était
  gelé depuis D-020 et rien n'en dépendait. Les trois paquets quittent le dépôt, avec ce
  qui ne servait qu'à eux : la plus grande partie de `core` (référentiel, labels, liens,
  Drive, jobs…), les scripts de migration et de seed, les modèles xlsx du référentiel, de
  l'index, de backlog et de planner, `rag_old.gs` et les deux schémas d'architecture.
- `core` ne garde que ce que `projects` importe : `config` (le seul ID de classeur
  `DATA_SPREADSHEET_ID`), `data` (`SheetRepository`), `log` et `errors`.
- Le code retiré reste récupérable : la branche `archive/modules-historiques` pointe sur
  le dernier `main` qui le contenait (`git checkout archive/modules-historiques`).
- Les copies déjà collées dans Apps Script continuent de tourner ; elles ne reçoivent
  simplement plus de correctifs. Les décisions plus anciennes qui les décrivent restent
  ici comme historique.

## D-038 — Synchro vers Zoho Projects : suspendue

**Date** : 2026-11-04 · **Statut** : suspendue (choix de Sébastien après le premier essai).

- Une synchro à sens unique vers Zoho Projects (connexion « Self Client », jeton dans les
  propriétés utilisateur, onglet `ZohoSync`) a été fusionnée (#299) puis retirée : l'admin
  Google Workspace de l'employeur interdit les appels `UrlFetchApp` vers `accounts.zoho.eu`.
- Seul reste l'export CSV pour l'import de Zoho (`model/zoho-export.ts`, #298).
- Le code est récupérable depuis le commit de #299 si `accounts.zoho.eu` et
  `projectsapi.zoho.eu` sont un jour autorisés pour UrlFetch.

## D-039 — Charge des ressources, par projet seulement

**Date** : 2026-11-13 · **Statut** : acceptée (choix de Sébastien : option B).

Revient en partie sur le cadrage du 2026-10-24, qui excluait la charge de travail : le projet
grandit et d'autres personnes s'en servent. Le besoin exprimé : la charge sur un projet, sans
considérer les autres.

- Vue « Charge » (`ui/workload.js`) : personnes × 12 semaines, en jours travaillés du projet.
- Colonne `effort` de `Tasks` (jours-personne, facultative, schéma v12), répartie à parts égales
  sur les jours travaillés de la tâche puis entre ses responsables. Seules les tâches sans
  sous-tâche comptent ; les tâches sans charge sont comptées à part.
- Capacité par personne en % (100 % par défaut), ligne `capacity` de l'onglet `Settings`
  (`model/capacity.ts`), réglée par les admins du projet.
- Révisé le même jour (#320), à la demande de Sébastien : affectations à la MS Project.
  Colonne `assignments` (schéma v13, JSON personne → %), saisie dans une section repliable
  « Effort » de la fiche (% ⇄ jours). Chaque jour travaillé de la tâche pèse le % du porteur ;
  sans saisie, 100 % pour une tâche au planning, 0 % pour une action hors planning (sinon cinq
  actions le même jour feraient 500 %). `effort` n'est plus saisie : une ancienne valeur est
  lue comme des % égaux entre porteurs, et convertie au prochain enregistrement de la carte.
- Restent hors périmètre : charge multi-projets (elle demanderait la lecture de tous les
  classeurs, voir la vue portefeuille), congés et calendriers individuels, nivellement
  automatique (il entrerait en conflit avec les verrous, les versions figées et les glissements).

---

## Points ouverts

| # | Question | Comment trancher |
|---|---|---|
| O-2 | Quel est le flux de déploiement canonique ? | Dépend de la mise en place effective de la GitHub Action (§3.5). Aligner `README.md` et `CLAUDE.md` sur la réponse — ils décrivent aujourd'hui deux procédures différentes. |
| O-3 | Dans les fichiers effectivement attachés, un Gem charge-t-il tout le contexte ou effectue-t-il une récupération sélective ? | Test d'accès profond décrit en §6.1. Ce point concerne le dimensionnement D-008/D-013, indépendamment du test de liens externes O-6. |
| O-4 | Structure réelle des checklists dans `documents.get` | `scripts/dump-doc-structure.mjs` contre une note réelle. Préalable à D-005. |
| O-5 | Passer au plan B (projet Apps Script unique) ? | À rouvrir si les trois collages et le cloisonnement `ScriptProperties` créent une friction avérée. Neutraliserait D-002 et D-003. |
| O-6 | Le GEM cible déréférence-t-il réellement une URL Drive/Gmail non attachée ? | Attacher un manifest qui ne contient qu'une URL vers une source autorisée portant un nonce unique, vérifier les permissions avec le même compte, demander précisément ce nonce au GEM et consigner prompt, pièces attachées, date, modèle et résultat. D-012 reste fail-closed tant qu'une nouvelle décision ne la remplace pas. |
| O-7 | Qui produit et valide les `summary` et `synthese` publiés ? | Comparer saisie humaine, résumé extractif déterministe et modèle/API explicitement autorisé. Le renderer échoue si la représentation exigée par `niveauInjection` manque ; aucun titre ou extrait arbitraire n'est substitué silencieusement. |
| O-9 | Qui peut changer le partage d'un classeur projet dans le Drive partagé, et la DSI autorise-t-elle un script interne exécuté par chaque utilisateur avec ces scopes ? | Tester sur le Workspace réel : un dossier par projet dans le Drive partagé, admins du projet « gestionnaires de contenu » de ce dossier, éditeurs « contributeurs », option « seuls les gestionnaires partagent » ; puis un compte non-admin ouvre la webapp. Bloque le déploiement, pas le code. |
| O-8 | Le planning d'un projet vit-il dans le classeur du projet (onglets `Tasks`, `Resources`, `Versions` à côté de `ACTIONS`) ou reste-t-il un classeur séparé rattaché au projet par le registre ? | Proposé : même classeur, avec une seule liste de membres, et le lien action–tâche (D-026) devient interne au classeur. Revient sur les classeurs planning séparés de D-026 : à valider avec l'utilisateur. |
