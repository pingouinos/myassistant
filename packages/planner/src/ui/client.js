/**
 * client.js — logique front-end de l'application (§4.9). Le mapping
 * TaskEntity <-> DhtmlxTask (buildGanttPayload_/applyCascadedUpdates_/
 * applyConflictUpdates_...) vit dans gantt-adapter.js, concaténé au même
 * <script> à la compilation (voir main.ts) — les deux partagent donc le
 * même scope global, function hoisting garantissant que l'ordre de
 * concaténation ne compte pas pour les appels croisés.
 *
 * S'appuie sur DHTMLX Gantt (global `gantt`), une librairie de Gantt
 * dédiée (remplace vis-timeline + tout le code maison de mise en page/
 * dépendances/jalons qui allait avec) : dépendances, jalons, hiérarchie de
 * tâches repliable (à profondeur libre — une "phase" n'est qu'une tâche
 * sans parent, comme dans MS Project) et réordonnancement par
 * glisser-déposer sont natifs à la librairie.
 *
 * Stratégie de performance / cache côté client :
 *   - "Stale-while-revalidate" : au chargement, on affiche immédiatement
 *     les dernières données connues (sessionStorage) pendant qu'une
 *     requête serveur va chercher les données à jour en arrière-plan.
 *   - "Mises à jour optimistes" : toute action (créer/modifier/déplacer/
 *     supprimer/lier une tâche) met à jour l'affichage immédiatement,
 *     puis persiste en arrière-plan via google.script.run. En cas
 *     d'échec, l'action est annulée visuellement et un message d'erreur
 *     s'affiche. Cela masque la latence réseau vers Google Sheets.
 *   - Les recalculs automatiques de planning (auto-scheduling, voir
 *     packages/planner/src/scheduling) ne sont eux pas optimistes : ils
 *     ne sont connus qu'une fois la réponse serveur reçue (champ
 *     `cascaded` de la réponse), puis appliqués aux barres concernées.
 *
 * `currentTasksById` reste la source de vérité côté client : la vue
 * DHTMLX Gantt n'est qu'une PROJECTION reconstruite à partir de cet état
 * (voir renderGanttFromState_ / buildGanttPayload_ dans gantt-adapter.js),
 * jamais l'inverse.
 */

// ----------------------------------------------------------------------
// i18n : dictionnaire FR/EN + sélecteur persistant (localStorage, par
// navigateur — pas une ScriptProperty, ça n'a rien à voir avec la config
// partagée du déploiement). data-i18n="clé" sur un élément statique fixe
// son textContent ; le reste (modale de tâche, toasts, colonnes DHTMLX,
// statut de sauvegarde...) est généré dynamiquement et appelle t()
// directement dans le code qui construit le HTML/message.
// ----------------------------------------------------------------------
var LANG_STORAGE_KEY = 'myassistant_lang';
var ganttInitialized_ = false; // voir setLang : ne retraduit le Gantt qu'une fois initGantt_ passé

var STRINGS = {
  fr: {
    'toolbar.newTaskTitle': 'Nouvelle tâche',
    'toolbar.newTask': 'Nouvelle tâche',
    'toolbar.linksTitle': 'Afficher/masquer les liens de dépendance',
    'toolbar.links': 'Liens',
    'toolbar.notesTitle': 'Afficher/masquer les notes',
    'toolbar.notes': 'Notes',
    'toolbar.taskListTitle': 'Afficher/masquer la liste des tâches',
    'toolbar.taskList': 'Liste des tâches',
    'toolbar.columnsTitle': 'Choisir les colonnes affichées',
    'columns.panelLabel': 'Colonnes affichées',
    'toolbar.tagFilterTitle': 'Filtrer par tag',
    'tagFilter.panelLabel': 'Filtrer par tag',
    'tagFilter.empty': 'Aucun tag utilisé sur ce projet.',
    'tagFilter.clear': 'Effacer le filtre',
    'toolbar.searchPlaceholder': 'Rechercher une tâche ou un tag…',
    'toolbar.detailTitle': 'Choisir le nombre de niveaux affichés — vue simplifiée pour un export vers des slides',
    'toolbar.criticalPathTitle': 'Afficher/masquer le chemin critique',
    'toolbar.criticalPath': 'Chemin critique',
    'toolbar.zoomOutTitle': 'Zoom arrière',
    'toolbar.zoomInTitle': 'Zoom avant',
    'toolbar.todayTitle': "Aller à aujourd'hui",
    'toolbar.today': "Aujourd'hui",
    'toolbar.exportPngTitle': 'Exporter le planning (PNG ou PDF)',
    'toolbar.refreshTitle': 'Rafraîchir',
    'toolbar.switchProjectTitle': "Ouvrir l'administration",
    'loading.plan': 'Chargement du planning…',
    'modal.taskTitle': 'Tâche',
    'modal.close': 'Fermer',
    'modal.detailsTitle': 'Détails de la tâche',
    'modal.newTitle': 'Nouvelle tâche',
    'modal.editTitle': 'Éditer la tâche',
    'section.general': 'Général',
    'section.assignment': 'Affectation',
    'section.links': 'Liens',
    'section.notes': 'Notes / description',
    'section.custom': 'Champs personnalisés',
    'action.delete': 'Supprimer',
    'action.cancel': 'Annuler',
    'action.save': 'Enregistrer',
    'admin.eyebrow': 'Administration Planner',
    'admin.title': 'Administration',
    'admin.desc': 'Gérez le projet actif, les accès utilisateurs et les réglages partagés.',
    'admin.back': 'Retour au planning',
    'admin.navLabel': "Sections d'administration",
    'admin.navProject': 'Projet',
    'admin.navUsers': 'Utilisateurs et accès',
    'admin.navTags': 'Tags',
    'admin.navShared': 'Réglages partagés',
    'admin.openSheet': 'Ouvrir la feuille',
    'admin.projectId': 'ID du classeur',
    'config.connectTitle': 'Se connecter à une Google Sheet',
    'config.connectDesc': "Collez l'URL (ou l'ID) de la Google Sheet à utiliser comme source de données pour ce planning. Vous pouvez changer de feuille à tout moment via le bouton de réglages dans la barre d'outils.",
    'config.sheetUrlPlaceholder': 'https://docs.google.com/spreadsheets/d/…',
    'config.connect': 'Connecter',
    'config.connecting': 'Connexion…',
    'config.connectedTo': 'Connecté à « {name} ».',
    'config.loadPlanBtn': 'Charger le planning',
    'config.createSampleBtn': 'Créer un exemple ici',
    'config.confirmReplaceSheet': 'Une feuille "Tasks" existe déjà dans cette Google Sheet. La remplacer par les données d\'exemple ?',
    'install.or': 'ou',
    'install.title': 'Classeur Planner',
    'install.desc': 'Pas encore de feuille ? Crée-en une automatiquement, pré-remplie avec un exemple de planning.',
    'install.run': 'Créer un classeur pour moi',
    'install.done': 'Classeur créé — chargement du planning...',
    'install.alreadyDone': 'Un classeur est déjà configuré — chargement du planning...',
    'members.title': 'Utilisateurs et accès',
    'members.desc': 'Attribuez un profil à chaque personne autorisée à utiliser ce planning.',
    'members.email': 'Adresse e-mail',
    'members.emailPlaceholder': 'personne@exemple.com',
    'members.profile': 'Profil',
    'members.add': 'Ajouter un utilisateur',
    'members.user': 'Utilisateur',
    'members.actions': 'Actions',
    'members.current': 'Vous',
    'members.empty': 'Aucun utilisateur géré pour le moment.',
    'members.openMode': "Accès historique ouvert : toute personne ayant accès à la webapp peut actuellement administrer le planning. Le premier ajout crée la liste contrôlée et vous conserve comme administrateur.",
    'members.roleAdmin': 'Administrateur',
    'members.roleEditor': 'Éditeur',
    'members.roleViewer': 'Lecteur',
    'members.roleAdminDesc': 'Planning, utilisateurs et réglages.',
    'members.roleEditorDesc': 'Peut modifier les tâches et dépendances.',
    'members.roleViewerDesc': 'Consultation, filtres et exports uniquement.',
    'members.confirmDelete': 'Supprimer l’accès de {email} ?',
    'members.saved': 'Accès de {email} enregistré.',
    'members.deleted': 'Accès de {email} supprimé.',
    'members.selfRoleChanged': 'Votre profil a changé. Retour au planning.',
    'tags.title': 'Tags',
    'tags.desc': 'Attribuez une couleur aux tags pour les distinguer sous forme d’étiquettes dans le planning.',
    'tags.name': 'Nom',
    'tags.namePlaceholder': 'urgent',
    'tags.color': 'Couleur',
    'tags.add': 'Ajouter un tag',
    'tags.empty': 'Aucun tag pour le moment.',
    'tags.confirmDelete': 'Supprimer le tag « {name} » ? Il restera sur les tâches concernées, mais sans couleur.',
    'tags.saved': 'Tag « {name} » enregistré.',
    'tags.deleted': 'Tag « {name} » supprimé.',
    'sharedConfig.title': 'Réglages partagés',
    'sharedConfig.desc': "Propriétés de script de ce projet Apps Script (feuille référentiel, e-mail d'alerte...). Affecte ce déploiement pour tout le monde — même principe que l'écran de réglages de rag/backlog.",
    'sharedConfig.save': 'Enregistrer les réglages',
    'sharedConfig.savedMsg': 'Réglages enregistrés.',
    'sharedConfig.discover': 'Découvrir la config partagée',
    'sharedConfig.discoverNone': "Aucune config partagée trouvée — installe d'abord rag depuis ses réglages.",
    'sharedConfig.discoverApplied': 'Config partagée appliquée au champ ci-dessus — vérifie puis enregistre.',
    'export.title': 'Exporter le planning',
    'export.from': 'Du',
    'export.to': 'Au',
    'export.format': 'Format',
    'export.formatPng': 'Image PNG',
    'export.formatPdf': 'Document PDF',
    'export.detail': 'Vue pour la réunion',
    'export.detailCurrent': 'Vue actuelle',
    'export.detailExecutive': 'Vue exécutive — 1 niveau',
    'export.detailSummary': 'Vue synthèse — {n} niveaux',
    'export.detailAll': 'Vue détaillée — tous les niveaux',
    'export.detailHint': 'Les vues exécutive et synthèse replient temporairement les sous-tâches. Le planning de travail est restauré après la capture.',
    'export.hint': 'Capture cette plage de dates en pleine largeur/hauteur, quel que soit le zoom ou le défilement actuels.',
    'export.export': 'Exporter',
    'field.name': 'Nom *',
    'field.startDate': 'Date de début *',
    'field.endDate': 'Date de fin *',
    'field.duration': 'Durée (jours)',
    'field.locked': 'Verrouillée',
    'field.lockedCheckbox': 'Ne jamais déplacer automatiquement cette tâche (dates manuelles uniquement)',
    'field.progress': 'Avancement (%)',
    'field.resource': 'Ressource',
    'field.tags': 'Tags',
    'field.tagsPlaceholder': 'Nouveau tag...',
    'field.color': 'Couleur',
    'field.dependencies': 'Dépendances (tâches prédécesseurs)',
    'field.parentTask': 'Tâche parente',
    'field.parentNone': '— Aucune —',
    'hint.summaryFieldsDisabled': 'Calculé à partir des sous-tâches de cette tâche',
    'hint.summaryTask': "Cette tâche a des sous-tâches : ses dates et son avancement sont calculés automatiquement et ne peuvent pas être modifiés directement.",
    'hint.conflict': "Conflit : une dépendance se termine désormais après la date de début verrouillée de cette tâche. Modifiez la dépendance, ou éditez/déverrouillez cette tâche manuellement.",
    'hint.noOtherTasks': 'Aucune autre tâche',
    'hint.summaryDependencies': "Cette tâche a des sous-tâches : son planning est dérivé d'elles, elle ne peut donc pas dépendre directement d'une autre tâche. Rattachez plutôt la dépendance à la/aux sous-tâche(s) concernée(s).",
    'hint.parentTask': "Fait de cette tâche une sous-tâche (ou laissez vide pour une tâche/phase de premier niveau) : les dates/l'avancement du parent sélectionné seront alors calculés à partir de ses enfants.",
    'hint.tags': "Cochez un ou plusieurs tags existants dans la liste, ou tapez un nouveau nom ci-dessous pour créer un tag.",
    'color.custom': 'Couleur personnalisée',
    'gantt.colId': 'ID',
    'gantt.colTask': 'Tâche',
    'gantt.colResource': 'Ressource',
    'gantt.colTags': 'Tags',
    'gantt.colActions': 'Actions',
    'section.actions': 'Actions liées ({n})',
    'toolbar.versionsTitle': 'Versions figées du planning et dérive',
    'versions.title': 'Versions du planning',
    'versions.freezeHint': "Figer enregistre les dates et l'avancement de toutes les tâches dans l'onglet « Versions » du classeur. Comparez ensuite le planning à une version pour mesurer la dérive.",
    'versions.namePlaceholder': 'Nom de la version (ex. Baseline COPIL)',
    'versions.notePlaceholder': 'Note (facultatif)',
    'versions.freeze': 'Figer maintenant',
    'versions.none': 'Aucune version figée pour l\'instant.',
    'versions.compare': 'Comparer',
    'versions.comparing': 'Comparée',
    'versions.meta': '{id} · {date} · {by} · {count} tâches',
    'versions.frozen': 'Version {name} figée ({count} tâches).',
    'versions.loadError': 'Versions illisibles : ',
    'drift.colDrift': 'Écart',
    'drift.summary': 'Comparé à « {name} » : fin du projet {shift} ({from} → {to}) · {slipped} tâche(s) en retard · {added} ajoutée(s) · {removed} supprimée(s)',
    'drift.details': 'Détails',
    'drift.stop': 'Arrêter la comparaison',
    'drift.title': 'Dérive par rapport à « {name} »',
    'drift.days': '{n} j',
    'drift.new': 'nouv.',
    'drift.newTitle': 'Tâche absente de la version',
    'drift.shiftTitle': 'Version : {start} → {end}',
    'drift.slippedHeader': 'Tâches qui finissent plus tard',
    'drift.noSlip': 'Aucune tâche ne finit plus tard que dans la version.',
    'drift.removedHeader': 'Tâches supprimées depuis la version',
    'drift.actions': '{late} action(s) en retard, {blocked} bloquée(s)',
    'drift.noActions': 'aucune action liée en retard ou bloquée',
    'actions.badgeTitle': '{open} ouverte(s) · {late} en retard · {blocked} bloquée(s) · {done} terminée(s)',
    'actions.title': 'Actions liées : {task}',
    'actions.none': 'Aucune action reliée à cette tâche. Reliez-en une depuis le formulaire d\'action de backlog (champ « Tâche planning »).',
    'actions.late': 'En retard',
    'actions.blocked': 'Bloquée',
    'actions.done': 'Terminée',
    'actions.loadError': 'Actions de backlog illisibles : ',
    'gantt.colStart': 'Début',
    'gantt.colDays': 'Jours',
    'gantt.quickAddTitle': 'Ajouter une tâche/sous-tâche ici',
    'gantt.today': "Aujourd'hui",
    'gantt.todayTitlePrefix': "Aujourd'hui : ",
    'gantt.weekFormat': 'Semaine #%W',
    'gantt.quarterFormat': 'T{q} {yyyy}',
    'toast.endBeforeStart': 'La date de fin doit être postérieure ou égale à la date de début.',
    'toast.createFailed': 'Échec de la création : ',
    'toast.updateFailed': 'Échec de la mise à jour : ',
    'toast.deleteFailed': 'Échec de la suppression : ',
    'toast.deleteConfirmMulti': 'Supprimer définitivement cette tâche ET ses {n} sous-tâche(s) ? Les dépendances qui les pointent seront aussi nettoyées.',
    'toast.deleteConfirmSingle': 'Supprimer définitivement cette tâche ? Les dépendances qui la pointent seront aussi nettoyées.',
    'toast.invalidDateRange': 'Choisissez une plage de dates valide ("Au" doit être postérieur ou égal à "Du").',
    'toast.generatingImage': "Génération de l'image…",
    'toast.html2canvasMissing': "Export impossible : la bibliothèque html2canvas n'a pas pu se charger.",
    'toast.jspdfMissing': "Export PDF impossible : la bibliothèque jsPDF n'a pas pu se charger.",
    'toast.generatingPdf': 'Génération du PDF…',
    'toast.pdfExported': 'PDF exporté.',
    'toast.exportFailed': "Échec de l'export : ",
    'toast.imageExported': 'Image exportée.',
    'toast.missingDates': 'Date de début/fin manquante ou invalide, non affichée sur le planning : ',
    'toast.saveFailed': "Échec de l'enregistrement : ",
    'toast.dependencyCreateFailed': 'Impossible de créer la dépendance : ',
    'toast.dependencyRemoveFailed': 'Impossible de supprimer la dépendance : ',
    'toast.reorderFailed': 'Impossible de réordonner les tâches : ',
    'toast.criticalPathFailed': 'Impossible de calculer le chemin critique : ',
    'toast.loadError': 'Erreur de chargement : ',
    'status.saving': 'Enregistrement…',
    'status.saved': 'Enregistré',
    'status.ready': 'Prêt',
    'status.saveFailed': "Échec de l'enregistrement",
    'common.loading': 'Chargement…',
    'common.saving': 'Enregistrement…',
    'common.error': 'Erreur : ',
    'common.unknownError': 'Erreur inconnue.',
    'detail.panelLabel': 'Niveaux affichés',
    'detail.all': 'Tous les niveaux',
    'detail.allShort': 'Tous',
    'detail.levelOne': '1 niveau',
    'detail.levelMany': '{n} niveaux',
    'detail.hint': "Les tâches plus profondes sont repliées dans leur parent. L'export PNG/PDF reprend exactement ce qui est affiché.",
    'error.appLoad': "Erreur de chargement de l'application",
    'error.consoleHint': 'Ouvrez la console du navigateur (F12) pour plus de détails.'
  },
  en: {
    'toolbar.newTaskTitle': 'New task',
    'toolbar.newTask': 'New Task',
    'toolbar.linksTitle': 'Show/hide dependency links',
    'toolbar.links': 'Links',
    'toolbar.notesTitle': 'Show/hide notes',
    'toolbar.notes': 'Notes',
    'toolbar.taskListTitle': 'Show/hide task list',
    'toolbar.taskList': 'Task List',
    'toolbar.columnsTitle': 'Choose displayed columns',
    'columns.panelLabel': 'Columns shown',
    'toolbar.tagFilterTitle': 'Filter by tag',
    'tagFilter.panelLabel': 'Filter by tag',
    'tagFilter.empty': 'No tags used on this project.',
    'tagFilter.clear': 'Clear filter',
    'toolbar.searchPlaceholder': 'Search tasks or tags…',
    'toolbar.detailTitle': 'Choose how many levels are shown — a simplified view to export into slides',
    'toolbar.criticalPathTitle': 'Show/hide the critical path',
    'toolbar.criticalPath': 'Critical Path',
    'toolbar.zoomOutTitle': 'Zoom out',
    'toolbar.zoomInTitle': 'Zoom in',
    'toolbar.todayTitle': 'Jump to today',
    'toolbar.today': 'Today',
    'toolbar.exportPngTitle': 'Export the chart (PNG or PDF)',
    'toolbar.refreshTitle': 'Refresh',
    'toolbar.switchProjectTitle': 'Open administration',
    'loading.plan': 'Loading plan…',
    'modal.taskTitle': 'Task',
    'modal.close': 'Close',
    'modal.detailsTitle': 'Task Details',
    'modal.newTitle': 'New Task',
    'modal.editTitle': 'Edit Task',
    'section.general': 'General',
    'section.assignment': 'Assignment',
    'section.links': 'Links',
    'section.notes': 'Notes / description',
    'section.custom': 'Custom fields',
    'action.delete': 'Delete',
    'action.cancel': 'Cancel',
    'action.save': 'Save',
    'admin.eyebrow': 'Planner administration',
    'admin.title': 'Administration',
    'admin.desc': 'Manage the active project, user access and shared settings.',
    'admin.back': 'Back to planning',
    'admin.navLabel': 'Administration sections',
    'admin.navProject': 'Project',
    'admin.navUsers': 'Users & access',
    'admin.navTags': 'Tags',
    'admin.navShared': 'Shared settings',
    'admin.openSheet': 'Open sheet',
    'admin.projectId': 'Spreadsheet ID',
    'config.connectTitle': 'Connect to a Google Sheet',
    'config.connectDesc': 'Paste the URL (or ID) of the Google Sheet to use as the data source for this plan. You can switch sheets at any time via the settings button in the toolbar.',
    'config.sheetUrlPlaceholder': 'https://docs.google.com/spreadsheets/d/…',
    'config.connect': 'Connect',
    'config.connecting': 'Connecting…',
    'config.connectedTo': 'Connected to "{name}".',
    'config.loadPlanBtn': 'Load Plan',
    'config.createSampleBtn': 'Create sample here',
    'config.confirmReplaceSheet': 'A "Tasks" sheet already exists in this Google Sheet. Replace it with the sample data?',
    'install.or': 'or',
    'install.title': 'Planner workbook',
    'install.desc': "Don't have a sheet yet? Create one automatically, pre-filled with a sample plan.",
    'install.run': 'Create a workbook for me',
    'install.done': 'Workbook created — loading the plan...',
    'install.alreadyDone': 'A workbook is already configured — loading the plan...',
    'members.title': 'Users and access',
    'members.desc': 'Assign a profile to each person authorized to use this planning.',
    'members.email': 'Email address',
    'members.emailPlaceholder': 'person@example.com',
    'members.profile': 'Profile',
    'members.add': 'Add user',
    'members.user': 'User',
    'members.actions': 'Actions',
    'members.current': 'You',
    'members.empty': 'No managed users yet.',
    'members.openMode': 'Legacy open access: anyone with access to the web app can currently administer the planning. Adding the first user creates the controlled list and keeps you as an administrator.',
    'members.roleAdmin': 'Administrator',
    'members.roleEditor': 'Editor',
    'members.roleViewer': 'Viewer',
    'members.roleAdminDesc': 'Planning, users and settings.',
    'members.roleEditorDesc': 'Can update tasks and dependencies.',
    'members.roleViewerDesc': 'Read, filter and export only.',
    'members.confirmDelete': 'Remove access for {email}?',
    'members.saved': 'Access for {email} saved.',
    'members.deleted': 'Access for {email} removed.',
    'members.selfRoleChanged': 'Your profile changed. Returning to the planning.',
    'tags.title': 'Tags',
    'tags.desc': 'Give tags a color so they stand out as labels in the plan.',
    'tags.name': 'Name',
    'tags.namePlaceholder': 'urgent',
    'tags.color': 'Color',
    'tags.add': 'Add tag',
    'tags.empty': 'No tags yet.',
    'tags.confirmDelete': 'Delete tag "{name}"? It stays on the tasks that use it, just without a color.',
    'tags.saved': 'Tag "{name}" saved.',
    'tags.deleted': 'Tag "{name}" deleted.',
    'sharedConfig.title': 'Shared settings',
    'sharedConfig.desc': 'Script properties for this Apps Script project (referentiel spreadsheet, alert e-mail...). Affects this deployment for everyone — same idea as the settings screen in rag/backlog.',
    'sharedConfig.save': 'Save settings',
    'sharedConfig.savedMsg': 'Settings saved.',
    'sharedConfig.discover': 'Discover shared config',
    'sharedConfig.discoverNone': 'No shared config found — install rag from its own settings first.',
    'sharedConfig.discoverApplied': 'Shared config applied to the field above — check, then save.',
    'export.title': 'Export the chart',
    'export.from': 'From',
    'export.to': 'To',
    'export.format': 'Format',
    'export.formatPng': 'PNG image',
    'export.formatPdf': 'PDF document',
    'export.detail': 'Meeting view',
    'export.detailCurrent': 'Current view',
    'export.detailExecutive': 'Executive view — 1 level',
    'export.detailSummary': 'Summary view — {n} levels',
    'export.detailAll': 'Detailed view — all levels',
    'export.detailHint': 'Executive and summary views temporarily collapse lower-level tasks. The working view is restored after capture.',
    'export.hint': 'Captures this date range at full width/height, regardless of the current zoom or scroll position.',
    'export.export': 'Export',
    'field.name': 'Name *',
    'field.startDate': 'Start Date *',
    'field.endDate': 'End Date *',
    'field.duration': 'Duration (days)',
    'field.locked': 'Locked',
    'field.lockedCheckbox': 'Never move this task automatically (manual dates only)',
    'field.progress': 'Progress (%)',
    'field.resource': 'Resource',
    'field.tags': 'Tags',
    'field.tagsPlaceholder': 'New tag...',
    'field.color': 'Color',
    'field.dependencies': 'Dependencies (predecessor tasks)',
    'field.parentTask': 'Parent Task',
    'field.parentNone': '— None —',
    'hint.summaryFieldsDisabled': "Computed from this task's own sub-tasks",
    'hint.summaryTask': "This task has sub-tasks: its dates and progress are computed automatically and can't be edited directly.",
    'hint.conflict': "Conflict: a dependency now ends after this task's locked start date. Update the dependency, or edit/unlock this task manually.",
    'hint.noOtherTasks': 'No other tasks',
    'hint.summaryDependencies': "This task has sub-tasks: its schedule is derived from them, so it can't depend on another task directly. Link the dependency to the relevant sub-task(s) instead.",
    'hint.parentTask': "Makes this a sub-task (or leave empty for a top-level task/phase): the selected parent's dates/progress will then be computed from its children.",
    'hint.tags': 'Check one or more existing tags in the list, or type a new name below to create a tag.',
    'color.custom': 'Custom color',
    'gantt.colId': 'ID',
    'gantt.colTask': 'Task',
    'gantt.colResource': 'Resource',
    'gantt.colTags': 'Tags',
    'gantt.colActions': 'Actions',
    'section.actions': 'Linked actions ({n})',
    'toolbar.versionsTitle': 'Frozen planning versions and drift',
    'versions.title': 'Planning versions',
    'versions.freezeHint': 'Freezing saves the dates and progress of every task in the workbook\'s "Versions" tab. Then compare the planning with a version to measure drift.',
    'versions.namePlaceholder': 'Version name (e.g. Steering baseline)',
    'versions.notePlaceholder': 'Note (optional)',
    'versions.freeze': 'Freeze now',
    'versions.none': 'No frozen version yet.',
    'versions.compare': 'Compare',
    'versions.comparing': 'Compared',
    'versions.meta': '{id} · {date} · {by} · {count} tasks',
    'versions.frozen': 'Version {name} frozen ({count} tasks).',
    'versions.loadError': 'Could not read versions: ',
    'drift.colDrift': 'Drift',
    'drift.summary': 'Compared with "{name}": project end {shift} ({from} → {to}) · {slipped} task(s) late · {added} added · {removed} removed',
    'drift.details': 'Details',
    'drift.stop': 'Stop comparing',
    'drift.title': 'Drift from "{name}"',
    'drift.days': '{n} d',
    'drift.new': 'new',
    'drift.newTitle': 'Task not in the version',
    'drift.shiftTitle': 'Version: {start} → {end}',
    'drift.slippedHeader': 'Tasks finishing later',
    'drift.noSlip': 'No task finishes later than in the version.',
    'drift.removedHeader': 'Tasks removed since the version',
    'drift.actions': '{late} late action(s), {blocked} blocked',
    'drift.noActions': 'no late or blocked linked action',
    'actions.badgeTitle': '{open} open · {late} late · {blocked} blocked · {done} done',
    'actions.title': 'Linked actions: {task}',
    'actions.none': 'No action linked to this task. Link one from the backlog action form ("Planning task" field).',
    'actions.late': 'Late',
    'actions.blocked': 'Blocked',
    'actions.done': 'Done',
    'actions.loadError': 'Backlog actions unreadable: ',
    'gantt.colStart': 'Start',
    'gantt.colDays': 'Days',
    'gantt.quickAddTitle': 'Add a task/sub-task here',
    'gantt.today': 'Today',
    'gantt.todayTitlePrefix': 'Today: ',
    'gantt.weekFormat': 'Week #%W',
    'gantt.quarterFormat': 'Q{q} {yyyy}',
    'toast.endBeforeStart': 'The end date must be on or after the start date.',
    'toast.createFailed': 'Create failed: ',
    'toast.updateFailed': 'Update failed: ',
    'toast.deleteFailed': 'Delete failed: ',
    'toast.deleteConfirmMulti': 'Permanently delete this task AND its {n} sub-task(s)? Dependencies pointing to any of them will also be cleaned up.',
    'toast.deleteConfirmSingle': 'Permanently delete this task? Dependencies pointing to it will also be cleaned up.',
    'toast.invalidDateRange': 'Please choose a valid date range (To must be on or after From).',
    'toast.generatingImage': 'Generating image…',
    'toast.html2canvasMissing': 'Could not export: the html2canvas library failed to load.',
    'toast.jspdfMissing': 'Could not export to PDF: the jsPDF library failed to load.',
    'toast.generatingPdf': 'Generating PDF…',
    'toast.pdfExported': 'PDF exported.',
    'toast.exportFailed': 'Export failed: ',
    'toast.imageExported': 'Image exported.',
    'toast.missingDates': 'Missing/invalid start or end date, not shown on the timeline: ',
    'toast.saveFailed': 'Save failed: ',
    'toast.dependencyCreateFailed': 'Could not create dependency: ',
    'toast.dependencyRemoveFailed': 'Could not remove dependency: ',
    'toast.reorderFailed': 'Could not reorder tasks: ',
    'toast.criticalPathFailed': 'Could not compute the critical path: ',
    'toast.loadError': 'Load error: ',
    'status.saving': 'Saving…',
    'status.saved': 'Saved',
    'status.ready': 'Ready',
    'status.saveFailed': 'Save failed',
    'common.loading': 'Loading…',
    'common.saving': 'Saving…',
    'common.error': 'Error: ',
    'common.unknownError': 'Unknown error.',
    'detail.panelLabel': 'Levels shown',
    'detail.all': 'All levels',
    'detail.allShort': 'All',
    'detail.levelOne': '1 level',
    'detail.levelMany': '{n} levels',
    'detail.hint': 'Deeper tasks are collapsed into their parent. The PNG/PDF export captures exactly what is displayed.',
    'error.appLoad': 'Error loading the application',
    'error.consoleHint': 'Open the browser console (F12) for more details.'
  }
};

