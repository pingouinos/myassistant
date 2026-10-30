// Interface de `projects` (DECISIONS.md D-030) : un projet à la fois, ses
// tâches en Kanban (sous-tâches à la ClickUp) ou en Gantt, et le détail d'une
// carte avec son Activité. Les droits réels sont portés par Drive : l'interface
// ne fait que masquer ce qu'un lecteur ne peut pas faire.

const LANG_STORAGE_KEY = 'myassistant_lang';
const PREFS_KEY = 'myassistant.projects.prefs.v1';

const STRINGS = {
  fr: {
    'project.switch': 'Changer de projet',
    'project.none': 'Tu n\'as encore accès à aucun projet. Demande à un administrateur de t\'ajouter comme membre.',
    'project.noneAdmin': 'Aucun projet pour l\'instant : crée le premier depuis l\'administration.',
    'project.openAdmin': 'Ouvrir l\'administration',
    'project.unknown': 'Le projet « {code} » n\'existe pas ou tu n\'y as pas accès.',
    'project.openSheet': 'Ouvrir le classeur du projet',
    'role.admin': 'Admin', 'role.editor': 'Éditeur', 'role.viewer': 'Lecteur',
    'setup.install': 'Installer l\'application',
    'setup.installing': 'Installation…',
    'setup.done': 'Application installée : tu en es l\'administrateur.',
    'setup.eyebrow': 'Première installation',
    'setup.notAllowed': 'L\'application n\'est pas encore installée. Seul l\'administrateur qui l\'a déployée peut l\'installer : reviens une fois qu\'il t\'aura ajouté comme utilisateur.',
    'setup.welcome': 'Bienvenue dans MyAssistant Projects',
    'setup.intro': 'Avant de créer ton premier projet, l\'application a besoin d\'un classeur central : il contient la liste des utilisateurs et le registre des projets. Les classeurs des projets seront créés dans le même dossier que lui.',
    'setup.step1': 'Classeur central',
    'setup.step2': 'Utilisateurs',
    'setup.step3': 'Premier projet',
    'setup.recommended': 'Recommandé',
    'setup.createTitle': 'Créer un nouveau classeur',
    'setup.createText': 'Un classeur « MyAssistant_Projects_Central » est créé dans ton Drive. Pour travailler en équipe, déplace-le dans le Drive partagé avant de créer le premier projet.',
    'setup.create': 'Créer le classeur',
    'setup.existingTitle': 'Reprendre un classeur existant',
    'setup.existingText': 'Colle le lien d\'un Google Sheet auquel tu as accès en écriture, par exemple un classeur vide déjà créé dans le Drive partagé.',
    'setup.existingPlaceholder': 'https://docs.google.com/spreadsheets/d/…',
    'setup.useExisting': 'Utiliser ce classeur',
    'setup.footer': 'Tu deviendras administrateur de l\'application. Les autres personnes y accèdent une fois ajoutées depuis l\'administration ; rien n\'est partagé avant.',
    'filter.searchPlaceholder': 'Rechercher une carte…',
    'filter.button': 'Recherche avancée',
    'filter.clear': 'Tout effacer',
    'query.field.title': 'Titre', 'query.field.description': 'Description', 'query.field.parent': 'Tâche parente',
    'query.field.tags': 'Tag', 'query.field.priority': 'Priorité', 'query.field.owners': 'Porteur', 'query.field.state': 'Statut',
    'query.field.start': 'Début', 'query.field.due': 'Échéance', 'query.field.end': 'Fin',
    'query.field.inPlanning': 'Au planning', 'query.field.milestone': 'Jalon',
    'query.op.contains': 'contient', 'query.op.notContains': 'ne contient pas', 'query.op.is': 'est', 'query.op.startsWith': 'commence par',
    'query.op.under': 'est sous', 'query.op.notUnder': "n'est pas sous", 'query.op.in': 'est parmi', 'query.op.notIn': "n'est pas parmi",
    'query.op.before': 'avant le', 'query.op.after': 'après le', 'query.op.between': 'entre le', 'query.op.empty': 'est vide', 'query.op.notEmpty': "n'est pas vide",
    'query.op.yes': 'oui', 'query.op.no': 'non',
    'query.op.eq': 'est égal à', 'query.op.gt': 'est supérieur à', 'query.op.lt': 'est inférieur à',
    'query.customFields': 'Champs personnalisés',
    'card.fieldValue': '{name} : {value}', 'field.custom': '« {name} »',
    'query.join.and': 'ET', 'query.join.or': 'OU',
    'query.and': 'et le',
    'query.add': '+ Ajouter une condition',
    'query.remove': 'Retirer cette condition',
    'query.pick': 'Choisir…',
    'query.find': 'Chercher…',
    'query.typeText': 'Texte à chercher',
    'query.found': '{n} tâche(s) trouvée(s)',
    'query.close': 'Fermer',
    'query.hint': 'Le ET passe avant le OU : A ET B OU C se lit (A ET B) OU C. Une sous-tâche trouvée garde sa carte parente visible.',
    'filter.empty': 'Aucun',
    'filter.noOwner': 'Sans porteur',
    'subtasks.title': 'Affichage des sous-tâches',
    'subtasks.collapsed': 'Sous-tâches repliées',
    'subtasks.expanded': 'Sous-tâches dépliées',
    'subtasks.separate': 'Sous-tâches en cartes',
    'subtasks.addPlaceholder': '+ Ajouter une sous-tâche (Entrée)',
    'subtasks.saveFirst': 'Enregistre la carte avant d\'y ajouter des sous-tâches.',
    'subtasks.maxDepth': '{n} niveaux au plus : cette carte ne peut plus avoir de sous-tâches.',
    'deps.section': 'Dépendances',
    'cf.section': 'Champs personnalisés', 'cf.add': 'Nouveau champ (admins du projet)',
    'cf.hideEmpty': 'Masquer les vides', 'cf.showEmpty': 'Afficher les vides ({count})',
    'cf.none': 'Aucun champ pour ce projet : ajoute le premier avec +.',
    'cf.namePlaceholder': 'Nom du champ', 'cf.optionsPlaceholder': 'Valeurs, séparées par des virgules',
    'cf.create': 'Ajouter', 'cf.created': 'Champ « {name} » ajouté.',
    'cf.off': 'Retirer ce champ de la carte (sa valeur est effacée)',
    'cf.showFieldPick': 'Afficher un champ…',
    'ftype.text': 'Texte', 'ftype.number': 'Nombre', 'ftype.date': 'Date', 'ftype.select': 'Liste', 'ftype.checkbox': 'Case à cocher',
    'deps.title': 'Prédécesseurs',
    'deps.addPlaceholder': 'Cherche une tâche par son nom…',
    'deps.saveFirst': 'Enregistre la carte avant de la lier à d\'autres tâches.',
    'deps.hint': 'Type et décalage en jours travaillés (négatif = chevauchement). Pris en compte à l\'enregistrement de la carte.',
    'deps.successors': 'Successeurs',
    'deps.addSuccessor': 'Cherche une tâche par son nom…',
    'deps.inherited': 'Liens posés sur une tâche parente (à modifier depuis sa fiche)',
    'deps.via': 'via « {title} »',
    'deps.missing': 'tâche introuvable',
    'deps.remove': 'Supprimer ce lien',
    'deps.edit': 'Modifier le type et le décalage',
    'deps.addPred': 'Ajouter un prédécesseur',
    'deps.addSucc': 'Ajouter un successeur',
    'deps.editDone': 'Terminer la modification',
    'deps.lag': 'Décalage (jours)',
    'deps.lagShort': '{n} j',
    'deps.noMatch': 'Aucune tâche au planning ne correspond (ni elle-même, ni sa tâche parente ou ses sous-tâches, ni un lien qui créerait une boucle).',
    'sort.title': 'Tri des cartes',
    'sort.priority': 'Tri : priorité',
    'sort.due': 'Tri : échéance',
    'sort.order': 'Tri : ordre manuel',
    'task.new': '+ Nouvelle carte',
    'template.saveTitle': 'Copier cette carte et ses sous-tâches en modèle, réutilisable dans ce projet',
    'template.saved': 'Modèle « {title} » enregistré ({n} tâche(s)).',
    'template.pick': 'Modèle',
    'template.option': '{title} ({n} tâches)',
    'template.only': 'Enregistrer seulement comme modèle (sans créer de carte)',
    'template.onlyTitle': 'Le modèle apparaîtra dans la liste « Modèle » des prochaines cartes ; aucune carte n\'est ajoutée au projet.',
    'template.removeThis': 'Retirer ce modèle',
    'template.create': 'Créer le modèle',
    'template.confirmRemove': 'Retirer le modèle « {title} » ? Les cartes déjà créées depuis lui ne changent pas.',
    'template.removed': 'Modèle « {title} » retiré.',
    'template.created': '« {title} » créé depuis le modèle ({n} tâche(s)).',
    'template.clear': 'Sans modèle',
    'template.search': 'Rechercher un modèle…',
    'taskMenu.title': 'Plus d\'actions',
    'taskMenu.pick': 'Partir d\'un modèle…',
    'taskMenu.save': 'Enregistrer comme modèle…',
    'taskMenu.apply': 'Appliquer un modèle…',
    'taskMenu.manage': 'Modèles du projet…',
    'templates.title.pick': 'Partir d\'un modèle',
    'templates.title.apply': 'Appliquer un modèle',
    'templates.title.save': 'Enregistrer comme modèle',
    'templates.title.manage': 'Modèles du projet',
    'templates.hint.pick': 'Le modèle pré-remplit la carte ; ses sous-tâches sont créées avec elle.',
    'templates.hint.apply': 'Les sous-tâches du modèle sont ajoutées sous cette carte, datées à partir de son début.',
    'templates.hint.save': '« {title} » et ses sous-tâches deviennent un nouveau modèle, ou remplacent un modèle existant.',
    'templates.hint.manage': '« Modifier » ouvre le modèle dans l\'espace Modèles : Kanban, Gantt et fiches, comme dans le projet.',
    'templates.saveNew': '+ Nouveau modèle « {title} »',
    'templates.replace': 'Remplacer',
    'templates.edit': 'Modifier',
    'templates.count': '{n} tâches',
    'templates.single': '1 tâche',
    'templates.none': 'Aucun modèle dans ce projet pour l\'instant.',
    'templates.noMatch': 'Aucun modèle ne correspond.',
    'templates.confirmReplace': 'Remplacer le contenu du modèle « {template} » par « {title} » et ses sous-tâches ? Les cartes déjà créées depuis lui ne changent pas.',
    'templates.replaced': 'Modèle « {template} » remplacé ({n} tâche(s)).',
    'templates.applied': '{n} sous-tâche(s) ajoutée(s) sous « {title} ».',
    'templates.noChildren': '« {title} » n\'a pas de sous-tâches à ajouter.',
    'templates.banner': 'Tu modifies les modèles de ce projet. Ces tâches ne sont ni dans le projet ni dans Google Tasks : « Modèle » sur une nouvelle carte en crée une copie.',
    'templates.back': 'Revenir au projet',
    'templates.new': '+ Nouveau modèle',
    'task.newTitle': 'Nouvelle carte',
    'task.created': 'Carte créée.',
    'task.saved': 'Carte enregistrée.',
    'task.notified': 'Carte enregistrée ; e-mail envoyé à {list}.',
    'task.unnotified': 'Carte enregistrée, mais l\'e-mail à {list} n\'est pas parti.',
    'mailAuth.text': 'Ton compte n\'a pas encore autorisé MyAssistant à envoyer des e-mails. Clique sur « Autoriser l\'envoi d\'e-mails », accepte l\'écran Google (tu peux tout cocher), puis recommence.',
    'mailAuth.button': 'Autoriser l\'envoi d\'e-mails',
    'mailAuth.close': 'Fermer',
    'task.unknownCard': 'Cette carte n\'existe plus dans le projet.',
    'task.deleted': 'Carte supprimée.',
    'task.deleteConfirm': 'Supprimer « {title} » ?',
    'task.deleteConfirmBranch': 'Supprimer « {title} » et ses {n} sous-tâches ?',
    'task.moved': '« {title} » → {state}',
    'task.root': '— Aucune (niveau 1) —',
    'task.empty': 'Aucune carte',
    'task.drillHint': '« {title} » : ses sous-tâches en cartes.',
    'task.subtaskCount': '{done}/{total} sous-tâches terminées',
    'task.lateOutside': '{n} sous-tâche(s) hors planning en retard',
    'task.inPlanning': 'Au planning',
    'task.milestone': 'Jalon',
    'task.hasDescription': 'A une description',
    'task.closeParent': 'Toutes les sous-tâches de « {title} » sont terminées. La terminer aussi ?',
    'planning.cascadeOn': 'Mettre au planning fera aussi entrer : {list}. Continuer ?',
    'planning.cascadeOff': 'Retirer du planning retirera aussi : {list}. Continuer ?',
    'planning.rollup': 'Calculé depuis les sous-tâches au planning : {start} → {end}, {progress} %.',
    'planning.rollupOutside': '{n} sous-tâche(s) hors planning non terminée(s).',
    'form.state': 'Statut',
    'form.priority': 'Priorité',
    'form.due': 'Échéance',
    'form.dates': 'Dates',
    'form.planning': 'Planning', 'form.lockedShort': '🔒', 'form.progressShort': 'Avancement',
    'form.move': 'Déplacer…', 'form.moveTitle': 'Changer la carte parente',
    'add.fields': 'Ajouter des champs', 'add.subtask': 'Ajouter une sous-tâche', 'add.deps': 'Ajouter des dépendances', 'add.link': 'Joindre un lien', 'add.repeat': 'Répéter la tâche',
    'dates.prevMonth': 'Mois précédent', 'dates.nextMonth': 'Mois suivant',
    'dates.duration': 'Durée', 'dates.workdays': 'jours travaillés',
    'dates.days': '{n} j', 'dates.daysLong': '{n} jours travaillés', 'dates.dayLong': '1 jour travaillé',
    'dates.repeat': 'Répéter…', 'dates.milestone': 'Jalon',
    'dates.today': 'Aujourd\'hui', 'dates.tomorrow': 'Demain', 'dates.endOfWeek': 'Fin de semaine',
    'dates.nextWeek': 'Semaine prochaine', 'dates.twoWeeks': 'Dans 2 semaines', 'dates.endOfMonth': 'Fin du mois',
    'dates.clear': 'Effacer',
    'form.owner': 'Porteurs',
    'form.tags': 'Tags',
    'form.parent': 'Carte parente',
    'form.nature': 'Nature',
    'form.recurrence': 'Récurrence',
    'recurrence.none': 'Aucune',
    'recurrence.Daily': 'Quotidienne',
    'recurrence.Weekly': 'Hebdomadaire',
    'recurrence.Monthly': 'Mensuelle',
    'recurrence.everyDaily': 'Tous les … jours travaillés',
    'recurrence.everyWeekly': 'Toutes les … semaines',
    'recurrence.everyMonthly': 'Tous les … mois',
    'recurrence.start': 'À partir du',
    'recurrence.duration': 'Durée de chaque occurrence (j)',
    'recurrence.endAfter': 'Fin après',
    'recurrence.occurrences': 'occurrences',
    'recurrence.endBy': 'Fin le',
    'recurrence.days': 'L,M,M,J,V,S,D',
    'recurrence.hint': 'Comme dans MS Project : chaque occurrence devient une sous-tâche datée (« Titre 1 », « Titre 2 »…), 100 au plus. Modifier la série régénère celles pas encore commencées. Google Tasks ne reçoit que celles des 7 prochains jours.',
    'recurrence.occurrenceOf': 'Occurrence {n} de la série « {title} ».',
    'recurrence.legacy': 'Ancienne récurrence « {frequency} » : choisis un rythme pour générer les occurrences.',
    'recurrence.saved': '{n} occurrence(s) dans la série.',
    'form.inPlanning': 'Au planning (visible dans le Gantt)',
    'form.start': 'Début',
    'menu.language': 'Langue',
    'gantt.rescheduled': '{count} tâche(s) dépendante(s) reportée(s).',
    'versions.title': 'Versions et historique',
    'versions.freezeHint': "Enregistre les dates, l'avancement et les liens des tâches au planning dans l'onglet « Versions » du classeur.",
    'versions.namePlaceholder': 'Nom de la version (ex. Baseline COPIL)',
    'versions.notePlaceholder': 'Description (facultatif)',
    'versions.freeze': 'Créer la version',
    'versions.create': 'Créer une version',
    'versions.cancel': 'Annuler',
    'versions.close': 'Fermer',
    'versions.none': 'Aucune version figée pour l\'instant.',
    'versions.loading': 'Chargement…',
    'versions.colName': 'Nom',
    'versions.colModified': 'Modifié',
    'versions.current': 'Planning actuel',
    'versions.currentMeta': 'modifiable',
    'versions.showChanges': 'Voir les changements',
    'versions.since': 'Depuis « {name} »',
    'versions.more': '… et {n} autre(s)',
    'versions.compareDetail': 'Comparer en détail',
    'versions.compare': 'Comparer',
    'versions.compareTitle': 'Choisir deux entrées à comparer : la Base, puis la Cible',
    'versions.pickBase': 'Clique la Base (en bleu).',
    'versions.pickTarget': 'Clique la Cible (en rouge).',
    'versions.open': 'Ouvrir',
    'versions.compareWith': 'Comparer (Base : « {name} »)',
    'versions.base': 'Base',
    'versions.target': 'Cible',
    'versions.swap': 'Inverser',
    'versions.swapTitle': 'Échanger la Base et la Cible',
    'versions.stop': 'Arrêter la comparaison',
    'versions.listAll': 'Lister toutes les tâches',
    'versions.summary': 'Fin du projet {shift} j · {slipped} finissent plus tard · {added} ajoutée(s) · {removed} retirée(s)',
    'versions.noDiff': 'Aucune différence.',
    'versions.tabDiff': 'Différences',
    'versions.tabSlips': 'Glissements',
    'slips.summary': 'Fin du projet {shift} j · {count} tâche(s) finissent plus tard · {own} j propres, {inherited} j subis',
    'slips.own': '{n} j propres',
    'slips.inherited': '{n} j subis',
    'slips.pushedBy': 'poussée par « {name} »',
    'slips.postponed': '{n} report(s)',
    'slips.blocked': 'bloquée {n} j',
    'slips.waiting': 'en attente {n} j',
    'slips.none': 'Aucune tâche ne finit plus tard que dans la Base.',
    'slips.loading': 'Lecture de l\u2019activité…',
    'slips.legend': 'Plein : glissement propre · hachuré : subi (poussée par une précédente)',
    'slips.hint': 'Clic : situe la tâche dans le Gantt · double-clic : ouvre la carte',
    'versions.diff.changed': 'dates différentes',
    'versions.diff.base': 'dans la Base seulement',
    'versions.diff.target': 'dans la Cible seulement',
    'versions.diff.same': 'identique',
    'versions.diff.moved': 'rattachée ailleurs',
    'versions.days': 'j',
    'versions.notShown': 'Cette tâche n\'est pas dans le Gantt affiché.',
    'versions.sameVersion': 'Choisis deux entrées différentes.',
    'versions.frozen': 'Version « {name} » créée ({count} tâches).',
    'form.end': 'Fin (échéance)',
    'form.duration': 'Durée (j)',
    'form.durationTitle': 'Jours travaillés du projet, début et fin compris, comme la colonne « Jours » du Gantt. Changer la durée recalcule la fin, et inversement.',
    'form.progress': 'Avancement %',
    'form.milestone': 'Jalon',
    'form.locked': '🔒 Verrouillée dans le Gantt',
    'form.lockedTitle': "Une tâche verrouillée ne peut plus être glissée ni étirée dans le Gantt. Un jalon suit ses liens comme une tâche, sauf s'il est verrouillé.",
    'form.description': 'Description',
    'form.links': 'Liens',
    'form.subtasks': 'Sous-tâches',
    'placeholder.title': 'Titre de la carte',
    'placeholder.description': 'Contexte, objectif, critères de fin…',
    'placeholder.owner': 'Nom ou email…',
    'picker.search': 'Rechercher…',
    'picker.searchTag': 'Tag existant ou nouveau…',
    'picker.searchType': 'Nature…',
    'picker.noMatch': 'Aucune correspondance',
    'owner.searching': 'Recherche dans l\'annuaire…',
    'owner.noMatch': 'Personne trouvée : Entrée pour l\'ajouter en texte libre.',
    'owner.noEmail': 'Sans email : pas une personne de l\'annuaire',
    'links.add': 'Ajouter un lien',
    'links.addButton': 'Ajouter',
    'links.urlPlaceholder': 'https://…',
    'links.titlePlaceholder': 'Titre (facultatif)',
    'links.rename': 'Renommer',
    'links.remove': 'Retirer',
    'links.invalid': 'Le lien doit commencer par http:// ou https://.',
    'links.noUrl': 'sans lien',
    'links.more': '{n} lien(s) de plus',
    'source.open': 'Ouvrir l\'élément d\'origine',
    'source.link': 'Origine',
    'source.account': 'Compte Google : {email}',
    'source.tasksOf': 'Tasks de {name}',
    'activity.title': 'Activité',
    'activity.placeholder': 'Écrire un commentaire…',
    'activity.send': 'Commenter',
    'activity.empty': 'Rien pour l\'instant.',
    'activity.loading': 'Chargement…',
    'activity.edit': 'Modifier',
    'activity.delete': 'Supprimer',
    'activity.deleteConfirm': 'Supprimer ce commentaire ?',
    'activity.edited': '(modifié)',
    'activity.created': 'a créé la carte',
    'activity.deleted': 'a supprimé la carte',
    'activity.changed': 'a changé {field} : {before} → {after}',
    'activity.set': 'a mis {field} à {after}',
    'activity.cleared': 'a vidé {field}',
    'activity.saveFirst': 'L\'activité apparaît une fois la carte créée.',
    'activity.tabComments': 'Commentaires', 'activity.tabChanges': 'Activité', 'activity.tabAll': 'Tout',
    'activity.noComments': 'Aucun commentaire.', 'activity.noChanges': 'Aucun changement.',
    'field.title': 'le titre', 'field.state': 'le statut', 'field.priority': 'la priorité', 'field.owner': 'les porteurs',
    'field.due': 'l\'échéance', 'field.start': 'le début', 'field.end': 'la fin', 'field.parentId': 'la carte parente',
    'field.inPlanning': '« au planning »', 'field.milestone': '« jalon »', 'field.locked': '« verrouillée »',
    'state.Not started': 'À faire', 'state.In progress': 'En cours', 'state.Waiting': 'En attente', 'state.Blocked': 'Bloqué', 'state.Done': 'Terminé',
    'priority.P0': 'P0 · critique', 'priority.P1': 'P1 · haute', 'priority.P2': 'P2 · normale', 'priority.P3': 'P3 · basse',
    'action.delete': 'Supprimer',
    'action.removeFromProject': 'Retirer du projet',
    'action.removeFromProjectTitle': 'Retire la carte sans toucher à la tâche dans Google Tasks ; elle ne sera plus importée.',
    'task.removeConfirm': 'Retirer « {title} » du projet ? La tâche reste dans Google Tasks et ne sera plus importée.',
    'task.removed': 'Carte retirée du projet ; la tâche reste dans Google Tasks.',
    'action.cancel': 'Annuler',
    'action.save': 'Enregistrer',
    'action.create': 'Créer',
    'admin.tooltip': 'Administration',
    'readonly.banner': 'Lecture seule : tu es lecteur de ce projet.',
    'embed.open': 'Ouvrir dans MyAssistant ↗',
    'toast.loading': 'Chargement…',
    'busy.loading': 'Chargement…',
    'busy.saving': 'Enregistrement…',
    'toast.error': 'Erreur : {message}',
    'boot.reload': 'Recharger l\'application',
    'gantt.unavailable': 'Le Gantt n\'a pas pu se charger (bibliothèque bloquée ?).',
    'view.network': 'Graphe',
    'view.networkTitle': 'Dépendances entre les tâches au planning, chemin critique en rouge',
    'gtasks.pushed': '{count} envoyée(s) dans Google Tasks.',
    'gtasks.inbox': '{count} tâche(s) à trier.',
    'inbox.title': 'À trier',
    'inbox.tooltip': 'Tâches Google Tasks à ranger dans un projet',
    'inbox.hint': 'Tâches de tes listes Google Tasks qu\'aucun projet ne connaît encore. Range-les dans un projet (et un lot), ou rattache-les à une tâche qui existe déjà : elles restent liées à Google Tasks.',
    'inbox.loading': 'Lecture de tes listes Google Tasks…',
    'inbox.empty': 'Rien à trier.',
    'inbox.noLot': '— sans lot —',
    'inbox.file': 'Ranger',
    'inbox.dismiss': 'Ignorer',
    'inbox.dismissTitle': 'Ne plus la proposer ici (elle reste dans Google Tasks)',
    'inbox.filed': 'Rangée dans {project}.',
    'inbox.attach': 'Rattacher…',
    'inbox.attachTitle': 'La lier à une tâche qui existe déjà dans le projet choisi, au lieu d\'en créer une',
    'inbox.attachSearch': 'Chercher la tâche existante…',
    'inbox.attachNone': 'Aucune tâche ouverte libre dans ce projet.',
    'inbox.attached': 'Rattachée à « {title} ».',
    'inbox.attachedCopy': 'Rattachée à « {title} » ; sa copie dans la liste MyAssistant a été supprimée.',
    'activity.gtaskLinked': 'a rattaché la tâche Google « {title} »',
    'inbox.noProject': 'Tu n\'es éditeur d\'aucun projet : rien ne peut être rangé.',
    'gtasks.toolbar': 'Google Tasks',
    'gtasks.toolbarTitle': 'Synchroniser tes Google Tasks, puis trier ce qui arrive',
    'admin.button': 'Administration',
    'help.tooltip': 'Aide : guide d\'utilisation (touche ?)',
    'help.menu': 'Aide',
    'help.title': 'Guide d\'utilisation',
    'help.newTab': 'Ouvrir dans un onglet',
    'releases.title': 'Nouveautés',
    'releases.badge': 'Nouveautés depuis ta dernière visite',
    'inbox.importedTitle': 'Importées dans un projet',
    'inbox.importedHint': 'Tâches de listes au nom d\'un projet, rangées d\'office par cette synchro. « Ignorer » les retire du projet sans les toucher dans Google ; elles passent alors dans « À trier », pour les ranger dans un autre projet.',
    'gtasks.syncing': 'Synchronisation…',
    'gtasks.auto': 'Synchro Google Tasks automatique (toutes les 30 min, en semaine 7 h-20 h)',
    'gtasks.autoOn': 'Synchro automatique activée.',
    'gtasks.autoOff': 'Synchro automatique désactivée.',
    'gtasks.done': '{created} importée(s), {closed} terminée(s), {reopened} rouverte(s).',
    'gtasks.ignored': 'Listes sans projet : {list}.',
    'gtasks.ambiguous': 'Listes qui correspondent à plusieurs projets : {list}.',
    'task.deletedGoogle': '{n} tâche(s) Google Tasks supprimée(s) aussi.',
    'task.leftGoogle': '{n} tâche(s) Google Tasks d\'autres comptes restent à supprimer par leur propriétaire.'
  },
  en: {
    'project.switch': 'Switch project',
    'project.none': 'You don\'t have access to any project yet. Ask an administrator to add you as a member.',
    'project.noneAdmin': 'No project yet: create the first one from the admin page.',
    'project.openAdmin': 'Open admin',
    'project.unknown': 'Project "{code}" doesn\'t exist or you don\'t have access to it.',
    'project.openSheet': 'Open the project workbook',
    'role.admin': 'Admin', 'role.editor': 'Editor', 'role.viewer': 'Viewer',
    'setup.install': 'Install the app',
    'setup.installing': 'Installing…',
    'setup.done': 'App installed: you are its administrator.',
    'setup.eyebrow': 'First-time setup',
    'setup.notAllowed': 'The app is not installed yet. Only the administrator who deployed it can install it: come back once they have added you as a user.',
    'setup.welcome': 'Welcome to MyAssistant Projects',
    'setup.intro': 'Before your first project, the app needs a central workbook: it holds the list of users and the project registry. Project workbooks will be created in the same folder.',
    'setup.step1': 'Central workbook',
    'setup.step2': 'Users',
    'setup.step3': 'First project',
    'setup.recommended': 'Recommended',
    'setup.createTitle': 'Create a new workbook',
    'setup.createText': 'A "MyAssistant_Projects_Central" workbook is created in your Drive. For team use, move it to the shared drive before creating the first project.',
    'setup.create': 'Create the workbook',
    'setup.existingTitle': 'Use an existing workbook',
    'setup.existingText': 'Paste the link of a Google Sheet you can edit, for example an empty workbook already created in the shared drive.',
    'setup.existingPlaceholder': 'https://docs.google.com/spreadsheets/d/…',
    'setup.useExisting': 'Use this workbook',
    'setup.footer': 'You will become the app\'s administrator. Other people get access once you add them from the admin page; nothing is shared before that.',
    'filter.searchPlaceholder': 'Search cards…',
    'filter.button': 'Advanced search',
    'filter.clear': 'Clear all',
    'query.field.title': 'Title', 'query.field.description': 'Description', 'query.field.parent': 'Parent task',
    'query.field.tags': 'Tag', 'query.field.priority': 'Priority', 'query.field.owners': 'Owner', 'query.field.state': 'Status',
    'query.field.start': 'Start', 'query.field.due': 'Due', 'query.field.end': 'End',
    'query.field.inPlanning': 'In planning', 'query.field.milestone': 'Milestone',
    'query.op.contains': 'contains', 'query.op.notContains': 'does not contain', 'query.op.is': 'is', 'query.op.startsWith': 'starts with',
    'query.op.under': 'is under', 'query.op.notUnder': 'is not under', 'query.op.in': 'is any of', 'query.op.notIn': 'is none of',
    'query.op.before': 'before', 'query.op.after': 'after', 'query.op.between': 'between', 'query.op.empty': 'is empty', 'query.op.notEmpty': 'is not empty',
    'query.op.yes': 'yes', 'query.op.no': 'no',
    'query.op.eq': 'equals', 'query.op.gt': 'is greater than', 'query.op.lt': 'is less than',
    'query.customFields': 'Custom fields',
    'card.fieldValue': '{name}: {value}', 'field.custom': '"{name}"',
    'query.join.and': 'AND', 'query.join.or': 'OR',
    'query.and': 'and',
    'query.add': '+ Add a condition',
    'query.remove': 'Remove this condition',
    'query.pick': 'Pick…',
    'query.find': 'Search…',
    'query.typeText': 'Text to find',
    'query.found': '{n} task(s) found',
    'query.close': 'Close',
    'query.hint': 'AND binds before OR: A AND B OR C reads (A AND B) OR C. A matching subtask keeps its parent card visible.',
    'filter.empty': 'None',
    'filter.noOwner': 'No owner',
    'subtasks.title': 'Subtask display',
    'subtasks.collapsed': 'Subtasks collapsed',
    'subtasks.expanded': 'Subtasks expanded',
    'subtasks.separate': 'Subtasks as cards',
    'subtasks.addPlaceholder': '+ Add a subtask (Enter)',
    'subtasks.saveFirst': 'Save the card before adding subtasks.',
    'subtasks.maxDepth': '{n} levels at most: this card can\'t have subtasks.',
    'deps.section': 'Dependencies',
    'cf.section': 'Custom fields', 'cf.add': 'New field (project admins)',
    'cf.hideEmpty': 'Hide empty', 'cf.showEmpty': 'Show empty ({count})',
    'cf.none': 'No field in this project yet: add the first one with +.',
    'cf.namePlaceholder': 'Field name', 'cf.optionsPlaceholder': 'Values, comma-separated',
    'cf.create': 'Add', 'cf.created': 'Field "{name}" added.',
    'cf.off': 'Remove this field from the card (its value is cleared)',
    'cf.showFieldPick': 'Show a field…',
    'ftype.text': 'Text', 'ftype.number': 'Number', 'ftype.date': 'Date', 'ftype.select': 'List', 'ftype.checkbox': 'Checkbox',
    'deps.title': 'Predecessors',
    'deps.addPlaceholder': 'Search a task by name…',
    'deps.saveFirst': 'Save the card before linking it to other tasks.',
    'deps.hint': 'Type and lag in working days (negative = overlap). Applied when the card is saved.',
    'deps.successors': 'Successors',
    'deps.addSuccessor': 'Search a task by name…',
    'deps.inherited': 'Links set on a parent task (edit them from its card)',
    'deps.via': 'via “{title}”',
    'deps.missing': 'task not found',
    'deps.remove': 'Delete this link',
    'deps.edit': 'Edit type and lag',
    'deps.addPred': 'Add a predecessor',
    'deps.addSucc': 'Add a successor',
    'deps.editDone': 'Done editing',
    'deps.lag': 'Lag (days)',
    'deps.lagShort': '{n} d',
    'deps.noMatch': 'No planned task matches (not itself, its parent or subtasks, nor a link that would create a loop).',
    'sort.title': 'Card order',
    'sort.priority': 'Sort: priority',
    'sort.due': 'Sort: due date',
    'sort.order': 'Sort: manual order',
    'task.new': '+ New card',
    'template.saveTitle': 'Copy this card and its subtasks as a template, reusable in this project',
    'template.saved': 'Template "{title}" saved ({n} task(s)).',
    'template.pick': 'Template',
    'template.option': '{title} ({n} tasks)',
    'template.only': 'Save only as a template (no card created)',
    'template.onlyTitle': 'The template will show in the "Template" list of the next cards; no card is added to the project.',
    'template.removeThis': 'Remove this template',
    'template.create': 'Create template',
    'template.confirmRemove': 'Remove the template "{title}"? Cards already created from it do not change.',
    'template.removed': 'Template "{title}" removed.',
    'template.created': '"{title}" created from the template ({n} task(s)).',
    'template.clear': 'No template',
    'template.search': 'Search templates…',
    'taskMenu.title': 'More actions',
    'taskMenu.pick': 'Start from a template…',
    'taskMenu.save': 'Save as template…',
    'taskMenu.apply': 'Apply a template…',
    'taskMenu.manage': 'Project templates…',
    'templates.title.pick': 'Start from a template',
    'templates.title.apply': 'Apply a template',
    'templates.title.save': 'Save as template',
    'templates.title.manage': 'Project templates',
    'templates.hint.pick': 'The template pre-fills the card; its subtasks are created with it.',
    'templates.hint.apply': 'The template\'s subtasks are added under this card, dated from its start.',
    'templates.hint.save': '"{title}" and its subtasks become a new template, or replace an existing one.',
    'templates.hint.manage': '"Edit" opens the template in the Templates space: Kanban, Gantt and cards, as in the project.',
    'templates.saveNew': '+ New template "{title}"',
    'templates.replace': 'Replace',
    'templates.edit': 'Edit',
    'templates.count': '{n} tasks',
    'templates.single': '1 task',
    'templates.none': 'No template in this project yet.',
    'templates.noMatch': 'No template matches.',
    'templates.confirmReplace': 'Replace the content of the template "{template}" with "{title}" and its subtasks? Cards already created from it do not change.',
    'templates.replaced': 'Template "{template}" replaced ({n} task(s)).',
    'templates.applied': '{n} subtask(s) added under "{title}".',
    'templates.noChildren': '"{title}" has no subtasks to add.',
    'templates.banner': 'You are editing this project\'s templates. These tasks are neither in the project nor in Google Tasks: "Template" on a new card makes a copy.',
    'templates.back': 'Back to the project',
    'templates.new': '+ New template',
    'task.newTitle': 'New card',
    'task.created': 'Card created.',
    'task.saved': 'Card saved.',
    'task.notified': 'Card saved; e-mail sent to {list}.',
    'task.unnotified': 'Card saved, but the e-mail to {list} was not sent.',
    'mailAuth.text': 'Your account has not yet allowed MyAssistant to send e-mails. Click « Allow sending e-mails », accept Google\'s screen (you can tick everything), then try again.',
    'mailAuth.button': 'Allow sending e-mails',
    'mailAuth.close': 'Close',
    'task.unknownCard': 'This card no longer exists in the project.',
    'task.deleted': 'Card deleted.',
    'task.deleteConfirm': 'Delete "{title}"?',
    'task.deleteConfirmBranch': 'Delete "{title}" and its {n} subtasks?',
    'task.moved': '"{title}" → {state}',
    'task.root': '— None (level 1) —',
    'task.empty': 'No cards',
    'task.drillHint': '"{title}": its subtasks as cards.',
    'task.subtaskCount': '{done}/{total} subtasks done',
    'task.lateOutside': '{n} late subtask(s) outside the plan',
    'task.inPlanning': 'In the plan',
    'task.milestone': 'Milestone',
    'task.hasDescription': 'Has a description',
    'task.closeParent': 'All subtasks of "{title}" are done. Mark it done too?',
    'planning.cascadeOn': 'Adding to the plan also adds: {list}. Continue?',
    'planning.cascadeOff': 'Removing from the plan also removes: {list}. Continue?',
    'planning.rollup': 'Computed from subtasks in the plan: {start} → {end}, {progress}%.',
    'planning.rollupOutside': '{n} open subtask(s) outside the plan.',
    'form.state': 'Status',
    'form.priority': 'Priority',
    'form.due': 'Due date',
    'form.dates': 'Dates',
    'form.planning': 'Planning', 'form.lockedShort': '🔒', 'form.progressShort': 'Progress',
    'form.move': 'Move…', 'form.moveTitle': 'Change the parent card',
    'add.fields': 'Add fields', 'add.subtask': 'Add a subtask', 'add.deps': 'Add dependencies', 'add.link': 'Attach a link', 'add.repeat': 'Repeat the task',
    'dates.prevMonth': 'Previous month', 'dates.nextMonth': 'Next month',
    'dates.duration': 'Duration', 'dates.workdays': 'working days',
    'dates.days': '{n} d', 'dates.daysLong': '{n} working days', 'dates.dayLong': '1 working day',
    'dates.repeat': 'Repeat…', 'dates.milestone': 'Milestone',
    'dates.today': 'Today', 'dates.tomorrow': 'Tomorrow', 'dates.endOfWeek': 'End of week',
    'dates.nextWeek': 'Next week', 'dates.twoWeeks': 'In 2 weeks', 'dates.endOfMonth': 'End of month',
    'dates.clear': 'Clear',
    'form.owner': 'Owners',
    'form.tags': 'Tags',
    'form.parent': 'Parent card',
    'form.nature': 'Type',
    'form.recurrence': 'Recurrence',
    'recurrence.none': 'None',
    'recurrence.Daily': 'Daily',
    'recurrence.Weekly': 'Weekly',
    'recurrence.Monthly': 'Monthly',
    'recurrence.everyDaily': 'Every … working days',
    'recurrence.everyWeekly': 'Every … weeks',
    'recurrence.everyMonthly': 'Every … months',
    'recurrence.start': 'Starting on',
    'recurrence.duration': 'Duration of each occurrence (d)',
    'recurrence.endAfter': 'End after',
    'recurrence.occurrences': 'occurrences',
    'recurrence.endBy': 'End by',
    'recurrence.days': 'Mo,Tu,We,Th,Fr,Sa,Su',
    'recurrence.hint': 'Like MS Project: each occurrence becomes a dated sub-task ("Title 1", "Title 2"…), 100 at most. Editing the series regenerates the ones not started yet. Google Tasks only gets the ones due in the next 7 days.',
    'recurrence.occurrenceOf': 'Occurrence {n} of the series "{title}".',
    'recurrence.legacy': 'Old recurrence "{frequency}": pick a pattern to generate the occurrences.',
    'recurrence.saved': '{n} occurrence(s) in the series.',
    'form.inPlanning': 'In the plan (shown in the Gantt)',
    'form.start': 'Start',
    'menu.language': 'Language',
    'gantt.rescheduled': '{count} dependent task(s) pushed back.',
    'versions.title': 'Versions and history',
    'versions.freezeHint': 'Saves the dates, progress and links of the planned tasks in the workbook\'s "Versions" tab.',
    'versions.namePlaceholder': 'Version name (e.g. Steering baseline)',
    'versions.notePlaceholder': 'Description (optional)',
    'versions.freeze': 'Create version',
    'versions.create': 'Create a version',
    'versions.cancel': 'Cancel',
    'versions.close': 'Close',
    'versions.none': 'No frozen version yet.',
    'versions.loading': 'Loading…',
    'versions.colName': 'Name',
    'versions.colModified': 'Modified',
    'versions.current': 'Current planning',
    'versions.currentMeta': 'editable',
    'versions.showChanges': 'Show changes',
    'versions.since': 'Since "{name}"',
    'versions.more': '… and {n} more',
    'versions.compareDetail': 'Compare in detail',
    'versions.compare': 'Compare',
    'versions.compareTitle': 'Pick two entries to compare: the Base, then the Target',
    'versions.pickBase': 'Click the Base (blue).',
    'versions.pickTarget': 'Click the Target (red).',
    'versions.open': 'Open',
    'versions.compareWith': 'Compare (Base: "{name}")',
    'versions.base': 'Base',
    'versions.target': 'Target',
    'versions.swap': 'Reverse',
    'versions.swapTitle': 'Swap Base and Target',
    'versions.stop': 'Stop comparing',
    'versions.listAll': 'List all tasks',
    'versions.summary': 'Project end {shift} d · {slipped} finishing later · {added} added · {removed} removed',
    'versions.noDiff': 'No difference.',
    'versions.tabDiff': 'Differences',
    'versions.tabSlips': 'Slips',
    'slips.summary': 'Project end {shift} d · {count} task(s) finishing later · {own} d own, {inherited} d knock-on',
    'slips.own': '{n} d own',
    'slips.inherited': '{n} d knock-on',
    'slips.pushedBy': 'pushed by "{name}"',
    'slips.postponed': '{n} postponement(s)',
    'slips.blocked': 'blocked {n} d',
    'slips.waiting': 'waiting {n} d',
    'slips.none': 'No task finishes later than in the Base.',
    'slips.loading': 'Reading the activity…',
    'slips.legend': 'Solid: own slip · hatched: knock-on (pushed by a predecessor)',
    'slips.hint': 'Click: locate the task in the Gantt · double-click: open the card',
    'versions.diff.changed': 'different dates',
    'versions.diff.base': 'only in the Base',
    'versions.diff.target': 'only in the Target',
    'versions.diff.same': 'identical',
    'versions.diff.moved': 'moved in the tree',
    'versions.days': 'd',
    'versions.notShown': 'This task is not in the Gantt shown.',
    'versions.sameVersion': 'Pick two different entries.',
    'versions.frozen': 'Version "{name}" created ({count} tasks).',
    'form.end': 'End (deadline)',
    'form.duration': 'Duration (d)',
    'form.durationTitle': 'The project\'s working days, start and end included, like the Gantt "Days" column. Changing the duration recomputes the end, and the other way round.',
    'form.progress': 'Progress %',
    'form.milestone': 'Milestone',
    'form.locked': '🔒 Locked in the Gantt',
    'form.lockedTitle': 'A locked task can no longer be dragged or resized in the Gantt. A milestone follows its links like a task unless it is locked.',
    'form.description': 'Description',
    'form.links': 'Links',
    'form.subtasks': 'Subtasks',
    'placeholder.title': 'Card title',
    'placeholder.description': 'Context, goal, definition of done…',
    'placeholder.owner': 'Name or email…',
    'picker.search': 'Search…',
    'picker.searchTag': 'Existing or new tag…',
    'picker.searchType': 'Type…',
    'picker.noMatch': 'No match',
    'owner.searching': 'Searching the directory…',
    'owner.noMatch': 'Nobody found: press Enter to add as free text.',
    'owner.noEmail': 'No email: not a directory person',
    'links.add': 'Add a link',
    'links.addButton': 'Add',
    'links.urlPlaceholder': 'https://…',
    'links.titlePlaceholder': 'Title (optional)',
    'links.rename': 'Rename',
    'links.remove': 'Remove',
    'links.invalid': 'The link must start with http:// or https://.',
    'links.noUrl': 'no link',
    'links.more': '{n} more link(s)',
    'source.open': 'Open the original item',
    'source.link': 'Origin',
    'source.account': 'Google account: {email}',
    'source.tasksOf': '{name}\'s Tasks',
    'activity.title': 'Activity',
    'activity.placeholder': 'Write a comment…',
    'activity.send': 'Comment',
    'activity.empty': 'Nothing yet.',
    'activity.loading': 'Loading…',
    'activity.edit': 'Edit',
    'activity.delete': 'Delete',
    'activity.deleteConfirm': 'Delete this comment?',
    'activity.edited': '(edited)',
    'activity.created': 'created the card',
    'activity.deleted': 'deleted the card',
    'activity.changed': 'changed {field}: {before} → {after}',
    'activity.set': 'set {field} to {after}',
    'activity.cleared': 'cleared {field}',
    'activity.saveFirst': 'Activity shows up once the card is created.',
    'activity.tabComments': 'Comments', 'activity.tabChanges': 'Activity', 'activity.tabAll': 'All',
    'activity.noComments': 'No comments yet.', 'activity.noChanges': 'No changes yet.',
    'field.title': 'the title', 'field.state': 'the status', 'field.priority': 'the priority', 'field.owner': 'the owners',
    'field.due': 'the due date', 'field.start': 'the start', 'field.end': 'the end', 'field.parentId': 'the parent card',
    'field.inPlanning': '"in the plan"', 'field.milestone': '"milestone"', 'field.locked': '"locked"',
    'state.Not started': 'To do', 'state.In progress': 'In progress', 'state.Waiting': 'Waiting', 'state.Blocked': 'Blocked', 'state.Done': 'Done',
    'priority.P0': 'P0 · critical', 'priority.P1': 'P1 · high', 'priority.P2': 'P2 · normal', 'priority.P3': 'P3 · low',
    'action.delete': 'Delete',
    'action.removeFromProject': 'Remove from project',
    'action.removeFromProjectTitle': 'Removes the card without touching the task in Google Tasks; it will not be imported again.',
    'task.removeConfirm': 'Remove "{title}" from the project? The task stays in Google Tasks and will not be imported again.',
    'task.removed': 'Card removed from the project; the task stays in Google Tasks.',
    'action.cancel': 'Cancel',
    'action.save': 'Save',
    'action.create': 'Create',
    'admin.tooltip': 'Administration',
    'readonly.banner': 'Read-only: you are a viewer of this project.',
    'embed.open': 'Open in MyAssistant ↗',
    'toast.loading': 'Loading…',
    'busy.loading': 'Loading…',
    'busy.saving': 'Saving…',
    'toast.error': 'Error: {message}',
    'boot.reload': 'Reload the app',
    'gantt.unavailable': 'The Gantt could not load (library blocked?).',
    'view.network': 'Graph',
    'view.networkTitle': 'Dependencies between planned tasks, critical path in red',
    'gtasks.pushed': '{count} sent to Google Tasks.',
    'gtasks.inbox': '{count} task(s) to sort.',
    'inbox.title': 'To sort',
    'inbox.tooltip': 'Google Tasks to file into a project',
    'inbox.hint': 'Tasks from your Google Tasks lists that no project knows yet. File them into a project (and a lot), or attach them to a task that already exists: they stay linked to Google Tasks.',
    'inbox.loading': 'Reading your Google Tasks lists…',
    'inbox.empty': 'Nothing to sort.',
    'inbox.noLot': '— no lot —',
    'inbox.file': 'File',
    'inbox.dismiss': 'Ignore',
    'inbox.dismissTitle': 'Stop offering it here (it stays in Google Tasks)',
    'inbox.filed': 'Filed in {project}.',
    'inbox.attach': 'Attach…',
    'inbox.attachTitle': 'Link it to a task that already exists in the chosen project, instead of creating one',
    'inbox.attachSearch': 'Search the existing task…',
    'inbox.attachNone': 'No free open task in this project.',
    'inbox.attached': 'Attached to « {title} ».',
    'inbox.attachedCopy': 'Attached to « {title} »; its copy in the MyAssistant list was deleted.',
    'activity.gtaskLinked': 'attached the Google task « {title} »',
    'inbox.noProject': 'You are not an editor of any project: nothing can be filed.',
    'gtasks.toolbar': 'Google Tasks',
    'gtasks.toolbarTitle': 'Sync your Google Tasks, then sort what arrives',
    'admin.button': 'Admin',
    'help.tooltip': 'Help: user guide (? key)',
    'help.menu': 'Help',
    'help.title': 'User guide',
    'help.newTab': 'Open in a new tab',
    'releases.title': 'What\'s new',
    'releases.badge': 'New since your last visit',
    'inbox.importedTitle': 'Imported into a project',
    'inbox.importedHint': 'Tasks from lists named after a project, filed by this sync. « Ignore » removes them from the project without touching them in Google; they then move to « To sort », to file them into another project.',
    'gtasks.syncing': 'Syncing…',
    'gtasks.auto': 'Automatic Google Tasks sync (every 30 min, weekdays 7am-8pm)',
    'gtasks.autoOn': 'Automatic sync on.',
    'gtasks.autoOff': 'Automatic sync off.',
    'gtasks.done': '{created} imported, {closed} closed, {reopened} reopened.',
    'gtasks.ignored': 'Lists without a project: {list}.',
    'gtasks.ambiguous': 'Lists matching several projects: {list}.',
    'task.deletedGoogle': '{n} Google Tasks task(s) deleted too.',
    'task.leftGoogle': '{n} Google Tasks task(s) from other accounts are left for their owners to delete.'
  }
};

