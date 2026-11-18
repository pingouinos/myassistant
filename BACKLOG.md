# Évolutions en attente

Reprise des tickets ouverts de l'ancien dépôt au 2026-11-18. Les numéros (#…) sont ceux de l'ancien dépôt ; à recréer en tickets GitLab si besoin.

## #189 [projects] Réglages d'apparence par utilisateur, couleur de fond par exemple (après V1)

Idée ajoutée par Sébastien le 2026-10-16, pour la liste « Après V1 » de D-030.

## Objectif
Dans les réglages utilisateur de `projects`, laisser chacun personnaliser l'apparence de l'app : couleur ou image de fond, et réglages du même ordre.

## À préciser au démarrage
- Où stocker ces préférences : `PropertiesService.getUserProperties()` (propre à chaque utilisateur, puisque l'app s'exécute en tant qu'utilisateur qui accède) plutôt qu'une colonne de l'onglet `Users` du classeur central.
- La liste des réglages proposés.

## #187 [projects] Types de tâches par projet, avec leurs champs propres (après V1)

Élément de la liste « Après V1 » de D-030 (DECISIONS.md).

## Proposition retenue dans D-030
Un onglet `TaskTypes` dans le classeur projet (type, champ, libellé, nature, valeurs) plutôt que des fichiers JSON dans un sous-dossier Drive : il voyage et se partage avec le classeur, se modifie sans éditeur JSON, et suit les mêmes versions de modèle (`SCHEMA_VERSION`, `upgrades.ts`).

## À faire
- Étape d'upgrade créant l'onglet.
- Formulaire de carte qui affiche les champs du type choisi.
- Écran Administration pour éditer les types d'un projet.

## #186 [projects] Registre des décisions par projet (après V1)

Élément de la liste « Après V1 » de D-030 (DECISIONS.md).

## Contexte
Après la reprise des actions dans `projects`, les décisions restent dans le backlog, qui ne sert plus qu'à elles (choisi le 2026-10-16). Cette issue porte le jour où elles passent elles aussi dans le classeur de chaque projet, avec les mêmes droits que ses tâches.

## Objectif
- Onglet `Decisions` dans le classeur projet (nouvelle étape dans `packages/projects/src/model/upgrades.ts`).
- Vue des décisions du projet, lien décision ↔ tâche dans le même classeur.
- Une fois fait, le backlog peut être retiré complètement.

## Origine
Remplace #78 (décisions depuis les notes de réunion), fermée : le connecteur notes de réunion a été retiré par D-022.

## #185 [projects] Synchro facultative des tags du projet vers ses labels Gmail (après V1)

Élément de la liste « Après V1 » de D-030 (DECISIONS.md).

## Objectif
Les tags sont maîtres dans le classeur projet (onglet `Tags`). Chaque utilisateur peut, s'il le veut, pousser les tags d'un projet dans ses propres labels Gmail (nom et couleur), avec les droits de sa session (exécution en tant qu'utilisateur qui accède).

## Points à trancher
- Sens unique (projet → Gmail) : un renommage fait dans Gmail n'est plus suivi, contrairement à D-024/D-028 qui sont remplacés par D-030.
- Préfixe ou label parent par projet pour ne pas mélanger les tags de plusieurs projets.

## #184 [projects] Vue Table (après V1)

Élément de la liste « Après V1 » de D-030 (DECISIONS.md).

## Objectif
Une vue Table dans `projects`, à côté du Kanban et du Gantt : une ligne par tâche de l'arbre (indentée par niveau), colonnes triables et filtrables (statut, responsable, échéance, priorité, tags, « Au planning »), édition en ligne des champs simples.

## Origine
Reprend le point « l'affichage en mode table n'est pas exploitable » de #139 (backlog), fermée car le backlog sera retiré.

## Hors périmètre
Pas avant la V1 (périmètre figé le 2026-10-16).

## #72 [projects] Versions figées du Gantt et scénarios (à arbitrer, hors V1)

## Problème / objectif

Ajouter à `planner` une gestion de l'historique et des versions inspirée de Git/Onshape, directement dans l'interface.

Le besoin couvre plusieurs niveaux :

1. journaliser les modifications comme des micro-versions ;
2. créer des versions nommées qui figent un état du planning ;
3. consulter, restaurer et basculer entre ces versions depuis l'UI ;
4. dans un second temps, créer des branches/scénarios pour explorer plusieurs variantes du planning.

Cette issue est une **epic** : l'implémentation devra être découpée en lots. Elle consolide également le besoin décrit dans #79.

## Décision technique préalable

Déterminer la source de l'historique :

- historique/révisions natifs de Google Sheets ou Google Drive ;
- journal et instantanés gérés par l'application ;
- solution hybride.

Le choix doit permettre une restauration fiable, une traçabilité par utilisateur et, à terme, des scénarios divergents. Il doit aussi respecter les limites d'exécution et de stockage de Google Apps Script.

## Lots proposés

## 1. Micro-versions et audit

- Journaliser chaque mutation effectuée par l'UI de `planner`.
- Conserver au minimum la date, l'utilisateur, le type d'opération et l'entité concernée.
- Définir le comportement des modifications faites directement dans Google Sheets.

## 2. Versions nommées

- Créer une version depuis l'UI.
- Associer un nom, une date, un auteur et éventuellement une description.
- Afficher l'historique dans un panneau latéral sous forme de liste ou d'arbre.
- Prévisualiser un état historique sans modifier le planning courant.
- Restaurer une version depuis l'UI ; la restauration elle-même reste traçable.

## 3. Branches et scénarios

- Créer un scénario à partir de la version courante ou d'une version historique.
- Basculer entre les scénarios sans perdre leurs modifications respectives.
- Représenter versions et scénarios dans l'arbre d'historique.
- Définir séparément la comparaison et l'éventuelle fusion de scénarios.

## Critères d'acceptation de l'epic

- [ ] Chaque action utilisateur qui modifie le planning produit une micro-version traçable.
- [ ] L'utilisateur peut créer une version nommée depuis l'UI.
- [ ] L'utilisateur peut consulter et prévisualiser les versions disponibles.
- [ ] L'utilisateur peut restaurer une version depuis l'UI sans supprimer l'historique ultérieur.
- [ ] L'utilisateur peut basculer entre les versions ou scénarios disponibles.
- [ ] Une stratégie claire couvre les modifications directes dans la Sheet.
- [ ] Les limites Apps Script et la croissance du stockage sont mesurées et documentées.
- [ ] Les branches/scénarios sont traités dans un lot distinct après les versions linéaires.

## Hors périmètre initial

- Gestion d'un processus de release.
- Fusion automatique de branches/scénarios.
- Collaboration temps réel avancée.

## Dépendances et zones concernées

- `packages/planner/src/service/`
- `packages/planner/src/ui/`
- schéma de persistance à définir selon la décision technique
- `ARCHITECTURE.md` et `DECISIONS.md` si le modèle de données ou les responsabilités changent


## #26 [projects] Ouvrir le détail d'une carte dans un panneau latéral plutôt qu'une modale

## Contexte

Aujourd'hui, créer/éditer une tâche ouvre une modale centrée (`#modalOverlay` / `.modal` dans `ui/index.html`, pilotée par `openTaskModal_` dans `ui/client.js`) qui masque le Gantt en arrière-plan (overlay assombri). Sur un planning dense (beaucoup de tâches, plusieurs sous-projets une fois #22 traité), perdre la vue du Gantt pendant l'édition casse le repère visuel — on ne voit plus la tâche qu'on édite dans son contexte (voisines, dépendances, jalons).

## Proposition

Remplacer la pop-up par un **panneau latéral** (right side panel, comme Linear/Asana/MS Project moderne) : le Gantt reste visible et redimensionné à gauche, le formulaire d'édition s'ouvre en incrustation à droite plutôt qu'en superposition bloquante.

## Périmètre pressenti

- `ui/index.html` : `#modalOverlay`/`.modal` → un conteneur `aside` fixé à droite, largeur fixe (~380-420px), le reste de la mise en page (`#timeline`) se redimensionne au lieu d'être masqué.
- `ui/client.js` : `openTaskModal_`/la fonction de fermeture correspondante — logique de peuplement du formulaire inchangée (mêmes champs : nom, dates, avancement, ressource, couleur, dépendances, tâche parente, verrouillage), seul le conteneur change. `wireEscapeKey_` et le comportement de fermeture (clic extérieur vs bouton) à revoir pour un panneau plutôt qu'un overlay modal.
- `ui/styles.css` : nouvelles règles de layout (panneau + redimensionnement du Gantt), à garder cohérentes avec le thème existant.
- Change purement frontend — aucun impact backend (`service/tasks.ts`, endpoints `main.ts`) : le format des données échangées ne change pas.

## Hors périmètre

- Pas de changement des champs du formulaire lui-même.
- Pas de lien avec #22 (vue programme/import de sous-projets) — améliorations indépendantes, mais un panneau latéral rend l'édition plus confortable une fois plusieurs sous-projets visibles à l'écran en même temps.

---

## Analyse d'impacts (2026-08-15)

Relecture détaillée de `index.html`/`client.js`/`styles.css`. Le ticket a l'air petit ("remplacer une pop-up") mais le vrai coût est ailleurs que dans le HTML du formulaire.

**1. Piège de portée CSS.** `.modal-overlay`/`.modal` (`styles.css` L327+) ne sont pas dédiées à l'édition de tâche : l'export PNG (`#exportOverlay`) utilise exactement les mêmes classes. Modifier ces classes en place casserait l'export PNG au passage — qui n'a lui aucune raison de devenir un panneau (action ponctuelle, pas besoin de garder le Gantt visible). Il faut un conteneur/classe dédiés (`#taskPanel`, CSS séparé), pas une modification des classes partagées.

**2. Redimensionnement du Gantt — le vrai risque technique.** `#timeline` est en `flex:1`/`100%` dans `main`, mais DHTMLX Gantt dimensionne son canvas interne une fois à `gantt.init()` et ne se redessine pas tout seul quand son conteneur change de largeur en CSS pur (contrairement à un vrai redimensionnement de fenêtre, que DHTMLX écoute nativement — aucun listener resize custom n'existe aujourd'hui dans ce projet, ce qui confirme que le comportement actuel repose entièrement sur ce mécanisme interne). Ouvrir/fermer le panneau doit donc appeler explicitement `gantt.setSizes()` (ou `gantt.render()`) au bon moment, après la fin de la transition si le panneau s'anime — sans ça, le Gantt reste dessiné à l'ancienne largeur (zone morte ou contenu tronqué).

**3. Une vraie question produit, pas juste visuelle.** La modale actuelle rend le Gantt sous-jacent totalement inerte (overlay bloquant). Un panneau latéral le garde volontairement cliquable — donc : que se passe-t-il si on clique/glisse une autre tâche pendant que le panneau affiche des modifications non enregistrées sur la première ? Bascule silencieuse (perte de saisie), sauvegarde automatique avant bascule, ou blocage des interactions Gantt tant que le panneau est ouvert (dans ce cas le gain "contexte visible" perd une partie de son intérêt) ? Cette question ne se posait pas avec la modale — à trancher avant de coder.

**4. Comportements à recopier explicitement, sinon régression silencieuse :**
   - Pas de fermeture au clic extérieur (commentaire explicite dans le code actuel : évite la perte de saisie accidentelle) — même logique à garder pour un panneau.
   - `wireEscapeKey_` teste séquentiellement 3 overlays (`modalOverlay`, `exportOverlay`, `configOverlay`) — à étendre pour le panneau.
   - Focus à l'ouverture (`inputName.focus()`) trivial à garder ; la question du *focus trap* (tabuler jusque dans le Gantt pendant que le panneau est ouvert ?) est nouvelle, ne se posait pas avec la modale.

**5. Ce qui devrait migrer sans casse.** `wireColorPicker_`/`wireResourcePicker_`/`wireDurationSync_`/`buildFormFieldsHtml_` opèrent sur `form`/des IDs internes, sans dépendance repérée à `.modal`/`#modalOverlay` — devraient transplanter tels quels dans le nouveau conteneur. La logique de formulaire est presque un non-événement ; tout le risque est dans le layout et l'interaction avec le Gantt.

**6. Écrans étroits.** Aucun breakpoint existant ne gère la zone de contenu (le seul `@media` actuel ne touche que la barre d'outils) — cet outil n'a jamais eu besoin de layout responsive pour cette zone. Un panneau fixe de ~400px a besoin d'un repli en dessous d'une certaine largeur (redevenir un overlay, probablement) — double la surface CSS à écrire par rapport à un panneau à un seul mode.

**7. Tests.** Aucune couverture vitest possible (JS navigateur, jamais testé unitairement dans ce projet) — vérification manuelle uniquement.

## Statut

Non traité — à prioriser plus tard.


## #22 [projects] Vue Portefeuille et dépendances entre projets (après V1)

Tu es un expert développeur Google Apps Script (TypeScript), Google Sheets et Full-Stack Web App (HTML/CSS/JavaScript, Vis-Timeline / DHTMLX Gantt).

Je souhaite faire évoluer mon application Apps Script actuelle (un outil de planification de type Gantt appelé `planner`) d'une vue "Mono-Classeur" vers une plateforme de "Consolidation Programme" en lecture seule.

Voici les spécifications techniques et fonctionnelles pour cette évolution. Merci de me fournir les blocs de code (TypeScript/GAS et Frontend) ainsi que les instructions de configuration.

---

## 1. CONTEXTE ET ARCHITECTURE CIBLE

- **Principe fondamental :** Fédération de classeurs indépendants. Il n'y aura PAS de classeur global partagé en écriture. Cela respecte notre `ARCHITECTURE.md` §1 (« un classeur par domaine ») et préserve l'isolation par admin (`isCurrentUserAdmin()` dans `service/config.ts`).
- **Vue Programme :** Le but de cette itération est de créer une vue agrégée en **lecture seule** qui charge N classeurs sous-projets.
- **Gestion des IDs (`Ids.next('TSK')`) :** La génération des IDs (verrouillée via `PropertiesService` au niveau du projet Apps Script global) garantit que les `TSK-xxxxxx` restent uniques globalement à travers tous les classeurs, évitant les collisions.

## 2. GESTION DES JALONS PARTAGÉS (GOUVERNANCE)

Pour éviter que les chefs de projets redéfinissent les jalons directeurs, nous mettons en place le mécanisme suivant (que tu dois prendre en compte dans la logique de dépendances) :
- Un fichier maître (géré par le PMO) liste les jalons officiels (ex: `PROG-G5_CLOSURE`, `PROG-ISTEP_28A`).
- Dans chaque classeur sous-projet (GSheet), un onglet verrouillé `REF_PROGRAM_MILESTONES` importe ces données via la formule `=IMPORTRANGE`.
- Dans l'onglet principal des tâches, la colonne de dépendances utilise une Validation de Données pointant vers cet onglet de référence.
- **Impact Code :** L'application doit pouvoir lire des dépendances mixtes dans la colonne `LINKS` (des IDs locaux générés par l'outil ET des IDs de jalons maîtres importés).

## 3. ÉVOLUTIONS BACKEND ATTENDUES (`service/config.ts` & `service/schema.ts`)

1. **Référentiel Projets :**
   - Modifier la constante `PROJECTS` (dans `service/config.ts`) pour qu'elle accepte un champ `spreadsheetId` optionnel par sous-projet.
   - Le système passe d'un `plannerSpreadsheetId` unique à une itération sur les `spreadsheetId` des sous-projets enregistrés.
2. **Extraction Tolérante :**
   - Réutiliser `getSchema` et `FIELD_SYNONYMS` (`service/schema.ts`) tels quels, car ils tolèrent des noms de colonnes différents d'un sous-projet à l'autre.
3. **Identification de la source :**
   - Lors du parsing des données, ajouter dynamiquement un attribut `projetCode` (ou `Origin_Project`) à chaque tâche pour identifier sa provenance.
4. **Performances & Cache :**
   - L'ouverture de N classeurs à chaque chargement va impacter les performances. Mettre en place un système de cache robuste en réutilisant le pattern `CACHE_KEYS` et TTL déjà existant dans `service/cache.ts`.

## 4. ÉVOLUTIONS FRONTEND & MOTEUR DE DÉPENDANCES (`LinkGraph`)

La Web App doit calculer in-memory les flux suivants sur la vue globale agrégée :

1. **Moteur `LinkGraph` Cross-Projets :** Le graphe de dépendances doit relier les `TSK-xxxx` d'un classeur avec les jalons maîtres du programme, ou avec les `TSK-yyyy` d'un autre classeur.
2. **Top-Down Propagation :** Si la date d'un jalon maître importé (ex: `PROG-ISTEP_28A`) évolue, la vue Gantt consolidée doit afficher le glissement induit sur les tâches des sous-projets dépendants.
3. **Bottom-Up Impact & Alerts :** Si une tâche locale (ex: une livraison de plan) glisse et dépasse la date cible d'un jalon maître verrouillé (`Locked = TRUE`), le système de chemin critique (CPM) doit identifier la marge négative et afficher une alerte visuelle (badge rouge) sur la tâche ou le jalon impacté dans le Gantt DHTMLX.
4. **UI Gantt :** Assigner une couleur spécifique par `projetCode` dans le Gantt pour distinguer visuellement les contributeurs.

## 5. LIVRABLES DEMANDÉS

Peux-tu me fournir les éléments suivants :

1. **Code TypeScript (Backend) :**
   - L'évolution de la structure `PROJECTS` dans `service/config.ts`.
   - La fonction de boucle (Map/Promise.all si applicable) pour lire et agréger les N `spreadsheetId` avec implémentation du système de cache (`service/cache.ts`).
2. **Code Frontend / Moteur CPM :**
   - L'adaptation du `LinkGraph` pour gérer les dépendances inter-fichiers et calculer les marges négatives (alertes Bottom-Up).
   - Le code JavaScript d'initialisation du Gantt permettant de taguer et colorer les tâches par `projetCode`.
3. **Instructions de déploiement :**
   - Un résumé de la marche à suivre pour configurer le GSheet côté utilisateur (Dropdown + IMPORTRANGE) afin de garantir que les IDs maîtres restent stricts.

---

## Analyse architecture (2026-08-13, révisée)

Relecture du spec ci-dessus contre le code existant. Le principe général (fédération, pas de classeur global en écriture, unicité des `TSK-xxxxxx` garantie par `Ids.next` verrouillé au niveau du projet Apps Script `planner`) est confirmé correct. Corrections/simplifications avant de coder quoi que ce soit :

**1. `PROJECTS` n'est pas dans `planner/service/config.ts`.** C'est une table du référentiel partagé (`core/referentiel/types.ts`, classeur `MyAssistant_Reference`), lue par les trois modules. Un `spreadsheetId?: string` sur l'interface `Project` (le classeur `Tasks` d'un sous-projet) suit exactement le précédent déjà en place pour `gmailLabelId` (pointeur optionnel vers une ressource externe, stocké par ID jamais par nom). Le mettre dans `service/config.ts` créerait une deuxième liste de projets divergente de la première.

**2. Les jalons maîtres sont une entité externe, un fichier par master project — pas un pointeur de config global.** `PROJECTS` gagne une hiérarchie à deux niveaux plutôt qu'un simple `spreadsheetId` par ligne :
   - **`parentCode?: string`** — marque un projet comme sous-projet d'un master project (même table, vide = projet racine, comportement actuel inchangé). Même patron que la hiérarchie déjà en place pour `DEPARTEMENTS` (`departementsEnfants(code)`), pas une nouvelle entité/table. *(Voir section "Import récursif" plus bas : la limite "2 niveaux" posée ici a été revue — `parentCode` autoportant supporte nativement une profondeur arbitraire, seule la fonction d'agrégation doit être écrite récursive dès le départ.)*
   - **`milestonesSpreadsheetId?: string`** — porté par la ligne du **master project**, jamais par un sous-projet. Toujours un fichier externe, correctement formaté, maintenu par l'entité maîtresse du programme (le PMO, potentiellement indépendante de myassistant) — myassistant n'en est que **lecteur**, jamais créateur/propriétaire. Ce choix scale naturellement à plusieurs master projects en parallèle (une ligne `PROJECTS` par programme), contrairement à un champ `ScriptProperty` unique en `core/config` (une `ScriptProperty` est une valeur globale par déploiement, pas une liste — ne tient pas dès qu'il y a plus d'un programme).
   - Lecture via `getSchema`/`FIELD_SYNONYMS` (tolérant aux variations de colonnes, d'autant plus utile ici puisque le fichier n'est pas rédigé selon les conventions myassistant) plutôt qu'un contrat de nommage strict. Toujours lu directement (`openById`) par `planner`, jamais via `IMPORTRANGE` côté calcul (voir point 4).