var currentLang = localStorage.getItem(LANG_STORAGE_KEY) || (navigator.language && navigator.language.indexOf('fr') === 0 ? 'fr' : 'en');

function t(key, vars) {
  var str = (STRINGS[currentLang] && STRINGS[currentLang][key]) || STRINGS.en[key] || key;
  if (vars) {
    Object.keys(vars).forEach(function (k) { str = str.replace('{' + k + '}', vars[k]); });
  }
  return str;
}

function applyTranslations() {
  document.querySelectorAll('[data-i18n]').forEach(function (el) { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(function (el) { el.placeholder = t(el.dataset.i18nPlaceholder); });
  document.querySelectorAll('[data-i18n-title]').forEach(function (el) { el.title = t(el.dataset.i18nTitle); });
  document.querySelectorAll('[data-i18n-aria]').forEach(function (el) { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
  document.querySelectorAll('.lang-btn').forEach(function (btn) { btn.classList.toggle('active', btn.dataset.lang === currentLang); });
  document.documentElement.lang = currentLang;
  var adminPage = document.getElementById('adminPage');
  if (adminPage && !adminPage.hidden) {
    renderAdminProjectSummary_();
    renderMembersTable_();
    renderTagsTable_();
    var banner = document.getElementById('accessModeBanner');
    if (banner && !banner.hidden) banner.textContent = t('members.openMode');
  }
}

/**
 * Construit gantt.config.columns — factorisé hors de initGantt_ pour être
 * ré-appelable depuis applyColumnVisibility_ (panneau "Columns") : DHTMLX a
 * besoin d'un nouveau tableau pour ajouter/retirer une colonne (contrairement
 * à applyGanttColumnLabels_, qui ne fait que changer des libellés en place
 * sur des colonnes déjà présentes).
 */
function buildGanttColumns_() {
  // La colonne arbre (tree:true — indentation + triangles natifs d'expand/
  // collapse, dont dépendent collapsedTasks_/onTaskClosed/onTaskOpened) doit
  // toujours vivre quelque part, même si "Task" est masquée via le panneau
  // "Columns" : sans ELLE, la hiérarchie n'est plus ni visible ni repliable.
  // On la porte donc dynamiquement par la première colonne encore visible
  // dans cet ordre de priorité, plutôt que de la coder en dur sur "text".
  var treeColumnName = ['text', 'id', 'resource', 'start_date', 'duration']
    .filter(function (name) { return !hiddenColumns_[name]; })[0];

  return [
    // Toutes les colonnes ci-dessous sont individuellement masquables via
    // le panneau "Columns" (voir hiddenColumns_/wireColumnsVisibilityEvents_)
    // — pratique sur un écran étroit sans devoir tout masquer d'un coup
    // (bouton "Task List", qui masque lui tout le panneau de gauche).
    hiddenColumns_.id ? null : { name: 'id', label: t('gantt.colId'), tree: treeColumnName === 'id', align: 'center', width: 46, resize: true },
    hiddenColumns_.text ? null : { name: 'text', label: t('gantt.colTask'), tree: treeColumnName === 'text', width: '*', resize: true },
    // Colonne "+" faite maison (pas la colonne spéciale native `{name:"add"}`
    // de DHTMLX : son bouton crée réellement une tâche côté client — nom par
    // défaut "New task" — sans passer de façon fiable par onBeforeTaskAdd,
    // donc impossible à intercepter proprement pour ouvrir notre modale à la
    // place). Le clic est câblé une fois pour toutes dans wireQuickAddButton_.
    // Masquée en mode lecture seule (voir isReadOnly_) — jamais via "Columns".
    // Pas de suppression ici : elle ne se fait que depuis la modale d'édition.
    isReadOnly_ ? null : { name: 'quickAdd', label: '', width: 44, template: function (task) {
        return '<span class="quick-add-btn" data-task-id="' + attr_(task.id) + '" title="' + attr_(t('gantt.quickAddTitle')) + '">+</span>';
      } },
    // Actions de backlog reliées (D-026) : colonne présente seulement quand
    // au moins une tâche du planning en a, pour ne rien ajouter sinon.
    hiddenColumns_.actions || !hasTaskActions_() ? null : { name: 'actions', label: t('gantt.colActions'), width: 64, align: 'center', resize: true,
      template: taskActionsBadge_ },
    // Écart avec la version comparée : présent seulement pendant une comparaison.
    hiddenColumns_.drift || !activeDrift_ ? null : { name: 'drift', label: t('drift.colDrift'), width: 64, align: 'center', resize: true,
      template: driftCell_ },
    hiddenColumns_.resource ? null : { name: 'resource', label: t('gantt.colResource'), tree: treeColumnName === 'resource', width: 130, align: 'center', resize: true,
      template: function (task) { return task.resource ? '@' + task.resource : ''; } },
    hiddenColumns_.tags ? null : { name: 'tags', label: t('gantt.colTags'), width: 130, align: 'center', resize: true,
      template: function (task) { return (task.tags || []).map(tagChipHtml_).join(''); } },
    // sort: true active le tri au clic sur l'en-tête — DHTMLX trie les
    // frères et sœurs à chaque niveau de la hiérarchie (sans la casser),
    // c'est un tri d'affichage uniquement : l'ordre des lignes de la
    // feuille (utilisé par reorderTask) ne change pas tant qu'on ne
    // glisse-dépose pas une tâche après avoir trié.
    hiddenColumns_.start_date ? null : { name: 'start_date', label: t('gantt.colStart'), tree: treeColumnName === 'start_date', align: 'center', width: 90, resize: true, sort: true },
    hiddenColumns_.duration ? null : { name: 'duration', label: t('gantt.colDays'), tree: treeColumnName === 'duration', align: 'center', width: 55 }
  ].filter(Boolean);
}

/** Réapplique les libellés des colonnes natives DHTMLX (voir gantt.config.columns dans initGantt_). */
function applyGanttColumnLabels_() {
  if (!gantt.config || !gantt.config.columns) return;
  var labelKeys = { id: 'gantt.colId', text: 'gantt.colTask', actions: 'gantt.colActions', drift: 'drift.colDrift', resource: 'gantt.colResource', tags: 'gantt.colTags', start_date: 'gantt.colStart', duration: 'gantt.colDays' };
  gantt.config.columns.forEach(function (col) {
    if (labelKeys[col.name]) col.label = t(labelKeys[col.name]);
  });
}

function setLang(lang) {
  currentLang = lang;
  localStorage.setItem(LANG_STORAGE_KEY, lang);
  applyTranslations();
  if (ganttInitialized_) {
    updateDetailLevelButtonState_(); // libellé dynamique (niveau actif), hors de portée de applyTranslations
    applyGanttColumnLabels_();
    applyZoom_(); // les échelles "week"/"month" embarquent des libellés (voir gantt.weekFormat)
    // gantt.render() (plutôt qu'une reconstruction complète via
    // renderGanttFromState_, qui perdrait le zoom/défilement courant)
    // suffit : le marqueur "Today" et les boutons "+" (quickAdd) sont
    // tous deux régénérés par des templates qui appellent t() à chaque
    // rendu plutôt qu'une fois pour toutes.
    gantt.render();
  }
}

function wireLangSwitch() {
  document.querySelectorAll('.lang-btn').forEach(function (btn) {
    btn.addEventListener('click', function () { setLang(btn.dataset.lang); });
  });
}

// ----------------------------------------------------------------------
// État global
// ----------------------------------------------------------------------
var SESSION_CACHE_PREFIX = 'ganttPlannerCache_v1';
var SESSION_CACHE_MAX_AGE_MS = 5 * 60 * 1000; // 5 minutes

var currentSchema = null;
var currentResourcesList = []; // liste de référence lue depuis l'onglet "Resources" (facultatif)
var currentTagsList_ = []; // registre nom -> couleur lu depuis l'onglet "Tags" (facultatif), voir tagColor_
var currentTasksById = {}; // id -> tâche (source de vérité côté client)
var currentProjectInfo = null; // projet actif (= la Google Sheet source courante)

// Accès courant : admin et editor peuvent modifier le Gantt, viewer reste
// en lecture seule. Seul admin voit la page d'administration. Ces drapeaux
// pilotent l'UI ; les mêmes règles sont réappliquées par le serveur sur
// chaque endpoint de mutation.
var isReadOnly_ = false;
var canAdminister_ = true;
var currentUserRole_ = 'admin';
var currentUserEmail_ = '';
var currentProjectMembers_ = [];

var searchQuery = ''; // recherche par nom de tâche OU par tag (minuscules) — voir onBeforeTaskDisplay
var activeTagFilter_ = {}; // nom de tag (minuscules) -> true si coché dans le panneau "Filtrer par tag" (voir onBeforeTaskDisplay) ; vide = pas de filtre
var linksVisible = true; // affichage des flèches de dépendances (bouton "Links")
var notesVisible = false; // affichage du texte de la colonne "Notes" sur les barres (bouton "Notes")
var gridVisible = true; // affichage du panneau de gauche (Task/Resource/Start/Days, bouton "Task List")
var criticalPathVisible = false; // affichage du chemin critique (bouton "Chemin critique")
var criticalTaskIds_ = {}; // ids en surbrillance quand criticalPathVisible — recalculé côté serveur à chaque activation, jamais mis en cache côté client
var criticalLinkKeys_ = {}; // clés "sourceId|targetId" des dépendances du chemin critique, même origine que criticalTaskIds_

// true pendant un gantt.parse() programmatique (voir renderGanttFromState_) :
// les événements onAfterTaskMove/onAfterTaskDrag déclenchés pendant cette
// fenêtre sont des effets de bord du rendu, pas des actions de
// l'utilisateur, et doivent être ignorés pour éviter qu'un rendu en
// déclenche un autre en cascade (voir handleTaskReorder_).
var isRebuildingGantt_ = false;

// taskId -> true si la tâche (sommaire, ayant des enfants) est repliée sur
// le planning — piloté par le clic natif sur le triangle DHTMLX. Persiste
// entre les reconstructions (renderGanttFromState_ appelle gantt.parse() à
// chaque changement, qui sans ça réafficherait tout en déplié).
var collapsedTasks_ = {};

// Niveau de détail uniforme choisi dans le panneau "Détail" (voir
// applyDetailLevel_) : 1 = ne montrer que les tâches de premier niveau
// (les "phases"), 2 = elles + leurs enfants directs, etc. ; 0 = tous les
// niveaux dépliés ; null = "personnalisé", c'est-à-dire que l'utilisateur
// a replié/déplié des tâches une à une (triangles natifs) et qu'aucun
// niveau uniforme ne décrit plus l'affichage — dans ce cas
// syncDetailLevelToCollapsedState_ ne touche plus à collapsedTasks_.
var currentDetailLevel_ = null;

// true le temps qu'applyDetailLevel_ pilote gantt.open/close : les
// événements onTaskOpened/onTaskClosed qui en découlent ne sont pas des
// clics de l'utilisateur et ne doivent donc pas faire retomber
// currentDetailLevel_ sur "personnalisé" (voir rememberTaskCollapse_).
var isApplyingDetailLevel_ = false;

// nom de colonne DHTMLX (resource/start_date/duration) -> true si masquée
// via le panneau "Columns" (voir buildGanttColumns_/wireColumnsVisibilityEvents_).
// Préférence d'affichage, pas une donnée de projet : contrairement à
// collapsedTasks_/currentDetailLevel_, volontairement PAS remise à zéro
// dans onProjectReady_ — un changement de projet ne doit pas réafficher
// des colonnes qu'on venait de masquer.
var hiddenColumns_ = {};

// ----------------------------------------------------------------------
// Icônes (Feather Icons, MIT — https://feathericons.com), embarquées en
// SVG inline plutôt que chargées depuis un CDN d'icônes ou une police
// d'icônes : rendu monochrome cohérent partout (contrairement aux emoji,
// dont l'apparence varie selon l'OS/la police), pas de dépendance réseau
// supplémentaire ni de risque de chargement (cf. les déboires avec des
// librairies tierces plus haut dans ce projet).
// ----------------------------------------------------------------------
var ICON_PATHS = {
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line>',
  plus: '<line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line>',
  minus: '<line x1="5" y1="12" x2="19" y2="12"></line>',
  eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle>',
  folder: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path>',
  target: '<circle cx="12" cy="12" r="10"></circle><circle cx="12" cy="12" r="6"></circle><circle cx="12" cy="12" r="2"></circle>',
  refreshCw: '<polyline points="23 4 23 10 17 10"></polyline><polyline points="1 20 1 14 7 14"></polyline><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>',
  settings: '<circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>',
  link2: '<path d="M15 7h3a5 5 0 0 1 5 5 5 5 0 0 1-5 5h-3m-6 0H6a5 5 0 0 1-5-5 5 5 0 0 1 5-5h3"></path><line x1="8" y1="12" x2="16" y2="12"></line>',
  checkCircle: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline>',
  trash2: '<polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line>',
  save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path><polyline points="17 21 17 13 7 13 7 21"></polyline><polyline points="7 3 7 8 15 8"></polyline>',
  x: '<line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line>',
  alertTriangle: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line>',
  check: '<polyline points="20 6 9 17 4 12"></polyline>',
  clock: '<circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline>',
  fileText: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline>',
  search: '<circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line>',
  sidebar: '<rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="9" y1="3" x2="9" y2="21"></line>',
  columns: '<rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="9" y1="3" x2="9" y2="21"></line><line x1="15" y1="3" x2="15" y2="21"></line>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line>',
  flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"></path><line x1="4" y1="22" x2="4" y2="15"></line>',
  chevronsDown: '<polyline points="7 13 12 18 17 13"></polyline><polyline points="7 6 12 11 17 6"></polyline>',
  arrowLeft: '<line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline>',
  users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path>',
  tag: '<path d="M20.59 13.41L11 3.83A2 2 0 0 0 9.59 3.24H4a1 1 0 0 0-1 1v5.59a2 2 0 0 0 .59 1.41l9.58 9.59a2 2 0 0 0 2.82 0l4.6-4.6a2 2 0 0 0 0-2.82z"></path><line x1="7" y1="7.5" x2="7.01" y2="7.5"></line>'
};

/** Construit le balisage SVG d'une icône (voir ICON_PATHS). */
function iconSvg_(name) {
  var inner = ICON_PATHS[name];
  if (!inner) return '';
  return '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
         'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + '</svg>';
}

/** Injecte les icônes dans tous les emplacements statiques `data-icon="nom"` d'Index.html. */
function applyStaticIcons_() {
  document.querySelectorAll('[data-icon]').forEach(function (el) {
    el.insertAdjacentHTML('afterbegin', iconSvg_(el.dataset.icon));
  });
}

// ----------------------------------------------------------------------
// Initialisation
// ----------------------------------------------------------------------
document.addEventListener('DOMContentLoaded', function () {
  // Toute erreur ici (ex: une librairie externe qui n'a pas pu se charger)
  // est affichée explicitement au lieu de laisser l'écran de chargement
  // tourner indéfiniment sans explication.
  try {
    applyTranslations();
    wireLangSwitch();
    applyStaticIcons_();
    wireModalEvents_();
    wireConfigEvents_();
    wireEscapeKey_();
    // initGantt_/wireToolbarEvents_ sont différés jusqu'à ce qu'on connaisse
    // le statut administrateur de l'utilisateur courant (voir isReadOnly_
    // et bootstrapProject_), pour construire directement la bonne interface
    // (colonnes/mode lecture seule) sans avoir à la corriger après coup.
    bootstrapProject_();
  } catch (e) {
    reportFatalError_(e);
  }
});

/** Affiche une erreur bloquante de façon visible, à la place de l'écran de chargement. */
function reportFatalError_(e) {
  if (window.console) console.error(e);
  var overlay = document.getElementById('loadingOverlay');
  overlay.classList.add('visible');
  overlay.innerHTML =
    '<div style="max-width:420px;text-align:center;padding:0 20px;">' +
      '<strong>' + iconSvg_('alertTriangle') + ' ' + escapeHtml_(t('error.appLoad')) + '</strong><br><br>' +
      escapeHtml_(e && e.message ? e.message : String(e)) +
      '<br><br><span style="font-size:12px;">' + escapeHtml_(t('error.consoleHint')) + '</span>' +
    '</div>';
}

/**
 * Configure et initialise DHTMLX Gantt. Dépendances (glisser depuis le
 * bord d'une barre), réordonnancement par glisser-déposer au sein d'un
 * même parent, jalons et hiérarchie repliable (à profondeur libre — une
 * "phase" n'est qu'une tâche sans parent, comme dans MS Project) sont
 * tous natifs — voir setupGanttEvents_ pour la persistance vers le serveur.
 */
function initGantt_() {
  if (typeof gantt === 'undefined') {
    throw new Error('The DHTMLX Gantt library failed to load (network issue or script blocker?).');
  }

  gantt.config.date_format = '%Y-%m-%d';
  gantt.config.row_height = 32;
  gantt.config.scale_height = 50;
  gantt.config.drag_links = true;       // créer une dépendance en glissant depuis le bord d'une barre
  gantt.config.order_branch = true;     // réordonner les tâches par glisser-déposer
  gantt.config.order_branch_free = false; // ...mais seulement au sein de la même phase (étape 1)
  gantt.config.details_on_dblclick = false; // désactive le déclencheur "double-clic" de la lightbox native...
  gantt.showLightbox = function () {}; // ...et on désactive la méthode elle-même par sécurité (d'autres
                                        // chemins internes à DHTMLX peuvent l'invoquer sans respecter ce
                                        // réglage). On utilise exclusivement notre propre modale (openTaskModal_)
                                        // partout, y compris pour la création (voir wireQuickAddButton_).
  gantt.config.show_progress = true;
  gantt.config.show_grid = gridVisible; // panneau de gauche (Task/Resource/Start/Days), voir toggleGridVisible_
  gantt.config.readonly = isReadOnly_; // désactive nativement glisser-déposer/lightbox/add-delete (voir isReadOnly_)

  gantt.config.columns = buildGanttColumns_();

  // Comme MS Project : le libellé (nom, + note si affichée — voir bouton
  // "Notes") reste centré dans la barre s'il y tient, sinon il est basculé
  // à droite de la barre plutôt que d'être coupé/débordant en silence
  // (utile pour les tâches courtes/jalons à fort zoom). Un seul des deux
  // templates doit rendre le texte à la fois.
  gantt.templates.task_text = function (start, end, task) {
    var label = buildTaskLabel_(task);
    return taskLabelFitsInsideBar_(start, end, label) ? label : '';
  };
  gantt.templates.rightside_text = function (start, end, task) {
    var label = buildTaskLabel_(task);
    return taskLabelFitsInsideBar_(start, end, label) ? '' : label;
  };
  // Contour pointillé rouge sur une tâche verrouillée en conflit (voir
  // computeLockConflicts_ côté serveur, task.conflict côté client, et le
  // ⚠️ ajouté dans le libellé par buildTaskLabel_) ; contour plein orangé
  // sur les tâches du chemin critique quand le bouton est activé (voir
  // toggleCriticalPathVisible_) — les deux peuvent coexister, le CSS donne
  // la priorité visuelle au conflit (plus urgent).
  gantt.templates.task_class = function (start, end, task) {
    var classes = [];
    if (task.conflict) classes.push('gantt-conflict');
    if (criticalPathVisible && criticalTaskIds_[task.id]) classes.push('gantt-critical');
    return classes.join(' ');
  };
  // Même principe pour les flèches de dépendance qui composent le chemin
  // critique (voir criticalLinkKeys_, alimenté par getCriticalPath).
  gantt.templates.link_class = function (link) {
    return criticalPathVisible && criticalLinkKeys_[link.source + '|' + link.target] ? 'gantt-critical-link' : '';
  };

  // Unité "quarter" (trimestre) : pas native à DHTMLX (day/week/month/year
  // seulement) — on l'enregistre nous-mêmes pour que l'échelle s'aligne sur
  // de vrais trimestres calendaires (janv-mars, avril-juin...) plutôt que
  // sur des blocs de 3 mois calés sur le début de la vue affichée.
  gantt.date.quarter_start = function (date) {
    var month = date.getMonth() - (date.getMonth() % 3);
    return new Date(date.getFullYear(), month, 1);
  };
  gantt.date.add_quarter = function (date, inc) {
    return gantt.date.add(date, inc * 3, 'month');
  };

  // Unité "quarter" (trimestre) : pas native à DHTMLX (day/week/month/year
  // seulement) — on l'enregistre nous-mêmes pour que l'échelle s'aligne sur
  // de vrais trimestres calendaires (janv-mars, avril-juin...) plutôt que
  // sur des blocs de 3 mois calés sur le début de la vue affichée.
  gantt.date.quarter_start = function (date) {
    var month = date.getMonth() - (date.getMonth() % 3);
    return new Date(date.getFullYear(), month, 1);
  };
  gantt.date.add_quarter = function (date, inc) {
    return gantt.date.add(date, inc * 3, 'month');
  };

  applyZoom_();
  setupGanttEvents_();

  gantt.init('timeline');
  gantt.attachEvent('onGanttRender', drawBaselines_);
  gantt.attachEvent('onDataRender', drawBaselines_);
  gantt.attachEvent('onGanttRender', refreshTodayMarker_); // reste aligné après un zoom/rendu
  wireGanttNavigation_();
  wireQuickAddButton_();
  refreshTodayMarker_();
  ganttInitialized_ = true; // à partir d'ici, setLang() peut retraduire les colonnes/le marqueur "Today"
}

/**
 * Câble le bouton "+" fait maison (colonne "quickAdd", voir
 * gantt.config.columns) sur un seul écouteur délégué à `#timeline` — plus
 * fiable qu'un écouteur posé sur `.gantt_grid` ou par ligne : DHTMLX recrée
 * le DOM des lignes à chaque rendu (zoom, filtre, création/suppression...),
 * et peut même recréer `.gantt_grid` lui-même si on masque puis réaffiche
 * le panneau de gauche (bouton "Task List") ; `#timeline` seul est garanti
 * stable, posé une fois dans Index.html et jamais recréé par la librairie.
 */
function wireQuickAddButton_() {
  var timeline = document.getElementById('timeline');
  if (!timeline) return;

  timeline.addEventListener('click', function (e) {
    var badge = e.target.closest('.task-actions-badge');
    if (badge) {
      e.stopPropagation();
      openTaskActions_(badge.dataset.taskId);
      return;
    }
    var btn = e.target.closest('.quick-add-btn');
    if (!btn) return;
    e.stopPropagation();

    var clickedId = btn.dataset.taskId;
    openTaskModal_(null, currentTasksById[clickedId] ? { parent: clickedId } : {});
  });
}

/**
 * Trait vertical marquant la date du jour sur le planning. Recréé à la main
 * (au lieu du plugin natif "marker") : la version 10 de DHTMLX Gantt en a
 * retiré le JS de son édition gratuite MIT/Community, alors que le
 * redimensionnement de colonnes (voir gantt.config.columns plus haut) n'est
 * lui disponible qu'à partir de cette même version 10 — il fallait choisir.
 * Le CSS du plugin (classes gantt_marker / gantt_marker_area) est en
 * revanche toujours livré avec la lib, donc réutilisé tel quel ici.
 * Rappelé via l'event onGanttRender (zoom, reconstruction du planning) et
 * au clic sur "Today", pour rester à jour même si la page reste ouverte
 * au-delà de minuit.
 */
function refreshTodayMarker_() {
  if (!gantt.$task_data) return;

  var area = gantt.$task_data.querySelector('.gantt_marker_area');
  if (!area) {
    area = document.createElement('div');
    area.className = 'gantt_marker_area';
    gantt.$task_data.appendChild(area);
  }

  var marker = area.querySelector('.today-marker');
  if (!marker) {
    marker = document.createElement('div');
    marker.className = 'gantt_marker today-marker';
    area.appendChild(marker);
  }
  marker.innerHTML = '<div class="gantt_marker_content">' + escapeHtml_(t('gantt.today')) + '</div>';

  var today = new Date();
  var startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  marker.title = t('gantt.todayTitlePrefix') + toIsoDate_(today);
  marker.style.left = gantt.posFromDate(startOfDay) + 'px';
  marker.style.height = Math.max(gantt.getRowTop(gantt.getVisibleTaskCount()), 0) + 'px';
}

/**
 * Navigation façon "carte" sur le planning, comme l'ancienne vis-timeline
 * (Ctrl/Cmd + molette = zoom, molette seule = défilement natif,
 * cliquer-glisser = déplacement) : DHTMLX Gantt ne fournit nativement que
 * des boutons de zoom et des barres de défilement.
 */
function wireGanttNavigation_() {
  var chartEl = document.querySelector('#timeline .gantt_task');
  if (!chartEl) return;

  var lastWheelZoom = 0;
  chartEl.addEventListener('wheel', function (e) {
    if (e.target.closest('.gantt_hor_scroll, .gantt_ver_scroll')) return;
    // Molette seule : défilement natif (géré par le navigateur/DHTMLX).
    // Ctrl/Cmd + molette (aussi ce que le navigateur signale pour un
    // pincement sur trackpad) : zoom, comme les cartes ou éditeurs de code.
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    var now = Date.now();
    if (now - lastWheelZoom < 220) return; // un "cran" de molette = un niveau de zoom
    lastWheelZoom = now;
    changeZoom_(e.deltaY > 0 ? 1 : -1);
  }, { passive: false });

  var panState = null;
  chartEl.addEventListener('mousedown', function (e) {
    if (e.button !== 0) return;
    if (e.target.closest('.gantt_task_line, .gantt_link_arrow, .gantt_hor_scroll, .gantt_ver_scroll')) return;
    var scroll = gantt.getScrollState();
    panState = { x: e.clientX, y: e.clientY, scrollX: scroll.x, scrollY: scroll.y };
    chartEl.classList.add('gantt-panning');
    e.preventDefault();
  });

  document.addEventListener('mousemove', function (e) {
    if (!panState) return;
    gantt.scrollTo(panState.scrollX + (panState.x - e.clientX), panState.scrollY + (panState.y - e.clientY));
  });

  document.addEventListener('mouseup', function () {
    if (!panState) return;
    panState = null;
    chartEl.classList.remove('gantt-panning');
  });
}

/**
 * Câble les événements DHTMLX vers nos actions serveur. La plupart des
 * interactions (glisser une barre, créer un lien, réordonner) sont déjà
 * appliquées visuellement par DHTMLX lui-même avant que notre handler ne
 * s'exécute : notre rôle est uniquement de persister (et, en cas
 * d'échec, de défaire ce que l'utilisateur vient de faire).
 */
function setupGanttEvents_() {
  gantt.attachEvent('onBeforeTaskDrag', function (id, mode) {
    // Une tâche verrouillée ne bouge jamais par glisser-déposer (move/
    // resize) — seule une édition manuelle du formulaire peut changer sa
    // date (voir cascadeSchedule_ côté serveur, qui applique la même
    // règle pour la cascade automatique). L'avancement (mode "progress")
    // reste libre : le verrouillage protège la date, pas le % complété.
    if (mode === 'progress') return true;
    var task = currentTasksById[id];
    return !(task && task.locked);
  });

  gantt.attachEvent('onAfterTaskDrag', function (id, mode) {
    // isRebuildingGantt_ : ignore tout événement déclenché par notre propre
    // gantt.parse() (voir renderGanttFromState_), pas par une action réelle
    // de l'utilisateur — sinon un rendu programmatique peut en cascader
    // d'autres et inonder le serveur d'appels concurrents (voir
    // handleTaskReorder_ pour le même souci côté réordonnancement).
    if (isRebuildingGantt_ || taskHasChildren_(id)) return; // tâche sommaire : dates dérivées, non déplaçable directement
    handleTaskDrag_(id, mode);
  });

  gantt.attachEvent('onBeforeTaskMove', function (id, parent) {
    if (taskHasChildren_(id)) return false;
    var task = currentTasksById[id];
    if (!task) return true;
    return parent === resolveGanttParentId_(task);
  });

  gantt.attachEvent('onAfterTaskMove', function (id) {
    if (isRebuildingGantt_) return;
    handleTaskReorder_(id);
  });

  gantt.attachEvent('onBeforeTaskAdd', function () { return false; }); // création via notre bouton "+" (voir wireQuickAddButton_) uniquement
  gantt.attachEvent('onBeforeTaskDelete', function () { return false; }); // suppression via notre modale uniquement

  gantt.attachEvent('onTaskDblClick', function (id) {
    var task = currentTasksById[id];
    if (task) openTaskModal_(task);
    return false; // empêche la lightbox native de s'ouvrir aussi
  });

  gantt.attachEvent('onAfterLinkAdd', function (id, link) {
    if (!currentTasksById[link.source] || !currentTasksById[link.target]) return;
    createDependencyOptimistic_(link.source, link.target, id);
  });

  gantt.attachEvent('onAfterLinkDelete', function (id, link) {
    removeDependencyOptimistic_(link.source, link.target);
  });

  gantt.attachEvent('onTaskClosed', function (id) { rememberTaskCollapse_(id, true); });
  gantt.attachEvent('onTaskOpened', function (id) { rememberTaskCollapse_(id, false); });

  gantt.attachEvent('onBeforeTaskDisplay', function (id, task) {
    var t = currentTasksById[id];
    // Une tâche sommaire reste toujours visible (pour que ses enfants
    // restent atteignables), même si son propre nom/ses tags ne
    // correspondent ni à la recherche ni au filtre — seules les tâches
    // "feuilles" sont filtrées.
    if (taskHasChildren_(id)) return true;
    if (!t) return false;
    if (searchQuery) {
      var matchesSearch = t.name.toLowerCase().indexOf(searchQuery) !== -1 ||
        (t.tags || []).some(function (tag) { return tag.toLowerCase().indexOf(searchQuery) !== -1; });
      if (!matchesSearch) return false;
    }
    return taskMatchesTagFilter_(t);
  });
}

/** Vrai si au moins une tâche a `id` comme parent (voir colonne "Parent") — une tâche sommaire dont les dates sont dérivées. */
function taskHasChildren_(id) {
  return Object.keys(currentTasksById).some(function (k) { return currentTasksById[k].parent === id; });
}

/**
 * Profondeur d'une tâche dans la hiérarchie : 0 pour une tâche de premier
 * niveau (une "phase"), 1 pour ses enfants directs, etc. Même remontée —
 * et même garde-fou anti-cycle — que rootAncestorId_ (gantt-adapter.js),
 * qui s'arrête lui à la racine au lieu de compter les sauts.
 */
function taskDepth_(task) {
  var depth = 0;
  var current = task;
  var visited = {};
  while (current && current.parent && current.parent !== current.id && currentTasksById[current.parent] && !visited[current.id]) {
    visited[current.id] = true;
    current = currentTasksById[current.parent];
    depth++;
  }
  return depth;
}

/** ID du parent DHTMLX actuel d'une tâche : sa tâche parente si elle est valide, sinon la racine (0). */
function resolveGanttParentId_(task) {
  return (task.parent && task.parent !== task.id && currentTasksById[task.parent])
    ? task.parent
    : 0;
}

/**
 * Vrai si candidateId est un descendant (direct ou indirect) de
 * ancestorId — sert à exclure ces tâches de la liste "Parent Task" du
 * formulaire (les proposer créerait un cycle). Même logique que
 * wouldCreateParentCycle_ côté serveur (DataService.gs).
 */
function isDescendantOfTask_(candidateId, ancestorId) {
  var current = currentTasksById[candidateId];
  var visited = {};
  while (current && current.parent) {
    if (current.parent === ancestorId) return true;
    if (visited[current.id]) break;
    visited[current.id] = true;
    current = currentTasksById[current.parent];
  }
  return false;
}

/** IDs de id et de toute sa descendance (sous-tâches, récursivement) — même logique que collectDescendantIds_ (DataService.gs). */
function collectDescendantIdsClient_(id) {
  var childrenOf = {};
  Object.keys(currentTasksById).forEach(function (tid) {
    var p = currentTasksById[tid].parent;
    if (p) {
      if (!childrenOf[p]) childrenOf[p] = [];
      childrenOf[p].push(tid);
    }
  });
  var result = [id];
  var queue = [id];
  while (queue.length) {
    var current = queue.shift();
    (childrenOf[current] || []).forEach(function (cid) { result.push(cid); queue.push(cid); });
  }
  return result;
}

function rememberTaskCollapse_(id, collapsed) {
  collapsedTasks_[id] = collapsed;
  // Un clic sur un triangle natif sort du niveau de détail uniforme choisi
  // dans le panneau "Détail" : l'affichage devient "personnalisé" et ne
  // doit plus être réaligné sur ce niveau au prochain rendu (voir
  // syncDetailLevelToCollapsedState_). Les replis que nous provoquons
  // nous-mêmes — applyDetailLevel_, ou un gantt.parse() de reconstruction —
  // ne comptent évidemment pas comme une action de l'utilisateur.
  if (!isApplyingDetailLevel_ && !isRebuildingGantt_) {
    currentDetailLevel_ = null;
    updateDetailLevelButtonState_();
  }
}

// ----------------------------------------------------------------------
// Glisser-déposer : dates (déplacer/redimensionner/avancement) et
// réordonnancement (au sein d'une même tâche parente, natif via order_branch).
// ----------------------------------------------------------------------
function handleTaskDrag_(id, mode) {
  var task = currentTasksById[id];
  var gt = gantt.getTask(id);
  if (!task || !gt) return;

  if (mode === 'progress') {
    var newProgress = Math.round((gt.progress || 0) * 100);
    persistTaskFieldUpdate_(task, { progress: newProgress });
    return;
  }

  var newStart = toIsoDate_(gt.start_date);
  var newEnd = (task.start === task.end) ? newStart : toIsoDate_(gt.end_date);
  if (newEnd < newStart) newEnd = newStart;

  var prevStart = task.start;
  var prevEnd = task.end;
  task.start = newStart;
  task.end = newEnd;

  setSaveStatus_('saving');
  google.script.run
    .withSuccessHandler(function (res) {
      applyCascadedUpdates_(res && res.cascaded);
      applyConflictUpdates_(res && res.conflicts);
      setSaveStatus_('saved');
    })
    .withFailureHandler(function (err) {
      task.start = prevStart;
      task.end = prevEnd;
      gt.start_date = isoToDateObj_(prevStart);
      gt.end_date = isoToDateObj_(prevEnd);
      gantt.updateTask(id);
      setSaveStatus_('error');
      showToast_(t('toast.saveFailed') + errorMessage_(err), 'error');
    })
    .updateTaskSchedule(id, newStart, newEnd);
}

/** Persiste un changement ponctuel de champ (ex: avancement glissé) via updateTask. */
function persistTaskFieldUpdate_(task, changes) {
  var previous = Object.assign({}, task);
  Object.assign(task, changes);

  // Envoie explicitement parent/locked/tags malgré qu'ils ne changent pas
  // ici : updateTask (côté serveur) les remet à '' / false / [] si absents
  // du payload, ce qui aurait silencieusement dé-parenté, déverrouillé ou
  // détaggé la tâche à chaque glissé d'avancement.
  var payload = {
    id: task.id, name: task.name, start: task.start, end: task.end,
    progress: task.progress, resource: task.resource, color: task.color,
    parent: task.parent, locked: task.locked, tags: task.tags,
    dependencies: task.dependencies, extra: task.extra
  };

  setSaveStatus_('saving');
  google.script.run
    .withSuccessHandler(function (updated) {
      currentTasksById[updated.id] = updated;
      applyCascadedUpdates_(updated.cascaded);
      applyConflictUpdates_(updated.conflicts);
      setSaveStatus_('saved');
    })
    .withFailureHandler(function (err) {
      currentTasksById[previous.id] = previous;
      var gt = gantt.getTask(task.id);
      if (gt) { gt.progress = clampNumber_(previous.progress, 0, 100) / 100; gantt.updateTask(task.id); }
      setSaveStatus_('error');
      showToast_(t('toast.updateFailed') + errorMessage_(err), 'error');
    })
    .updateTask(payload);
}

/**
 * Réordonnancement au sein d'une même phase (ou d'une même tâche parente) :
 * DHTMLX a déjà déplacé la ligne visuellement (order_branch), on retrouve
 * simplement sa nouvelle position parmi ses frères et sœurs pour retomber
 * sur l'API de réordonnancement déjà exposée côté serveur (reorderTask).
 */
function handleTaskReorder_(id) {
  var task = currentTasksById[id];
  if (!task) return;
  var parentId = resolveGanttParentId_(task);

  // Garde-fou : si le parent DHTMLX réel de la tâche ne correspond plus à
  // son parent connu (tentative de la déplacer vers une autre tâche/phase,
  // pas un simple réordonnancement de frères et sœurs), onBeforeTaskMove
  // était censé refuser le déplacement — mais DHTMLX ne respecte pas
  // toujours cette annulation de façon fiable. On resynchronise alors
  // l'affichage SANS jamais appeler le serveur avec des données
  // incohérentes (ce qui, sinon, peut cascader en rafale d'appels
  // concurrents et saturer le verrou côté serveur).
  if (gantt.getParent(id) !== parentId) {
    renderGanttFromState_();
    return;
  }

  var siblings = gantt.getChildren(parentId);
  var idx = siblings.indexOf(String(id));
  if (idx === -1) idx = siblings.indexOf(id);
  if (idx === -1 || siblings.length < 2) return;

  var targetId, insertBefore;
  if (idx > 0) { targetId = siblings[idx - 1]; insertBefore = false; }
  else { targetId = siblings[1]; insertBefore = true; }

  setSaveStatus_('saving');
  google.script.run
    .withSuccessHandler(function () {
      // currentTasksById[x]._order pilote le tri de buildGanttPayload_ ; sans
      // le mettre à jour ici, le nouvel ordre ne survit que tant que DHTMLX
      // garde son propre état interne — le prochain renderGanttFromState_
      // (reconstruction complète : autre CRUD, changement de projet, cache de
      // session expiré) repartirait de l'ancien ordre et la tâche semblerait
      // revenir toute seule à sa position d'origine. On réassigne aux
      // frères et sœurs, dans leur nouvel ordre, le même ENSEMBLE de valeurs
      // _order qu'ils avaient déjà (juste triées puis redistribuées) : ça
      // encode le nouveau rang relatif sans jamais entrer en collision avec
      // les _order d'une autre fratrie.
      var orderValues = siblings
        .map(function (sid) { var st = currentTasksById[sid]; return st ? st._order : undefined; })
        .filter(function (v) { return v !== undefined; })
        .sort(function (a, b) { return a - b; });
      siblings.forEach(function (sid, i) {
        var st = currentTasksById[sid];
        if (st && orderValues[i] !== undefined) st._order = orderValues[i];
      });
      setSaveStatus_('saved');
    })
    .withFailureHandler(function (err) {
      setSaveStatus_('error');
      showToast_(t('toast.reorderFailed') + errorMessage_(err), 'error');
      renderGanttFromState_(); // resynchronise l'affichage avec l'ordre connu du serveur
    })
    .reorderTask(id, targetId, insertBefore);
}

// ----------------------------------------------------------------------
// Dépendances : créées/supprimées nativement (glisser depuis le bord
// d'une barre, ou sélectionner puis supprimer une flèche) ; on se
// contente de persister, et de défaire en cas d'échec.
// ----------------------------------------------------------------------
function createDependencyOptimistic_(fromId, toId, linkId) {
  var target = currentTasksById[toId];
  if (!target) return;
  if (target.dependencies.indexOf(fromId) === -1) target.dependencies.push(fromId);

  setSaveStatus_('saving');
  google.script.run
    .withSuccessHandler(function (res) {
      target.dependencies = res.dependencies;
      applyCascadedUpdates_(res.cascaded);
      applyConflictUpdates_(res.conflicts);
      setSaveStatus_('saved');
    })
    .withFailureHandler(function (err) {
      target.dependencies = target.dependencies.filter(function (d) { return d !== fromId; });
      if (gantt.isLinkExists(linkId)) gantt.deleteLink(linkId);
      setSaveStatus_('error');
      showToast_(t('toast.dependencyCreateFailed') + errorMessage_(err), 'error');
    })
    .addDependency(fromId, toId);
}

function removeDependencyOptimistic_(fromId, toId) {
  var target = currentTasksById[toId];
  if (!target) return;
  var hadIt = target.dependencies.indexOf(fromId) !== -1;
  target.dependencies = target.dependencies.filter(function (d) { return d !== fromId; });

  setSaveStatus_('saving');
  google.script.run
    .withSuccessHandler(function (res) {
      target.dependencies = res.dependencies;
      applyConflictUpdates_(res.conflicts);
      setSaveStatus_('saved');
    })
    .withFailureHandler(function (err) {
      if (hadIt) target.dependencies.push(fromId);
      if (!gantt.isLinkExists(fromId + '__' + toId)) {
        gantt.addLink({ id: fromId + '__' + toId, source: fromId, target: toId, type: '0' });
      }
      setSaveStatus_('error');
      showToast_(t('toast.dependencyRemoveFailed') + errorMessage_(err), 'error');
    })
    .removeDependency(fromId, toId);
}

// ----------------------------------------------------------------------
// Sélection du projet actif ("mode admin") : ce déploiement unique peut
// servir plusieurs Google Sheets. Au chargement, on vérifie qu'une
// feuille source est configurée ; sinon on affiche l'écran de
// configuration avant tout chargement de planning.
// ----------------------------------------------------------------------
function applyAccessInfo_(info) {
  currentUserRole_ = info && info.currentUserRole
    ? info.currentUserRole
    : (info && info.isAdmin === false ? 'viewer' : 'admin');
  currentUserEmail_ = (info && info.currentUserEmail) || currentUserEmail_;
  canAdminister_ = currentUserRole_ === 'admin';
  isReadOnly_ = info && typeof info.canEdit === 'boolean'
    ? !info.canEdit
    : currentUserRole_ === 'viewer';
}

function bootstrapProject_() {
  google.script.run
    .withSuccessHandler(function (info) {
      applyAccessInfo_(info);
      initGantt_();
      wireToolbarEvents_();
      if (info.configured) {
        onProjectReady_(info);
      } else {
        showAdminPage_(false, 'project');
      }
    })
    .withFailureHandler(function (err) {
      initGantt_();
      wireToolbarEvents_();
      showToast_(t('common.error') + errorMessage_(err), 'error');
      showAdminPage_(false, 'project');
    })
    .getActiveProjectInfo();
}

/** Appelée une fois qu'un projet (Google Sheet) est confirmé actif : bascule sur le planning. */
function onProjectReady_(info) {
  currentProjectInfo = info;
  applyAccessInfo_(info);
  applyReadOnlyMode_();

  var label = document.getElementById('activeProjectLabel');
  var labelText = label.querySelector('.project-label-text');
  if (labelText) labelText.textContent = info.name;
  label.title = info.url;
  label.style.display = '';

  hideAdminPage_();

  // On repart d'un planning vide : évite d'afficher un instant les
  // barres de l'ancien projet si l'utilisateur vient de changer de feuille.
  currentTasksById = {};
  collapsedTasks_ = {};
  currentDetailLevel_ = null;
  rootColorAssignment_ = {};
  nextPaletteIndex = 0;
  searchQuery = '';
  document.getElementById('searchInput').value = '';
  activeTagFilter_ = {};
  updateTagFilterButtonState_();
  gantt.clearAll();

  initFromCacheThenLoad_();
}

function sessionCacheKey_() {
  return SESSION_CACHE_PREFIX + ':' + (currentProjectInfo ? currentProjectInfo.id : 'none');
}

// ----------------------------------------------------------------------
// Chargement des données (cache client + appel serveur)
// ----------------------------------------------------------------------
function initFromCacheThenLoad_() {
  var raw = null;
  try { raw = sessionStorage.getItem(sessionCacheKey_()); } catch (e) { /* stockage indisponible, ignoré */ }

  if (raw) {
    try {
      var parsed = JSON.parse(raw);
      if (parsed && parsed.data && (Date.now() - parsed.ts) < SESSION_CACHE_MAX_AGE_MS) {
        renderProject_(parsed.data);
        setLoading_(false);
      }
    } catch (e) { /* cache local corrompu, ignoré */ }
  }

  // On revalide toujours auprès du serveur, même si un affichage
  // instantané a déjà eu lieu depuis le cache local.
  loadProjectData_(false);
}

function loadProjectData_(forceRefresh) {
  setLoading_(true);
  google.script.run
    .withSuccessHandler(function (data) {
      renderProject_(data);
      loadTaskActions_();
      refreshDrift_();
      try {
        sessionStorage.setItem(sessionCacheKey_(), JSON.stringify({ data: data, ts: Date.now() }));
      } catch (e) { /* stockage indisponible, ignoré */ }
      setLoading_(false);
      setSaveStatus_('saved');
    })
    .withFailureHandler(function (err) {
      setLoading_(false);
      showToast_(t('toast.loadError') + errorMessage_(err), 'error');
    })
    .getProjectData(!!forceRefresh);
}

// ----------------------------------------------------------------------
// Page d'administration : projet, utilisateurs et réglages partagés
// ----------------------------------------------------------------------
function wireConfigEvents_() {
  document.getElementById('btnSwitchProject').addEventListener('click', function () {
    if (!canAdminister_) return;
    document.getElementById('configSheetUrl').value = currentProjectInfo ? currentProjectInfo.url : '';
    document.getElementById('configStatus').innerHTML = '';
    showAdminPage_(true, 'project');
  });
  document.getElementById('btnAdminBack').addEventListener('click', hideAdminPage_);
  document.querySelectorAll('.admin-nav-item').forEach(function (button) {
    button.addEventListener('click', function () {
      if (!button.disabled) selectAdminPanel_(button.dataset.adminPanel);
    });
  });
  document.getElementById('btnConfigConnect').addEventListener('click', handleConfigConnect_);
  document.getElementById('btnInstallPlanner').addEventListener('click', handleInstallPlanner_);
  document.getElementById('configSheetUrl').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); handleConfigConnect_(); }
  });
  document.getElementById('memberAddForm').addEventListener('submit', handleAddMember_);
  document.getElementById('membersTableBody').addEventListener('change', handleMemberRoleChange_);
  document.getElementById('membersTableBody').addEventListener('click', handleMemberDelete_);
  document.getElementById('tagAddForm').addEventListener('submit', handleAddTag_);
  document.getElementById('tagsTableBody').addEventListener('change', handleTagColorChange_);
  document.getElementById('tagsTableBody').addEventListener('click', handleTagDelete_);
  document.getElementById('btnSaveSharedConfig').addEventListener('click', handleSaveSharedConfig_);
  document.getElementById('btnDiscoverSharedConfig').addEventListener('click', handleDiscoverSharedConfig_);
}