let currentLang = readStored(LANG_STORAGE_KEY) || (navigator.language && navigator.language.indexOf('fr') === 0 ? 'fr' : 'en');

function readStored(key) {
  try { return localStorage.getItem(key); } catch (e) { return null; }
}

function writeStored(key, value) {
  try { localStorage.setItem(key, value); } catch (e) { /* stockage indisponible : sans effet */ }
}

function t(key, vars) {
  const table = STRINGS[currentLang] || STRINGS.fr;
  let s = table[key] !== undefined ? table[key] : (STRINGS.fr[key] !== undefined ? STRINGS.fr[key] : key);
  Object.keys(vars || {}).forEach(k => { s = s.split('{' + k + '}').join(String(vars[k])); });
  return s;
}

function applyTranslations() {
  document.documentElement.lang = currentLang;
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.getAttribute('data-i18n')); });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => { el.placeholder = t(el.getAttribute('data-i18n-placeholder')); });
  document.querySelectorAll('[data-i18n-title]').forEach(el => { el.title = t(el.getAttribute('data-i18n-title')); });
  document.querySelectorAll('.lang-btn').forEach(b => b.classList.toggle('active', b.getAttribute('data-lang') === currentLang));
  applyHelpLang();
}

function setLang(lang) {
  currentLang = lang;
  writeStored(LANG_STORAGE_KEY, lang);
  applyTranslations();
  fillStateSelect();
  if (ganttMounted) unmountGantt(); // le Gantt prend sa langue au montage
  if (networkMounted) unmountNetwork(); // le graphe aussi
  if (board) { renderSpace(); renderFilters(); render(); }
  if (currentTask && document.getElementById('taskModal').classList.contains('active')) renderActivity();
}

// --- Appels serveur -------------------------------------------------------------

// Sheets répond souvent en plusieurs secondes : une pastille signale chaque appel en cours
// (« Enregistrement… » dès qu'une écriture attend), et quitter la page pendant une écriture
// demande confirmation (au mieux : le bac à sable Apps Script peut ne pas relayer l'alerte).
const SILENT_CALLS = ['searchPeople', 'getCurrentUser'];
const pendingCalls = { read: 0, write: 0 };
let busyTimer = null;
function trackCall(name, delta) {
  if (SILENT_CALLS.indexOf(name) >= 0) return;
  pendingCalls[/^(get|list|check)/.test(name) ? 'read' : 'write'] += delta;
  clearTimeout(busyTimer);
  const el = document.getElementById('busyIndicator');
  const overlay = document.getElementById('loadingOverlay');
  const covered = overlay && overlay.classList.contains('visible') && !pendingCalls.write;
  if ((!pendingCalls.read && !pendingCalls.write) || covered) { el.hidden = true; return; }
  // Court délai avant d'apparaître : une réponse rapide ne fait pas clignoter la pastille.
  busyTimer = setTimeout(() => {
    document.getElementById('busyLabel').textContent = t(pendingCalls.write ? 'busy.saving' : 'busy.loading');
    el.hidden = false;
  }, el.hidden ? 300 : 0);
}
window.addEventListener('beforeunload', e => {
  if (!pendingCalls.write) return;
  e.preventDefault();
  e.returnValue = '';
});

/** Bouton dont l'action attend le serveur : désactivé (pas de double envoi) et un spinner. */
function setBusy(btn, on) {
  btn.disabled = !!on;
  btn.classList.toggle('is-busy', !!on);
  btn.setAttribute('aria-busy', on ? 'true' : 'false');
}

/** google.script.run en promesse : run('getBoard', code) appelle api_getBoard(code). */
function run(name) {
  const args = Array.prototype.slice.call(arguments, 1);
  trackCall(name, 1);
  return new Promise((resolve, reject) => {
    const settle = fn => value => { trackCall(name, -1); fn(value); };
    const runner = google.script.run.withSuccessHandler(settle(resolve)).withFailureHandler(settle(reject));
    runner['api_' + name].apply(runner, args);
  });
}

function failure(err) {
  const message = (err && err.message) || String(err);
  const link = mailAuthLink(message);
  if (link !== null) { showMailAuth(link); return; }
  showToast(t('toast.error', { message }), true);
}

/** Responsables non prévenus faute d'autorisation : le bandeau le dit et propose de l'accorder. */
function reportUnsentMails(res) {
  if (!res || !res.mailAuthError) return false;
  showMailAuth(mailAuthLink(res.mailAuthError), t('task.unnotified', { list: (res.unnotified || []).join(', ') }));
  return true;
}

// --- Autorisation d'envoyer des e-mails -------------------------------------------
// Le serveur joint `[mail-auth:URL]` à son message quand le compte connecté n'a
// pas encore accordé l'envoi d'e-mails : on en fait un bandeau avec un bouton
// qui ouvre l'écran de consentement Google (service/notify.ts).

const MAIL_AUTH_RE = /\[mail-auth:([^\]\s]*)\]/;

/** Lien d'autorisation contenu dans un message du serveur, ou null. */
function mailAuthLink(message) {
  const m = MAIL_AUTH_RE.exec(String(message || ''));
  return m ? m[1] : null;
}

function showMailAuth(url, lead) {
  let box = document.getElementById('mailAuth');
  if (!box) {
    box = document.createElement('div');
    box.id = 'mailAuth';
    box.className = 'mail-auth';
    box.setAttribute('role', 'alert');
    document.body.appendChild(box);
  }
  box.innerHTML = '<p>' + escapeHtml((lead ? lead + ' ' : '') + t('mailAuth.text')) + '</p>'
    + '<div class="mail-auth-actions">'
    + (url ? '<a class="mail-auth-go" target="_blank" rel="noopener" href="' + escapeHtml(url) + '">' + escapeHtml(t('mailAuth.button')) + '</a>' : '')
    + '<button type="button" class="mail-auth-close">' + escapeHtml(t('mailAuth.close')) + '</button></div>';
  box.querySelector('.mail-auth-close').addEventListener('click', () => box.remove());
}

// --- État -----------------------------------------------------------------------

const STATES = ['Not started', 'In progress', 'Waiting', 'Blocked', 'Done'];
const PRIORITIES = ['P0', 'P1', 'P2', 'P3'];
const PRIORITY_RANK = { P0: 0, P1: 1, P2: 2, P3: 3 };
const RECURRENCE_PATTERNS = ['Daily', 'Weekly', 'Monthly'];
const CHOICE_DEFAULTS = {
  type: ['Email', 'Meeting', 'Presentation', 'Files update']
};

let sessionInfo = null;
let me = '';
let currentCode = '';
let board = null;
let tree = { byId: new Map(), children: new Map(), roots: [] };
let currentView = 'kanban';
/** Espace « Modèles » : les vues et la fiche travaillent sur les modèles du projet (D-034). */
let templateSpace = false;
let ganttMounted = false;
let networkMounted = false;
let draggedId = null;
/** Cartes dépliées une à une en mode replié (clic sur le compteur). */
const openedCards = new Set();

const prefs = loadPrefs();
// Intégration (Google Sites…) : une seule vue, sans en-tête ni écriture, préférences intactes.
const EMBED = typeof BOOT !== 'undefined' && !!BOOT.embed;
const URL_VIEW = (typeof BOOT !== 'undefined' && BOOT.view) || '';
if (URL_VIEW && !EMBED) prefs.view = URL_VIEW;
// `&niveaux=`, `&zoom=`, `&couleur=`, `&critique=`, `&grille=` : présentation du premier Gantt affiché
// seulement, l'utilisateur garde la main ensuite.
let urlGantt = typeof BOOT !== 'undefined' ? bootGantt() : {};
// `&recherche=` et `&filtres=` (lien « Partager ») : appliqués à l'ouverture du projet de l'URL.
let urlFilters = typeof BOOT !== 'undefined' && (BOOT.search || (BOOT.query && BOOT.query.length))
  ? { search: String(BOOT.search || ''), rows: (BOOT.query || []).slice() } : null;
const filters = emptyFilters();

/** Filtres vides ; seule source de leur forme (un champ texte remis à [] cassait le chargement). */
function emptyFilters() {
  return { search: '', rows: [] };
}

/** Réglages du Gantt passés dans l'URL ; absents : ceux retenus par le navigateur. */
function bootGantt() {
  return { level: BOOT.level, zoom: BOOT.zoom || '', colorBy: BOOT.colorBy || '', critical: BOOT.critical, grid: BOOT.grid };
}

function clearFilters() {
  Object.assign(filters, emptyFilters());
  document.getElementById('filterSearch').value = '';
}

function loadPrefs() {
  try {
    const p = JSON.parse(readStored(PREFS_KEY) || '{}');
    return { subtaskMode: p.subtaskMode || 'collapsed', sort: p.sort || 'priority', view: p.view || 'kanban', project: p.project || '', cfHideEmpty: !!p.cfHideEmpty, cfClosed: !!p.cfClosed, activityFeed: p.activityFeed || 'comments' };
  } catch (e) {
    return { subtaskMode: 'collapsed', sort: 'priority', view: 'kanban', project: '', cfHideEmpty: false, cfClosed: false, activityFeed: 'comments' };
  }
}

function savePrefs() {
  writeStored(PREFS_KEY, JSON.stringify(prefs));
}

function canEdit() {
  return !EMBED && !!(board && board.project && board.project.role !== 'viewer');
}

/** Dernier argument des appels sur les tâches : l'espace où ils s'appliquent. */
function space() {
  return templateSpace ? 'templates' : '';
}

// --- Arbre (mêmes règles que model/tree.ts) -------------------------------------

function buildTree(tasks) {
  const byId = new Map();
  tasks.forEach(task => byId.set(task.id, task));
  const children = new Map();
  const roots = [];
  tasks.forEach(task => {
    let parent = task.parentId && byId.get(task.parentId);
    // Boucle ou parent supprimé : la tâche remonte à la racine.
    for (let p = parent, guard = 0; p && guard < 10; p = byId.get(p.parentId), guard++) {
      if (p.id === task.id) { parent = null; break; }
    }
    if (parent) {
      if (!children.has(parent.id)) children.set(parent.id, []);
      children.get(parent.id).push(task);
    } else {
      roots.push(task);
    }
  });
  return { byId, children, roots };
}

function kids(id) {
  return tree.children.get(id) || [];
}

function parentOf(task) {
  const p = task && task.parentId ? tree.byId.get(task.parentId) : null;
  return p && kids(p.id).indexOf(task) >= 0 ? p : null;
}

function ancestorsOf(task) {
  const out = [];
  for (let p = parentOf(task); p && out.length < 10; p = parentOf(p)) out.unshift(p);
  return out;
}

function descendantsOf(id) {
  const out = [];
  const walk = x => kids(x).forEach(c => { out.push(c); walk(c.id); });
  walk(id);
  return out;
}

function depthOf(task) {
  return ancestorsOf(task).length + 1;
}

function heightOf(id) {
  const k = kids(id);
  return k.length ? 1 + Math.max.apply(null, k.map(c => heightOf(c.id))) : 1;
}

function isDone(task) {
  return task.state === 'Done';
}

// --- Démarrage ------------------------------------------------------------------

// Juste après l'écran d'autorisation de Google, le premier appel au serveur
// échoue parfois, le temps que l'accord soit pris en compte : on réessaie
// quelques secondes plus tard au lieu d'obliger à recharger la page.
const BOOT_RETRIES = 3;

function runAtBoot(name, retries) {
  return run(name).catch(err => {
    if (!retries) throw err;
    const wait = 1000 * (BOOT_RETRIES - retries + 1);
    return new Promise(resolve => setTimeout(resolve, wait)).then(() => runAtBoot(name, retries - 1));
  });
}

/** Si l'ouverture échoue malgré tout : un bouton qui recharge l'appli sur le même projet. */
function reloadButton() {
  const base = typeof BOOT !== 'undefined' && BOOT.appUrl ? BOOT.appUrl : '';
  if (!base) return [];
  const code = BOOT.project ? (base.indexOf('?') >= 0 ? '&' : '?') + 'projet=' + encodeURIComponent(BOOT.project) : '';
  return [{ label: t('boot.reload'), href: base + code }];
}

function boot() {
  showBuildVersion();
  if (EMBED) setupEmbed();
  applyTranslations();
  fillStateSelect();
  wireEvents();
  document.getElementById('subtaskMode').value = prefs.subtaskMode;
  document.getElementById('sortSelect').value = prefs.sort;
  runAtBoot('getSession', BOOT_RETRIES).then(onSession, err => showEmpty(err.message || String(err), reloadButton()));
  run('getCurrentUser').then(showUserBadge, () => undefined);
  wireUserMenu();
  wireHelp();
  wireReleases();
}

function onSession(s) {
  sessionInfo = s;
  me = s.email;
  if (document.getElementById('userBadge').hidden && s.email) showUserBadge({ email: s.email, name: '', photoUrl: '' });
  showAdminLink();
  showTasksControls(s);
  // Installer fait de soi l'administrateur : seulement pour qui a déployé le script (revérifié côté serveur).
  if (s.setupStep && !s.canInstall) { showEmpty(t('setup.notAllowed')); return; }
  if (s.setupStep === 'workbook') { showSetup(); return; }
  if (s.setupError) {
    showEmpty(s.setupError, s.setupStep === 'users' ? [{ label: t('setup.install'), onClick: btn => handleInstall(btn) }] : []);
    return;
  }
  fillProjectSelect();
  if (!s.projects.length) {
    const admin = s.globalRole === 'admin';
    showEmpty(t(admin ? 'project.noneAdmin' : 'project.none'), admin && adminUrl() ? [{ label: t('project.openAdmin'), href: adminUrl() }] : []);
    return;
  }
  const wanted = String((typeof BOOT !== 'undefined' && BOOT.project) || '').toUpperCase();
  const known = code => s.projects.some(p => p.code === code);
  if (wanted && !known(wanted)) showToast(t('project.unknown', { code: wanted }), true);
  const code = known(wanted) ? wanted : known(prefs.project) ? prefs.project : s.projects[0].code;
  // `&carte=ID` (lien de l'e-mail envoyé au responsable) ouvre cette carte une fois le tableau chargé.
  const card = !EMBED && code === wanted ? String((typeof BOOT !== 'undefined' && BOOT.card) || '') : '';
  // Le compte « À trier » attend le tableau : il lit toutes les listes Google et ne doit pas le retarder.
  const initial = code === wanted ? urlFilters : null;
  urlFilters = null;
  openProject(code, initial).then(() => {
    if (card && board && board.project.code === code) {
      if (tree.byId.has(card)) openTask(card);
      else showToast(t('task.unknownCard'), true);
    }
    if (!EMBED && isTasksEditor(s)) refreshInboxCount();
  });
}

/** Build déployé (commit et date du bundle), pour vérifier qu'on a collé le bon. */
function showBuildVersion() {
  const sha = typeof BOOT !== 'undefined' && BOOT.build ? String(BOOT.build) : '';
  const date = typeof BOOT !== 'undefined' && BOOT.buildDate ? String(BOOT.buildDate) : '';
  document.querySelectorAll('.build-version').forEach(el => {
    el.textContent = sha ? 'Build ' + sha + (date ? ' · ' + date.slice(0, 10) : '') : '';
    el.title = date ? date.replace('T', ' ').slice(0, 16) + ' UTC' : '';
  });
}

/** Mode intégré : l'en-tête disparaît, un lien discret ouvre l'appli complète dans un onglet. */
function setupEmbed() {
  document.body.classList.add('embed');
  const base = typeof BOOT !== 'undefined' && BOOT.appUrl ? BOOT.appUrl : '';
  if (!base) return;
  const link = document.createElement('a');
  link.id = 'embedOpen';
  link.className = 'embed-open';
  link.target = '_blank';
  link.rel = 'noopener';
  link.setAttribute('data-i18n', 'embed.open');
  document.body.appendChild(link);
}

