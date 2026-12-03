// Administration de `projects` (DECISIONS.md D-030) : projets et leurs membres
// et tags, utilisateurs de l'application, modèle des classeurs. Chaque appel
// est revérifié côté serveur ; la page ne fait que masquer ce qui serait refusé.

const LANG_STORAGE_KEY = 'myassistant_lang';
const STRINGS = {
  fr: {
    'admin.title': 'Administration',
    'admin.back': '← Retour aux projets',
    'admin.help': 'Aide : guide d\'utilisation (nouvel onglet)',
    'admin.loading': 'Chargement…',
    'busy.loading': 'Chargement…',
    'busy.saving': 'Enregistrement…',
    'admin.projects': 'Projets',
    'admin.app': 'Application',
    'admin.pickSection': 'Choisis une entrée dans le menu.',
    'admin.projectsHint': 'Un projet = un classeur partagé dans Drive. Choisis-en un pour gérer ses membres et ses tags.',
    'admin.codePlaceholder': 'Code (vide : PRJ-00001…)',
    'admin.projectNamePlaceholder': 'Nom du projet',
    'admin.createProject': 'Créer le projet',
    'admin.projectCreated': 'Projet {code} créé.',
    'admin.noProjects': 'Aucun projet que tu administres.',
    'admin.openSheet': 'Ouvrir le classeur',
    'admin.openBoard': 'Ouvrir le tableau',
    'admin.members': 'Membres',
    'admin.membersHint': 'Le rôle est aussi appliqué au partage Drive du classeur : éditeur pour admin et éditeur, lecteur sinon.',
    'auth.missing': 'Ton compte ({email}) n\'a pas autorisé MyAssistant à ouvrir les classeurs Google Sheets et Drive : une case a sans doute été décochée sur l\'écran d\'autorisation de Google. Ce n\'est pas un problème de partage. Clique sur le lien ci-dessous, coche toutes les cases (« Tout sélectionner »), puis recharge la page.',
    'auth.button': 'Autoriser l\'accès',
    'admin.notManager': 'Seuls les admins de ce projet voient et gèrent ses membres.',
    'admin.noMembers': 'Aucun membre pour l\'instant.',
    'admin.addMember': 'Inscrire',
    'admin.notify': 'Envoyer une invitation',
    'admin.notifyTitle': 'Un e-mail de ta part : le projet, son rôle et le lien direct vers l\'appli. Sans cette case, aucun e-mail ne part.',
    'admin.pickUser': 'Utilisateur…',
    'admin.noUserLeft': 'Tous les utilisateurs actifs sont déjà membres.',
    'admin.remove': 'Retirer',
    'admin.confirmRemoveMember': 'Retirer {email} de ce projet (et du partage du classeur) ?',
    'admin.tags': 'Tags',
    'admin.tagsHint': 'Proposés sur les cartes du projet. Un tag retiré reste sur les cartes qui l\'ont déjà.',
    'admin.tagPlaceholder': 'Nouveau tag',
    'admin.addTag': 'Ajouter',
    'admin.noTags': 'Aucun tag.',
    'admin.confirmRemoveTag': 'Retirer le tag « {name} » ?',
    'admin.changeColor': 'Changer la couleur',
    'admin.customColor': 'Couleur personnalisée',
    'admin.fields': 'Champs personnalisés',
    'admin.fieldsHint': 'Proposés dans la fiche de chaque tâche du projet, et dans la recherche avancée. Un champ retiré garde ses valeurs dans le classeur, mais n\'est plus affiché. Le type ne change plus une fois le champ créé.',
    'admin.fieldName': 'Nom',
    'admin.fieldType': 'Type',
    'admin.fieldOptions': 'Valeurs de la liste',
    'admin.fieldOnCard': 'Sur la carte',
    'admin.fieldPlaceholder': 'Nouveau champ',
    'admin.optionsPlaceholder': 'Valeurs, séparées par des virgules',
    'admin.addField': 'Ajouter',
    'admin.noFields': 'Aucun champ.',
    'admin.moveUp': 'Monter',
    'admin.moveDown': 'Descendre',
    'admin.confirmRemoveField': 'Retirer le champ « {name} » ? Ses valeurs restent dans le classeur mais ne sont plus affichées.',
    'ftype.text': 'Texte', 'ftype.number': 'Nombre', 'ftype.date': 'Date', 'ftype.select': 'Liste', 'ftype.checkbox': 'Case à cocher',
    'admin.description': 'Description',
    'admin.descriptionHint': 'Objectif, périmètre, jalons clés, acteurs, acronymes : ce texte s\'affiche en tête de l\'onglet README du classeur, avec la description des onglets et des colonnes. Donne le classeur à Gemini (avec @) : il lit cet onglet pour comprendre le projet. Tous les membres le voient, lecteurs compris : rien de confidentiel.',
    'admin.descriptionPlaceholder': 'Objectif :\nPérimètre :\nJalons clés :\nActeurs :\nAcronymes :',
    'admin.descriptionEmpty': '(vide)',
    'admin.workingDays': 'Jours travaillés',
    'admin.workingDaysHint': 'Durées et décalages des liens du Gantt se comptent en jours travaillés. Les dates déjà posées ne bougent pas ; le changement compte à la prochaine modification du planning.',
    'admin.weekdays': 'Lun,Mar,Mer,Jeu,Ven,Sam,Dim',
    'admin.identity': 'Nom et couleur',
    'admin.identityHint': 'Le nom et la couleur s\'affichent dans la liste des projets et dans les e-mails. Le code ne change pas : il figure dans les liens déjà envoyés, devant le titre des tâches dans Google Tasks et dans le nom du classeur.',
    'admin.domainRead': 'Lecture par tout le domaine',
    'admin.domainReadOn': '(ouvert)',
    'admin.domainReadLabel': 'Toute personne du domaine peut consulter ce projet en lecture',
    'admin.domainReadHint': 'Pour un Gantt intégré dans un Google Site, par exemple. Le classeur du projet (et le classeur central, qui liste les projets) passe en « Toute personne du domaine disposant du lien », en lecture, sans aucun e-mail envoyé. Quiconque l\'ouvre devient Lecteur, inscrit ou non, sauf un utilisateur désactivé ; il peut aussi ouvrir le classeur brut s\'il en a le lien.',
    'admin.domainReadConfirm': 'Ouvrir « {name} » en lecture à tout le domaine ?',
    'admin.save': 'Enregistrer',
    'admin.users': 'Utilisateurs',
    'admin.usersHint': 'Les personnes qui peuvent utiliser l\'application. Un administrateur gère tout et voit tous les projets ; un membre ne voit que ceux où il est inscrit.',
    'admin.email': 'Email',
    'admin.name': 'Nom',
    'admin.role': 'Rôle',
    'admin.active': 'Actif',
    'admin.emailPlaceholder': 'adresse@domaine.com (ou un nom, pour chercher)',
    'admin.namePlaceholder': 'Nom (facultatif)',
    'admin.addUser': 'Ajouter',
    'admin.repairAccess': 'Réparer les accès',
    'admin.repairAccessHint': 'Partage le classeur central à chaque utilisateur actif, et chaque classeur projet à ses membres, quand Google ne le fait plus (ajout à la main dans le classeur, partage retiré dans Drive). N\'enlève rien, n\'envoie aucun e-mail.',
    'admin.repairAccessNone': 'Tous les accès étaient déjà en place.',
    'admin.repairAccessDone': '{n} partage(s) ajouté(s).',
    'admin.workbooks': 'Modèle des classeurs',
    'admin.workbooksHint': 'Après une mise à jour de l\'application, ajoute les colonnes et onglets manquants dans les classeurs projet. Rien n\'est jamais supprimé.',
    'admin.check': 'Vérifier les classeurs',
    'admin.upgrade': 'Tout mettre à jour',
    'admin.project': 'Projet',
    'admin.version': 'Version',
    'admin.state': 'État',
    'admin.upToDate': 'À jour',
    'admin.missing': 'Manque : {list}',
    'admin.behind': 'Version {version} → {target}',
    'admin.applied': 'Mis à jour : {list}',
    'admin.backups': 'Sauvegardes',
    'admin.backupsHint': 'Une copie du classeur central et de chaque classeur projet, dans un dossier daté. Les plus anciennes vont à la corbeille de Drive.',
    'admin.backupNightly': 'Sauvegarder chaque nuit',
    'admin.backupKeep': 'Garder les',
    'admin.backupKeepSuffix': 'dernières',
    'admin.backupNow': 'Sauvegarder maintenant',
    'admin.backupOn': 'Sauvegarde automatique : chaque nuit vers {hour} h, par le compte {owner}.',
    'admin.backupOnMine': 'Sauvegarde automatique : chaque nuit vers {hour} h, par ton compte.',
    'admin.backupOff': 'Sauvegarde automatique : coupée.',
    'admin.settings': 'Paramètres',
    'admin.projectsFolderTitle': 'Dossier des nouveaux projets',
    'admin.newProjectFolder': 'Classeur créé dans :',
    'admin.newProjectFolderChange': 'Changer de dossier pour ce projet',
    'admin.newProjectFolderPlaceholder': 'Lien d\'un dossier Drive pour ce projet (vide : dossier par défaut)',
    'admin.projectsFolder': 'Les nouveaux projets sont créés dans :',
    'admin.projectsFolderPlaceholder': 'Lien d\'un dossier Drive (vide : dossier du classeur central)',
    'admin.projectsFolderLost': 'Le dossier choisi ne s\'ouvre plus avec ton compte : les projets sont créés à côté du classeur central.',
    'admin.projectsFolderHint': 'Dossier par défaut de chaque nouveau projet ; « Nouveau projet » permet d\'en choisir un autre pour un projet donné. Vide : le dossier du classeur central. Les projets existants ne bougent pas : tu peux les déplacer dans Drive, leurs liens et leurs partages restent valables (dans un Drive partagé, seuls les gestionnaires peuvent déplacer).',
    'admin.backupFolderTitle': 'Dossier des sauvegardes',
    'admin.backupFolderMoved': 'Le dossier des sauvegardes se règle dans Paramètres.',
    'admin.backupFolder': 'Dossier des sauvegardes :',
    'admin.backupFolderNone': 'créé à côté du classeur central à la première sauvegarde',
    'admin.backupFolderPlaceholder': 'Lien d\'un autre dossier Drive (vide : à côté du classeur central)',
    'admin.backupFolderSave': 'Changer de dossier',
    'admin.backupFolderHint': 'Mieux vaut un dossier hors du Drive partagé des classeurs : une sauvegarde rangée au même endroit disparaît avec lui. Les sauvegardes déjà faites restent dans l\'ancien dossier. Ce dossier contient les données de tous les projets : ne le partage qu\'aux administrateurs.',
    'admin.backupLast': 'Dernière sauvegarde : {date} par {by}, {count} classeurs copiés.',
    'admin.backupLastErrors': 'Dernière sauvegarde incomplète ({date}) : {errors}',
    'admin.backupDone': 'Sauvegarde faite : {count} classeurs copiés.',
    'admin.backupList': 'Sauvegardes gardées',
    'admin.restoreHint': 'Restaurer remet les tâches, tags, activité, versions, champs et réglages du projet tels qu\'ils étaient, dans le même classeur : les liens, les partages et les membres ne changent pas. L\'état d\'avant est d\'abord copié dans le dossier des sauvegardes.',
    'admin.backupDate': 'Date',
    'admin.backupComplete': 'Complète',
    'admin.backupPartial': 'Incomplète',
    'admin.restore': 'Restaurer un projet',
    'admin.restoreBtn': 'Restaurer',
    'admin.restorePick': 'Projet…',
    'admin.confirmRestore': 'Remettre le projet {code} tel qu\'il était le {date} ? Tout ce qui a été fait depuis dans ce projet (cartes, commentaires, versions) sera remplacé. Une copie de l\'état actuel est gardée dans le dossier des sauvegardes.',
    'admin.restored': 'Projet {code} restauré. Copie de l\'état d\'avant : {url}',
    'admin.noBackups': 'Aucune sauvegarde pour l\'instant.',
    'admin.saved': 'Enregistré.',
    'mailAuth.memberAdded': 'Membre inscrit, mais l\'invitation n\'est pas partie : retire-le puis réajoute-le une fois l\'envoi autorisé.',
    'mailAuth.text': 'Ton compte n\'a pas encore autorisé MyAssistant à envoyer des e-mails. Clique sur « Autoriser l\'envoi d\'e-mails », accepte l\'écran Google (tu peux tout cocher), puis recommence.',
    'mailAuth.button': 'Autoriser l\'envoi d\'e-mails',
    'mailAuth.close': 'Fermer',
    'role.admin': 'Administrateur',
    'role.member': 'Membre',
    'prole.admin': 'Admin du projet',
    'prole.editor': 'Éditeur',
    'prole.viewer': 'Lecteur',
    'error': 'Erreur : {message}'
  },
  en: {
    'admin.title': 'Administration',
    'admin.back': '← Back to projects',
    'admin.help': 'Help: user guide, in French (new tab)',
    'admin.loading': 'Loading…',
    'busy.loading': 'Loading…',
    'busy.saving': 'Saving…',
    'admin.projects': 'Projects',
    'admin.app': 'Application',
    'admin.pickSection': 'Pick an entry in the menu.',
    'admin.projectsHint': 'A project is a workbook shared in Drive. Pick one to manage its members and tags.',
    'admin.codePlaceholder': 'Code (empty: PRJ-00001…)',
    'admin.projectNamePlaceholder': 'Project name',
    'admin.createProject': 'Create project',
    'admin.projectCreated': 'Project {code} created.',
    'admin.noProjects': 'No project you administer.',
    'admin.openSheet': 'Open the workbook',
    'admin.openBoard': 'Open the board',
    'admin.members': 'Members',
    'admin.membersHint': 'The role is also applied to the workbook\'s Drive sharing: editor for admins and editors, viewer otherwise.',
    'auth.missing': 'Your account ({email}) has not allowed MyAssistant to open Google Sheets and Drive files: a box was probably unticked on Google\'s authorization screen. This is not a sharing problem. Click the link below, tick every box ("Select all"), then reload the page.',
    'auth.button': 'Allow access',
    'admin.notManager': 'Only this project\'s admins see and manage its members.',
    'admin.noMembers': 'No members yet.',
    'admin.addMember': 'Add',
    'admin.notify': 'Send an invitation',
    'admin.notifyTitle': 'An e-mail from you: the project, their role and a direct link to the app. Unchecked, no e-mail is sent.',
    'admin.pickUser': 'User…',
    'admin.noUserLeft': 'Every active user is already a member.',
    'admin.remove': 'Remove',
    'admin.confirmRemoveMember': 'Remove {email} from this project (and from the workbook\'s sharing)?',
    'admin.tags': 'Tags',
    'admin.tagsHint': 'Offered on the project\'s cards. A removed tag stays on cards that already have it.',
    'admin.tagPlaceholder': 'New tag',
    'admin.addTag': 'Add',
    'admin.noTags': 'No tags.',
    'admin.confirmRemoveTag': 'Remove tag "{name}"?',
    'admin.fields': 'Custom fields',
    'admin.fieldsHint': 'Shown on every task form of the project, and in the advanced search. A removed field keeps its values in the workbook but is no longer shown. The type cannot change once the field is created.',
    'admin.fieldName': 'Name',
    'admin.fieldType': 'Type',
    'admin.fieldOptions': 'List values',
    'admin.fieldOnCard': 'On the card',
    'admin.fieldPlaceholder': 'New field',
    'admin.optionsPlaceholder': 'Values, separated by commas',
    'admin.addField': 'Add',
    'admin.noFields': 'No fields.',
    'admin.moveUp': 'Move up',
    'admin.moveDown': 'Move down',
    'admin.confirmRemoveField': 'Remove field "{name}"? Its values stay in the workbook but are no longer shown.',
    'ftype.text': 'Text', 'ftype.number': 'Number', 'ftype.date': 'Date', 'ftype.select': 'List', 'ftype.checkbox': 'Checkbox',
    'admin.changeColor': 'Change colour',
    'admin.customColor': 'Custom colour',
    'admin.description': 'Description',
    'admin.descriptionHint': 'Goal, scope, key milestones, stakeholders, acronyms: this text opens the README tab of the workbook, followed by a description of the tabs and columns. Give the workbook to Gemini (with @): it reads this tab to understand the project. Every member sees it, viewers included: nothing confidential.',
    'admin.descriptionPlaceholder': 'Goal:\nScope:\nKey milestones:\nStakeholders:\nAcronyms:',
    'admin.descriptionEmpty': '(empty)',
    'admin.workingDays': 'Working days',
    'admin.workingDaysHint': 'Gantt durations and link lags count working days. Dates already set do not move; the change applies at the next planning edit.',
    'admin.weekdays': 'Mon,Tue,Wed,Thu,Fri,Sat,Sun',
    'admin.identity': 'Name and colour',
    'admin.identityHint': 'The name and colour show in the project list and in e-mails. The code does not change: it appears in links already sent, before task titles in Google Tasks and in the workbook\'s name.',
    'admin.domainRead': 'Read access for the whole domain',
    'admin.domainReadOn': '(open)',
    'admin.domainReadLabel': 'Anyone in the domain can view this project',
    'admin.domainReadHint': 'For a Gantt embedded in a Google Site, for instance. The project workbook (and the central workbook, which lists projects) switches to "Anyone in the domain with the link", view only, with no email sent. Whoever opens it becomes a Viewer, registered or not, except a deactivated user; they can also open the raw workbook if they have its link.',
    'admin.domainReadConfirm': 'Open "{name}" read-only to the whole domain?',
    'admin.save': 'Save',
    'admin.users': 'Users',
    'admin.usersHint': 'People who can use the app. An administrator manages everything and sees every project; a member only sees the projects they belong to.',
    'admin.email': 'Email',
    'admin.name': 'Name',
    'admin.role': 'Role',
    'admin.active': 'Active',
    'admin.emailPlaceholder': 'name@domain.com (or a name, to search)',
    'admin.namePlaceholder': 'Name (optional)',
    'admin.addUser': 'Add',
    'admin.repairAccess': 'Repair access',
    'admin.repairAccessHint': 'Shares the central workbook with every active user, and each project workbook with its members, when Google no longer does (added by hand in the workbook, share removed in Drive). Removes nothing, sends no e-mail.',
    'admin.repairAccessNone': 'All access was already in place.',
    'admin.repairAccessDone': '{n} share(s) added.',
    'admin.workbooks': 'Workbook model',
    'admin.workbooksHint': 'After an app update, adds the missing columns and tabs to the project workbooks. Nothing is ever deleted.',
    'admin.check': 'Check workbooks',
    'admin.upgrade': 'Update all',
    'admin.project': 'Project',
    'admin.version': 'Version',
    'admin.state': 'State',
    'admin.upToDate': 'Up to date',
    'admin.missing': 'Missing: {list}',
    'admin.behind': 'Version {version} → {target}',
    'admin.applied': 'Updated: {list}',
    'admin.backups': 'Backups',
    'admin.backupsHint': 'A copy of the central workbook and of every project workbook, in a dated folder. The oldest go to the Drive trash.',
    'admin.backupNightly': 'Back up every night',
    'admin.backupKeep': 'Keep the last',
    'admin.backupKeepSuffix': '',
    'admin.backupNow': 'Back up now',
    'admin.backupOn': 'Automatic backup: every night around {hour}:00, by the account {owner}.',
    'admin.backupOnMine': 'Automatic backup: every night around {hour}:00, by your account.',
    'admin.backupOff': 'Automatic backup: off.',
    'admin.settings': 'Settings',
    'admin.projectsFolderTitle': 'Folder for new projects',
    'admin.newProjectFolder': 'Workbook created in:',
    'admin.newProjectFolderChange': 'Change folder for this project',
    'admin.newProjectFolderPlaceholder': 'Link to a Drive folder for this project (empty: default folder)',
    'admin.projectsFolder': 'New projects are created in:',
    'admin.projectsFolderPlaceholder': 'Link to a Drive folder (empty: the central workbook\'s folder)',
    'admin.projectsFolderLost': 'The chosen folder no longer opens with your account: projects are created next to the central workbook.',
    'admin.projectsFolderHint': 'Default folder for every new project; "New project" lets you pick another one for a given project. Empty: the central workbook\'s folder. Existing projects do not move: you can move them in Drive, their links and sharing stay valid (in a shared drive, only managers can move files).',
    'admin.backupFolderTitle': 'Backup folder',
    'admin.backupFolderMoved': 'The backup folder is set in Settings.',
    'admin.backupFolder': 'Backup folder:',
    'admin.backupFolderNone': 'created next to the central workbook on the first backup',
    'admin.backupFolderPlaceholder': 'Link to another Drive folder (empty: next to the central workbook)',
    'admin.backupFolderSave': 'Change folder',
    'admin.backupFolderHint': 'A folder outside the workbooks\' shared drive is safer: a backup stored in the same place disappears with it. Backups already made stay in the old folder. This folder holds every project\'s data: share it with admins only.',
    'admin.backupLast': 'Last backup: {date} by {by}, {count} workbooks copied.',
    'admin.backupLastErrors': 'Last backup incomplete ({date}): {errors}',
    'admin.backupDone': 'Backup done: {count} workbooks copied.',
    'admin.backupList': 'Backups kept',
    'admin.restoreHint': 'Restoring puts the project\'s tasks, tags, activity, versions, fields and settings back as they were, in the same workbook: links, sharing and members do not change. The current state is first copied into the backup folder.',
    'admin.backupDate': 'Date',
    'admin.backupComplete': 'Complete',
    'admin.backupPartial': 'Incomplete',
    'admin.restore': 'Restore a project',
    'admin.restoreBtn': 'Restore',
    'admin.restorePick': 'Project…',
    'admin.confirmRestore': 'Put project {code} back as it was on {date}? Everything done in this project since then (cards, comments, versions) will be replaced. A copy of the current state is kept in the backup folder.',
    'admin.restored': 'Project {code} restored. Copy of the previous state: {url}',
    'admin.noBackups': 'No backup yet.',
    'admin.saved': 'Saved.',
    'mailAuth.memberAdded': 'Member added, but the invitation was not sent: remove and add them again once sending is allowed.',
    'mailAuth.text': 'Your account has not yet allowed MyAssistant to send e-mails. Click « Allow sending e-mails », accept Google\'s screen (you can tick everything), then try again.',
    'mailAuth.button': 'Allow sending e-mails',
    'mailAuth.close': 'Close',
    'role.admin': 'Administrator',
    'role.member': 'Member',
    'prole.admin': 'Project admin',
    'prole.editor': 'Editor',
    'prole.viewer': 'Viewer',
    'error': 'Error: {message}'
  }
};

