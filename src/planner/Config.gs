/**
 * Config.gs
 * -----------------------------------------------------------------------
 * Constantes globales de l'application. C'est le seul fichier à modifier
 * si vous voulez renommer la feuille de données, ajouter des synonymes de
 * colonnes, ou ajuster la stratégie de cache.
 * -----------------------------------------------------------------------
 */

// Nom de la feuille Google Sheet utilisée comme base de données des tâches.
var SHEET_NAME = 'Tasks';

// Nom de l'onglet de référence listant les ressources assignables aux
// tâches (colonne "Resource"). Facultatif : s'il n'existe pas,
// l'application fonctionne quand même (la colonne Resource reste alors
// un simple champ texte libre plutôt qu'une liste à cocher).
var RESOURCES_SHEET_NAME = 'Resources';

// Nom de l'onglet de référence listant les administrateurs du projet
// actif (une adresse e-mail par ligne) — voir ProjectConfig.gs. Facultatif
// et vide par défaut : tant qu'il n'existe pas ou est vide, tout le monde
// est traité comme administrateur (pas de restriction), pour ne jamais
// verrouiller le premier réglage d'un nouveau projet.
var ADMINS_SHEET_NAME = 'Admins';

// Champs "logiques" indispensables au fonctionnement du planning.
// Si une de ces colonnes n'est pas trouvée dans la feuille, l'application
// refuse de démarrer et affiche un message explicite.
var REQUIRED_FIELDS = ['id', 'name', 'start', 'end'];

/**
 * Table de correspondance "champ logique" -> "noms de colonnes reconnus".
 * Les en-têtes de la feuille sont normalisés (minuscules, sans accents,
 * sans espaces/ponctuation) puis comparés à cette liste : c'est ce qui
 * permet à l'application de reconnaître automatiquement vos colonnes,
 * même si vous les renommez légèrement ou changez leur ordre.
 *
 * Toute colonne présente dans la feuille mais absente de cette liste est
 * automatiquement traitée comme un champ "personnalisé" (voir
 * SchemaService.gs) : elle apparaît dans le formulaire sans nécessiter
 * de modification du code. C'est ce qui rend la gestion des colonnes
 * dynamique.
 */
var FIELD_SYNONYMS = {
  id: ['id', 'identifiant', 'code'],
  name: ['tache', 'nom', 'name', 'task', 'titre', 'libelle'],
  start: ['datedebut', 'debut', 'startdate', 'start', 'ddebut'],
  end: ['datefin', 'fin', 'enddate', 'end', 'dfin'],
  progress: ['avancement', 'progress', 'pourcentage', 'percent', 'avancementpourcent'],
  dependencies: ['dependances', 'dependencies', 'deps', 'predecesseurs', 'predecessors'],
  resource: ['ressource', 'resource', 'assigne', 'responsable', 'owner', 'assignee'],
  color: ['couleur', 'color', 'couleurhex', 'hexcolor'],
  // Tâche parente : seul mécanisme de hiérarchie de l'application (il n'y a
  // plus de colonne "Phase/Groupe" séparée — une phase est simplement une
  // tâche sans parent, comme dans MS Project). Distinct des "Dépendances",
  // qui expriment un ordre d'exécution, pas une hiérarchie. Une tâche ayant
  // des enfants devient une tâche "sommaire" dont les dates/l'avancement
  // sont recalculés automatiquement à partir de ses enfants (voir
  // recomputeParentRollups_ dans DataService.gs) — sa propre valeur dans
  // ces colonnes est alors écrasée.
  parent: ['parent', 'tacheparent', 'tacheparente', 'parenttask', 'soustachede', 'phaseparente'],
  // Tâche verrouillée : jamais déplacée automatiquement par la cascade de
  // dépendances (voir cascadeSchedule_ dans DataService.gs), même si une de
  // ses dépendances finit après sa date de début — utile pour une échéance
  // externe fixe (contractuelle, réglementaire...) qu'on ne veut jamais voir
  // bouger silencieusement. Seule une édition manuelle change alors sa date.
  // Si une dépendance viole quand même cette date, un conflit est signalé
  // (voir computeLockConflicts_) plutôt qu'ignoré en silence.
  locked: ['locked', 'verrouille', 'verrouillee', 'verrou', 'lock', 'fige', 'figee']
};

// Clés utilisées dans CacheService (préfixées pour éviter toute collision
// si d'autres scripts partagent le même cache de script).
var CACHE_KEYS = {
  SCHEMA: 'planner_schema_v1',
  TASKS: 'planner_tasks_v1',
  IDROWMAP: 'planner_idrowmap_v1',
  RESOURCES: 'planner_resources_v1',
  ADMINS: 'planner_admins_v1'
};

// Durée de vie du cache des tâches : 21600s (6h) est le maximum autorisé
// par CacheService. Comme on invalide/réécrit le cache à chaque écriture,
// la fraîcheur réelle des données ne dépend pas de cette valeur.
var CACHE_TTL_SECONDS = 21600;

// Le schéma (mapping des colonnes) change rarement, mais une TTL plus
// courte limite le risque d'écrire dans la mauvaise colonne si quelqu'un
// réorganise les colonnes de la feuille sans cliquer sur "Actualiser".
var SCHEMA_CACHE_TTL_SECONDS = 300;

// Taille des morceaux (en caractères) utilisés pour découper les grosses
// valeurs JSON avant de les stocker dans CacheService (limite : 100 Ko par
// clé). On reste prudent car les caractères accentués (UTF-8) peuvent
// peser jusqu'à 2-3 octets chacun.
var CACHE_CHUNK_SIZE = 40000;