function updateEmbedLink() {
  const link = document.getElementById('embedOpen');
  if (!link) return;
  // Le cadre ne change ni ses filtres ni son Gantt : ceux de son URL suffisent.
  const url = viewUrl(currentView, bootGantt(), false);
  if (url) link.href = url;
}

const URL_ZOOMS = { day: 'jour', week: 'semaine', month: 'mois', quarter: 'trimestre', year: 'annee' };
const URL_COLORS = { lot: 'lot', tag: 'tag', owner: 'porteur', state: 'statut', priority: 'criticite' };

/** Recherche avancée en lignes `[liaison, champ, opérateur, valeur, valeur2]`, sans les vides de fin (lu par parseQueryRows). */
function queryParam(rows) {
  return JSON.stringify(rows.map(row => {
    const out = [row.join === 'or' ? 'or' : 'and', row.field, row.op, row.value, row.value2 || ''];
    while (out.length > 3 && (out[out.length - 1] === '' || out[out.length - 1] === undefined)) out.pop();
    return out;
  }));
}

/**
 * Lien qui rouvre le projet sur cette vue, avec la recherche, la recherche avancée et
 * les réglages du Gantt (`gantt` : ceux de ProjectsGantt.settings()) ; `embed` pour un site.
 */
function viewUrl(view, gantt, embed) {
  const base = typeof BOOT !== 'undefined' && BOOT.appUrl ? BOOT.appUrl : '';
  if (!base || !currentCode) return '';
  const p = [['projet', currentCode], ['vue', view === 'network' ? 'graphe' : view]];
  const g = gantt || {};
  if (view === 'gantt') {
    if (URL_ZOOMS[g.zoom]) p.push(['zoom', URL_ZOOMS[g.zoom]]);
    if (typeof g.level === 'number') p.push(['niveaux', g.level === 0 ? 'tous' : String(g.level)]);
    if (URL_COLORS[g.colorBy]) p.push(['couleur', URL_COLORS[g.colorBy]]);
    if (typeof g.critical === 'boolean') p.push(['critique', g.critical ? '1' : '0']);
    if (typeof g.grid === 'boolean') p.push(['grille', g.grid ? '1' : '0']);
  }
  if (filters.search.trim()) p.push(['recherche', filters.search.trim()]);
  const rows = activeRows();
  if (rows.length) p.push(['filtres', queryParam(rows)]);
  if (embed) p.push(['embed', '1']);
  return base + (base.indexOf('?') >= 0 ? '&' : '?') + p.map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&');
}

/** Google Tasks ne sert qu'à qui est éditeur ou admin d'au moins un projet (revérifié côté serveur). */
function isTasksEditor(s) {
  return !s.setupError && s.projects.some(p => p.role === 'admin' || p.role === 'editor');
}

function showTasksControls(s) {
  const on = isTasksEditor(s);
  document.getElementById('btnSyncToolbar').hidden = !on;
  document.getElementById('autoSyncRow').hidden = !on;
}

/** `source` : lien d'un classeur existant ; vide, le classeur central est créé (ou celui déjà configuré est préparé). */
function handleInstall(btn, source) {
  const label = btn.textContent;
  setBusy(btn, true);
  btn.textContent = t('setup.installing');
  run('install', source || '').then(s => { showToast(t('setup.done')); onSession(s); }, err => { setBusy(btn, false); btn.textContent = label; failure(err); });
}

const SETUP_ICONS = {
  logo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"></rect><path d="M8 7v7"></path><path d="M12 7v4"></path><path d="M16 7v9"></path></svg>',
  create: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"></path><path d="M14 3v6h6"></path><path d="M12 12v6"></path><path d="M9 15h6"></path></svg>',
  link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"></path><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"></path></svg>',
  shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>'
};

/** Premier lancement : aucun classeur central configuré. */
function showSetup() {
  showEmpty('');
  const box = document.getElementById('emptyState');
  const steps = ['setup.step1', 'setup.step2', 'setup.step3']
    .map((k, i) => `<li class="${i === 0 ? 'active' : ''}"><span class="setup-step-num">${i + 1}</span>${escapeHtml(t(k))}</li>`).join('');
  box.innerHTML = `
    <div class="setup-card">
      <div class="setup-head">
        <span class="setup-logo">${SETUP_ICONS.logo}</span>
        <div>
          <div class="setup-eyebrow">${escapeHtml(t('setup.eyebrow'))}</div>
          <h2 class="setup-title">${escapeHtml(t('setup.welcome'))}</h2>
        </div>
      </div>
      <p class="setup-intro">${escapeHtml(t('setup.intro'))}</p>
      <ol class="setup-steps">${steps}</ol>
      <div class="setup-options">
        <section class="setup-option recommended">
          <div class="setup-option-head"><span class="setup-option-icon">${SETUP_ICONS.create}</span><span class="setup-badge">${escapeHtml(t('setup.recommended'))}</span></div>
          <h3>${escapeHtml(t('setup.createTitle'))}</h3>
          <p>${escapeHtml(t('setup.createText'))}</p>
          <button type="button" class="btn-primary" id="setupCreate">${escapeHtml(t('setup.create'))}</button>
        </section>
        <section class="setup-option">
          <div class="setup-option-head"><span class="setup-option-icon">${SETUP_ICONS.link}</span></div>
          <h3>${escapeHtml(t('setup.existingTitle'))}</h3>
          <p>${escapeHtml(t('setup.existingText'))}</p>
          <input type="url" id="setupLink" placeholder="${escapeHtml(t('setup.existingPlaceholder'))}">
          <button type="button" class="btn-secondary" id="setupUse">${escapeHtml(t('setup.useExisting'))}</button>
        </section>
      </div>
      <p class="setup-footer">${SETUP_ICONS.shield}<span>${escapeHtml(t('setup.footer'))}</span></p>
    </div>`;
  box.classList.add('setup');
  const input = document.getElementById('setupLink');
  const use = document.getElementById('setupUse');
  document.getElementById('setupCreate').addEventListener('click', e => handleInstall(e.currentTarget));
  use.addEventListener('click', () => { if (input.value.trim()) handleInstall(use, input.value.trim()); else input.focus(); });
  input.addEventListener('keydown', e => { if (e.key === 'Enter') use.click(); });
}

function adminUrl() {
  const base = typeof BOOT !== 'undefined' && BOOT.appUrl ? BOOT.appUrl : '';
  return base ? base + (base.indexOf('?') >= 0 ? '&' : '?') + 'page=admin' : '';
}

/** L'administration sert à un admin de l'app ou d'au moins un projet. */
function showAdminLink() {
  const link = document.getElementById('adminLink');
  const url = adminUrl();
  const manages = sessionInfo && (sessionInfo.globalRole === 'admin' || sessionInfo.projects.some(p => p.role === 'admin'));
  link.hidden = !(url && manages);
  if (url) link.href = url;
}

function fillProjectSelect() {
  const select = document.getElementById('projectSelect');
  select.innerHTML = sessionInfo.projects.map(p => `<option value="${escapeHtml(p.code)}">${escapeHtml(p.name || p.code)} (${escapeHtml(p.code)})</option>`).join('');
  select.hidden = !sessionInfo.projects.length;
  if (currentCode) select.value = currentCode;
}

/** `initial` : recherche et filtres à appliquer à l'ouverture (lien « Partager »). */
function openProject(code, initial) {
  currentCode = code;
  templateSpace = false;
  prefs.project = code;
  savePrefs();
  document.getElementById('projectSelect').value = code;
  // L'URL du navigateur suit le projet ouvert : elle se partage telle quelle.
  if (!EMBED) {
    try { google.script.history.replace(null, { projet: code }); } catch (e) { /* hors Apps Script */ }
  }
  if (ganttMounted) unmountGantt(); // les droits peuvent changer d'un projet à l'autre
  if (networkMounted) unmountNetwork();
  clearFilters();
  if (initial) {
    filters.search = initial.search;
    filters.rows = initial.rows;
    document.getElementById('filterSearch').value = initial.search;
  }
  openedCards.clear();
  return loadBoard(true);
}

// Chaque écriture recharge le tableau en arrière-plan ; avec la lenteur d'Apps Script, une
// réponse plus ancienne peut arriver après une plus récente. Seule la dernière demandée s'affiche,
// sinon un lien tout juste tiré dans le Gantt disparaîtrait de l'écran. Pour la même raison, on
// attend la fin des écritures du Gantt en cours : chacune redemande le tableau en finissant.
let boardRequest = 0;
let ganttWrites = 0;

/** Écriture lancée depuis le Gantt ; l'appelant recharge le tableau après, ou ici en cas d'échec. */
function ganttWrite(promise) {
  ganttWrites++;
  return promise.then(res => { ganttWrites--; return res; }, err => { ganttWrites--; loadBoard(false); throw err; });
}

function loadBoard(showSpinner) {
  if (showSpinner) setLoading(true);
  const code = currentCode;
  const request = ++boardRequest;
  return run('getBoard', code, space()).then(b => {
    if (code !== currentCode || request !== boardRequest || ganttWrites) return;
    setBoard(b);
    setLoading(false);
  }).catch(err => {
    // Une erreur du serveur comme une erreur d'affichage : jamais de « Chargement… » sans fin.
    if (request !== boardRequest) return;
    setLoading(false);
    showEmpty(err.message || String(err));
  });
}

function setBoard(b) {
  board = b;
  tree = buildTree(board.tasks);
  board.tasks.forEach(task => (task.owners || []).forEach(p => { if (p.email) ownerEmails.set(p.name, p.email); }));
  document.getElementById('emptyState').hidden = true;
  document.getElementById('boardTools').hidden = false;
  document.getElementById('btnNewTask').hidden = !canEdit();
  renderSpace();
  const badge = document.getElementById('roleBadge');
  badge.textContent = t('role.' + board.project.role);
  badge.className = 'role-badge role-' + board.project.role;
  badge.title = board.project.role === 'viewer' ? t('readonly.banner') : '';
  badge.hidden = false;
  renderFilters();
  switchView(EMBED ? URL_VIEW || 'gantt' : prefs.view, true);
}

/** Bouton « Modèles », bandeau et réglages propres à l'espace ouvert. */
function renderSpace() {
  if (templateSpace && !canEdit()) templateSpace = false;
  document.body.classList.toggle('templates-space', templateSpace);
  document.getElementById('templatesBanner').hidden = !templateSpace;
  document.getElementById('btnNewTask').textContent = t(templateSpace ? 'templates.new' : 'task.new');
}

/** Passe du projet à ses modèles et retour : mêmes vues, mêmes fiches, autre jeu de tâches. */
function setTemplateSpace(on) {
  if (on === templateSpace || (on && !canEdit())) return Promise.resolve();
  templateSpace = on;
  if (ganttMounted) unmountGantt();
  if (networkMounted) unmountNetwork();
  viewedVersion = null;
  comparedVersion = null;
  vh.open = false;
  clearFilters();
  openedCards.clear();
  renderSpace();
  return loadBoard(true);
}

function setLoading(on) {
  document.getElementById('loadingOverlay').classList.toggle('visible', !!on);
  trackCall('', 0); // tant que le voile est là, il remplace la pastille
}

function showEmpty(message, buttons) {
  setLoading(false);
  document.getElementById('boardTools').hidden = true;
  document.getElementById('kanbanView').hidden = true;
  document.getElementById('ganttView').hidden = true;
  document.getElementById('networkView').hidden = true;
  const box = document.getElementById('emptyState');
  box.classList.remove('setup');
  box.innerHTML = `<p>${escapeHtml(message)}</p>`;
  (buttons || []).forEach(b => {
    const el = document.createElement(b.href ? 'a' : 'button');
    el.className = 'btn-primary';
    el.textContent = b.label;
    if (b.href) { el.href = b.href; el.target = '_top'; } else { el.type = 'button'; el.addEventListener('click', () => b.onClick(el)); }
    box.appendChild(el);
  });
  box.hidden = false;
}

// --- Filtres et tri -------------------------------------------------------------

function tagByName(name) {
  return board ? board.tags.find(x => x.name.toLowerCase() === String(name).toLowerCase()) : null;
}

// Recherche avancée, à la manière d'Arena : des lignes « champ + opérateur +
// valeur » reliées par ET / OU. Le ET passe avant le OU, comme en SQL :
// A ET B OU C ET D se lit (A ET B) OU (C ET D).

const QUERY_FIELDS = {
  title: 'text',
  description: 'text',
  parent: 'parent',
  tags: 'list',
  priority: 'list',
  owners: 'list',
  state: 'list',
  start: 'date',
  due: 'date',
  end: 'date',
  inPlanning: 'bool',
  milestone: 'bool'
};

const QUERY_OPS = {
  text: ['contains', 'notContains', 'is', 'startsWith'],
  parent: ['under', 'notUnder'],
  list: ['in', 'notIn'],
  date: ['before', 'after', 'between', 'empty', 'notEmpty'],
  bool: ['yes', 'no'],
  number: ['eq', 'gt', 'lt', 'empty', 'notEmpty']
};

function newQueryRow(join) {
  return { join: join || 'and', field: 'title', op: 'contains', value: '', value2: '' };
}

/** Champ personnalisé désigné par une clé « cf:<id> » (ligne de requête, Activité), ou null. */
function customField(key) {
  const k = String(key || '');
  if (k.indexOf('cf:') !== 0 || !board) return null;
  return (board.fields || []).find(f => f.id === k.slice(3)) || null;
}

function fieldType(row) {
  if (String(row.field).indexOf('cf:') === 0) {
    const f = customField(row.field);
    return f ? { text: 'text', number: 'number', date: 'date', select: 'list', checkbox: 'bool' }[f.type] || 'text' : 'text';
  }
  return QUERY_FIELDS[row.field] || 'text';
}

/** Valeur d'un champ de la tâche, champs personnalisés compris (clé « cf:<id> »). */
function taskValue(task, field) {
  if (String(field).indexOf('cf:') === 0) {
    const v = (task.fields || {})[field.slice(3)];
    return v === undefined || v === null ? '' : v;
  }
  return task[field];
}

/** Ligne prise en compte : sa valeur est saisie quand l'opérateur en demande une. */
function rowComplete(row) {
  const type = fieldType(row);
  if (type === 'bool' || row.op === 'empty' || row.op === 'notEmpty') return true;
  if (type === 'parent' || type === 'list') return Array.isArray(row.value) && row.value.length > 0;
  if (row.op === 'between') return !!(row.value || row.value2);
  return String(row.value || '').trim() !== '';
}

function activeRows() {
  return filters.rows.filter(rowComplete);
}

/** Valeurs de la tâche pour un champ de liste, en minuscules pour comparer sans la casse. */
function listValues(task, field) {
  if (field === 'tags') return (task.tags || []).map(n => n.toLowerCase());
  if (field === 'owners') {
    const names = (task.owners || []).map(p => p.name.toLowerCase());
    return names.length ? names : ['']; // '' = sans porteur
  }
  if (field === 'state') return [task.state || 'Not started'].map(s => s.toLowerCase());
  return [String(taskValue(task, field) || '').toLowerCase()];
}

function rowMatches(task, row) {
  const type = fieldType(row);
  if (type === 'bool') return !!taskValue(task, row.field) === (row.op === 'yes');
  if (type === 'parent') {
    const ids = [task.id].concat(ancestorsOf(task).map(a => a.id));
    const under = row.value.some(id => ids.indexOf(id) >= 0);
    return row.op === 'notUnder' ? !under : under;
  }
  if (type === 'list') {
    const have = listValues(task, row.field);
    const hit = row.value.some(v => have.indexOf(String(v).toLowerCase()) >= 0);
    return row.op === 'notIn' ? !hit : hit;
  }
  if (type === 'number') {
    const v = taskValue(task, row.field);
    const has = v !== '' && v !== null && v !== undefined && !isNaN(Number(v));
    if (row.op === 'empty') return !has;
    if (row.op === 'notEmpty') return has;
    const q = Number(String(row.value).replace(',', '.'));
    if (!has || isNaN(q)) return false;
    if (row.op === 'gt') return Number(v) > q;
    if (row.op === 'lt') return Number(v) < q;
    return Number(v) === q;
  }
  if (type === 'date') {
    const d = taskValue(task, row.field) || '';
    if (row.op === 'empty') return !d;
    if (row.op === 'notEmpty') return !!d;
    if (!d) return false;
    if (row.op === 'before') return d < row.value;
    if (row.op === 'after') return d > row.value;
    return (!row.value || d >= row.value) && (!row.value2 || d <= row.value2);
  }
  const text = String(taskValue(task, row.field) || '').toLowerCase();
  const q = String(row.value).trim().toLowerCase();
  if (row.op === 'is') return text === q;
  if (row.op === 'startsWith') return text.indexOf(q) === 0;
  if (row.op === 'notContains') return text.indexOf(q) < 0;
  return text.indexOf(q) >= 0;
}

/** Groupes de lignes reliées par ET ; un OU ouvre un nouveau groupe. */
function queryGroups() {
  const groups = [];
  activeRows().forEach((row, i) => {
    if (i === 0 || row.join === 'or') groups.push([]);
    groups[groups.length - 1].push(row);
  });
  return groups;
}

function hasActiveFilters() {
  return !!(filters.search.trim() || activeRows().length);
}

/** La tâche elle-même correspond aux filtres (sans regarder ses sous-tâches). */
function matchesSelf(task) {
  const q = filters.search.trim().toLowerCase();
  if (q && (task.title + ' ' + (task.description || '')).toLowerCase().indexOf(q) < 0) return false;
  const groups = queryGroups();
  return !groups.length || groups.some(g => g.every(row => rowMatches(task, row)));
}

/** Une carte reste visible si elle ou l'une de ses sous-tâches correspond. */
function matchesBranch(task) {
  return matchesSelf(task) || descendantsOf(task.id).some(matchesSelf);
}

/**
 * Tâches parentes d'où partir dans le Kanban : celles d'une ligne « Tâche
 * parente est sous » quand la requête n'a que des ET (avec un OU, une branche
 * peut venir d'ailleurs). Celles déjà sous une autre de la liste sont écartées.
 */
function scopeTops() {
  const rows = activeRows();
  if (rows.some((r, i) => i > 0 && r.join === 'or')) return [];
  const under = rows.filter(r => r.field === 'parent' && r.op === 'under');
  if (under.length !== 1) return [];
  const ids = under[0].value;
  return ids.map(id => tree.byId.get(id)).filter(x => x && !ancestorsOf(x).some(a => ids.indexOf(a.id) >= 0));
}

/** Tâches qui ont des sous-tâches, dans l'ordre de l'arbre, avec leur niveau (0 = lot). */
function parentTasks() {
  const out = [];
  const walk = (list, depth) => list.slice().sort(byOrder).forEach(x => {
    if (!kids(x.id).length) return;
    out.push({ task: x, depth });
    walk(kids(x.id), depth + 1);
  });
  walk(tree.roots, 0);
  return out;
}

/** Valeurs proposées pour un champ de liste : { value, label, html, depth }. */
function fieldChoices(field) {
  const custom = customField(field);
  if (custom) return custom.options.map(o => ({ value: o, label: o, html: escapeHtml(o) }));
  if (field === 'parent') return parentTasks().map(p => ({ value: p.task.id, label: p.task.title, html: escapeHtml(p.task.title), depth: p.depth, task: p.task }));
  if (field === 'priority') return PRIORITIES.map(p => ({ value: p, label: t('priority.' + p), html: escapeHtml(t('priority.' + p)) }));
  if (field === 'state') return STATES.map(s => ({ value: s, label: t('state.' + s), html: escapeHtml(t('state.' + s)) }));
  if (field === 'tags') {
    const names = new Map();
    board.tags.forEach(x => names.set(x.name.toLowerCase(), x.name));
    board.tasks.forEach(task => (task.tags || []).forEach(n => { if (!names.has(n.toLowerCase())) names.set(n.toLowerCase(), n); }));
    return [...names.values()].sort().map(n => ({ value: n, label: n, html: tagChip(n, 'chip-sm') }));
  }
  const owners = new Map();
  board.tasks.forEach(task => (task.owners || []).forEach(p => owners.set(p.name.toLowerCase(), p.name)));
  return [{ value: '', label: t('filter.noOwner'), html: `<em>${escapeHtml(t('filter.noOwner'))}</em>` }]
    .concat([...owners.values()].sort().map(n => ({ value: n, label: n, html: escapeHtml(n) })));
}

function renderFilters() {
  // Un champ personnalisé retiré, ou d'un autre projet, sort de la requête.
  filters.rows = filters.rows.filter(row => String(row.field).indexOf('cf:') !== 0 || customField(row.field));
  filters.rows.forEach(fitQueryRow);
  // Une valeur disparue (tâche supprimée, autre projet) est oubliée.
  filters.rows.forEach(row => {
    if (fieldType(row) !== 'parent' || !Array.isArray(row.value)) return;
    row.value = row.value.filter(id => tree.byId.has(id));
  });
  renderQueryRows();
  updateFilterCount();
}

/** Remet une ligne d'aplomb sur son champ (lien partagé, champ dont le type a changé) : opérateur connu, valeur de la bonne forme. */
function fitQueryRow(row) {
  const type = fieldType(row);
  if (QUERY_OPS[type].indexOf(row.op) < 0) row.op = QUERY_OPS[type][0];
  const many = type === 'parent' || type === 'list';
  if (many && !Array.isArray(row.value)) row.value = String(row.value || '') ? [String(row.value)] : [];
  if (!many && Array.isArray(row.value)) row.value = String(row.value[0] || '');
  if (row.join !== 'or') row.join = 'and';
  if (typeof row.value2 !== 'string') row.value2 = '';
}

function selectHtml(cls, options, value) {
  return `<select class="${cls}">${options.map(o => `<option value="${escapeHtml(o)}"${o === value ? ' selected' : ''}>${escapeHtml(t(cls.replace('q-', 'query.') + '.' + o))}</option>`).join('')}</select>`;
}

/** Liste des champs d'une ligne : ceux de toute tâche, puis les champs personnalisés du projet. */
function fieldSelectHtml(value) {
  const opt = (v, label) => `<option value="${escapeHtml(v)}"${v === value ? ' selected' : ''}>${escapeHtml(label)}</option>`;
  const custom = (board && board.fields) || [];
  return `<select class="q-field">${Object.keys(QUERY_FIELDS).map(k => opt(k, t('query.field.' + k))).join('')}${custom.length
    ? `<optgroup label="${escapeHtml(t('query.customFields'))}">${custom.map(f => opt('cf:' + f.id, f.name)).join('')}</optgroup>` : ''}</select>`;
}

function valueHtml(row) {
  const type = fieldType(row);
  if (type === 'bool' || row.op === 'empty' || row.op === 'notEmpty') return '<span></span>';
  if (type === 'parent' || type === 'list') {
    const choices = fieldChoices(row.field);
    const picked = row.value.map(v => choices.find(c => c.value === v) || { value: v, label: v });
    return `<button type="button" class="q-pick">${picked.length
      ? picked.map(c => `<span class="q-chip">${escapeHtml(c.label)}</span>`).join('')
      : `<span class="q-placeholder">${escapeHtml(t('query.pick'))}</span>`}</button>`;
  }
  if (type === 'date') {
    return row.op === 'between'
      ? `<span class="q-dates"><input type="date" class="q-value" value="${escapeHtml(row.value)}"><span>${escapeHtml(t('query.and'))}</span><input type="date" class="q-value2" value="${escapeHtml(row.value2)}"></span>`
      : `<input type="date" class="q-value" value="${escapeHtml(row.value)}">`;
  }
  if (type === 'number') return `<input type="number" step="any" class="q-value" value="${escapeHtml(row.value)}">`;
  return `<input type="text" class="q-value" value="${escapeHtml(row.value)}" placeholder="${escapeHtml(t('query.typeText'))}">`;
}

function renderQueryRows() {
  const box = document.getElementById('queryRows');
  if (!filters.rows.length) filters.rows.push(newQueryRow());
  box.innerHTML = filters.rows.map((row, i) => `
    <div class="q-row" data-i="${i}">
      ${i ? selectHtml('q-join', ['and', 'or'], row.join) : '<span></span>'}
      ${fieldSelectHtml(row.field)}
      ${selectHtml('q-op', QUERY_OPS[fieldType(row)], row.op)}
      ${valueHtml(row)}
      <button type="button" class="q-remove" title="${escapeHtml(t('query.remove'))}">✕</button>
    </div>`).join('');
  box.querySelectorAll('.q-row').forEach(el => {
    const row = filters.rows[Number(el.dataset.i)];
    const on = (sel, ev, fn) => { const x = el.querySelector(sel); if (x) x.addEventListener(ev, fn); };
    on('.q-join', 'change', e => { row.join = e.target.value; queryChanged(); });
    on('.q-field', 'change', e => {
      row.field = e.target.value;
      row.op = QUERY_OPS[fieldType(row)][0];
      row.value = fieldType(row) === 'parent' || fieldType(row) === 'list' ? [] : '';
      row.value2 = '';
      queryChanged(true);
    });
    on('.q-op', 'change', e => { row.op = e.target.value; queryChanged(true); });
    on('.q-value', 'input', e => { row.value = e.target.value; queryChanged(); });
    on('.q-value2', 'input', e => { row.value2 = e.target.value; queryChanged(); });
    on('.q-pick', 'click', e => { e.stopPropagation(); openValuePicker(row, e.currentTarget); });
    on('.q-remove', 'click', () => {
      filters.rows.splice(Number(el.dataset.i), 1);
      queryChanged(true);
    });
  });
}

/** Après un changement de la requête ; `redraw` refait les lignes (champ, opérateur…). */
function queryChanged(redraw) {
  if (redraw) renderQueryRows();
  updateFilterCount();
  render();
}

function updateFilterCount() {
  const n = activeRows().length;
  document.getElementById('filterCount').textContent = n ? String(n) : '';
  document.getElementById('btnFilters').classList.toggle('has-filters', n > 0);
  const found = document.getElementById('queryFound');
  found.textContent = board && n ? t('query.found', { n: board.tasks.filter(matchesSelf).length }) : '';
}

/**
 * Liste de valeurs à cocher, avec recherche, sous le bouton de la ligne. Pour
 * les tâches parentes, l'arbre est indenté et la recherche garde les ancêtres
 * des résultats pour situer une sous-tâche au nom ambigu.
 */
function openValuePicker(row, anchor) {
  const pop = document.getElementById('queryPicker');
  const choices = fieldChoices(row.field);
  pop.innerHTML = `<input type="text" class="filter-find" placeholder="${escapeHtml(t('query.find'))}"><div class="filter-list filter-list-tall"></div>`;
  const list = pop.querySelector('.filter-list');
  const draw = q => {
    let shown = choices;
    if (q) {
      const keep = new Set();
      choices.forEach(c => {
        if (c.label.toLowerCase().indexOf(q) < 0 && row.value.indexOf(c.value) < 0) return;
        keep.add(c.value);
        if (c.task) ancestorsOf(c.task).forEach(a => keep.add(a.id));
      });
      shown = choices.filter(c => keep.has(c.value));
    }
    list.innerHTML = shown.length
      ? shown.map(c => `<label class="filter-item"${c.depth ? ` style="padding-left:${6 + c.depth * 16}px"` : ''}><input type="checkbox" value="${escapeHtml(c.value)}"${row.value.indexOf(c.value) >= 0 ? ' checked' : ''}> ${c.html}</label>`).join('')
      : `<div class="filter-empty">${escapeHtml(t('filter.empty'))}</div>`;
    list.querySelectorAll('input').forEach(input => input.addEventListener('change', () => {
      row.value = input.checked ? row.value.concat(input.value) : row.value.filter(v => v !== input.value);
      queryChanged();
      const btn = document.querySelector(`.q-row[data-i="${filters.rows.indexOf(row)}"] .q-pick`);
      if (btn) btn.outerHTML = valueHtml(row);
      const fresh = document.querySelector(`.q-row[data-i="${filters.rows.indexOf(row)}"] .q-pick`);
      if (fresh) fresh.addEventListener('click', e => { e.stopPropagation(); openValuePicker(row, fresh); });
    }));
  };
  draw('');
  pop.querySelector('.filter-find').addEventListener('input', e => draw(e.target.value.trim().toLowerCase()));
  const r = anchor.getBoundingClientRect();
  pop.style.left = Math.min(r.left, window.innerWidth - 340) + 'px';
  pop.style.top = (r.bottom + 4) + 'px';
  pop.classList.add('show');
  pop.querySelector('.filter-find').focus();
}

function closeValuePicker() {
  document.getElementById('queryPicker').classList.remove('show');
}

function toggleQueryPanel(open) {
  const panel = document.getElementById('queryPanel');
  panel.hidden = open === undefined ? !panel.hidden : !open;
  document.getElementById('btnFilters').classList.toggle('active', !panel.hidden);
  closeValuePicker();
  if (panel.hidden) return;
  renderQueryRows();
  // Fenêtre flottante sous l'icône, sans déborder de l'écran.
  const r = document.getElementById('btnFilters').getBoundingClientRect();
  panel.style.top = (r.bottom + 6) + 'px';
  panel.style.left = Math.max(8, Math.min(r.left, window.innerWidth - panel.offsetWidth - 8)) + 'px';
}

function byOrder(a, b) {
  return (a.order || 0) - (b.order || 0) || String(a.title).localeCompare(String(b.title));
}

function compareCards(a, b) {
  const prio = (PRIORITY_RANK[a.priority] !== undefined ? PRIORITY_RANK[a.priority] : 2) - (PRIORITY_RANK[b.priority] !== undefined ? PRIORITY_RANK[b.priority] : 2);
  const due = (a.due || '9999') < (b.due || '9999') ? -1 : (a.due || '9999') > (b.due || '9999') ? 1 : 0;
  if (prefs.sort === 'order') return byOrder(a, b);
  if (prefs.sort === 'due') return due || prio || byOrder(a, b);
  return prio || due || byOrder(a, b);
}

/**
 * Cartes du tableau selon l'affichage des sous-tâches :
 * - replié/déplié : les tâches de premier niveau, ou les enfants directs de la tâche
 *   quand une seule tâche parente est filtrée (on « entre » dedans, comme une liste ClickUp) ;
 * - en cartes : chaque tâche, avec son fil d'Ariane.
 */
function boardCards() {
  if (prefs.subtaskMode === 'separate') return board.tasks.filter(matchesSelf);
  const tops = scopeTops();
  const top = drillParent() ? kids(drillParent().id) : tops.length ? tops : tree.roots;
  return top.filter(matchesBranch);
}

function drillParent() {
  if (prefs.subtaskMode === 'separate') return null;
  const tops = scopeTops();
  return tops.length === 1 ? tops[0] : null;
}

// --- Rendu ----------------------------------------------------------------------

function render() {
  if (!board) return;
  if (currentView === 'gantt') renderGantt();
  else if (currentView === 'network') renderNetwork();
  else renderKanban();
}

function switchView(view, force) {
  if (view !== 'gantt' && view !== 'network') view = 'kanban';
  if (view === currentView && !force) return;
  currentView = view;
  if (!EMBED) {
    prefs.view = view;
    savePrefs();
  }
  updateEmbedLink();
  document.getElementById('btnKanbanView').classList.toggle('active', view === 'kanban');
  document.getElementById('btnGanttView').classList.toggle('active', view === 'gantt');
  document.getElementById('btnNetworkView').classList.toggle('active', view === 'network');
  document.getElementById('kanbanView').hidden = view !== 'kanban';
  document.getElementById('ganttView').hidden = view !== 'gantt';
  document.getElementById('networkView').hidden = view !== 'network';
  // Les réglages propres au Kanban n'ont pas de sens dans le Gantt ni le graphe.
  document.getElementById('subtaskMode').hidden = view !== 'kanban';
  document.getElementById('sortSelect').hidden = view !== 'kanban';
  if (view !== 'gantt' && ganttMounted) unmountGantt();
  if (view !== 'network' && networkMounted) unmountNetwork();
  render();
}

function renderKanban() {
  const view = document.getElementById('kanbanView');
  const cards = boardCards();
  const lot = drillParent();
  view.innerHTML = '';
  view.classList.toggle('readonly', !canEdit());
  if (lot) {
    const hint = document.createElement('div');
    hint.className = 'drill-hint';
    hint.textContent = t('task.drillHint', { title: lot.title });
    view.appendChild(hint);
  }
  const columns = document.createElement('div');
  columns.className = 'kanban-columns';
  STATES.forEach(state => {
    const list = cards.filter(c => (c.state || 'Not started') === state).sort(compareCards);
    const col = document.createElement('div');
    col.className = 'kanban-col';
    col.dataset.state = state;
    col.innerHTML = `
      <div class="kanban-col-header">
        <span>${escapeHtml(t('state.' + state))}</span>
        <span class="kanban-col-count">${list.length}</span>
      </div>
      <div class="kanban-cards">${list.length ? '' : `<div class="col-empty">${escapeHtml(t('task.empty'))}</div>`}</div>`;
    const holder = col.querySelector('.kanban-cards');
    list.forEach(task => holder.appendChild(cardElement(task)));
    if (canEdit()) wireDrop(col, state);
    columns.appendChild(col);
  });
  view.appendChild(columns);
}