let currentLang = 'fr';
try { currentLang = localStorage.getItem(LANG_STORAGE_KEY) || (navigator.language && navigator.language.indexOf('fr') === 0 ? 'fr' : 'en'); } catch (e) { /* stockage indisponible */ }

function t(key, vars) {
  let s = (STRINGS[currentLang] && STRINGS[currentLang][key]) || STRINGS.fr[key] || key;
  Object.keys(vars || {}).forEach(k => { s = s.split('{' + k + '}').join(String(vars[k])); });
  return s;
}

function applyTranslations() {
  document.documentElement.lang = currentLang;
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.getAttribute('data-i18n')); });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => { el.placeholder = t(el.getAttribute('data-i18n-placeholder')); });
  document.querySelectorAll('[data-i18n-title]').forEach(el => { el.title = t(el.getAttribute('data-i18n-title')); });
  document.querySelectorAll('.lang-btn').forEach(b => b.classList.toggle('active', b.getAttribute('data-lang') === currentLang));
}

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
  // Repli rare : l'envoi a échoué après l'inscription (le serveur vérifie l'autorisation avant).
  if (link !== null) { showMailAuth(link, message.indexOf('Membre inscrit') >= 0 ? t('mailAuth.memberAdded') : ''); return; }
  showToast(t('error', { message }), true);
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