function selectAdminPanel_(name) {
  if (!currentProjectInfo && name !== 'project') name = 'project';
  document.querySelectorAll('.admin-nav-item').forEach(function (button) {
    button.classList.toggle('active', button.dataset.adminPanel === name);
  });
  document.querySelectorAll('.admin-panel').forEach(function (panel) {
    panel.classList.toggle('active', panel.dataset.adminPanelContent === name);
  });
  if (name === 'users') renderMembersSection_();
  if (name === 'tags') renderTagsSection_();
  if (name === 'shared') renderSharedConfigSection_();
}

function renderAdminProjectSummary_() {
  var summary = document.getElementById('adminProjectSummary');
  var link = document.getElementById('adminProjectLink');
  if (!currentProjectInfo) {
    summary.hidden = true;
    link.hidden = true;
    return;
  }
  summary.innerHTML = '<strong>' + escapeHtml_(currentProjectInfo.name || '') + '</strong>' +
    '<span>' + escapeHtml_(t('admin.projectId')) + ': ' + escapeHtml_(currentProjectInfo.id || '') + '</span>';
  summary.hidden = false;
  link.href = currentProjectInfo.url || '#';
  link.hidden = !currentProjectInfo.url;
}

function renderMembersSection_() {
  if (!currentProjectInfo || !canAdminister_) return;
  var statusEl = document.getElementById('membersStatus');
  statusEl.innerHTML = '<em>' + escapeHtml_(t('common.loading')) + '</em>';

  google.script.run
    .withSuccessHandler(function (access) {
      applyMemberAccessResult_(access, false);
      statusEl.innerHTML = '';
    })
    .withFailureHandler(function (err) {
      statusEl.innerHTML =
        '<div class="config-error">' + iconSvg_('alertTriangle') + ' ' + escapeHtml_(errorMessage_(err)) + '</div>';
    })
    .getProjectMembers();
}

