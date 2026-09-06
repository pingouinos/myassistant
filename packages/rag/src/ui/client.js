// ----------------------------------------------------------------------
// i18n : dictionnaire FR/EN + sélecteur persistant (localStorage, par
// navigateur — pas une ScriptProperty, ça n'a rien à voir avec la config
// partagée du déploiement). data-i18n="clé" sur un élément statique fixe
// son textContent ; le reste (contenu généré dynamiquement) appelle t()
// directement dans le code qui construit le HTML.
// ----------------------------------------------------------------------
var LANG_STORAGE_KEY = 'myassistant_lang';

var STRINGS = {
  fr: {
    'app.subtitle': 'Découverte Drive & Gmail, génération Markdown pour le GEM',
    'nav.dashboard': 'Tableau de bord',
    'nav.documents': 'Documents',
    'nav.threads': 'Fils de discussion',
    'nav.projects': 'Projets',
    'nav.settings': 'Réglages',
    'drive.title': 'Découverte Drive',
    'drive.desc': 'Balaie les dossiers configurés, extrait, classe, met à jour DOCUMENTS.',
    'mail.title': 'Ingestion Gmail',
    'mail.desc': 'Fils de discussion, fenêtre glissante + promotion (§5.2). Aucune pièce jointe automatique.',
    'markdown.title': 'Markdown (GEM)',
    'markdown.desc': 'Régénère INDEX_*.md et le corpus par projet sur Drive.',
    'status.title': 'État & quarantaine',
    'settings.title': 'Réglages',
    'settings.desc': 'Mise à jour des propriétés spécifiques du RAG',
    'install.title': 'Installation',
    'install.desc': 'Crée automatiquement les dossiers et classeurs partagés (Reference, Index) sur ton Drive s\'ils n\'existent pas encore, et enregistre leurs ID ci-dessous — à faire en premier, avant d\'installer backlog et planner depuis leurs propres réglages.',
    'install.run': 'Installer',
    'install.done': 'Installation terminée — classeurs et dossiers créés (ou déjà existants) et enregistrés.',
    'action.runScan': 'Lancer le scan',
    'action.generate': 'Générer',
    'action.refresh': 'Rafraîchir',
    'action.save': 'Enregistrer',
    'action.cancel': 'Annuler',
    'common.close': 'Fermer',
    'common.running': 'En cours…',
    'common.loading': 'Chargement…',
    'common.saving': 'Enregistrement…',
    'common.saved': 'Réglages enregistrés',
    'stat.processed': 'Traités',
    'stat.failed': 'Échecs',
    'stat.remaining': 'Restants',
    'stat.duration': 'Durée',
    'stat.threadsUpdated': 'Fils mis à jour',
    'stat.messagesIngested': 'Messages ingérés',
    'stat.promoted': 'Promus en permanent',
    'stat.windowExits': 'Sortis de la fenêtre',
    'stat.skippedWhitelist': 'Ignorés (liste blanche)',
    'stat.filesWritten': 'Fichiers écrits',
    'stat.filesRetired': 'Anciens fichiers neutralisés',
    'stat.projectsSkipped': 'Projets non actifs ignorés',
    'stat.tokensEstimated': 'Tokens estimés',
    'stat.budget': 'Budget GEM',
    'markdown.cancelledWarning': 'Retirer manuellement du Gem les corpus des projets annulés : {codes}.',
    'markdown.indexOnly': '{count} source(s) en index seul (contenu non publié)',
    'markdown.indexOnlyReason': '~{tokens} tokens — au-delà du budget par source ; aucun extrait publié, le GEM renvoie à l\'original',
    'markdown.heaviest': 'Sources les plus lourdes',
    'stat.decisionsPublished': 'Décisions publiées',
    'markdown.decisionsExcluded': '{count} décision(s) écartée(s) — confidentialité effective',
    'markdown.decisionsExcludedReason': 'une preuve restreinte, ou un lien de preuve non résolu, suffit à exclure la décision du corpus',
    'volume.title': 'Volume du corpus',
    'volume.desc': "Volume actuellement retenu pour le GEM, mesuré sans régénérer les fichiers.",
    'volume.estimated': 'Estimation courante',
    'volume.byProject': 'Par projet',
    'volume.indexOnly': '{count} source(s) au-delà du plafond — contenu non publié',
    'volume.lastRender': 'Dernier rendu réel',
    'volume.lastRenderNever': 'aucun depuis le déploiement',
    'volume.approxNote': "Estimation du contenu seul : le rendu ajoute front-matter, en-têtes et fichiers INDEX, non comptés ici. Le chiffre exact est celui du dernier rendu.",
    'volume.measuredAt': 'Mesuré à',
    'volume.projectLine': '{docs} doc / {threads} fil',
    'volume.overCap': '{count} hors plafond',
    'stat.driveCursor': 'Curseur du scan Drive',
    'stat.quarantineCount': 'En quarantaine',
    'quarantine.empty': 'Aucun élément en quarantaine.',
    'quarantine.clear': 'Vider la quarantaine',
    'quarantine.badge': 'en quarantaine',
    'unit.seconds': 's',
    'settings.section.general': 'Général',
    'settings.section.sources': 'Sources',
    'settings.section.emails': 'Emails',
    'settings.section.automation': 'Automatisation',
    'automation.title': 'Surveillance automatique',
    'automation.desc': 'Configure les déclencheurs temporels du projet Apps Script. Chaque traitement possède sa propre fréquence.',
    'automation.drive.label': 'Documents Google Drive',
    'automation.drive.desc': 'Détecte les documents nouveaux ou modifiés dans les dossiers configurés.',
    'automation.mail.label': 'E-mails Gmail',
    'automation.mail.desc': 'Recherche les fils nouveaux ou modifiés portant un label de projet.',
    'automation.markdown.label': 'Markdown pour le GEM',
    'automation.markdown.desc': 'Régénère les fichiers Markdown à partir des contenus déjà analysés.',
    'automation.disabled': 'Désactivé',
    'automation.manual': 'Trigger manuel existant — conserver',
    'automation.every15m': 'Toutes les 15 minutes',
    'automation.every30m': 'Toutes les 30 minutes',
    'automation.every1h': 'Toutes les heures',
    'automation.every2h': 'Toutes les 2 heures',
    'automation.every4h': 'Toutes les 4 heures',
    'automation.every6h': 'Toutes les 6 heures',
    'automation.every12h': 'Toutes les 12 heures',
    'automation.every24h': 'Tous les jours',
    'automation.save': 'Enregistrer l’automatisation',
    'automation.saved': 'Automatisation enregistrée',
    'automation.active': 'Actif',
    'automation.inactive': 'Inactif',
    'folderPicker.title': 'Choisir un dossier Google Drive',
    'folderPicker.choose': 'Choisir un dossier',
    'folderPicker.add': 'Ajouter un dossier',
    'folderPicker.searchPlaceholder': 'Filtrer les dossiers affichés…',
    'folderPicker.selectCurrent': 'Sélectionner ce dossier',
    'folderPicker.up': 'Dossier parent',
    'folderPicker.empty': 'Aucun sous-dossier.',
    'folderPicker.loading': 'Chargement des dossiers…',
    'folderPicker.remove': 'Supprimer ce dossier',
    'spreadsheetPicker.title': 'Choisir un classeur Google Sheets',
    'spreadsheetPicker.choose': 'Choisir un classeur',
    'spreadsheetPicker.empty': 'Aucun dossier ou classeur Google Sheets.',
    'spreadsheetPicker.remove': 'Supprimer ce classeur',
    'documents.title': 'Documents et sources',
    'documents.desc': 'Liste unifiée des documents explorés et des sources individuelles en attente. Les projets d’une source individuelle se gèrent directement dans le tableau.',
    'documents.searchPlaceholder': 'Rechercher un titre…',
    'documents.empty': 'Aucun document ni source.',
    'documents.loadError': 'Erreur de chargement : ',
    'documents.restrictedBadge': 'restreint',
    'documents.curatedBadge': 'Exploré',
    'documents.countSuffix': ' élément(s)',
    'documents.filter.sourceAll': 'Toutes les sources',
    'documents.filter.allProjects': 'Tous les projets',
    'documents.filter.allTypes': 'Tous les types',
    'documents.filter.allStatus': 'Tous les statuts',
    'documents.table.title': 'Titre',
    'documents.table.source': 'Source',
    'documents.table.type': 'Type',
    'documents.table.project': 'Projet',
    'documents.table.labels': 'Labels',
    'documents.table.status': 'Statut',
    'documents.table.date': 'Scanné le',
    'documents.table.actions': 'Actions',
    'documents.source.gdrive': 'GDrive',
    'documents.source.individual': 'Individuelle',
    'documents.status.explored': 'Exploré',
    'documents.status.pending': 'À explorer',
    'documents.status.unassigned': 'Projet à associer',
    'documents.status.inactive': 'Aucun projet actif',
    'documents.status.broken': 'Source inaccessible',
    'documents.curatedSources.title': 'Sources individuelles',
    'documents.curatedSources.desc': 'Ajoutez un document ou une note, choisissez ses projets et, si besoin, ses labels. La source apparaîtra ensuite dans le tableau, où cette affectation restera modifiable.',
    'documents.curatedSources.addButton': 'Ajouter une source individuelle',
    'documents.curatedSources.urlPlaceholder': 'URL ou ID Google Drive…',
    'documents.curatedSources.kindDocument': 'Document',
    'documents.curatedSources.kindMeetingNote': 'Note de réunion',
    'documents.curatedSources.add': 'Ajouter',
    'documents.curatedSources.type': 'Type',
    'documents.curatedSources.projects': 'Projets autorisés *',
    'documents.curatedSources.labels': 'Labels',
    'documents.curatedSources.noThemes': 'Aucun label configuré.',
    'documents.curatedSources.scopeWarning': 'Le document complet sera partagé avec chacun des projets sélectionnés. L’isolation par section viendra avec le découpage en chunks.',
    'documents.curatedSources.projectRequired': 'Sélectionnez au moins un projet.',
    'documents.curatedSources.noProjects': 'Créez d’abord un projet.',
    'documents.curatedSources.unassignedBadge': 'à affecter — non scannée',
    'documents.curatedSources.inactiveBadge': 'aucun projet actif — non scannée',
    'documents.curatedSources.shortcutMissingBadge': 'raccourci manquant',
    'documents.curatedSources.saveProjects': 'Enregistrer',
    'documents.curatedSources.editProjects': 'Modifier l’affectation',
    'documents.curatedSources.cancelProjects': 'Annuler',
    'documents.curatedSources.saved': 'Affectation enregistrée.',
    'documents.curatedSources.empty': 'Aucune source individuelle.',
    'documents.curatedSources.pendingBadge': 'en attente de scan',
    'documents.curatedSources.brokenBadge': 'cible introuvable',
    'documents.curatedSources.remove': 'Retirer cette source',
    'documents.curatedSources.addError': 'Erreur : ',
    'documents.curatedSources.loadError': 'Erreur de chargement : ',
    'csvImport.button': 'Importer un CSV',
    'csvImport.title': 'Import CSV de sources',
    'csvImport.desc': 'Colonnes attendues : url (obligatoire), kind (document ou meetingNote, défaut document), projectCodes (obligatoire), labelCodes (optionnel). Première ligne = en-têtes, ordre libre. Plusieurs valeurs dans une colonne : séparées par « | » (ex. ALPHA|BETA).',
    'csvImport.downloadSample': 'Télécharger un exemple',
    'csvImport.import': 'Importer',
    'csvImport.summary': '{succeeded} importée(s), {failed} échec(s).',
    'csvImport.error': 'Erreur : ',
    'csvImport.readError': 'Impossible de lire ce fichier.',
    'labels.title': 'Labels',
    'labels.desc': 'Gmail sert de référentiel : créez/renommez vos labels directement dans Gmail, puis importez-les ici pour classer documents et fils de discussion. Aucune création manuelle côté MyAssistant.',
    'labels.importButton': 'Importer depuis Gmail',
    'labels.importResult': '{imported} nouveau(x), {renamed} renommé(s).',
    'labels.importAdopted': '{adopted} ligne(s) héritée(s) rattachée(s) à leur label Gmail.',
    'labels.importRemoved': '{removed} label(s) obsolète(s) retiré(s) — absent(s) de Gmail.',
    'labels.importSources': '{sourcesRewritten} source(s) Drive réaffectée(s) au nouveau code.',
    'labels.importError': 'Erreur : ',
    'labels.empty': 'Aucun label — importez-en depuis Gmail.',
    'threads.title': 'Fils de discussion',
    'threads.desc': 'Fils Gmail ingérés — les labels reflètent ceux réellement appliqués dans Gmail, importés à chaque scan mail. Pour changer un label, modifiez-le dans Gmail puis relancez le scan.',
    'threads.searchPlaceholder': 'Rechercher un sujet…',
    'threads.empty': 'Aucun fil de discussion.',
    'threads.loadError': 'Erreur de chargement : ',
    'threads.countSuffix': ' fil(s)',
    'threads.table.subject': 'Sujet',
    'threads.table.messages': 'Messages',
    'threads.table.lastMessage': 'Dernier message',
    'projects.desc': "Créer/éditer une ligne PROJECTS du référentiel — remplace l'édition à la main dans la Sheet pour les champs d'identité. Les associations (classeur planning, label Gmail, jalons) se feront depuis la fiche projet, pas encore construites ici.",
    'projects.formTitleNew': 'Nouveau projet',
    'projects.formTitleEdit': 'Éditer {code}',
    'projects.newProject': 'Nouveau projet',
    'projects.create': 'Créer le projet',
    'projects.save': 'Enregistrer',
    'projects.listTitle': 'Projets',
    'projects.countSuffix': ' projet(s)',
    'projects.empty': 'Aucun projet — clique sur "Nouveau projet" pour créer le premier.',
    'projects.table.code': 'Code',
    'projects.table.edit': 'Éditer',
    'projects.field.code': 'Code *',
    'projects.field.codePlaceholder': 'ex. ATA92_ELEC',
    'projects.field.codeHint': 'Majuscules/chiffres/underscore, 2 à 40 caractères — jamais modifiable après création (référencé par les documents/fils/actions).',
    'projects.field.label': 'Libellé',
    'projects.field.scope': 'Scope',
    'projects.field.status': 'Statut',
    'projects.field.statusHint': 'Seul « En cours » active les scans Gmail/Drive et la génération du corpus GEM.',
    'projects.status.choose': 'Choisir un statut…',
    'projects.status.inProgress': 'En cours',
    'projects.status.paused': 'En pause',
    'projects.status.completed': 'Terminé',
    'projects.status.cancelled': 'Annulé',
    'projects.status.unknown': 'Inconnu',
    'projects.field.startDate': 'Date de début',
    'projects.field.endDate': 'Date de fin',
    'projects.createError': 'Échec de la création : ',
    'projects.saveError': "Échec de l'enregistrement : ",
    'projects.loadError': 'Erreur de chargement : ',
    'projects.created': 'Projet créé.',
    'projects.saved': 'Projet enregistré.',
    'projects.cancelledWarning': "Le corpus existant est maintenant figé. Retirez manuellement ses fichiers du Gem concerné ; MyAssistant ne peut pas détacher une source Knowledge de Gemini.",
    'projects.gmail.title': 'Labels Gmail',
    'projects.gmail.desc': "Coche un ou plusieurs labels Gmail existants pour les associer, ou crée-en un nouveau selon la convention ({préfixe}{code}). Décocher n'efface jamais le label lui-même.",
    'projects.gmail.filterPlaceholder': 'Filtrer les labels…',
    'projects.gmail.createNew': 'Créer un nouveau label',
    'projects.gmail.none': 'Aucun label Gmail trouvé.',
    'projects.gmail.noMatch': 'Aucun label ne correspond à ce filtre.',
    'projects.gmail.loadError': 'Erreur de chargement des labels : ',
    'projects.gmail.associateError': "Échec de l'association : ",
    'projects.gmail.createError': 'Échec de la création : ',
    'projects.gmail.removeError': 'Échec de la dissociation : ',
    'projects.gmail.associated': 'Label associé.',
    'projects.gmail.removed': 'Label dissocié.',
    'projects.planning.title': 'Classeur planning',
    'projects.planning.desc': "Crée un classeur Tasks/Resources dédié dans le dossier Planner/, ou associe un classeur déjà existant en collant son URL. Dissocier n'efface jamais le classeur lui-même.",
    'projects.planning.urlPlaceholder': 'URL ou ID du classeur planner',
    'projects.planning.associate': 'Associer',
    'projects.planning.createNew': 'Créer un nouveau classeur',
    'projects.planning.remove': 'Dissocier',
    'projects.planning.none': 'Aucun classeur associé.',
    'projects.planning.current': 'Ouvrir le classeur associé',
    'projects.planning.associateError': "Échec de l'association : ",
    'projects.planning.createError': 'Échec de la création : ',
    'projects.planning.removeError': 'Échec de la dissociation : ',
    'projects.planning.associated': 'Classeur associé.',
    'projects.planning.removed': 'Classeur dissocié.'
  },
  en: {
    'app.subtitle': 'Drive & Gmail discovery, Markdown generation for the GEM',
    'nav.dashboard': 'Dashboard',
    'nav.documents': 'Documents',
    'nav.threads': 'Threads',
    'nav.projects': 'Projects',
    'nav.settings': 'Settings',
    'drive.title': 'Drive discovery',
    'drive.desc': 'Scans the configured folders, extracts, classifies, updates DOCUMENTS.',
    'mail.title': 'Gmail ingestion',
    'mail.desc': 'Thread-based, sliding window + promotion (§5.2). No attachment is ever ingested automatically.',
    'markdown.title': 'Markdown (GEM)',
    'markdown.desc': 'Regenerates INDEX_*.md and the per-project corpus on Drive.',
    'status.title': 'Status & quarantine',
    'settings.title': 'Settings',
    'settings.desc': 'Script properties for this Apps Script project — only affects rag (see ARCHITECTURE.md §4.4: siloed, not shared with backlog/planner).',
    'install.title': 'Installation',
    'install.desc': 'Automatically creates the shared folders and workbooks (Reference, Index) on your Drive if they don\'t exist yet, and saves their IDs below — do this first, before installing backlog and planner from their own settings.',
    'install.run': 'Install',
    'install.done': 'Installation complete — workbooks and folders created (or already there) and saved.',
    'action.runScan': 'Run scan',
    'action.generate': 'Generate',
    'action.refresh': 'Refresh',
    'action.save': 'Save',
    'action.cancel': 'Cancel',
    'common.close': 'Close',
    'common.running': 'Running…',
    'common.loading': 'Loading…',
    'common.saving': 'Saving…',
    'common.saved': 'Settings saved',
    'stat.processed': 'Processed',
    'stat.failed': 'Failed',
    'stat.remaining': 'Remaining',
    'stat.duration': 'Duration',
    'stat.threadsUpdated': 'Threads updated',
    'stat.messagesIngested': 'Messages ingested',
    'stat.promoted': 'Promoted to permanent',
    'stat.windowExits': 'Dropped out of window',
    'stat.skippedWhitelist': 'Skipped (whitelist)',
    'stat.filesWritten': 'Files written',
    'stat.filesRetired': 'Stale files retired',
    'stat.projectsSkipped': 'Inactive projects skipped',
    'stat.tokensEstimated': 'Estimated tokens',
    'stat.budget': 'GEM budget',
    'markdown.cancelledWarning': 'Manually remove cancelled project corpora from the Gem: {codes}.',
    'markdown.indexOnly': '{count} source(s) index-only (content not published)',
    'markdown.indexOnlyReason': '~{tokens} tokens — above the per-source budget; no excerpt published, the GEM points to the original',
    'markdown.heaviest': 'Heaviest sources',
    'stat.decisionsPublished': 'Decisions published',
    'markdown.decisionsExcluded': '{count} decision(s) excluded — effective confidentiality',
    'markdown.decisionsExcludedReason': 'one restricted proof, or one unresolved evidence link, is enough to keep a decision out of the corpus',
    'volume.title': 'Corpus volume',
    'volume.desc': 'Volume currently selected for the GEM, measured without regenerating the files.',
    'volume.estimated': 'Current estimate',
    'volume.byProject': 'By project',
    'volume.indexOnly': '{count} source(s) over the cap — content not published',
    'volume.lastRender': 'Last actual render',
    'volume.lastRenderNever': 'none since deployment',
    'volume.approxNote': 'Content-only estimate: rendering adds front-matter, headers and INDEX files, not counted here. The exact figure is the last render.',
    'volume.measuredAt': 'Measured at',
    'volume.projectLine': '{docs} doc / {threads} threads',
    'volume.overCap': '{count} over cap',
    'stat.driveCursor': 'Drive scan cursor',
    'stat.quarantineCount': 'Quarantined',
    'quarantine.empty': 'Nothing in quarantine.',
    'quarantine.clear': 'Clear quarantine',
    'quarantine.badge': 'quarantined',
    'unit.seconds': 's',
    'settings.section.general': 'General',
    'settings.section.sources': 'Sources',
    'settings.section.emails': 'Emails',
    'settings.section.automation': 'Automation',
    'automation.title': 'Automatic monitoring',
    'automation.desc': 'Configures time-driven triggers for the Apps Script project. Each job has its own frequency.',
    'automation.drive.label': 'Google Drive documents',
    'automation.drive.desc': 'Detects new or modified documents in the configured folders.',
    'automation.mail.label': 'Gmail emails',
    'automation.mail.desc': 'Looks for new or modified threads carrying a project label.',
    'automation.markdown.label': 'Markdown for the GEM',
    'automation.markdown.desc': 'Regenerates Markdown files from content that has already been analyzed.',
    'automation.disabled': 'Disabled',
    'automation.manual': 'Existing manual trigger — keep',
    'automation.every15m': 'Every 15 minutes',
    'automation.every30m': 'Every 30 minutes',
    'automation.every1h': 'Every hour',
    'automation.every2h': 'Every 2 hours',
    'automation.every4h': 'Every 4 hours',
    'automation.every6h': 'Every 6 hours',
    'automation.every12h': 'Every 12 hours',
    'automation.every24h': 'Every day',
    'automation.save': 'Save automation',
    'automation.saved': 'Automation saved',
    'automation.active': 'Active',
    'automation.inactive': 'Inactive',
    'folderPicker.title': 'Choose a Google Drive folder',
    'folderPicker.choose': 'Choose a folder',
    'folderPicker.add': 'Add a folder',
    'folderPicker.searchPlaceholder': 'Filter displayed folders…',
    'folderPicker.selectCurrent': 'Select this folder',
    'folderPicker.up': 'Parent folder',
    'folderPicker.empty': 'No subfolder.',
    'folderPicker.loading': 'Loading folders…',
    'folderPicker.remove': 'Remove this folder',
    'spreadsheetPicker.title': 'Choose a Google Sheets workbook',
    'spreadsheetPicker.choose': 'Choose a workbook',
    'spreadsheetPicker.empty': 'No folder or Google Sheets workbook.',
    'spreadsheetPicker.remove': 'Remove this workbook',
    'documents.title': 'Documents and sources',
    'documents.desc': 'Unified list of explored documents and pending individual sources. Project assignments for an individual source are managed directly in the table.',
    'documents.searchPlaceholder': 'Search a title…',
    'documents.empty': 'No documents or sources.',
    'documents.loadError': 'Load error: ',
    'documents.restrictedBadge': 'restricted',
    'documents.curatedBadge': 'Explored',
    'documents.countSuffix': ' item(s)',
    'documents.filter.sourceAll': 'All sources',
    'documents.filter.allProjects': 'All projects',
    'documents.filter.allTypes': 'All types',
    'documents.filter.allStatus': 'All statuses',
    'documents.table.title': 'Title',
    'documents.table.source': 'Source',
    'documents.table.type': 'Type',
    'documents.table.project': 'Project',
    'documents.table.labels': 'Labels',
    'documents.table.status': 'Status',
    'documents.table.date': 'Scanned on',
    'documents.table.actions': 'Actions',
    'documents.source.gdrive': 'Google Drive',
    'documents.source.individual': 'Individual',
    'documents.status.explored': 'Explored',
    'documents.status.pending': 'Pending exploration',
    'documents.status.unassigned': 'Project assignment required',
    'documents.status.inactive': 'No active project',
    'documents.status.broken': 'Source unavailable',
    'documents.curatedSources.title': 'Individual sources',
    'documents.curatedSources.desc': 'Add a document or note, choose its projects and, optionally, its labels. The source will then appear in the table, where that assignment remains editable.',
    'documents.curatedSources.addButton': 'Add individual source',
    'documents.curatedSources.urlPlaceholder': 'Google Drive URL or ID…',
    'documents.curatedSources.kindDocument': 'Document',
    'documents.curatedSources.kindMeetingNote': 'Meeting notes',
    'documents.curatedSources.add': 'Add',
    'documents.curatedSources.type': 'Type',
    'documents.curatedSources.projects': 'Authorized projects *',
    'documents.curatedSources.labels': 'Labels',
    'documents.curatedSources.noThemes': 'No label configured.',
    'documents.curatedSources.scopeWarning': 'The whole document will be shared with every selected project. Section-level isolation will require chunking.',
    'documents.curatedSources.projectRequired': 'Select at least one project.',
    'documents.curatedSources.noProjects': 'Create a project first.',
    'documents.curatedSources.unassignedBadge': 'assignment required — not scanned',
    'documents.curatedSources.inactiveBadge': 'no active project — not scanned',
    'documents.curatedSources.shortcutMissingBadge': 'shortcut missing',
    'documents.curatedSources.saveProjects': 'Save',
    'documents.curatedSources.editProjects': 'Edit assignment',
    'documents.curatedSources.cancelProjects': 'Cancel',
    'documents.curatedSources.saved': 'Assignment saved.',
    'documents.curatedSources.empty': 'No individual sources.',
    'documents.curatedSources.pendingBadge': 'pending scan',
    'documents.curatedSources.brokenBadge': 'target not found',
    'documents.curatedSources.remove': 'Remove this source',
    'documents.curatedSources.addError': 'Error: ',
    'documents.curatedSources.loadError': 'Load error: ',
    'csvImport.button': 'Import a CSV',
    'csvImport.title': 'CSV source import',
    'csvImport.desc': 'Expected columns: url (required), kind (document or meetingNote, defaults to document), projectCodes (required), labelCodes (optional). First row = headers, any order. Multiple values in a column: separated by "|" (e.g. ALPHA|BETA).',
    'csvImport.downloadSample': 'Download a sample',
    'csvImport.import': 'Import',
    'csvImport.summary': '{succeeded} imported, {failed} failed.',
    'csvImport.error': 'Error: ',
    'csvImport.readError': 'Could not read this file.',
    'labels.title': 'Labels',
    'labels.desc': 'Gmail is the source of truth: create/rename labels directly in Gmail, then import them here to classify documents and threads. No manual creation on the MyAssistant side.',
    'labels.importButton': 'Import from Gmail',
    'labels.importResult': '{imported} new, {renamed} renamed.',
    'labels.importAdopted': '{adopted} legacy row(s) linked to their Gmail label.',
    'labels.importRemoved': '{removed} stale label(s) removed — no longer in Gmail.',
    'labels.importSources': '{sourcesRewritten} Drive source(s) remapped to the new code.',
    'labels.importError': 'Error: ',
    'labels.empty': 'No labels — import some from Gmail.',
    'threads.title': 'Threads',
    'threads.desc': 'Ingested Gmail threads — labels mirror what is actually applied in Gmail, imported on every mail scan. To change a label, edit it in Gmail and re-run the scan.',
    'threads.searchPlaceholder': 'Search a subject…',
    'threads.empty': 'No threads.',
    'threads.loadError': 'Load error: ',
    'threads.countSuffix': ' thread(s)',
    'threads.table.subject': 'Subject',
    'threads.table.messages': 'Messages',
    'threads.table.lastMessage': 'Last message',
    'projects.desc': "Create/edit a PROJECTS row in the referentiel — replaces hand-editing the Sheet for identity fields. Associations (planning workbook, Gmail label, milestones) will happen from the project record, not built here yet.",
    'projects.formTitleNew': 'New project',
    'projects.formTitleEdit': 'Edit {code}',
    'projects.newProject': 'New project',
    'projects.create': 'Create project',
    'projects.save': 'Save',
    'projects.listTitle': 'Projects',
    'projects.countSuffix': ' project(s)',
    'projects.empty': 'No projects yet — click "New project" to create the first one.',
    'projects.table.code': 'Code',
    'projects.table.edit': 'Edit',
    'projects.field.code': 'Code *',
    'projects.field.codePlaceholder': 'e.g. ATA92_ELEC',
    'projects.field.codeHint': 'Uppercase/digits/underscore, 2 to 40 characters — never editable after creation (referenced by documents/threads/actions).',
    'projects.field.label': 'Label',
    'projects.field.scope': 'Scope',
    'projects.field.status': 'Status',
    'projects.field.statusHint': 'Only “In progress” enables Gmail/Drive scans and GEM corpus generation.',
    'projects.status.choose': 'Choose a status…',
    'projects.status.inProgress': 'In progress',
    'projects.status.paused': 'Paused',
    'projects.status.completed': 'Completed',
    'projects.status.cancelled': 'Cancelled',
    'projects.status.unknown': 'Unknown',
    'projects.field.startDate': 'Start date',
    'projects.field.endDate': 'End date',
    'projects.createError': 'Create failed: ',
    'projects.saveError': 'Save failed: ',
    'projects.loadError': 'Load error: ',
    'projects.created': 'Project created.',
    'projects.saved': 'Project saved.',
    'projects.cancelledWarning': 'The existing corpus is now frozen. Manually remove its files from the relevant Gem; MyAssistant cannot detach a Gemini Knowledge source.',
    'projects.gmail.title': 'Gmail labels',
    'projects.gmail.desc': 'Check one or more existing Gmail labels to associate them, or create a new one following the convention ({prefix}{code}). Unchecking never deletes the label itself.',
    'projects.gmail.filterPlaceholder': 'Filter labels…',
    'projects.gmail.createNew': 'Create a new label',
    'projects.gmail.none': 'No Gmail label found.',
    'projects.gmail.noMatch': 'No label matches this filter.',
    'projects.gmail.loadError': 'Error loading labels: ',
    'projects.gmail.associateError': 'Association failed: ',
    'projects.gmail.createError': 'Create failed: ',
    'projects.gmail.removeError': 'Removal failed: ',
    'projects.gmail.associated': 'Label associated.',
    'projects.gmail.removed': 'Label removed.',
    'projects.planning.title': 'Planning workbook',
    'projects.planning.desc': 'Creates a dedicated Tasks/Resources workbook in the Planner/ folder, or associates an existing one by pasting its URL. Removing the association never deletes the workbook itself.',
    'projects.planning.urlPlaceholder': 'Planner workbook URL or ID',
    'projects.planning.associate': 'Associate',
    'projects.planning.createNew': 'Create a new workbook',
    'projects.planning.remove': 'Remove',
    'projects.planning.none': 'No workbook associated.',
    'projects.planning.current': 'Open the associated workbook',
    'projects.planning.associateError': 'Association failed: ',
    'projects.planning.createError': 'Create failed: ',
    'projects.planning.removeError': 'Removal failed: ',
    'projects.planning.associated': 'Workbook associated.',
    'projects.planning.removed': 'Workbook removed.'
  }
};