function escapeHtml(str) {
  if (str === undefined || str === null || str === '') return '';
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

let toastTimer = null;
function showToast(message, isError) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.style.background = isError ? '#dc2626' : '#1f2937';
  toast.style.display = 'block';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.style.display = 'none'; }, isError ? 6000 : 3000);
}

function appUrl(params) {
  const base = typeof BOOT !== 'undefined' && BOOT.appUrl ? BOOT.appUrl : '';
  const q = Object.keys(params || {}).map(k => k + '=' + encodeURIComponent(params[k])).join('&');
  return base + (q ? (base.indexOf('?') >= 0 ? '&' : '?') + q : '');
}

// --- État -----------------------------------------------------------------------

let sessionInfo = null;
let users = [];
let selected = null; // ProjectInfo du projet ouvert
let tags = [];
let fields = [];
let description = ''; // description du projet ouvert (onglet Settings)
const FIELD_TYPES = ['text', 'number', 'date', 'select', 'checkbox'];

const isGlobalAdmin = () => !!(sessionInfo && sessionInfo.globalRole === 'admin');

/** Build déployé (commit et date du bundle), pour vérifier qu'on a collé le bon. */
function showBuildVersion() {
  const sha = typeof BOOT !== 'undefined' && BOOT.build ? String(BOOT.build) : '';
  const date = typeof BOOT !== 'undefined' && BOOT.buildDate ? String(BOOT.buildDate) : '';
  const release = typeof BOOT !== 'undefined' && BOOT.releasesLatest ? Number(BOOT.releasesLatest) : 0;
  const day = date ? ' · ' + date.slice(0, 10) : '';
  // Numéro lisible : celui de la dernière note de version ; le commit exact reste au survol.
  const label = release ? 'Version ' + release : (sha ? 'Build ' + sha : '');
  document.querySelectorAll('.build-version').forEach(el => {
    el.textContent = label ? label + day : '';
    el.title = sha ? 'Build ' + sha + (date ? ' · ' + date.replace('T', ' ').slice(0, 16) + ' UTC' : '') : '';
  });
}