function roleLabel_(role) {
  var keys = { admin: 'members.roleAdmin', editor: 'members.roleEditor', viewer: 'members.roleViewer' };
  return t(keys[role] || role);
}

function roleOptionsHtml_(selectedRole) {
  return ['admin', 'editor', 'viewer'].map(function (role) {
    return '<option value="' + role + '"' + (role === selectedRole ? ' selected' : '') + '>' +
      escapeHtml_(roleLabel_(role)) + '</option>';
  }).join('');
}

function renderMembersTable_() {
  var body = document.getElementById('membersTableBody');
  var empty = document.getElementById('membersEmpty');
  if (!body || !empty) return;
  body.innerHTML = currentProjectMembers_.map(function (member) {
    var isCurrent = member.email === currentUserEmail_;
    return '<tr>' +
      '<td><span class="member-email">' + escapeHtml_(member.email) + '</span>' +
        (isCurrent ? '<span class="member-current-badge">' + escapeHtml_(t('members.current')) + '</span>' : '') + '</td>' +
      '<td><select class="member-role-select" data-member-email="' + attr_(member.email) + '" ' +
        'aria-label="' + attr_(t('members.profile') + ' — ' + member.email) + '">' + roleOptionsHtml_(member.role) + '</select></td>' +
      '<td class="member-actions"><button type="button" class="btn btn-danger btn-icon member-delete" ' +
        'data-member-email="' + attr_(member.email) + '" title="' + attr_(t('action.delete')) + '" aria-label="' +
        attr_(t('action.delete') + ' ' + member.email) + '">' + iconSvg_('trash2') + '</button></td>' +
      '</tr>';
  }).join('');
  empty.hidden = currentProjectMembers_.length > 0;
}

function applyMemberAccessResult_(access, leaveAdminIfNeeded) {
  currentProjectMembers_ = access.members || [];
  applyAccessInfo_(access);
  if (currentProjectInfo) {
    currentProjectInfo.isAdmin = access.isAdmin;
    currentProjectInfo.canEdit = access.canEdit;
    currentProjectInfo.currentUserRole = access.currentUserRole;
  }
  var banner = document.getElementById('accessModeBanner');
  banner.hidden = access.accessMode !== 'open';
  banner.textContent = access.accessMode === 'open' ? t('members.openMode') : '';
  renderMembersTable_();
  applyReadOnlyMode_();
  if (leaveAdminIfNeeded && !canAdminister_) {
    hideAdminPage_();
    showToast_(t('members.selfRoleChanged'), 'info');
  }
}

function handleAddMember_(event) {
  event.preventDefault();
  var emailInput = document.getElementById('memberEmail');
  var roleInput = document.getElementById('memberRole');
  saveMember_({ email: emailInput.value, role: roleInput.value }, function () {
    emailInput.value = '';
  });
}

function handleMemberRoleChange_(event) {
  var select = event.target.closest('.member-role-select');
  if (!select) return;
  saveMember_({ email: select.dataset.memberEmail, role: select.value });
}

function saveMember_(payload, onSuccess) {
  var statusEl = document.getElementById('membersStatus');
  statusEl.innerHTML = '<em>' + escapeHtml_(t('common.saving')) + '</em>';

  google.script.run
    .withSuccessHandler(function (access) {
      applyMemberAccessResult_(access, payload.email.toLowerCase() === currentUserEmail_);
      statusEl.innerHTML = '<div class="config-success">' + iconSvg_('checkCircle') + ' ' +
        escapeHtml_(t('members.saved', { email: payload.email })) + '</div>';
      if (onSuccess) onSuccess();
    })
    .withFailureHandler(function (err) {
      statusEl.innerHTML = '<div class="config-error">' + iconSvg_('alertTriangle') + ' ' + escapeHtml_(errorMessage_(err)) + '</div>';
      renderMembersTable_();
    })
    .upsertProjectMember(payload);
}

function handleMemberDelete_(event) {
  var button = event.target.closest('.member-delete');
  if (!button) return;
  var email = button.dataset.memberEmail;
  if (!confirm(t('members.confirmDelete', { email: email }))) return;
  var statusEl = document.getElementById('membersStatus');
  statusEl.innerHTML = '<em>' + escapeHtml_(t('common.saving')) + '</em>';

  google.script.run
    .withSuccessHandler(function (access) {
      applyMemberAccessResult_(access, email === currentUserEmail_);
      statusEl.innerHTML = '<div class="config-success">' + iconSvg_('checkCircle') + ' ' +
        escapeHtml_(t('members.deleted', { email: email })) + '</div>';
    })
    .withFailureHandler(function (err) {
      statusEl.innerHTML = '<div class="config-error">' + iconSvg_('alertTriangle') + ' ' + escapeHtml_(errorMessage_(err)) + '</div>';
    })
    .deleteProjectMember(email);
}

// ----------------------------------------------------------------------
// Panneau d'administration "Tags" — même structure que "Users" ci-dessus
// (formulaire d'ajout + tableau), voir tagColor_/tagChipHtml_ pour le
// rendu des étiquettes colorées côté planning.
// ----------------------------------------------------------------------
function renderTagsSection_() {
  if (!currentProjectInfo || !canAdminister_) return;
  var statusEl = document.getElementById('tagsStatus');
  statusEl.innerHTML = '<em>' + escapeHtml_(t('common.loading')) + '</em>';

  google.script.run
    .withSuccessHandler(function (tags) {
      currentTagsList_ = tags || [];
      renderTagsTable_();
      statusEl.innerHTML = '';
    })
    .withFailureHandler(function (err) {
      statusEl.innerHTML = '<div class="config-error">' + iconSvg_('alertTriangle') + ' ' + escapeHtml_(errorMessage_(err)) + '</div>';
    })
    .getTags(false);
}

function renderTagsTable_() {
  var body = document.getElementById('tagsTableBody');
  var empty = document.getElementById('tagsEmpty');
  if (!body || !empty) return;
  body.innerHTML = currentTagsList_.map(function (tag) {
    return '<tr>' +
      '<td><div class="tag-name-cell">' + tagChipHtml_(tag.name) + '</div></td>' +
      '<td><input type="color" class="tag-color-input" data-tag-name="' + attr_(tag.name) + '" value="' + attr_(tag.color || DEFAULT_TAG_COLOR_) + '" ' +
        'aria-label="' + attr_(t('tags.color') + ' — ' + tag.name) + '"></td>' +
      '<td class="member-actions"><button type="button" class="btn btn-danger btn-icon tag-delete" ' +
        'data-tag-name="' + attr_(tag.name) + '" title="' + attr_(t('action.delete')) + '" aria-label="' +
        attr_(t('action.delete') + ' ' + tag.name) + '">' + iconSvg_('trash2') + '</button></td>' +
      '</tr>';
  }).join('');
  empty.hidden = currentTagsList_.length > 0;
}

function handleAddTag_(event) {
  event.preventDefault();
  // Not id="tagName": on a <form>, a child with that id shadows form.tagName
  // and breaks html2canvas ("tagName.indexOf is not a function") on PNG export.
  var nameInput = document.getElementById('tagLabelInput');
  var colorInput = document.getElementById('tagColor');
  saveTag_({ name: nameInput.value, color: colorInput.value }, function () {
    nameInput.value = '';
  });
}

function handleTagColorChange_(event) {
  var input = event.target.closest('.tag-color-input');
  if (!input) return;
  saveTag_({ name: input.dataset.tagName, color: input.value });
}

function saveTag_(payload, onSuccess) {
  var statusEl = document.getElementById('tagsStatus');
  statusEl.innerHTML = '<em>' + escapeHtml_(t('common.saving')) + '</em>';

  google.script.run
    .withSuccessHandler(function (tags) {
      currentTagsList_ = tags || [];
      renderTagsTable_();
      statusEl.innerHTML = '<div class="config-success">' + iconSvg_('checkCircle') + ' ' +
        escapeHtml_(t('tags.saved', { name: payload.name })) + '</div>';
      if (onSuccess) onSuccess();
    })
    .withFailureHandler(function (err) {
      statusEl.innerHTML = '<div class="config-error">' + iconSvg_('alertTriangle') + ' ' + escapeHtml_(errorMessage_(err)) + '</div>';
      renderTagsTable_();
    })
    .upsertTag(payload);
}

function handleTagDelete_(event) {
  var button = event.target.closest('.tag-delete');
  if (!button) return;
  var name = button.dataset.tagName;
  if (!confirm(t('tags.confirmDelete', { name: name }))) return;
  var statusEl = document.getElementById('tagsStatus');
  statusEl.innerHTML = '<em>' + escapeHtml_(t('common.saving')) + '</em>';

  google.script.run
    .withSuccessHandler(function (tags) {
      currentTagsList_ = tags || [];
      renderTagsTable_();
      statusEl.innerHTML = '<div class="config-success">' + iconSvg_('checkCircle') + ' ' +
        escapeHtml_(t('tags.deleted', { name: name })) + '</div>';
    })
    .withFailureHandler(function (err) {
      statusEl.innerHTML = '<div class="config-error">' + iconSvg_('alertTriangle') + ' ' + escapeHtml_(errorMessage_(err)) + '</div>';
    })
    .deleteTag(name);
}

/**
 * Affiche/masque et alimente la section "Shared settings" : mêmes règles
 * de visibilité que "Utilisateurs et accès" (admin courant + projet actif).
 * Construit le formulaire dynamiquement à partir de getPlannerConfigFields()
 * (description des champs, voir core/config CONFIG_FIELDS) plutôt que de
 * coder les champs en dur ici — cohérent avec le principe déjà appliqué au
 * formulaire de tâche (buildFormFieldsHtml_).
 */
function renderSharedConfigSection_() {
  if (!canAdminister_ || !currentProjectInfo) return;
  var statusEl = document.getElementById('sharedConfigStatus');
  var fieldsContainer = document.getElementById('sharedConfigFields');
  statusEl.innerHTML = '<em>' + escapeHtml_(t('common.loading')) + '</em>';
  fieldsContainer.innerHTML = '';

  google.script.run
    .withSuccessHandler(function (fields) {
      google.script.run
        .withSuccessHandler(function (values) {
          fieldsContainer.innerHTML = fields.map(function (f) {
            var value = values[f.key] || '';
            var inputType = f.type === 'number' ? 'number' : 'text';
            var label = (currentLang === 'en' && f.labelEn) ? f.labelEn : f.label;
            var description = (currentLang === 'en' && f.descriptionEn) ? f.descriptionEn : f.description;
            return '<div class="form-field">' +
              '<label>' + escapeHtml_(label) + (f.required ? ' *' : '') + '</label>' +
              '<input type="' + inputType + '" class="shared-config-field" data-key="' + attr_(f.key) + '" value="' + attr_(value) + '">' +
              '<div class="field-hint">' + escapeHtml_(description) + '</div>' +
              '</div>';
          }).join('');
          statusEl.innerHTML = '';
        })
        .withFailureHandler(function (err) {
          statusEl.innerHTML = '<div class="config-error">' + iconSvg_('alertTriangle') + ' ' + escapeHtml_(errorMessage_(err)) + '</div>';
        })
        .getSharedConfigValues();
    })
    .withFailureHandler(function (err) {
      statusEl.innerHTML = '<div class="config-error">' + iconSvg_('alertTriangle') + ' ' + escapeHtml_(errorMessage_(err)) + '</div>';
    })
    .getPlannerConfigFields();
}

/**
 * Retrouve les IDs de classeurs publiés par l'installation de rag (voir
 * DriveIndex.discoverSharedConfig, ARCHITECTURE.md §3.8) et les applique
 * au champ REFERENTIEL_SPREADSHEET_ID déjà rendu — seul champ partagé
 * pertinent pour planner aujourd'hui (INDEX_SPREADSHEET_ID ne fait pas
 * partie de ses CONFIG_FIELDS). N'enregistre rien : geste explicite via
 * "Enregistrer les réglages" ensuite.
 */
function handleDiscoverSharedConfig_() {
  var statusEl = document.getElementById('sharedConfigStatus');
  statusEl.innerHTML = '<em>' + escapeHtml_(t('common.loading')) + '</em>';

  google.script.run
    .withSuccessHandler(function (shared) {
      if (!shared || !shared.referentielSpreadsheetId) {
        statusEl.innerHTML = '<div class="config-error">' + escapeHtml_(t('sharedConfig.discoverNone')) + '</div>';
        return;
      }
      var input = document.querySelector('.shared-config-field[data-key="REFERENTIEL_SPREADSHEET_ID"]');
      if (input) input.value = shared.referentielSpreadsheetId;
      statusEl.innerHTML = '<div class="config-success">' + iconSvg_('checkCircle') + ' ' + escapeHtml_(t('sharedConfig.discoverApplied')) + '</div>';
    })
    .withFailureHandler(function (err) {
      statusEl.innerHTML = '<div class="config-error">' + iconSvg_('alertTriangle') + ' ' + escapeHtml_(errorMessage_(err)) + '</div>';
    })
    .discoverSharedConfig();
}