var currentLang = localStorage.getItem(LANG_STORAGE_KEY) || (navigator.language && navigator.language.indexOf('fr') === 0 ? 'fr' : 'en');

function t(key) {
  return (STRINGS[currentLang] && STRINGS[currentLang][key]) || STRINGS.en[key] || key;
}

function applyTranslations() {
  document.querySelectorAll('[data-i18n]').forEach(function (el) {
    el.textContent = t(el.dataset.i18n);
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(function (el) {
    el.placeholder = t(el.dataset.i18nPlaceholder);
  });
  document.querySelectorAll('[data-i18n-aria-label]').forEach(function (el) {
    el.setAttribute('aria-label', t(el.dataset.i18nAriaLabel));
  });
  document.querySelectorAll('.lang-btn').forEach(function (btn) {
    btn.classList.toggle('active', btn.dataset.lang === currentLang);
  });
  document.documentElement.lang = currentLang;
}

function setLang(lang) {
  currentLang = lang;
  localStorage.setItem(LANG_STORAGE_KEY, lang);
  applyTranslations();
  // Les zones de résultat déjà affichées contiennent du texte figé dans
  // l'ancienne langue : on les revide plutôt que de les traduire en place,
  // plus simple et sans risque d'incohérence partielle.
  ['drive-result', 'mail-result', 'render-result', 'volume-result'].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.innerHTML = '';
  });
  refreshStatus();
  // La jauge porte des libellés traduits : on la relit plutôt que de la
  // laisser vide après un changement de langue.
  refreshCorpusVolume();
  if (configFormLoaded) { configFormLoaded = false; loadConfigForm(); }
  if (documentsLoaded) {
    // Les données ne changent pas avec la langue, seuls les libellés
    // ("Tous", badges de statut) — un nouveau rendu suffit, pas un nouvel appel serveur.
    populateDocumentFilters(allDocuments);
    applyDocumentFilters();
  }
  if (projectsLoaded) renderProjectsTable(allProjects);
  renderCuratedAddProjects();
}