function boot() {
  showBuildVersion();
  applyTranslations();
  document.getElementById('backLink').href = appUrl();
  document.getElementById('helpLink').href = appUrl({ page: 'aide' });
  wire();
  // La liste des utilisateurs part en même temps que la session au lieu d'attendre sa réponse.
  const usersCall = run('listUsers');
  usersCall.catch(() => {}); // affichée seulement si la session ouvre l'administration
  run('getSession').then(s => {
    sessionInfo = s;
    resetNewProjectColor();
    document.getElementById('adminLoading').hidden = true;
    if (s.authUrl) { showAuthMissing(s); return; }
    if (s.setupError) { showError(s.setupError); return; }
    const managed = s.projects.filter(p => p.role === 'admin');
    if (!isGlobalAdmin() && !managed.length) { showError(t('admin.notManager')); return; }
    document.getElementById('adminSidebar').hidden = false;
    document.getElementById('navNewProject').hidden = !isGlobalAdmin();
    document.getElementById('appGroup').hidden = !isGlobalAdmin();
    renderProjectList();
    usersCall.then(list => { users = list; renderUsers(); renderMemberChoices(); }, failure);
    const wanted = String((typeof BOOT !== 'undefined' && BOOT.project) || '').toUpperCase();
    const first = managed.find(p => p.code === wanted) || managed[0];
    if (first) openProject(first.code);
    else showView(isGlobalAdmin() ? 'newProject' : 'empty');
  }, err => { document.getElementById('adminLoading').hidden = true; showError(err.message || String(err)); });
}

function showError(message) {
  const box = document.getElementById('adminError');
  box.textContent = message;
  box.hidden = false;
}

/** Accès aux classeurs décoché sur l'écran de Google : bouton pour le redemander. */
function showAuthMissing(s) {
  showError(t('auth.missing', { email: s.email }) + ' ');
  const a = document.createElement('a');
  a.href = s.authUrl;
  a.target = '_blank';
  a.rel = 'noopener';
  a.textContent = t('auth.button');
  document.getElementById('adminError').appendChild(a);
}

// --- Projets --------------------------------------------------------------------

/** Une seule section visible à droite ; l'entrée du menu correspondante est surlignée. */
let currentView = '';
function showView(name) {
  currentView = name;
  ['newProject', 'project', 'users', 'workbooks', 'backups', 'settings', 'empty'].forEach(v => {
    document.getElementById('view' + v.charAt(0).toUpperCase() + v.slice(1)).hidden = v !== name;
  });
  document.querySelectorAll('.side-item[data-view]').forEach(b => b.classList.toggle('active', b.dataset.view === name));
  document.getElementById('navNewProject').classList.toggle('active', name === 'newProject');
  if (name !== 'project') { selected = null; renderProjectList(); }
  if (name === 'backups' || name === 'settings') loadBackups();
  if (name === 'newProject' || name === 'settings') loadProjectsFolder();
}

function loadProjectsFolder() {
  run('getProjectsFolder').then(renderProjectsFolder, failure);
}

function renderProjectsFolder(f) {
  const link = document.getElementById('projectsFolderLink');
  link.textContent = f.name || '—';
  if (f.url) link.href = f.url; else link.removeAttribute('href');
  document.getElementById('projectsFolderLost').hidden = !f.lost;
  const own = document.getElementById('newProjectFolderLink');
  own.textContent = f.name || '—';
  if (f.url) own.href = f.url; else own.removeAttribute('href');
}

function toggleNewProjectFolder() {
  const box = document.getElementById('newProjectFolderBox');
  box.hidden = !box.hidden;
  if (box.hidden) document.getElementById('newProjectFolder').value = '';
  else document.getElementById('newProjectFolder').focus();
}

function saveProjectsFolder(e) {
  e.preventDefault();
  const btn = e.target.querySelector('button');
  const input = document.getElementById('projectsFolderInput');
  setBusy(btn, true);
  run('setProjectsFolder', input.value).then(f => {
    setBusy(btn, false);
    input.value = '';
    renderProjectsFolder(f);
    showToast(t('admin.saved'));
  }, err => { setBusy(btn, false); failure(err); });
}

function renderProjectList() {
  const box = document.getElementById('projectList');
  const managed = sessionInfo.projects.filter(p => p.role === 'admin');
  box.innerHTML = managed.length
    ? managed.map(p => `<button type="button" class="side-item${selected && selected.code === p.code ? ' active' : ''}" data-code="${escapeHtml(p.code)}">
        <span class="side-dot" style="background:${escapeHtml(p.color || '#8590a2')}"></span><span class="side-label">${escapeHtml(p.name)}</span><span class="side-code">${escapeHtml(p.code)}</span>
      </button>`).join('')
    : `<span class="side-empty">${escapeHtml(t('admin.noProjects'))}</span>`;
  box.querySelectorAll('[data-code]').forEach(b => b.addEventListener('click', () => openProject(b.dataset.code)));
}

