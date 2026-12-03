Ce qui a changé dans l'application, du plus récent au plus ancien, avec entre parenthèses le numéro de chaque modification. Les lignes surlignées sont arrivées depuis ta dernière visite.

## 3 décembre 2026

- **Menu de l'avatar** : la version affichée devient un numéro lisible, **Version 338 · date**, celui de la dernière nouveauté ; le code exact du build reste visible au survol. (#338)
- **Importer** : nouvelle entrée **Depuis un fichier de planning…** pour reprendre un projet Celoxis (fichier .xml exporté depuis Celoxis) : arborescence, dates, jalons, liens, avancement, notes et personnes affectées, avec un aperçu avant de créer et une version figée juste après. (#336)

## 20 novembre 2026

- **Recherche** : dans la fenêtre **Filtres**, la bascule **Narrow / Locate** s'aligne sur les conditions, séparée d'elles par un trait ; son explication apparaît au survol. (#334)
- **Recherche** : le bouton **Narrow / Locate** passe dans la fenêtre **Filtres**, pour libérer l'en-tête. (#333)
- **Recherche** : nouveau bouton à bascule **Narrow / Locate** à droite de Filtres, dans toutes les vues. En Locate, toutes les tâches restent, les trouvées sont surlignées et la vue se centre dessus ; Entrée passe à la suivante. Le Tableau de bord et la Charge réduisent toujours. Le choix « Dans le Gantt » de la recherche avancée disparaît. (#332)
- **Gantt** : la recherche peut maintenant **repérer** au lieu de réduire la vue : dans la recherche avancée, choisis « Dans le Gantt : Repérer ». Toutes les tâches restent, les trouvées sont surlignées et le Gantt se centre sur la première ; Entrée passe à la suivante. (#331)

## 18 novembre 2026

- **Paramètres** : le dossier des sauvegardes se règle maintenant dans Administration › Paramètres, à côté du dossier des nouveaux projets. (#330)

## 17 novembre 2026

- **Graphe** : nouveau bouton **⏱ Simuler un retard** : clique une tâche, indique un retard en jours, et le graphe montre tout ce qui glisse (en orange, avec le nombre de jours), la nouvelle fin du projet et les jalons touchés. Rien n'est enregistré. (#329)
- **Graphe** : Focus n'est plus une disposition à part mais un bouton **◎ Focus** dans la barre du graphe ; le menu « Disposition » disparaît. (#328)
- **Graphe** : la disposition « Libre » laisse place à **Focus** : clique une tâche pour ne voir qu'elle, ses précédentes et ses suivantes, sur la profondeur de ton choix ; clique une autre tâche pour suivre la chaîne, « ← Retour » ou Échap pour revenir. (#327)
- **Performances** : l'appli s'ouvre plus vite (le tableau du projet est demandé en même temps que la liste des projets, et chaque appel fait environ deux fois moins de lectures dans Google Sheets), et l'enregistrement d'une carte aussi. (#326)
- **Graphe** : un projet contenant une boucle de dépendances (par exemple un lien vers une tâche parente qui contient sa propre précédente) ne fige plus la page ; la boucle est ignorée dans le calcul du chemin critique. (#325)
- **Timeline** : le zoom du Gantt arrive sur la timeline, avec les boutons − et +, Ctrl + molette et les crans Jour à Année ; « Tout le projet » (par défaut) la fait tenir dans l'écran. Glisse le fond pour la faire défiler, « Aujourd'hui » y revient. (#324)

## 16 novembre 2026

- **Dépendances** : un lien vers une tâche supprimée n'apparaît plus dans la fiche (« tâche introuvable ») ; il revient si la tâche est restaurée depuis la corbeille. (#323)

## 13 novembre 2026

- **Graphe** : « Regrouper » va maintenant jusqu'au niveau 5 (*Niveaux 1 à 5*), chaque sous-lot dans le cadre de son lot ; un lot sans sous-lot garde un cadre serré. (#322)
- **Effort** : nouvelle section de la fiche (« Ajouter l'effort ») avec l'affectation en % de chaque porteur et son travail en jours ; change l'un, l'autre suit. La vue **Charge** s'en sert : sans saisie, une tâche au planning compte 100 % pour chacun de ses porteurs, une action hors planning ne compte pas. Le champ « Charge » de la fiche disparaît, ses valeurs sont reprises. (#320)
- **Charge** : nouvel onglet qui montre, semaine par semaine, la charge de chaque personne sur le projet comparée à sa capacité (rouge au-delà de 100 %). Saisis la **Charge** en jours dans la fiche d'une tâche ; un admin du projet règle la capacité de chacun en % (par exemple 50 % pour un mi-temps sur le projet). Les tâches sans charge sont comptées à part. (#319)
- **Code projet automatique** : dans Nouveau projet, laisse le code vide et le projet est numéroté PRJ-00001, PRJ-00002… ; un code saisi à la main reste possible. (#318)
- **Dossier des projets** : il se règle maintenant dans Administration › Paramètres ; sur « Nouveau projet », **Changer de dossier pour ce projet** range un projet ailleurs sans changer le dossier par défaut. (#317)
- **Dossier des projets** : dans Administration › Nouveau projet, l'administrateur choisit le dossier Drive où les nouveaux projets sont créés (par défaut, celui du classeur central). (#316)
- **Annuler** : Ctrl+Z, le bouton ↶ Annuler de l'en-tête ou le lien du message de confirmation reviennent sur tes 20 dernières actions du projet (fiche enregistrée, changement de colonne, glisser dans le Gantt ou le graphe, action groupée de la Liste, suppression). Si quelqu'un a modifié la carte entre-temps, rien n'est écrasé et l'appli te dit qui. (#315)

## 10 novembre 2026

- **Première ouverture** : si une case Drive ou Sheets a été décochée sur l'écran d'autorisation de Google, l'appli le dit (au lieu de parler de partage manquant) et propose **Autoriser l'accès** pour la redemander. (#313)
- **Présence** : les avatars en haut à droite montrent qui d'autre a le projet ouvert et où (vue ou fiche) ; une barre propose de **Rafraîchir** quand quelqu'un d'autre a modifié le projet, et la fiche signale si une autre personne l'a aussi ouverte. (#312)

## 9 novembre 2026

- **Graphe** : glisse le nom d'un cadre dans un autre cadre pour y ranger la tâche parente avec toute sa branche ; un simple clic sur le nom ouvre toujours sa fiche. (#311)
- **Graphe** : avec « Regrouper », glisse une tâche dans le cadre d'une autre tâche parente pour l'y ranger, comme avec « Déplacer… » dans la fiche. (#310)
- **Graphe** : une tâche dont le titre contient « & » ne fait plus disparaître une partie des boîtes du graphe. (#309)
- **Vue Liste** : le menu Responsables de la sélection multiple ne coupe plus les noms longs ni le bouton « Retirer ». (#307)
- **Numéros de semaine** : le calendrier des dates d'une carte affiche le numéro de semaine à gauche de chaque lundi, comme dans Google Agenda. (#306)

## 6 novembre 2026

- **Timeline** : un nouvel onglet montre le projet comme un arbre de branches. Les jalons sont sur une ligne centrale, et chaque lot est une branche qui part du jalon dont il dépend et rejoint celui qu'il alimente, d'après les liens du Gantt. On y voit l'avancement de chaque lot, les jalons qui ont glissé depuis la semaine dernière ou une version figée, et les tâches d'un tag choisi. « Copier en image » la colle dans une slide. (#303)

## 5 novembre 2026

- **Dupliquer une carte** : dans le menu « ⋯ » d'une carte, **Dupliquer** crée une copie juste après elle (avec ou sans ses sous-tâches) et l'ouvre pour la renommer. Elle garde dates, porteurs, tags, champs et dépendances vers les autres tâches, mais repart « À faire », sans commentaires ni lien Google Tasks ; une tâche récurrente recrée ses occurrences. Dans la vue Liste, **Dupliquer** copie toutes les cartes cochées. (#302)

## 4 novembre 2026

- **Export pour Zoho Projects plus ciblé** : la fenêtre d'export permet de n'envoyer que les jalons et les tâches portant un tag (avec leurs parents), et de limiter le nombre de niveaux (4 par défaut). « Dates à reporter dans Zoho » liste les tâches dont les dates ont bougé depuis une version figée du planning, avec ancienne et nouvelle date, pour mettre Zoho à jour à la main. (#301)
- **Exporter pour Zoho Projects** : dans le menu du projet (clic sur son nom), un fichier CSV reprend toutes les tâches avec leur arborescence, leurs dépendances (types de lien et décalage), dates, responsables, statut, tags et champs personnalisés, prêt pour l'import de Zoho Projects. Les jalons deviennent des tâches avec le tag « Milestone », et une colonne « MyAssistant ID » permet de retrouver les tâches plus tard. (#298)
- **Message d'accès plus précis** : quand le classeur central ne s'ouvre pas, l'application dit si c'est un partage manquant ou une autorisation refusée par Google, avec le compte connecté et le message de Google, pour trouver la cause du premier coup. De même, « aucun projet » indique le compte connecté et les classeurs projet que Google refuse d'ouvrir, et n'est plus gardé en cache cinq minutes. (#297)
- **Observateurs** : le texte d'aide du champ s'abrège au lieu de passer sous le bouton « Me suivre ». (#296)

## 3 novembre 2026

- **Observateurs** : ajoute à une carte les personnes à prévenir (ou **Me suivre**). Quand la carte passe à Done, depuis la fiche, le Kanban, la Liste ou Google Tasks, elles reçoivent un e-mail avec son dernier commentaire, un seul par personne si plusieurs cartes sont terminées d'un coup. Rien n'est envoyé pour les autres changements. (#295)
- **Vue Liste** : un nouvel onglet montre toutes les tâches dans un tableau, en arborescence ou triées par colonne. Coche plusieurs tâches (Maj pour une plage) : une barre en bas change d'un coup leur statut, leur priorité, leur échéance, ajoute ou retire un responsable ou un tag, ou les supprime (avec « Annuler »). Corrige aussi les dates de la fiche, affichées en 14/10/2026 au lieu de « 14 oct. ». (#294)
- **Importer : décisions et risques suivis** : une décision importée reçoit le tag « DECISION » et une nouvelle ligne `Risque : [Porteur] Titre : description` crée un risque avec le tag « RISK » (tags créés s'ils manquent, modèle « Risque » utilisé s'il existe) : les deux apparaissent dans le bloc des tags suivis du tableau de bord. (#293)
- **Importer** : le bouton Google Tasks de l'en-tête devient **Importer ▾**. **Depuis Google Tasks** fait la même synchro qu'avant. **Depuis un compte rendu…** crée d'un coup les cartes d'une réunion : colle les « Next steps » d'un compte rendu Gemini (`[Porteur] Titre : description`, `Décision : …`), vérifie l'aperçu (porteurs reconnus, décisions avec ton modèle Décision, doublons décochés), indique la source, puis crée. Chaque carte garde la source et le lien du compte rendu dans son Origine. (#292)
- **Corbeille** : juste après une suppression, « Annuler » remet la carte. La **Corbeille du projet**, dans le menu de ton avatar, liste les cartes supprimées avec qui et quand, et **Restaurer** les remet à leur place avec leurs sous-tâches. (#291)
- **Recherche plus visible** : la barre de recherche est plus large, placée au centre de l'en-tête, et indique qu'elle cherche dans le projet ouvert. Le bouton de recherche avancée, juste à sa droite, s'appelle maintenant « Filtres » et n'est plus collé aux autres boutons. (#290)
- **Kanban plus large** : sur un grand écran, les colonnes s'élargissent pour occuper toute la largeur. (#289)
- **Changer de projet** : un clic sur le nom du projet ouvre la liste de tes projets, avec une recherche par nom ou code, tes projets récents en tête, ton rôle sur chacun et un lien « Gérer les projets ». (#288)
- **Tableau de bord : suivi par tag et copie en image** : un bloc liste les tâches ouvertes qui portent les tags que tu suis (risques, demandes de support…), avec leur dernier commentaire. Chaque bloc, ou tout le tableau de bord, se copie en image pour tes slides ; si le navigateur refuse la copie, l'image est téléchargée. (#287)
- **Tableau de bord : Comparer à et jalons** : choisis « Il y a 7 jours » ou une version figée du Gantt. Chaque compteur montre son écart, chaque barre son évolution en points, et « Terminées » ce qui a été fini depuis. Un nouveau bloc **Jalons** donne, pour chaque jalon, sa date prévue, sa date actuelle et sa dérive, dont la part subie. (#286)
- **Onglets de vues** : Kanban, Gantt, Graphe et Tableau de bord passent dans une barre d'onglets sous l'en-tête, qui tient de nouveau sur une ligne. L'affichage des sous-tâches et le tri du Kanban sont à droite de ces onglets. (#285)
- **Tableau de bord** : une nouvelle vue, à côté du Kanban, du Gantt et du graphe, résume l'avancement du projet pour préparer un rapport. Elle affiche les tâches ouvertes, terminées, en retard et bloquées, puis une barre d'avancement par groupe. **Regrouper par** choisit les groupes (tag, tâche parente, responsable, priorité ou champ personnalisé). La vue suit la recherche. (#284)
- **Rattacher une tâche existante comme sous-tâche** : dans la fiche d'une carte, le champ des sous-tâches propose aussi les tâches existantes du projet ; en choisir une la range sous cette carte, avec ses sous-tâches. Entrée crée toujours une nouvelle sous-tâche. (#283)

## 2 novembre 2026

- **Dépendances sur toute carte** : l'action **Ajouter des dépendances** apparaît aussi sur une carte hors planning (par exemple une sous-tâche créée depuis le Kanban) ; elle met la carte au planning, puisque les dépendances ne valent qu'au Gantt. (#282)
- **Description du projet pour Gemini** : dans l'Administration, un administrateur du projet écrit sa **Description** (objectif, périmètre, jalons, acteurs, acronymes). Elle s'affiche en tête d'un nouvel onglet **README**, le premier du classeur, qui explique aussi chaque onglet et chaque colonne, les champs personnalisés et les tags du projet. Donne le classeur à Gemini avec @ : il lit cet onglet pour comprendre le projet. (#278)
- **Mail d'invitation plus clair** : la première fois, il guide le nouveau membre en trois étapes numérotées (ouvrir et mettre en favori, accepter l'écran Google, recharger si la page reste blanche), puis ses premiers pas selon son rôle ; il peut répondre au mail en cas de souci. Quelqu'un qui utilise déjà l'appli reçoit une version courte. (#277)
- **Accès au classeur central réparé** : ajouter quelqu'un à un projet lui partage aussi le classeur central s'il ne l'avait pas, et un bouton **Réparer les accès** (Administration › Utilisateurs) remet tous les partages qui manquent, pour ceux qui voyaient « Tu n'as pas accès au classeur central ». (#276)

## 1 novembre 2026

- **Administration plus rapide** : la liste des utilisateurs se charge en même temps que la page au lieu d'attendre, et vient du cache de deux minutes au lieu de relire le classeur central. (#275)

## 30 octobre 2026

- **Sauvegarde automatique** : dans l'Administration, page **Sauvegardes**, un administrateur de l'application active une copie chaque nuit du classeur central et de tous les classeurs projet, garde les N dernières, peut en faire une tout de suite et choisir le dossier. **Restaurer** remet un projet tel qu'il était dans une sauvegarde, sans changer ses liens ni ses membres ; l'état d'avant est gardé en copie. (#274)
- **Glissements** : quand le Gantt est comparé à une version figée, l'onglet **Glissements** de la section Comparer liste les tâches qui finissent plus tard, la plus en retard par elle-même en tête. Il sépare le retard propre du retard subi (poussée par une précédente, nommée), et ajoute depuis l'Activité les reports d'échéance, les jours « Bloqué » ou « En attente » et le dernier commentaire. (#273)
- **Partager le Gantt** : le bouton **🔗 Partager** de la barre d'outils du Gantt copie un lien qui rouvre le projet sur ce Gantt, avec ta recherche, ta recherche avancée, le zoom, les niveaux, la couleur, le chemin critique et la grille. Une case donne la version à intégrer dans un Google Site. Le destinataire doit déjà avoir accès au projet. (#272)
- **Fiche plus claire** : les propriétés de la carte tiennent sur deux colonnes, chacune avec une icône. « Au planning », « Jalon » et « 🔒 » sont des pastilles. Les sections vides (champs, sous-tâches, dépendances, récurrence, liens) restent repliées : une action **Ajouter…** sous la description les ouvre. La carte parente se change avec **Déplacer…**, en haut de la fiche. (#270)
- **Graphe regroupé par tâche parente** : le réglage **Regrouper** de la vue Graphe (disposition Rangs) range les tâches de chaque lot dans un cadre à son nom, teinté de sa couleur ; « Niveaux 1 et 2 » emboîte les sous-lots dans leur lot. Les colonnes suivent toujours l'ordre des dépendances, et un clic sur le nom d'un cadre ouvre la fiche de la tâche parente. (#269)
- **Dates en un clic** : la fiche n'a plus qu'une ligne **Dates, Début → Échéance**, qui ouvre un calendrier : clic sur le début puis sur l'échéance, ou un raccourci (Demain, Semaine prochaine, Fin du mois…). Les jours non travaillés sont grisés et la durée s'affiche en jours travaillés. Le panneau de droite sépare aussi les **Commentaires** de l'**Activité** automatique, avec un onglet **Tout**. (#268)
- **Recherche avancée** : le sélecteur ET/OU n'est plus rogné. (#267)
- **Aide dans le menu de l'avatar** : le bouton « ? » quitte la barre d'outils ; le guide s'ouvre depuis l'entrée **Aide** du menu de ton avatar, ou avec la touche **?** du clavier. Le menu affiche ton nom et une petite icône devant chaque entrée. (#266)
- **Renommer un projet** : un administrateur de l'application change le nom et la couleur d'un projet dans l'Administration, section « Nom et couleur ». Le code du projet, lui, ne change pas. (#265)
- **Nouveautés en anglais** : cette page s'affiche dans la langue choisie dans le menu de ton avatar, en français ou en anglais. (#264)
- **Nouvelle carte plus simple** : on part d'un modèle seulement par le menu **⋯** ; le bandeau « Modèle » n'apparaît qu'une fois un modèle choisi, avec « Sans modèle » pour l'enlever. (#262)
- **Menu ⋯ sur une nouvelle carte** : il propose « Partir d'un modèle… » et « Modèles du projet… ». (#261)

## 29 octobre 2026

- **Modèles dans le menu ⋯ de la carte** : le bouton « Modèles » quitte la barre d'outils. Le menu **⋯** d'une carte permet de l'enregistrer comme nouveau modèle ou de remplacer un modèle existant, d'appliquer les sous-tâches d'un modèle sous elle, et d'ouvrir la liste des modèles, avec une recherche ; « Modifier » y ouvre le modèle. « Choisir un modèle… » remplace la liste déroulante des nouvelles cartes. (#260)
- **Modifier les modèles de tâches** : le bouton « Modèles » de la barre d'outils ouvre le Kanban et le Gantt sur les modèles du projet. On y ajoute des sous-tâches sur plusieurs niveaux, on règle les dates et les liens, comme dans le projet ; « + Nouveau modèle » crée un modèle vide à compléter. (#259)
- **Aide en anglais** : le guide d'utilisation (bouton « ? ») s'affiche dans la langue choisie dans le menu de ton avatar, en français ou en anglais. (#258)
- **Panneau Versions et historique** : le bouton « Versions » ouvre un panneau à côté du Gantt, avec le graphe des versions. Un clic ouvre une version, « Comparer » (ou le clic droit) compare une Base en bleu à une Cible en rouge, avec la liste des différences, et « Voir les changements » résume chaque version. (#256)
- **Consulter et comparer les versions du planning** : « Afficher » ouvre une version figée dans le Gantt, en lecture seule, et le bas de la fenêtre Versions compare deux versions quelconques (ou une version et le planning actuel). Les liens entre tâches sont désormais figés eux aussi. (#255)

## 28 octobre 2026

- **Première ouverture plus simple** : l'e-mail d'invitation prévient que Google demandera des autorisations et explique pourquoi ; juste après les avoir acceptées, l'appli réessaie seule au lieu d'obliger à recharger la page. (#254)
- **Aide : partager le Gantt par un lien** : tous les paramètres du lien (projet, vue, niveaux, zoom, carte, intégration), l'intégration dans un Google Site avec un bouton plein écran, et qui peut voir le planning. (#253)
- **Autoriser l'envoi d'e-mails** : si ton compte n'a pas encore autorisé l'appli à envoyer des e-mails (invitation, carte confiée), un bandeau te propose de le faire en un clic au lieu d'une erreur de Google. (#252)
- **Nouveautés** : cette page, ouverte depuis le menu de ton avatar. Un point bleu signale ce qui est arrivé depuis ta dernière visite. (#251)
- **E-mails mis en forme** : l'invitation et le message « carte confiée » ont une présentation soignée (couleur du projet, échéance, bouton vers l'application) ; l'invitation nomme qui t'invite. (#250)
- **Carte confiée à quelqu'un** : quand tu désignes un nouveau responsable depuis l'annuaire, il reçoit un e-mail (qui lui confie quelle carte, dans quel projet, pour quand) avec un lien qui ouvre directement la carte. (#249)
- **Numéro de build** affiché en bas du menu de ton avatar et à côté du titre de l'administration, pour vérifier que la bonne version est déployée. (#248)
- **Partage sans e-mail de Google** : ajouter un membre ne déclenche plus le message de partage de Google ; l'administrateur peut à la place envoyer une invitation avec le lien direct vers l'application. (#247)
- **Projet ouvert en lecture à tout le domaine** : un administrateur peut rendre un projet consultable par tous, par exemple pour un Gantt intégré dans un Google Site. (#246)
- **Gantt intégré** : `&niveaux=` et `&zoom=` dans le lien fixent les niveaux dépliés et le zoom à l'ouverture. (#245)
- **Intégration dans Google Sites** : `?vue=gantt&embed=1` affiche le Gantt seul, en lecture, avec un lien vers l'application complète. (#244)
- **Synchro Google Tasks plus légère** : automatique toutes les 30 minutes, en semaine de 7 h à 20 h ; deux projets ne s'attendent plus l'un l'autre pendant un enregistrement. (#243)
- **Correctif** : le tableau restait bloqué sur « Chargement… » après la version précédente. (#241)

## 27 octobre 2026

- **Champs affichés par carte** : un × retire un champ personnalisé d'une carte, « Afficher un champ… » le remet ; un modèle garde sa liste et la transmet aux cartes créées depuis lui. (#240)
- **Modèle dans le formulaire de nouvelle carte** : la liste « Modèle » préremplit la carte, et « Enregistrer seulement comme modèle » crée un modèle sans carte. (#239)
- **Six niveaux** de sous-tâches au lieu de quatre. (#238)
- **Graphe** : « Tracer un lien » relie deux tâches à la souris ; un clic sur une flèche ouvre la carte qui porte le lien. (#237)
- **Champs personnalisés dans la carte** : section repliable, compteur de champs remplis, « Masquer les vides ». (#236)
- **Dépendances dans la carte** : une section avec les prédécesseurs et les successeurs, chacun modifiable (✎) ou supprimable (🗑). (#233, #235)
- **Liens hérités d'une tâche parente** affichés dans la carte, avec un lien vers la carte parente pour les retirer. (#234)
- **Graphe** : au survol, un lien indique la tâche parente dont il vient. (#232)
- **Google Tasks** masqué pour qui ne modifie aucun projet (bouton, synchro automatique et « À trier »). (#231)
- **Aide** : guide d'utilisation derrière le bouton « ? ». (#230)

## 26 octobre 2026

- **Vue Graphe** des dépendances, à côté du Kanban et du Gantt : chemin critique en rouge, disposition en rangs ou libre, filtres appliqués comme dans le Gantt. (#226, #227, #229)
- **Modèles de tâches** : enregistrer une carte et ses sous-tâches comme modèle, puis en créer des copies avec les dates décalées. (#225)
- **Champs personnalisés** par projet (texte, nombre, date, liste, case à cocher), définis dans l'administration et utilisables dans la recherche avancée. (#223)
- **Gantt** : bouton pour masquer les colonnes de gauche. (#222)
- **Correctif** : Ctrl + molette zoome le Gantt tout de suite. (#221)
- **« À trier »** défile et affiche les titres en entier. (#220)
- **« À trier »** : « Rattacher… » lie une tâche Google à une tâche existante du projet ; « Ignorer » sur une tâche importée la renvoie dans « À trier ». (#219)