/** Enregistre tous les champs du formulaire de réglages partagés en un seul appel serveur. */
function handleSaveSharedConfig_() {
  var statusEl = document.getElementById('sharedConfigStatus');
  var values = {};
  document.querySelectorAll('.shared-config-field').forEach(function (el) {
    values[el.dataset.key] = el.value;
  });
  statusEl.innerHTML = '<em>' + escapeHtml_(t('common.saving')) + '</em>';

  google.script.run
    .withSuccessHandler(function () {
      statusEl.innerHTML = '<div class="config-success">' + iconSvg_('checkCircle') + ' ' + escapeHtml_(t('sharedConfig.savedMsg')) + '</div>';
    })
    .withFailureHandler(function (err) {
      statusEl.innerHTML = '<div class="config-error">' + iconSvg_('alertTriangle') + ' ' + escapeHtml_(errorMessage_(err)) + '</div>';
    })
    .setSharedConfigValues(values);
}

function showAdminPage_(cancelable, panelName) {
  document.getElementById('loadingOverlay').classList.remove('visible');
  document.getElementById('plannerPage').hidden = true;
  document.getElementById('adminPage').hidden = false;
  document.body.classList.add('admin-mode');
  document.getElementById('btnAdminBack').style.display = cancelable ? '' : 'none';
  document.querySelectorAll('.admin-nav-item').forEach(function (button) {
    button.disabled = !currentProjectInfo && button.dataset.adminPanel !== 'project';
  });
  renderAdminProjectSummary_();
  selectAdminPanel_(panelName || 'project');
  document.getElementById('configSheetUrl').focus();
}

function hideAdminPage_() {
  if (!currentProjectInfo) return;
  document.getElementById('adminPage').hidden = true;
  document.getElementById('plannerPage').hidden = false;
  document.body.classList.remove('admin-mode');
  gantt.setSizes();
}

function handleConfigConnect_() {
  var url = document.getElementById('configSheetUrl').value.trim();
  var statusEl = document.getElementById('configStatus');
  if (!url) return;

  statusEl.innerHTML = '<em>' + escapeHtml_(t('config.connecting')) + '</em>';

  google.script.run
    .withSuccessHandler(function (info) {
      statusEl.innerHTML =
        '<div class="config-success">' + iconSvg_('checkCircle') + ' ' + escapeHtml_(t('config.connectedTo', { name: info.name })) + '</div>' +
        '<div class="config-buttons">' +
          '<button type="button" class="btn btn-primary" id="btnConfigLoad">' + iconSvg_('fileText') + ' ' + escapeHtml_(t('config.loadPlanBtn')) + '</button>' +
          '<button type="button" class="btn" id="btnConfigSeed">' + iconSvg_('plus') + ' ' + escapeHtml_(t('config.createSampleBtn')) + '</button>' +
        '</div>';

      document.getElementById('btnConfigLoad').addEventListener('click', function () {
        onProjectReady_(info);
      });
      document.getElementById('btnConfigSeed').addEventListener('click', function () {
        seedThenLoad_(info, false);
      });
    })
    .withFailureHandler(function (err) {
      statusEl.innerHTML = '<div class="config-error">' + iconSvg_('alertTriangle') + ' ' + escapeHtml_(errorMessage_(err)) + '</div>';
    })
    .setActiveSpreadsheet(url);
}

/**
 * Alternative à "Connecter" pour un utilisateur sans Google Sheet existante :
 * crée MyAssistant_Planner (une fois, jamais destructif — voir
 * packages/planner/src/install/index.ts), l'enregistre comme classeur actif
 * côté serveur, puis recharge les infos du projet actif pour enchaîner
 * exactement comme après une connexion réussie (onProjectReady_).
 */
function handleInstallPlanner_() {
  var button = document.getElementById('btnInstallPlanner');
  var statusEl = document.getElementById('installStatus');
  button.disabled = true;
  statusEl.innerHTML = '<em>' + escapeHtml_(t('common.loading')) + '</em>';

  google.script.run
    .withSuccessHandler(function (r) {
      statusEl.innerHTML = '<div class="config-success">' + iconSvg_('checkCircle') + ' ' +
        escapeHtml_(t(r.alreadyConfigured ? 'install.alreadyDone' : 'install.done')) + '</div>';

      google.script.run
        .withSuccessHandler(function (info) {
          button.disabled = false;
          if (info.configured) onProjectReady_(info);
        })
        .withFailureHandler(function (err) {
          button.disabled = false;
          statusEl.innerHTML = '<div class="config-error">' + iconSvg_('alertTriangle') + ' ' + escapeHtml_(errorMessage_(err)) + '</div>';
        })
        .getActiveProjectInfo();
    })
    .withFailureHandler(function (err) {
      button.disabled = false;
      statusEl.innerHTML = '<div class="config-error">' + iconSvg_('alertTriangle') + ' ' + escapeHtml_(errorMessage_(err)) + '</div>';
    })
    .installPlanner();
}

function seedThenLoad_(info, overwrite) {
  var statusEl = document.getElementById('configStatus');
  google.script.run
    .withSuccessHandler(function (result) {
      if (result.alreadyExisted && !overwrite) {
        if (confirm(t('config.confirmReplaceSheet'))) {
          seedThenLoad_(info, true);
        }
        return;
      }
      onProjectReady_(info);
    })
    .withFailureHandler(function (err) {
      statusEl.innerHTML += '<div class="config-error">' + iconSvg_('alertTriangle') + ' ' + escapeHtml_(errorMessage_(err)) + '</div>';
    })
    .setupSampleSheet(overwrite);
}

// ----------------------------------------------------------------------
// Rendu du planning
// ----------------------------------------------------------------------

/** Reçoit les données serveur, alimente currentTasksById, puis délègue le rendu. */
function renderProject_(data) {
  currentSchema = data.schema;
  currentResourcesList = data.resources || [];
  currentTagsList_ = data.tags || [];
  currentTasksById = {};
  var skippedTaskNames = [];

  data.tasks.forEach(function (task, idx) {
    task._order = idx;
    if (task.start && task.end) {
      currentTasksById[task.id] = task;
    } else {
      skippedTaskNames.push(task.name || task.id);
    }
  });

  if (skippedTaskNames.length) {
    showToast_(
      t('toast.missingDates') + skippedTaskNames.join(', '),
      'error'
    );
  }

  renderGanttFromState_();
}

/**
 * (Re)construit entièrement la vue DHTMLX Gantt à partir de
 * currentTasksById (la source de vérité). Appelée au chargement initial
 * et après toute opération CRUD passée par notre modale (créer/modifier/
 * supprimer) — les interactions directes de glisser-déposer (dates,
 * réordonnancement, dépendances) s'appliquent elles de façon plus légère,
 * sans reconstruction complète, pour rester fluides (voir plus haut).
 */
function renderGanttFromState_() {
  syncDetailLevelToCollapsedState_(); // avant buildGanttPayload_, qui lit collapsedTasks_
  var payload = buildGanttPayload_();
  applyGanttDateRange_();
  isRebuildingGantt_ = true;
  try {
    gantt.clearAll();
    gantt.parse(payload);
  } finally {
    isRebuildingGantt_ = false;
  }
  refreshTodayMarker_();
  updateDetailLevelButtonState_();
}

/**
 * Sans configuration explicite, DHTMLX borne l'échelle du planning stricte-
 * ment aux dates des tâches chargées : si "aujourd'hui" tombe en dehors de
 * cette plage, il n'y a tout simplement aucune colonne à faire défiler
 * jusqu'à elle (le bouton "Today" et le glisser-déposer semblent alors ne
 * rien faire). On étend donc toujours la plage visible pour inclure
 * aujourd'hui, avec une marge de chaque côté pour permettre de naviguer
 * librement au-delà des tâches existantes.
 */
function applyGanttDateRange_() {
  var PADDING_DAYS = 30;
  var today = new Date();
  var minStart = today;
  var maxEnd = today;

  Object.keys(currentTasksById).forEach(function (id) {
    var task = currentTasksById[id];
    var s = isoToDateObj_(task.start);
    var e = isoToDateObj_(task.end || task.start);
    if (s < minStart) minStart = s;
    if (e > maxEnd) maxEnd = e;
  });

  gantt.config.start_date = addDays_(minStart, -PADDING_DAYS);
  gantt.config.end_date = addDays_(maxEnd, PADDING_DAYS);
}

// ----------------------------------------------------------------------
// Recherche par nom de tâche
// ----------------------------------------------------------------------
function wireSearchInput_() {
  document.getElementById('searchInput').addEventListener('input', function (e) {
    searchQuery = e.target.value.trim().toLowerCase();
    gantt.render();
  });
}

// ----------------------------------------------------------------------
// Filtre par tag (panneau "Filtrer par tag", même patron que le panneau
// "Columns" — voir wireColumnsVisibilityEvents_) : coche un ou plusieurs
// tags parmi ceux déjà utilisés sur le projet (computeKnownTags_) pour ne
// garder que les tâches en portant au moins un (logique OR, comme la
// recherche texte ci-dessus).
// ----------------------------------------------------------------------
function taskMatchesTagFilter_(task) {
  var filterKeys = Object.keys(activeTagFilter_);
  if (!filterKeys.length) return true;
  return (task.tags || []).some(function (tag) { return activeTagFilter_[tag.toLowerCase()]; });
}

function wireTagFilterEvents_() {
  var btn = document.getElementById('btnTagFilter');
  var panel = document.getElementById('tagFilterPanel');

  btn.addEventListener('click', function (e) {
    e.stopPropagation();
    renderTagFilterPanel_();
    panel.classList.toggle('open');
  });
  document.addEventListener('click', function (e) {
    if (!panel.contains(e.target) && e.target !== btn) panel.classList.remove('open');
  });

  updateTagFilterButtonState_();
}

function renderTagFilterPanel_() {
  var panel = document.getElementById('tagFilterPanel');
  var tags = computeKnownTags_();

  if (!tags.length) {
    panel.innerHTML = '<div class="panel-label">' + escapeHtml_(t('tagFilter.panelLabel')) + '</div>' +
      '<div class="field-hint">' + escapeHtml_(t('tagFilter.empty')) + '</div>';
    return;
  }

  panel.innerHTML =
    '<div class="panel-label">' + escapeHtml_(t('tagFilter.panelLabel')) + '</div>' +
    tags.map(function (tag) {
      var checked = activeTagFilter_[tag.toLowerCase()] ? ' checked' : '';
      return '<label class="dep-option"><input type="checkbox" class="tag-filter-checkbox" value="' + attr_(tag) + '"' + checked + '> ' + tagChipHtml_(tag) + '</label>';
    }).join('') +
    (Object.keys(activeTagFilter_).length
      ? '<div class="field-hint"><button type="button" class="btn btn-ghost" id="btnClearTagFilter">' + escapeHtml_(t('tagFilter.clear')) + '</button></div>'
      : '');

  panel.querySelectorAll('.tag-filter-checkbox').forEach(function (cb) {
    cb.addEventListener('change', function () {
      var key = cb.value.toLowerCase();
      if (cb.checked) activeTagFilter_[key] = true; else delete activeTagFilter_[key];
      applyTagFilter_();
      renderTagFilterPanel_();
    });
  });

  var clearBtn = panel.querySelector('#btnClearTagFilter');
  if (clearBtn) {
    clearBtn.addEventListener('click', function () {
      activeTagFilter_ = {};
      applyTagFilter_();
      renderTagFilterPanel_();
    });
  }
}

function applyTagFilter_() {
  gantt.render();
  updateTagFilterButtonState_();
}

/** Allume le bouton "Filtrer par tag" et affiche le nombre de tags cochés dès qu'un filtre est actif — même patron que le bouton "Détail" (detail-level-badge). */
function updateTagFilterButtonState_() {
  var count = Object.keys(activeTagFilter_).length;
  document.getElementById('btnTagFilter').classList.toggle('active', count > 0);
  var badge = document.getElementById('tagFilterBadge');
  badge.hidden = count === 0;
  badge.textContent = String(count);
}

// ----------------------------------------------------------------------
// Niveau de détail : ne garder que les N premiers niveaux de la
// hiérarchie, tout ce qui est plus profond étant replié dans son parent
// (1 niveau = les seules tâches sans parent, 2 = elles + leurs enfants
// directs, etc.). C'est le levier prévu pour préparer un export "slides" :
// une vue simplifiée, dont les tâches sommaires portent les barres
// agrégées de toute leur descendance, sans avoir à replier chaque branche
// à la main. Remplace un panneau "Phases" qui masquait des tâches de
// premier niveau entières : il retirait de l'information au lieu de la
// résumer, et parlait de "phases" alors qu'il n'existe pas d'objet phase
// dans le modèle — seulement des tâches et leurs regroupements
// (ARCHITECTURE.md §5.4, "une phase n'est qu'une tâche sans parent").
// L'export PNG/PDF capture ce qui est affiché : régler le niveau ici
// suffit à changer le rendu exporté.
// ----------------------------------------------------------------------

/** Libellé d'un nombre de niveaux ("1 niveau" / "3 niveaux"), la forme sous laquelle le choix est présenté et rappelé sur le bouton. */
function detailLevelLabel_(level) {
  return level === 1 ? t('detail.levelOne') : t('detail.levelMany', { n: level });
}

/** Niveau (1-based) le plus profond présent dans le planning : 1 si aucune tâche n'a de sous-tâche. */
function maxTaskLevel_() {
  var max = 0;
  Object.keys(currentTasksById).forEach(function (id) {
    var level = taskDepth_(currentTasksById[id]) + 1;
    if (level > max) max = level;
  });
  return max;
}

/**
 * Reporte currentDetailLevel_ sur collapsedTasks_ (la source de vérité du
 * repli, relue par buildGanttPayload_ à chaque gantt.parse()) sans toucher
 * à DHTMLX. Appelée avant chaque reconstruction pour que les tâches
 * apparues depuis — une sous-tâche créée sous un parent replié, ou un
 * rechargement complet des données — adoptent elles aussi le niveau choisi
 * au lieu de s'afficher dépliées.
 */
function syncDetailLevelToCollapsedState_() {
  if (currentDetailLevel_ === null) return; // affichage "personnalisé" : on ne réaligne rien
  Object.keys(currentTasksById).forEach(function (id) {
    if (!taskHasChildren_(id)) return;
    collapsedTasks_[id] = currentDetailLevel_ > 0 &&
      taskDepth_(currentTasksById[id]) >= currentDetailLevel_ - 1;
  });
}

/**
 * Applique un niveau de détail (0 = tout déplier) à l'affichage courant.
 * Passe par gantt.open/close plutôt que par renderGanttFromState_ : c'est
 * un pur changement de vue, qui n'a aucune raison de rejouer un
 * gantt.parse() complet (lequel perdrait le défilement courant).
 */
function applyDetailLevel_(level) {
  currentDetailLevel_ = level;
  syncDetailLevelToCollapsedState_();
  isApplyingDetailLevel_ = true;
  try {
    Object.keys(currentTasksById).forEach(function (id) {
      if (!taskHasChildren_(id) || !gantt.isTaskExists(id)) return;
      if (collapsedTasks_[id]) gantt.close(id);
      else gantt.open(id);
    });
  } finally {
    isApplyingDetailLevel_ = false;
  }
  updateDetailLevelButtonState_();
}

/**
 * Panneau "Détail" : un contrôle segmenté (un seul segment sélectionné à
 * la fois), et non les cases à cocher indépendantes du panneau "Colonnes"
 * — un nombre de niveaux affichés est par nature exclusif. Les segments
 * ne portent qu'un chiffre, l'intitulé du panneau disant de quoi il
 * s'agit ; leur aria-label reste la formulation complète ("2 niveaux").
 */
function wireDetailLevelEvents_() {
  var btn = document.getElementById('btnDetailLevel');
  var panel = document.getElementById('detailLevelPanel');

  btn.addEventListener('click', function (e) {
    e.stopPropagation();
    renderDetailLevelPanel_();
    panel.classList.toggle('open');
  });
  document.addEventListener('click', function (e) {
    if (!panel.contains(e.target) && e.target !== btn) panel.classList.remove('open');
  });
}

function renderDetailLevelPanel_() {
  var panel = document.getElementById('detailLevelPanel');
  var maxLevel = maxTaskLevel_();

  // Le nombre de niveaux le plus profond n'est pas proposé : tout garder
  // revient exactement à tout déplier, déjà offert par "Tous".
  var options = [{ value: 0, text: t('detail.allShort'), aria: t('detail.all') }];
  for (var level = 1; level < maxLevel; level++) {
    options.push({ value: level, text: String(level), aria: detailLevelLabel_(level) });
  }

  panel.innerHTML =
    '<div class="panel-label">' + escapeHtml_(t('detail.panelLabel')) + '</div>' +
    '<div class="level-choice" role="group" aria-label="' + attr_(t('detail.panelLabel')) + '">' +
      options.map(function (opt) {
        return '<button type="button" class="level-choice-btn" data-level="' + opt.value + '" ' +
               'aria-label="' + attr_(opt.aria) + '" title="' + attr_(opt.aria) + '">' + escapeHtml_(opt.text) + '</button>';
      }).join('') +
    '</div>' +
    '<div class="field-hint">' + escapeHtml_(t('detail.hint')) + '</div>';

  selectDetailLevelSegment_(panel);

  panel.querySelectorAll('.level-choice-btn').forEach(function (segment) {
    segment.addEventListener('click', function () {
      applyDetailLevel_(parseInt(segment.dataset.level, 10));
      // Le panneau reste ouvert pour enchaîner les essais avant un export.
      // On repeint la sélection en place plutôt que de régénérer le
      // panneau : régénérer détacherait le bouton cliqué du DOM, et le
      // gestionnaire de fermeture global (qui teste panel.contains(cible))
      // refermerait alors le panneau sur ce même clic.
      selectDetailLevelSegment_(panel);
    });
  });
}

/** Marque le segment correspondant au niveau courant (aucun si l'affichage est "personnalisé"). */
function selectDetailLevelSegment_(panel) {
  panel.querySelectorAll('.level-choice-btn').forEach(function (segment) {
    var isSelected = parseInt(segment.dataset.level, 10) === currentDetailLevel_;
    segment.classList.toggle('is-selected', isSelected);
    segment.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
  });
}

/**
 * Masque le bouton "Détail" sur un planning entièrement plat (rien à
 * replier). Sinon, une pastille chiffrée rappelle le nombre de niveaux
 * affichés : l'information compte au moment de préparer un export, où l'on
 * veut savoir d'un coup d'œil à quel point la vue est résumée — et une
 * pastille en coin, contrairement à un libellé, ne change pas la largeur
 * du bouton (donc ne décale pas le reste de la barre d'outils).
 */
function updateDetailLevelButtonState_() {
  var btn = document.getElementById('btnDetailLevel');
  var isCapped = currentDetailLevel_ !== null && currentDetailLevel_ > 0;
  btn.parentElement.style.display = maxTaskLevel_() > 1 ? '' : 'none';
  btn.classList.toggle('active', isCapped);
  var badge = btn.querySelector('.detail-level-badge');
  if (badge) {
    badge.textContent = isCapped ? String(currentDetailLevel_) : '';
    badge.hidden = !isCapped;
    badge.title = isCapped ? detailLevelLabel_(currentDetailLevel_) : '';
  }
}

// Colonnes proposées dans le panneau "Columns" — quickAdd (la colonne "+")
// n'y figure pas : elle est structurelle (création rapide) et déjà pilotée
// par isReadOnly_, pas par une préférence d'affichage. id/text PEUVENT être
// masquées : buildGanttColumns_ reporte alors tree:true sur la première
// colonne encore visible, donc l'arbre des tâches (indentation, triangles
// d'expand/collapse) ne disparaît jamais complètement.
var TOGGLEABLE_COLUMNS_ = [
  { name: 'id', labelKey: 'gantt.colId' },
  { name: 'text', labelKey: 'gantt.colTask' },
  { name: 'actions', labelKey: 'gantt.colActions' },
  { name: 'drift', labelKey: 'drift.colDrift' },
  { name: 'resource', labelKey: 'gantt.colResource' },
  { name: 'tags', labelKey: 'gantt.colTags' },
  { name: 'start_date', labelKey: 'gantt.colStart' },
  { name: 'duration', labelKey: 'gantt.colDays' }
];

/**
 * Panneau "Columns" : à cocher/décocher individuellement, contrairement au
 * bouton "Task List" qui masque tout le panneau de gauche d'un coup — utile
 * sur un écran étroit pour ne garder que l'essentiel (voir aussi le panneau
 * "Détail", même patron d'implémentation).
 */
function wireColumnsVisibilityEvents_() {
  var btn = document.getElementById('btnColumnsVisibility');
  var panel = document.getElementById('columnsVisibilityPanel');

  btn.addEventListener('click', function (e) {
    e.stopPropagation();
    renderColumnsVisibilityPanel_();
    panel.classList.toggle('open');
  });
  document.addEventListener('click', function (e) {
    if (!panel.contains(e.target) && e.target !== btn) panel.classList.remove('open');
  });

  // hiddenColumns_ n'est volontairement pas remis à zéro d'un projet à
  // l'autre (voir sa déclaration) : l'état du bouton se calcule donc dès
  // le câblage, pas seulement au premier changement.
  updateColumnsVisibilityButtonState_();
}

function renderColumnsVisibilityPanel_() {
  var panel = document.getElementById('columnsVisibilityPanel');
  // Intitulé indispensable depuis que le bouton est réduit à son icône :
  // c'est lui qui dit de quoi ce panneau est le réglage (même patron que
  // le panneau "Détail").
  panel.innerHTML =
    '<div class="panel-label">' + escapeHtml_(t('columns.panelLabel')) + '</div>' +
    TOGGLEABLE_COLUMNS_.map(function (col) {
      var checked = hiddenColumns_[col.name] ? '' : ' checked';
      return '<label class="dep-option"><input type="checkbox" class="column-visibility-checkbox" value="' + col.name + '"' + checked + '> ' + escapeHtml_(t(col.labelKey)) + '</label>';
    }).join('');

  panel.querySelectorAll('.column-visibility-checkbox').forEach(function (cb) {
    cb.addEventListener('change', function () {
      hiddenColumns_[cb.value] = !cb.checked;
      applyColumnVisibility_();
    });
  });
}

/** Reconstruit gantt.config.columns après un changement dans le panneau "Columns" (voir buildGanttColumns_). */
function applyColumnVisibility_() {
  gantt.config.columns = buildGanttColumns_();
  gantt.render();
  updateColumnsVisibilityButtonState_();
}

/**
 * Allume le bouton "Colonnes" dès qu'au moins une colonne est masquée —
 * même rôle que l'état actif du bouton "Détail" : un bouton réduit à son
 * icône ne dirait sinon rien du fait que la vue (et donc l'export) est
 * amputée d'une colonne.
 */