function openProject(code) {
  Promise.all([run('getProject', code), run('listTags', code), run('listFields', code), run('getProjectDescription', code)]).then(([project, list, fieldList, desc]) => {
    showView('project');
    selected = project;
    tags = list;
    fields = fieldList;
    description = (desc && desc.description) || '';
    renderDescription();
    renderProjectList();
    document.getElementById('projectTitle').textContent = project.name + ' (' + project.code + ')';
    const sheet = document.getElementById('projectSheetLink');
    sheet.href = project.workbookUrl || '#';
    sheet.hidden = !project.workbookUrl;
    document.getElementById('projectOpenLink').href = appUrl({ projet: project.code });
    renderMembers();
    renderTags();
    renderFields();
    renderWorkingDays();
    renderDomainRead();
    renderIdentity();
  }, failure);
}

// --- Nom et couleur ---------------------------------------------------------------

function renderIdentity() {
  document.getElementById('identitySection').hidden = !isGlobalAdmin();
  document.getElementById('identityName').value = selected.name;
  mountColorPicker(document.getElementById('identityColor'), selected.color);
}

function saveIdentity(e) {
  e.preventDefault();
  const name = document.getElementById('identityName').value.trim();
  const color = document.getElementById('identityColor').dataset.value;
  const btn = e.target.querySelector('button[type=submit]');
  if (btn.disabled) return;
  setBusy(btn, true);
  run('saveProjectIdentity', selected.code, { name, color }).then(project => {
    setBusy(btn, false);
    selected.name = project.name;
    selected.color = project.color;
    sessionInfo.projects.forEach(p => { if (p.code === project.code) { p.name = project.name; p.color = project.color; } });
    document.getElementById('projectTitle').textContent = project.name + ' (' + project.code + ')';
    renderProjectList();
    renderIdentity();
    showToast(t('admin.saved'));
  }, err => { setBusy(btn, false); failure(err); });
}

// --- Lecture par tout le domaine (D-036) -------------------------------------------

function renderDomainRead() {
  document.getElementById('domainReadSection').hidden = !isGlobalAdmin();
  document.getElementById('inputDomainRead').checked = !!selected.domainRead;
  document.getElementById('domainReadSummary').textContent = selected.domainRead ? t('admin.domainReadOn') : '';
}

function saveDomainRead(e) {
  const box = e.target;
  const on = box.checked;
  if (on && !window.confirm(t('admin.domainReadConfirm', { name: selected.name }))) { box.checked = false; return; }
  box.disabled = true;
  run('saveProjectSettings', selected.code, { domainRead: on }).then(project => {
    box.disabled = false;
    selected.domainRead = project.domainRead;
    renderDomainRead();
    showToast(t('admin.saved'));
  }, err => { box.disabled = false; failure(err); renderDomainRead(); });
}

// --- Description (onglet README du classeur) ---------------------------------------

function renderDescription() {
  document.getElementById('inputDescription').value = description;
  document.getElementById('descriptionSummary').textContent = description ? '' : t('admin.descriptionEmpty');
}

function saveDescription(e) {
  e.preventDefault();
  const btn = e.target.querySelector('button');
  if (btn.disabled) return;
  const text = document.getElementById('inputDescription').value;
  setBusy(btn, true);
  // La langue de l'appli fixe celle de l'onglet README.
  run('saveProjectSettings', selected.code, { description: text, lang: currentLang }).then(() => {
    setBusy(btn, false);
    description = text.trim();
    renderDescription();
    showToast(t('admin.saved'));
  }, err => { setBusy(btn, false); failure(err); });
}

// --- Jours travaillés (D-032) --------------------------------------------------

function renderWorkingDays() {
  const days = selected.workingDays || [1, 2, 3, 4, 5];
  const names = t('admin.weekdays').split(',');
  document.getElementById('workingDaysBoxes').innerHTML = names.map((name, i) => `<label class="admin-weekday">
      <input type="checkbox" value="${i + 1}"${days.indexOf(i + 1) >= 0 ? ' checked' : ''}> ${escapeHtml(name)}
    </label>`).join('');
  document.getElementById('workingDaysSummary').textContent = days.length === 7 ? '' : '(' + names.filter((n, i) => days.indexOf(i + 1) >= 0).join(', ') + ')';
}

function saveWorkingDays(e) {
  e.preventDefault();
  const days = Array.from(document.querySelectorAll('#workingDaysBoxes input:checked')).map(b => Number(b.value));
  const btn = e.target.querySelector('button');
  if (btn.disabled) return;
  setBusy(btn, true);
  run('saveProjectSettings', selected.code, { workingDays: days }).then(project => {
    setBusy(btn, false);
    selected.workingDays = project.workingDays;
    renderWorkingDays();
    showToast(t('admin.saved'));
  }, err => { setBusy(btn, false); failure(err); renderWorkingDays(); });
}

function resetNewProjectColor() {
  mountColorPicker(document.getElementById('newProjectColor'), nextFreeColor(((sessionInfo && sessionInfo.projects) || []).map(p => p.color)));
}

function createProject(e) {
  e.preventDefault();
  const code = document.getElementById('newProjectCode').value.trim();
  const name = document.getElementById('newProjectName').value.trim();
  const color = document.getElementById('newProjectColor').dataset.value;
  const btn = e.target.querySelector('button[type=submit]');
  if (btn.disabled) return;
  setBusy(btn, true);
  const folder = document.getElementById('newProjectFolder').value.trim();
  run('createProject', { code, name, color, folder }).then(project => {
    setBusy(btn, false);
    e.target.reset();
    document.getElementById('newProjectFolderBox').hidden = true;
    resetNewProjectColor();
    showToast(t('admin.projectCreated', { code: project.code }));
    return run('getSession').then(s => { sessionInfo = s; renderProjectList(); openProject(project.code); });
  }, err => { setBusy(btn, false); failure(err); });
}

// --- Membres --------------------------------------------------------------------

function renderMembers() {
  const body = document.getElementById('membersBody');
  const members = selected.members || [];
  body.innerHTML = members.length ? members.map(m => `<tr>
      <td>${escapeHtml(m.email)}${userName(m.email) ? ` <span class="admin-fixed">${escapeHtml(userName(m.email))}</span>` : ''}</td>
      <td><select data-email="${escapeHtml(m.email)}">${['admin', 'editor', 'viewer'].map(r => `<option value="${r}"${r === m.role ? ' selected' : ''}>${escapeHtml(t('prole.' + r))}</option>`).join('')}</select></td>
      <td><button type="button" class="link-danger" data-remove="${escapeHtml(m.email)}">${escapeHtml(t('admin.remove'))}</button></td>
    </tr>`).join('') : `<tr><td colspan="3" class="admin-empty">${escapeHtml(t('admin.noMembers'))}</td></tr>`;
  document.getElementById('membersCount').textContent = '(' + members.length + ')';
  body.querySelectorAll('select').forEach(sel => sel.addEventListener('change', () => saveMember(sel.dataset.email, sel.value)));
  body.querySelectorAll('[data-remove]').forEach(b => b.addEventListener('click', () => {
    if (!confirm(t('admin.confirmRemoveMember', { email: b.dataset.remove }))) return;
    run('deleteMember', selected.code, b.dataset.remove).then(list => { selected.members = list; renderMembers(); showToast(t('admin.saved')); }, err => { failure(err); renderMembers(); });
  }));
  renderMemberChoices();
}

function userName(email) {
  const u = users.find(x => x.email === email);
  return u && u.name && u.name !== email ? u.name : '';
}