**3. Le point 4 du spec (moteur `LinkGraph` cross-projets, top-down, bottom-up) n'a pas besoin de code moteur neuf.** `scheduling/index.ts` (`cascadeSchedule`, `computeLockConflicts`, `computeCriticalPath`) travaille déjà sur un simple `Task[]` en mémoire, agnostique du classeur d'origine. Si chaque jalon maître est représenté comme une **pseudo-tâche** (`locked: true`, durée 0, sans dépendances propres) injectée dans le même tableau fusionné que les tâches des sous-projets :
   - la propagation top-down est déjà `cascadeSchedule` ;
   - l'alerte marge négative (bottom-up) est déjà `computeLockConflicts`/`computeTaskConflict` — c'est très exactement la définition existante d'un conflit sur tâche verrouillée, le badge visuel existe déjà (`gantt-conflict`) ;
   - le chemin critique cross-projets tombe out-of-the-box de `computeCriticalPath`.

   Le vrai travail est une fonction d'**agrégation** (ouvrir N classeurs + le fichier de jalons du master project, construire les pseudo-tâches jalons, fusionner en un seul `Task[]`, taguer par `projetCode`), pas un moteur de graphe. Note : `LinkGraph`/`LINKS` (`core/links`, classeur `MyAssistant_Index`) est un graphe **sémantique** inter-entités (action → document, tâche → note de réunion), un mécanisme différent des dépendances Gantt (colonne `dependencies` de la feuille `Tasks`, jamais persistées dans `LINKS`). Le point 4.1 du spec les confond — c'est le second mécanisme qu'il faut réutiliser, pas le premier.