function updateColumnsVisibilityButtonState_() {
  var anyHidden = TOGGLEABLE_COLUMNS_.some(function (col) { return !!hiddenColumns_[col.name]; });
  document.getElementById('btnColumnsVisibility').classList.toggle('active', anyHidden);
}

function toggleArrowsVisible_() {
  linksVisible = !linksVisible;
  document.getElementById('btnToggleArrows').classList.toggle('active', linksVisible);
  document.getElementById('timeline').classList.toggle('gantt-links-hidden', !linksVisible);
}

/**
 * Affiche/masque le contenu de la colonne "Notes" à côté du nom de chaque
 * tâche sur le planning (voir buildTaskLabel_ / getTaskNoteValue_). Contrai-
 * rement aux liens (masqués en CSS), le texte des barres est régénéré par
 * les templates DHTMLX : un gantt.render() est nécessaire pour les rappeler.
 */
function toggleNotesVisible_() {
  notesVisible = !notesVisible;
  document.getElementById('btnToggleNotes').classList.toggle('active', notesVisible);
  gantt.render();
}

/**
 * Affiche/masque le chemin critique (scheduling.computeCriticalPath côté
 * serveur — voir gantt.templates.task_class/link_class pour les classes CSS
 * appliquées aux tâches et aux flèches de dépendance). Recalculé à chaque
 * activation plutôt que mis en cache côté client : le planning a pu changer
 * depuis la dernière fois, et le calcul est bon marché (fait déjà partie de
 * ce que getProjectData charge en mémoire).
 */
function toggleCriticalPathVisible_() {
  criticalPathVisible = !criticalPathVisible;
  var btn = document.getElementById('btnToggleCriticalPath');
  btn.classList.toggle('active', criticalPathVisible);

  if (!criticalPathVisible) {
    gantt.render();
    return;
  }

  btn.disabled = true;
  google.script.run
    .withSuccessHandler(function (res) {
      btn.disabled = false;
      criticalTaskIds_ = {};
      (res.criticalTaskIds || []).forEach(function (id) { criticalTaskIds_[id] = true; });
      criticalLinkKeys_ = {};
      (res.criticalLinks || []).forEach(function (link) { criticalLinkKeys_[link.source + '|' + link.target] = true; });
      gantt.render();
    })
    .withFailureHandler(function (err) {
      btn.disabled = false;
      criticalPathVisible = false;
      btn.classList.remove('active');
      showToast_(t('toast.criticalPathFailed') + errorMessage_(err), 'error');
    })
    .getCriticalPath();
}

/**
 * Affiche/masque tout le panneau de gauche (colonnes Task/Resource/Start/
 * Days définies dans gantt.config.columns) pour libérer toute la largeur
 * au profit du planning — option native DHTMLX (config.show_grid), pas
 * besoin de reconstruire un panneau maison.
 */
function toggleGridVisible_() {
  gridVisible = !gridVisible;
  document.getElementById('btnToggleGrid').classList.toggle('active', gridVisible);
  gantt.config.show_grid = gridVisible;
  gantt.render();
}

// ----------------------------------------------------------------------
// Modale de création / édition de tâche
// ----------------------------------------------------------------------
function wireModalEvents_() {
  document.getElementById('modalClose').addEventListener('click', closeTaskModal_);
  document.getElementById('modalCancel').addEventListener('click', closeTaskModal_);
  // Volontairement PAS de fermeture au clic sur l'overlay : un clic
  // accidentel en dehors de la modale fermait toute la saisie en cours
  // sans confirmation. On ne ferme plus que via "Annuler"/"X"/Enregistrer.
  document.getElementById('taskForm').addEventListener('submit', handleFormSubmit_);
  document.getElementById('btnDeleteTask').addEventListener('click', handleDeleteClick_);
}

/**
 * Échap ferme la modale/l'écran actuellement ouvert — utile notamment sur
 * l'écran de configuration, dont la boîte peut dépasser la hauteur de
 * l'écran (voir .config-box, overflow-y) et rendre le bouton "Annuler"
 * moins immédiatement visible. Ne ferme pas l'écran de configuration s'il
 * n'est pas annulable (premier réglage obligatoire d'un projet).
 */
function wireEscapeKey_() {
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (document.getElementById('modalOverlay').classList.contains('open')) {
      closeTaskModal_();
    } else if (document.getElementById('exportOverlay').classList.contains('open')) {
      closeExportModal_();
    } else if (document.getElementById('taskActionsOverlay').classList.contains('open')) {
      closeTaskActions_();
    } else if (document.getElementById('driftOverlay').classList.contains('open')) {
      document.getElementById('driftOverlay').classList.remove('open');
    } else if (document.getElementById('versionsOverlay').classList.contains('open')) {
      document.getElementById('versionsOverlay').classList.remove('open');
    } else if (!document.getElementById('adminPage').hidden &&
               document.getElementById('btnAdminBack').style.display !== 'none') {
      hideAdminPage_();
    }
  });
}

/**
 * @param {Object=} task Tâche à éditer, ou omis pour une création.
 * @param {Object=} presetDefaults Valeurs pré-remplies pour une création
 *   (ex: { parent } depuis le "+" de la colonne quickAdd — voir
 *   wireQuickAddButton_). Ignoré si `task` est fourni.
 */
function openTaskModal_(task, presetDefaults) {
  if (isReadOnly_ && !task) return; // pas de création en lecture seule (le bouton est déjà masqué, garde-fou)
  var isNew = !task;
  // Nommée `tk` (pas `t`) : `t` est la fonction globale de traduction (voir
  // bloc i18n en tête de fichier) — un nom de variable local `t` la
  // masquerait pour tout le reste de cette fonction.
  var tk = task
    ? Object.assign({}, task, { dependencies: (task.dependencies || []).slice(), tags: (task.tags || []).slice(), extra: Object.assign({}, task.extra) })
    : Object.assign({
        id: '', name: '', start: toIsoDate_(new Date()), end: toIsoDate_(addDays_(new Date(), 1)),
        progress: 0, dependencies: [], resource: '', tags: [], color: '', parent: '', locked: false, conflict: false, extra: {}
      }, presetDefaults || {});

  document.getElementById('modalTitle').textContent = isReadOnly_ ? t('modal.detailsTitle') : (isNew ? t('modal.newTitle') : t('modal.editTitle'));
  var form = document.getElementById('taskForm');
  form.innerHTML = buildFormFieldsHtml_(currentSchema, tk);
  form.dataset.taskId = tk.id;
  document.getElementById('btnDeleteTask').style.display = (isNew || isReadOnly_) ? 'none' : 'inline-flex';
  document.getElementById('btnSaveTask').style.display = isReadOnly_ ? 'none' : '';
  wireColorPicker_(form);
  wireResourcePicker_(form);
  wireTagsPicker_(form);
  wireDurationSync_(form);

  // Lecture seule : verrouille tout le formulaire d'un coup plutôt que de
  // propager un flag à chaque champ un par un — plus simple, et couvre
  // aussi les champs personnalisés générés dynamiquement.
  if (isReadOnly_) {
    form.querySelectorAll('input, select, textarea, button').forEach(function (el) { el.disabled = true; });
  }

  document.getElementById('modalOverlay').classList.add('open');
  document.getElementById('inputName').focus();
}

function closeTaskModal_() {
  document.getElementById('modalOverlay').classList.remove('open');
}

/**
 * Construit dynamiquement les champs du formulaire à partir du schéma
 * détecté côté serveur : seuls les champs correspondant à une colonne
 * réellement présente dans la feuille sont affichés, et toute colonne
 * "personnalisée" (extra) génère automatiquement un champ texte.
 */
// `tk` (pas `t`) : `t` est la fonction globale de traduction (voir bloc i18n
// en tête de fichier) — un paramètre local `t` la masquerait pour toute
// cette fonction, qui a justement besoin d'appeler t() partout.
function buildFormFieldsHtml_(schema, tk) {
  // Champs regroupés en sections repliables (<details>) pour éviter de
  // scroller dans la modale : voir section_().
  var html = '';
  var secAssign = '', secLinks = '', secNotes = '', secCustom = '';

  html += field_(t('field.name'), '<input type="text" id="inputName" name="name" value="' + attr_(tk.name) + '" required>');

  // Une tâche ayant déjà des sous-tâches est "sommaire" : ses dates et son
  // avancement sont dérivés de ses enfants (voir recomputeParentRollups_
  // côté serveur) et seraient de toute façon écrasés à l'enregistrement —
  // les champs restent visibles pour information, mais non éditables.
  var isSummary = !!(tk.id && taskHasChildren_(tk.id));
  var lockedAttr = isSummary ? ' disabled title="' + attr_(t('hint.summaryFieldsDisabled')) + '"' : '';

  html += '<div class="form-row">' +
            field_(t('field.startDate'), '<input type="date" id="inputStart" name="start" value="' + attr_(tk.start) + '" required' + lockedAttr + '>', true) +
            field_(t('field.endDate'), '<input type="date" id="inputEnd" name="end" value="' + attr_(tk.end) + '" required' + lockedAttr + '>', true) +
            field_(t('field.duration'), '<input type="number" id="inputDuration" min="0" step="1" value="' + attr_(daysBetween_(tk.start, tk.end)) + '"' + lockedAttr + '>', true) +
          '</div>';
  if (isSummary) {
    html += '<div class="field-hint">' + escapeHtml_(t('hint.summaryTask')) + '</div>';
  }

  if (schema.map.locked) {
    // Une tâche verrouillée n'est jamais déplacée par la cascade de
    // dépendances (voir cascadeSchedule_ côté serveur) — utile pour une
    // échéance externe fixe. Si une dépendance la viole malgré tout, le
    // conflit est signalé ici plutôt qu'ignoré en silence (voir
    // computeLockConflicts_/tk.conflict).
    html += field_(
      t('field.locked'),
      '<label class="dep-option"><input type="checkbox" id="inputLocked" name="locked"' + (tk.locked ? ' checked' : '') + (isSummary ? ' disabled' : '') + '> ' + escapeHtml_(t('field.lockedCheckbox')) + '</label>' +
      (tk.conflict ? '<div class="field-hint field-hint-warning">' + iconSvg_('alertTriangle') + ' ' + escapeHtml_(t('hint.conflict')) + '</div>' : '')
    );
  }

  if (schema.map.progress) {
    html += field_(t('field.progress'), '<input type="number" id="inputProgress" name="progress" min="0" max="100" step="5" value="' + attr_(tk.progress || 0) + '"' + lockedAttr + '>');
  }
  if (schema.map.resource) {
    secAssign += field_(t('field.resource'), buildResourcePickerHtml_(tk.resource));
  }
  if (schema.map.tags) {
    secAssign += field_(t('field.tags'), buildTagsPickerHtml_(tk.tags));
  }
  if (schema.map.color) {
    secAssign += field_(t('field.color'), buildColorPickerHtml_(tk.color));
  }

  if (schema.map.dependencies) {
    var others = Object.keys(currentTasksById)
      .map(function (id) { return currentTasksById[id]; })
      .filter(function (o) { return o.id !== tk.id; });

    // Une tâche sommaire ne peut pas dépendre directement d'une autre tâche
    // (voir addDependency/updateTask dans DataService.gs) : ses dates sont
    // exclusivement dérivées de ses enfants. On désactive les cases plutôt
    // que de laisser l'utilisateur cocher quelque chose qui échouera au
    // Save — les cases déjà cochées (données antérieures) restent visibles.
    var depsDisabledAttr = isSummary ? ' disabled' : '';
    var options = others.map(function (o) {
      var checked = tk.dependencies.indexOf(o.id) !== -1 ? ' checked' : '';
      return '<label class="dep-option"><input type="checkbox" value="' + attr_(o.id) + '"' + checked + depsDisabledAttr + '> ' +
             escapeHtml_(o.id) + ' — ' + escapeHtml_(o.name) + '</label>';
    }).join('');

    secLinks += field_(
      t('field.dependencies'),
      '<div id="dependenciesBox" class="dep-box">' + (options || '<em>' + escapeHtml_(t('hint.noOtherTasks')) + '</em>') + '</div>' +
      (isSummary ? '<div class="field-hint">' + escapeHtml_(t('hint.summaryDependencies')) + '</div>' : '')
    );
  }

  if (schema.map.parent) {
    var parentCandidates = Object.keys(currentTasksById)
      .map(function (id) { return currentTasksById[id]; })
      .filter(function (o) { return o.id !== tk.id && !isDescendantOfTask_(o.id, tk.id); });

    var parentOptionsHtml = '<option value="">' + escapeHtml_(t('field.parentNone')) + '</option>' + parentCandidates.map(function (o) {
      var selected = tk.parent === o.id ? ' selected' : '';
      return '<option value="' + attr_(o.id) + '"' + selected + '>' + escapeHtml_(o.id) + ' — ' + escapeHtml_(o.name) + '</option>';
    }).join('');

    secLinks += field_(
      t('field.parentTask'),
      '<select id="inputParent">' + parentOptionsHtml + '</select>' +
      '<div class="field-hint">' + escapeHtml_(t('hint.parentTask')) + '</div>'
    );
  }

  var notesHeader = findNotesHeader_(schema);
  (schema.extra || []).forEach(function (col) {
    var val = tk.extra && tk.extra[col.header] !== undefined ? tk.extra[col.header] : '';
    // La colonne "Notes" (voir NOTES_HEADER_SYNONYMS) reçoit un textarea plus
    // spacieux plutôt qu'un simple champ texte : c'est le seul champ
    // personnalisé destiné à du texte libre potentiellement long.
    var inputHtml = col.header === notesHeader
      ? '<textarea class="extra-field" data-header="' + attr_(col.header) + '" rows="4">' + escapeHtml_(val) + '</textarea>'
      : '<input type="text" class="extra-field" data-header="' + attr_(col.header) + '" value="' + attr_(val) + '">';
    if (col.header === notesHeader) secNotes += field_(escapeHtml_(col.header), inputHtml);
    else secCustom += field_(escapeHtml_(col.header), inputHtml);
  });

  // Général et Notes ouverts par défaut (nom/dates et description sont les
  // champs les plus édités) ; le reste est replié.
  var out = section_(t('section.general'), html, true);
  // Actions de backlog reliées (D-026), en lecture seule : ouverte s'il y en a.
  var linkedActions = tk.id ? (taskActions_[tk.id] || []) : [];
  if (tk.id && hasTaskActions_()) {
    out += section_(t('section.actions', { n: linkedActions.length }), taskActionsListHtml_(linkedActions), linkedActions.length > 0);
  }
  if (secAssign) out += section_(t('section.assignment'), secAssign, false);
  if (secLinks) out += section_(t('section.links'), secLinks, false);
  if (secNotes) out += section_(t('section.notes'), secNotes, true);
  if (secCustom) out += section_(t('section.custom'), secCustom, false);
  return out;
}

/** Section repliable de la modale de tâche (accordéon natif <details>/<summary>). */
function section_(title, bodyHtml, open) {
  return '<details class="form-section"' + (open ? ' open' : '') + '><summary>' + escapeHtml_(title) + '</summary>' +
         '<div class="form-section-body">' + bodyHtml + '</div></details>';
}

function field_(label, inputHtml, half) {
  return '<div class="form-field' + (half ? ' half' : '') + '"><label>' + label + '</label>' + inputHtml + '</div>';
}

/** Découpe une liste séparée par des virgules ("Alice, Bob") en tableau ['Alice','Bob'] — Resource et Tags partagent le même format de cellule. */
function splitCommaList_(str) {
  return String(str || '').split(',')
    .map(function (s) { return s.trim(); })
    .filter(function (s) { return s !== ''; });
}

/**
 * Sélecteur de ressource(s) assignée(s) à la tâche : une case à cocher
 * par ressource connue (lue depuis l'onglet "Resources", voir
 * getResourcesList_ côté serveur), pour permettre 1 à n ressources par
 * tâche. Si aucun onglet "Resources" n'a été trouvé, retombe sur un
 * simple champ texte libre plutôt que d'imposer une liste vide.
 */
function buildResourcePickerHtml_(currentValue) {
  if (!currentResourcesList.length) {
    return '<input type="text" id="inputResource" name="resource" value="' + attr_(currentValue) + '">';
  }

  var selected = splitCommaList_(currentValue);
  var options = currentResourcesList.map(function (name) {
    var checked = selected.indexOf(name) !== -1 ? ' checked' : '';
    return '<label class="dep-option"><input type="checkbox" class="resource-checkbox" value="' + attr_(name) + '"' + checked + '> ' + escapeHtml_(name) + '</label>';
  }).join('');

  return '<div class="dep-box">' + options + '</div>' +
         '<input type="hidden" id="inputResource" value="' + attr_(currentValue) + '">';
}

var DEFAULT_TAG_COLOR_ = '#eef1f5';

/** Couleur enregistrée pour ce tag (onglet "Tags", voir currentTagsList_) — gris neutre si le tag n'a pas encore de couleur assignée. */
function tagColor_(name) {
  var key = String(name || '').toLowerCase();
  for (var i = 0; i < currentTagsList_.length; i++) {
    if (currentTagsList_[i].name.toLowerCase() === key) return currentTagsList_[i].color || DEFAULT_TAG_COLOR_;
  }
  return DEFAULT_TAG_COLOR_;
}

/** Noir ou blanc selon la luminance perçue du fond — garde le texte de l'étiquette lisible quelle que soit la couleur choisie. */
function tagTextColor_(hexColor) {
  var hex = String(hexColor || '').replace('#', '');
  if (hex.length !== 6) return '#1f2937';
  var r = parseInt(hex.substring(0, 2), 16);
  var g = parseInt(hex.substring(2, 4), 16);
  var b = parseInt(hex.substring(4, 6), 16);
  var luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6 ? '#1f2937' : '#ffffff';
}

/** Étiquette colorée d'un tag (grille Gantt, aperçu de la modale) — voir .tag-chip dans styles.css. */
function tagChipHtml_(name) {
  var color = tagColor_(name);
  return '<span class="tag-chip" style="background:' + attr_(color) + ';color:' + attr_(tagTextColor_(color)) + ';">' +
    escapeHtml_(name) + '</span>';
}

/** Tags déjà utilisés sur au moins une tâche du projet courant, triés — sert de base au panneau "Filtrer par tag" (filtrer sur un tag inutilisé ne donnerait jamais de résultat). */
function computeKnownTags_() {
  var seen = {};
  var tags = [];
  Object.keys(currentTasksById).forEach(function (id) {
    (currentTasksById[id].tags || []).forEach(function (tag) {
      var key = tag.toLowerCase();
      if (!seen[key]) { seen[key] = true; tags.push(tag); }
    });
  });
  return tags.sort(function (a, b) { return a.localeCompare(b); });
}

/**
 * Tags proposés en suggestion dans le champ de la modale de tâche : le
 * registre "Tags" (currentTagsList_, alimenté par l'écran d'administration
 * et par ensureTagsRegistered côté serveur) complété par computeKnownTags_
 * en garde-fou. Sans currentTagsList_, un tag créé depuis l'écran "Tags"
 * mais pas encore posé sur une tâche n'apparaissait jamais dans la liste
 * (issue #102) — seuls les tags déjà présents sur une tâche chargée
 * ressortaient de computeKnownTags_.
 */
function computeTagSuggestions_() {
  var seen = {};
  var tags = [];
  currentTagsList_.forEach(function (tagDef) {
    var key = tagDef.name.toLowerCase();
    if (!seen[key]) { seen[key] = true; tags.push(tagDef.name); }
  });
  computeKnownTags_().forEach(function (tag) {
    var key = tag.toLowerCase();
    if (!seen[key]) { seen[key] = true; tags.push(tag); }
  });
  return tags.sort(function (a, b) { return a.localeCompare(b); });
}

/**
 * Sélecteur de tags : une case à cocher par tag existant (registre "Tags"
 * + tags déjà posés ailleurs dans le projet, voir computeTagSuggestions_),
 * à la manière de buildResourcePickerHtml_ — un vrai menu listant tous les
 * tags existants (issue #104), plutôt qu'un champ texte dont
 * l'autocomplétion <datalist> ne se déclenchait qu'après une virgule et
 * n'affichait donc jamais la liste complète. Un champ texte libre en
 * complément permet de créer un nouveau tag à la volée (issue #91), coché
 * automatiquement dans la liste une fois ajouté.
 */
function buildTagsPickerHtml_(currentTags) {
  var selected = currentTags || [];
  var suggestions = computeTagSuggestions_();
  var seen = {};
  suggestions.forEach(function (tag) { seen[tag.toLowerCase()] = true; });
  selected.forEach(function (tag) {
    if (!seen[tag.toLowerCase()]) { seen[tag.toLowerCase()] = true; suggestions.push(tag); }
  });
  suggestions.sort(function (a, b) { return a.localeCompare(b); });

  var selectedKeys = {};
  selected.forEach(function (tag) { selectedKeys[tag.toLowerCase()] = true; });

  var options = suggestions.map(function (tag) {
    var checked = selectedKeys[tag.toLowerCase()] ? ' checked' : '';
    return '<label class="dep-option"><input type="checkbox" class="tag-checkbox" value="' + attr_(tag) + '"' + checked + '> ' + tagChipHtml_(tag) + '</label>';
  }).join('');

  return '<div class="dep-box" id="tagsCheckboxBox">' + options + '</div>' +
         '<input type="text" id="inputNewTag" placeholder="' + attr_(t('field.tagsPlaceholder')) + '">' +
         '<input type="hidden" id="inputTags" name="tags" value="' + attr_(selected.join(', ')) + '">' +
         '<div id="tagsChipPreview" class="tags-chip-preview">' + selected.map(tagChipHtml_).join('') + '</div>' +
         '<div class="field-hint">' + escapeHtml_(t('hint.tags')) + '</div>';
}

/**
 * Câble le sélecteur de tags (buildTagsPickerHtml_) : chaque case cochée/
 * décochée met à jour le champ caché #inputTags (lu par handleFormSubmit_
 * comme les autres champs) et l'aperçu #tagsChipPreview, qui garde sa
 * couleur si le tag est déjà connu (currentTagsList_), sinon la couleur
 * par défaut jusqu'à l'enregistrement (auto-assignée côté serveur, voir
 * ensureTagsRegistered).
 *
 * #inputNewTag permet de créer un tag à la volée (issue #91) : Entrée ou
 * perte de focus l'ajoute — coché — à la liste de cases existante si le
 * nom correspond déjà à un tag connu (comparaison insensible à la casse),
 * sinon une nouvelle case est ajoutée dynamiquement au #tagsCheckboxBox.
 */