/** On n'inscrit que des utilisateurs actifs de l'app qui ne sont pas déjà membres. */
function renderMemberChoices() {
  const select = document.getElementById('newMemberEmail');
  if (!selected) return;
  const taken = new Set((selected.members || []).map(m => m.email));
  const free = users.filter(u => u.active && !taken.has(u.email));
  select.innerHTML = free.length
    ? `<option value="">${escapeHtml(t('admin.pickUser'))}</option>` + free.map(u => `<option value="${escapeHtml(u.email)}">${escapeHtml(u.name && u.name !== u.email ? u.name + ' · ' + u.email : u.email)}</option>`).join('')
    : `<option value="">${escapeHtml(t('admin.noUserLeft'))}</option>`;
}

function saveMember(email, role, notify) {
  const code = selected.code;
  return run('saveMember', code, { email, role, notify: !!notify }).then(list => { selected.members = list; renderMembers(); showToast(t('admin.saved')); }, err => {
    failure(err);
    // L'invitation a pu échouer après l'inscription : on relit la liste.
    run('getProject', code).then(p => { if (selected && selected.code === code) { selected.members = p.members; renderMembers(); } }, () => renderMembers());
  });
}

// --- Couleurs -------------------------------------------------------------------

// Les 8 premières sont celles du Gantt (gantt.js), puis des teintes plus
// claires pour varier les tags ; « + » ouvre le sélecteur libre du navigateur.
const COLOR_PALETTE = [
  '#2a78d6', '#eb6834', '#1baf7a', '#eda100', '#e87ba4', '#008300', '#4a3aa7', '#e34948',
  '#00a3bf', '#8f7ee7', '#a54800', '#8590a2',
  '#9fc5f8', '#ffc8a8', '#a7e3c4', '#fbe08a', '#f5c6dc', '#d3d6dc',
];

/** Texte noir ou blanc selon la couleur de fond (même règle que client.js). */
function contrastText(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return '#1f2937';
  const n = parseInt(m[1], 16);
  const lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum > 0.6 ? '#1f2937' : '#ffffff';
}

/** Première couleur de la palette pas encore prise, pour proposer un tag distinct. */
function nextFreeColor(used) {
  const taken = new Set(used.map(c => String(c || '').toLowerCase()));
  return COLOR_PALETTE.find(c => !taken.has(c)) || COLOR_PALETTE[0];
}

/**
 * Pastilles de la palette + « + » pour une couleur libre, dans `host`.
 * La valeur courante est dans host.dataset.value ; onPick est appelé à chaque choix.
 */
function mountColorPicker(host, value, onPick) {
  const current = String(value || '').toLowerCase();
  const custom = current && !COLOR_PALETTE.includes(current);
  host.dataset.value = current;
  host.innerHTML = COLOR_PALETTE.map(c => `<button type="button" class="color-swatch${c === current ? ' selected' : ''}" data-color="${c}" style="background:${c}" title="${c}"></button>`).join('')
    + `<label class="color-swatch color-swatch-custom${custom ? ' selected' : ''}" title="${escapeHtml(t('admin.customColor'))}"${custom ? ` style="background:${escapeHtml(current)}"` : ''}><span${custom ? ' hidden' : ''}>+</span>`
    + `<input type="color" value="${escapeHtml(custom ? current : '#4f8cff')}"></label>`;
  const pick = color => {
    host.dataset.value = color;
    host.querySelectorAll('.color-swatch').forEach(b => b.classList.toggle('selected', b.dataset.color === color));
    const customBtn = host.querySelector('.color-swatch-custom');
    const isCustom = !COLOR_PALETTE.includes(color);
    customBtn.classList.toggle('selected', isCustom);
    customBtn.style.background = isCustom ? color : '';
    customBtn.querySelector('span').hidden = isCustom;
    if (onPick) onPick(color);
  };
  host.querySelectorAll('button.color-swatch').forEach(b => b.addEventListener('click', () => pick(b.dataset.color)));
  // `change` et non `input` : le sélecteur natif envoie un `input` par mouvement de souris.
  host.querySelector('input[type=color]').addEventListener('change', e => pick(e.target.value.toLowerCase()));
}

function closeColorPopovers() {
  document.querySelectorAll('.color-popover').forEach(p => p.remove());
}

// --- Tags -----------------------------------------------------------------------

function renderTags() {
  const list = document.getElementById('tagsList');
  list.innerHTML = tags.length ? tags.map(tag => `<li>
      <button type="button" class="tag-color-btn" data-id="${escapeHtml(tag.id)}" title="${escapeHtml(t('admin.changeColor'))}" style="background:${escapeHtml(tag.color || '#dfe1e6')}"></button>
      <span class="chip" style="background:${escapeHtml(tag.color || '#dfe1e6')};color:${contrastText(tag.color)}">${escapeHtml(tag.name)}</span>
      <button type="button" class="link-danger" data-remove="${escapeHtml(tag.id)}" data-name="${escapeHtml(tag.name)}">${escapeHtml(t('admin.remove'))}</button>
    </li>`).join('') : `<li class="admin-empty">${escapeHtml(t('admin.noTags'))}</li>`;
  document.getElementById('tagsCount').textContent = '(' + tags.length + ')';
  list.querySelectorAll('.tag-color-btn').forEach(btn => btn.addEventListener('click', e => {
    e.stopPropagation();
    const wasOpen = btn.parentElement.querySelector('.color-popover');
    closeColorPopovers();
    if (wasOpen) return;
    const tag = tags.find(x => x.id === btn.dataset.id);
    const pop = document.createElement('div');
    pop.className = 'color-popover color-picker';
    pop.addEventListener('click', ev => ev.stopPropagation());
    btn.parentElement.appendChild(pop);
    mountColorPicker(pop, tag.color, color => {
      closeColorPopovers();
      if (color === String(tag.color || '').toLowerCase()) return;
      run('saveTag', selected.code, { id: tag.id, name: tag.name, color }).then(next => { tags = next; renderTags(); }, failure);
    });
  }));
  list.querySelectorAll('[data-remove]').forEach(b => b.addEventListener('click', () => {
    if (!confirm(t('admin.confirmRemoveTag', { name: b.dataset.name }))) return;
    run('deleteTag', selected.code, b.dataset.remove).then(next => { tags = next; renderTags(); }, failure);
  }));
  resetNewTagColor();
}

function resetNewTagColor() {
  mountColorPicker(document.getElementById('newTagColor'), nextFreeColor(tags.map(x => x.color)));
}

function addTag(e) {
  e.preventDefault();
  const name = document.getElementById('newTagName').value.trim();
  const color = document.getElementById('newTagColor').dataset.value;
  const btn = e.target.querySelector('button[type=submit]');
  if (!name || btn.disabled) return;
  setBusy(btn, true);
  run('saveTag', selected.code, { name, color }).then(next => { setBusy(btn, false); tags = next; e.target.reset(); renderTags(); }, err => { setBusy(btn, false); failure(err); });
}

// --- Champs personnalisés --------------------------------------------------------