**4. `IMPORTRANGE` : utile pour l'UX humaine, pas pour la lecture applicative.** Il sert à donner un dropdown de validation propre à un chef de sous-projet qui édite sa Sheet à la main, mais se rafraîchit paresseusement — la vue Programme ne doit pas en dépendre pour son calcul. `planner` lit le fichier de jalons directement via `openById()` (voir point 2) ; `IMPORTRANGE` reste réservé à son seul rôle d'aide à la saisie humaine dans les Sheets sous-projets.

**5. Nouveau type d'entité `PROG-xxxxxx`.** Un jalon maître est un nouveau type d'entité au sens de §4.4 — il lui faut sa ligne dans la table des préfixes. Écrivain : l'entité externe elle-même (le fichier n'est pas écrit par myassistant, cf. point 2), pas `planner`. À documenter explicitement pour que la colonne `dependencies` ne mélange pas deux espaces d'ID sans règle claire sur qui a le droit d'en créer.

**6. Cache : pas un blob agrégé unique.** `service/cache.ts` est namespacé par `getActiveSpreadsheetId()` — pensé pour un classeur actif. Pour l'agrégat, garder une entrée de cache **par sous-projet** (et une par fichier de jalons de master project), même mécanisme, une clé par `spreadsheetId` — évite d'invalider tout le programme quand un seul sous-projet change, reste sous la limite de 100 Ko/clé de `CacheService`.