function wireTagsPicker_(form) {
  var input = form.querySelector('#inputTags');
  var preview = form.querySelector('#tagsChipPreview');
  var box = form.querySelector('#tagsCheckboxBox');
  var newTagInput = form.querySelector('#inputNewTag');
  if (!input || !preview) return;

  function checkboxes() {
    return box ? box.querySelectorAll('.tag-checkbox') : [];
  }

  function findCheckbox(name) {
    var key = name.toLowerCase();
    var cbs = checkboxes();
    for (var i = 0; i < cbs.length; i++) {
      if (cbs[i].value.toLowerCase() === key) return cbs[i];
    }
    return null;
  }

  function commit() {
    var tags = [];
    checkboxes().forEach(function (cb) { if (cb.checked) tags.push(cb.value); });
    input.value = tags.join(', ');
    preview.innerHTML = tags.map(tagChipHtml_).join('');
  }

  checkboxes().forEach(function (cb) { cb.addEventListener('change', commit); });

  function addNewTag() {
    var name = newTagInput.value.trim();
    if (!name) return;
    newTagInput.value = '';
    var existing = findCheckbox(name);
    if (existing) {
      existing.checked = true;
    } else if (box) {
      box.insertAdjacentHTML('beforeend', '<label class="dep-option"><input type="checkbox" class="tag-checkbox" value="' + attr_(name) + '" checked> ' + tagChipHtml_(name) + '</label>');
      var added = findCheckbox(name);
      if (added) added.addEventListener('change', commit);
    }
    commit();
  }

  if (newTagInput) {
    newTagInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); addNewTag(); }
    });
    newTagInput.addEventListener('blur', addNewTag);
  }
}

/**
 * Synchronise Start/End/Duration dans le formulaire : modifier l'un des
 * trois recalcule automatiquement un des deux autres. La durée n'est
 * qu'un champ de confort côté client — elle n'est jamais envoyée au
 * serveur (voir handleFormSubmit_) ; "end - start" reste la seule source
 * de vérité, comme partout ailleurs dans l'app (cascadeSchedule_ côté
 * serveur calcule et préserve la durée de la même façon).
 */
function wireDurationSync_(form) {
  var start = form.querySelector('#inputStart');
  var end = form.querySelector('#inputEnd');
  var duration = form.querySelector('#inputDuration');
  if (!start || !end || !duration) return;

  start.addEventListener('change', function () {
    if (!start.value) return;
    if (duration.value !== '') {
      end.value = toIsoDate_(addDays_(isoToDateObj_(start.value), Number(duration.value) || 0));
    } else if (end.value) {
      duration.value = Math.max(0, daysBetween_(start.value, end.value));
    }
  });

  end.addEventListener('change', function () {
    if (!start.value || !end.value) return;
    duration.value = Math.max(0, daysBetween_(start.value, end.value));
  });

  duration.addEventListener('change', function () {
    if (!start.value || duration.value === '') return;
    var days = Math.max(0, Number(duration.value) || 0);
    duration.value = days;
    end.value = toIsoDate_(addDays_(isoToDateObj_(start.value), days));
  });
}

/** Câble les cases à cocher du sélecteur de ressources pour synchroniser le champ caché #inputResource. */
function wireResourcePicker_(form) {
  var hidden = form.querySelector('#inputResource');
  var checkboxes = form.querySelectorAll('.resource-checkbox');
  if (!hidden || !checkboxes.length) return; // pas de liste "Resources" : champ texte libre, rien à câbler

  function sync() {
    var values = [];
    checkboxes.forEach(function (cb) { if (cb.checked) values.push(cb.value); });
    hidden.value = values.join(', ');
  }
  checkboxes.forEach(function (cb) { cb.addEventListener('change', sync); });
}

/** Palette de couleurs prédéfinies + option personnalisée (voir wireColorPicker_). */
function buildColorPickerHtml_(currentColor) {
  var isPreset = COLOR_PRESETS.indexOf(currentColor) !== -1;
  var swatches = COLOR_PRESETS.map(function (c) {
    var selected = currentColor === c ? ' selected' : '';
    return '<button type="button" class="color-swatch' + selected + '" data-color="' + c + '" style="background:' + c + ';" title="' + c + '"></button>';
  }).join('');

  var customIsSelected = !!currentColor && !isPreset;
  var customStyle = customIsSelected ? ' style="background:' + attr_(currentColor) + ';"' : '';

  return '<div class="color-picker" id="colorPicker">' +
           swatches +
           '<button type="button" class="color-swatch color-swatch-custom' + (customIsSelected ? ' selected' : '') + '" id="colorCustomSwatch" title="' + attr_(t('color.custom')) + '"' + customStyle + '>' +
             (customIsSelected ? '' : '+') +
           '</button>' +
           '<input type="color" id="colorCustomInput" class="color-custom-input" tabindex="-1" value="' + attr_(currentColor || '#4f8cff') + '">' +
         '</div>' +
         '<input type="hidden" id="inputColor" value="' + attr_(currentColor || '') + '">';
}

/** Câble les interactions du sélecteur de couleur inséré par buildColorPickerHtml_. */
function wireColorPicker_(form) {
  var picker = form.querySelector('#colorPicker');
  if (!picker) return;
  var hidden = form.querySelector('#inputColor');
  var customInput = form.querySelector('#colorCustomInput');
  var customBtn = form.querySelector('#colorCustomSwatch');

  picker.querySelectorAll('.color-swatch:not(.color-swatch-custom)').forEach(function (btn) {
    btn.addEventListener('click', function () {
      picker.querySelectorAll('.color-swatch').forEach(function (b) { b.classList.remove('selected'); });
      btn.classList.add('selected');
      hidden.value = btn.dataset.color;
      customBtn.style.background = '';
      customBtn.textContent = '+';
    });
  });

  customBtn.addEventListener('click', function () { customInput.click(); });
  customInput.addEventListener('input', function () {
    picker.querySelectorAll('.color-swatch').forEach(function (b) { b.classList.remove('selected'); });
    customBtn.classList.add('selected');
    customBtn.style.background = customInput.value;
    customBtn.textContent = '';
    hidden.value = customInput.value;
  });
}

function handleFormSubmit_(e) {
  e.preventDefault();
  if (isReadOnly_) return; // garde-fou : le bouton Save est déjà masqué/désactivé en lecture seule
  var form = e.target;
  var id = form.dataset.taskId || '';

  var extra = {};
  form.querySelectorAll('.extra-field').forEach(function (el) { extra[el.dataset.header] = el.value; });

  var dependencies = [];
  form.querySelectorAll('#dependenciesBox input[type="checkbox"]:checked').forEach(function (el) {
    dependencies.push(el.value);
  });

  var byId = function (elId) { return document.getElementById(elId); };
  var payload = {
    id: id,
    name: byId('inputName').value,
    start: byId('inputStart').value,
    end: byId('inputEnd').value,
    progress: byId('inputProgress') ? Number(byId('inputProgress').value) : 0,
    resource: byId('inputResource') ? byId('inputResource').value : '',
    tags: byId('inputTags') ? splitCommaList_(byId('inputTags').value) : [],
    color: byId('inputColor') ? byId('inputColor').value : '',
    parent: byId('inputParent') ? byId('inputParent').value : '',
    locked: byId('inputLocked') ? byId('inputLocked').checked : false,
    dependencies: dependencies,
    extra: extra
  };

  if (payload.end < payload.start) {
    showToast_(t('toast.endBeforeStart'), 'error');
    return;
  }

  saveTaskOptimistic_(payload, !id);
}

/**
 * Créer/modifier passent par notre modale (pas d'interaction directe sur
 * le Gantt) : on peut se permettre une reconstruction complète de la vue
 * après chaque changement (renderGanttFromState_), plus simple et plus
 * sûre qu'un correctif incrémental — la hiérarchie peut changer (une
 * tâche déplacée vers un nouveau parent), ce qui se gère naturellement
 * lors d'une reconstruction complète.
 */
function saveTaskOptimistic_(payload, isNew) {
  closeTaskModal_();
  setSaveStatus_('saving');

  if (isNew) {
    var tempId = '__temp_' + Date.now();
    var optimisticTask = Object.assign({ dependencies: payload.dependencies || [] }, payload, { id: tempId, _order: Object.keys(currentTasksById).length });
    currentTasksById[tempId] = optimisticTask;
    renderGanttFromState_();

    google.script.run
      .withSuccessHandler(function (created) {
        delete currentTasksById[tempId];
        created._order = optimisticTask._order;
        currentTasksById[created.id] = created;
        renderGanttFromState_();
        applyCascadedUpdates_(created.cascaded);
        applyConflictUpdates_(created.conflicts);
        setSaveStatus_('saved');
      })
      .withFailureHandler(function (err) {
        delete currentTasksById[tempId];
        renderGanttFromState_();
        setSaveStatus_('error');
        showToast_(t('toast.createFailed') + errorMessage_(err), 'error');
      })
      .createTask(payload);
  } else {
    var previous = Object.assign({}, currentTasksById[payload.id]);
    var optimistic = Object.assign({}, previous, payload);
    currentTasksById[payload.id] = optimistic;
    renderGanttFromState_();

    google.script.run
      .withSuccessHandler(function (updated) {
        updated._order = previous._order;
        currentTasksById[updated.id] = updated;
        renderGanttFromState_();
        applyCascadedUpdates_(updated.cascaded);
        applyConflictUpdates_(updated.conflicts);
        setSaveStatus_('saved');
      })
      .withFailureHandler(function (err) {
        currentTasksById[previous.id] = previous;
        renderGanttFromState_();
        setSaveStatus_('error');
        showToast_(t('toast.updateFailed') + errorMessage_(err), 'error');
      })
      .updateTask(payload);
  }
}

function handleDeleteClick_() {
  var id = document.getElementById('taskForm').dataset.taskId;
  if (id) deleteTaskWithConfirm_(id);
}

/** Suppression depuis la modale, la corbeille de la grille ou la touche Suppr. */
function deleteTaskWithConfirm_(id) {
  if (isReadOnly_) return; // garde-fou : boutons masqués et touche ignorée en lecture seule
  if (!id || !currentTasksById[id]) return;

  // La suppression est en cascade côté serveur (sous-tâches, récursivement
  // — voir deleteTask dans DataService.gs) : on prévient l'utilisateur et
  // on retire tout de suite tout le sous-arbre optimiste, pas seulement
  // la tâche cliquée.
  var idsToDelete = collectDescendantIdsClient_(id);
  var message = idsToDelete.length > 1
    ? t('toast.deleteConfirmMulti', { n: idsToDelete.length - 1 })
    : t('toast.deleteConfirmSingle');
  if (!confirm(message)) return;

  closeTaskModal_();
  var backup = {};
  idsToDelete.forEach(function (deleteId) {
    backup[deleteId] = currentTasksById[deleteId];
    delete currentTasksById[deleteId];
  });
  renderGanttFromState_();
  setSaveStatus_('saving');

  google.script.run
    .withSuccessHandler(function (result) {
      applyCascadedUpdates_(result && result.cascaded); // rollup de l'ancien parent, s'il y en avait un
      applyConflictUpdates_(result && result.conflicts);
      setSaveStatus_('saved');
    })
    .withFailureHandler(function (err) {
      Object.keys(backup).forEach(function (deleteId) { currentTasksById[deleteId] = backup[deleteId]; });
      renderGanttFromState_();
      setSaveStatus_('error');
      showToast_(t('toast.deleteFailed') + errorMessage_(err), 'error');
    })
    .deleteTask(id);
}

// ----------------------------------------------------------------------
// Barre d'outils
// ----------------------------------------------------------------------
function wireToolbarEvents_() {
  // Mode lecture seule : pas de création de tâche, pas de changement de
  // feuille source (action "admin" qui affecterait tout le monde) — le
  // reste (recherche, zoom, notes, export, niveau de détail...) reste
  // utilisable,
  // ce sont de pures vues, sans écriture. isReadOnly_ est relu au clic
  // (pas seulement ici, au câblage) car son statut peut changer après un
  // changement de projet (voir applyReadOnlyMode_/onProjectReady_).
  document.getElementById('btnNewTask').addEventListener('click', function () {
    if (!isReadOnly_) openTaskModal_(null);
  });
  applyReadOnlyMode_();
  document.getElementById('btnToggleArrows').addEventListener('click', toggleArrowsVisible_);
  document.getElementById('btnToggleNotes').addEventListener('click', toggleNotesVisible_);
  document.getElementById('btnToggleCriticalPath').addEventListener('click', toggleCriticalPathVisible_);
  document.getElementById('btnToggleGrid').addEventListener('click', toggleGridVisible_);
  document.getElementById('btnZoomIn').addEventListener('click', function () { changeZoom_(-1); });
  document.getElementById('btnZoomOut').addEventListener('click', function () { changeZoom_(1); });
  document.getElementById('btnToday').addEventListener('click', function () {
    refreshTodayMarker_();
    gantt.showDate(new Date());
  });
  document.getElementById('btnRefresh').addEventListener('click', function () { loadProjectData_(true); });
  document.getElementById('btnExportPng').addEventListener('click', openExportModal_);
  wireSearchInput_();
  wireTagFilterEvents_();
  wireDetailLevelEvents_();
  wireColumnsVisibilityEvents_();
  wireExportModalEvents_();
  wireTaskActionsEvents_();
  wireVersionsEvents_();
}

/**
 * Applique le profil courant : admin/editor peuvent éditer le Gantt, seul
 * admin ouvre l'administration, viewer reste strictement en lecture seule.
 */
function applyReadOnlyMode_() {
  gantt.config.readonly = isReadOnly_;
  document.getElementById('btnNewTask').style.display = isReadOnly_ ? 'none' : '';
  document.getElementById('btnSwitchProject').style.display = (canAdminister_ && currentProjectInfo) ? '' : 'none';
  gantt.config.columns = buildGanttColumns_();
  gantt.render();
}

// ----------------------------------------------------------------------
// Export du planning en image PNG (voir btnExportPng) : capture 100% côté
// navigateur (html2canvas), rien n'est envoyé à un service tiers — à la
// différence de l'API d'export cloud native de DHTMLX. L'utilisateur choisit
// une plage de dates indépendante du zoom/défilement courant à l'écran (le
// niveau de zoom affiché n'est pas forcément celui qu'on veut pour l'export) :
// on bascule temporairement gantt.config.start_date/end_date sur cette plage,
// on agrandit #timeline pour qu'elle tienne entière sans aucun défilement
// (DHTMLX redimensionne alors tout seul son rendu interne pour remplir ce nouvel
// espace, via son propre ResizeObserver), on capture, puis on restaure tout.
// ----------------------------------------------------------------------
// ----------------------------------------------------------------------
// Actions de backlog reliées aux tâches (D-026) : lues dans MyAssistant_Data
// après le planning (jamais bloquantes), affichées en colonne « Actions »
// et en liste au clic. Lecture seule : on les modifie dans backlog.
// ----------------------------------------------------------------------
var taskActions_ = {};

function hasTaskActions_() {
  return Object.keys(taskActions_).length > 0;
}

function loadTaskActions_() {
  google.script.run
    .withSuccessHandler(function (res) {
      var had = hasTaskActions_();
      taskActions_ = (res && res.byTask) || {};
      if (res && res.error) showToast_(t('actions.loadError') + res.error, 'error');
      // La colonne apparaît ou disparaît : il faut reconstruire les colonnes ; sinon un rendu suffit.
      if (had !== hasTaskActions_()) {
        gantt.config.columns = buildGanttColumns_();
      }
      gantt.render();
    })
    .withFailureHandler(function () { /* ancien déploiement sans getTaskActions : rien à montrer */ })
    .getTaskActions();
}

function taskActionStats_(list) {
  var stats = { open: 0, late: 0, blocked: 0, done: 0 };
  list.forEach(function (a) {
    if (a.done) stats.done++; else stats.open++;
    if (a.late) stats.late++;
    if (a.blocked) stats.blocked++;
  });
  return stats;
}

/** Pastille de la colonne « Actions » : nombre d'actions ouvertes, rouge si l'une est en retard ou bloquée. */
function taskActionsBadge_(task) {
  var list = taskActions_[task.id];
  if (!list || !list.length) return '';
  var s = taskActionStats_(list);
  var cls = s.late || s.blocked ? 'alert' : (s.open ? 'open' : 'done');
  return '<span class="task-actions-badge ' + cls + '" data-task-id="' + attr_(task.id) + '" title="' + attr_(t('actions.badgeTitle', s)) + '">' +
    (s.open ? s.open : '✓') + (s.late || s.blocked ? ' !' : '') + '</span>';
}

function openTaskActions_(taskId) {
  var task = currentTasksById[taskId];
  var list = taskActions_[taskId] || [];
  document.getElementById('taskActionsTitle').textContent = t('actions.title', { task: task ? task.name : taskId });
  document.getElementById('taskActionsBody').innerHTML = taskActionsListHtml_(list);
  document.getElementById('taskActionsOverlay').classList.add('open');
}

/** Liste des actions liées (modale du badge et section du formulaire de tâche). */
function taskActionsListHtml_(list) {
  return list.length
    ? '<ul class="task-actions-list">' + list.map(function (a) {
        var flags = [];
        if (a.late) flags.push('<span class="ta-flag late">' + escapeHtml_(t('actions.late')) + '</span>');
        if (a.blocked) flags.push('<span class="ta-flag blocked">' + escapeHtml_(t('actions.blocked')) + '</span>');
        if (a.done) flags.push('<span class="ta-flag done">' + escapeHtml_(t('actions.done')) + '</span>');
        return '<li class="' + (a.done ? 'is-done' : '') + '">' +
          '<div class="ta-main">' + escapeHtml_(a.description) + ' ' + flags.join(' ') + '</div>' +
          '<div class="ta-meta">' + [a.id, a.priority, a.status, a.owner, a.dueDate].filter(Boolean).map(escapeHtml_).join(' · ') + '</div>' +
          '</li>';
      }).join('') + '</ul>'
    : '<p class="field-hint">' + escapeHtml_(t('actions.none')) + '</p>';
}

function closeTaskActions_() {
  document.getElementById('taskActionsOverlay').classList.remove('open');
}

function wireTaskActionsEvents_() {
  document.getElementById('taskActionsClose').addEventListener('click', closeTaskActions_);
  document.getElementById('taskActionsOverlay').addEventListener('click', function (e) {
    if (e.target === this) closeTaskActions_();
  });
}

// ----------------------------------------------------------------------
// Versions figées (figeage) et dérive : le serveur enregistre l'état des
// tâches dans l'onglet « Versions » ; comparer à une version ajoute la
// colonne « Écart », une barre grise par tâche aux dates de la version et
// un bandeau de synthèse. Les actions de backlog liées en retard ou
// bloquées expliquent ce qui glisse.
// ----------------------------------------------------------------------
var versions_ = [];
var activeDrift_ = null;

function formatShortDate_(iso) {
  var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
  return m ? m[3] + '/' + m[2] + '/' + m[1] : '';
}

function signedDays_(n) {
  return t('drift.days', { n: (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n) });
}

function driftCell_(task) {
  var d = activeDrift_ && activeDrift_.byTask[task.id];
  if (!d) return '';
  if (d.status === 'added') return '<span class="drift-badge added" title="' + attr_(t('drift.newTitle')) + '">' + escapeHtml_(t('drift.new')) + '</span>';
  if (!d.endShift) return '';
  return '<span class="drift-badge ' + (d.endShift > 0 ? 'late' : 'early') + '" title="' +
    attr_(t('drift.shiftTitle', { start: formatShortDate_(d.baseStart), end: formatShortDate_(d.baseEnd) })) + '">' + escapeHtml_(signedDays_(d.endShift)) + '</span>';
}

/**
 * Barre grise sous chaque tâche, aux dates de la version comparée. Dessinée
 * à la main dans la zone des barres : addTaskLayer n'existe pas dans
 * l'édition gratuite de DHTMLX. Redessinée à chaque rendu du Gantt.
 */
function drawBaselines_() {
  var container = gantt.$task_bars || gantt.$task_data;
  if (!container) return;
  Array.prototype.slice.call(container.querySelectorAll('.baseline-bar')).forEach(function (el) { el.parentNode.removeChild(el); });
  if (!activeDrift_) return;
  var fragment = document.createDocumentFragment();
  gantt.eachTask(function (task) {
    var d = activeDrift_.byTask[task.id];
    if (!d || !d.baseStart || !d.baseEnd || !gantt.isTaskVisible(task.id)) return;
    var start = isoToDateObj_(d.baseStart);
    var end = gantt.date.add(isoToDateObj_(d.baseEnd), 1, 'day');
    var pos = gantt.getTaskPosition(task, start, end);
    var el = document.createElement('div');
    el.className = 'baseline-bar';
    el.style.left = pos.left + 'px';
    el.style.width = Math.max(pos.width, 4) + 'px';
    el.style.top = (pos.top + (pos.rowHeight || gantt.config.row_height) - 6) + 'px';
    fragment.appendChild(el);
  });
  container.appendChild(fragment);
}

function applyDrift_(drift) {
  var had = !!activeDrift_;
  activeDrift_ = drift;
  if (had !== !!activeDrift_) gantt.config.columns = buildGanttColumns_();
  renderDriftBar_();
  gantt.render();
}

function renderDriftBar_() {
  var bar = document.getElementById('driftBar');
  if (!activeDrift_) { bar.hidden = true; return; }
  var s = activeDrift_.summary;
  document.getElementById('driftSummary').textContent = t('drift.summary', {
    name: activeDrift_.version.name,
    shift: signedDays_(s.endShift),
    from: formatShortDate_(s.baselineEnd),
    to: formatShortDate_(s.currentEnd),
    slipped: s.slipped,
    added: s.added,
    removed: s.removed
  });
  bar.classList.toggle('late', s.endShift > 0);
  bar.hidden = false;
}

function compareWithVersion_(versionId) {
  google.script.run
    .withSuccessHandler(function (drift) {
      applyDrift_(drift);
      renderVersionsTree_();
    })
    .withFailureHandler(function (err) { showToast_(t('versions.loadError') + (err && err.message || err), 'error'); })
    .getVersionDrift(versionId);
}

/** Après un rechargement du planning, la comparaison en cours est recalculée. */
function refreshDrift_() {
  if (activeDrift_) compareWithVersion_(activeDrift_.version.id);
}

function loadVersions_() {
  google.script.run
    .withSuccessHandler(function (list) {
      versions_ = list || [];
      renderVersionsTree_();
    })
    .withFailureHandler(function (err) { showToast_(t('versions.loadError') + (err && err.message || err), 'error'); })
    .listVersions();
}

/** Versions en arbre : chaque version sous sa parente, dans l'ordre de figeage. */
function renderVersionsTree_() {
  var box = document.getElementById('versionsTree');
  if (!versions_.length) {
    box.innerHTML = '<p class="field-hint">' + escapeHtml_(t('versions.none')) + '</p>';
    return;
  }
  var known = {};
  versions_.forEach(function (v) { known[v.id] = true; });
  var children = {};
  versions_.forEach(function (v) {
    var key = v.parentId && known[v.parentId] ? v.parentId : '';
    (children[key] = children[key] || []).push(v);
  });
  var activeId = activeDrift_ ? activeDrift_.version.id : '';
  function render(parentId, depth) {
    return (children[parentId] || []).map(function (v) {
      var active = v.id === activeId;
      return '<div class="version-node' + (active ? ' active' : '') + '" style="margin-left:' + (depth * 22) + 'px">' +
        '<div class="version-main">' +
          '<div class="version-name">' + (depth ? '└ ' : '') + escapeHtml_(v.name) + '</div>' +
          '<div class="version-meta">' + escapeHtml_(t('versions.meta', { id: v.id, date: formatShortDate_(v.frozenAt), by: (v.frozenBy || '').split('@')[0], count: v.taskCount })) + '</div>' +
          (v.note ? '<div class="version-note">' + escapeHtml_(v.note) + '</div>' : '') +
        '</div>' +
        '<button type="button" class="btn ' + (active ? 'btn-primary' : 'btn-ghost') + ' version-compare" data-version-id="' + attr_(v.id) + '">' +
          escapeHtml_(t(active ? 'versions.comparing' : 'versions.compare')) + '</button>' +
        '</div>' + render(v.id, depth + 1);
    }).join('');
  }
  box.innerHTML = render('', 0);
}