/** Pastilles des champs personnalisés « sur la carte » qui ont une valeur. */
function customBadges(task) {
  return (board.fields || []).filter(f => f.onCard).map(f => {
    const v = (task.fields || {})[f.id];
    if (v === undefined || v === null || v === '' || v === false) return '';
    const text = f.type === 'checkbox' ? '✓ ' + f.name : t('card.fieldValue', { name: f.name, value: f.type === 'date' ? formatDate(v) : String(v) });
    return `<span class="badge-item cf-badge" title="${escapeHtml(f.name)}">${escapeHtml(text)}</span>`;
  }).join('');
}

function wireDrop(col, state) {
  col.addEventListener('dragover', e => {
    if (!draggedId) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    col.classList.add('drag-over');
  });
  col.addEventListener('dragleave', () => col.classList.remove('drag-over'));
  col.addEventListener('drop', e => {
    e.preventDefault();
    col.classList.remove('drag-over');
    const id = draggedId;
    draggedId = null;
    if (id) changeState(id, state);
  });
}

function cardElement(task) {
  const card = document.createElement('div');
  const subs = kids(task.id);
  const done = subs.filter(isDone).length;
  const rollup = board.rollups[task.id];
  const showSubs = subs.length && prefs.subtaskMode !== 'separate' && (prefs.subtaskMode === 'expanded' || openedCards.has(task.id));
  card.className = `card prio-${task.priority}${isDone(task) ? ' card-done' : ''}`;
  card.dataset.id = task.id;
  card.setAttribute('draggable', canEdit() ? 'true' : 'false');
  const crumbs = prefs.subtaskMode === 'separate' || drillParent() ? ancestorsOf(task).filter(a => a !== drillParent()) : [];
  card.innerHTML = `
    ${crumbs.length ? `<div class="card-crumbs">${crumbs.map(a => escapeHtml(a.title)).join(' › ')}</div>` : ''}
    ${(task.tags || []).length ? `<div class="card-labels">${task.tags.map(n => tagChip(n, 'chip-sm')).join('')}</div>` : ''}
    <div class="card-title">${escapeHtml(task.title)}</div>
    <div class="card-footer">
      <div class="card-badges">
        ${dueBadge(task)}
        ${priorityBadge(task)}
        ${customBadges(task)}
        ${subs.length ? `<button type="button" class="badge-item subtask-count${done === subs.length ? ' all-done' : ''}" data-act="toggle" title="${escapeHtml(t('task.subtaskCount', { done, total: subs.length }))}">☐ ${done}/${subs.length}</button>` : ''}
        ${task.inPlanning ? `<span class="badge-item planning" title="${escapeHtml(t('task.inPlanning'))}">▤${task.milestone ? ' ◆' : ''}</span>` : ''}
        ${rollup && rollup.lateOutside ? `<span class="badge-item due-late" title="${escapeHtml(t('task.lateOutside', { n: rollup.lateOutside }))}">⚠ ${rollup.lateOutside}</span>` : ''}
        ${task.frequency && task.frequency !== 'One-off' ? `<span class="badge-item" title="${escapeHtml(t('form.recurrence'))}">↻ ${escapeHtml(RECURRENCE_PATTERNS.indexOf(task.frequency) >= 0 ? t('recurrence.' + task.frequency) : task.frequency)}</span>` : ''}
        ${task.description ? `<span class="badge-item" title="${escapeHtml(t('task.hasDescription'))}">≡</span>` : ''}
        ${sourceLink(task)}
      </div>
      <div class="card-members">${ownerAvatars(task)}</div>
    </div>
    ${cardLinksHtml(task)}
    ${showSubs ? subtaskListHtml(task) : ''}`;

  card.addEventListener('click', e => {
    const act = e.target.closest('[data-act]');
    if (act && act.dataset.act === 'toggle') {
      e.stopPropagation();
      if (prefs.subtaskMode === 'collapsed') {
        if (openedCards.has(task.id)) openedCards.delete(task.id); else openedCards.add(task.id);
        renderKanban();
      }
      return;
    }
    if (act && act.dataset.act === 'check') {
      e.stopPropagation();
      if (canEdit()) changeState(act.dataset.id, act.checked ? 'Done' : 'Not started');
      else act.checked = !act.checked;
      return;
    }
    if (act && act.dataset.act === 'open') {
      e.stopPropagation();
      openTask(act.dataset.id);
      return;
    }
    if (e.target.closest('a')) return;
    openTask(task.id);
  });
  if (canEdit()) {
    card.addEventListener('dragstart', e => {
      draggedId = task.id;
      e.dataTransfer.setData('text/plain', task.id);
      e.dataTransfer.effectAllowed = 'move';
      card.classList.add('dragging');
    });
    card.addEventListener('dragend', () => { card.classList.remove('dragging'); draggedId = null; });
  }
  return card;
}

/** Sous-tâches directes dans la carte : case à cocher (terminée) et titre cliquable. */
function subtaskListHtml(task) {
  return '<ul class="card-subtasks">' + kids(task.id).slice().sort(byOrder).map(s => {
    const n = kids(s.id).length;
    return `<li class="${isDone(s) ? 'done' : ''}">
      <input type="checkbox" data-act="check" data-id="${escapeHtml(s.id)}"${isDone(s) ? ' checked' : ''}${canEdit() ? '' : ' disabled'}>
      <span class="sub-title" data-act="open" data-id="${escapeHtml(s.id)}">${escapeHtml(s.title)}</span>
      ${n ? `<span class="sub-count">☐ ${kids(s.id).filter(isDone).length}/${n}</span>` : ''}
      ${s.owners && s.owners.length ? `<span class="card-members">${ownerAvatars(s)}</span>` : ''}
    </li>`;
  }).join('') + '</ul>';
}

// --- Écritures rapides (statut) -------------------------------------------------

function patchLocal(task) {
  const i = board.tasks.findIndex(x => x.id === task.id);
  if (i >= 0) board.tasks[i] = task; else board.tasks.push(task);
  tree = buildTree(board.tasks);
}

/** La réponse de updateTask est la tâche, ou { task, next } pour une récurrence terminée. */
function unwrapUpdate(res) {
  return res && res.task ? res : { task: res };
}

function changeState(id, state) {
  const task = tree.byId.get(id);
  if (!task || task.state === state) return;
  const before = task.state;
  task.state = state;
  render();
  showToast(t('task.moved', { title: task.title, state: t('state.' + state) }));
  run('updateTask', currentCode, id, { state }, space()).then(res => {
    const out = unwrapUpdate(res);
    patchLocal(out.task);
    refreshRollups();
    render();
    if (state === 'Done') offerCloseParent(out.task);
  }, err => {
    task.state = before;
    render();
    failure(err);
  });
}

/** Comme ClickUp : la dernière sous-tâche terminée propose de terminer le parent. */
function offerCloseParent(task) {
  const parent = parentOf(task);
  if (!parent || isDone(parent)) return;
  if (!kids(parent.id).every(isDone)) return;
  if (confirm(t('task.closeParent', { title: parent.title }))) changeState(parent.id, 'Done');
}

/** Les cumuls viennent du serveur ; après une écriture, on recharge en arrière-plan. */
let rollupTimer = null;
function refreshRollups() {
  clearTimeout(rollupTimer);
  rollupTimer = setTimeout(() => loadBoard(false), 1500);
}

// --- Gantt ----------------------------------------------------------------------

function renderGantt() {
  const G = window.ProjectsGantt;
  const box = document.getElementById('ganttView');
  if (!G) { box.textContent = t('gantt.unavailable'); return; }
  if (!ganttMounted) {
    // Un rejet est signalé par le Gantt lui-même (il redessine depuis le dernier tableau) : pas de toast ici.
    const first = urlGantt;
    urlGantt = {};
    G.mount(box, {
      lang: currentLang,
      canEdit: canEdit(),
      level: first.level,
      zoom: first.zoom,
      colorBy: first.colorBy,
      critical: first.critical,
      grid: first.grid,
      // Pas de « Partager » dans un cadre : son lien « Ouvrir dans MyAssistant » en tient lieu.
      shareUrl: EMBED ? null : (settings, embed) => viewUrl('gantt', settings, embed),
      onUpdate: (id, patch) => ganttWrite(run('updateTask', currentCode, id, patch, space())).then(res => {
        if (res && res.rescheduled) showToast(t('gantt.rescheduled', { count: res.rescheduled }));
        return loadBoard(false);
      }),
      onMove: (id, parentId, order) => ganttWrite(run('moveTask', currentCode, id, parentId, order, space())).then(() => loadBoard(false)),
      onOpen: id => openTask(id),
      onCreate: parentId => openTaskForCreate({ parentId: parentId || '', origin: 'gantt' }),
      onVersions: openVersions,
      onStopCompare: () => { comparedVersion = null; renderVersionsPanel(); },
      onStopView: () => { viewedVersion = null; renderVersionsPanel(); }
    });
    ganttMounted = true;
    wireVersionsPanel(G.side());
    // Remonté (langue, projet…) : la version affichée, la comparaison et le panneau restent.
    if (viewedVersion && viewedVersion.code === currentCode) G.setView(viewedVersion.detail);
    else viewedVersion = null;
    if (comparedVersion && comparedVersion.code === currentCode) G.setBaseline(comparedVersion.detail);
    else comparedVersion = null;
    if (vh.open) { vh.open = false; openVersions(); }
  }
  // Les ancêtres des tâches trouvées restent affichés : ils situent la branche
  // et gardent la couleur de son lot.
  let tasks = board.tasks;
  if (hasActiveFilters()) {
    const keep = new Set();
    board.tasks.filter(matchesSelf).forEach(x => [x].concat(ancestorsOf(x)).forEach(a => keep.add(a.id)));
    tasks = board.tasks.filter(x => keep.has(x.id));
  }
  const visible = Object.assign({}, board, { tasks });
  G.render(visible);
  // Base = planning actuel : elle suit ses modifications, comme la liste des différences.
  if (comparedVersion && comparedVersion.code === currentCode && comparedVersion.id === CURRENT_ID) {
    comparedVersion.detail = currentDetail();
    G.setBaseline(comparedVersion.detail);
  }
  // Liste des différences recalculée ; pas pendant une saisie (le panneau est redessiné en entier).
  if (vh.open && !vh.loading && comparedId() && !vh.freezeOpen) renderVersionsPanel();
}

// --- Graphe des dépendances ------------------------------------------------------

/**
 * Un clic sur un nœud ouvre la carte, sur une flèche la fiche de la tâche qui porte le lien.
 * Seule écriture : un lien tracé d'un nœud à l'autre (D-035).
 */
function renderNetwork() {
  const N = window.ProjectsNetwork;
  const box = document.getElementById('networkView');
  if (!N || !window.ProjectsGanttMap) { box.textContent = t('gantt.unavailable'); return; }
  if (!networkMounted) {
    N.mount(box, {
      lang: currentLang,
      canEdit: canEdit(),
      onOpen: (id, opts) => openTask(id, opts),
      onLink: (id, deps) => ganttWrite(run('updateTask', currentCode, id, { dependencies: deps }, space())).then(res => {
        if (res && res.rescheduled) showToast(t('gantt.rescheduled', { count: res.rescheduled }));
        return loadBoard(false);
      })
    });
    networkMounted = true;
  }
  let keep = null;
  if (hasActiveFilters()) {
    keep = {};
    board.tasks.filter(matchesSelf).forEach(x => { keep[x.id] = true; });
  }
  N.render(board, keep);
}

function unmountNetwork() {
  if (window.ProjectsNetwork) window.ProjectsNetwork.unmount();
  networkMounted = false;
}

// --- Versions et historique du planning (D-027) -------------------------------------
//
// Panneau à droite du Gantt (ProjectsGantt.side()) : un graphe vertical, le
// planning actuel en tête (pastille creuse, comme un espace de travail
// modifiable), les versions figées dessous (pastilles pleines), la plus récente
// en haut. Un clic ouvre une entrée ; « Comparer » (ou le clic droit) compare
// deux entrées : la Base en bleu, la Cible en rouge.

/** Identifiant du planning actuel dans le panneau (une version a un id `V<n>`). */
const CURRENT_ID = '~current';
/** Version comparée dans le Gantt (Base, barres bleues) : { code, id, detail } ; null sans comparaison. */
let comparedVersion = null;
/** Version affichée dans le Gantt à la place du planning courant : { code, detail } ; null = planning courant. */
let viewedVersion = null;
let versionsList = [];
/** Versions déjà lues, par projet puis par id. */
let versionCache = {};
/** État du panneau, gardé quand le Gantt est remonté. */
let vh = { open: false, loading: false, freezeOpen: false, picking: false, picks: [], showAll: false, expanded: {}, changes: {}, tab: 'diff', facts: null };

function vhSide() {
  return window.ProjectsGantt && ganttMounted ? window.ProjectsGantt.side() : null;
}

function openVersions() {
  if (vh.open) { closeVersions(); return; }
  vh.open = true;
  vh.expanded = {};
  vh.changes = {};
  vh.picking = false;
  vh.picks = [];
  vh.loading = true;
  renderVersionsPanel();
  const code = currentCode;
  run('listVersions', code).then(list => {
    if (code !== currentCode) return;
    versionsList = list || [];
    vh.loading = false;
    renderVersionsPanel();
  }, err => { vh.loading = false; renderVersionsPanel(); failure(err); });
}

function closeVersions() {
  vh.open = false;
  vh.picking = false;
  vh.picks = [];
  const side = vhSide();
  if (side) { side.hidden = true; side.innerHTML = ''; }
}

function shortIsoDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
  return m ? m[3] + '/' + m[2] + '/' + m[1] : '';
}

function shortIsoDateTime(iso) {
  const m = /T(\d{2}):(\d{2})/.exec(iso || '');
  return shortIsoDate(iso) + (m ? ' ' + m[1] + ':' + m[2] : '');
}

/** Ce que montre le Gantt : une version, ou le planning actuel. */
function displayedId() {
  return viewedVersion && viewedVersion.code === currentCode ? viewedVersion.detail.version.id : CURRENT_ID;
}

function comparedId() {
  return comparedVersion && comparedVersion.code === currentCode ? comparedVersion.id : '';
}

function entryName(id) {
  if (id === CURRENT_ID) return t('versions.current');
  const v = versionsList.find(x => x.id === id);
  return v ? v.name : id;
}

/** Le planning actuel vu comme une version (comparable dans les deux sens). */
function currentDetail() {
  return {
    version: { id: CURRENT_ID, name: t('versions.current'), parentId: '', frozenAt: '', frozenBy: '', note: '', taskCount: 0 },
    tasks: window.ProjectsGanttMap.baselineFromBoard(board)
  };
}

/** Détail d'une entrée du panneau, lu une fois par version. */
function versionDetail(id) {
  if (id === CURRENT_ID) return Promise.resolve(currentDetail());
  const code = currentCode;
  const cache = versionCache[code] = versionCache[code] || {};
  if (cache[id]) return Promise.resolve(cache[id]);
  return run('getVersion', code, id).then(d => { cache[id] = d; return d; });
}

/** Entrée précédente (plus ancienne) dans le graphe : la base de « Voir les changements ». */
function previousEntry(id) {
  if (id === CURRENT_ID) return versionsList.length ? versionsList[versionsList.length - 1].id : '';
  const i = versionsList.findIndex(v => v.id === id);
  return i > 0 ? versionsList[i - 1].id : '';
}

/** Différences de `target` par rapport à `base` (détails de version), dans l'ordre du Gantt de la Cible. */
function diffEntries(base, target, all) {
  const M = window.ProjectsGanttMap;
  const shown = target.version.id === CURRENT_ID ? board : M.versionBoard(target, board);
  return M.compareEntries(M.mapBoard(shown).rows, base.tasks, all);
}

const DIFF_ICONS = { changed: '≠', base: '<', target: '>', same: '' };

function diffLine(e, compact) {
  const dates = (s, en) => s ? (en && en !== s ? shortIsoDate(s) + ' → ' + shortIsoDate(en) : shortIsoDate(s)) : '—';
  const shift = e.kind === 'changed' && e.endShift ? `<span class="vh-shift ${e.endShift > 0 ? 'late' : 'early'}">${e.endShift > 0 ? '+' : '−'}${Math.abs(e.endShift)} ${escapeHtml(t('versions.days'))}</span>` : '';
  const icon = `<span class="vh-diff-icon ${e.kind}" title="${escapeHtml(t('versions.diff.' + e.kind))}">${DIFF_ICONS[e.kind]}</span>` +
    (e.reparented ? `<span class="vh-diff-icon moved" title="${escapeHtml(t('versions.diff.moved'))}">⇅</span>` : '');
  const detail = compact ? '' : `<div class="vh-diff-dates"><span class="vh-base-txt">${escapeHtml(dates(e.baseStart, e.baseEnd))}</span><span class="vh-target-txt">${escapeHtml(dates(e.start, e.end))}</span></div>`;
  return `<div class="vh-diff ${e.kind}" data-vh-task="${escapeHtml(e.id)}">
      <div class="vh-diff-icons">${icon}</div>
      <div class="vh-diff-main"><div class="vh-diff-title">${escapeHtml(e.title)} ${shift}</div>${detail}</div>
    </div>`;
}

function summaryText(s) {
  return t('versions.summary', {
    shift: (s.endShift > 0 ? '+' : s.endShift < 0 ? '−' : '±') + Math.abs(s.endShift),
    slipped: s.slipped, added: s.added, removed: s.removed
  });
}

function renderVersionsPanel() {
  const side = vhSide();
  if (!side) return;
  if (!vh.open) { side.hidden = true; return; }
  side.hidden = false;
  const shownId = displayedId();
  const baseId = comparedId();
  const targetId = baseId ? shownId : '';
  const entries = [{ id: CURRENT_ID, current: true }].concat(versionsList.slice().reverse().map(v => ({ id: v.id, v })));
  const rows = entries.map((e, i) => {
    const v = e.v;
    const classes = ['vh-row'];
    if (e.id === shownId) classes.push('active');
    if (vh.picking && vh.picks[0] === e.id) classes.push('base');
    else if (!vh.picking && e.id === baseId) classes.push('base');
    if (!vh.picking && e.id === targetId) classes.push('target');
    if (i === 0) classes.push('first');
    if (i === entries.length - 1) classes.push('last');
    const name = e.current ? t('versions.current') : v.name;
    const by = e.current ? '' : (v.frozenBy || '').split('@')[0];
    const when = e.current ? t('versions.currentMeta') : shortIsoDateTime(v.frozenAt);
    const role = classes.includes('base') ? `<span class="vh-chip base">${escapeHtml(t('versions.base'))}</span>` :
      classes.includes('target') ? `<span class="vh-chip target">${escapeHtml(t('versions.target'))}</span>` : '';
    const prev = previousEntry(e.id);
    const open = !!vh.expanded[e.id];
    const changes = open ? (vh.changes[e.id] || `<div class="vh-muted">${escapeHtml(t('versions.loading'))}</div>`) : '';
    const toggle = prev ? `<button type="button" class="vh-changes-toggle" data-vh-changes="${escapeHtml(e.id)}" aria-expanded="${open}">${open ? '⌄' : '›'} ${escapeHtml(t('versions.showChanges'))}</button>` : '';
    return `<div class="${classes.join(' ')}" data-vh-row="${escapeHtml(e.id)}" title="${escapeHtml(v && v.note ? v.note : '')}">
        <div class="vh-rail"><span class="vh-dot${e.current ? ' open' : ''}"></span></div>
        <div class="vh-name">
          <div class="vh-title${e.current ? ' current' : ''}">${escapeHtml(name)} ${role}</div>
          ${v && v.note ? `<div class="vh-note">${escapeHtml(v.note)}</div>` : ''}
          ${toggle}
          ${open ? `<div class="vh-changes">${changes}</div>` : ''}
        </div>
        <div class="vh-mod"><div>${escapeHtml(by)}</div><div class="vh-muted">${escapeHtml(when)}</div></div>
      </div>`;
  }).join('');

  const freeze = canEdit() ? `
      <form class="vh-freeze" data-vh-form="freeze"${vh.freezeOpen ? '' : ' hidden'}>
        <input type="text" name="name" placeholder="${escapeHtml(t('versions.namePlaceholder'))}" autocomplete="off">
        <input type="text" name="note" placeholder="${escapeHtml(t('versions.notePlaceholder'))}" autocomplete="off">
        <p class="hint">${escapeHtml(t('versions.freezeHint'))}</p>
        <div class="vh-actions"><button type="button" class="btn-secondary" data-vh="freeze-cancel">${escapeHtml(t('versions.cancel'))}</button>
          <button type="submit" class="btn-primary" data-vh-submit>${escapeHtml(t('versions.freeze'))}</button></div>
      </form>` : '';
  const picking = vh.picking ? `<div class="vh-picking">${escapeHtml(t(vh.picks.length ? 'versions.pickTarget' : 'versions.pickBase'))}
      <button type="button" class="btn-secondary" data-vh="pick-cancel">${escapeHtml(t('versions.cancel'))}</button></div>` : '';

  side.innerHTML = `<div class="vh">
      <div class="vh-head">
        <h3>${escapeHtml(t('versions.title'))}</h3>
        ${canEdit() ? `<button type="button" class="vh-icon" data-vh="freeze" title="${escapeHtml(t('versions.create'))}" aria-label="${escapeHtml(t('versions.create'))}">＋</button>` : ''}
        <button type="button" class="vh-icon${vh.picking ? ' on' : ''}" data-vh="pick" title="${escapeHtml(t('versions.compareTitle'))}" aria-pressed="${vh.picking}">⇄ ${escapeHtml(t('versions.compare'))}</button>
        <button type="button" class="vh-icon" data-vh="close" title="${escapeHtml(t('versions.close'))}" aria-label="${escapeHtml(t('versions.close'))}">×</button>
      </div>
      ${freeze}
      ${picking}
      <div class="vh-cols"><span></span><span>${escapeHtml(t('versions.colName'))}</span><span>${escapeHtml(t('versions.colModified'))}</span></div>
      <div class="vh-list">${rows}${vh.loading ? `<div class="vh-muted vh-pad">${escapeHtml(t('versions.loading'))}</div>` :
        versionsList.length ? '' : `<div class="vh-muted vh-pad">${escapeHtml(t('versions.none'))}</div>`}</div>
      ${baseId ? compareSection(baseId, targetId) : ''}
      <div class="vh-menu" hidden></div>
    </div>`;
}

/** Section « Comparer » : Base / Cible, options et liste des différences. */
function compareSection(baseId, targetId) {
  const base = comparedVersion.detail;
  const target = targetId === CURRENT_ID ? currentDetail() : viewedVersion.detail;
  // Glissements : seulement par rapport à une version figée (le planning actuel n'a pas d'avant).
  const slips = baseId !== CURRENT_ID && vh.tab === 'slips';
  const tabs = baseId === CURRENT_ID ? '' : `<div class="vh-tabs" role="tablist">
        <button type="button" role="tab" data-vh="tab-diff" aria-selected="${!slips}" class="${slips ? '' : 'on'}">${escapeHtml(t('versions.tabDiff'))}</button>
        <button type="button" role="tab" data-vh="tab-slips" aria-selected="${slips}" class="${slips ? 'on' : ''}">${escapeHtml(t('versions.tabSlips'))}</button>
      </div>`;
  if (slips) return compareShell(baseId, targetId, tabs, slipsSection(base, target));
  const res = diffEntries(base, target, vh.showAll);
  const list = res.entries.length ? res.entries.map(e => diffLine(e, false)).join('') : `<div class="vh-muted vh-pad">${escapeHtml(t('versions.noDiff'))}</div>`;
  return compareShell(baseId, targetId, tabs, `<div class="vh-summary">${escapeHtml(summaryText(res.summary))}</div>
      <label class="vh-all"><input type="checkbox" data-vh="all"${vh.showAll ? ' checked' : ''}> ${escapeHtml(t('versions.listAll'))}</label>
      <div class="vh-legend">≠ ${escapeHtml(t('versions.diff.changed'))} · &lt; ${escapeHtml(t('versions.diff.base'))} · &gt; ${escapeHtml(t('versions.diff.target'))} · ⇅ ${escapeHtml(t('versions.diff.moved'))}</div>
      <div class="vh-diffs">${list}</div>`);
}

function compareShell(baseId, targetId, tabs, body) {
  return `<div class="vh-compare">
      <div class="vh-compare-head">
        <h4>${escapeHtml(t('versions.compare'))}</h4>
        <button type="button" class="vh-icon" data-vh="swap" title="${escapeHtml(t('versions.swapTitle'))}">⇅ ${escapeHtml(t('versions.swap'))}</button>
        <button type="button" class="vh-icon" data-vh="stop" title="${escapeHtml(t('versions.stop'))}">×</button>
      </div>
      <div class="vh-pair">
        <div><span class="vh-chip base">${escapeHtml(t('versions.base'))}</span> ${escapeHtml(entryName(baseId))}</div>
        <div><span class="vh-chip target">${escapeHtml(t('versions.target'))}</span> ${escapeHtml(entryName(targetId))}</div>
      </div>
      ${tabs}
      ${body}
    </div>`;
}

/**
 * Onglet « Glissements » : tâches qui finissent plus tard que dans la Base,
 * part propre / part subie (ProjectsGanttMap.slipEntries), et ce que
 * l'Activité en dit entre le figeage de la Base et la Cible (lu une fois par paire).
 */
function slipsSection(base, target) {
  const M = window.ProjectsGanttMap;
  const shown = target.version.id === CURRENT_ID ? board : M.versionBoard(target, board);
  const res = M.slipEntries(M.mapBoard(shown), base.tasks);
  const facts = slipFactsFor(base, target);
  const title = id => { const x = (shown.tasks || []).find(k => k.id === id); return x ? x.title : id; };
  const max = res.entries.reduce((m, e) => Math.max(m, e.endShift), 1);
  const day = escapeHtml(t('versions.days'));
  const list = res.entries.map(e => {
    const f = facts.data && facts.data[e.id];
    const meta = [];
    if (e.inherited) {
      if (e.own) meta.push(`<b>${escapeHtml(t('slips.own', { n: e.own }))}</b>`);
      meta.push(escapeHtml(t('slips.inherited', { n: e.inherited })));
    }
    if (f && f.postponed) meta.push(escapeHtml(t('slips.postponed', { n: f.postponed })));
    if (f && f.blockedDays) meta.push(escapeHtml(t('slips.blocked', { n: f.blockedDays })));
    if (f && f.waitingDays) meta.push(escapeHtml(t('slips.waiting', { n: f.waitingDays })));
    const pushed = e.pushedBy ? `<div class="vh-slip-pushed">⇠ ${escapeHtml(t('slips.pushedBy', { name: title(e.pushedBy) }))}</div>` : '';
    const comment = f && f.lastComment ? `<div class="vh-slip-comment" title="${escapeHtml(f.lastComment.text)}"><span class="vh-muted">${escapeHtml(shortIsoDate(f.lastComment.at))} · ${escapeHtml((f.lastComment.by || '').split('@')[0])} :</span> ${escapeHtml(f.lastComment.text)}</div>` : '';
    return `<div class="vh-slip${e.done ? ' done' : ''}" data-vh-task="${escapeHtml(e.id)}">
        <div class="vh-slip-title"><span>${escapeHtml(e.title)}</span><span class="vh-shift late">+${e.endShift} ${day}</span></div>
        <div class="vh-slip-bar"><span class="own" style="width:${(100 * e.own / max).toFixed(1)}%"></span><span class="inherited" style="width:${(100 * e.inherited / max).toFixed(1)}%"></span></div>
        <div class="vh-slip-meta"><span class="vh-base-txt">${escapeHtml(shortIsoDate(e.baseEnd))}</span> → <span class="vh-target-txt">${escapeHtml(shortIsoDate(e.end))}</span>${meta.length ? ' · ' + meta.join(' · ') : ''}</div>
        ${pushed}${comment}
      </div>`;
  }).join('');
  const s = res.summary;
  return `<div class="vh-summary">${escapeHtml(t('slips.summary', {
      shift: (s.endShift > 0 ? '+' : s.endShift < 0 ? '−' : '±') + Math.abs(s.endShift), count: s.slipped, own: s.own, inherited: s.inherited
    }))}</div>
      <div class="vh-legend">${escapeHtml(t('slips.legend'))}${facts.loading ? ' · ' + escapeHtml(t('slips.loading')) : ''}</div>
      <div class="vh-diffs">${list || `<div class="vh-muted vh-pad">${escapeHtml(t('slips.none'))}</div>`}</div>
      ${list ? `<div class="vh-legend">${escapeHtml(t('slips.hint'))}</div>` : ''}`;
}

/** Faits de l'Activité pour la paire Base / Cible : lus au premier affichage, puis gardés. */
function slipFactsFor(base, target) {
  const since = base.version.frozenAt || '';
  const until = target.version.id === CURRENT_ID ? '' : (target.version.frozenAt || '');
  const key = currentCode + '|' + since + '|' + until;
  if (vh.facts && vh.facts.key === key) return vh.facts;
  const facts = vh.facts = { key, loading: true, data: null };
  run('listSlipFacts', currentCode, since, until).then(data => {
    facts.loading = false;
    facts.data = data || {};
    if (vh.facts === facts && vh.tab === 'slips') renderVersionsPanel();
  }, err => {
    facts.loading = false;
    if (vh.facts === facts) vh.facts = null;
    failure(err);
  });
  return facts;
}

/** Ouvre une entrée dans le Gantt (le planning actuel, ou une version en lecture seule). */
function viewVersion(id) {
  const G = window.ProjectsGantt;
  const code = currentCode;
  if (id === CURRENT_ID) {
    viewedVersion = null;
    if (G && ganttMounted) G.setView(null);
    renderVersionsPanel();
    return;
  }
  versionDetail(id).then(detail => {
    if (code !== currentCode) return;
    viewedVersion = { code, detail };
    if (G && ganttMounted) G.setView(detail);
    renderVersionsPanel();
  }, failure);
}

/** Compare deux entrées : la Base en barres bleues, la Cible affichée dans le Gantt. */
function compareVersions(baseId, targetId) {
  if (baseId === targetId) { showToast(t('versions.sameVersion')); return; }
  const code = currentCode;
  Promise.all([versionDetail(baseId), targetId === CURRENT_ID ? null : versionDetail(targetId)]).then(([base, target]) => {
    if (code !== currentCode) return;
    viewedVersion = target ? { code, detail: target } : null;
    comparedVersion = { code, id: baseId, detail: base };
    const G = window.ProjectsGantt;
    if (G && ganttMounted) {
      G.setView(target);
      G.setBaseline(base);
    }
    renderVersionsPanel();
    const section = vhSide() && vhSide().querySelector('.vh-compare');
    if (section) section.scrollIntoView({ block: 'nearest' });
  }, failure);
}

/** « Voir les changements » : différences d'une entrée avec la précédente, chargées à l'ouverture. */
function toggleChanges(id) {
  if (vh.expanded[id]) { delete vh.expanded[id]; renderVersionsPanel(); return; }
  vh.expanded[id] = true;
  delete vh.changes[id];
  renderVersionsPanel();
  const prev = previousEntry(id);
  const code = currentCode;
  Promise.all([versionDetail(prev), versionDetail(id)]).then(([base, target]) => {
    if (code !== currentCode) return;
    const res = diffEntries(base, target, false);
    const shown = res.entries.slice(0, 6).map(e => diffLine(e, true)).join('');
    const more = res.entries.length > 6 ? `<div class="vh-muted">${escapeHtml(t('versions.more', { n: res.entries.length - 6 }))}</div>` : '';
    vh.changes[id] = `<div class="vh-muted">${escapeHtml(t('versions.since', { name: entryName(prev) }))} · ${escapeHtml(summaryText(res.summary))}</div>` +
      (res.entries.length ? shown + more : `<div class="vh-muted">${escapeHtml(t('versions.noDiff'))}</div>`) +
      `<button type="button" class="vh-link" data-vh-compare="${escapeHtml(prev)}|${escapeHtml(id)}">${escapeHtml(t('versions.compareDetail'))}</button>`;
    renderVersionsPanel();
  }, err => { delete vh.expanded[id]; renderVersionsPanel(); failure(err); });
}