## Import récursif de sous-projets, façon MS Project (2026-08-13)

Le projet réel est emboîté à profondeur arbitraire ("poupées russes"), pas juste programme → sous-projets sur 2 niveaux. MS Project modélise ça avec l'insertion de sous-projet : une ligne du master n'est pas une tâche mais un **pointeur vers un autre fichier**, dont les tâches viennent se greffer dessous comme des enfants normaux.

**Mécanisme :** une ligne "sous-projet" dans un `Tasks` porte un `spreadsheetId` (résolu via `PROJECTS`) au lieu de lignes enfants dans la même feuille. À l'agrégation, `planner` lit le sous-projet référencé, donne à chacune de ses tâches racines `parent = id de la ligne pointeur`, et **recommence récursivement** si l'une de ces tâches est elle-même un pointeur. Une fois l'arbre entièrement résolu en un seul `Task[]` avec des `parent` cohérents, tout le reste du moteur est inchangé — `recomputeParentRollups`, l'exclusion des sommaires du graphe CPM (`hasChildrenIds`), `computeCriticalPath`, l'affichage DHTMLX (hiérarchie repliable à profondeur libre, déjà utilisée pour les phases). Les poupées russes, c'est appliquer la même fonction d'agrégation à elle-même.

**Deux risques nouveaux propres à la récursion :**
- **Cycle inter-classeurs.** Le garde-fou existant (`wouldCreateParentCycle`) protège la hiérarchie *dans* un seul classeur. Il en faut un équivalent sur les `spreadsheetId` traversés pendant la récursion (sous-projet A pointe vers B, B repointe vers A par erreur de config → boucle infinie).
- **Performance, encore plus qu'en agrégation à plat.** Le risque de dépassement des 6 min / quotas GAS pour N sous-projets grandit avec la profondeur (chaque niveau peut multiplier le nombre de classeurs ouverts) — renforce l'argument pour un pré-calcul par trigger planifié plutôt qu'une agrégation synchrone à chaque ouverture.