function openVersions_() {
  document.getElementById('freezeForm').style.display = isReadOnly_ ? 'none' : '';
  renderVersionsTree_();
  loadVersions_();
  document.getElementById('versionsOverlay').classList.add('open');
}

function handleFreeze_(e) {
  e.preventDefault();
  var btn = document.getElementById('btnFreeze');
  btn.disabled = true;
  google.script.run
    .withSuccessHandler(function (v) {
      btn.disabled = false;
      document.getElementById('freezeName').value = '';
      document.getElementById('freezeNote').value = '';
      showToast_(t('versions.frozen', { name: v.name, count: v.taskCount }), 'success');
      loadVersions_();
    })
    .withFailureHandler(function (err) {
      btn.disabled = false;
      showToast_(t('versions.loadError') + (err && err.message || err), 'error');
    })
    .freezeVersion({ name: document.getElementById('freezeName').value, note: document.getElementById('freezeNote').value });
}

/** Détail : tâches qui finissent plus tard, de la plus en retard à la moins, avec leurs actions en retard ou bloquées. */
function openDriftDetails_() {
  if (!activeDrift_) return;
  var rows = Object.keys(activeDrift_.byTask)
    .map(function (id) { return { id: id, d: activeDrift_.byTask[id] }; })
    .filter(function (r) { return r.d.endShift > 0; })
    .sort(function (a, b) { return b.d.endShift - a.d.endShift; });
  var html = '<h3 class="drift-h">' + escapeHtml_(t('drift.slippedHeader')) + '</h3>';
  html += rows.length ? '<ul class="task-actions-list">' + rows.map(function (r) {
    var task = currentTasksById[r.id];
    var s = taskActionStats_(taskActions_[r.id] || []);
    var why = s.late || s.blocked
      ? '<a href="#" class="drift-why" data-task-id="' + attr_(r.id) + '">' + escapeHtml_(t('drift.actions', s)) + '</a>'
      : escapeHtml_(t('drift.noActions'));
    return '<li><div class="ta-main">' + escapeHtml_(task ? task.name : r.id) + ' <span class="drift-badge late">' + escapeHtml_(signedDays_(r.d.endShift)) + '</span></div>' +
      '<div class="ta-meta">' + escapeHtml_(formatShortDate_(r.d.baseEnd) + ' → ' + formatShortDate_(task ? task.end : '')) + ' · ' + why + '</div></li>';
  }).join('') + '</ul>' : '<p class="field-hint">' + escapeHtml_(t('drift.noSlip')) + '</p>';
  if (activeDrift_.removed.length) {
    html += '<h3 class="drift-h">' + escapeHtml_(t('drift.removedHeader')) + '</h3><ul class="task-actions-list">' +
      activeDrift_.removed.map(function (b) { return '<li><div class="ta-main">' + escapeHtml_(b.name) + '</div><div class="ta-meta">' + escapeHtml_(formatShortDate_(b.start) + ' → ' + formatShortDate_(b.end)) + '</div></li>'; }).join('') + '</ul>';
  }
  document.getElementById('driftTitle').textContent = t('drift.title', { name: activeDrift_.version.name });
  document.getElementById('driftBody').innerHTML = html;
  document.getElementById('driftOverlay').classList.add('open');
}

function wireVersionsEvents_() {
  var overlay = document.getElementById('versionsOverlay');
  var driftOverlay = document.getElementById('driftOverlay');
  document.getElementById('btnVersions').addEventListener('click', openVersions_);
  document.getElementById('versionsClose').addEventListener('click', function () { overlay.classList.remove('open'); });
  overlay.addEventListener('click', function (e) { if (e.target === this) overlay.classList.remove('open'); });
  document.getElementById('freezeForm').addEventListener('submit', handleFreeze_);
  document.getElementById('versionsTree').addEventListener('click', function (e) {
    var btn = e.target.closest('.version-compare');
    if (!btn) return;
    var id = btn.getAttribute('data-version-id');
    if (activeDrift_ && activeDrift_.version.id === id) { applyDrift_(null); renderVersionsTree_(); return; }
    compareWithVersion_(id);
  });
  document.getElementById('btnDriftStop').addEventListener('click', function () { applyDrift_(null); });
  document.getElementById('btnDriftDetails').addEventListener('click', openDriftDetails_);
  document.getElementById('driftClose').addEventListener('click', function () { driftOverlay.classList.remove('open'); });
  driftOverlay.addEventListener('click', function (e) { if (e.target === this) driftOverlay.classList.remove('open'); });
  document.getElementById('driftBody').addEventListener('click', function (e) {
    var link = e.target.closest('.drift-why');
    if (!link) return;
    e.preventDefault();
    driftOverlay.classList.remove('open');
    openTaskActions_(link.getAttribute('data-task-id'));
  });
}

function wireExportModalEvents_() {
  document.getElementById('exportModalClose').addEventListener('click', closeExportModal_);
  document.getElementById('exportModalCancel').addEventListener('click', closeExportModal_);
  document.getElementById('exportOverlay').addEventListener('click', function (e) {
    if (e.target === this) closeExportModal_();
  });
  document.getElementById('btnExportConfirm').addEventListener('click', handleExportConfirm_);
}

/**
 * Ouvre la modale d'export, pré-remplie avec la plage couvrant tout le
 * planning — y compris les tâches repliées par le panneau "Détail" : elles
 * restent représentées à l'écran par la barre agrégée de leur parent, donc
 * leurs dates comptent toujours dans la plage à capturer.
 */
function openExportModal_() {
  var minStart = null, maxEnd = null;
  Object.keys(currentTasksById).forEach(function (id) {
    var task = currentTasksById[id];
    if (!minStart || task.start < minStart) minStart = task.start;
    if (!maxEnd || task.end > maxEnd) maxEnd = task.end;
  });
  document.getElementById('exportFrom').value = minStart || toIsoDate_(new Date());
  document.getElementById('exportTo').value = maxEnd || toIsoDate_(addDays_(new Date(), 30));
  renderExportDetailOptions_();
  document.getElementById('exportOverlay').classList.add('open');
}

/**
 * Propose les niveaux réellement utiles pour ce planning. Le dernier niveau
 * n'est pas listé séparément : il équivaut à « tous les niveaux ».
 * « Vue actuelle » conserve aussi les replis manuels branche par branche.
 */
function renderExportDetailOptions_() {
  var select = document.getElementById('exportDetail');
  var maxLevel = maxTaskLevel_();
  var options = [{ value: 'current', label: t('export.detailCurrent') }];

  // Même sur un planning plat, garder l'option exécutive rend le mode
  // explicite ; elle produit naturellement le même résultat que la vue
  // complète puisqu'il n'existe alors aucune sous-tâche à replier.
  options.push({ value: '1', label: t('export.detailExecutive') });
  for (var level = 2; level < maxLevel; level++) {
    options.push({ value: String(level), label: t('export.detailSummary', { n: level }) });
  }
  options.push({ value: 'all', label: t('export.detailAll') });

  select.innerHTML = options.map(function (option) {
    return '<option value="' + attr_(option.value) + '">' + escapeHtml_(option.label) + '</option>';
  }).join('');
  select.value = 'current';
}

function closeExportModal_() {
  document.getElementById('exportOverlay').classList.remove('open');
}

function handleExportConfirm_() {
  var from = document.getElementById('exportFrom').value;
  var to = document.getElementById('exportTo').value;
  if (!from || !to || to < from) {
    showToast_(t('toast.invalidDateRange'), 'error');
    return;
  }
  var formatEl = document.getElementById('exportFormat');
  var detailEl = document.getElementById('exportDetail');
  var detailValue = detailEl ? detailEl.value : 'current';
  var detailLevel;
  if (detailValue === 'all') detailLevel = 0;
  else if (detailValue !== 'current') detailLevel = parseInt(detailValue, 10);
  closeExportModal_();
  exportChart_(from, to, formatEl ? formatEl.value : 'png', detailLevel);
}

// Facteur de suréchantillonnage de la capture : le canvas est rendu à 2x la
// taille CSS pour rester net à l'impression/au zoom. Toute conversion depuis
// les pixels du canvas vers des unités écran ou PDF doit repasser par lui
// (voir downloadCanvasAsPdf_), d'où une constante plutôt qu'un 2 en dur.
var EXPORT_SCALE = 2;

/**
 * Redessine le losange des jalons (milestones) directement sur le canvas
 * capturé. DHTMLX rend le losange avec un parent `visibility:hidden` dont
 * seul l'enfant `.gantt_task_content` est remis en `visibility:visible`,
 * tourné de 45° ; html2canvas ignore tout ce sous-arbre (il s'arrête au
 * parent caché), d'où un blanc à la place du losange (issue #83) alors que
 * l'affichage écran est correct. On retrace donc le losange nous-mêmes.
 *
 * Deux pièges vérifiés en environnement réel (Chromium + dhtmlx-gantt@10 +
 * html2canvas@1), tous deux invisibles en relecture de code :
 *  - html2canvas laisse SA propre transformation (`scale(scale)`) active sur
 *    le contexte 2D du canvas qu'il retourne. Dessiner à des coordonnées
 *    déjà multipliées par `scale` les multiplie une seconde fois et sort du
 *    canvas. On repasse donc en transformation identité le temps du tracé.
 *  - la boîte du losange est celle de `.gantt_task_content` (rotation
 *    comprise, soit √2 × la taille du parent), pas celle du parent.
 */
function drawMilestoneDiamonds_(canvas, timeline, scale) {
  var ctx = canvas.getContext('2d');
  var timelineRect = timeline.getBoundingClientRect();
  var previousTransform = ctx.getTransform();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  try {
    // On part du DOM rendu plutôt que de currentTasksById : la géométrie et
    // la couleur effectives (couleur propre, thème, chemin critique...) sont
    // déjà résolues par DHTMLX, et les jalons hors plage exportée ou masqués
    // sont simplement absents.
    var contents = timeline.querySelectorAll('.gantt_task_line.gantt_milestone .gantt_task_content');
    for (var i = 0; i < contents.length; i++) {
      var box = contents[i].getBoundingClientRect();
      if (!box.width || !box.height) continue;
      var cx = (box.left - timelineRect.left + box.width / 2) * scale;
      var cy = (box.top - timelineRect.top + box.height / 2) * scale;
      var half = Math.min(box.width, box.height) / 2 * scale;
      ctx.beginPath();
      ctx.moveTo(cx, cy - half);
      ctx.lineTo(cx + half, cy);
      ctx.lineTo(cx, cy + half);
      ctx.lineTo(cx - half, cy);
      ctx.closePath();
      ctx.fillStyle = window.getComputedStyle(contents[i]).backgroundColor;
      ctx.fill();
    }
  } finally {
    ctx.setTransform(previousTransform);
  }
}

/**
 * Rend le planning sur un <canvas> pour la plage [fromIso, toIso], quel que
 * soit le zoom/défilement affiché à l'écran, et restaure ensuite l'état de
 * la vue. Socle commun des exports PNG et PDF.
 */
function renderChartToCanvas_(fromIso, toIso, detailLevel) {
  var timeline = document.getElementById('timeline');
  var prevStart = gantt.config.start_date;
  var prevEnd = gantt.config.end_date;
  var prevBodyOverflow = document.body.style.overflow;
  var prevWidth = timeline.style.width;
  var prevHeight = timeline.style.height;
  var prevCollapsedTasks = Object.assign({}, collapsedTasks_);
  var hasTemporaryDetail = typeof detailLevel === 'number' && !isNaN(detailLevel);

  if (hasTemporaryDetail) {
    // Appliquer le repli directement aux tâches DHTMLX, sans modifier
    // currentDetailLevel_ ni la pastille « Détail » : il s'agit d'un état
    // d'export transitoire, pas d'une préférence de travail.
    Object.keys(currentTasksById).forEach(function (id) {
      if (!taskHasChildren_(id) || !gantt.isTaskExists(id)) return;
      collapsedTasks_[id] = detailLevel > 0 &&
        taskDepth_(currentTasksById[id]) >= detailLevel - 1;
      gantt.getTask(id).open = !collapsedTasks_[id];
    });
  }

  gantt.config.start_date = isoToDateObj_(fromIso);
  gantt.config.end_date = addDays_(isoToDateObj_(toIso), 1); // borne de fin exclusive côté DHTMLX
  gantt.render();

  var chartWidth = gantt.posFromDate(gantt.config.end_date) - gantt.posFromDate(gantt.config.start_date);
  var totalWidth = (gantt.config.grid_width || 0) + chartWidth + 20;
  var totalHeight = gantt.config.scale_height + gantt.getRowTop(gantt.getVisibleTaskCount()) + gantt.config.row_height;

  document.body.style.overflow = 'visible'; // évite que le body (overflow:hidden) ne rogne #timeline agrandi
  timeline.style.width = totalWidth + 'px';
  timeline.style.height = totalHeight + 'px';
  gantt.render();

  function restore() {
    document.body.style.overflow = prevBodyOverflow;
    timeline.style.width = prevWidth;
    timeline.style.height = prevHeight;
    gantt.config.start_date = prevStart;
    gantt.config.end_date = prevEnd;
    if (hasTemporaryDetail) {
      collapsedTasks_ = prevCollapsedTasks;
      Object.keys(currentTasksById).forEach(function (id) {
        if (!taskHasChildren_(id) || !gantt.isTaskExists(id)) return;
        gantt.getTask(id).open = !collapsedTasks_[id];
      });
    }
    gantt.render();
    refreshTodayMarker_();
  }

  // Laisse DHTMLX finir de redessiner son layout interne (ResizeObserver
  // asynchrone) avant de capturer, sinon la capture peut arriver trop tôt.
  return new Promise(function (resolve) { setTimeout(resolve, 80); })
    .then(function () {
      return html2canvas(timeline, { backgroundColor: '#ffffff', scale: EXPORT_SCALE });
    })
    .then(function (canvas) {
      drawMilestoneDiamonds_(canvas, timeline, EXPORT_SCALE);
      restore();
      return canvas;
    })
    .catch(function (err) {
      restore();
      throw err;
    });
}

/** Génère et télécharge le planning pour la plage [fromIso, toIso], en PNG ou en PDF. */
function exportChart_(fromIso, toIso, format, detailLevel) {
  if (typeof html2canvas === 'undefined') {
    showToast_(t('toast.html2canvasMissing'), 'error');
    return;
  }
  if (format === 'pdf' && !jsPdfConstructor_()) {
    showToast_(t('toast.jspdfMissing'), 'error');
    return;
  }

  showToast_(format === 'pdf' ? t('toast.generatingPdf') : t('toast.generatingImage'), 'info');

  renderChartToCanvas_(fromIso, toIso, detailLevel)
    .then(function (canvas) {
      var name = 'gantt_' + fromIso + '_' + toIso;
      if (format === 'pdf') downloadCanvasAsPdf_(canvas, name + '.pdf');
      else downloadCanvasAsPng_(canvas, name + '.png');
    })
    .catch(function (err) {
      showToast_(t('toast.exportFailed') + errorMessage_(err), 'error');
    });
}

/** Constructeur jsPDF si la bibliothèque a pu se charger (voir index.html), sinon null. */
function jsPdfConstructor_() {
  return (window.jspdf && window.jspdf.jsPDF) || null;
}

/**
 * Déclenche le téléchargement d'un <canvas> en PDF, sur une page unique
 * dont le format épouse exactement les proportions du planning : un Gantt
 * large tient ainsi d'un seul tenant, sans découpe arbitraire en A4.
 */
function downloadCanvasAsPdf_(canvas, filename) {
  var JsPdf = jsPdfConstructor_();
  if (!JsPdf) {
    showToast_(t('toast.jspdfMissing'), 'error');
    return;
  }
  // Le canvas est rendu à EXPORT_SCALE pour la netteté : on repasse en points
  // PDF à la taille CSS d'origine, sinon la page ferait EXPORT_SCALE fois
  // trop grande (l'image, elle, garde toute sa résolution).
  var widthPt = canvas.width / EXPORT_SCALE;
  var heightPt = canvas.height / EXPORT_SCALE;
  var pdf = new JsPdf({
    orientation: widthPt >= heightPt ? 'landscape' : 'portrait',
    unit: 'pt',
    format: [widthPt, heightPt],
    compress: true
  });
  pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, widthPt, heightPt);
  pdf.save(filename);
  showToast_(t('toast.pdfExported'), 'info');
}

/** Déclenche le téléchargement d'un <canvas> en PNG. */
function downloadCanvasAsPng_(canvas, filename) {
  canvas.toBlob(function (blob) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast_(t('toast.imageExported'), 'info');
  }, 'image/png');
}

// ----------------------------------------------------------------------
// Échelle de temps / zoom : quelques niveaux prédéfinis (jour, semaine,
// mois, trimestre, année), plus simples et prévisibles qu'un zoom continu
// pour ce cas d'usage.
// ----------------------------------------------------------------------
var ZOOM_LEVELS = ['day', 'week', 'month', 'quarter', 'year'];
// Vue "year" par défaut à l'ouverture (niveau le plus macro disponible) :
// une vue d'ensemble du planning plutôt qu'un niveau jour illisible sur un
// programme couvrant plusieurs années (voir issue #95).
var currentZoomIndex = ZOOM_LEVELS.length - 1;

function changeZoom_(delta) {
  currentZoomIndex = clampNumber_(currentZoomIndex + delta, 0, ZOOM_LEVELS.length - 1);
  applyZoom_();
  gantt.render();
}

function applyZoom_() {
  var unit = ZOOM_LEVELS[currentZoomIndex];
  if (unit === 'day') {
    gantt.config.scales = [
      { unit: 'month', step: 1, format: '%F %Y' },
      { unit: 'day', step: 1, format: '%d' }
    ];
  } else if (unit === 'week') {
    gantt.config.scales = [
      { unit: 'month', step: 1, format: '%F %Y' },
      { unit: 'week', step: 1, format: t('gantt.weekFormat') }
    ];
  } else if (unit === 'month') {
    gantt.config.scales = [
      { unit: 'year', step: 1, format: '%Y' },
      { unit: 'month', step: 1, format: '%M' }
    ];
  } else if (unit === 'quarter') {
    // "quarter" : vue intermédiaire pour un programme trop long pour tenir
    // lisiblement au mois. Voir l'enregistrement de gantt.date.quarter_start
    // / add_quarter dans initGantt_ — sans lui l'échelle "month" à step:3
    // se recalerait sur le début de la vue affichée au lieu de trimestres
    // calendaires réels.
    gantt.config.scales = [
      { unit: 'year', step: 1, format: '%Y' },
      { unit: 'quarter', step: 1, template: function (date) {
          return t('gantt.quarterFormat', { q: Math.floor(date.getMonth() / 3) + 1, yyyy: date.getFullYear() });
        } }
    ];
  } else {
    // "year" : une seule ligne d'échelle, sans subdivision trimestrielle.
    // Chaque cellule couvre une année civile complète et n'affiche que son
    // libellé numérique, indépendamment de la langue active.
    gantt.config.scales = [
      { unit: 'year', step: 1, format: '%Y' }
    ];
  }
}

// ----------------------------------------------------------------------
// Petites aides UI (statut, toasts, chargement)
// ----------------------------------------------------------------------
var saveStatusResetTimer = null;

function setSaveStatus_(state) {
  var pill = document.getElementById('statusPill');
  pill.classList.remove('saving', 'saved', 'error');
  clearTimeout(saveStatusResetTimer);

  if (state === 'saving') {
    // Icône + libellé plutôt que la couleur seule : le jaune "warning" de
    // la palette de statut n'a volontairement pas un contraste suffisant
    // pour porter le sens à lui seul sur fond clair (voir dataviz skill).
    pill.innerHTML = iconSvg_('clock') + ' ' + escapeHtml_(t('status.saving'));
    pill.classList.add('saving');
  } else if (state === 'saved') {
    pill.innerHTML = iconSvg_('check') + ' ' + escapeHtml_(t('status.saved'));
    pill.classList.add('saved');
    saveStatusResetTimer = setTimeout(function () { pill.textContent = t('status.ready'); pill.classList.remove('saved'); }, 2500);
  } else if (state === 'error') {
    pill.innerHTML = iconSvg_('alertTriangle') + ' ' + escapeHtml_(t('status.saveFailed'));
    pill.classList.add('error');
  }
}

function setLoading_(isLoading) {
  var overlay = document.getElementById('loadingOverlay');
  // On n'affiche l'écran de chargement que si rien n'est encore rendu,
  // pour ne pas masquer un planning déjà visible lors d'un rafraîchissement.
  if (isLoading && !Object.keys(currentTasksById).length) {
    overlay.classList.add('visible');
  } else {
    overlay.classList.remove('visible');
  }
}

function showToast_(message, type) {
  var container = document.getElementById('toastContainer');
  var toast = document.createElement('div');
  toast.className = 'toast' + (type ? ' ' + type : '');
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(function () {
    toast.remove();
  }, 4500);
}

// ----------------------------------------------------------------------
// Fonctions utilitaires génériques
// ----------------------------------------------------------------------
function toIsoDate_(d) {
  var dt = (d instanceof Date) ? d : new Date(d);
  var y = dt.getFullYear();
  var m = String(dt.getMonth() + 1).padStart(2, '0');
  var day = String(dt.getDate()).padStart(2, '0');
  return y + '-' + m + '-' + day;
}

/** Convertit une chaîne 'YYYY-MM-DD' en objet Date (fuseau local du navigateur). */
function isoToDateObj_(iso) {
  var parts = String(iso).split('-');
  return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
}

function addDays_(date, n) {
  var d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

/** Nombre de jours entre deux dates 'YYYY-MM-DD' (équivalent client de daysBetweenIso_ dans Utils.gs). */
function daysBetween_(startIso, endIso) {
  var ms = isoToDateObj_(endIso).getTime() - isoToDateObj_(startIso).getTime();
  return Math.round(ms / (24 * 60 * 60 * 1000));
}

function clampNumber_(num, min, max) {
  num = Number(num);
  if (isNaN(num)) return min;
  return Math.max(min, Math.min(max, num));
}

function escapeHtml_(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Alias sémantique : échappement destiné à un attribut HTML (value="...").
function attr_(v) { return escapeHtml_(v); }

function errorMessage_(err) {
  if (!err) return t('common.unknownError');
  return err.message || String(err);
}