function freezeVersion(form) {
  const btn = form.querySelector('[data-vh-submit]');
  if (btn.disabled) return;
  setBusy(btn, true);
  run('freezeVersion', currentCode, { name: form.elements.name.value, note: form.elements.note.value }).then(v => {
    setBusy(btn, false);
    showToast(t('versions.frozen', { name: v.name, count: v.taskCount }));
    versionsList.push(v);
    vh.freezeOpen = false;
    renderVersionsPanel();
  }, err => { setBusy(btn, false); failure(err); });
}

/** Menu du clic droit : Ouvrir, ou Comparer (Base = ce qui est affiché, Cible = l'entrée cliquée). */
function showVersionMenu(side, id, e) {
  const menu = side.querySelector('.vh-menu');
  const shown = displayedId();
  const items = [`<button type="button" data-vh-open="${escapeHtml(id)}">${escapeHtml(t('versions.open'))}</button>`];
  if (id !== shown) items.push(`<button type="button" data-vh-compare="${escapeHtml(shown)}|${escapeHtml(id)}">${escapeHtml(t('versions.compareWith', { name: entryName(shown) }))}</button>`);
  menu.innerHTML = items.join('');
  const box = side.getBoundingClientRect();
  menu.style.left = Math.min(e.clientX - box.left, box.width - 220) + 'px';
  menu.style.top = (e.clientY - box.top + side.scrollTop) + 'px';
  menu.hidden = false;
}

/** Événements du panneau, branchés une fois par montage du Gantt. */
function wireVersionsPanel(side) {
  side.addEventListener('click', e => {
    const menu = side.querySelector('.vh-menu');
    if (menu && !menu.hidden && !e.target.closest('.vh-menu')) menu.hidden = true;
    const action = e.target.closest('[data-vh]');
    if (action && action.tagName !== 'INPUT') {
      const a = action.getAttribute('data-vh');
      if (a === 'close') closeVersions();
      else if (a === 'freeze') { vh.freezeOpen = !vh.freezeOpen; renderVersionsPanel(); }
      else if (a === 'freeze-cancel') { vh.freezeOpen = false; renderVersionsPanel(); }
      else if (a === 'pick') { vh.picking = !vh.picking; vh.picks = []; renderVersionsPanel(); }
      else if (a === 'pick-cancel') { vh.picking = false; vh.picks = []; renderVersionsPanel(); }
      else if (a === 'swap') compareVersions(displayedId(), comparedId());
      else if (a === 'stop' && window.ProjectsGantt) window.ProjectsGantt.setBaseline(null);
      else if (a === 'tab-diff' || a === 'tab-slips') { vh.tab = a === 'tab-slips' ? 'slips' : 'diff'; renderVersionsPanel(); }
      return;
    }
    const cmp = e.target.closest('[data-vh-compare]');
    if (cmp) { const [b, tg] = cmp.getAttribute('data-vh-compare').split('|'); compareVersions(b, tg); return; }
    const open = e.target.closest('[data-vh-open]');
    if (open) { viewVersion(open.getAttribute('data-vh-open')); return; }
    const changes = e.target.closest('[data-vh-changes]');
    if (changes) { toggleChanges(changes.getAttribute('data-vh-changes')); return; }
    const task = e.target.closest('[data-vh-task]');
    if (task) {
      if (!window.ProjectsGantt.showTask(task.getAttribute('data-vh-task'))) showToast(t('versions.notShown'));
      return;
    }
    const row = e.target.closest('[data-vh-row]');
    if (!row) return;
    const id = row.getAttribute('data-vh-row');
    if (vh.picking) {
      vh.picks.push(id);
      if (vh.picks.length < 2) { renderVersionsPanel(); return; }
      const [b, tg] = vh.picks;
      vh.picking = false;
      vh.picks = [];
      if (b === tg) { showToast(t('versions.sameVersion')); renderVersionsPanel(); return; }
      compareVersions(b, tg);
      return;
    }
    viewVersion(id);
  });
  side.addEventListener('dblclick', e => {
    const slip = e.target.closest('.vh-slip[data-vh-task]');
    if (slip) openTask(slip.getAttribute('data-vh-task'));
  });
  side.addEventListener('contextmenu', e => {
    const row = e.target.closest('[data-vh-row]');
    if (!row) return;
    e.preventDefault();
    showVersionMenu(side, row.getAttribute('data-vh-row'), e);
  });
  side.addEventListener('change', e => {
    if (e.target.matches('[data-vh="all"]')) { vh.showAll = e.target.checked; renderVersionsPanel(); }
  });
  side.addEventListener('submit', e => {
    e.preventDefault();
    if (e.target.matches('[data-vh-form="freeze"]')) freezeVersion(e.target);
  });
  side.addEventListener('keydown', e => {
    if (e.key === 'Escape' && vh.picking) { vh.picking = false; vh.picks = []; renderVersionsPanel(); }
  });
}

function unmountGantt() {
  if (window.ProjectsGantt) window.ProjectsGantt.unmount();
  ganttMounted = false;
}

// --- Fiche d'une carte ----------------------------------------------------------

/** Carte ouverte ; `null` pour une création. */
let currentTask = null;
let createContext = { parentId: '', origin: 'kanban' };
let activityItems = [];

function fillStateSelect() {
  const select = document.getElementById('inputState');
  const value = select.value;
  select.innerHTML = STATES.map(s => `<option value="${s}">${escapeHtml(t('state.' + s))}</option>`).join('');
  if (value) select.value = value;
  const prio = document.getElementById('inputPriority');
  const pv = prio.value || 'P2';
  prio.innerHTML = PRIORITIES.map(p => `<option value="${p}">${escapeHtml(t('priority.' + p))}</option>`).join('');
  prio.value = pv;
}

/** Carte vierge sous `parentId` : tags du parent, « Au planning » selon l'endroit où elle est créée. */
function newTaskDraft(parentId) {
  const parent = parentId ? tree.byId.get(parentId) : null;
  const inPlanning = createContext.origin === 'gantt' || !!(parent && parent.inPlanning);
  return {
    id: '', parentId, title: '', description: '', state: 'Not started', priority: 'P2', owners: [],
    tags: parent ? parent.tags || [] : [], inPlanning, start: '', end: '', due: '', progress: 0, milestone: false, locked: false,
    type: '', frequency: '', series: null, occurrence: null, links: []
  };
}

function openTaskForCreate(ctx) {
  if (!canEdit()) return;
  currentTask = null;
  createContext = Object.assign({ parentId: '', origin: currentView === 'gantt' ? 'gantt' : 'kanban' }, ctx || {});
  fillTaskForm(newTaskDraft(createContext.parentId));
  fillTemplatePick(false);
  document.getElementById('btnSaveTask').textContent = t('action.create');
  document.getElementById('taskModal').classList.add('active');
  document.getElementById('inputTitle').focus();
}

/** opts.deps : déplie la rubrique Dépendances (clic sur une flèche du graphe). */
function openTask(id, opts) {
  const task = tree.byId.get(id);
  if (!task) return;
  currentTask = task;
  fillTaskForm(task);
  fillTemplatePick(true);
  document.getElementById('btnSaveTask').textContent = t('action.save');
  document.getElementById('taskModal').classList.add('active');
  loadActivity(task.id);
  if (opts && opts.deps) revealSection('deps');
}

function fillTaskForm(task) {
  const editing = !!task.id;
  closeDatePop();
  resetSections();
  const ro = !canEdit();
  document.getElementById('editTaskId').value = task.id;
  document.getElementById('inputTitle').value = task.title;
  renderBreadcrumb(task);
  showSource(editing ? task : null);
  document.getElementById('inputState').value = task.state || 'Not started';
  setSelectValue('inputPriority', task.priority, 'P2');
  document.getElementById('inputDue').value = task.due || '';
  setPicker('inputOwner', (task.owners || []).map(p => p.name));
  setPicker('inputTags', task.tags || []);
  setPicker('inputType', splitTypes(task.type));
  fillParentSelect(task);
  fillRecurrence(task);
  document.getElementById('inputInPlanning').checked = !!task.inPlanning;
  document.getElementById('inputStart').value = task.start || '';
  document.getElementById('inputEnd').value = task.end || '';
  document.getElementById('inputMilestone').checked = !!task.milestone;
  syncDuration();
  document.getElementById('inputProgress').value = task.progress || 0;
  document.getElementById('inputLocked').checked = !!task.locked;
  document.getElementById('inputDescription').value = task.description || '';
  setFormLinks(task.links || []);
  renderCustomFields(task);
  setFormDeps(task);
  document.getElementById('btnDeleteTask').hidden = !editing || ro;
  renderTaskMenu(task);
  // Une tâche venue de Google Tasks qui n'a rien à faire dans ce projet : on la retire sans la supprimer dans Google.
  document.getElementById('btnRemoveTask').hidden = !editing || ro || !task.googleTaskLinked || descendantsOf(task.id).length > 0;
  document.getElementById('btnSaveTask').hidden = ro;
  document.getElementById('inputComment').value = '';
  document.querySelector('.comment-box').hidden = !editing || ro;
  if (!editing) {
    activityItems = [];
    renderActivityTabs();
    document.getElementById('activityList').innerHTML = `<li class="activity-empty">${escapeHtml(t('activity.saveFirst'))}</li>`;
  }
  // Lecteur : tout est grisé, rien n'est envoyé.
  document.querySelectorAll('#taskModal .task-main input, #taskModal .task-main select, #taskModal .task-main textarea, #inputTitle')
    .forEach(el => { el.disabled = ro; });
  ['inputOwner', 'inputTags', 'inputType'].forEach(id => setPickerDisabled(id, ro));
  // Après le grisage des lecteurs : ces deux blocs désactivent aussi des champs pour un éditeur
  // (dates calculées d'un parent, sous-tâche au dernier niveau).
  renderPlanningBox();
  renderSubtasks();
}

const CF_ICONS = { text: 'Aa', number: '#', date: '📅', select: '▾', checkbox: '☑' };

/** Valeurs montrées dans la section, gardées pour la redessiner sans perdre la saisie. */
let cfValues = {};
/** Champs affichés sur la carte ouverte (ids), null = tous ; repris d'un modèle ou retirés à la main. */
let cfActive = null;

const cfEmpty = v => v === undefined || v === null || v === '' || v === false;

function canManageProject() {
  return !!(board && board.project && board.project.role === 'admin');
}

/**
 * Champs personnalisés du projet dans la fiche, à la manière de ClickUp : une
 * ligne par champ (icône du type et nom, puis la valeur), section repliable,
 * vides masquables, et « + » pour qu'un admin du projet crée un champ sur place.
 * `keep` : un champ montré même vide (celui qu'on vient de créer).
 */
function renderCustomFields(task, keep) {
  const defs = (board && board.fields) || [];
  const values = cfValues = Object.assign({}, task.fields || {});
  if (keep === undefined) cfActive = task.activeFields && task.activeFields.length ? new Set(task.activeFields) : null;
  else if (cfActive && keep) cfActive.add(keep);
  const admin = canManageProject() && canEdit();
  const box = document.getElementById('customFieldsBox');
  box.open = !prefs.cfClosed;
  box.classList.toggle('hide-empty', !!prefs.cfHideEmpty);
  document.getElementById('btnCfAdd').hidden = !admin;
  document.getElementById('cfEmpty').hidden = defs.length > 0;
  document.getElementById('cfAddRow').hidden = true;
  document.getElementById('inputCfType').innerHTML = Object.keys(CF_ICONS)
    .map(x => `<option value="${x}">${CF_ICONS[x]} ${escapeHtml(t('ftype.' + x))}</option>`).join('');
  syncCfTypeOptions();
  document.getElementById('customFieldsGrid').innerHTML = defs.map(f => {
    const v = cfEmpty(values[f.id]) ? '' : values[f.id];
    const attrs = `id="cf-${escapeHtml(f.id)}" data-cf="${escapeHtml(f.id)}"`;
    let control;
    if (f.type === 'checkbox') {
      control = `<input type="checkbox" ${attrs}${v ? ' checked' : ''}>`;
    } else if (f.type === 'select') {
      // Une valeur retirée de la liste depuis reste affichée, pour ne pas la perdre à l'enregistrement.
      const options = v && f.options.indexOf(v) < 0 ? f.options.concat([v]) : f.options;
      control = `<select ${attrs}><option value=""></option>${options.map(o => `<option value="${escapeHtml(o)}"${o === v ? ' selected' : ''}>${escapeHtml(o)}</option>`).join('')}</select>`;
    } else {
      const type = f.type === 'number' ? 'number" step="any' : f.type === 'date' ? 'date' : 'text';
      control = `<input type="${type}" ${attrs} value="${escapeHtml(String(v))}">`;
    }
    const empty = v === '' && f.id !== keep;
    const off = cfActive && !cfActive.has(f.id);
    return `<div class="cf-row${empty ? ' is-empty' : ''}${off ? ' is-off' : ''}" data-row="${escapeHtml(f.id)}"><label for="cf-${escapeHtml(f.id)}" title="${escapeHtml(t('ftype.' + f.type))}">`
      + `<span class="cf-icon">${CF_ICONS[f.type] || ''}</span>${escapeHtml(f.name)}</label>${control}`
      + (canEdit() ? `<button type="button" class="cf-off" data-off="${escapeHtml(f.id)}" title="${escapeHtml(t('cf.off'))}" aria-label="×">×</button>` : '') + '</div>';
  }).join('');
  document.querySelectorAll('#customFieldsGrid .cf-off').forEach(b => b.addEventListener('click', () => setFieldActive(b.dataset.off, false)));
  syncCustomFieldsHead();
}

/** Compteur « remplis/total » et libellé du bouton des vides. */
function syncCustomFieldsHead() {
  const defs = (board && board.fields) || [];
  const typed = readCustomFields() || {};
  const shown = defs.filter(f => !cfActive || cfActive.has(f.id));
  const filled = shown.filter(f => !cfEmpty(typed[f.id])).length;
  document.getElementById('cfCount').textContent = shown.length ? `${filled}/${shown.length}` : '';
  // Champs retirés de cette carte : une liste pour en remettre un.
  const pick = document.getElementById('inputCfShow');
  const hiddenDefs = defs.filter(f => cfActive && !cfActive.has(f.id));
  pick.hidden = !hiddenDefs.length || !canEdit();
  pick.innerHTML = `<option value="">${escapeHtml(t('cf.showFieldPick'))}</option>` +
    hiddenDefs.map(f => `<option value="${escapeHtml(f.id)}">${escapeHtml(f.name)}</option>`).join('');
  const btn = document.getElementById('btnCfHideEmpty');
  const hidden = document.querySelectorAll('#customFieldsGrid .cf-row.is-empty').length;
  btn.hidden = !defs.length;
  btn.textContent = prefs.cfHideEmpty ? t('cf.showEmpty', { count: hidden }) : t('cf.hideEmpty');
}

/** Affiche ou retire un champ de la carte ouverte ; un champ retiré perd sa valeur. */
function setFieldActive(id, on) {
  const defs = (board && board.fields) || [];
  if (!cfActive) cfActive = new Set(defs.map(f => f.id));
  const row = document.querySelector(`#customFieldsGrid .cf-row[data-row="${CSS.escape(id)}"]`);
  if (!row) return;
  if (on) {
    cfActive.add(id);
    row.classList.remove('is-off', 'is-empty');
    const el = row.querySelector('[data-cf]');
    if (el) el.focus();
  } else {
    cfActive.delete(id);
    const el = row.querySelector('[data-cf]');
    if (el) { if (el.type === 'checkbox') el.checked = false; else el.value = ''; }
    row.classList.add('is-off');
  }
  syncCustomFieldsHead();
}

/** Ce que la carte enregistre : [] = tous les champs (un nouveau champ du projet y apparaîtra). */
function readActiveFields() {
  const defs = (board && board.fields) || [];
  if (!cfActive || defs.every(f => cfActive.has(f.id))) return [];
  return defs.filter(f => cfActive.has(f.id)).map(f => f.id);
}

function toggleCfHideEmpty(e) {
  e.preventDefault();
  prefs.cfHideEmpty = !prefs.cfHideEmpty;
  savePrefs();
  // Les lignes vidées depuis l'ouverture de la fiche rejoignent les vides au prochain basculement.
  const typed = readCustomFields() || {};
  document.querySelectorAll('#customFieldsGrid .cf-row').forEach(row => {
    const el = row.querySelector('[data-cf]');
    row.classList.toggle('is-empty', cfEmpty(el.type === 'checkbox' ? el.checked : typed[el.dataset.cf]));
  });
  document.getElementById('customFieldsBox').classList.toggle('hide-empty', prefs.cfHideEmpty);
  syncCustomFieldsHead();
}

function toggleCfAddRow(e) {
  e.preventDefault();
  const box = document.getElementById('customFieldsBox');
  const row = document.getElementById('cfAddRow');
  box.open = true;
  row.hidden = !row.hidden;
  if (!row.hidden) document.getElementById('inputCfName').focus();
}

function syncCfTypeOptions() {
  document.getElementById('inputCfOptions').hidden = document.getElementById('inputCfType').value !== 'select';
}

/** Crée le champ dans le projet (admins, revérifié côté serveur) et le montre aussitôt dans la fiche. */
function createCustomField() {
  const name = document.getElementById('inputCfName').value.trim();
  const type = document.getElementById('inputCfType').value;
  const options = document.getElementById('inputCfOptions').value;
  const btn = document.getElementById('btnCfCreate');
  const before = new Set(((board && board.fields) || []).map(f => f.id));
  setBusy(btn, true);
  run('saveField', board.project.code, { name, type, options }).then(fields => {
    setBusy(btn, false);
    const typed = readCustomFields() || {};
    board.fields = fields;
    const added = fields.find(f => !before.has(f.id));
    ['inputCfName', 'inputCfOptions'].forEach(id => { document.getElementById(id).value = ''; });
    renderCustomFields({ fields: Object.assign({}, cfValues, typed) }, added ? added.id : '');
    showToast(t('cf.created', { name }));
    if (added) document.getElementById('cf-' + added.id).focus();
  }, err => { setBusy(btn, false); failure(err); });
}

/** Valeurs saisies des champs personnalisés, ou null si le projet n'en a pas. */
function readCustomFields() {
  const out = {};
  document.querySelectorAll('#customFieldsGrid [data-cf]').forEach(el => { out[el.dataset.cf] = el.type === 'checkbox' ? el.checked : el.value; });
  return Object.keys(out).length ? out : null;
}

function renderBreadcrumb(task) {
  const box = document.getElementById('taskBreadcrumb');
  const chain = task.id ? ancestorsOf(task) : (task.parentId && tree.byId.get(task.parentId) ? ancestorsOf(tree.byId.get(task.parentId)).concat([tree.byId.get(task.parentId)]) : []);
  box.innerHTML = [`<span>${escapeHtml(board.project.name || board.project.code)}</span>`]
    .concat(chain.map(a => `<a href="#" data-id="${escapeHtml(a.id)}">${escapeHtml(a.title)}</a>`)).join(' › ');
  box.querySelectorAll('a').forEach(a => a.addEventListener('click', e => { e.preventDefault(); openTask(a.dataset.id); }));
}

function showSource(task) {
  const link = document.getElementById('taskSourceLink');
  const url = safeUrl(task && task.sourceUrl);
  link.hidden = !(task && (url || task.source));
  if (link.hidden) return;
  link.href = url || '#';
  link.textContent = '🔗 ' + t('source.link') + ' · ' + sourceText(task);
  link.title = task.tasksAccount ? t('source.account', { email: task.tasksAccount }) : '';
}

/** Parents possibles : pas soi-même ni sa branche, et la branche déplacée tient dans board.maxDepth niveaux. */
function fillParentSelect(task) {
  const select = document.getElementById('inputParent');
  const branch = task.id ? heightOf(task.id) : 1;
  const excluded = new Set(task.id ? [task.id].concat(descendantsOf(task.id).map(d => d.id)) : []);
  const options = [];
  const walk = (list, depth) => list.slice().sort(byOrder).forEach(x => {
    if (excluded.has(x.id)) return;
    if (depth + branch <= board.maxDepth) options.push(`<option value="${escapeHtml(x.id)}">${'  '.repeat(depth - 1).replace(/ /g, ' ')}${depth > 1 ? '└ ' : ''}${escapeHtml(x.title)}</option>`);
    walk(kids(x.id), depth + 1);
  });
  walk(tree.roots, 1);
  select.innerHTML = `<option value="">${escapeHtml(t('task.root'))}</option>` + options.join('');
  select.value = task.parentId && tree.byId.has(task.parentId) ? task.parentId : '';
}

function renderPlanningBox() {
  const on = document.getElementById('inputInPlanning').checked;
  document.getElementById('planningFields').hidden = !on;
  document.getElementById('inputMilestone').closest('.chip-check').hidden = !on;
  document.getElementById('inputLocked').closest('.chip-check').hidden = !on;
  const hint = document.getElementById('rollupHint');
  const id = document.getElementById('editTaskId').value;
  const planned = id ? kids(id).filter(k => k.inPlanning) : [];
  const r = id && board.rollups[id];
  const fromChildren = on && planned.length > 0;
  ['inputStart', 'inputDuration', 'inputEnd', 'inputProgress'].forEach(x => { document.getElementById(x).disabled = fromChildren || !canEdit(); });
  if (isMilestoneForm()) {
    document.getElementById('inputDuration').disabled = true;
    document.getElementById('inputEnd').disabled = true;
    document.getElementById('inputDuration').value = '0';
  }
  const lines = [];
  if (fromChildren && r) lines.push(t('planning.rollup', { start: formatDate(r.start) || '…', end: formatDate(r.end) || '…', progress: r.progress || 0 }));
  if (r && r.openOutside) lines.push(t('planning.rollupOutside', { n: r.openOutside }));
  hint.textContent = lines.join(' ');
  hint.hidden = !lines.length;
  renderDates();
  syncSections();
}

// --- Sections de la fiche : une section vide est repliée en action « Ajouter… » ---
// Une section montrée le reste jusqu'à la fermeture de la fiche, même vidée entre-temps.
const revealed = { recurrence: false, deps: false, fields: false, links: false, subtasks: false };

function resetSections() {
  Object.keys(revealed).forEach(k => { revealed[k] = false; });
  document.getElementById('parentRow').hidden = true;
}

function syncSections() {
  const id = document.getElementById('editTaskId').value;
  const ro = !canEdit();
  const on = document.getElementById('inputInPlanning').checked;
  const task = id ? tree.byId.get(id) : null;
  const defs = (board && board.fields) || [];
  const fieldsAllowed = defs.length > 0 || (canManageProject() && !ro);
  if (defs.some(f => !cfEmpty(cfValues[f.id])) || cfActive) revealed.fields = true;
  if (document.getElementById('depsTotal').textContent) revealed.deps = true;
  if (formLinks.length) revealed.links = true;
  if (id && kids(id).length) revealed.subtasks = true;
  if (document.getElementById('inputRecurrence').value) revealed.recurrence = true;
  const show = (elId, visible) => { document.getElementById(elId).hidden = !visible; return visible; };
  const fields = show('customFieldsBox', fieldsAllowed && revealed.fields);
  const deps = show('depsBox', on && revealed.deps);
  const links = show('linksBox', revealed.links);
  const subtasks = show('subtasksBox', revealed.subtasks);
  const repeatAllowed = !document.getElementById('recurrenceGroup').hidden;
  const recurrence = show('recurrenceSection', repeatAllowed && revealed.recurrence);
  const actions = [
    show('actFields', !ro && fieldsAllowed && !fields),
    show('actSubtask', !ro && !subtasks && !!task && depthOf(task) < board.maxDepth),
    show('actDeps', !ro && on && !!id && !deps),
    show('actLink', !ro && !links),
    show('actRepeat', !ro && repeatAllowed && !recurrence)
  ];
  document.getElementById('addActions').hidden = !actions.some(Boolean);
  document.getElementById('btnMoveTask').hidden = ro;
}

/** Ouvre une section repliée et y place le curseur. */
function revealSection(kind) {
  revealed[kind] = true;
  syncSections();
  if (kind === 'fields') {
    const box = document.getElementById('customFieldsBox');
    box.open = true;
    if (!((board && board.fields) || []).length) toggleCfAddRow();
    box.scrollIntoView({ block: 'nearest' });
  } else if (kind === 'subtasks') {
    document.getElementById('inputNewSubtask').focus();
  } else if (kind === 'deps') {
    const box = document.getElementById('depsBox');
    box.open = true;
    box.scrollIntoView({ block: 'nearest' });
  } else if (kind === 'links') {
    showLinkAddForm();
  } else if (kind === 'recurrence') {
    const select = document.getElementById('inputRecurrence');
    select.scrollIntoView({ block: 'center' });
    select.focus();
  }
}

// --- Tâches précédentes (onglet « Prédécesseurs » de MS Project, D-031) ---
// La fiche garde sa liste en cours d'édition ; elle part avec l'enregistrement,
// le serveur refuse boucle et lien parent / sous-tâche et recale le planning.

let formDeps = [];
let formSuccs = []; // { id: tâche suivante, type, lag, removed } : le lien est stocké sur la suivante
let depChoices = new Map(); // texte proposé dans la liste -> id de tâche
let succChoices = new Map();
let editingLinks = new Set(); // liens ouverts en modification ('p' ou 's' + id de l'autre tâche)

function G() { return window.ProjectsGanttMap; }

function depsTokens(task) {
  return ((task && task.dependencies) || []).map(d => G().parseDep(d)).filter(Boolean).map(d => G().formatDep(d));
}

function setFormDeps(task) {
  const seen = new Set();
  formDeps = ((task && task.dependencies) || []).map(d => G().parseDep(d))
    .filter(d => d && d.id !== task.id && !seen.has(d.id) && seen.add(d.id));
  formSuccs = task && task.id ? successorLinks(task.id).map(({ task: x, dep }) => ({ id: x.id, type: dep.type, lag: dep.lag, removed: false })) : [];
  document.getElementById('inputDepSearch').value = '';
  document.getElementById('inputSuccSearch').value = '';
  editingLinks = new Set();
  ['predAddRow', 'succAddRow'].forEach(x => { document.getElementById(x).hidden = true; });
  renderDeps();
}

/** Tâches qui dépendent de `id`, avec le lien tel qu'elles le portent. */
function successorLinks(id) {
  const out = [];
  (board.tasks || []).forEach(x => {
    if (x.id === id) return;
    const dep = depsTokens(x).map(tok => G().parseDep(tok)).find(d => d.id === id);
    if (dep) out.push({ task: x, dep });
  });
  return out;
}

/**
 * Liens vers les suivantes modifiés dans la fiche : la nouvelle liste de
 * dépendances de chaque suivante concernée, à envoyer après la tâche elle-même.
 */
function successorUpdates(selfId) {
  const out = [];
  formSuccs.forEach(f => {
    const x = tree.byId.get(f.id);
    if (!x) return;
    const before = depsTokens(x);
    const mine = G().formatDep({ id: selfId, type: f.type, lag: f.lag });
    const after = before.map(tok => G().parseDep(tok).id !== selfId ? tok : f.removed ? null : mine).filter(Boolean);
    if (!f.removed && !before.some(tok => G().parseDep(tok).id === selfId)) after.push(mine); // successeur ajouté ici
    if (after.join(',') !== before.join(',')) out.push({ id: f.id, dependencies: after });
  });
  return out;
}

function depLabel(task) {
  const parent = parentOf(task);
  return task.title + (parent ? ' — ' + parent.title : '');
}

function linkTypeText(type) {
  return G().translate(currentLang, 'link' + type);
}

/** Le board tel que la fiche le laisserait : liens de la tâche et de ses successeurs en cours d'édition. */
function formBoard(selfId) {
  const succ = new Map(successorUpdates(selfId).map(u => [u.id, u.dependencies]));
  const tasks = (board.tasks || []).map(x => x.id === selfId
    ? Object.assign({}, x, { inPlanning: true, dependencies: formDeps.map(d => G().formatDep(d)) })
    : succ.has(x.id) ? Object.assign({}, x, { dependencies: succ.get(x.id) }) : x);
  return Object.assign({}, board, { tasks });
}

/**
 * Tâches qui peuvent devenir prédécesseurs (`pred`) ou successeurs : même règle
 * que le tracé dans le Gantt (checkLink : au planning, pas de doublon, de boucle
 * ni de lien avec sa tâche parente ou ses sous-tâches).
 */
function depCandidates(selfId, pred) {
  const b = formBoard(selfId);
  return (board.tasks || []).filter(x => x.id !== selfId && x.inPlanning
    && !G().checkLink(b, pred ? x.id : selfId, pred ? selfId : x.id, '0'));
}

/** Texte proposé -> id ; deux tâches de même titre sous le même parent : l'identifiant les distingue. */
function fillChoices(datalistId, list) {
  const choices = new Map();
  list.sort(byOrder).forEach(x => choices.set(choices.has(depLabel(x)) ? depLabel(x) + ' (' + x.id + ')' : depLabel(x), x.id));
  document.getElementById(datalistId).innerHTML = [...choices.keys()].map(k => `<option value="${escapeHtml(k)}"></option>`).join('');
  return choices;
}

function renderDeps() {
  const id = document.getElementById('editTaskId').value;
  const ro = !canEdit();
  const list = document.getElementById('depsList');
  document.getElementById('depsCount').textContent = formDeps.length ? '(' + formDeps.length + ')' : '';
  renderLinkRows(document.getElementById('depsList'), formDeps, 'p', ro, i => { formDeps.splice(i, 1); });

  // « + » : pas pour un lecteur ; une carte pas encore enregistrée n'a pas d'identifiant à lier.
  ['btnAddPred', 'btnAddSucc'].forEach(b => { const btn = document.getElementById(b); btn.hidden = ro; btn.disabled = !id; btn.title = id ? t(b === 'btnAddPred' ? 'deps.addPred' : 'deps.addSucc') : t('deps.saveFirst'); });
  depChoices = fillChoices('depsCandidates', id && !ro ? depCandidates(id, true) : []);
  succChoices = fillChoices('succCandidates', id && !ro ? depCandidates(id, false) : []);

  // Liens posés sur une tâche parente : ils s'appliquent aussi à celle-ci (Gantt, graphe),
  // mais se retirent depuis la fiche du parent ; on les montre pour qu'on sache où aller.
  const task = id ? tree.byId.get(id) : null;
  const inherited = [];
  (task ? ancestorsOf(task) : []).forEach(a => depsTokens(a).forEach(tok => inherited.push({ via: a, dep: G().parseDep(tok) })));
  document.getElementById('depsCount').textContent = formDeps.length + inherited.length ? '(' + (formDeps.length + inherited.length) + ')' : '';
  document.getElementById('inheritedBox').hidden = !inherited.length;
  const inheritedList = document.getElementById('inheritedList');
  inheritedList.innerHTML = inherited.map(({ via, dep }) => {
    const pred = tree.byId.get(dep.id);
    const lag = dep.lag ? ' ' + t('deps.lagShort', { n: (dep.lag > 0 ? '+' : '') + dep.lag }) : '';
    return `<li><span>${escapeHtml(pred ? pred.title : dep.id)} · <span class="dep-kind">${escapeHtml(linkTypeText(dep.type) + lag)}</span></span>`
      + `<a href="#" data-id="${escapeHtml(via.id)}" class="dep-kind">${escapeHtml(t('deps.via', { title: via.title }))}</a></li>`;
  }).join('');
  inheritedList.querySelectorAll('a').forEach(a => a.addEventListener('click', e => { e.preventDefault(); openTask(a.dataset.id); }));

  // Tâches suivantes : le lien est porté par la suivante ; il part avec l'enregistrement de cette fiche.
  const shown = formSuccs.filter(f => !f.removed);
  document.getElementById('succCount').textContent = shown.length ? '(' + shown.length + ')' : '';
  const total = formDeps.length + inherited.length + shown.length;
  document.getElementById('depsTotal').textContent = total ? '(' + total + ')' : '';
  renderLinkRows(document.getElementById('succList'), formSuccs, 's', ro, i => { formSuccs[i].removed = true; });
}

/**
 * Une ligne par lien : la tâche, son type et son décalage en clair, ✎ pour
 * les modifier sur place, 🗑 pour retirer ce lien seul. `kind` ('p'|'s')
 * distingue prédécesseurs et successeurs dans `editingLinks`.
 */