function wireLangSwitch() {
  document.querySelectorAll('.lang-btn').forEach(function (btn) {
    btn.addEventListener('click', function () { setLang(btn.dataset.lang); });
  });
}

// ----------------------------------------------------------------------
// Icônes Feather (MIT, https://feathericons.com), en SVG inline — même
// principe que packages/planner/src/ui/gantt-adapter.js.
// ----------------------------------------------------------------------
var ICON_PATHS = {
  layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline>',
  activity: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>',
  settings: '<circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>',
  hardDrive: '<line x1="22" y1="12" x2="2" y2="12"></line><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"></path><line x1="6" y1="16" x2="6.01" y2="16"></line><line x1="10" y1="16" x2="10.01" y2="16"></line>',
  mail: '<path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22 6 12 13 2 6"></polyline>',
  fileText: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline>',
  alertTriangle: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line>',
  refreshCw: '<polyline points="23 4 23 10 17 10"></polyline><polyline points="1 20 1 14 7 14"></polyline><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>',
  checkCircle: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline>',
  trash2: '<polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line>',
  link: '<path d="M15 7h3a5 5 0 0 1 5 5 5 5 0 0 1-5 5h-3m-6 0H6a5 5 0 0 1-5-5 5 5 0 0 1 5-5h3"></path><line x1="8" y1="12" x2="16" y2="12"></line>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line>',
  edit: '<path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"></path>'
};

function iconSvg(name) {
  var inner = ICON_PATHS[name];
  if (!inner) return '';
  return '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + '</svg>';
}

function applyStaticIcons() {
  document.querySelectorAll('[data-icon]').forEach(function (el) {
    el.insertAdjacentHTML('afterbegin', iconSvg(el.dataset.icon));
  });
}