function renderFields() {
  const body = document.getElementById('fieldsBody');
  body.innerHTML = fields.length ? fields.map((f, i) => `<tr data-id="${escapeHtml(f.id)}">
      <td><input type="text" data-field="name" value="${escapeHtml(f.name)}"></td>
      <td>${escapeHtml(t('ftype.' + f.type))}</td>
      <td>${f.type === 'select' ? `<input type="text" data-field="options" value="${escapeHtml(f.options.join(', '))}">` : ''}</td>
      <td><input type="checkbox" data-field="onCard"${f.onCard ? ' checked' : ''}></td>
      <td class="admin-row-acts">
        <button type="button" class="link-btn" data-move="-1" title="${escapeHtml(t('admin.moveUp'))}"${i ? '' : ' disabled'}>↑</button>
        <button type="button" class="link-btn" data-move="1" title="${escapeHtml(t('admin.moveDown'))}"${i < fields.length - 1 ? '' : ' disabled'}>↓</button>
        <button type="button" class="link-danger" data-remove>${escapeHtml(t('admin.remove'))}</button>
      </td>
    </tr>`).join('') : `<tr><td colspan="5" class="admin-empty">${escapeHtml(t('admin.noFields'))}</td></tr>`;
  document.getElementById('fieldsCount').textContent = '(' + fields.length + ')';
  const done = next => { fields = next; renderFields(); };
  // Une erreur (nom en double, liste vide) remet la ligne comme avant.
  const undo = err => { failure(err); renderFields(); };
  body.querySelectorAll('tr[data-id]').forEach(tr => {
    const f = fields.find(x => x.id === tr.dataset.id);
    tr.querySelectorAll('[data-field]').forEach(el => el.addEventListener('change', () => {
      const input = { id: f.id, name: f.name };
      if (el.dataset.field === 'name') input.name = el.value.trim();
      if (el.dataset.field === 'options') input.options = el.value;
      if (el.dataset.field === 'onCard') input.onCard = el.checked;
      run('saveField', selected.code, input).then(done, undo);
    }));
    tr.querySelectorAll('[data-move]').forEach(b => b.addEventListener('click', () => run('moveField', selected.code, f.id, Number(b.dataset.move)).then(done, failure)));
    tr.querySelector('[data-remove]').addEventListener('click', () => {
      if (!confirm(t('admin.confirmRemoveField', { name: f.name }))) return;
      run('deleteField', selected.code, f.id).then(done, failure);
    });
  });
}

function fillFieldTypes() {
  const select = document.getElementById('newFieldType');
  const value = select.value || 'text';
  select.innerHTML = FIELD_TYPES.map(x => `<option value="${x}">${escapeHtml(t('ftype.' + x))}</option>`).join('');
  select.value = value;
  document.getElementById('newFieldOptions').hidden = select.value !== 'select';
}

function addField(e) {
  e.preventDefault();
  const name = document.getElementById('newFieldName').value.trim();
  const type = document.getElementById('newFieldType').value;
  const btn = e.target.querySelector('button[type=submit]');
  if (!name || btn.disabled) return;
  setBusy(btn, true);
  const input = { name, type, onCard: document.getElementById('newFieldOnCard').checked };
  if (type === 'select') input.options = document.getElementById('newFieldOptions').value;
  run('saveField', selected.code, input).then(next => {
    setBusy(btn, false);
    fields = next;
    e.target.reset();
    fillFieldTypes();
    renderFields();
  }, err => { setBusy(btn, false); failure(err); });
}

// --- Utilisateurs ---------------------------------------------------------------

function renderUsers() {
  const body = document.getElementById('usersBody');
  body.innerHTML = users.map(u => `<tr class="${u.active ? '' : 'inactive'}">
      <td>${escapeHtml(u.email)}</td>
      <td>${escapeHtml(u.name)}</td>
      <td><select data-email="${escapeHtml(u.email)}" data-field="role"${isGlobalAdmin() ? '' : ' disabled'}>
        ${['admin', 'member'].map(r => `<option value="${r}"${r === u.role ? ' selected' : ''}>${escapeHtml(t('role.' + r))}</option>`).join('')}
      </select></td>
      <td><input type="checkbox" data-email="${escapeHtml(u.email)}" data-field="active"${u.active ? ' checked' : ''}${isGlobalAdmin() ? '' : ' disabled'}></td>
    </tr>`).join('');
  body.querySelectorAll('[data-field]').forEach(el => el.addEventListener('change', () => {
    const u = users.find(x => x.email === el.dataset.email);
    const input = { email: u.email, name: u.name, role: u.role, active: u.active };
    input[el.dataset.field] = el.type === 'checkbox' ? el.checked : el.value;
    saveUser(input);
  }));
}

function saveUser(input, form) {
  return run('saveUser', input).then(list => {
    users = list;
    renderUsers();
    renderMemberChoices();
    if (form) form.reset();
    showToast(t('admin.saved'));
  }, err => { failure(err); renderUsers(); });
}

function repairAccess() {
  const btn = document.getElementById('btnRepairAccess');
  if (btn.disabled) return;
  setBusy(btn, true);
  run('repairAccess').then(res => {
    setBusy(btn, false);
    const list = document.getElementById('repairAccessResult');
    const lines = res.fixed.map(l => `<li>${escapeHtml(l)}</li>`)
      .concat(res.errors.map(l => `<li class="admin-bad">${escapeHtml(l)}</li>`));
    list.innerHTML = lines.join('');
    list.hidden = !lines.length;
    showToast(res.fixed.length ? t('admin.repairAccessDone', { n: res.fixed.length }) : t('admin.repairAccessNone'));
  }, err => { setBusy(btn, false); failure(err); });
}

function addUser(e) {
  e.preventDefault();
  const btn = e.target.querySelector('button');
  if (btn.disabled) return;
  setBusy(btn, true);
  saveUser({
    email: document.getElementById('newUserEmail').value.trim(),
    name: document.getElementById('newUserName').value.trim(),
    role: document.getElementById('newUserRole').value,
    active: true
  }, e.target).then(() => setBusy(btn, false));
}

/** Saisie d'un nom : propose les personnes de l'annuaire, et remplit le nom au choix. */
let searchTimer = null;
const directory = new Map();
function searchDirectory(value) {
  clearTimeout(searchTimer);
  const known = directory.get(value);
  if (known) { document.getElementById('newUserName').value = known; return; }
  if (String(value).trim().length < 2 || value.indexOf('@') >= 0) return;
  searchTimer = setTimeout(() => run('searchPeople', value).then(res => {
    const list = document.getElementById('directoryList');
    list.innerHTML = ((res && res.people) || []).map(p => {
      directory.set(p.email, p.name);
      return `<option value="${escapeHtml(p.email)}">${escapeHtml(p.name)}</option>`;
    }).join('');
  }, () => undefined), 250);
}

// --- Classeurs ------------------------------------------------------------------

function checkWorkbooks(apply) {
  const buttons = [document.getElementById('btnCheckWorkbooks'), document.getElementById('btnUpgradeWorkbooks')];
  buttons.forEach(b => { b.disabled = true; });
  setBusy(buttons[apply ? 1 : 0], true);
  run('checkWorkbooks', apply).then(res => {
    buttons.forEach(b => setBusy(b, false));
    const body = document.getElementById('workbooksBody');
    body.innerHTML = res.projects.map(p => {
      let state;
      if (p.error) state = `<span class="admin-bad">${escapeHtml(p.error)}</span>`;
      else if (p.upToDate) state = escapeHtml(t('admin.upToDate')) + (p.applied && p.applied.length ? ` · ${escapeHtml(t('admin.applied', { list: p.applied.join(' ; ') }))}` : '');
      else {
        const missing = Object.keys(p.missing || {}).map(tab => tab + ' (' + p.missing[tab].join(', ') + ')');
        state = `<span class="admin-bad">${escapeHtml(missing.length ? t('admin.missing', { list: missing.join(' ; ') }) : t('admin.behind', { version: p.version, target: res.schemaVersion }))}</span>`;
      }
      return `<tr><td>${escapeHtml(p.name)} <span class="admin-fixed">${escapeHtml(p.code)}</span></td><td>${p.version === undefined ? '' : p.version + ' / ' + res.schemaVersion}</td><td>${state}</td></tr>`;
    }).join('');
    document.getElementById('workbooksTable').hidden = false;
    document.getElementById('btnUpgradeWorkbooks').hidden = res.projects.every(p => p.error || p.upToDate);
  }, err => { buttons.forEach(b => setBusy(b, false)); failure(err); });
}

// --- Sauvegardes ----------------------------------------------------------------

let backupStatus = null;

function formatStamp(iso) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return String(iso || '');
  return d.toLocaleString(currentLang === 'fr' ? 'fr-FR' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' });
}

function loadBackups() {
  run('getBackupStatus').then(renderBackups, failure);
}