function renderLinkRows(list, links, kind, ro, remove) {
  const typeOptions = G().LINK_TYPES.map(k => `<option value="${k}">${escapeHtml(linkTypeText(k))}</option>`).join('');
  list.innerHTML = links.map((d, i) => {
    if (d.removed) return '';
    const task = tree.byId.get(d.id);
    const name = task ? `<a href="#" data-id="${escapeHtml(d.id)}" title="${escapeHtml(depLabel(task))}">${escapeHtml(task.title)}</a>`
      : `<span class="dep-missing">${escapeHtml(d.id)} · ${escapeHtml(t('deps.missing'))}</span>`;
    const editing = !ro && editingLinks.has(kind + d.id);
    const lag = d.lag ? ' ' + t('deps.lagShort', { n: (d.lag > 0 ? '+' : '') + d.lag }) : '';
    const detail = editing
      ? `<span class="dep-edit"><select data-dep-type>${typeOptions}</select><input type="number" step="1" data-dep-lag value="${d.lag}" title="${escapeHtml(t('deps.lag'))}"></span>`
      : `<span class="dep-kind">${escapeHtml(linkTypeText(d.type) + lag)}</span>`;
    const actions = ro ? '' : `<span class="dep-actions">`
      + `<button type="button" class="dep-icon${editing ? ' active' : ''}" data-dep-edit title="${escapeHtml(t(editing ? 'deps.editDone' : 'deps.edit'))}">${editing ? '✓' : '✎'}</button>`
      + `<button type="button" class="dep-icon dep-remove" data-dep-remove title="${escapeHtml(t('deps.remove'))}">🗑</button></span>`;
    return `<li data-i="${i}">${name}${detail}${actions}</li>`;
  }).join('');
  list.querySelectorAll('li').forEach(li => {
    const i = Number(li.dataset.i);
    const d = links[i];
    const select = li.querySelector('select');
    if (select) {
      select.value = d.type;
      select.addEventListener('change', () => { d.type = select.value; });
      const lag = li.querySelector('input');
      lag.addEventListener('change', () => { d.lag = Math.round(Number(lag.value)) || 0; lag.value = d.lag; });
    }
    const edit = li.querySelector('[data-dep-edit]');
    if (edit) edit.addEventListener('click', () => {
      if (!editingLinks.delete(kind + d.id)) editingLinks.add(kind + d.id);
      renderDeps();
    });
    const rm = li.querySelector('[data-dep-remove]');
    if (rm) rm.addEventListener('click', () => { editingLinks.delete(kind + d.id); remove(i); renderDeps(); });
    const a = li.querySelector('a');
    if (a) a.addEventListener('click', e => { e.preventDefault(); openTask(a.dataset.id); });
  });
}

/** Choix dans une liste proposée : lien du type choisi, sans décalage, vers un prédécesseur ou un successeur. */
function addLinkFromSearch(pred) {
  const search = document.getElementById(pred ? 'inputDepSearch' : 'inputSuccSearch');
  const choices = pred ? depChoices : succChoices;
  const text = search.value.trim();
  if (!text) return;
  let id = choices.get(text);
  if (!id) {
    // Saisie libre : le seul titre qui contient le texte tapé.
    const low = text.toLowerCase();
    const hits = [...choices.entries()].filter(([k]) => k.toLowerCase().indexOf(low) >= 0);
    if (hits.length === 1) id = hits[0][1];
    else { if (!hits.length) showToast(t('deps.noMatch'), true); return; }
  }
  const type = document.getElementById(pred ? 'inputPredType' : 'inputSuccType').value || 'FS';
  if (pred) formDeps.push({ id, type, lag: 0 });
  else {
    const old = formSuccs.find(f => f.id === id); // retiré puis repris : on le ranime
    if (old) Object.assign(old, { removed: false, type, lag: 0 });
    else formSuccs.push({ id, type, lag: 0, removed: false });
  }
  search.value = '';
  renderDeps();
  search.focus();
}

function wireDeps() {
  [['btnAddPred', 'predAddRow', 'inputPredType', 'inputDepSearch'], ['btnAddSucc', 'succAddRow', 'inputSuccType', 'inputSuccSearch']]
    .forEach(([b, row, type, search]) => {
      document.getElementById(b).addEventListener('click', () => {
        const r = document.getElementById(row);
        const select = document.getElementById(type);
        if (!select.options.length) select.innerHTML = G().LINK_TYPES.map(k => `<option value="${k}">${escapeHtml(linkTypeText(k))}</option>`).join('');
        if (r.hidden) select.value = 'FS';
        r.hidden = false;
        document.getElementById(search).focus();
      });
    });
  [['inputDepSearch', true], ['inputSuccSearch', false]].forEach(([sid, pred]) => {
    const search = document.getElementById(sid);
    // Un clic dans la liste proposée remplit le champ d'une valeur exacte : on l'ajoute tout de suite.
    search.addEventListener('input', () => { if ((pred ? depChoices : succChoices).has(search.value)) addLinkFromSearch(pred); });
    search.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addLinkFromSearch(pred); } });
  });
}

function renderSubtasks() {
  const id = document.getElementById('editTaskId').value;
  const list = document.getElementById('subtasksList');
  const input = document.getElementById('inputNewSubtask');
  const subs = id ? kids(id).slice().sort(byOrder) : [];
  const task = id ? tree.byId.get(id) : null;
  const full = task && depthOf(task) >= board.maxDepth;
  document.getElementById('subtasksCount').textContent = subs.length ? `(${subs.filter(isDone).length}/${subs.length})` : '';
  list.innerHTML = subs.map(s => `<li class="${isDone(s) ? 'done' : ''}">
      <input type="checkbox" data-id="${escapeHtml(s.id)}"${isDone(s) ? ' checked' : ''}${canEdit() ? '' : ' disabled'}>
      <a href="#" data-id="${escapeHtml(s.id)}">${escapeHtml(s.title)}</a>
      ${kids(s.id).length ? `<span class="sub-count">☐ ${kids(s.id).filter(isDone).length}/${kids(s.id).length}</span>` : ''}
      ${s.inPlanning ? `<span class="sub-count" title="${escapeHtml(t('task.inPlanning'))}">▤</span>` : ''}
      <span class="card-members">${ownerAvatars(s)}</span>
    </li>`).join('');
  list.querySelectorAll('input[type=checkbox]').forEach(cb => cb.addEventListener('change', () => {
    changeState(cb.dataset.id, cb.checked ? 'Done' : 'Not started');
    setTimeout(renderSubtasks, 0);
  }));
  list.querySelectorAll('a').forEach(a => a.addEventListener('click', e => { e.preventDefault(); openTask(a.dataset.id); }));
  input.hidden = !canEdit();
  input.disabled = !id || full;
  input.placeholder = !id ? t('subtasks.saveFirst') : full ? t('subtasks.maxDepth', { n: board.maxDepth }) : t('subtasks.addPlaceholder');
}

function addSubtask() {
  const input = document.getElementById('inputNewSubtask');
  const parentId = document.getElementById('editTaskId').value;
  const title = input.value.trim();
  if (!title || !parentId) return;
  input.value = '';
  input.disabled = true;
  run('createTask', currentCode, { title, parentId, origin: 'kanban' }, space()).then(task => {
    patchLocal(task);
    input.disabled = false;
    input.focus();
    renderSubtasks();
    render();
    refreshRollups();
    loadActivity(parentId, true);
  }, err => { input.disabled = false; input.value = title; failure(err); });
}

function closeTask() {
  closeDatePop();
  document.getElementById('taskModal').classList.remove('active');
  currentTask = null;
}

/** Ce que le formulaire envoie (hors parent et « au planning », traités à part). */
function readTaskForm() {
  const input = {
    title: document.getElementById('inputTitle').value.trim(),
    state: document.getElementById('inputState').value,
    priority: document.getElementById('inputPriority').value,
    due: document.getElementById('inputDue').value,
    owners: selectedOwners(),
    tags: pickers.inputTags.selected.slice(),
    type: pickers.inputType.selected.join(', '),
    description: document.getElementById('inputDescription').value,
    links: formLinks.slice(),
    milestone: document.getElementById('inputMilestone').checked,
    locked: document.getElementById('inputLocked').checked
  };
  if (!document.getElementById('inputStart').disabled) {
    input.start = document.getElementById('inputStart').value;
    input.end = document.getElementById('inputEnd').value;
    input.progress = Number(document.getElementById('inputProgress').value || 0);
    // Durée seule, sans début : le serveur date la tâche (lendemain de ses prédécesseurs, sinon aujourd'hui).
    const days = Math.round(Number(document.getElementById('inputDuration').value));
    // Jalon : fin = début ; sans début, le serveur le date (fin de ses prédécesseurs, sinon aujourd'hui).
    if (input.milestone && document.getElementById('inputInPlanning').checked) input.end = input.start;
    else if (!input.start && days >= 1) { input.duration = days; input.end = ''; }
    // Au planning, la fin tient lieu d'échéance (le champ Échéance est masqué).
    if (document.getElementById('inputInPlanning').checked && input.end) input.due = input.end;
  }
  const fields = readCustomFields();
  if (fields) input.fields = fields;
  const active = readActiveFields();
  if (active.join(',') !== ((currentTask && currentTask.activeFields) || []).join(',')) input.activeFields = active;
  // Liens envoyés seulement s'ils ont changé : un enregistrement sans retouche ne recale rien.
  const deps = formDeps.map(d => G().formatDep(d));
  if (currentTask && deps.join(',') !== depsTokens(currentTask).join(',')) input.dependencies = deps;
  const rule = readRecurrence();
  if (rule) input.recurrence = rule;
  else if (currentTask && currentTask.series) input.recurrence = null;
  return input;
}

// --- Récurrence : une série et ses occurrences en sous-tâches, comme dans MS Project (D-033) ---

function fillRecurrence(task) {
  const select = document.getElementById('inputRecurrence');
  select.innerHTML = `<option value="">${escapeHtml(t('recurrence.none'))}</option>` +
    RECURRENCE_PATTERNS.map(p => `<option value="${p}">${escapeHtml(t('recurrence.' + p))}</option>`).join('');
  const rule = task.series || null;
  select.value = rule ? rule.pattern : '';
  const today = (board && board.today) || '';
  const start = (rule && rule.start) || task.due || task.start || today;
  document.getElementById('inputRecurrenceEvery').value = rule ? rule.every : 1;
  document.getElementById('inputRecurrenceStart').value = start;
  document.getElementById('inputRecurrenceDuration').value = rule ? rule.duration : 1;
  document.getElementById('inputRecurrenceCount').value = rule && rule.count ? rule.count : 10;
  document.getElementById('inputRecurrenceUntil').value = rule ? rule.until : '';
  document.getElementById(rule && rule.until ? 'recurrenceEndUntil' : 'recurrenceEndCount').checked = true;
  const names = t('recurrence.days').split(',');
  const ticked = rule && rule.days && rule.days.length ? rule.days : [weekdayOf(start)];
  document.getElementById('recurrenceDays').innerHTML = names.map((n, i) =>
    `<label><input type="checkbox" value="${i + 1}"${ticked.indexOf(i + 1) >= 0 ? ' checked' : ''}> ${escapeHtml(n)}</label>`).join('');
  // Une occurrence ne se répète pas elle-même ; une tâche au dernier niveau ne peut pas porter d'occurrences.
  const parent = task.parentId ? tree.byId.get(task.parentId) : null;
  const depth = task.id ? depthOf(task) : (parent ? depthOf(parent) + 1 : 1);
  // Un modèle n'est pas récurrent : sa copie ne reprendrait pas la règle.
  document.getElementById('recurrenceGroup').hidden = templateSpace || !!task.occurrence || (!rule && depth >= board.maxDepth);
  const note = document.getElementById('recurrenceNote');
  const series = task.occurrence ? tree.byId.get(task.occurrence.series) : null;
  note.textContent = task.occurrence
    ? t('recurrence.occurrenceOf', { n: task.occurrence.n, title: series ? series.title : '' })
    : !rule && task.frequency && task.frequency !== 'One-off' ? t('recurrence.legacy', { frequency: task.frequency }) : '';
  note.hidden = !note.textContent;
  renderRecurrenceBox();
}

function weekdayOf(iso) {
  const d = /^\d{4}-\d{2}-\d{2}$/.test(iso || '') ? new Date(iso + 'T00:00:00Z') : new Date();
  return ((d.getUTCDay() + 6) % 7) + 1;
}

function renderRecurrenceBox() {
  const pattern = document.getElementById('inputRecurrence').value;
  const shown = !!pattern && !document.getElementById('recurrenceGroup').hidden;
  document.getElementById('recurrenceBox').hidden = !shown;
  if (!shown) return;
  document.getElementById('recurrenceEveryLabel').textContent = t('recurrence.every' + pattern);
  document.getElementById('recurrenceDays').hidden = pattern !== 'Weekly';
  const byCount = document.getElementById('recurrenceEndCount').checked;
  document.getElementById('inputRecurrenceCount').disabled = !byCount || !canEdit();
  document.getElementById('inputRecurrenceUntil').disabled = byCount || !canEdit();
}

/** La règle saisie, ou null sans récurrence ; le serveur la vérifie (fin obligatoire, 100 occurrences au plus). */
function readRecurrence() {
  const pattern = document.getElementById('inputRecurrence').value;
  if (!pattern || document.getElementById('recurrenceGroup').hidden) return null;
  const byCount = document.getElementById('recurrenceEndCount').checked;
  return {
    pattern,
    every: Math.max(1, Math.round(Number(document.getElementById('inputRecurrenceEvery').value)) || 1),
    days: pattern === 'Weekly'
      ? [...document.querySelectorAll('#recurrenceDays input:checked')].map(cb => Number(cb.value))
      : [],
    start: document.getElementById('inputRecurrenceStart').value,
    count: byCount ? Math.round(Number(document.getElementById('inputRecurrenceCount').value)) || 0 : 0,
    until: byCount ? '' : document.getElementById('inputRecurrenceUntil').value,
    duration: Math.max(1, Math.round(Number(document.getElementById('inputRecurrenceDuration').value)) || 1)
  };
}

function wireRecurrence() {
  ['inputRecurrence', 'recurrenceEndCount', 'recurrenceEndUntil'].forEach(id =>
    document.getElementById(id).addEventListener('change', renderRecurrenceBox));
}

// --- Début + durée ou début + fin : les deux restent d'accord (jours travaillés du projet, bornes comprises, D-032) ---

function workCalendar() {
  const G = window.ProjectsGanttMap;
  return G.workCalendar(board && board.project && board.project.workingDays);
}

/** Fin d'une tâche de `days` jours travaillés commençant à `iso`. */
function endAfterDays(iso, days) {
  const cal = workCalendar();
  const s = cal.startIdx(iso);
  return s === null ? '' : cal.fromIdx(s + days - 1);
}

function daysBetween(start, end) {
  const cal = workCalendar();
  const a = cal.startIdx(start);
  const b = cal.endIdx(end);
  return a === null || b === null || end < start ? 0 : Math.max(1, b - a + 1);
}

function isMilestoneForm() {
  return document.getElementById('inputInPlanning').checked && document.getElementById('inputMilestone').checked;
}

/** Jalon : la fin suit le début, durée 0. */
function syncMilestone() {
  if (!isMilestoneForm()) { syncDuration(); return; }
  document.getElementById('inputEnd').value = document.getElementById('inputStart').value;
  document.getElementById('inputDuration').value = '0';
}

/** Durée affichée d'après Début / Fin. */
function syncDuration() {
  if (isMilestoneForm()) { syncMilestone(); return; }
  const days = daysBetween(document.getElementById('inputStart').value, document.getElementById('inputEnd').value);
  document.getElementById('inputDuration').value = days || '';
}

/** Fin recalculée d'après Début + Durée. */
function syncEndFromDuration() {
  const start = document.getElementById('inputStart').value;
  const days = Math.round(Number(document.getElementById('inputDuration').value));
  if (start && days >= 1) document.getElementById('inputEnd').value = endAfterDays(start, days);
}

function wireDuration() {
  // Début changé : la durée saisie est gardée, la fin suit ; sans durée, on la déduit de la fin.
  document.getElementById('inputStart').addEventListener('change', () => {
    if (isMilestoneForm()) syncMilestone();
    else if (Number(document.getElementById('inputDuration').value) >= 1) syncEndFromDuration();
    else syncDuration();
  });
  document.getElementById('inputDuration').addEventListener('input', () => { syncEndFromDuration(); renderDates(); });
  document.getElementById('inputEnd').addEventListener('change', syncDuration);
}

// --- Dates : une seule ligne Début → Échéance, choisie dans un calendrier ---
// Hors planning, l'échéance est la colonne `due` ; au planning, c'est la fin (le serveur recopie due = fin).
// Les champs cachés inputStart / inputEnd / inputDue restent la source de ce que la fiche enregistre.

function addDaysIso(iso, n) {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** `iso` s'il est travaillé, sinon le jour travaillé le plus proche dans le sens `step` (+1 ou -1). */
function workingFrom(iso, step, cal) {
  let d = iso;
  for (let i = 0; i < 14 && !cal.isWorking(d); i++) d = addDaysIso(d, step);
  return d;
}

/** Raccourcis du calendrier, d'après aujourd'hui et les jours travaillés du projet. */
function dateShortcuts(today, cal) {
  const monday = addDaysIso(today, -((new Date(today + 'T00:00:00Z').getUTCDay() + 6) % 7));
  const nextMonday = addDaysIso(monday, 7);
  const notBefore = iso => (iso < today ? today : iso);
  const monthEnd = new Date(Date.UTC(+today.slice(0, 4), +today.slice(5, 7), 0)).toISOString().slice(0, 10);
  return [
    { key: 'today', end: today },
    { key: 'tomorrow', end: workingFrom(addDaysIso(today, 1), 1, cal) },
    { key: 'endOfWeek', end: notBefore(workingFrom(addDaysIso(monday, 6), -1, cal)) },
    { key: 'nextWeek', start: workingFrom(nextMonday, 1, cal), end: workingFrom(addDaysIso(nextMonday, 6), -1, cal) },
    { key: 'twoWeeks', end: workingFrom(addDaysIso(today, 14), 1, cal) },
    { key: 'endOfMonth', end: notBefore(workingFrom(monthEnd, -1, cal)) }
  ];
}

const datePick = { focus: 'end', month: '' };

function inPlanningForm() {
  return document.getElementById('inputInPlanning').checked;
}

function todayIso() {
  return (board && board.today) || new Date().toISOString().slice(0, 10);
}

/** La plage affichée : le début, et la fin au planning ou l'échéance hors planning. */
function formRange() {
  return {
    start: document.getElementById('inputStart').value,
    end: document.getElementById(inPlanningForm() ? 'inputEnd' : 'inputDue').value
  };
}

/** Écrit la plage choisie : début, échéance, et la fin pour une carte au planning. */
function setFormRange(start, end) {
  const s = document.getElementById('inputStart');
  const e = document.getElementById('inputEnd');
  if (!s.disabled) s.value = start || '';
  document.getElementById('inputDue').value = end || '';
  if (inPlanningForm()) {
    if (isMilestoneForm()) syncMilestone();
    else {
      if (!e.disabled) e.value = end || '';
      syncDuration();
    }
  }
  renderDates();
}

/** Nouvelle échéance ; au planning sans début, la durée saisie est gardée (le début recule). */
function pickDeadline(end) {
  if (isMilestoneForm()) { setFormRange(end, end); return; }
  let start = formRange().start;
  if (start && start > end) start = end;
  if (!start && end && inPlanningForm()) {
    const days = Math.round(Number(document.getElementById('inputDuration').value)) || 1;
    const cal = workCalendar();
    const last = cal.endIdx(end);
    start = last === null ? end : cal.fromIdx(last - days + 1);
  }
  setFormRange(start, end);
}

function pickDay(iso) {
  const { start, end } = formRange();
  if (isMilestoneForm()) setFormRange(iso, iso);
  else if (datePick.focus === 'start') {
    setFormRange(iso, end && end < iso ? '' : end);
    datePick.focus = 'end';
  } else if (start && iso < start) setFormRange(iso, iso);
  else pickDeadline(iso);
  renderDatePop();
}

function dateLocale() {
  return currentLang === 'fr' ? 'fr-FR' : 'en-US';
}

function isoToLocal(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
}

/** « 3 nov. », avec l'année quand ce n'est pas celle d'aujourd'hui. */
function shortDate(iso) {
  const d = isoToLocal(iso);
  if (!d) return iso || '';
  const opts = { day: 'numeric', month: 'short' };
  if (iso.slice(0, 4) !== todayIso().slice(0, 4)) opts.year = 'numeric';
  return d.toLocaleDateString(dateLocale(), opts);
}

/** Le bouton de la ligne Dates : « Début → Échéance · N j », ou ◆ et la date d'un jalon. */
function renderDates() {
  const btn = document.getElementById('btnDates');
  const { start, end } = formRange();
  const part = (iso, empty) => `<span class="${iso ? 'dr-date' : 'dr-empty'}">${escapeHtml(iso ? shortDate(iso) : t(empty))}</span>`;
  if (isMilestoneForm()) {
    btn.innerHTML = `<span class="dr-milestone">◆</span> ${part(start, 'dates.milestone')}`;
  } else {
    const days = inPlanningForm() ? Math.round(Number(document.getElementById('inputDuration').value)) || 0 : daysBetween(start, end);
    btn.innerHTML = `${part(start, 'form.start')}<span class="dr-arrow">→</span>${part(end, 'form.due')}` +
      (days ? `<span class="dr-days">${escapeHtml(t('dates.days', { n: days }))}</span>` : '');
  }
  btn.disabled = document.getElementById('inputStart').disabled;
  if (btn.disabled) closeDatePop();
  renderDatePop();
}

function renderDatePop() {
  const pop = document.getElementById('datePop');
  if (pop.hidden) return;
  const { start, end } = formRange();
  const planning = inPlanningForm();
  const milestone = isMilestoneForm();
  const dpStart = document.getElementById('dpStart');
  const dpEnd = document.getElementById('dpEnd');
  dpStart.value = start;
  dpEnd.value = milestone ? start : end;
  dpStart.disabled = document.getElementById('inputStart').disabled;
  dpEnd.disabled = milestone || document.getElementById(planning ? 'inputEnd' : 'inputDue').disabled;
  document.getElementById('dpStartField').classList.toggle('active', milestone || datePick.focus === 'start');
  document.getElementById('dpEndField').classList.toggle('active', !milestone && datePick.focus === 'end');
  document.getElementById('dpDurationRow').hidden = !planning || milestone;
  const n = planning ? 0 : daysBetween(start, end);
  document.getElementById('dpDays').textContent = n ? t(n === 1 ? 'dates.dayLong' : 'dates.daysLong', { n }) : '';
  document.getElementById('btnDpRepeat').hidden = document.getElementById('recurrenceGroup').hidden;

  const cal = workCalendar();
  const today = todayIso();
  // Dans la semaine qui vient, le jour suffit (« lun. ») ; au-delà, la date (« 13 nov. »).
  const hint = iso => escapeHtml(iso <= addDaysIso(today, 6)
    ? isoToLocal(iso).toLocaleDateString(dateLocale(), { weekday: 'short' })
    : shortDate(iso));
  document.getElementById('dateShortcuts').innerHTML = dateShortcuts(today, cal).map(sc =>
    `<button type="button" data-start="${sc.start || ''}" data-end="${sc.end}"><span>${escapeHtml(t('dates.' + sc.key))}</span>` +
    `<span class="dp-hint">${hint(sc.start || sc.end)}</span></button>`).join('') +
    `<button type="button" class="dp-clear" data-clear="1"><span>${escapeHtml(t('dates.clear'))}</span></button>`;

  const first = datePick.month + '-01';
  const month = isoToLocal(first);
  document.getElementById('dpMonth').textContent = month.toLocaleDateString(dateLocale(), { month: 'long', year: 'numeric' });
  const gridStart = addDaysIso(first, -(weekdayOf(first) - 1));
  const last = new Date(Date.UTC(month.getFullYear(), month.getMonth() + 1, 0)).getUTCDate();
  const cells = Math.ceil((weekdayOf(first) - 1 + last) / 7) * 7;
  const shownEnd = milestone ? start : end;
  let html = t('recurrence.days').split(',').map(d => `<span class="dp-wd">${escapeHtml(d)}</span>`).join('');
  for (let i = 0; i < cells; i++) {
    const iso = addDaysIso(gridStart, i);
    const cls = ['dp-day'];
    if (iso.slice(0, 7) !== datePick.month) cls.push('other');
    if (!cal.isWorking(iso)) cls.push('off');
    if (iso === today) cls.push('today');
    if (start && shownEnd && iso > start && iso < shownEnd) cls.push('in-range');
    if (iso === start || iso === shownEnd) cls.push('edge');
    html += `<button type="button" class="${cls.join(' ')}" data-day="${iso}">${+iso.slice(8)}</button>`;
  }
  const grid = document.getElementById('dpGrid');
  grid.innerHTML = html;
  grid.classList.toggle('readonly', dpEnd.disabled && dpStart.disabled);
}

function positionDatePop() {
  const pop = document.getElementById('datePop');
  const rect = document.getElementById('btnDates').getBoundingClientRect();
  pop.style.left = Math.max(8, Math.min(rect.left, window.innerWidth - pop.offsetWidth - 8)) + 'px';
  const below = rect.bottom + 4;
  const above = rect.top - pop.offsetHeight - 4;
  pop.style.top = (below + pop.offsetHeight > window.innerHeight - 8 && above > 8 ? above : Math.max(8, below)) + 'px';
}

function openDatePop() {
  const btn = document.getElementById('btnDates');
  if (btn.disabled) return;
  const { start, end } = formRange();
  datePick.focus = inPlanningForm() && !start && !end ? 'start' : 'end';
  datePick.month = (end || start || todayIso()).slice(0, 7);
  document.getElementById('datePop').hidden = false;
  btn.setAttribute('aria-expanded', 'true');
  renderDatePop();
  positionDatePop();
}

function closeDatePop() {
  const pop = document.getElementById('datePop');
  if (pop.hidden) return;
  pop.hidden = true;
  document.getElementById('btnDates').setAttribute('aria-expanded', 'false');
}

function shiftDateMonth(n) {
  const [y, m] = datePick.month.split('-').map(Number);
  datePick.month = new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7);
  renderDatePop();
}

function wireDates() {
  const pop = document.getElementById('datePop');
  // Hors de la fiche : le calendrier passe au-dessus de tout, sans être rogné par le défilement de la fiche.
  document.body.appendChild(pop);
  document.getElementById('btnDates').addEventListener('click', () => {
    if (pop.hidden) openDatePop(); else closeDatePop();
  });
  document.getElementById('dpPrev').addEventListener('click', () => shiftDateMonth(-1));
  document.getElementById('dpNext').addEventListener('click', () => shiftDateMonth(1));
  document.getElementById('dpGrid').addEventListener('click', e => {
    const day = e.target.closest('[data-day]');
    if (day && !document.getElementById('dpGrid').classList.contains('readonly')) pickDay(day.dataset.day);
  });
  document.getElementById('dateShortcuts').addEventListener('click', e => {
    const btn = e.target.closest('button');
    if (!btn) return;
    if (btn.dataset.clear) setFormRange('', '');
    else if (btn.dataset.start && !isMilestoneForm()) setFormRange(btn.dataset.start, btn.dataset.end);
    else pickDeadline(btn.dataset.end);
    datePick.month = (formRange().end || formRange().start || todayIso()).slice(0, 7);
    renderDatePop();
  });
  document.getElementById('dpStartField').addEventListener('focusin', () => { datePick.focus = 'start'; renderDatePop(); });
  document.getElementById('dpEndField').addEventListener('focusin', () => { datePick.focus = 'end'; renderDatePop(); });
  document.getElementById('dpStart').addEventListener('change', e => {
    const start = e.target.value;
    const end = formRange().end;
    if (isMilestoneForm()) setFormRange(start, start);
    else setFormRange(start, end && start && end < start ? '' : end);
    if (start) datePick.month = start.slice(0, 7);
    renderDatePop();
  });
  document.getElementById('dpEnd').addEventListener('change', e => {
    if (e.target.value) { pickDeadline(e.target.value); datePick.month = e.target.value.slice(0, 7); }
    else setFormRange(formRange().start, '');
    renderDatePop();
  });
  document.getElementById('btnDpRepeat').addEventListener('click', () => {
    closeDatePop();
    revealSection('recurrence');
  });
  document.addEventListener('mousedown', e => {
    if (pop.hidden || pop.contains(e.target) || document.getElementById('btnDates').contains(e.target)) return;
    closeDatePop();
  });
  document.addEventListener('scroll', e => { if (!pop.hidden && !pop.contains(e.target)) positionDatePop(); }, true);
  window.addEventListener('resize', closeDatePop);
}

/** Tâches dont « au planning » basculera avec celle-ci (même règle que planningChanges côté serveur). */
function planningCascade(task, value) {
  const others = value ? ancestorsOf(task).filter(a => !a.inPlanning) : descendantsOf(task.id).filter(d => d.inPlanning);
  return others;
}

async function saveTask() {
  if (!canEdit()) return;
  const input = readTaskForm();
  if (!input.title) { showToast(t('placeholder.title'), true); document.getElementById('inputTitle').focus(); return; }
  const parentId = document.getElementById('inputParent').value;
  const inPlanning = document.getElementById('inputInPlanning').checked;
  if (!currentTask) return createFromForm(input, parentId, inPlanning);

  const task = currentTask;
  const id = task.id;
  const code = currentCode;
  const where = space();
  const planningChanged = inPlanning !== !!task.inPlanning;
  if (planningChanged) {
    const others = planningCascade(task, inPlanning);
    if (others.length && !confirm(t(inPlanning ? 'planning.cascadeOn' : 'planning.cascadeOff', { list: others.map(o => '« ' + o.title + ' »').join(', ') }))) return;
  }
  const parentChanged = parentId !== (parentOf(task) ? task.parentId : '');
  const succUpdates = successorUpdates(id);
  // Enregistrement optimiste : la carte change tout de suite, le serveur suit en arrière-plan.
  closeTask();
  patchLocal(Object.assign({}, task, input, { parentId, inPlanning }));
  succUpdates.forEach(u => { const x = tree.byId.get(u.id); if (x) patchLocal(Object.assign({}, x, { dependencies: u.dependencies })); });
  render();
  try {
    await createMissingTags(input.tags);
    const res = unwrapUpdate(await run('updateTask', code, id, input, where));
    if (parentChanged) await run('moveTask', code, id, parentId, null, where);
    if (planningChanged) await run('setInPlanning', code, id, inPlanning, where);
    let moved = res.rescheduled || 0;
    for (const u of succUpdates) moved += unwrapUpdate(await run('updateTask', code, u.id, { dependencies: u.dependencies }, where)).rescheduled || 0;
    showToast(res.occurrences ? t('recurrence.saved', { n: res.occurrences }) : moved ? t('gantt.rescheduled', { count: moved })
      : res.notified ? t('task.notified', { list: res.notified.join(', ') }) : t('task.saved'));
    reportUnsentMails(res);
  } catch (err) {
    failure(err);
  }
  // Cumuls, occurrence suivante, cascade du planning : la vérité du serveur.
  if (code === currentCode) loadBoard(false);
}

async function createFromForm(input, parentId, inPlanning) {
  const btn = document.getElementById('btnSaveTask');
  if (btn.disabled) return;
  setBusy(btn, true);
  try {
    await createMissingTags(input.tags);
    if (document.getElementById('inputTemplateOnly').checked) {
      board.templates = await run('createTemplate', currentCode, Object.assign(input, { inPlanning }));
      closeTask();
      showToast(t('template.saved', { title: input.title, n: 1 }));
      return;
    }
    const tpl = pickedTemplate();
    if (tpl) {
      const n = await createFromPickedTemplate(tpl, input, parentId, inPlanning);
      closeTask();
      showToast(t('template.created', { title: input.title, n }));
      loadBoard(false);
      return;
    }
    const created = await run('createTask', currentCode, Object.assign(input, { parentId, inPlanning, origin: createContext.origin }), space());
    patchLocal(created);
    closeTask();
    render();
    if (!reportUnsentMails(created)) showToast(t('task.created'));
    loadBoard(false);
  } catch (err) {
    failure(err);
  } finally {
    setBusy(btn, false);
  }
}

/** Un tag saisi qui n'existe pas encore est ajouté aux tags du projet. */
async function createMissingTags(names) {
  for (const name of names) {
    if (!tagByName(name)) board.tags = await run('saveTag', currentCode, { name });
  }
}

async function deleteCurrentTask(keepGoogle) {
  if (!currentTask || !canEdit()) return;
  const n = descendantsOf(currentTask.id).length;
  const msg = keepGoogle ? t('task.removeConfirm', { title: currentTask.title })
    : n ? t('task.deleteConfirmBranch', { title: currentTask.title, n }) : t('task.deleteConfirm', { title: currentTask.title });
  if (!confirm(msg)) return;
  const id = currentTask.id;
  closeTask();
  const removed = new Set([id].concat(descendantsOf(id).map(d => d.id)));
  board.tasks = board.tasks.filter(x => !removed.has(x.id));
  tree = buildTree(board.tasks);
  render();
  try {
    const res = await run('deleteTask', currentCode, id, !!keepGoogle, space());
    if (keepGoogle) { showToast(t('task.removed')); refreshRollups(); return; }
    const extra = [];
    if (res && res.googleTasksDeleted) extra.push(t('task.deletedGoogle', { n: res.googleTasksDeleted }));
    if (res && res.googleTasksLeft && res.googleTasksLeft.length) extra.push(t('task.leftGoogle', { n: res.googleTasksLeft.length }));
    showToast([t('task.deleted')].concat(extra).join(' '));
    refreshRollups();
  } catch (err) {
    failure(err);
    loadBoard(false);
  }
}