**Interface — bouton "Import Project" plutôt qu'un mode "Programme" séparé.** Un bouton dédié dans la barre d'outils (icône `link2`, déjà définie dans `ICON_PATHS` mais jamais utilisée) ouvre une petite modale : liste déroulante des sous-projets déjà enregistrés dans `PROJECTS` (ceux avec un `spreadsheetId`), avec un champ URL/ID en repli tant que #9 (webapp d'admin du référentiel) n'existe pas ; position d'insertion = enfant de la tâche sélectionnée, ou racine. Ça crée une seule ligne pointeur dans la feuille courante — pas de nouvelle persistance.

Conséquence utile : pas besoin d'un mode "Programme" distinct du mode mono-projet actuel. N'importe quelle feuille `Tasks` devient une racine d'agrégation potentielle dès qu'elle contient une ligne pointeur, résolue par le même visualiseur. Seule nuance d'état neuf : les lignes importées (hors classeur actif) doivent rester en lecture seule même si l'utilisateur est admin du classeur ouvert, avec un raccourci pour basculer directement sur le sous-projet (réutilise le `setActiveSpreadsheet`/switch-projet existant) plutôt que d'éditer en place.

## Impacts d'implémentation (2026-08-13)

- **Référentiel** : migration de schéma sur `PROJECTS` (`parentCode`, `milestonesSpreadsheetId`, `spreadsheetId`) — `scripts/lib/sheet-schemas.mjs` + régénération `npm run templates` + script de migration pour les classeurs déjà en prod (jamais de modif manuelle des feuilles, DoD). Additif : tant que ces champs sont vides, un projet se comporte comme aujourd'hui.
- **Dépendance cachée** : aucune UI n'existe pour éditer `PROJECTS` (issue #9, encore ouverte). Renseigner `parentCode`/`spreadsheetId`/`milestonesSpreadsheetId` se ferait à la main dans la Sheet tant que #9 n'est pas traitée — à trancher si c'est acceptable pour un premier jet ou si ça devient un prérequis bloquant.
- **Backend `planner`** : nouveau module d'agrégation **récursif** (surface de code neuve principale) + garde-fou anti-cycle inter-classeurs, `service/cache.ts` à faire évoluer pour cacher par ID explicite plutôt que par "classeur actif", nouvel endpoint (même patron que `getCriticalPath`).
- **Précondition à documenter** : l'unicité des `TSK-xxxxxx` ne tient que si tous les sous-projets sont créés/édités exclusivement via ce déploiement `planner` (pas un autre chemin, pas un autre déploiement clasp).
- **Frontend** : pas de mode "Programme" séparé (voir section import récursif) — bouton "Import Project" + modale, gestion d'un état "ligne importée en lecture seule" par tâche (nouveau, distinct du `isReadOnly_` actuel qui raisonne sur tout le classeur), légende couleur par `projetCode`.
- **Performance/quotas GAS** : N `openById()` dans une même exécution (plafond 6 min webapp), désormais récursif ; quotas Sheets comptés par utilisateur, pas par script (§1) — à l'échelle Airbus, risque réel de dépassement. Décision à prendre : agrégation à la demande + cache court, ou pré-calcul par trigger planifié.
- **Permissions — organisationnel, pas du code** : les webapps ici s'exécutent avec l'identité du visiteur (pas de compte de service). Chaque personne qui ouvre une hiérarchie de sous-projets doit avoir un accès lecture sur tous les classeurs traversés récursivement ET les fichiers de jalons — pas juste un admin qui configure une fois. Campagne de partage Drive à mener côté organisation, indépendante du code.
- **Tests/compat** : `scheduling/index.ts` reste testable hors GAS tel quel ; la fonction d'agrégation elle-même (accès `SpreadsheetApp` direct) rejoint la catégorie déjà connue de code non testable en vitest. Mode mono-classeur existant strictement inchangé pour qui n'importe aucun sous-projet.

## Statut

Toujours non traité — réflexion en cours, ne pas commencer l'implémentation.