function escapeHtml(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function errorMessage(err) {
  return err && err.message ? err.message : String(err);
}

function statRow(labelKey, value, tone) {
  var valueHtml = tone
    ? '<span class="pill pill-' + tone + '">' + escapeHtml(value) + '</span>'
    : '<span class="stat-value">' + escapeHtml(value) + '</span>';
  return '<div class="stat-row"><span class="stat-label">' + escapeHtml(t(labelKey)) + '</span>' + valueHtml + '</div>';
}

// ----------------------------------------------------------------------
// Onglets
// ----------------------------------------------------------------------
function wireTabs() {
  document.querySelectorAll('.tab').forEach(function (tab) {
    tab.addEventListener('click', function () {
      document.querySelectorAll('.tab').forEach(function (t2) { t2.classList.remove('active'); });
      document.querySelectorAll('.tab-panel').forEach(function (p) { p.classList.remove('active'); });
      tab.classList.add('active');
      document.getElementById('tab-' + tab.dataset.tab).classList.add('active');
      if (tab.dataset.tab === 'settings') { loadConfigForm(); loadLabels(); }
      if (tab.dataset.tab === 'documents') { loadProjects(); loadLabels(); loadDocuments(); }
      if (tab.dataset.tab === 'threads') { loadLabels(); loadThreads(); }
      if (tab.dataset.tab === 'projects') loadProjects();
    });
  });
}

// ----------------------------------------------------------------------
// Actions du tableau de bord
// ----------------------------------------------------------------------
function runAction(buttonId, serverFn, onSuccess) {
  var button = document.getElementById(buttonId);
  button.addEventListener('click', function () {
    button.disabled = true;
    var originalKey = button.dataset.i18n;
    button.textContent = t('common.running');
    google.script.run
      .withSuccessHandler(function (payload) {
        button.disabled = false;
        button.textContent = t(originalKey);
        onSuccess(payload);
      })
      .withFailureHandler(function (err) {
        button.disabled = false;
        button.textContent = t(originalKey);
        onSuccess(null, err);
      })
      [serverFn]();
  });
}

function renderDriveResult(r, err) {
  var el = document.getElementById('drive-result');
  if (err) { el.innerHTML = '<div class="error-text">' + escapeHtml(errorMessage(err)) + '</div>'; return; }
  var html = statRow('stat.processed', r.processed) +
    statRow('stat.failed', r.failed, r.failed > 0 ? 'warning' : null) +
    statRow('stat.remaining', r.remaining) +
    statRow('stat.duration', Math.round(r.durationMs / 1000) + t('unit.seconds'));
  var failureKeys = r.failures ? Object.keys(r.failures) : [];
  if (failureKeys.length) {
    html += '<ul class="quarantine-list">' + failureKeys.map(function (key) {
      return '<li>' + escapeHtml(key) + '<br><span class="quarantine-reason">' + escapeHtml(r.failures[key]) + '</span></li>';
    }).join('') + '</ul>';
  }
  if (r.quarantined.length) {
    html += '<div class="pill pill-danger" style="margin-top:4px;">' + iconSvg('alertTriangle') + ' ' + r.quarantined.length + ' ' + escapeHtml(t('quarantine.badge')) + '</div>';
  }
  el.innerHTML = html;
}

function renderMailResult(r, err) {
  var el = document.getElementById('mail-result');
  if (err) { el.innerHTML = '<div class="error-text">' + escapeHtml(errorMessage(err)) + '</div>'; return; }
  var html = statRow('stat.threadsUpdated', r.threadsUpdated) +
    statRow('stat.messagesIngested', r.messagesIngested) +
    statRow('stat.promoted', r.promoted) +
    statRow('stat.windowExits', r.windowExits.length, r.windowExits.length ? 'warning' : null);
  if (r.skippedNotWhitelisted) html += statRow('stat.skippedWhitelist', r.skippedNotWhitelisted, 'muted');
  el.innerHTML = html;
}

function renderMarkdownResult(r, err) {
  var el = document.getElementById('render-result');
  if (err) { el.innerHTML = '<div class="error-text">' + escapeHtml(errorMessage(err)) + '</div>'; return; }
  var pct = Math.min(r.budgetUsedPercent, 100);
  var tone = r.budgetUsedPercent >= 90 ? 'danger' : r.budgetUsedPercent >= 70 ? 'warn' : 'ok';
  var html = statRow('stat.filesWritten', r.filesWritten.length) +
    statRow('stat.filesRetired', (r.filesRetired || []).length, (r.filesRetired || []).length ? 'warning' : null) +
    statRow('stat.tokensEstimated', r.estimatedTokens.toLocaleString(currentLang === 'fr' ? 'fr-FR' : 'en-US')) +
    '<div class="stat-row"><span class="stat-label">' + escapeHtml(t('stat.budget')) + '</span><span class="stat-value">' + r.budgetUsedPercent + '%</span></div>' +
    '<div class="progress-track"><div class="progress-fill ' + tone + '" style="width:' + pct + '%;"></div></div>';
  html += statRow('stat.decisionsPublished', r.decisionsPublished || 0);
  var decisionsExcluded = r.decisionsExcluded || [];
  if (decisionsExcluded.length) {
    // L'exclusion doit être VUE : une décision qui n'atteint jamais le GEM
    // sans que personne le sache est la perte silencieuse que §6.4 interdit.
    html += '<div class="pill pill-warning" style="margin-top:8px;">' + iconSvg('alertTriangle') + ' ' +
      escapeHtml(t('markdown.decisionsExcluded').replace('{count}', decisionsExcluded.length)) + '</div>';
    html += '<ul class="quarantine-list">' + decisionsExcluded.map(function (d) {
      return '<li>' + escapeHtml(d.id) + ' <span class="quarantine-reason">' + escapeHtml(d.reason) + '</span></li>';
    }).join('') + '</ul>';
    html += '<p class="settings-hint">' + escapeHtml(t('markdown.decisionsExcludedReason')) + '</p>';
  }
  if (r.skippedProjectCodes && r.skippedProjectCodes.length) {
    html += statRow('stat.projectsSkipped', r.skippedProjectCodes.length, 'muted');
  }
  if (r.cancelledProjectCodes && r.cancelledProjectCodes.length) {
    html += '<div class="pill pill-danger" style="margin-top:4px;">' + iconSvg('alertTriangle') + ' ' +
      escapeHtml(t('markdown.cancelledWarning').replace('{codes}', r.cancelledProjectCodes.join(', '))) + '</div>';
  }
  var indexOnly = r.indexOnlySources || [];
  if (indexOnly.length) {
    html += '<div class="pill pill-warning" style="margin-top:8px;">' + iconSvg('alertTriangle') + ' ' +
      escapeHtml(t('markdown.indexOnly').replace('{count}', indexOnly.length)) + '</div>';
    html += '<ul class="quarantine-list">' + indexOnly.map(function (s) {
      return '<li>' + escapeHtml(s.title) +
        '<br><span class="quarantine-reason">' + escapeHtml(t('markdown.indexOnlyReason')
          .replace('{tokens}', s.tokens.toLocaleString(currentLang === 'fr' ? 'fr-FR' : 'en-US'))) + '</span></li>';
    }).join('') + '</ul>';
  }
  var heaviest = r.heaviestSources || [];
  if (heaviest.length) {
    html += '<details style="margin-top:8px;"><summary class="stat-label" style="cursor:pointer;font-size:12.5px;">' +
      escapeHtml(t('markdown.heaviest')) + '</summary>';
    html += '<ul class="quarantine-list">' + heaviest.map(function (s) {
      return '<li>' + escapeHtml(s.title) + ' — ' +
        s.tokens.toLocaleString(currentLang === 'fr' ? 'fr-FR' : 'en-US') + ' tokens</li>';
    }).join('') + '</ul></details>';
  }
  el.innerHTML = html;
}

function renderStatusResult(r, err) {
  var el = document.getElementById('status-result');
  if (err) { el.innerHTML = '<div class="error-text">' + escapeHtml(errorMessage(err)) + '</div>'; return; }
  var html = statRow('stat.driveCursor', r.driveCursor);
  if (r.driveQuarantine.length) {
    html += '<div class="stat-row"><span class="stat-label">' + escapeHtml(t('stat.quarantineCount')) + '</span><span class="pill pill-danger">' + r.driveQuarantine.length + '</span></div>';
    var reasons = r.driveQuarantineReasons || {};
    html += '<ul class="quarantine-list">' + r.driveQuarantine.map(function (id) {
      var reason = reasons[id] ? '<br><span class="quarantine-reason">' + escapeHtml(reasons[id]) + '</span>' : '';
      return '<li>' + escapeHtml(id) + reason + '</li>';
    }).join('') + '</ul>';
    html += '<button type="button" class="btn-ghost btn-small" id="btn-clear-quarantine" style="margin-top:8px;">' + iconSvg('refreshCw') + ' ' + escapeHtml(t('quarantine.clear')) + '</button>';
  } else {
    html += '<div class="empty-hint">' + escapeHtml(t('quarantine.empty')) + '</div>';
  }
  el.innerHTML = html;

  var clearBtn = document.getElementById('btn-clear-quarantine');
  if (clearBtn) {
    clearBtn.addEventListener('click', function () {
      clearBtn.disabled = true;
      google.script.run
        .withSuccessHandler(function () { refreshStatus(); })
        .withFailureHandler(function (err2) { renderStatusResult(null, err2); })
        .api_clearDriveQuarantine();
    });
  }
}

function refreshStatus() {
  google.script.run
    .withSuccessHandler(function (r) { renderStatusResult(r); })
    .withFailureHandler(function (err) { renderStatusResult(null, err); })
    .api_getStatus();
}

// ----------------------------------------------------------------------
// Réglages : formulaire construit dynamiquement à partir de api_getConfigFields()
// (description des champs, voir core/config CONFIG_FIELDS) — chaque champ
// porte déjà ses deux libellés (label/labelEn, description/descriptionEn),
// choisis selon currentLang dans renderConfigFieldHtml (voir aussi les
// valeurs déjà saisies par l'utilisateur, jamais traduites, elles). Le
// regroupement par section (f.section) est décidé côté serveur
// (core/config), pas ici — cette fonction ne fait qu'ordonner/afficher.
// ----------------------------------------------------------------------
var configFormLoaded = false;
var SETTINGS_SECTION_ORDER = ['general', 'sources', 'emails'];
var FOLDER_CONFIG_KEYS = ['MARKDOWN_FOLDER_ID', 'CONTENT_FOLDER_ID', 'SCAN_FOLDER_IDS', 'MEETING_NOTES_FOLDER_ID', 'CURATED_FOLDER_ID'];
var SPREADSHEET_CONFIG_KEYS = ['REFERENTIEL_SPREADSHEET_ID', 'INDEX_SPREADSHEET_ID', 'RAG_SPREADSHEET_ID'];
var DRIVE_CONFIG_KEYS = FOLDER_CONFIG_KEYS.concat(SPREADSHEET_CONFIG_KEYS);
var folderSelections = {};
var activeSettingsSection = 'general';
var folderPickerState = { targetKey: null, multiple: false, mode: 'folder', listing: null };

function isFolderConfigField(f) {
  return FOLDER_CONFIG_KEYS.indexOf(f.key) !== -1;
}

function isSpreadsheetConfigField(f) {
  return SPREADSHEET_CONFIG_KEYS.indexOf(f.key) !== -1;
}

function splitConfigList(value) {
  return String(value || '').split(',').map(function (id) { return id.trim(); }).filter(Boolean);
}

function renderConfigFieldHtml(f, value) {
  var label = (currentLang === 'en' && f.labelEn) ? f.labelEn : f.label;
  var description = (currentLang === 'en' && f.descriptionEn) ? f.descriptionEn : f.description;
  if (f.key === 'ENVIRONMENT') {
    return '<div class="form-field"><label>' + escapeHtml(label) + (f.required ? ' *' : '') + '</label>' +
      '<select class="config-field" data-key="ENVIRONMENT">' +
      '<option value="prod"' + (value === 'prod' ? ' selected' : '') + '>Prod</option>' +
      '<option value="dev"' + (value === 'dev' ? ' selected' : '') + '>Dev</option>' +
      '</select><div class="field-hint">' + escapeHtml(description) + '</div></div>';
  }
  if (isFolderConfigField(f) || isSpreadsheetConfigField(f)) {
    var isSpreadsheet = isSpreadsheetConfigField(f);
    folderSelections[f.key] = splitConfigList(value).map(function (id) { return { id: id, name: id, url: '' }; });
    return '<div class="form-field folder-config-field" data-folder-key="' + escapeHtml(f.key) + '">' +
      '<label>' + escapeHtml(label) + (f.required ? ' *' : '') + '</label>' +
      '<input type="hidden" class="config-field" data-key="' + escapeHtml(f.key) + '" value="' + escapeHtml(value) + '">' +
      '<div class="folder-selection-list" data-folder-list="' + escapeHtml(f.key) + '"></div>' +
      '<button type="button" class="btn-ghost folder-picker-open" data-folder-key="' + escapeHtml(f.key) + '">' +
        iconSvg(isSpreadsheet ? 'fileText' : 'hardDrive') + ' ' +
        escapeHtml(t(isSpreadsheet ? 'spreadsheetPicker.choose' : (f.key === 'SCAN_FOLDER_IDS' ? 'folderPicker.add' : 'folderPicker.choose'))) +
      '</button>' +
      '<div class="field-hint">' + escapeHtml(description) + '</div>' +
      '</div>';
  }
  var inputType = f.type === 'number' ? 'number' : 'text';
  return '<div class="form-field">' +
    '<label>' + escapeHtml(label) + (f.required ? ' *' : '') + '</label>' +
    '<input type="' + inputType + '" class="config-field" data-key="' + escapeHtml(f.key) + '" value="' + escapeHtml(value) + '">' +
    '<div class="field-hint">' + escapeHtml(description) + '</div>' +
    '</div>';
}

function setSettingsSection(section) {
  activeSettingsSection = section;
  document.querySelectorAll('.settings-nav-btn').forEach(function (btn) {
    btn.classList.toggle('active', btn.dataset.settingsTarget === section);
  });
  document.querySelectorAll('.settings-section').forEach(function (panel) {
    panel.classList.toggle('active', panel.dataset.settingsSection === section);
  });
  document.getElementById('btn-save-config').hidden = section === 'automation';
  document.getElementById('config-result').hidden = section === 'automation';
}

function wireSettingsNav() {
  document.querySelectorAll('.settings-nav-btn').forEach(function (btn) {
    btn.addEventListener('click', function () { setSettingsSection(btn.dataset.settingsTarget); });
  });
}

var AUTOMATION_JOBS = ['drive', 'mail', 'markdown'];

function automationOptionsHtml() {
  return [
    [0, 'automation.disabled'],
    [-1, 'automation.manual'],
    [15, 'automation.every15m'],
    [30, 'automation.every30m'],
    [60, 'automation.every1h'],
    [120, 'automation.every2h'],
    [240, 'automation.every4h'],
    [360, 'automation.every6h'],
    [720, 'automation.every12h'],
    [1440, 'automation.every24h']
  ].map(function (option) {
    return '<option value="' + option[0] + '">' + escapeHtml(t(option[1])) + '</option>';
  }).join('');
}

/** Bloc "Labels" injecté dans la section Emails (voir loadConfigForm) — Gmail est le référentiel, ce n'est pas un champ CONFIG_FIELDS générique. */
function labelsImportSectionHtml() {
  return '<div class="install-panel labels-import-panel">' +
    '<h3>' + escapeHtml(t('labels.title')) + '</h3>' +
    '<p class="field-hint">' + escapeHtml(t('labels.desc')) + '</p>' +
    '<button id="btn-import-gmail-labels" type="button" class="btn-primary">' + iconSvg('mail') + ' ' + escapeHtml(t('labels.importButton')) + '</button>' +
    '<div id="labels-import-result" class="stat-list"></div>' +
    '<div id="labels-admin-list" class="chip-group"></div>' +
    '</div>';
}

function wireLabelsImportButton() {
  var button = document.getElementById('btn-import-gmail-labels');
  if (!button) return;
  button.addEventListener('click', function () {
    var result = document.getElementById('labels-import-result');
    button.disabled = true;
    result.innerHTML = '<div class="empty-hint">' + escapeHtml(t('common.running')) + '</div>';
    google.script.run
      .withSuccessHandler(function (r) {
        button.disabled = false;
        var importHtml = '<div class="pill pill-success">' + escapeHtml(t('labels.importResult').replace('{imported}', r.imported).replace('{renamed}', r.renamed)) + '</div>';
        if (r.adopted) {
          importHtml += '<div class="pill pill-muted">' + escapeHtml(t('labels.importAdopted').replace('{adopted}', r.adopted)) + '</div>';
        }
        if (r.removed) {
          importHtml += '<div class="pill pill-muted">' + escapeHtml(t('labels.importRemoved').replace('{removed}', r.removed)) + '</div>';
        }
        if (r.sourcesRewritten) {
          importHtml += '<div class="pill pill-muted">' + escapeHtml(t('labels.importSources').replace('{sourcesRewritten}', r.sourcesRewritten)) + '</div>';
        }
        result.innerHTML = importHtml;
        reloadLabels();
      })
      .withFailureHandler(function (err) {
        button.disabled = false;
        result.innerHTML = '<div class="error-text">' + escapeHtml(t('labels.importError') + errorMessage(err)) + '</div>';
      })
      .api_importGmailLabels();
  });
}

function automationSettingsHtml() {
  var jobs = AUTOMATION_JOBS.map(function (id) {
    return '<div class="automation-row"><div class="automation-copy"><label for="automation-' + id + '">' +
      escapeHtml(t('automation.' + id + '.label')) + '</label><div class="field-hint">' +
      escapeHtml(t('automation.' + id + '.desc')) + '</div></div><div class="automation-control">' +
      '<select id="automation-' + id + '" class="automation-frequency" data-automation-id="' + id + '">' +
      automationOptionsHtml() + '</select><span class="automation-status" data-automation-status="' + id + '"></span></div></div>';
  }).join('');
  return '<div class="settings-section" data-settings-section="automation"><div class="automation-heading">' +
    '<h3>' + escapeHtml(t('automation.title')) + '</h3><p>' + escapeHtml(t('automation.desc')) + '</p></div>' + jobs +
    '<button id="btn-save-automation" type="button" class="btn-primary">' + escapeHtml(t('automation.save')) + '</button>' +
    '<div id="automation-result" class="stat-list"></div></div>';
}

function renderAutomationSettings(settings, err) {
  var result = document.getElementById('automation-result');
  if (!result) return;
  if (err) {
    result.innerHTML = '<div class="error-text">' + escapeHtml(errorMessage(err)) + '</div>';
    return;
  }
  settings.forEach(function (setting) {
    var select = document.querySelector('.automation-frequency[data-automation-id="' + setting.id + '"]');
    var status = document.querySelector('[data-automation-status="' + setting.id + '"]');
    if (select) select.value = String(setting.frequencyMinutes);
    if (status) {
      var active = setting.triggerCount > 0;
      status.className = 'automation-status pill ' + (active ? 'pill-success' : 'pill-muted');
      status.textContent = t(active ? 'automation.active' : 'automation.inactive');
    }
  });
}

function loadAutomationSettings() {
  var result = document.getElementById('automation-result');
  if (!result) return;
  result.innerHTML = '<div class="empty-hint">' + escapeHtml(t('common.loading')) + '</div>';
  google.script.run
    .withSuccessHandler(function (settings) { renderAutomationSettings(settings); result.innerHTML = ''; })
    .withFailureHandler(function (err) { renderAutomationSettings([], err); })
    .api_getAutomationSettings();
}

function wireAutomationSettings() {
  var button = document.getElementById('btn-save-automation');
  if (!button) return;
  button.addEventListener('click', function () {
    var values = {};
    document.querySelectorAll('.automation-frequency').forEach(function (select) {
      values[select.dataset.automationId] = Number(select.value);
    });
    var result = document.getElementById('automation-result');
    button.disabled = true;
    result.innerHTML = '<div class="empty-hint">' + escapeHtml(t('common.saving')) + '</div>';
    google.script.run
      .withSuccessHandler(function (settings) {
        button.disabled = false;
        renderAutomationSettings(settings);
        result.innerHTML = '<div class="pill pill-success">' + iconSvg('checkCircle') + ' ' + escapeHtml(t('automation.saved')) + '</div>';
      })
      .withFailureHandler(function (err) {
        button.disabled = false;
        result.innerHTML = '<div class="error-text">' + escapeHtml(errorMessage(err)) + '</div>';
      })
      .api_setAutomationSettings(values);
  });
}

function renderFolderSelection(key) {
  var listEl = document.querySelector('[data-folder-list="' + key + '"]');
  var input = document.querySelector('.config-field[data-key="' + key + '"]');
  if (!listEl || !input) return;
  var selected = folderSelections[key] || [];
  var isSpreadsheet = SPREADSHEET_CONFIG_KEYS.indexOf(key) !== -1;
  input.value = selected.map(function (folder) { return folder.id; }).join(',');
  listEl.innerHTML = selected.map(function (folder) {
    var name = folder.url
      ? '<a href="' + escapeHtml(folder.url) + '" target="_blank" rel="noopener">' + escapeHtml(folder.name) + '</a>'
      : '<span>' + escapeHtml(folder.name) + '</span>';
    return '<div class="folder-selection-row"><span class="folder-selection-name">' + iconSvg(isSpreadsheet ? 'fileText' : 'hardDrive') + name + '</span>' +
      '<button type="button" class="btn-ghost btn-icon folder-selection-remove" data-folder-key="' + escapeHtml(key) +
      '" data-folder-id="' + escapeHtml(folder.id) + '" title="' +
      escapeHtml(t(isSpreadsheet ? 'spreadsheetPicker.remove' : 'folderPicker.remove')) + '">' + iconSvg('trash2') + '</button></div>';
  }).join('');
  listEl.querySelectorAll('.folder-selection-remove').forEach(function (button) {
    button.addEventListener('click', function () {
      folderSelections[key] = selected.filter(function (folder) { return folder.id !== button.dataset.folderId; });
      renderFolderSelection(key);
    });
  });
}

/**
 * Résout les noms/URLs affichés pour tout ce qui est actuellement dans
 * `folderSelections` (juste des ID au chargement, tant que les noms
 * n'ont pas encore été demandés au serveur) — factorisé hors de
 * wireFolderFields pour être rappelable seul, sans réattacher une seconde
 * fois les écouteurs de clic.
 */
function resolveFolderSelections_() {
  var folderIds = [];
  FOLDER_CONFIG_KEYS.forEach(function (key) {
    (folderSelections[key] || []).forEach(function (folder) {
      if (folderIds.indexOf(folder.id) === -1) folderIds.push(folder.id);
    });
  });
  if (folderIds.length) {
    google.script.run.withSuccessHandler(function (folders) {
      var resolved = {};
      folders.forEach(function (folder) { resolved[folder.id] = folder; });
      FOLDER_CONFIG_KEYS.forEach(function (key) {
        folderSelections[key] = (folderSelections[key] || []).map(function (folder) { return resolved[folder.id] || folder; });
        renderFolderSelection(key);
      });
    }).api_resolveDriveFolders(folderIds);
  }
  var fileIds = [];
  SPREADSHEET_CONFIG_KEYS.forEach(function (key) {
    (folderSelections[key] || []).forEach(function (file) {
      if (fileIds.indexOf(file.id) === -1) fileIds.push(file.id);
    });
  });
  if (fileIds.length) {
    google.script.run.withSuccessHandler(function (files) {
      var resolved = {};
      files.forEach(function (file) { resolved[file.id] = file; });
      SPREADSHEET_CONFIG_KEYS.forEach(function (key) {
        folderSelections[key] = (folderSelections[key] || []).map(function (file) { return resolved[file.id] || file; });
        renderFolderSelection(key);
      });
    }).api_resolveDriveFiles(fileIds);
  }
}

function wireFolderFields() {
  document.querySelectorAll('.folder-picker-open').forEach(function (button) {
    button.addEventListener('click', function () { openFolderPicker(button.dataset.folderKey); });
  });
  DRIVE_CONFIG_KEYS.forEach(renderFolderSelection);
  resolveFolderSelections_();
}

function loadConfigForm() {
  if (configFormLoaded) return;
  configFormLoaded = true;

  var container = document.getElementById('config-sections');
  var result = document.getElementById('config-result');
  result.innerHTML = '<div class="empty-hint">' + escapeHtml(t('common.loading')) + '</div>';

  google.script.run
    .withSuccessHandler(function (fields) {
      google.script.run
        .withSuccessHandler(function (values) {
          var bySection = {};
          fields.forEach(function (f) {
            var section = f.section || 'general';
            if (!bySection[section]) bySection[section] = [];
            bySection[section].push(f);
          });
          container.innerHTML = SETTINGS_SECTION_ORDER
            .filter(function (section) { return bySection[section] && bySection[section].length; })
            .map(function (section) {
              var fieldsHtml = bySection[section].map(function (f) { return renderConfigFieldHtml(f, values[f.key] || ''); }).join('');
              var extraHtml = section === 'emails' ? labelsImportSectionHtml() : '';
              return '<div class="settings-section" data-settings-section="' + section + '">' + fieldsHtml + extraHtml + '</div>';
            }).join('') + automationSettingsHtml();
          wireFolderFields();
          wireAutomationSettings();
          wireLabelsImportButton();
          renderLabelsAdminList();
          setSettingsSection(activeSettingsSection);
          loadAutomationSettings();
          result.innerHTML = '';
        })
        .withFailureHandler(function (err) {
          result.innerHTML = '<div class="error-text">' + escapeHtml(errorMessage(err)) + '</div>';
        })
        .api_getConfigValues();
    })
    .withFailureHandler(function (err) {
      result.innerHTML = '<div class="error-text">' + escapeHtml(errorMessage(err)) + '</div>';
    })
    .api_getConfigFields();
}

function openFolderPicker(key) {
  folderPickerState.targetKey = key;
  folderPickerState.multiple = key === 'SCAN_FOLDER_IDS';
  folderPickerState.mode = SPREADSHEET_CONFIG_KEYS.indexOf(key) !== -1 ? 'spreadsheet' : 'folder';
  document.getElementById('folder-picker').hidden = false;
  document.getElementById('folder-picker-search').value = '';
  document.getElementById('folder-picker-title').textContent = t(folderPickerState.mode === 'spreadsheet' ? 'spreadsheetPicker.title' : 'folderPicker.title');
  document.getElementById('folder-picker-select').hidden = folderPickerState.mode === 'spreadsheet';
  loadFolderPickerLocation();
}

function closeFolderPicker() {
  document.getElementById('folder-picker').hidden = true;
  folderPickerState = { targetKey: null, multiple: false, mode: 'folder', listing: null };
}

function loadFolderPickerLocation(folderId) {
  var result = document.getElementById('folder-picker-result');
  result.innerHTML = '<div class="empty-hint">' + escapeHtml(t('folderPicker.loading')) + '</div>';
  google.script.run
    .withSuccessHandler(function (listing) {
      folderPickerState.listing = listing;
      document.getElementById('folder-picker-path').textContent = listing.current.name;
      document.getElementById('folder-picker-up').disabled = !listing.parentId;
      renderFolderPickerFolders();
    })
    .withFailureHandler(function (err) { result.innerHTML = '<div class="error-text">' + escapeHtml(errorMessage(err)) + '</div>'; })
    .api_listDriveFolders(folderId || null, folderPickerState.mode === 'spreadsheet');
}

function renderFolderPickerFolders() {
  var result = document.getElementById('folder-picker-result');
  var listing = folderPickerState.listing;
  if (!listing) return;
  var query = document.getElementById('folder-picker-search').value.trim().toLowerCase();
  var folders = listing.folders.filter(function (folder) { return !query || folder.name.toLowerCase().indexOf(query) !== -1; });
  var files = (listing.files || []).filter(function (file) { return !query || file.name.toLowerCase().indexOf(query) !== -1; });
  var rows = folders.map(function (folder) {
    return '<button type="button" class="folder-picker-row" data-folder-id="' + escapeHtml(folder.id) + '">' +
      iconSvg('hardDrive') + '<span>' + escapeHtml(folder.name) + '</span><span class="folder-picker-chevron">›</span></button>';
  }).concat(files.map(function (file) {
    return '<button type="button" class="folder-picker-row spreadsheet-picker-row" data-file-id="' + escapeHtml(file.id) + '">' +
      iconSvg('fileText') + '<span>' + escapeHtml(file.name) + '</span></button>';
  }));
  result.innerHTML = rows.length ? rows.join('') : '<div class="empty-hint">' +
    escapeHtml(t(folderPickerState.mode === 'spreadsheet' ? 'spreadsheetPicker.empty' : 'folderPicker.empty')) + '</div>';
  result.querySelectorAll('.folder-picker-row').forEach(function (row) {
    row.addEventListener('click', function () {
      if (row.dataset.fileId) {
        selectPickerFile(row.dataset.fileId);
        return;
      }
      document.getElementById('folder-picker-search').value = '';
      loadFolderPickerLocation(row.dataset.folderId);
    });
  });
}

function selectPickerFile(fileId) {
  var key = folderPickerState.targetKey;
  var listing = folderPickerState.listing;
  if (!key || !listing) return;
  var file = (listing.files || []).find(function (candidate) { return candidate.id === fileId; });
  if (!file) return;
  folderSelections[key] = [file];
  renderFolderSelection(key);
  closeFolderPicker();
}

function selectCurrentPickerFolder() {
  var key = folderPickerState.targetKey;
  var listing = folderPickerState.listing;
  if (!key || !listing) return;
  var selected = folderSelections[key] || [];
  if (folderPickerState.multiple) {
    if (!selected.some(function (folder) { return folder.id === listing.current.id; })) selected.push(listing.current);
  } else {
    selected = [listing.current];
  }
  folderSelections[key] = selected;
  renderFolderSelection(key);
  closeFolderPicker();
}

// ----------------------------------------------------------------------
// Documents et sources individuelles : vue unifiée, y compris avant le
// premier scan. Les associations projet d'une source individuelle sont
// administrables directement depuis sa ligne.
// ----------------------------------------------------------------------
var documentsLoaded = false;
var allDocuments = [];
var expandedSourceKey = '';

function uniqueSorted(values) {
  return Array.from(new Set(values)).sort();
}

function populateSelectOptions(selectEl, values, allLabelKey) {
  var current = selectEl.value;
  var options = ['<option value="">' + escapeHtml(t(allLabelKey)) + '</option>']
    .concat(uniqueSorted(values).map(function (v) { return '<option value="' + escapeHtml(v) + '">' + escapeHtml(v) + '</option>'; }));
  selectEl.innerHTML = options.join('');
  selectEl.value = current;
}

function sourceHasActiveProject(doc) {
  if (!projectsLoaded) return true;
  return (doc.projectCodes || []).some(function (code) {
    return allProjects.some(function (project) {
      return project.code === code && project.projectStatus === 'in_progress';
    });
  });
}

function documentPrimaryStatusKey(doc) {
  return doc.explored ? 'explored' : 'pending';
}

function documentGovernanceStatusKey(doc) {
  if (doc.sourceOrigin === 'individual') {
    if (doc.broken) return 'broken';
    if (!doc.assigned) return 'unassigned';
    if (!sourceHasActiveProject(doc)) return 'inactive';
  }
  return '';
}

function documentStatusKeys(doc) {
  return [documentPrimaryStatusKey(doc), documentGovernanceStatusKey(doc)].filter(Boolean);
}

function documentStatusLabel(statusKey) {
  return t('documents.status.' + statusKey);
}

function documentTypeLabel(doc) {
  if (doc.typeLabel) return doc.typeLabel;
  return t(doc.sourceKind === 'meetingNote'
    ? 'documents.curatedSources.kindMeetingNote'
    : 'documents.curatedSources.kindDocument');
}

function populateDocumentFilters(docs) {
  var sourceSelect = document.getElementById('documents-filter-source');
  var currentSource = sourceSelect.value;
  sourceSelect.innerHTML = [
    '<option value="">' + escapeHtml(t('documents.filter.sourceAll')) + '</option>',
    '<option value="gdrive">' + escapeHtml(t('documents.source.gdrive')) + '</option>',
    '<option value="individual">' + escapeHtml(t('documents.source.individual')) + '</option>'
  ].join('');
  sourceSelect.value = currentSource;
  populateSelectOptions(
    document.getElementById('documents-filter-project'),
    docs.reduce(function (labels, d) { return labels.concat(d.projectLabels || (d.projectLabel ? [d.projectLabel] : [])); }, []),
    'documents.filter.allProjects'
  );
  populateSelectOptions(document.getElementById('documents-filter-type'), docs.map(documentTypeLabel).filter(Boolean), 'documents.filter.allTypes');

  var statusSelect = document.getElementById('documents-filter-status');
  var currentStatus = statusSelect.value;
  statusSelect.innerHTML = ['<option value="">' + escapeHtml(t('documents.filter.allStatus')) + '</option>']
    .concat(uniqueSorted(docs.reduce(function (keys, doc) { return keys.concat(documentStatusKeys(doc)); }, [])).map(function (statusKey) {
      return '<option value="' + escapeHtml(statusKey) + '">' + escapeHtml(documentStatusLabel(statusKey)) + '</option>';
    })).join('');
  statusSelect.value = currentStatus;
}

function documentStatusBadgesHtml(doc) {
  var statusKey = documentPrimaryStatusKey(doc);
  var tone = statusKey === 'explored' ? 'success' : 'warning';
  var badges = ['<span class="pill pill-' + tone + '">' + escapeHtml(documentStatusLabel(statusKey)) + '</span>'];
  var governanceStatus = documentGovernanceStatusKey(doc);
  if (governanceStatus) {
    badges.push('<span class="pill pill-' + (governanceStatus === 'inactive' ? 'muted' : 'danger') + '">' + escapeHtml(documentStatusLabel(governanceStatus)) + '</span>');
  }
  if (doc.confidentiality === 'restricted') badges.push('<span class="pill pill-danger">' + escapeHtml(t('documents.restrictedBadge')) + '</span>');
  if (doc.documentStatus !== 'active') badges.push('<span class="pill pill-muted">' + escapeHtml(doc.documentStatus) + '</span>');
  if (doc.shortcutMissing) badges.push('<span class="pill pill-warning">' + escapeHtml(t('documents.curatedSources.shortcutMissingBadge')) + '</span>');
  return badges.join(' ');
}

function documentLabelsHtml(doc) {
  var labels = doc.labelLabels.concat(doc.softwareLabels);
  return labels.map(function (label) { return '<span class="pill pill-muted">' + escapeHtml(label) + '</span>'; }).join(' ');
}

function documentProjectsHtml(doc) {
  var labels = doc.projectLabels || (doc.projectLabel ? [doc.projectLabel] : []);
  return labels.length
    ? labels.map(function (label) { return '<span class="pill pill-muted">' + escapeHtml(label) + '</span>'; }).join(' ')
    : '<span class="empty-hint">—</span>';
}

function documentSourceHtml(doc) {
  var key = doc.sourceOrigin === 'individual' ? 'documents.source.individual' : 'documents.source.gdrive';
  return '<span class="pill ' + (doc.sourceOrigin === 'individual' ? 'pill-success' : 'pill-muted') + '">' + escapeHtml(t(key)) + '</span>';
}

function documentKindOptionHtml(value, labelKey, selectedValue) {
  return '<option value="' + escapeHtml(value) + '"' + (value === selectedValue ? ' selected' : '') + '>' + escapeHtml(t(labelKey)) + '</option>';
}

/** Éditeur complet d'une source individuelle (type, projets, labels) — ouvert via le crayon de la colonne Actions. */
function documentAssignmentEditorHtml(doc) {
  if (expandedSourceKey !== doc.sourceKey || doc.sourceOrigin !== 'individual') return '';
  var projectChoices = allProjects.length
    ? allProjects.map(function (project) {
      return projectChoiceHtml(project, (doc.projectCodes || []).indexOf(project.code) !== -1);
    }).join('')
    : '<div class="empty-hint">' + escapeHtml(projectsLoaded ? t('documents.curatedSources.noProjects') : t('common.loading')) + '</div>';
  var labelChoices = allLabels.length
    ? allLabels.map(function (label) { return chipChoiceHtml(label.code, label.label, (doc.labels || []).indexOf(label.code) !== -1); }).join('')
    : '<div class="empty-hint">' + escapeHtml(t('documents.curatedSources.noThemes')) + '</div>';
  return '<tr class="document-project-editor-row"><td colspan="8"><div class="document-project-editor" data-source-key="' + escapeHtml(doc.sourceKey) + '">' +
    '<div><div class="source-project-label">' + escapeHtml(t('documents.curatedSources.type')) + '</div>' +
    '<select class="document-kind-select">' +
    documentKindOptionHtml('document', 'documents.curatedSources.kindDocument', doc.sourceKind) +
    documentKindOptionHtml('meetingNote', 'documents.curatedSources.kindMeetingNote', doc.sourceKind) +
    '</select></div>' +
    '<div><div class="source-project-label">' + escapeHtml(t('documents.curatedSources.projects')) + '</div>' +
    '<div class="chip-group document-project-chips">' + projectChoices + '</div>' +
    '<p class="field-hint source-scope-warning">' + escapeHtml(t('documents.curatedSources.scopeWarning')) + '</p></div>' +
    '<div><div class="source-project-label">' + escapeHtml(t('documents.curatedSources.labels')) + '</div>' +
    '<div class="chip-group document-label-chips">' + labelChoices + '</div></div>' +
    '<div class="document-project-editor-actions">' +
    '<button type="button" class="btn-primary btn-small document-project-save">' + escapeHtml(t('documents.curatedSources.saveProjects')) + '</button>' +
    '<button type="button" class="btn-ghost btn-small document-project-cancel">' + escapeHtml(t('documents.curatedSources.cancelProjects')) + '</button>' +
    '</div></div></td></tr>';
}

function wireDocumentTableActions() {
  var tbody = document.getElementById('documents-tbody');
  tbody.querySelectorAll('.document-edit-toggle').forEach(function (button) {
    button.addEventListener('click', function () {
      expandedSourceKey = expandedSourceKey === button.dataset.sourceKey ? '' : button.dataset.sourceKey;
      applyDocumentFilters();
    });
  });
  tbody.querySelectorAll('.document-project-editor').forEach(wireProjectChoiceChips);
  tbody.querySelectorAll('.document-project-cancel').forEach(function (button) {
    button.addEventListener('click', function () {
      expandedSourceKey = '';
      applyDocumentFilters();
    });
  });
  tbody.querySelectorAll('.document-project-save').forEach(function (button) {
    button.addEventListener('click', function () {
      var editor = button.closest('.document-project-editor');
      saveCuratedSourceAssignment(
        editor.dataset.sourceKey,
        editor.querySelector('.document-kind-select').value,
        checkedProjectCodes(editor.querySelector('.document-project-chips')),
        checkedChipCodes(editor.querySelector('.document-label-chips'))
      );
    });
  });
  tbody.querySelectorAll('.document-source-remove').forEach(function (button) {
    button.addEventListener('click', function () { removeCuratedSourceAction(button.dataset.sourceKey); });
  });
}

function renderDocumentsTable(docs) {
  document.getElementById('documents-count').textContent = docs.length + t('documents.countSuffix');
  var tbody = document.getElementById('documents-tbody');
  var result = document.getElementById('documents-result');

  if (!docs.length) {
    tbody.innerHTML = '';
    result.innerHTML = '<div class="empty-hint">' + escapeHtml(t('documents.empty')) + '</div>';
    return;
  }
  result.innerHTML = '';
  tbody.innerHTML = docs.map(function (doc) {
    var actionsHtml = doc.sourceOrigin === 'individual'
      ? '<button type="button" class="btn-ghost btn-icon document-edit-toggle" data-source-key="' + escapeHtml(doc.sourceKey) + '" title="' + escapeHtml(t('documents.curatedSources.editProjects')) + '">' + iconSvg('edit') + '</button>' +
        '<button type="button" class="btn-ghost btn-icon document-source-remove" data-source-key="' + escapeHtml(doc.sourceKey) + '" title="' + escapeHtml(t('documents.curatedSources.remove')) + '">' + iconSvg('trash2') + '</button>'
      : '';
    return '<tr>' +
      '<td><a href="' + escapeHtml(doc.url) + '" target="_blank" rel="noopener">' + escapeHtml(doc.title) + '</a></td>' +
      '<td>' + documentSourceHtml(doc) + '</td>' +
      '<td>' + escapeHtml(documentTypeLabel(doc)) + '</td>' +
      '<td class="document-project-cell">' + documentProjectsHtml(doc) + '</td>' +
      '<td class="tags-cell">' + documentLabelsHtml(doc) + '</td>' +
      '<td>' + documentStatusBadgesHtml(doc) + '</td>' +
      '<td>' + (doc.scanDate ? escapeHtml(doc.scanDate.slice(0, 10)) : '<span class="empty-hint">—</span>') + '</td>' +
      '<td class="document-actions-cell">' + actionsHtml + '</td>' +
      '</tr>' + documentAssignmentEditorHtml(doc);
  }).join('');
  wireDocumentTableActions();
}

function applyDocumentFilters() {
  var search = document.getElementById('documents-search').value.trim().toLowerCase();
  var source = document.getElementById('documents-filter-source').value;
  var project = document.getElementById('documents-filter-project').value;
  var type = document.getElementById('documents-filter-type').value;
  var status = document.getElementById('documents-filter-status').value;

  var filtered = allDocuments.filter(function (doc) {
    if (search && doc.title.toLowerCase().indexOf(search) === -1) return false;
    if (source && doc.sourceOrigin !== source) return false;
    var projectLabels = doc.projectLabels || (doc.projectLabel ? [doc.projectLabel] : []);
    if (project && projectLabels.indexOf(project) === -1) return false;
    if (type && documentTypeLabel(doc) !== type) return false;
    if (status && documentStatusKeys(doc).indexOf(status) === -1) return false;
    return true;
  });
  renderDocumentsTable(filtered);
}

function loadDocuments() {
  if (documentsLoaded) return;
  documentsLoaded = true;
  document.getElementById('documents-result').innerHTML = '<div class="empty-hint">' + escapeHtml(t('common.loading')) + '</div>';

  google.script.run
    .withSuccessHandler(function (docs) {
      allDocuments = docs;
      populateDocumentFilters(docs);
      applyDocumentFilters();
    })
    .withFailureHandler(function (err) {
      documentsLoaded = false;
      document.getElementById('documents-result').innerHTML = '<div class="error-text">' + escapeHtml(t('documents.loadError') + errorMessage(err)) + '</div>';
    })
    .api_getDocuments();
}

document.getElementById('documents-search').addEventListener('input', applyDocumentFilters);
document.getElementById('documents-filter-source').addEventListener('change', applyDocumentFilters);
document.getElementById('documents-filter-project').addEventListener('change', applyDocumentFilters);
document.getElementById('documents-filter-type').addEventListener('change', applyDocumentFilters);
document.getElementById('documents-filter-status').addEventListener('change', applyDocumentFilters);
document.getElementById('btn-documents-refresh').addEventListener('click', function () {
  documentsLoaded = false;
  loadDocuments();
});

// ----------------------------------------------------------------------
// Sources individuelles gouvernées : le raccourci Drive n'est qu'une aide
// de navigation. L'autorisation réelle est l'affectation explicite à un ou
// plusieurs projets, persistée dans DRIVE_SOURCES avant tout scan.
// ----------------------------------------------------------------------
function projectChoiceHtml(project, checked) {
  var status = projectStatusLabel(project.projectStatus);
  return '<label class="chip' + (checked ? ' chip-checked' : '') + '" data-project-code="' + escapeHtml(project.code) + '">' +
    '<input type="checkbox"' + (checked ? ' checked' : '') + '>' + escapeHtml(project.label || project.code) +
    ' <span class="project-choice-status">(' + escapeHtml(status) + ')</span></label>';
}

function wireProjectChoiceChips(container) {
  container.querySelectorAll('.chip input[type="checkbox"]').forEach(function (checkbox) {
    checkbox.addEventListener('change', function () {
      checkbox.closest('.chip').classList.toggle('chip-checked', checkbox.checked);
    });
  });
}

function checkedProjectCodes(container) {
  return Array.from(container.querySelectorAll('.chip input[type="checkbox"]:checked')).map(function (checkbox) {
    return checkbox.closest('.chip').dataset.projectCode;
  });
}

/** Puce générique {code, label} — thèmes/sous-thèmes, contrairement aux projets, n'ont ni statut ni association requise. */
function chipChoiceHtml(code, label, checked) {
  return '<label class="chip' + (checked ? ' chip-checked' : '') + '" data-code="' + escapeHtml(code) + '">' +
    '<input type="checkbox"' + (checked ? ' checked' : '') + '>' + escapeHtml(label || code) + '</label>';
}

function checkedChipCodes(container) {
  if (!container) return [];
  return Array.from(container.querySelectorAll('.chip input[type="checkbox"]:checked')).map(function (checkbox) {
    return checkbox.closest('.chip').dataset.code;
  });
}

function renderCuratedAddProjects() {
  var container = document.getElementById('curated-add-projects');
  if (!container) return;
  if (!allProjects.length) {
    container.innerHTML = '<div class="empty-hint">' + escapeHtml(projectsLoaded ? t('documents.curatedSources.noProjects') : t('common.loading')) + '</div>';
    return;
  }
  container.innerHTML = allProjects.map(function (project) { return projectChoiceHtml(project, false); }).join('');
  wireProjectChoiceChips(container);
}

// ----------------------------------------------------------------------
// Labels — vocabulaire unique (remplace themes/subThemes), affectation
// éditoriale optionnelle des sources individuelles ET des threads
// (associable à l'ajout, éditable dans la liste, même pattern que les
// projets ci-dessus). Administration centralisée : le formulaire "+
// Nouveau label" ci-dessous est le seul endroit qui crée un code.
// ----------------------------------------------------------------------
var labelsLoaded = false;
var allLabels = [];

function renderCuratedAddLabels() {
  var container = document.getElementById('curated-add-labels');
  if (!container) return;
  container.innerHTML = allLabels.length
    ? allLabels.map(function (label) { return chipChoiceHtml(label.code, label.label, false); }).join('')
    : '<div class="empty-hint">' + escapeHtml(t('documents.curatedSources.noThemes')) + '</div>';
  wireProjectChoiceChips(container);
}

/** Liste en lecture seule (carte Réglages) — Gmail est le référentiel, aucune création possible ici. */
function renderLabelsAdminList() {
  var container = document.getElementById('labels-admin-list');
  if (!container) return;
  container.innerHTML = allLabels.length
    ? allLabels.map(function (label) { return '<span class="pill pill-muted">' + escapeHtml(label.label) + '</span>'; }).join(' ')
    : '<div class="empty-hint">' + escapeHtml(t('labels.empty')) + '</div>';
}

function loadLabels() {
  if (labelsLoaded) return;
  labelsLoaded = true;
  google.script.run
    .withSuccessHandler(function (labels) {
      allLabels = labels;
      renderCuratedAddLabels();
      renderLabelsAdminList();
      if (expandedSourceKey) applyDocumentFilters();
    })
    .withFailureHandler(function (err) {
      labelsLoaded = false;
      var container = document.getElementById('curated-add-labels');
      if (container) container.innerHTML = '<div class="error-text">' + escapeHtml(t('documents.curatedSources.loadError') + errorMessage(err)) + '</div>';
    })
    .api_listLabels();
}

/** Recharge LABELS depuis le serveur — le cache référentiel vient d'être invalidé par l'écriture (Referentiel.invalidateCache(), effet de bord d'upsertLabel appelé par l'import Gmail), donc cette relecture voit toujours les lignes fraîchement importées. */
function reloadLabels() {
  labelsLoaded = false;
  loadLabels();
}

function removeCuratedSourceAction(sourceKey) {
  var result = document.getElementById('curated-sources-result');
  result.innerHTML = '<div class="empty-hint">' + escapeHtml(t('common.saving')) + '</div>';
  google.script.run
    .withSuccessHandler(function () {
      expandedSourceKey = '';
      documentsLoaded = false;
      loadDocuments();
      result.innerHTML = '';
    })
    .withFailureHandler(function (err) {
      document.getElementById('curated-sources-result').innerHTML = '<div class="error-text">' + escapeHtml(t('documents.curatedSources.addError') + errorMessage(err)) + '</div>';
    })
    .api_removeCuratedSource(sourceKey);
}

function saveCuratedSourceAssignment(sourceKey, kind, projectCodes, labelCodes) {
  var result = document.getElementById('curated-sources-result');
  if (!projectCodes.length) {
    result.innerHTML = '<div class="error-text">' + escapeHtml(t('documents.curatedSources.projectRequired')) + '</div>';
    return;
  }
  result.innerHTML = '<div class="empty-hint">' + escapeHtml(t('common.saving')) + '</div>';
  google.script.run
    .withSuccessHandler(function () {
      result.innerHTML = '<div class="pill pill-success">' + escapeHtml(t('documents.curatedSources.saved')) + '</div>';
      expandedSourceKey = '';
      documentsLoaded = false;
      loadDocuments();
    })
    .withFailureHandler(function (err) {
      result.innerHTML = '<div class="error-text">' + escapeHtml(t('documents.curatedSources.addError') + errorMessage(err)) + '</div>';
    })
    .api_updateCuratedSourceAssignment(sourceKey, kind, projectCodes, labelCodes);
}

function showDocumentsTable() {
  document.querySelectorAll('.documents-toolbar, .table-scroll, #documents-count').forEach(function (el) {
    el.style.display = '';
  });
}

function hideDocumentsTable() {
  document.querySelectorAll('.documents-toolbar, .table-scroll, #documents-count').forEach(function (el) {
    el.style.display = 'none';
  });
}

function showCuratedSourceForm() {
  hideCsvImportForm();
  hideDocumentsTable();
  var card = document.getElementById('curated-source-form-card');
  card.hidden = false;
}

function hideCuratedSourceForm() {
  document.getElementById('curated-source-form-card').hidden = true;
  showDocumentsTable();
}

function resetCuratedSourceForm() {
  document.getElementById('curated-add-url').value = '';
  document.getElementById('curated-add-kind').value = 'document';
  renderCuratedAddProjects();
  renderCuratedAddLabels();
  document.getElementById('curated-sources-result').innerHTML = '';
}

document.getElementById('btn-add-individual-source').addEventListener('click', function () {
  showCuratedSourceForm();
});

document.getElementById('curated-add-cancel').addEventListener('click', function () {
  resetCuratedSourceForm();
  hideCuratedSourceForm();
});

document.getElementById('curated-add-btn').addEventListener('click', function () {
  var input = document.getElementById('curated-add-url');
  var url = input.value.trim();
  if (!url) return;
  var kind = document.getElementById('curated-add-kind').value;
  var projectCodes = checkedProjectCodes(document.getElementById('curated-add-projects'));
  var labelCodes = checkedChipCodes(document.getElementById('curated-add-labels'));
  if (!projectCodes.length) {
    document.getElementById('curated-sources-result').innerHTML = '<div class="error-text">' + escapeHtml(t('documents.curatedSources.projectRequired')) + '</div>';
    return;
  }
  var button = document.getElementById('curated-add-btn');
  button.disabled = true;
  document.getElementById('curated-sources-result').innerHTML = '<div class="empty-hint">' + escapeHtml(t('common.saving')) + '</div>';
  google.script.run
    .withSuccessHandler(function () {
      button.disabled = false;
      documentsLoaded = false;
      loadDocuments();
      resetCuratedSourceForm();
      hideCuratedSourceForm();
    })
    .withFailureHandler(function (err) {
      button.disabled = false;
      document.getElementById('curated-sources-result').innerHTML = '<div class="error-text">' + escapeHtml(t('documents.curatedSources.addError') + errorMessage(err)) + '</div>';
    })
    .api_addCuratedSource(url, kind, projectCodes, labelCodes);
});

// ----------------------------------------------------------------------
// Import CSV (issue #47) — chaque ligne appelle addCuratedSource côté
// serveur (déjà idempotent) ; les erreurs restent locales à leur ligne,
// jamais un échec en cascade sur tout le fichier.
// ----------------------------------------------------------------------
function showCsvImportForm() {
  hideCuratedSourceForm();
  hideDocumentsTable();
  var card = document.getElementById('csv-import-form-card');
  card.hidden = false;
}

function hideCsvImportForm() {
  document.getElementById('csv-import-form-card').hidden = true;
  showDocumentsTable();
}

function resetCsvImportForm() {
  document.getElementById('csv-import-file').value = '';
  document.getElementById('csv-import-result').innerHTML = '';
}

document.getElementById('btn-import-csv').addEventListener('click', function () {
  showCsvImportForm();
});

document.getElementById('csv-import-cancel').addEventListener('click', function () {
  resetCsvImportForm();
  hideCsvImportForm();
});

document.getElementById('csv-import-download-sample').addEventListener('click', function () {
  var sample = 'url,kind,projectCodes,labelCodes\n' +
    'https://drive.google.com/file/d/EXEMPLE_ID/view,document,ALPHA|BETA,MIGRATION\n';
  var blob = new Blob([sample], { type: 'text/csv' });
  var url = URL.createObjectURL(blob);
  var link = document.createElement('a');
  link.href = url;
  link.download = 'myassistant-sources-exemple.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
});

function renderCsvImportResults(results) {
  var succeeded = results.filter(function (r) { return r.success; }).length;
  var failed = results.filter(function (r) { return !r.success; });
  var html = '<div class="pill ' + (failed.length ? 'pill-warning' : 'pill-success') + '">' +
    escapeHtml(t('csvImport.summary').replace('{succeeded}', succeeded).replace('{failed}', failed.length)) + '</div>';
  if (failed.length) {
    html += failed.map(function (r) {
      return '<div class="error-text">' + escapeHtml(r.url || '(url vide)') + ' — ' + escapeHtml(r.error || '') + '</div>';
    }).join('');
  }
  document.getElementById('csv-import-result').innerHTML = html;
}

document.getElementById('csv-import-btn').addEventListener('click', function () {
  var fileInput = document.getElementById('csv-import-file');
  var file = fileInput.files && fileInput.files[0];
  if (!file) return;
  var button = document.getElementById('csv-import-btn');
  var result = document.getElementById('csv-import-result');
  button.disabled = true;
  result.innerHTML = '<div class="empty-hint">' + escapeHtml(t('common.running')) + '</div>';

  var reader = new FileReader();
  reader.onload = function () {
    google.script.run
      .withSuccessHandler(function (results) {
        button.disabled = false;
        renderCsvImportResults(results);
        documentsLoaded = false;
        loadDocuments();
      })
      .withFailureHandler(function (err) {
        button.disabled = false;
        result.innerHTML = '<div class="error-text">' + escapeHtml(t('csvImport.error') + errorMessage(err)) + '</div>';
      })
      .api_importCuratedSourcesFromCsv(String(reader.result || ''));
  };
  reader.onerror = function () {
    button.disabled = false;
    result.innerHTML = '<div class="error-text">' + escapeHtml(t('csvImport.readError')) + '</div>';
  };
  reader.readAsText(file);
});

// ----------------------------------------------------------------------
// Threads — fils Gmail ingérés, en lecture seule. Gmail est l'unique
// référentiel de leurs labels (importés à chaque scan mail, voir
// mail/fetch.ts) : aucune édition possible côté MyAssistant.
// ----------------------------------------------------------------------
var threadsLoaded = false;
var allThreads = [];

function threadLabelsHtml(thread) {
  return (thread.labelLabels || []).map(function (label) { return '<span class="pill pill-muted">' + escapeHtml(label) + '</span>'; }).join(' ');
}

function threadProjectsHtml(thread) {
  var labels = thread.projectLabels || (thread.projectLabel ? [thread.projectLabel] : []);
  return labels.length
    ? labels.map(function (label) { return '<span class="pill pill-muted">' + escapeHtml(label) + '</span>'; }).join(' ')
    : '<span class="empty-hint">—</span>';
}

function renderThreadsTable(threads) {
  document.getElementById('threads-count').textContent = threads.length + t('threads.countSuffix');
  var tbody = document.getElementById('threads-tbody');
  var result = document.getElementById('threads-result');

  if (!threads.length) {
    tbody.innerHTML = '';
    result.innerHTML = '<div class="empty-hint">' + escapeHtml(t('threads.empty')) + '</div>';
    return;
  }
  result.innerHTML = '';
  tbody.innerHTML = threads.map(function (thread) {
    return '<tr>' +
      '<td>' + escapeHtml(thread.subject) + '</td>' +
      '<td class="tags-cell">' + threadProjectsHtml(thread) + '</td>' +
      '<td class="tags-cell">' + threadLabelsHtml(thread) + '</td>' +
      '<td>' + thread.messageCount + '</td>' +
      '<td>' + (thread.lastMessageDate ? escapeHtml(thread.lastMessageDate.slice(0, 10)) : '<span class="empty-hint">—</span>') + '</td>' +
      '</tr>';
  }).join('');
}

function applyThreadFilters() {
  var search = document.getElementById('threads-search').value.trim().toLowerCase();
  var project = document.getElementById('threads-filter-project').value;

  var filtered = allThreads.filter(function (thread) {
    if (search && thread.subject.toLowerCase().indexOf(search) === -1) return false;
    var projectLabels = thread.projectLabels || (thread.projectLabel ? [thread.projectLabel] : []);
    if (project && projectLabels.indexOf(project) === -1) return false;
    return true;
  });
  renderThreadsTable(filtered);
}

function loadThreads() {
  if (threadsLoaded) return;
  threadsLoaded = true;
  document.getElementById('threads-result').innerHTML = '<div class="empty-hint">' + escapeHtml(t('common.loading')) + '</div>';

  google.script.run
    .withSuccessHandler(function (threads) {
      allThreads = threads;
      populateSelectOptions(
        document.getElementById('threads-filter-project'),
        threads.reduce(function (labels, thread) { return labels.concat(thread.projectLabels || (thread.projectLabel ? [thread.projectLabel] : [])); }, []),
        'documents.filter.allProjects'
      );
      applyThreadFilters();
    })
    .withFailureHandler(function (err) {
      threadsLoaded = false;
      document.getElementById('threads-result').innerHTML = '<div class="error-text">' + escapeHtml(t('threads.loadError') + errorMessage(err)) + '</div>';
    })
    .api_getThreads();
}

document.getElementById('threads-search').addEventListener('input', applyThreadFilters);
document.getElementById('threads-filter-project').addEventListener('change', applyThreadFilters);
document.getElementById('btn-threads-refresh').addEventListener('click', function () {
  threadsLoaded = false;
  loadThreads();
});

// ----------------------------------------------------------------------
// Projets (issue #9) — CRUD PROJECTS depuis la webapp, plutôt qu'à la main
// dans la Sheet ou via un script Node (scripts/*.mjs demandent Node + un
// Client ID OAuth, hors de portée d'un poste d'entreprise verrouillé). Un
// seul formulaire pour créer et éditer — comme la modale de tâche de
// `planner` — plutôt que deux écrans qui divergeraient avec le temps.
// N'écrit que les champs d'identité ; les associations (classeur planning,
// label Gmail, jalons) viendront s'ajouter à la fiche projet plus tard,
// chacune indépendante (voir issue #9).
// ----------------------------------------------------------------------
var projectsLoaded = false;
var allProjects = [];
var editingProjectCode = null; // null = mode création, sinon code du projet en cours d'édition

function projectGmailBadgesHtml(names) {
  if (!names || !names.length) return '<span class="empty-hint">—</span>';
  return names.map(function (name) { return '<span class="pill pill-muted">' + escapeHtml(name) + '</span>'; }).join(' ');
}

function projectStatusLabel(status) {
  var keys = {
    in_progress: 'projects.status.inProgress',
    paused: 'projects.status.paused',
    completed: 'projects.status.completed',
    cancelled: 'projects.status.cancelled'
  };
  return keys[status]
    ? t(keys[status])
    : t('projects.status.unknown') + (status ? ' (' + status + ')' : '');
}

function renderProjectsTable(projects) {
  document.getElementById('projects-count').textContent = projects.length + t('projects.countSuffix');
  var tbody = document.getElementById('projects-tbody');
  var result = document.getElementById('projects-result');

  if (!projects.length) {
    tbody.innerHTML = '';
    result.innerHTML = '<div class="empty-hint">' + escapeHtml(t('projects.empty')) + '</div>';
    return;
  }
  result.innerHTML = '';
  tbody.innerHTML = projects.map(function (p) {
    return '<tr>' +
      '<td>' + escapeHtml(p.code) + '</td>' +
      '<td>' + escapeHtml(p.label) + '</td>' +
      '<td>' + escapeHtml(p.scope) + '</td>' +
      '<td><span class="pill ' + (p.projectStatus === 'in_progress' ? 'pill-success' : 'pill-muted') + '">' + escapeHtml(projectStatusLabel(p.projectStatus)) + '</span></td>' +
      '<td class="tags-cell">' + projectGmailBadgesHtml(p.gmailLabelNames) + '</td>' +
      '<td>' + (p.spreadsheetId ? '<a href="' + escapeHtml(plannerWorkbookUrl(p.spreadsheetId)) + '" target="_blank" rel="noopener">' + escapeHtml(t('projects.planning.current')) + '</a>' : '<span class="empty-hint">—</span>') + '</td>' +
      '<td><button type="button" class="btn-ghost btn-small project-edit-btn" data-code="' + escapeHtml(p.code) + '">' + escapeHtml(t('projects.table.edit')) + '</button></td>' +
      '</tr>';
  }).join('');
  tbody.querySelectorAll('.project-edit-btn').forEach(function (button) {
    button.addEventListener('click', function () { startEditProject(button.dataset.code); });
  });
}

function loadProjects() {
  if (projectsLoaded) return;
  projectsLoaded = true;
  document.getElementById('projects-result').innerHTML = '<div class="empty-hint">' + escapeHtml(t('common.loading')) + '</div>';
  google.script.run
    .withSuccessHandler(function (projects) {
      allProjects = projects;
      renderProjectsTable(projects);
      renderCuratedAddProjects();
      if (documentsLoaded) {
        populateDocumentFilters(allDocuments);
        applyDocumentFilters();
      }
    })
    .withFailureHandler(function (err) {
      projectsLoaded = false;
      document.getElementById('projects-result').innerHTML = '<div class="error-text">' + escapeHtml(t('projects.loadError') + errorMessage(err)) + '</div>';
    })
    .api_listProjects();
}

function startEditProject(code) {
  var project = allProjects.filter(function (p) { return p.code === code; })[0];
  if (!project) return;
  editingProjectCode = code;
  document.getElementById('projects-form-title').textContent = t('projects.formTitleEdit').replace('{code}', code);
  document.getElementById('projects-input-code').value = project.code;
  document.getElementById('projects-input-code').disabled = true;
  document.getElementById('projects-input-label').value = project.label || '';
  document.getElementById('projects-input-scope').value = project.scope || '';
  document.getElementById('projects-input-status').value = project.projectStatus || '';
  document.getElementById('projects-input-startDate').value = project.startDate || '';
  document.getElementById('projects-input-endDate').value = project.endDate || '';
  document.getElementById('projects-form-submit').textContent = t('projects.save');
  showProjectForm();

  document.getElementById('projects-gmail-section').hidden = false;
  document.getElementById('projects-gmail-filter').value = '';
  document.getElementById('projects-gmail-result').innerHTML = '';
  loadGmailLabelOptions(project);

  document.getElementById('projects-planning-section').hidden = false;
  document.getElementById('projects-planning-url').value = '';
  document.getElementById('projects-planning-result').innerHTML = '';
  renderPlanningAssociation(project);
}

/** N'affiche/masque pas la carte elle-même (voir showProjectForm/hideProjectForm) — appelée aussi bien pour repartir sur un nouveau projet (carte qu'on va ouvrir) que pour annuler (carte qu'on va fermer). */
function resetProjectForm() {
  editingProjectCode = null;
  document.getElementById('projects-form').reset();
  document.getElementById('projects-input-status').value = 'in_progress';
  document.getElementById('projects-input-code').disabled = false;
  document.getElementById('projects-form-title').textContent = t('projects.formTitleNew');
  document.getElementById('projects-form-submit').textContent = t('projects.create');
  document.getElementById('projects-form-result').innerHTML = '';
  document.getElementById('projects-gmail-section').hidden = true;
  document.getElementById('projects-planning-section').hidden = true;
}

function showProjectForm() {
  var card = document.getElementById('projects-form-card');
  card.hidden = false;
  card.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function hideProjectForm() {
  document.getElementById('projects-form-card').hidden = true;
}

document.getElementById('btn-projects-new').addEventListener('click', function () {
  resetProjectForm();
  showProjectForm();
});

document.getElementById('projects-form-cancel').addEventListener('click', function () {
  resetProjectForm();
  hideProjectForm();
});

document.getElementById('btn-projects-refresh').addEventListener('click', function () {
  projectsLoaded = false;
  loadProjects();
});

document.getElementById('projects-form').addEventListener('submit', function (e) {
  e.preventDefault();
  var payload = {
    code: document.getElementById('projects-input-code').value,
    label: document.getElementById('projects-input-label').value,
    scope: document.getElementById('projects-input-scope').value,
    projectStatus: document.getElementById('projects-input-status').value,
    startDate: document.getElementById('projects-input-startDate').value,
    endDate: document.getElementById('projects-input-endDate').value
  };
  var isEdit = !!editingProjectCode;
  var submitBtn = document.getElementById('projects-form-submit');
  var result = document.getElementById('projects-form-result');
  submitBtn.disabled = true;
  result.innerHTML = '<div class="empty-hint">' + escapeHtml(t('common.saving')) + '</div>';

  var runner = google.script.run
    .withSuccessHandler(function (savedProject) {
      submitBtn.disabled = false;
      result.innerHTML = '<div class="pill pill-success">' + iconSvg('checkCircle') + ' ' + escapeHtml(t(isEdit ? 'projects.saved' : 'projects.created')) + '</div>';
      if (savedProject.projectStatus === 'cancelled') {
        result.innerHTML += '<div class="pill pill-warning" style="margin-top:8px;">' + iconSvg('alertTriangle') + ' ' + escapeHtml(t('projects.cancelledWarning')) + '</div>';
      }
      projectsLoaded = false;
      loadProjects();
      // Laisse le message de succès visible un instant avant de refermer —
      // loadProjects() écrase #projects-result immédiatement (indicateur de
      // chargement), donc la confirmation reste sur #projects-form-result.
      if (savedProject.projectStatus !== 'cancelled') {
        setTimeout(function () {
          resetProjectForm();
          hideProjectForm();
        }, 900);
      }
    })
    .withFailureHandler(function (err) {
      submitBtn.disabled = false;
      result.innerHTML = '<div class="error-text">' + escapeHtml(t(isEdit ? 'projects.saveError' : 'projects.createError') + errorMessage(err)) + '</div>';
    });
  if (isEdit) runner.api_updateProject(payload); else runner.api_createProject(payload);
});

// ----------------------------------------------------------------------
// Association label Gmail (issue #9, étape 2 du parcours) — visible
// seulement en mode édition (startEditProject/resetProjectForm), un
// nouveau projet n'a pas encore de ligne à associer.
// ----------------------------------------------------------------------
var gmailLabelsLoaded = false;
var allGmailLabels = [];
var currentGmailProject = null; // dernier projet rendu — pour ré-rendre les puces au filtre ou après une réponse serveur

/** Puces cochables, une par label Gmail scanné — les déjà associés restent toujours visibles en tête, même filtrés. */
function renderGmailChips(project) {
  currentGmailProject = project;
  var container = document.getElementById('projects-gmail-chips');
  var associated = project.gmailLabelIds || [];
  var query = document.getElementById('projects-gmail-filter').value.trim().toLowerCase();

  var visible = allGmailLabels.filter(function (l) {
    return associated.indexOf(l.id) !== -1 || !query || l.name.toLowerCase().indexOf(query) !== -1;
  });
  visible.sort(function (a, b) {
    var aChecked = associated.indexOf(a.id) !== -1;
    var bChecked = associated.indexOf(b.id) !== -1;
    if (aChecked !== bChecked) return aChecked ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

  if (!visible.length) {
    container.innerHTML = '<div class="empty-hint">' + escapeHtml(t(allGmailLabels.length ? 'projects.gmail.noMatch' : 'projects.gmail.none')) + '</div>';
    return;
  }

  container.innerHTML = visible.map(function (label) {
    var checked = associated.indexOf(label.id) !== -1;
    return '<label class="chip' + (checked ? ' chip-checked' : '') + '" data-label-id="' + escapeHtml(label.id) + '">' +
      '<input type="checkbox"' + (checked ? ' checked' : '') + '>' + escapeHtml(label.name) + '</label>';
  }).join('');

  container.querySelectorAll('.chip').forEach(function (chip) {
    chip.querySelector('input').addEventListener('change', function (e) {
      var labelId = chip.dataset.labelId;
      var label = allGmailLabels.filter(function (l) { return l.id === labelId; })[0];
      if (!label) return;
      chip.classList.add('chip-pending');
      if (e.target.checked) {
        runGmailAction(function (runner) { runner.api_associateGmailLabel(editingProjectCode, label); }, 'projects.gmail.associated', 'projects.gmail.associateError');
      } else {
        runGmailAction(function (runner) { runner.api_removeGmailLabel(editingProjectCode, labelId); }, 'projects.gmail.removed', 'projects.gmail.removeError');
      }
    });
  });
}

function loadGmailLabelOptions(project) {
  if (gmailLabelsLoaded) { renderGmailChips(project); return; }
  gmailLabelsLoaded = true;
  document.getElementById('projects-gmail-chips').innerHTML = '<div class="empty-hint">' + escapeHtml(t('common.loading')) + '</div>';
  google.script.run
    .withSuccessHandler(function (labels) {
      allGmailLabels = labels;
      renderGmailChips(project);
    })
    .withFailureHandler(function (err) {
      gmailLabelsLoaded = false;
      document.getElementById('projects-gmail-result').innerHTML = '<div class="error-text">' + escapeHtml(t('projects.gmail.loadError') + errorMessage(err)) + '</div>';
    })
    .api_listGmailLabels();
}

/** Factorise le call/succès/échec commun aux actions (cocher/décocher/créer) — seule la fonction qui déclenche l'appel serveur diffère. Sur échec, ré-affiche les puces depuis le dernier état connu — annule visuellement la case cochée/décochée en trop. */
function runGmailAction(invoke, successKey, errorKey) {
  var result = document.getElementById('projects-gmail-result');
  result.innerHTML = '<div class="empty-hint">' + escapeHtml(t('common.saving')) + '</div>';
  var runner = google.script.run
    .withSuccessHandler(function (project) {
      // "Créer un nouveau label" renvoie un ID/nom que le catalogue local ne connaît pas encore — on l'y ajoute pour que sa puce apparaisse.
      (project.gmailLabelIds || []).forEach(function (id, i) {
        if (!allGmailLabels.some(function (l) { return l.id === id; })) {
          allGmailLabels.push({ id: id, name: (project.gmailLabelNames || [])[i] || id });
        }
      });
      result.innerHTML = '<div class="pill pill-success">' + iconSvg('checkCircle') + ' ' + escapeHtml(t(successKey)) + '</div>';
      renderGmailChips(project);
      projectsLoaded = false;
      loadProjects();
    })
    .withFailureHandler(function (err) {
      result.innerHTML = '<div class="error-text">' + escapeHtml(t(errorKey) + errorMessage(err)) + '</div>';
      if (currentGmailProject) renderGmailChips(currentGmailProject);
    });
  invoke(runner);
}

document.getElementById('projects-gmail-filter').addEventListener('input', function () {
  if (currentGmailProject) renderGmailChips(currentGmailProject);
});

document.getElementById('projects-gmail-create-btn').addEventListener('click', function () {
  runGmailAction(function (runner) { runner.api_createAndAssociateGmailLabel(editingProjectCode); }, 'projects.gmail.associated', 'projects.gmail.createError');
});

// ----------------------------------------------------------------------
// Association classeur planner dédié (issue #9, étape 3 du parcours) —
// même principe que la section Gmail ci-dessus : visible seulement en
// mode édition, jamais destructif (dissocier ne supprime jamais le
// classeur lui-même, voir admin/index.ts).
// ----------------------------------------------------------------------
function plannerWorkbookUrl(id) {
  return 'https://docs.google.com/spreadsheets/d/' + encodeURIComponent(id) + '/edit';
}

function renderPlanningAssociation(project) {
  var current = document.getElementById('projects-planning-current');
  if (!project.spreadsheetId) {
    current.innerHTML = '<div class="empty-hint">' + escapeHtml(t('projects.planning.none')) + '</div>';
    return;
  }
  current.innerHTML = '<div class="folder-selection-row"><span class="folder-selection-name">' + iconSvg('calendar') +
    '<a href="' + escapeHtml(plannerWorkbookUrl(project.spreadsheetId)) + '" target="_blank" rel="noopener">' + escapeHtml(t('projects.planning.current')) + '</a></span>' +
    '<button type="button" class="btn-ghost btn-icon" id="projects-planning-remove-btn" title="' + escapeHtml(t('projects.planning.remove')) + '">' + iconSvg('trash2') + '</button></div>';
  document.getElementById('projects-planning-remove-btn').addEventListener('click', function () {
    runPlanningAction(function (runner) { runner.api_removeProjectPlannerWorkbook(editingProjectCode); }, 'projects.planning.removed', 'projects.planning.removeError');
  });
}

/** Factorise le call/succès/échec commun aux trois actions (créer/associer/dissocier) — même principe que runGmailAction. */
function runPlanningAction(invoke, successKey, errorKey) {
  var result = document.getElementById('projects-planning-result');
  result.innerHTML = '<div class="empty-hint">' + escapeHtml(t('common.saving')) + '</div>';
  var runner = google.script.run
    .withSuccessHandler(function (project) {
      result.innerHTML = '<div class="pill pill-success">' + iconSvg('checkCircle') + ' ' + escapeHtml(t(successKey)) + '</div>';
      renderPlanningAssociation(project);
      projectsLoaded = false;
      loadProjects();
    })
    .withFailureHandler(function (err) {
      result.innerHTML = '<div class="error-text">' + escapeHtml(t(errorKey) + errorMessage(err)) + '</div>';
    });
  invoke(runner);
}

document.getElementById('projects-planning-associate-btn').addEventListener('click', function () {
  var url = document.getElementById('projects-planning-url').value.trim();
  if (!url) return;
  runPlanningAction(function (runner) { runner.api_associateProjectPlannerWorkbook(editingProjectCode, url); }, 'projects.planning.associated', 'projects.planning.associateError');
});

document.getElementById('projects-planning-create-btn').addEventListener('click', function () {
  runPlanningAction(function (runner) { runner.api_createProjectPlannerWorkbook(editingProjectCode); }, 'projects.planning.associated', 'projects.planning.createError');
});

document.getElementById('btn-install').addEventListener('click', function () {
  var button = document.getElementById('btn-install');
  var result = document.getElementById('install-result');
  button.disabled = true;
  result.innerHTML = '<div class="empty-hint">' + escapeHtml(t('common.running')) + '</div>';

  google.script.run
    .withSuccessHandler(function () {
      button.disabled = false;
      result.innerHTML = '<div class="pill pill-success">' + iconSvg('checkCircle') + ' ' + escapeHtml(t('install.done')) + '</div>';
      configFormLoaded = false;
      loadConfigForm();
    })
    .withFailureHandler(function (err) {
      button.disabled = false;
      result.innerHTML = '<div class="error-text">' + escapeHtml(errorMessage(err)) + '</div>';
    })
    .api_installMyAssistant();
});

document.getElementById('btn-save-config').addEventListener('click', function () {
  var values = {};
  document.querySelectorAll('.config-field').forEach(function (el) {
    values[el.dataset.key] = el.value;
  });
  var result = document.getElementById('config-result');
  result.innerHTML = '<div class="empty-hint">' + escapeHtml(t('common.saving')) + '</div>';

  google.script.run
    .withSuccessHandler(function () {
      result.innerHTML = '<div class="pill pill-success">' + iconSvg('checkCircle') + ' ' + escapeHtml(t('common.saved')) + '</div>';
    })
    .withFailureHandler(function (err) {
      result.innerHTML = '<div class="error-text">' + escapeHtml(errorMessage(err)) + '</div>';
    })
    .api_setConfigValues(values);
});

// ----------------------------------------------------------------------
// Initialisation
// ----------------------------------------------------------------------
applyStaticIcons();
applyTranslations();
wireTabs();
wireLangSwitch();
wireSettingsNav();

document.getElementById('folder-picker-close').addEventListener('click', closeFolderPicker);
document.getElementById('folder-picker-cancel').addEventListener('click', closeFolderPicker);
document.getElementById('folder-picker-select').addEventListener('click', selectCurrentPickerFolder);
document.getElementById('folder-picker-up').addEventListener('click', function () {
  if (folderPickerState.listing && folderPickerState.listing.parentId) loadFolderPickerLocation(folderPickerState.listing.parentId);
});
document.getElementById('folder-picker-search').addEventListener('input', renderFolderPickerFolders);
document.getElementById('folder-picker').addEventListener('click', function (event) {
  if (event.target.id === 'folder-picker') closeFolderPicker();
});

runAction('btn-drive-scan', 'api_triggerDriveScan', function (r, err) { renderDriveResult(r, err); refreshStatus(); });
runAction('btn-mail-scan', 'api_triggerMailScan', renderMailResult);
function renderCorpusVolume(v, err) {
  var el = document.getElementById('volume-result');
  if (err) { el.innerHTML = '<div class="error-text">' + escapeHtml(errorMessage(err)) + '</div>'; return; }

  var locale = currentLang === 'fr' ? 'fr-FR' : 'en-US';
  var pct = Math.min(v.budgetUsedPercent, 100);
  var tone = v.budgetUsedPercent >= 90 ? 'danger' : v.budgetUsedPercent >= 70 ? 'warn' : 'ok';

  var html = statRow('volume.estimated', v.contentTokens.toLocaleString(locale)) +
    '<div class="stat-row"><span class="stat-label">' + escapeHtml(t('stat.budget')) + '</span><span class="stat-value">' + v.budgetUsedPercent + '%</span></div>' +
    '<div class="progress-track"><div class="progress-fill ' + tone + '" style="width:' + pct + '%;"></div></div>';

  // Le chiffre EXACT du dernier rendu, à côté de l'estimation : les deux se
  // complètent, l'estimation étant structurellement inférieure.
  var last = v.lastRender;
  html += statRow(
    'volume.lastRender',
    last ? last.estimatedTokens.toLocaleString(locale) + ' (' + last.budgetUsedPercent + '%) — ' + String(last.at).slice(0, 10) : t('volume.lastRenderNever'),
    last ? null : 'muted'
  );

  var overBudget = (v.heaviestSources || []).filter(function (s2) { return s2.overBudget; });
  if (overBudget.length) {
    html += '<div class="pill pill-warning" style="margin-top:8px;">' + iconSvg('alertTriangle') + ' ' +
      escapeHtml(t('volume.indexOnly').replace('{count}', overBudget.length)) + '</div>';
  }

  var projects = v.byProject || [];
  if (projects.length) {
    html += '<div class="stat-row" style="margin-top:8px;"><span class="stat-label">' + escapeHtml(t('volume.byProject')) + '</span></div>';
    html += '<ul class="quarantine-list">' + projects.map(function (p) {
      var counts = t('volume.projectLine').replace('{docs}', p.documents).replace('{threads}', p.threads);
      if (p.indexOnlySources) counts += ', ' + t('volume.overCap').replace('{count}', p.indexOnlySources);
      return '<li>' + escapeHtml(p.label) + ' — ' + escapeHtml(p.contentTokens.toLocaleString(locale)) +
        ' (' + escapeHtml(counts) + ')</li>';
    }).join('') + '</ul>';
  }

  html += '<p class="settings-hint" style="margin-top:8px;">' + escapeHtml(t('volume.approxNote')) + '</p>';
  el.innerHTML = html;
}

function refreshCorpusVolume() {
  google.script.run
    .withSuccessHandler(function (v) { renderCorpusVolume(v); })
    .withFailureHandler(function (err) { renderCorpusVolume(null, err); })
    .api_getCorpusVolume();
}

runAction('btn-render', 'api_triggerRenderMarkdown', function (r) {
  renderMarkdownResult(r);
  // Une génération vient de poser un nouveau « dernier rendu » : la jauge
  // doit le refléter sans que l'utilisateur ait à la rafraîchir.
  refreshCorpusVolume();
});
document.getElementById('btn-volume').addEventListener('click', refreshCorpusVolume);
document.getElementById('btn-status').addEventListener('click', refreshStatus);

refreshStatus();
// Le volume est lu à l'ouverture : c'est tout l'intérêt, connaître l'état
// sans avoir à déclencher une génération.
refreshCorpusVolume();

google.script.run
  .withSuccessHandler(function (info) {
    document.getElementById('build-badge').textContent = info && info.sha ? info.sha : '—';
  })
  .withFailureHandler(function () {
    document.getElementById('build-badge').textContent = '—';
  })
  .version();