function renderBackups(status) {
  if (status) backupStatus = status;
  const s = backupStatus;
  if (!s) return;
  document.getElementById('backupState').textContent = !s.owner ? t('admin.backupOff')
    : t(s.mine ? 'admin.backupOnMine' : 'admin.backupOn', { hour: s.hour, owner: s.owner });
  document.getElementById('backupEnabled').checked = !!s.owner;
  document.getElementById('backupKeep').value = s.keep;
  const link = document.getElementById('backupFolderLink');
  link.textContent = s.folderUrl ? s.folderName : t('admin.backupFolderNone');
  if (s.folderUrl) link.href = s.folderUrl; else link.removeAttribute('href');
  const last = document.getElementById('backupLast');
  last.className = 'admin-hint' + (s.last && !s.last.complete ? ' admin-bad' : '');
  last.textContent = !s.last ? '' : s.last.complete
    ? t('admin.backupLast', { date: formatStamp(s.last.at), by: s.last.by, count: s.last.copied })
    : t('admin.backupLastErrors', { date: formatStamp(s.last.at), errors: s.last.errors.join(' ; ') });
  document.getElementById('backupsTable').hidden = !s.sets.length;
  document.getElementById('backupsEmpty').hidden = !!s.sets.length;
  document.getElementById('backupsBody').innerHTML = s.sets.map(set => `<tr data-set="${escapeHtml(set.id)}" data-at="${escapeHtml(set.at)}">
      <td><a class="admin-link-out" href="${escapeHtml(set.url)}" target="_blank" rel="noopener">${escapeHtml(formatStamp(set.at))}</a></td>
      <td>${set.complete ? escapeHtml(t('admin.backupComplete')) : `<span class="admin-bad">${escapeHtml(t('admin.backupPartial'))}</span>`}</td>
      <td><select class="restore-code"><option value="">${escapeHtml(t('admin.restorePick'))}</option>${set.projects.map(p =>
        `<option value="${escapeHtml(p.code)}">${escapeHtml(p.name)} (${escapeHtml(p.code)})</option>`).join('')}</select>
        <button type="button" class="btn-secondary restore-btn">${escapeHtml(t('admin.restoreBtn'))}</button></td>
    </tr>`).join('');
  document.querySelectorAll('#backupsBody .restore-btn').forEach(btn => btn.addEventListener('click', () => {
    const row = btn.closest('tr');
    const code = row.querySelector('.restore-code').value;
    if (!code || !confirm(t('admin.confirmRestore', { code, date: formatStamp(row.dataset.at) }))) return;
    setBusy(btn, true);
    run('restoreProject', code, row.dataset.set).then(res => {
      setBusy(btn, false);
      showToast(t('admin.restored', { code: res.code, url: res.beforeUrl }));
      if (selected && selected.code === res.code) openProject(res.code);
      loadBackups();
    }, err => { setBusy(btn, false); failure(err); });
  }));
}

function saveBackupSchedule(e) {
  e.preventDefault();
  const btn = e.target.querySelector('button[type="submit"]');
  setBusy(btn, true);
  run('setBackupSchedule', document.getElementById('backupEnabled').checked, Number(document.getElementById('backupKeep').value))
    .then(status => { setBusy(btn, false); renderBackups(status); showToast(t('admin.saved')); }, err => { setBusy(btn, false); failure(err); });
}

function saveBackupFolder(e) {
  e.preventDefault();
  const btn = e.target.querySelector('button');
  const input = document.getElementById('backupFolderInput');
  setBusy(btn, true);
  run('setBackupFolder', input.value).then(status => {
    setBusy(btn, false);
    input.value = '';
    renderBackups(status);
    showToast(t('admin.saved'));
  }, err => { setBusy(btn, false); failure(err); });
}

function backupNow() {
  const btn = document.getElementById('btnBackupNow');
  setBusy(btn, true);
  run('runBackup').then(res => {
    setBusy(btn, false);
    showToast(res.complete ? t('admin.backupDone', { count: res.copied }) : t('admin.backupLastErrors', { date: formatStamp(res.at), errors: res.errors.join(' ; ') }), !res.complete);
    loadBackups();
  }, err => { setBusy(btn, false); failure(err); });
}

// --- Sections repliables ------------------------------------------------------

// L'état ouvert/fermé de chaque section de la fiche projet est retenu par navigateur,
// commun à tous les projets ; sans stockage disponible, on garde l'état par défaut du HTML.
const SECTIONS_STORAGE_KEY = 'myassistant_admin_sections';

function wireSections() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(SECTIONS_STORAGE_KEY) || '{}') || {}; } catch (e) { /* stockage indisponible */ }
  document.querySelectorAll('.admin-section').forEach(section => {
    const key = section.dataset.section;
    if (typeof saved[key] === 'boolean') section.open = saved[key];
    section.addEventListener('toggle', () => {
      saved[key] = section.open;
      try { localStorage.setItem(SECTIONS_STORAGE_KEY, JSON.stringify(saved)); } catch (e) { /* stockage indisponible */ }
    });
  });
}

function wire() {
  wireSections();
  document.querySelectorAll('.lang-btn').forEach(b => b.addEventListener('click', () => {
    currentLang = b.getAttribute('data-lang');
    try { localStorage.setItem(LANG_STORAGE_KEY, currentLang); } catch (e) { /* stockage indisponible */ }
    applyTranslations();
    if (sessionInfo) { renderProjectList(); renderUsers(); }
    if (currentView === 'backups') renderBackups();
    fillFieldTypes();
    if (selected) { renderMembers(); renderTags(); renderFields(); renderWorkingDays(); renderDomainRead(); document.getElementById('descriptionSummary').textContent = description ? '' : t('admin.descriptionEmpty'); }
  }));
  document.getElementById('newProjectForm').addEventListener('submit', createProject);
  document.addEventListener('click', closeColorPopovers);
  resetNewProjectColor();
  document.getElementById('navNewProject').addEventListener('click', () => showView('newProject'));
  document.querySelectorAll('.side-item[data-view]').forEach(b => b.addEventListener('click', () => showView(b.dataset.view)));
  document.getElementById('memberForm').addEventListener('submit', e => {
    e.preventDefault();
    const email = document.getElementById('newMemberEmail').value;
    const btn = e.target.querySelector('button');
    if (!email || btn.disabled) return;
    setBusy(btn, true);
    saveMember(email, document.getElementById('newMemberRole').value, document.getElementById('newMemberNotify').checked).then(() => setBusy(btn, false));
  });
  document.getElementById('tagForm').addEventListener('submit', addTag);
  document.getElementById('fieldForm').addEventListener('submit', addField);
  document.getElementById('newFieldType').addEventListener('change', fillFieldTypes);
  fillFieldTypes();
  document.getElementById('identityForm').addEventListener('submit', saveIdentity);
  document.getElementById('workingDaysForm').addEventListener('submit', saveWorkingDays);
  document.getElementById('descriptionForm').addEventListener('submit', saveDescription);
  document.getElementById('inputDomainRead').addEventListener('change', saveDomainRead);
  document.getElementById('userForm').addEventListener('submit', addUser);
  document.getElementById('btnRepairAccess').addEventListener('click', repairAccess);
  document.getElementById('newUserEmail').addEventListener('input', e => searchDirectory(e.target.value));
  document.getElementById('btnCheckWorkbooks').addEventListener('click', () => checkWorkbooks(false));
  document.getElementById('btnUpgradeWorkbooks').addEventListener('click', () => checkWorkbooks(true));
  document.getElementById('backupScheduleForm').addEventListener('submit', saveBackupSchedule);
  document.getElementById('backupFolderForm').addEventListener('submit', saveBackupFolder);
  document.getElementById('projectsFolderForm').addEventListener('submit', saveProjectsFolder);
  document.getElementById('btnNewProjectFolder').addEventListener('click', toggleNewProjectFolder);
  document.getElementById('btnBackupNow').addEventListener('click', backupNow);
}

boot();