// --- Activité -------------------------------------------------------------------

function loadActivity(taskId, quiet) {
  const list = document.getElementById('activityList');
  if (!quiet) {
    activityItems = [];
    renderActivityTabs();
    list.innerHTML = `<li class="activity-empty">${escapeHtml(t('activity.loading'))}</li>`;
  }
  run('listActivity', currentCode, taskId).then(items => {
    if (!currentTask || currentTask.id !== taskId) return;
    activityItems = items;
    renderActivity();
  }, err => { list.innerHTML = `<li class="activity-empty error">${escapeHtml(err.message || String(err))}</li>`; });
}

/** Nom affiché d'un auteur ; « Toi » pour soi, sauf pour les initiales (`real`). */
function personName(email, real) {
  if (!email) return '?';
  if (email === me && !real) return currentLang === 'fr' ? 'Toi' : 'You';
  for (const [name, mail] of ownerEmails) if (mail === email) return name;
  return email.split('@')[0].replace(/[._-]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

function formatWhen(iso) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso || '';
  return d.toLocaleString(currentLang === 'fr' ? 'fr-FR' : 'en-US', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function changeValue(field, value) {
  if (value === '' || value === undefined || value === null) return '∅';
  if (field === 'state') return t('state.' + value);
  if (field === 'oui' || value === 'oui') return currentLang === 'fr' ? 'oui' : 'yes';
  if (value === 'non') return currentLang === 'fr' ? 'non' : 'no';
  if (field === 'parentId') { const p = tree.byId.get(value); return p ? p.title : value; }
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return formatDate(value);
  return value;
}

function changeText(item) {
  if (item.field === 'created') return t('activity.created');
  if (item.field === 'deleted') return t('activity.deleted');
  if (item.field === 'gtaskLinked') return t('activity.gtaskLinked', { title: item.after });
  const field = String(item.field).indexOf('cf:') === 0 ? t('field.custom', { name: item.field.slice(3) }) : t('field.' + item.field);
  if (!item.before) return t('activity.set', { field, after: changeValue(item.field, item.after) });
  if (!item.after) return t('activity.cleared', { field });
  return t('activity.changed', { field, before: changeValue(item.field, item.before), after: changeValue(item.field, item.after) });
}

/** Onglet du panneau Activité : commentaires (par défaut), changements automatiques, ou les deux. */
function activityFeed() {
  return ['comments', 'changes', 'all'].indexOf(prefs.activityFeed) >= 0 ? prefs.activityFeed : 'comments';
}

function setActivityFeed(feed) {
  if (prefs.activityFeed === feed) return;
  prefs.activityFeed = feed;
  savePrefs();
  renderActivity();
}

function renderActivityTabs() {
  const feed = activityFeed();
  const comments = activityItems.filter(i => i.kind === 'comment').length;
  const counts = { comments, changes: activityItems.length - comments };
  document.querySelectorAll('#activityTabs [data-feed]').forEach(btn => {
    const on = btn.dataset.feed === feed;
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-selected', on ? 'true' : 'false');
    const count = btn.querySelector('.activity-tab-count');
    if (count) count.textContent = counts[btn.dataset.feed] ? String(counts[btn.dataset.feed]) : '';
  });
}

function renderActivity() {
  const list = document.getElementById('activityList');
  renderActivityTabs();
  const feed = activityFeed();
  const shown = activityItems.filter(i => feed === 'all' || (feed === 'comments') === (i.kind === 'comment'));
  if (!shown.length) {
    const empty = !activityItems.length ? 'activity.empty' : feed === 'comments' ? 'activity.noComments' : 'activity.noChanges';
    list.innerHTML = `<li class="activity-empty">${escapeHtml(t(empty))}</li>`;
    return;
  }
  list.innerHTML = shown.map(item => {
    const who = `<span class="activity-avatar" title="${escapeHtml(item.by)}">${escapeHtml(initials(personName(item.by, true)))}</span>`;
    const head = `<span class="activity-who">${escapeHtml(personName(item.by))}</span> <span class="activity-when">${escapeHtml(formatWhen(item.at))}</span>`;
    if (item.kind === 'comment') {
      const mine = item.by === me && canEdit();
      return `<li class="activity-comment" data-id="${escapeHtml(item.id)}">${who}<div class="activity-body">
        <div class="activity-head">${head}${item.edited ? ` <span class="activity-when">${escapeHtml(t('activity.edited'))}</span>` : ''}</div>
        <div class="comment-text">${linkify(item.text)}</div>
        ${mine ? `<div class="comment-acts"><button type="button" class="link-btn" data-act="edit">${escapeHtml(t('activity.edit'))}</button> · <button type="button" class="link-btn" data-act="delete">${escapeHtml(t('activity.delete'))}</button></div>` : ''}
      </div></li>`;
    }
    return `<li class="activity-change">${who}<div class="activity-body"><span class="activity-who">${escapeHtml(personName(item.by))}</span> ${escapeHtml(changeText(item))} <span class="activity-when">${escapeHtml(formatWhen(item.at))}</span></div></li>`;
  }).join('');
  list.querySelectorAll('.activity-comment [data-act]').forEach(btn => btn.addEventListener('click', () => {
    const li = btn.closest('li');
    if (btn.dataset.act === 'delete') deleteComment(li.dataset.id);
    else startEditComment(li);
  }));
}

/** Texte d'un commentaire : échappé, liens http(s) cliquables, retours à la ligne gardés. */
function linkify(text) {
  return escapeHtml(text).replace(/https?:\/\/[^\s<]+/g, u => `<a href="${u}" target="_blank" rel="noopener">${u}</a>`).replace(/\n/g, '<br>');
}

function addComment() {
  const box = document.getElementById('inputComment');
  const text = box.value.trim();
  if (!text || !currentTask) return;
  const btn = document.getElementById('btnAddComment');
  if (btn.disabled) return; // Ctrl+Entrée passe outre le bouton désactivé
  setBusy(btn, true);
  run('addComment', currentCode, currentTask.id, text, space()).then(item => {
    box.value = '';
    setBusy(btn, false);
    activityItems.unshift(item);
    // Un commentaire envoyé depuis l'onglet des changements : on montre où il est allé.
    if (activityFeed() === 'changes') setActivityFeed('comments');
    else renderActivity();
  }, err => { setBusy(btn, false); failure(err); });
}

function startEditComment(li) {
  const item = activityItems.find(i => i.id === li.dataset.id);
  if (!item) return;
  const body = li.querySelector('.comment-text');
  body.innerHTML = `<textarea rows="3" class="comment-edit">${escapeHtml(item.text)}</textarea>
    <div class="comment-acts"><button type="button" class="btn-primary btn-sm" data-act="save">${escapeHtml(t('action.save'))}</button>
    <button type="button" class="btn-secondary btn-sm" data-act="cancel">${escapeHtml(t('action.cancel'))}</button></div>`;
  li.querySelector('.activity-body > .comment-acts') && (li.querySelector('.activity-body > .comment-acts').hidden = true);
  const area = body.querySelector('textarea');
  area.focus();
  body.querySelector('[data-act=cancel]').addEventListener('click', renderActivity);
  body.querySelector('[data-act=save]').addEventListener('click', e => {
    const text = area.value.trim();
    if (!text) return;
    const btn = e.currentTarget;
    setBusy(btn, true);
    run('editComment', currentCode, item.id, text).then(updated => {
      Object.assign(item, updated);
      renderActivity();
    }, err => { setBusy(btn, false); failure(err); });
  });
}

function deleteComment(id) {
  if (!confirm(t('activity.deleteConfirm'))) return;
  run('deleteComment', currentCode, id).then(() => {
    activityItems = activityItems.filter(i => i.id !== id);
    renderActivity();
  }, failure);
}

// --- Pickers (repris du backlog) ------------------------------------------------

const pickers = {
  inputOwner: { containerId: 'inputOwnerPicker', multiple: true, allowNew: true, options: ownerOptions, placeholder: 'placeholder.owner',
    onQuery: searchOwners, suggest: ownerSuggestionNames, renderOption: ownerOptionHtml, chipHtml: ownerChipHtml, status: ownerStatusHtml },
  inputTags: { containerId: 'inputTagsPicker', multiple: true, allowNew: true, options: tagOptions, placeholder: 'picker.searchTag',
    renderOption: n => tagChip(n, 'chip-sm'), chipHtml: tagPickerChip },
  inputType: { containerId: 'inputTypePicker', multiple: true, allowNew: true, options: typeOptions, placeholder: 'picker.searchType' }
};

const PICKER_MAX_SUGGESTIONS = 12;

function setPicker(id, values) {
  const state = pickers[id];
  state.selected = (values || []).filter(Boolean);
  state.query = '';
  state.active = 0;
  state.open = false;
  state.disabled = false;
  const box = document.getElementById(state.containerId);
  box.innerHTML = `
    <div class="tag-input">
      <span class="tag-selected"></span>
      <input type="text" class="tag-typed" autocomplete="off" placeholder="${escapeHtml(t(state.placeholder || 'picker.search'))}">
    </div>
    <div class="tag-suggest" role="listbox"></div>`;
  const input = box.querySelector('.tag-typed');
  input.addEventListener('input', () => {
    state.query = input.value;
    state.active = 0;
    state.open = true;
    if (state.onQuery) state.onQuery(id);
    renderPicker(id);
  });
  input.addEventListener('focus', () => { state.open = true; renderPicker(id); });
  // Un clic dans la liste (mousedown) passe avant la perte de focus : on referme après.
  input.addEventListener('blur', () => setTimeout(() => { state.open = false; renderPicker(id); }, 150));
  input.addEventListener('keydown', e => onPickerKey(id, e));
  box.querySelector('.tag-input').addEventListener('click', e => {
    const remove = e.target.closest('.chip-remove');
    if (remove && !state.disabled) { togglePickerValue(id, remove.getAttribute('data-name')); return; }
    if (!state.disabled) input.focus();
  });
  box.querySelector('.tag-suggest').addEventListener('mousedown', e => {
    const item = e.target.closest('.tag-option');
    if (!item) return;
    e.preventDefault();
    choosePickerValue(id, item.getAttribute('data-name'));
  });
  renderPicker(id);
}

function pickerSuggestions(id) {
  const state = pickers[id];
  if (state.suggest) return state.suggest(id).filter(n => state.selected.indexOf(n) === -1).slice(0, PICKER_MAX_SUGGESTIONS);
  const needle = (state.query || '').trim().toLowerCase();
  return state.options()
    .filter(n => state.selected.indexOf(n) === -1)
    .filter(n => !needle || n.toLowerCase().indexOf(needle) !== -1)
    .sort((a, b) => (needle && a.toLowerCase().indexOf(needle) === 0 ? 0 : 1) - (needle && b.toLowerCase().indexOf(needle) === 0 ? 0 : 1))
    .slice(0, PICKER_MAX_SUGGESTIONS);
}

function onPickerKey(id, e) {
  const state = pickers[id];
  const suggestions = pickerSuggestions(id);
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    if (!suggestions.length) return;
    state.open = true;
    state.active = (state.active + (e.key === 'ArrowDown' ? 1 : -1) + suggestions.length) % suggestions.length;
    renderPicker(id);
  } else if (e.key === 'Enter') {
    e.preventDefault();
    if (state.open && suggestions[state.active]) choosePickerValue(id, suggestions[state.active]);
    else if (state.allowNew && e.target.value.trim()) choosePickerValue(id, e.target.value.trim());
  } else if (e.key === 'Escape') {
    e.stopPropagation();
    state.open = false;
    renderPicker(id);
  } else if (e.key === 'Backspace' && !e.target.value && state.selected.length) {
    state.selected.pop();
    renderPicker(id);
  }
}

function choosePickerValue(id, name) {
  const state = pickers[id];
  name = String(name).replace(/^@+/, '').trim();
  if (!name) return;
  const known = state.options().find(n => n.toLowerCase() === name.toLowerCase());
  if (known) name = known;
  if (state.selected.indexOf(name) === -1) state.selected.push(name);
  state.query = '';
  state.active = 0;
  state.open = true;
  document.getElementById(state.containerId).querySelector('.tag-typed').value = '';
  renderPicker(id);
}

function togglePickerValue(id, name) {
  const state = pickers[id];
  const i = state.selected.indexOf(name);
  if (i !== -1) state.selected.splice(i, 1);
  else choosePickerValue(id, name);
  renderPicker(id);
}

function setPickerDisabled(id, disabled) {
  const state = pickers[id];
  state.disabled = disabled;
  const box = document.getElementById(state.containerId);
  box.classList.toggle('disabled', disabled);
  box.querySelector('.tag-typed').disabled = disabled;
  renderPicker(id);
}

function renderPicker(id) {
  const state = pickers[id];
  const box = document.getElementById(state.containerId);
  box.querySelector('.tag-selected').innerHTML = state.selected.map(n => state.chipHtml
    ? state.chipHtml(n, state.disabled)
    : `<span class="chip">${escapeHtml(n)}${state.disabled ? '' : `<button type="button" class="chip-remove" data-name="${escapeHtml(n)}" aria-label="×">×</button>`}</span>`).join('');
  const suggest = box.querySelector('.tag-suggest');
  const suggestions = pickerSuggestions(id);
  const status = state.status ? state.status(id) : '';
  if (state.open && !state.disabled && (suggestions.length || status)) {
    suggest.innerHTML = suggestions.map((n, i) => `<div class="tag-option${i === state.active ? ' active' : ''}" role="option" data-name="${escapeHtml(n)}">` +
      (state.renderOption ? state.renderOption(n) : escapeHtml(n)) + '</div>').join('') + status;
    suggest.style.display = 'block';
  } else {
    suggest.innerHTML = '';
    suggest.style.display = 'none';
  }
}

function setSelectValue(id, value, fallback) {
  const select = document.getElementById(id);
  select.querySelectorAll('option.legacy').forEach(o => o.remove());
  const wanted = String(value || '').trim();
  if (!wanted) { select.value = fallback; return; }
  const needle = wanted.toLowerCase();
  const match = [...select.options].find(o => o.value.toLowerCase() === needle || o.textContent.trim().toLowerCase() === needle);
  if (match) { select.value = match.value; return; }
  const extra = document.createElement('option');
  extra.className = 'legacy';
  extra.value = wanted;
  extra.textContent = wanted;
  select.appendChild(extra);
  select.value = wanted;
}

function splitTypes(value) {
  return String(value || '').split(',').map(v => v.trim()).filter(Boolean);
}

function typeOptions() {
  const seen = new Map();
  CHOICE_DEFAULTS.type.concat(board ? board.tasks.flatMap(x => splitTypes(x.type)) : []).forEach(v => {
    if (!seen.has(v.toLowerCase())) seen.set(v.toLowerCase(), v);
  });
  return [...seen.values()];
}

// --- Tags -----------------------------------------------------------------------

function tagOptions() {
  return board ? board.tags.map(x => x.name) : [];
}

/** Texte noir ou blanc selon la couleur de fond. */
function contrastText(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return '#1f2937';
  const n = parseInt(m[1], 16);
  const lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum > 0.6 ? '#1f2937' : '#ffffff';
}

function tagStyle(name) {
  const tag = tagByName(name);
  return tag && tag.color ? `background:${tag.color};color:${contrastText(tag.color)};border-color:${tag.color};` : '';
}

function tagChip(name, extraClass) {
  return `<span class="chip ${extraClass || ''}" style="${escapeHtml(tagStyle(name))}">${escapeHtml(name)}</span>`;
}

function tagPickerChip(name, disabled) {
  return `<span class="chip" style="${escapeHtml(tagStyle(name))}">${escapeHtml(name)}` +
    (disabled ? '' : `<button type="button" class="chip-remove" data-name="${escapeHtml(name)}" aria-label="×">×</button>`) + '</span>';
}

// --- Porteurs (annuaire Google Workspace) ---------------------------------------

const ownerEmails = new Map();
const ownerSearch = { query: '', people: [], error: '', loading: false, timer: null, seq: 0 };

function ownerOptions() {
  const seen = new Set();
  const names = [];
  (board ? board.tasks : []).forEach(x => (x.owners || []).forEach(p => {
    if (!seen.has(p.name.toLowerCase())) { seen.add(p.name.toLowerCase()); names.push(p.name); }
  }));
  return names;
}

function ownerSuggestionNames(id) {
  const needle = String(pickers[id].query || '').replace(/^@+/, '').trim().toLowerCase();
  if (!needle) return [];
  const names = ownerSearch.people.map(p => p.name);
  ownerOptions().forEach(n => {
    if (n.toLowerCase().indexOf(needle) !== -1 && !names.some(m => m.toLowerCase() === n.toLowerCase())) names.push(n);
  });
  return names;
}

function searchOwners(id) {
  const query = String(pickers[id].query || '').replace(/^@+/, '').trim();
  clearTimeout(ownerSearch.timer);
  const seq = ++ownerSearch.seq;
  ownerSearch.people = [];
  ownerSearch.error = '';
  ownerSearch.loading = query.length >= 2;
  if (!ownerSearch.loading) return;
  ownerSearch.timer = setTimeout(() => {
    run('searchPeople', query).then(res => {
      if (seq !== ownerSearch.seq) return;
      ownerSearch.loading = false;
      ownerSearch.people = (res && res.people) || [];
      ownerSearch.error = (res && res.error) || '';
      ownerSearch.people.forEach(p => { if (p.email) ownerEmails.set(p.name, p.email); });
      renderPicker(id);
    }, err => {
      if (seq !== ownerSearch.seq) return;
      ownerSearch.loading = false;
      ownerSearch.error = err.message;
      renderPicker(id);
    });
  }, 250);
}

function ownerOptionHtml(name) {
  const email = ownerEmails.get(name);
  return `<span class="owner-name">${escapeHtml(name)}</span>${email ? `<span class="owner-email">${escapeHtml(email)}</span>` : ''}`;
}

function ownerChipHtml(name, disabled) {
  const email = ownerEmails.get(name);
  return `<span class="chip person-chip${email ? '' : ' no-email'}" title="${escapeHtml(email || t('owner.noEmail'))}">` +
    `<span class="person-avatar">${escapeHtml(name.charAt(0).toUpperCase())}</span>${escapeHtml(name)}` +
    (disabled ? '' : `<button type="button" class="chip-remove" data-name="${escapeHtml(name)}" aria-label="×">×</button>`) + '</span>';
}

function ownerStatusHtml(id) {
  const query = String(pickers[id].query || '').replace(/^@+/, '').trim();
  if (query.length < 2) return '';
  if (ownerSearch.loading) return `<div class="tag-empty">${escapeHtml(t('owner.searching'))}</div>`;
  if (ownerSearch.error) return `<div class="tag-empty error">${escapeHtml(ownerSearch.error)}</div>`;
  if (!ownerSuggestionNames(id).length) return `<div class="tag-empty">${escapeHtml(t('owner.noMatch'))}</div>`;
  return '';
}

function selectedOwners() {
  return pickers.inputOwner.selected.map(name => ({ name, email: ownerEmails.get(name) || '' }));
}

function ownerAvatars(task) {
  return (task.owners || []).map(p => `<span class="member${p.email ? '' : ' no-email'}" title="${escapeHtml(p.name + (p.email ? ' · ' + p.email : ''))}">${escapeHtml(initials(p.name))}</span>`).join('');
}

function initials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  return ((parts[0] || '').charAt(0) + (parts.length > 1 ? parts[parts.length - 1].charAt(0) : '')).toUpperCase();
}

/** Pastille de l'utilisateur connecté : photo Google, sinon initiales. */
function showUserBadge(user) {
  const badge = document.getElementById('userBadge');
  if (!badge || !user || !user.email) return;
  const name = user.name && user.name !== user.email ? user.name : user.email.split('@')[0].replace(/[._-]+/g, ' ');
  badge.title = user.name && user.name !== user.email ? user.name + ' · ' + user.email : user.email;
  // En-tête du menu : avatar, nom, puis e-mail en dessous.
  const avatar = document.getElementById('userMenuAvatar');
  document.getElementById('userMenuName').textContent = name;
  document.getElementById('userMenuEmail').textContent = user.email;
  badge.textContent = initials(name);
  avatar.textContent = badge.textContent;
  if (user.photoUrl) {
    const img = document.createElement('img');
    img.alt = '';
    img.referrerPolicy = 'no-referrer';
    img.onload = () => {
      badge.textContent = '';
      badge.appendChild(img);
      avatar.textContent = '';
      avatar.appendChild(img.cloneNode());
    };
    img.src = user.photoUrl;
  }
  badge.hidden = false;
}

// --- Menu utilisateur, synchro Google Tasks (propre à chacun) ------------------

function wireUserMenu() {
  const menu = document.getElementById('userMenu');
  document.getElementById('userBadge').addEventListener('click', e => {
    e.stopPropagation();
    const open = !menu.classList.contains('open');
    menu.classList.toggle('open', open);
    if (open && !document.getElementById('autoSyncRow').hidden) run('getTasksAutoSync').then(on => { document.getElementById('inputAutoSync').checked = !!on; }, () => undefined);
  });
  menu.addEventListener('click', e => e.stopPropagation());
  document.addEventListener('click', () => menu.classList.remove('open'));
  document.getElementById('btnSyncToolbar').addEventListener('click', syncTasks);
  document.getElementById('inboxButton').addEventListener('click', openInbox);
  document.getElementById('btnCloseInbox').addEventListener('click', closeInbox);
  document.getElementById('inboxModal').addEventListener('mousedown', e => { if (e.target.id === 'inboxModal') closeInbox(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && document.getElementById('inboxModal').classList.contains('active')) closeInbox();
  });
  document.getElementById('inputAutoSync').addEventListener('change', e => {
    const box = e.target;
    box.disabled = true;
    run('setTasksAutoSync', box.checked).then(on => {
      box.disabled = false;
      box.checked = !!on;
      showToast(t(on ? 'gtasks.autoOn' : 'gtasks.autoOff'));
    }, err => { box.disabled = false; box.checked = !box.checked; failure(err); });
  });
}

/** Synchronise, puis montre ce qui vient d'arriver : importées d'office (à retirer si besoin) et « À trier ». */
function syncTasks() {
  const button = document.getElementById('btnSyncToolbar');
  const label = document.getElementById('syncToolbarLabel');
  if (button.disabled) return;
  const busy = on => {
    setBusy(button, on);
    label.textContent = t(on ? 'gtasks.syncing' : 'gtasks.toolbar');
  };
  busy(true);
  document.getElementById('userMenu').classList.remove('open');
  run('syncGoogleTasks').then(res => {
    busy(false);
    const lines = [t('gtasks.done', {
      created: res.created,
      closed: res.closedInApp + res.closedInGoogle,
      reopened: res.reopenedInApp + res.reopenedInGoogle
    })];
    if (res.pushed) lines.push(t('gtasks.pushed', { count: res.pushed }));
    if (res.inbox) lines.push(t('gtasks.inbox', { count: res.inbox }));
    if (res.ambiguousLists.length) lines.push(t('gtasks.ambiguous', { list: res.ambiguousLists.join(', ') }));
    lines.push.apply(lines, res.errors);
    inbox = res.inboxDetail;
    imported = res.imported || [];
    setInboxCount(inbox.tasks.length);
    if (currentCode) loadBoard(false);
    if (imported.length || inbox.tasks.length) showInbox(lines.join(' '));
    else showToast(lines.join(' '));
  }, err => {
    busy(false);
    failure(err);
  });
}

// --- « À trier » : tâches Google qu'aucun projet ne connaît encore ------------------

let inbox = null;
/** Tâches importées d'office par la dernière synchro : on peut les retirer aussitôt. */
let imported = [];

function setInboxCount(count) {
  document.getElementById('inboxCount').textContent = count || '';
  document.getElementById('inboxButton').hidden = !count;
}

/** Compte au chargement, en arrière-plan : la lecture de toutes les listes Google prend quelques secondes. */
function refreshInboxCount() {
  run('listInbox').then(res => { inbox = res; setInboxCount(res.tasks.length); }, () => undefined);
}

function openInbox() {
  imported = [];
  document.getElementById('inboxModal').classList.add('active');
  document.getElementById('inboxSummary').hidden = true;
  document.getElementById('importedSection').hidden = true;
  const body = document.getElementById('inboxBody');
  body.innerHTML = `<div class="inbox-empty">${escapeHtml(t('inbox.loading'))}</div>`;
  run('listInbox').then(res => {
    inbox = res;
    setInboxCount(res.tasks.length);
    renderInbox();
    if (res.errors.length) showToast(res.errors.join(' '), true);
  }, err => { closeInbox(); failure(err); });
}

/** Après une synchro : le résumé, les tâches importées d'office, puis « À trier », sans relire les listes. */
function showInbox(summary) {
  document.getElementById('inboxModal').classList.add('active');
  const box = document.getElementById('inboxSummary');
  box.textContent = summary || '';
  box.hidden = !summary;
  renderImported();
  renderInbox();
}

function renderImported() {
  const section = document.getElementById('importedSection');
  section.hidden = !imported.length;
  const body = document.getElementById('importedBody');
  body.innerHTML = imported.map((task, i) => `<div class="inbox-item" data-index="${i}">
      <div><div class="inbox-title">${escapeHtml(task.title)}</div><div class="inbox-meta">${escapeHtml(task.projectName)}</div></div>
      <div class="inbox-actions">
        <button type="button" class="btn-secondary imported-remove" title="${escapeHtml(t('action.removeFromProjectTitle'))}">${escapeHtml(t('inbox.dismiss'))}</button>
      </div>
    </div>`).join('');
  body.querySelectorAll('.inbox-item').forEach(row => {
    const task = imported[Number(row.dataset.index)];
    row.querySelector('.imported-remove').addEventListener('click', e => {
      const btn = e.currentTarget;
      setBusy(btn, true);
      run('deleteTask', task.code, task.id, true).then(() => {
        imported = imported.filter(x => x !== task);
        renderImported();
        if (task.code === currentCode) loadBoard(false);
        // Retirée de ce projet, elle revient dans « À trier » pour être rangée ailleurs.
        run('listInbox').then(res => { inbox = res; setInboxCount(res.tasks.length); renderInbox(); }, () => undefined);
      }, err => { setBusy(btn, false); failure(err); });
    });
  });
}

// --- Modèles (D-034) ---------------------------------------------------------------

/**
 * Fenêtre des modèles, ouverte depuis le menu « ⋯ » d'une carte ou la liste
 * « Modèle » d'une nouvelle carte (à la ClickUp). `mode` : 'pick' (nouvelle
 * carte), 'apply' (sous-tâches d'un modèle sous la carte), 'save' (nouveau
 * modèle ou remplacement d'un existant), 'manage' (modifier, retirer).
 */
let templateMode = 'manage';

function openTemplates(mode) {
  if (!canEdit()) return;
  templateMode = mode;
  closeTaskMenu();
  document.getElementById('templateModalTitle').textContent = t('templates.title.' + mode);
  const hint = mode === 'save' && currentTask ? t('templates.hint.save', { title: currentTask.title }) : t('templates.hint.' + mode);
  document.getElementById('templateHint').textContent = hint;
  const search = document.getElementById('templateSearch');
  search.value = '';
  renderTemplateList();
  document.getElementById('templateModal').classList.add('active');
  search.focus();
}

function closeTemplates() {
  document.getElementById('templateModal').classList.remove('active');
}

function renderTemplateList() {
  const q = document.getElementById('templateSearch').value.trim().toLowerCase();
  const items = (board.templates || []).filter(x => !q || x.title.toLowerCase().indexOf(q) >= 0);
  const box = document.getElementById('templateList');
  const rows = [];
  if (templateMode === 'save' && currentTask) {
    rows.push(`<button type="button" class="tpl-row tpl-new" data-tpl-new="1"><span class="tpl-title">${escapeHtml(t('templates.saveNew', { title: currentTask.title }))}</span></button>`);
  }
  items.forEach(x => {
    const count = x.count > 1 ? t('templates.count', { n: x.count }) : t('templates.single');
    rows.push(`<div class="tpl-row" data-tpl="${escapeHtml(x.id)}">` +
      `<button type="button" class="tpl-main" data-tpl-use="${escapeHtml(x.id)}"><span class="tpl-title">${escapeHtml(x.title)}</span><span class="tpl-count">${escapeHtml(count)}</span>` +
      (templateMode === 'save' ? `<span class="tpl-action-hint">${escapeHtml(t('templates.replace'))}</span>` : '') + '</button>' +
      `<button type="button" class="link-btn" data-tpl-edit="${escapeHtml(x.id)}">${escapeHtml(t('templates.edit'))}</button>` +
      `<button type="button" class="link-btn tpl-del" data-tpl-del="${escapeHtml(x.id)}" title="${escapeHtml(t('template.removeThis'))}">×</button>` +
      '</div>');
  });
  if (!items.length) rows.push(`<p class="tpl-empty">${escapeHtml(t((board.templates || []).length ? 'templates.noMatch' : 'templates.none'))}</p>`);
  box.innerHTML = rows.join('');
}

/** Clic sur un modèle : son usage dépend de la façon dont la fenêtre a été ouverte. */
async function useTemplate(id) {
  const x = (board.templates || []).find(tpl => tpl.id === id);
  if (!x) return;
  if (templateMode === 'pick') { closeTemplates(); setPickedTemplate(x); return; }
  if (templateMode === 'manage') { editTemplate(id); return; }
  if (!currentTask) return;
  const task = currentTask;
  if (templateMode === 'save') {
    if (!confirm(t('templates.confirmReplace', { template: x.title, title: task.title }))) return;
    closeTemplates();
    try {
      board.templates = await run('replaceTemplate', currentCode, x.id, task.id);
      showToast(t('templates.replaced', { template: x.title, n: 1 + descendantsOf(task.id).length }));
    } catch (err) {
      failure(err);
    }
    return;
  }
  // 'apply'
  if (x.count < 2) { showToast(t('templates.noChildren', { title: x.title }), true); return; }
  closeTemplates();
  closeTask();
  try {
    const created = await run('applyTemplate', currentCode, x.id, task.id);
    showToast(t('templates.applied', { n: created.filter(c => c.parentId && c.id !== task.id).length, title: task.title }));
    loadBoard(false);
  } catch (err) {
    failure(err);
  }
}

async function saveCurrentAsNewTemplate() {
  if (!currentTask) return;
  const task = currentTask;
  closeTemplates();
  try {
    board.templates = await run('saveAsTemplate', currentCode, task.id);
    showToast(t('template.saved', { title: task.title, n: 1 + descendantsOf(task.id).length }));
  } catch (err) {
    failure(err);
  }
}

/** « Modifier » : l'espace Modèles, sur la fiche du modèle. */
function editTemplate(id) {
  closeTemplates();
  closeTask();
  if (templateSpace) { openTask(id); return; }
  setTemplateSpace(true).then(() => openTask(id));
}

async function removeTemplate(id) {
  const x = (board.templates || []).find(tpl => tpl.id === id);
  if (!x || !confirm(t('template.confirmRemove', { title: x.title }))) return;
  try {
    board.templates = await run('deleteTemplate', currentCode, x.id);
    if (document.getElementById('inputTemplate').value === x.id) setPickedTemplate(null);
    renderTemplateList();
    showToast(t('template.removed', { title: x.title }));
  } catch (err) {
    failure(err);
  }
}

function wireTemplates() {
  document.getElementById('btnCloseTemplates').addEventListener('click', closeTemplates);
  document.getElementById('templateModal').addEventListener('click', e => { if (e.target.id === 'templateModal') closeTemplates(); });
  document.getElementById('templateSearch').addEventListener('input', renderTemplateList);
  document.getElementById('templateSearch').addEventListener('keydown', e => {
    if (e.key !== 'Enter') return;
    const first = document.querySelector('#templateList [data-tpl-use]');
    if (first) { e.preventDefault(); useTemplate(first.getAttribute('data-tpl-use')); }
  });
  document.getElementById('templateList').addEventListener('click', e => {
    const el = e.target.closest('[data-tpl-new],[data-tpl-use],[data-tpl-edit],[data-tpl-del]');
    if (!el) return;
    if (el.hasAttribute('data-tpl-new')) saveCurrentAsNewTemplate();
    else if (el.hasAttribute('data-tpl-edit')) editTemplate(el.getAttribute('data-tpl-edit'));
    else if (el.hasAttribute('data-tpl-del')) removeTemplate(el.getAttribute('data-tpl-del'));
    else useTemplate(el.getAttribute('data-tpl-use'));
  });
  document.getElementById('btnTaskMenu').addEventListener('click', e => {
    e.stopPropagation();
    const menu = document.getElementById('taskMenu');
    if (menu.hidden) openTaskMenu(); else closeTaskMenu();
  });
  document.getElementById('taskMenu').addEventListener('click', e => {
    const item = e.target.closest('[data-task-menu]');
    if (item) openTemplates(item.getAttribute('data-task-menu'));
  });
  document.addEventListener('click', e => { if (!e.target.closest('#taskMenuWrap')) closeTaskMenu(); });
  document.getElementById('btnPickTemplate').addEventListener('click', () => openTemplates('pick'));
  document.getElementById('btnClearTemplate').addEventListener('click', () => setPickedTemplate(null));
}

/**
 * Menu « ⋯ » : pour un éditeur, hors de l'espace Modèles. Une carte existante
 * s'enregistre comme modèle ou en reçoit un ; une nouvelle carte part d'un modèle.
 */
function renderTaskMenu(task) {
  document.getElementById('taskMenuWrap').hidden = !canEdit() || templateSpace;
  const menu = document.getElementById('taskMenu');
  menu.querySelector('[data-task-menu="pick"]').hidden = !!task.id;
  menu.querySelector('[data-task-menu="save"]').hidden = !task.id;
  menu.querySelector('[data-task-menu="apply"]').hidden = !task.id;
  closeTaskMenu();
}

function openTaskMenu() {
  const menu = document.getElementById('taskMenu');
  const hasChildren = !!(currentTask && descendantsOf(currentTask.id).length);
  // Appliquer ajoute des sous-tâches : il faut un modèle qui en a.
  menu.querySelector('[data-task-menu="apply"]').disabled = !(board.templates || []).some(x => x.count > 1);
  menu.querySelector('[data-task-menu="pick"]').disabled = !(board.templates || []).length;
  menu.querySelector('[data-task-menu="save"]').title = hasChildren ? t('template.saveTitle') : '';
  menu.hidden = false;
  document.getElementById('btnTaskMenu').setAttribute('aria-expanded', 'true');
}

function closeTaskMenu() {
  document.getElementById('taskMenu').hidden = true;
  document.getElementById('btnTaskMenu').setAttribute('aria-expanded', 'false');
}

/** Nouvelle carte d'un éditeur : elle peut partir d'un modèle (menu « ⋯ », à la ClickUp). */
let templatePickAllowed = false;

function fillTemplatePick(editing) {
  templatePickAllowed = !editing && canEdit() && !templateSpace;
  document.getElementById('templateOnlyRow').hidden = !templatePickAllowed;
  document.getElementById('inputTemplateOnly').checked = false;
  document.getElementById('inputTemplate').value = '';
  renderTemplatePick();
}

/** Le bandeau « Modèle » ne rappelle que le modèle choisi ; le choix se fait par « ⋯ › Partir d'un modèle… ». */
function renderTemplatePick() {
  const x = pickedTemplate();
  document.getElementById('templatePickRow').hidden = !x;
  if (!x) return;
  document.getElementById('btnPickTemplate').textContent = x.count > 1 ? t('template.option', { title: x.title, n: x.count }) : x.title;
}

function pickedTemplate() {
  const id = templatePickAllowed ? document.getElementById('inputTemplate').value : '';
  return id ? (board.templates || []).find(x => x.id === id) || null : null;
}

/** Choisir un modèle pré-remplit le formulaire avec sa tâche racine ; l'enlever le vide. */
function setPickedTemplate(x) {
  const parentId = document.getElementById('inputParent').value;
  const base = x ? Object.assign({}, x.task, {
    id: '', state: 'Not started', progress: 0, series: null, occurrence: null, dependencies: [], googleTaskLinked: false
  }) : newTaskDraft(parentId);
  base.parentId = parentId;
  fillTaskForm(base);
  document.getElementById('inputTemplate').value = x ? x.id : '';
  renderTemplatePick();
  document.getElementById('inputTitle').focus();
}

/**
 * Nouvelle carte depuis un modèle : le serveur copie la branche (sous-tâches,
 * dates décalées en jours travaillés), puis la racine reçoit les retouches du
 * formulaire. Un modèle daté démarre au début (ou à l'échéance) saisi, sinon
 * aujourd'hui ; ses dates viennent alors du décalage, pas du formulaire.
 */
async function createFromPickedTemplate(x, input, parentId, inPlanning) {
  const anchored = !!x.start;
  const start = anchored ? input.start || input.due || board.today || '' : '';
  const created = await run('createFromTemplate', currentCode, x.id, { parentId, start });
  const root = created[0];
  const patch = Object.assign({}, input);
  if (anchored) ['start', 'end', 'due', 'duration'].forEach(k => { delete patch[k]; });
  await run('updateTask', currentCode, root.id, patch);
  if (inPlanning !== !!root.inPlanning) await run('setInPlanning', currentCode, root.id, inPlanning);
  return x.count;
}

function closeInbox() {
  document.getElementById('inboxModal').classList.remove('active');
}

function inboxLots(code) {
  const p = inbox && inbox.projects.find(x => x.code === code);
  return `<option value="">${escapeHtml(t('inbox.noLot'))}</option>` +
    (p ? p.lots.map(l => `<option value="${escapeHtml(l.id)}">${escapeHtml(l.title)}</option>`).join('') : '');
}

function renderInbox() {
  const body = document.getElementById('inboxBody');
  if (!inbox.tasks.length) {
    body.innerHTML = `<div class="inbox-empty">${escapeHtml(t('inbox.empty'))}</div>`;
    return;
  }
  const projects = inbox.projects;
  // Le projet affiché est proposé d'abord.
  const first = projects.some(p => p.code === currentCode) ? currentCode : (projects[0] ? projects[0].code : '');
  const options = projects.map(p => `<option value="${escapeHtml(p.code)}"${p.code === first ? ' selected' : ''}>${escapeHtml(p.name || p.code)}</option>`).join('');
  body.innerHTML = (projects.length ? '' : `<p class="hint">${escapeHtml(t('inbox.noProject'))}</p>`) + inbox.tasks.map((task, i) => {
    const meta = [task.listTitle, task.due ? '◷ ' + formatDate(task.due) : ''].filter(Boolean).join(' · ');
    const link = task.sourceUrl ? `<a href="${escapeHtml(task.sourceUrl)}" target="_blank" rel="noopener">↗</a>` : '';
    return `<div class="inbox-item" data-index="${i}">
      <div><div class="inbox-title">${escapeHtml(task.title)}${link}</div><div class="inbox-meta">${escapeHtml(meta)}</div></div>
      <div class="inbox-actions">
        ${projects.length ? `<select class="inbox-project">${options}</select><select class="inbox-lot">${inboxLots(first)}</select>
        <button type="button" class="btn-primary inbox-file">${escapeHtml(t('inbox.file'))}</button>
        <button type="button" class="btn-secondary inbox-attach" title="${escapeHtml(t('inbox.attachTitle'))}">${escapeHtml(t('inbox.attach'))}</button>` : ''}
        <button type="button" class="btn-secondary inbox-dismiss" title="${escapeHtml(t('inbox.dismissTitle'))}">${escapeHtml(t('inbox.dismiss'))}</button>
      </div>
      <div class="inbox-attach-panel" hidden>
        <input type="text" class="inbox-attach-search" autocomplete="off" placeholder="${escapeHtml(t('inbox.attachSearch'))}">
        <div class="inbox-attach-results"></div>
      </div>
    </div>`;
  }).join('');
  body.querySelectorAll('.inbox-item').forEach(row => {
    const task = inbox.tasks[Number(row.dataset.index)];
    const project = row.querySelector('.inbox-project');
    const panel = row.querySelector('.inbox-attach-panel');
    const search = row.querySelector('.inbox-attach-search');
    if (project) project.addEventListener('change', () => {
      row.querySelector('.inbox-lot').innerHTML = inboxLots(project.value);
      if (!panel.hidden) renderAttachResults(row, task, project.value);
    });
    const attach = row.querySelector('.inbox-attach');
    if (attach) attach.addEventListener('click', () => {
      panel.hidden = !panel.hidden;
      if (panel.hidden) return;
      search.value = '';
      renderAttachResults(row, task, project.value);
      search.focus();
    });
    search.addEventListener('input', () => renderAttachResults(row, task, project.value));
    const file = row.querySelector('.inbox-file');
    if (file) file.addEventListener('click', () => {
      const code = project.value;
      row.querySelectorAll('button, select').forEach(el => { el.disabled = true; });
      file.classList.add('is-busy');
      run('fileInboxTask', task.listId, task.id, code, row.querySelector('.inbox-lot').value).then(() => {
        const p = inbox.projects.find(x => x.code === code);
        showToast(t('inbox.filed', { project: p ? p.name : code }));
        removeInboxTask(task);
        if (code === currentCode) loadBoard(false);
      }, err => { file.classList.remove('is-busy'); row.querySelectorAll('button, select').forEach(el => { el.disabled = false; }); failure(err); });
    });
    row.querySelector('.inbox-dismiss').addEventListener('click', e => {
      const btn = e.currentTarget;
      row.querySelectorAll('button, select').forEach(el => { el.disabled = true; });
      btn.classList.add('is-busy');
      run('dismissInboxTask', task.listId, task.id).then(() => removeInboxTask(task), err => {
        btn.classList.remove('is-busy');
        row.querySelectorAll('button, select').forEach(el => { el.disabled = false; });
        failure(err);
      });
    });
  });
}

/** Tâches existantes du projet choisi qui correspondent à la recherche, cliquables pour y rattacher la tâche Google. */
function renderAttachResults(row, task, code) {
  const box = row.querySelector('.inbox-attach-results');
  const p = inbox.projects.find(x => x.code === code);
  const q = row.querySelector('.inbox-attach-search').value.trim().toLowerCase();
  const all = (p && p.targets) || [];
  const hits = all.filter(x => !q || (x.path + ' ' + x.title).toLowerCase().indexOf(q) >= 0).slice(0, 8);
  if (!hits.length) {
    box.innerHTML = `<div class="inbox-meta">${escapeHtml(t(all.length ? 'picker.noMatch' : 'inbox.attachNone'))}</div>`;
    return;
  }
  box.innerHTML = hits.map((x, i) => `<button type="button" class="inbox-attach-hit" data-index="${i}">
      ${x.path ? `<span class="inbox-meta">${escapeHtml(x.path)} › </span>` : ''}${escapeHtml(x.title)}</button>`).join('');
  box.querySelectorAll('.inbox-attach-hit').forEach(btn => btn.addEventListener('click', () => {
    const target = hits[Number(btn.dataset.index)];
    row.querySelectorAll('button, select, input').forEach(el => { el.disabled = true; });
    btn.classList.add('is-busy');
    run('attachInboxTask', task.listId, task.id, code, target.id).then(res => {
      showToast([t(res.replacedCopy ? 'inbox.attachedCopy' : 'inbox.attached', { title: target.title })].concat(res.warnings).join(' '), res.warnings.length > 0);
      p.targets = p.targets.filter(x => x.id !== target.id);
      removeInboxTask(task);
      if (code === currentCode) loadBoard(false);
    }, err => {
      btn.classList.remove('is-busy');
      row.querySelectorAll('button, select, input').forEach(el => { el.disabled = false; });
      failure(err);
    });
  }));
}

function removeInboxTask(task) {
  inbox.tasks = inbox.tasks.filter(x => x !== task);
  setInboxCount(inbox.tasks.length);
  renderInbox();
}

// --- Badges ---------------------------------------------------------------------

function formatDate(value) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '');
  if (!m) return value || '';
  return new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString(currentLang === 'fr' ? 'fr-FR' : 'en-US', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** Échéance façon Trello : rouge si dépassée, orange sous 2 jours, vert si terminée. */
function dueBadge(task) {
  if (!task.due) return '';
  let cls = '';
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(task.due);
  if (isDone(task)) cls = ' due-done';
  else if (m) {
    const days = (new Date(+m[1], +m[2] - 1, +m[3]) - new Date(new Date().toDateString())) / 86400000;
    if (days < 0) cls = ' due-late';
    else if (days <= 2) cls = ' due-soon';
  }
  return `<span class="badge-item due${cls}" title="${escapeHtml(t('form.due'))}">◷ ${escapeHtml(formatDate(task.due))}</span>`;
}

function priorityBadge(task) {
  if (task.priority !== 'P0' && task.priority !== 'P1') return '';
  return `<span class="badge-item prio-high" title="${escapeHtml(t('priority.' + task.priority))}">▲ ${escapeHtml(task.priority)}</span>`;
}

// --- Liens (repris du backlog) --------------------------------------------------

function safeUrl(url) {
  return /^https?:\/\//i.test(url || '') ? url : '';
}

function linkKind(url) {
  const u = String(url || '').toLowerCase();
  if (!u) return 'text';
  if (u.indexOf('docs.google.com/document') !== -1) return 'docs';
  if (u.indexOf('docs.google.com/spreadsheets') !== -1) return 'sheets';
  if (u.indexOf('docs.google.com/presentation') !== -1) return 'slides';
  if (u.indexOf('docs.google.com/forms') !== -1) return 'forms';
  if (/drive\.google\.com\/drive\/.*folders/.test(u)) return 'folder';
  if (/\.pdf($|[?#])/.test(u)) return 'pdf';
  if (u.indexOf('drive.google.com') !== -1) return 'drive';
  if (/sharepoint\.com|onedrive|office\.com|\.(docx?|xlsx?|pptx?)($|[?#])/.test(u)) return 'office';
  return 'web';
}

const LINK_KINDS = {
  docs: { icon: '📄', label: 'Docs', bg: '#e8f0fe', tag: '#4285f4' },
  sheets: { icon: '📊', label: 'Sheets', bg: '#e6f4ea', tag: '#0f9d58' },
  slides: { icon: '📽️', label: 'Slides', bg: '#fef7e0', tag: '#e8a600' },
  forms: { icon: '📝', label: 'Forms', bg: '#f3e8fd', tag: '#7248b9' },
  folder: { icon: '📁', label: 'Drive', bg: '#f1f3f4', tag: '#5f6368' },
  drive: { icon: '🗂️', label: 'Drive', bg: '#f1f3f4', tag: '#5f6368' },
  pdf: { icon: '📕', label: 'PDF', bg: '#fce8e6', tag: '#db4437' },
  office: { icon: '📘', label: 'Office', bg: '#e7effa', tag: '#185abd' },
  web: { icon: '🌐', label: 'Web', bg: '#eef2ff', tag: '#6366f1' },
  text: { icon: '📎', label: '', bg: '#f3f4f6', tag: '#6b7280' }
};

function linkHost(url) {
  const m = /^https?:\/\/([^/?#]+)/i.exec(url || '');
  return m ? m[1].replace(/^www\./, '') : '';
}

function linkLabel(link) {
  if (link.title) return link.title;
  const kind = linkKind(link.url);
  if (kind !== 'web' && kind !== 'office' && kind !== 'pdf' && LINK_KINDS[kind].label) return LINK_KINDS[kind].label;
  const path = String(link.url || '').replace(/[?#].*$/, '').split('/').filter(Boolean);
  const last = path.length > 2 ? decodeURIComponent(path[path.length - 1]) : '';
  return last || linkHost(link.url) || link.url;
}

function cardLinksHtml(task) {
  const links = task.links || [];
  if (!links.length) return '';
  const minis = links.slice(0, 3).map(l => {
    const k = LINK_KINDS[linkKind(l.url)];
    const tip = escapeHtml(linkLabel(l) + (l.url ? '' : ' — ' + t('links.noUrl')));
    const url = safeUrl(l.url);
    return url
      ? `<a class="mini-link" style="background:${k.bg}" href="${escapeHtml(url)}" target="_blank" rel="noopener" title="${tip}" draggable="false">${k.icon}</a>`
      : `<span class="mini-link" style="background:${k.bg}" title="${tip}">${k.icon}</span>`;
  }).join('');
  const more = links.length > 3 ? `<span class="mini-more" title="${escapeHtml(t('links.more', { n: links.length - 3 }))}">+${links.length - 3}</span>` : '';
  return `<div class="card-links">${minis}${more}</div>`;
}

let formLinks = [];
let renamingLink = -1;

function setFormLinks(links) {
  formLinks = (links || []).map(l => ({ title: l.title || '', url: l.url || '' }));
  renamingLink = -1;
  hideLinkAddForm();
  renderLinkTiles();
}

function renderLinkTiles() {
  const grid = document.getElementById('linksGrid');
  document.getElementById('linksCount').textContent = formLinks.length ? `(${formLinks.length})` : '';
  const readonly = !canEdit();
  grid.innerHTML = formLinks.map((l, i) => {
    const k = LINK_KINDS[linkKind(l.url)];
    const url = safeUrl(l.url);
    const caption = renamingLink === i
      ? `<input type="text" class="link-rename" id="linkRename${i}" value="${escapeHtml(l.title || linkLabel(l))}">`
      : `<b title="${escapeHtml(linkLabel(l))}">${escapeHtml(linkLabel(l))}</b>`;
    const tag = k.label ? `<span class="link-tag" style="background:${k.tag}">${k.label}</span>` : '';
    const acts = readonly ? '' : `<span class="link-acts">
        <button type="button" title="${escapeHtml(t('links.rename'))}" data-act="rename" data-i="${i}">✎</button>
        <button type="button" title="${escapeHtml(t('links.remove'))}" data-act="remove" data-i="${i}">✕</button>
      </span>`;
    const thumb = `<span class="link-thumb" style="background:${k.bg}">${k.icon}${tag}</span>`;
    const body = `${thumb}<span class="link-cap">${caption}<span>${escapeHtml(url ? linkHost(url) : t('links.noUrl'))}</span></span>`;
    return url && renamingLink !== i
      ? `<div class="link-tile">${acts}<a href="${escapeHtml(url)}" target="_blank" rel="noopener">${body}</a></div>`
      : `<div class="link-tile">${acts}${body}</div>`;
  }).join('') + (readonly ? '' : `<button type="button" class="link-add-tile" data-act="add"><span>＋</span>${escapeHtml(t('links.add'))}</button>`);
  grid.querySelectorAll('[data-act]').forEach(b => b.addEventListener('click', e => {
    e.preventDefault();
    e.stopPropagation();
    const i = Number(b.dataset.i);
    if (b.dataset.act === 'add') showLinkAddForm();
    else if (b.dataset.act === 'remove') { formLinks.splice(i, 1); renamingLink = -1; renderLinkTiles(); }
    else { renamingLink = i; renderLinkTiles(); }
  }));
  if (renamingLink >= 0) {
    const input = document.getElementById('linkRename' + renamingLink);
    input.focus();
    input.select();
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); input.blur(); }
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); renamingLink = -1; renderLinkTiles(); }
    });
    input.addEventListener('blur', () => {
      if (renamingLink < 0) return;
      formLinks[renamingLink].title = input.value.trim();
      renamingLink = -1;
      renderLinkTiles();
    });
  }
}

function showLinkAddForm() {
  document.getElementById('linkAddForm').hidden = false;
  document.getElementById('inputLinkUrl').focus();
}

function hideLinkAddForm() {
  document.getElementById('linkAddForm').hidden = true;
  document.getElementById('inputLinkUrl').value = '';
  document.getElementById('inputLinkTitle').value = '';
}

function addLinkFromForm() {
  const url = document.getElementById('inputLinkUrl').value.trim();
  const title = document.getElementById('inputLinkTitle').value.trim();
  if (!safeUrl(url)) { showToast(t('links.invalid'), true); return; }
  formLinks.push({ title, url });
  hideLinkAddForm();
  renderLinkTiles();
}

/** Provenance (« Tasks de Paul »), cliquable vers l'élément d'origine quand le lien est connu. */
function sourceLink(task) {
  const url = safeUrl(task.sourceUrl);
  const text = sourceText(task);
  if (!url && !text) return '';
  const title = [task.tasksAccount ? t('source.account', { email: task.tasksAccount }) : '', url ? t('source.open') : ''].filter(Boolean).join(' · ');
  if (url) return `<a class="source-link" href="${escapeHtml(url)}" target="_blank" rel="noopener" title="${escapeHtml(title)}">🔗 ${escapeHtml(text)}</a>`;
  return `<span class="badge-item source-link" title="${escapeHtml(title)}">${escapeHtml(text)}</span>`;
}

function sourceText(task) {
  if (!task.tasksAccount) return task.source || '';
  const first = String(task.tasksAccount).split('@')[0].split(/[._-]+/)[0] || task.tasksAccount;
  return t('source.tasksOf', { name: first.charAt(0).toUpperCase() + first.slice(1) });
}

// --- Divers ---------------------------------------------------------------------

let toastTimer = null;
function showToast(message, isError) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.style.background = isError ? '#dc2626' : '#1f2937';
  toast.style.display = 'block';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.style.display = 'none'; }, isError ? 6000 : 3000);
}

// --- Aide : guide d'utilisation (ui/help.md, rendu côté serveur dans la page) ---

function helpUrl() {
  const base = typeof BOOT !== 'undefined' && BOOT.appUrl ? BOOT.appUrl : '';
  return base ? base + (base.indexOf('?') >= 0 ? '&' : '?') + 'page=aide' : '';
}

function openHelp() {
  document.getElementById('userMenu').classList.remove('open');
  document.getElementById('helpModal').classList.add('active');
  document.getElementById('helpDoc').focus({ preventScroll: true });
}

function closeHelp() {
  document.getElementById('helpModal').classList.remove('active');
}

/** Section du sommaire en cours de lecture : la dernière dont le titre est passé en haut. */
function markHelpSection() {
  const doc = document.getElementById('helpDoc');
  const top = doc.getBoundingClientRect().top + 24;
  let current = '';
  doc.querySelectorAll('[data-help-lang]:not([hidden]) h2[id]').forEach(h => { if (h.getBoundingClientRect().top <= top) current = h.id; });
  document.querySelectorAll('#helpToc [data-help-lang]:not([hidden]) a').forEach(a => a.classList.toggle('active', a.getAttribute('data-help-anchor') === current));
}

/** Le guide et les notes de version existent en français et en anglais (main.ts) : on montre la langue choisie. */
function applyHelpLang() {
  document.querySelectorAll('#helpToc [data-help-lang], #helpDoc [data-help-lang], #releasesDoc [data-help-lang]').forEach(el => {
    el.hidden = el.getAttribute('data-help-lang') !== currentLang;
  });
}

function isTypingTarget(el) {
  return !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
}

function wireHelp() {
  const link = document.getElementById('helpNewTab');
  const url = helpUrl();
  link.hidden = !url;
  if (url) link.href = url;
  document.getElementById('helpDoc').tabIndex = -1;
  document.getElementById('helpButton').addEventListener('click', openHelp);
  document.getElementById('btnCloseHelp').addEventListener('click', closeHelp);
  document.getElementById('helpModal').addEventListener('mousedown', e => { if (e.target.id === 'helpModal') closeHelp(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && document.getElementById('helpModal').classList.contains('active')) closeHelp();
    // Touche « ? » hors saisie : le bouton a quitté la barre d'outils pour le menu de l'avatar.
    if (e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey && !isTypingTarget(e.target) && !document.querySelector('.modal-overlay.active')) {
      e.preventDefault();
      openHelp();
    }
  });
  // Les ancres défilent dans le panneau : avec <base target="_top">, un href="#…" quitterait l'appli.
  document.getElementById('helpModal').addEventListener('click', e => {
    const a = e.target.closest('[data-help-anchor]');
    if (!a) return;
    e.preventDefault();
    // Les deux langues ont des titres en commun (« Google Tasks »…) : on cherche dans celle affichée.
    const target = document.querySelector('#helpDoc [data-help-lang]:not([hidden]) [id="' + a.getAttribute('data-help-anchor') + '"]');
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  document.getElementById('helpDoc').addEventListener('scroll', markHelpSection);
}

// --- Nouveautés : notes de version (ui/releases.md, rendues côté serveur dans la page) ---

const RELEASES_SEEN_KEY = 'myassistant.projects.releasesSeen';

function releasesLatest() {
  return typeof BOOT !== 'undefined' && BOOT.releasesLatest ? Number(BOOT.releasesLatest) : 0;
}

/** Dernier numéro de notes vu dans ce navigateur ; 0 au premier passage, pour faire découvrir la page. */
function releasesSeen() {
  return Number(readStored(RELEASES_SEEN_KEY)) || 0;
}

/** Pastille sur l'avatar et sur l'entrée du menu tant que les notes ont un numéro pas encore vu. */
function showReleasesBadge() {
  const unseen = !EMBED && releasesLatest() > releasesSeen();
  document.querySelector('.user-anchor').classList.toggle('has-news', unseen);
  document.getElementById('releasesButton').classList.toggle('has-news', unseen);
  document.getElementById('releasesButton').title = unseen ? t('releases.badge') : '';
}

function openReleases() {
  const seen = releasesSeen();
  // Repère les lignes arrivées depuis la dernière visite (numéros entre parenthèses en fin de ligne).
  document.querySelectorAll('#releasesDoc li').forEach(li => {
    const tail = /\(((?:#\d+(?:,\s*)?)+)\)\s*$/.exec(li.textContent);
    const numbers = tail ? (tail[1].match(/\d+/g) || []).map(Number) : [];
    li.classList.toggle('release-new', seen > 0 && numbers.some(n => n > seen));
  });
  document.getElementById('userMenu').classList.remove('open');
  document.getElementById('releasesModal').classList.add('active');
  document.getElementById('releasesDoc').focus({ preventScroll: true });
  if (releasesLatest()) writeStored(RELEASES_SEEN_KEY, String(releasesLatest()));
  showReleasesBadge();
}

function closeReleases() {
  document.getElementById('releasesModal').classList.remove('active');
}

function wireReleases() {
  document.getElementById('releasesDoc').tabIndex = -1;
  document.getElementById('releasesButton').addEventListener('click', openReleases);
  document.getElementById('btnCloseReleases').addEventListener('click', closeReleases);
  document.getElementById('releasesModal').addEventListener('mousedown', e => { if (e.target.id === 'releasesModal') closeReleases(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && document.getElementById('releasesModal').classList.contains('active')) closeReleases();
  });
  showReleasesBadge();
}

function escapeHtml(str) {
  if (str === undefined || str === null || str === '') return '';
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function wireEvents() {
  document.querySelectorAll('.lang-btn').forEach(b => b.addEventListener('click', () => setLang(b.getAttribute('data-lang'))));
  document.getElementById('projectSelect').addEventListener('change', e => openProject(e.target.value));
  document.getElementById('filterSearch').addEventListener('input', e => { filters.search = e.target.value; updateFilterCount(); render(); });
  document.getElementById('btnFilters').addEventListener('click', e => { e.stopPropagation(); toggleQueryPanel(); });
  document.getElementById('btnCloseQuery').addEventListener('click', () => toggleQueryPanel(false));
  document.getElementById('btnAddCondition').addEventListener('click', () => { filters.rows.push(newQueryRow()); renderQueryRows(); });
  document.getElementById('queryPicker').addEventListener('click', e => e.stopPropagation());
  document.getElementById('queryPanel').addEventListener('click', e => { e.stopPropagation(); closeValuePicker(); });
  document.addEventListener('click', () => { closeValuePicker(); toggleQueryPanel(false); });
  document.getElementById('btnClearFilters').addEventListener('click', () => {
    const search = filters.search;
    clearFilters();
    filters.search = search; // « Tout effacer » vide le panneau, pas la recherche de cartes
    document.getElementById('filterSearch').value = search;
    renderFilters();
    render();
  });
  document.getElementById('subtaskMode').addEventListener('change', e => { prefs.subtaskMode = e.target.value; savePrefs(); render(); });
  document.getElementById('sortSelect').addEventListener('change', e => { prefs.sort = e.target.value; savePrefs(); render(); });
  document.getElementById('btnKanbanView').addEventListener('click', () => switchView('kanban'));
  document.getElementById('btnGanttView').addEventListener('click', () => switchView('gantt'));
  document.getElementById('btnNetworkView').addEventListener('click', () => switchView('network'));
  wireTemplates();
  document.getElementById('btnTemplatesBack').addEventListener('click', () => setTemplateSpace(false));
  document.getElementById('btnNewTask').addEventListener('click', () => openTaskForCreate({ parentId: drillParent() ? drillParent().id : '' }));
  document.getElementById('btnCfHideEmpty').addEventListener('click', toggleCfHideEmpty);
  document.getElementById('btnCfAdd').addEventListener('click', toggleCfAddRow);
  document.getElementById('inputCfShow').addEventListener('change', e => { const id = e.target.value; if (id) setFieldActive(id, true); });
  document.getElementById('btnCfCreate').addEventListener('click', createCustomField);
  document.getElementById('inputCfName').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); createCustomField(); } });
  document.getElementById('inputCfType').addEventListener('change', syncCfTypeOptions);
  document.getElementById('customFieldsGrid').addEventListener('input', syncCustomFieldsHead);
  document.getElementById('customFieldsGrid').addEventListener('change', syncCustomFieldsHead);
  document.getElementById('customFieldsBox').addEventListener('toggle', e => {
    if (prefs.cfClosed === !e.target.open) return;
    prefs.cfClosed = !e.target.open;
    savePrefs();
  });
  document.getElementById('inputTemplateOnly').addEventListener('change', e => {
    document.getElementById('btnSaveTask').textContent = t(e.target.checked ? 'template.create' : 'action.create');
  });

  document.getElementById('btnCloseTask').addEventListener('click', closeTask);
  document.getElementById('btnCancelTask').addEventListener('click', closeTask);
  wireDuration();
  wireDates();
  wireRecurrence();
  wireDeps();
  document.getElementById('btnSaveTask').addEventListener('click', saveTask);
  document.getElementById('btnDeleteTask').addEventListener('click', () => deleteCurrentTask(false));
  document.getElementById('btnRemoveTask').addEventListener('click', () => deleteCurrentTask(true));
  document.getElementById('taskModal').addEventListener('mousedown', e => { if (e.target.id === 'taskModal') closeTask(); });
  document.getElementById('inputInPlanning').addEventListener('change', e => {
    // Mise au planning : l'échéance devient la fin (et le début, s'il manque ou la dépasse).
    // Retrait : la fin devient l'échéance, pour que la ligne Dates montre la même plage.
    const due = document.getElementById('inputDue');
    const end = document.getElementById('inputEnd');
    const start = document.getElementById('inputStart');
    if (e.target.checked && due.value && !end.disabled) {
      end.value = due.value;
      if (!start.value || start.value > due.value) start.value = due.value;
      syncDuration();
    } else if (!e.target.checked && end.value) due.value = end.value;
    renderPlanningBox();
  });
  // Un jalon n'a pas de durée (0 jour, comme dans MS Project) : sa fin est son début.
  document.getElementById('inputMilestone').addEventListener('change', () => { syncMilestone(); renderPlanningBox(); });
  document.getElementById('inputNewSubtask').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addSubtask(); } });
  document.getElementById('btnAddComment').addEventListener('click', addComment);
  document.querySelectorAll('#addActions [data-add]').forEach(btn => btn.addEventListener('click', () =>
    revealSection({ fields: 'fields', subtask: 'subtasks', deps: 'deps', link: 'links', repeat: 'recurrence' }[btn.dataset.add])));
  document.getElementById('btnMoveTask').addEventListener('click', () => {
    const row = document.getElementById('parentRow');
    row.hidden = !row.hidden;
    if (!row.hidden) document.getElementById('inputParent').focus();
  });
  document.querySelectorAll('#activityTabs [data-feed]').forEach(btn => btn.addEventListener('click', () => setActivityFeed(btn.dataset.feed)));
  document.getElementById('inputComment').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) addComment(); });
  document.getElementById('btnAddLink').addEventListener('click', addLinkFromForm);
  ['inputLinkUrl', 'inputLinkTitle'].forEach(id => document.getElementById(id).addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); addLinkFromForm(); }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); hideLinkAddForm(); }
  }));
  document.getElementById('inputTitle').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); saveTask(); } });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    // La fenêtre des modèles et le menu « ⋯ » passent devant la fiche : Échap les ferme d'abord.
    if (!document.getElementById('datePop').hidden) closeDatePop();
    else if (document.getElementById('templateModal').classList.contains('active')) closeTemplates();
    else if (!document.getElementById('taskMenu').hidden) closeTaskMenu();
    else if (document.getElementById('taskModal').classList.contains('active')) closeTask();
  });
}

boot();
