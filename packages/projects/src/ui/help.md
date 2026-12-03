# Guide d'utilisation

MyAssistant Projects réunit le suivi des actions et le planning d'un projet dans une seule liste de tâches. Les mêmes cartes se voient en **Kanban**, en **Gantt** et en **graphe des dépendances**, avec un **tableau de bord** pour préparer tes rapports, et tes tâches se synchronisent avec **Google Tasks**.

> Ce guide s'ouvre depuis l'entrée **Aide** du menu de ton avatar, en haut à droite, ou avec la touche **?** du clavier (hors saisie). Il est livré avec l'application : il décrit la version que tu utilises.

## Prise en main

### Ouvrir un projet

- **Première ouverture** : Google te demande d'autoriser l'appli à accéder à ton compte (Drive et Sheets, Google Tasks, annuaire, envoi d'e-mails), même si tu n'es que lecteur. C'est normal : l'appli s'exécute avec ton propre compte, et ne s'en sert que pour les classeurs des projets, tes Google Tasks et ses propres e-mails. Si l'ouverture échoue juste après l'acceptation, l'appli réessaie seule quelques secondes, puis propose **Recharger l'application**. Garde toutes les cases cochées sur l'écran Google (« Tout sélectionner ») : sans Drive et Sheets, aucun projet ne s'ouvre, et l'appli affiche alors le bouton **Autoriser l'accès** pour les redemander.
- Un clic sur le **nom du projet**, à côté du logo, ouvre la liste de tes projets : tape quelques lettres du nom ou du code pour filtrer, puis Entrée ou clic. Tes projets récents sont en tête (dans ce navigateur), avec ton rôle sur chacun, et **Gérer les projets** mène à l'administration si tu en administres un. Tu ne vois que les projets où tu es inscrit (un administrateur de l'application les voit tous).
- L'adresse du navigateur suit le projet ouvert (`?projet=CODE`) : copie-la pour envoyer un lien direct vers un projet.
- Ajoute `&vue=gantt` (ou `kanban`, `graphe`) à l'adresse pour ouvrir directement sur cette vue. Tous les paramètres du lien sont décrits dans **Partager le Gantt par un lien**.
- `&carte=ID` ouvre directement la fiche d'une carte : c'est le lien de l'e-mail envoyé à un nouveau porteur.
- La pastille à côté du projet indique ton rôle : **Admin**, **Éditeur** ou **Lecteur**. Un lecteur voit tout mais ne peut rien modifier.

### L'en-tête

| Élément | Rôle |
|---|---|
| Recherche | Filtre les cartes sur leur titre et leur description, au fil de la frappe. |
| Loupe | Ouvre la recherche avancée (conditions combinées par ET / OU). |
| ⇩ Importer | **Depuis Google Tasks** synchronise tes Google Tasks, puis montre ce qui vient d'arriver (absent si tu n'es éditeur d'aucun projet). **Depuis un compte rendu…** crée des cartes à partir d'une liste collée. **Depuis un fichier de planning…** reprend un projet Celoxis (fichier .xml). |
| + Nouvelle carte | Crée une carte. |
| Avatars colorés | Les autres personnes sur ce projet en ce moment (pastille verte : actives, orange : onglet en arrière-plan). Un clic montre où chacune se trouve. |
| 📥 À trier | Tâches Google Tasks qui n'ont pas encore de projet. |
| ⚙ Administration | Projets, membres, tags, champs, utilisateurs (selon tes droits). |
| Ton avatar | Langue (FR / EN), synchro Google Tasks automatique, **Aide** (ce guide, aussi par la touche **?**) et **Nouveautés**. |

Sous l'en-tête, les **onglets Kanban / Liste / Gantt / Graphe / Tableau de bord / Timeline / Charge** changent de vue ; la vue choisie est retenue dans ton navigateur. À droite des onglets, en Kanban seulement : l'**affichage des sous-tâches** (repliées, dépliées ou en cartes séparées) et le **tri** (par priorité, par échéance ou dans l'ordre manuel).

### Chargement et enregistrement

Le classeur Google Sheets répond parfois en quelques secondes. Une pastille en bas de l'écran indique « Chargement… » ou « Enregistrement… » tant qu'un appel est en cours. Les modifications s'affichent tout de suite et le serveur suit en arrière-plan ; en cas d'échec, un message s'affiche et l'écran revient en arrière.

### Annuler

**Ctrl+Z** (Cmd+Z sur Mac), le bouton **↶ Annuler** de l'en-tête ou le lien **Annuler** du message de confirmation reviennent sur ta dernière action dans le projet ouvert : une fiche enregistrée, un changement de colonne dans le Kanban, un glisser dans le Gantt ou le graphe, une action groupée de la vue Liste, une suppression (la carte revient de la corbeille). Les tâches reportées par un glisser reviennent avec elle. L'infobulle du bouton dit ce qui sera annulé.

Tu peux annuler tes 20 dernières actions par projet, tant que tu ne recharges pas la page. Dans un champ de saisie, Ctrl+Z annule la frappe comme d'habitude. Si quelqu'un a modifié une des cartes depuis, rien n'est annulé et un message dit qui. La création d'une carte et les commentaires ne s'annulent pas, et un e-mail déjà envoyé (nouveau responsable, observateurs) reste envoyé ; la tâche Google liée, elle, est bien recochée ou décochée.

### Qui est là, qui a modifié

Les avatars à droite de « + Nouvelle carte » montrent les autres personnes qui ont ce projet ouvert, mis à jour chaque minute. Un clic ouvre la liste : la vue de chacun, ou la fiche qu'il a ouverte (un clic l'ouvre chez toi aussi). Une personne qui ferme son onglet disparaît au bout de deux à trois minutes.

Quand quelqu'un d'autre modifie le projet pendant que tu l'as ouvert, une barre en bas de l'écran le dit : **Rafraîchir** recharge le projet, **✕** la ferme jusqu'à la prochaine modification. Si une autre personne a la même fiche ouverte que toi, un bandeau jaune le signale en haut de la fiche : si vous enregistrez tous les deux, le dernier enregistrement l'emporte.

## Les cartes

Une carte est une tâche du projet. Les cartes s'emboîtent sur **six niveaux au plus** (par exemple lot › tâche › sous-tâche › action, avec deux niveaux de marge). Au-delà, mieux vaut découper le travail en un projet séparé.

### Créer une carte

- **+ Nouvelle carte** dans l'en-tête crée une carte au premier niveau, ou sous une autre si tu choisis une carte parente.
- Dans une carte enregistrée, le champ **+ Nouvelle sous-tâche** (puis Entrée) crée une sous-tâche.
- Le même champ propose aussi les **tâches existantes** du projet : en choisir une dans la liste la range sous cette carte, avec ses propres sous-tâches. Ne sont proposées que celles qui ne créent pas de boucle et tiennent dans six niveaux.
- Dans le Gantt, le **+** d'une ligne ajoute une sous-tâche déjà au planning.
- **⋯ › Partir d'un modèle…**, en haut d'une nouvelle carte, la pré-remplit à partir d'un modèle du projet et crée ses sous-tâches avec elle (voir [Modèles de tâches](#modeles-de-taches)).

### Dupliquer une carte

- **⋯ › Dupliquer**, en haut d'une carte enregistrée, crée une copie juste après elle, sous la même carte parente, et l'ouvre pour que tu la renommes. **Dupliquer avec les sous-tâches** copie aussi toute sa branche.
- La copie reprend le titre (suivi de « (copie) »), la description, les dates, « Au planning », les porteurs, observateurs, tags, priorité, nature, liens et champs personnalisés. Elle repart **À faire**, sans avancement, sans commentaires ni historique, et sans lien Google Tasks : la synchro la traite comme toute nouvelle carte.
- Les **dépendances** vers des tâches restées en place sont gardées, celles entre tâches copiées pointent vers les copies ; les successeurs de l'original ne dépendent pas de la copie.
- Une **tâche récurrente** se duplique avec sa règle : ses occurrences sont recréées. Une occurrence seule ne se duplique pas.
- La copie part de la carte **enregistrée** : enregistre d'abord une retouche en cours.

### La fiche d'une carte

Un clic sur une carte ouvre sa fiche : les champs à gauche, l'**Activité** à droite. Les propriétés (statut, dates, planning, tags, porteurs, priorité, nature, avancement) sont présentées sur deux colonnes. Une section vide (champs personnalisés, sous-tâches, dépendances, effort, récurrence, liens) reste repliée : une action **Ajouter…** sous la description l'ouvre.

| Champ | Usage |
|---|---|
| Titre | Entrée enregistre la carte. |
| Statut | À faire, En cours, En attente, Bloqué, Terminé : les colonnes du Kanban. |
| Priorité | P0 critique, P1 haute, P2 normale (par défaut), P3 basse. |
| Dates | **Début → Échéance**, choisis dans un calendrier : clic sur le début puis sur l'échéance, ou un raccourci (Aujourd'hui, Demain, Fin de semaine, Semaine prochaine, Dans 2 semaines, Fin du mois). Le début est facultatif. Le numéro de semaine s'affiche à gauche de chaque lundi. Les jours non travaillés du projet sont grisés et la durée s'affiche en jours travaillés. Au planning, la plage devient la barre du Gantt ; un jalon n'a qu'une date. **Répéter…** mène à la récurrence. |
| Porteurs | Une ou plusieurs personnes, cherchées dans l'annuaire Google (nom ou email). Un nom inconnu peut être ajouté en texte libre avec Entrée. Une personne que tu ajoutes reçoit un e-mail (voir plus bas). |
| Observateurs | Personnes de l'annuaire à prévenir par e-mail quand la carte passe à **Done** (voir plus bas). **Me suivre** t'ajoute ou te retire. |
| Tags | Tags du projet. Un tag saisi qui n'existe pas encore est ajouté au projet. |
| Carte parente | Lien **Déplacer…** à côté du chemin de la carte, en haut de la fiche : déplace la carte (et ses sous-tâches) sous une autre. Seuls les parents qui gardent la branche dans six niveaux sont proposés. |
| Récurrence | **Répéter la tâche**, ou **Répéter…** dans le calendrier des dates : répète la tâche (voir [Tâches récurrentes](#taches-recurrentes)). |
| Nature | Une ou plusieurs natures pour qualifier la carte. |
| Effort | Section repliable, ouverte par **Ajouter l'effort** : une ligne par porteur avec son **affectation** en % et son **travail** en jours. Travail = jours travaillés de la tâche × affectation ; change l'un, l'autre suit. Sans saisie, un porteur est à 100 % sur une tâche au planning, et à 0 % sur une action hors planning. Voir [La charge](#la-charge). |
| Planning | Pastille **Au planning** : fait apparaître la carte dans le Gantt et le graphe (voir [Planifier](#planifier)). Une carte au planning a aussi les pastilles **Jalon** et **🔒** (verrouillée dans le Gantt), et la ligne **Avancement**. |
| Dépendances | Section repliable d'une carte au planning, ouverte par **Ajouter des dépendances** (sur une carte hors planning, l'action la met d'abord au planning) : ses **Prédécesseurs** et **Successeurs**, à ajouter, modifier ou supprimer (voir [Dépendances](#dependances)). |
| Champs personnalisés | Les champs propres au projet, un par ligne : nom à gauche, valeur à droite. La section se replie, « Masquer les vides » cache les champs sans valeur (retenu par le navigateur), et le **+** permet à un admin du projet de créer un champ sans quitter la fiche. Le **×** au survol d'une ligne retire ce champ de la carte (sa valeur est effacée) ; **Afficher un champ…** le remet. Une carte créée depuis un modèle n'affiche que les champs du modèle. |
| Description | Contexte, objectif, critères de fin. |
| Liens | Documents, mails ou pages web liés à la carte, affichés en vignettes. Un lien peut être renommé ou retiré. |
| Sous-tâches | Les sous-tâches directes, avec une case pour les terminer. |

Échap ferme la fiche ; **Enregistrer** l'enregistre. Une carte venue de Google Tasks affiche en haut un lien **Origine** vers le mail ou le document qui l'a créée.

### Confier une carte à quelqu'un

Google Tasks ne permet pas d'assigner une tâche à une autre personne : l'application la prévient donc par e-mail. Quand tu enregistres une carte (ou en crées une) avec un **nouveau porteur** choisi dans l'annuaire, il reçoit depuis ton compte un court message « *Ton nom* vous a confié la carte … », avec le projet, l'échéance et un bouton **Ouvrir la carte**.

- Seuls les porteurs **ajoutés** sont prévenus : réenregistrer la carte, ou modifier autre chose, n'envoie rien.
- Tu n'es jamais prévenu pour toi-même, et un porteur saisi en texte libre (sans email) non plus.
- Si la personne n'est pas membre du projet, l'e-mail le lui dit : ajoute-la depuis l'Administration pour qu'elle puisse ouvrir la carte.
- Les occurrences d'une tâche récurrente reprennent les porteurs de la série sans e-mail : seul celui de la série part.
- Le message « e-mail envoyé à … » confirme l'envoi. Un envoi qui échoue n'empêche pas l'enregistrement.
- La première fois, Google peut demander ton accord pour que l'application envoie des e-mails depuis ton compte. Un bandeau jaune apparaît alors avec le bouton **Autoriser l'envoi d'e-mails** : il ouvre l'écran Google dans un nouvel onglet. Accepte, puis enregistre de nouveau la carte (retire le porteur puis remets-le) pour que l'e-mail parte. Pas besoin d'être éditeur du script.

### Prévenir des observateurs à la clôture

Les **Observateurs** d'une carte reçoivent un e-mail quand elle passe à **Done** : qui l'a terminée, son dernier commentaire et un bouton **Ouvrir la carte**. Rien d'autre ne leur est envoyé (ni changement de date, ni commentaire).

- L'e-mail part du compte de la personne qui termine la carte, jamais vers elle-même. Une carte cochée dans Google Tasks prévient ses observateurs à la synchro suivante, depuis le compte qui synchronise.
- Plusieurs cartes terminées d'un coup (vue Liste) : un seul e-mail par observateur, qui les liste toutes.
- Un observateur peut ne pas être membre du projet : l'e-mail lui dit qu'il doit demander l'accès pour ouvrir la carte. Il n'est pas ajouté au projet.
- L'Activité de la carte indique qui a été prévenu. Seules les personnes de l'annuaire (avec une adresse) peuvent être observateurs.

### L'Activité

Le panneau de droite garde l'historique de la carte, en trois onglets : **Commentaires** (par défaut), **Activité** (les changements automatiques) et **Tout**. Le navigateur retient l'onglet choisi.

- les **commentaires** (Ctrl+Entrée pour envoyer), modifiables et supprimables par leur auteur ; les liens http(s) y sont cliquables ;
- les **changements automatiques** : création, statut, priorité, porteurs, dates, parent, « au planning »… avec l'avant et l'après.

### Terminer, supprimer ou retirer

- Glisser la carte dans la colonne **Terminé**, ou cocher sa case dans la liste des sous-tâches de son parent.
- Quand la dernière sous-tâche d'une carte est terminée, l'application propose de terminer la carte parente aussi.
- **Supprimer** retire la carte et toutes ses sous-tâches du projet. Les tâches Google Tasks liées sont supprimées aussi, sauf celles d'un autre compte : leur propriétaire doit les supprimer lui-même.
- **Retirer du projet** (cartes venues de Google Tasks) enlève la carte sans toucher à la tâche dans Google Tasks ; elle ne sera plus importée.
- **Annuler** : juste après une suppression, le message en bas à droite propose « Annuler » pendant quelques secondes.
- **Corbeille du projet** (menu de ton avatar, pour les éditeurs) : elle liste les cartes supprimées, la plus récente en tête, avec qui les a supprimées et quand. **Restaurer** remet la carte sous sa carte parente (ou au niveau 1 si celle-ci n'existe plus), avec les sous-tâches supprimées en même temps qu'elle ; une sous-tâche supprimée seule avant reste dans la corbeille. Les tâches Google supprimées avec la carte ne reviennent pas : la prochaine synchro de leur propriétaire en recrée une dans « MyAssistant ». Les liens de dépendance vers une carte supprimée disparaissent des fiches et du planning ; ils reviennent avec elle si on la restaure.

## Le Kanban

Une colonne par statut. **Glisse une carte** d'une colonne à l'autre pour changer son statut.

### Sous-tâches

Le sélecteur d'affichage règle la place des sous-tâches :

- **Sous-tâches repliées** : une carte par tâche de premier niveau ; le compteur ☐ 2/5 déplie ses sous-tâches au clic.
- **Sous-tâches dépliées** : chaque carte montre la liste de ses sous-tâches.
- **Sous-tâches en cartes** : chaque tâche, à tous les niveaux, a sa propre carte, avec le chemin de ses parents au-dessus du titre.

Pour **entrer dans une tâche** (voir ses enfants directs en cartes, comme une liste), filtre sur cette seule tâche avec la condition « Tâche parente est sous » de la recherche avancée.

### Les badges d'une carte

| Badge | Signification |
|---|---|
| Date | Échéance : rouge si dépassée, orange dans les deux jours, verte si la carte est terminée. |
| P0 … P3 | Priorité. |
| ☐ 2/5 | Sous-tâches terminées sur le total. |
| ▤ | Au planning ; ◆ pour un jalon. |
| ⚠ 2 | Sous-tâches hors planning en retard. |
| ↻ | Tâche récurrente. |
| ≡ | La carte a une description. |
| Champs | Valeurs des champs personnalisés affichés « sur la carte ». |
| Avatars | Porteurs de la carte. |

### Tri

- **Priorité** : P0 en haut.
- **Échéance** : la plus proche en haut.
- **Ordre manuel** : l'ordre des tâches dans le projet, le même que dans la grille du Gantt, où on le change en glissant les lignes.

## La vue Liste

La vue **Liste** montre toutes les tâches du projet dans un tableau, y compris celles qui ne sont pas au planning : titre, statut, priorité, responsables, échéance (la fin pour une tâche au planning), tags et « Au planning ». Elle suit la recherche et les Filtres. Un clic sur une ligne ouvre sa fiche.

- **Arborescence** : sans tri, les sous-tâches sont sous leur parente ; ▾ replie une branche.
- **Tri** : un clic sur un titre de colonne trie la liste à plat (la parente est rappelée à côté du titre) ; un deuxième clic inverse, un troisième revient à l'arborescence.
- **Sélection multiple** : coche des lignes, ou coche une ligne puis une autre avec Maj pour prendre toute la plage ; la case d'en-tête prend toutes les lignes affichées. Échap désélectionne.

Dès qu'une ligne est cochée, une barre apparaît en bas de l'écran pour changer toutes les tâches cochées d'un coup :

- **Statut**, **Priorité** : la même valeur pour toutes.
- **Responsables**, **Tags** : **Ajouter** ou **Retirer** une personne ou un tag, sans toucher aux autres. Le compteur indique combien de tâches cochées l'ont déjà. Les nouveaux responsables reçoivent l'e-mail habituel.
- **Échéance** : une date, ou l'effacer. Les tâches au planning gardent la leur : c'est leur fin, à changer dans le Gantt.
- **Dupliquer** : **Avec leurs sous-tâches** ou **Sans les sous-tâches** ; chaque copie se range juste après son original (voir [Dupliquer une carte](#dupliquer-une-carte)), puis les copies restent cochées.
- **Supprimer** : les tâches cochées et leurs sous-tâches vont dans la corbeille ; « Annuler » les remet.

La sélection reste après une action, pour en enchaîner une autre. Les lecteurs voient la liste sans cases à cocher.

## Rechercher et filtrer

- La **barre de recherche** filtre sur le texte des cartes.
- La **recherche avancée** (bouton **Filtres**, à droite de la recherche) combine des conditions « champ, opérateur, valeur » : titre, description, tâche parente, tag, priorité, porteur, statut, dates, au planning, jalon et champs personnalisés. Le nombre de tâches trouvées s'affiche sous les conditions.
- Les conditions se relient par **ET** ou **OU**. Le ET passe avant le OU : `A ET B OU C` se lit `(A ET B) OU C`.
- Une sous-tâche trouvée garde sa carte parente visible. Dans le Gantt, les ancêtres des tâches trouvées restent affichés pour situer la branche.
- **Narrow / Locate.** Le bouton à bascule en haut de la fenêtre **Filtres**, ligne « Résultat » (survole-le pour l'explication) choisit ce que fait la recherche (barre de recherche et recherche avancée). **Narrow** ne garde dans la vue que les tâches trouvées. **Locate** garde toutes les tâches, surligne les trouvées en jaune et centre la vue sur la première, en dépliant ce qui la cache (sous-tâches d'une carte, branches de la Liste ou du Gantt). La barre de recherche affiche alors « 2 / 7 » : **Entrée** ou ▼ passe à la suivante, **Maj+Entrée** ou ▲ à la précédente. Locate marche dans le Kanban, la Liste, le Gantt, le Graphe (une tâche parente trouvée surligne ses tâches) et la Timeline (le lot qui contient une trouvée est surligné). Le Tableau de bord et la Charge additionnent les tâches : ils réduisent toujours. Ton choix est retenu par ce navigateur.
- **Tout effacer** remet les filtres à zéro. Le chiffre sur le bouton Filtres rappelle le nombre de conditions actives.

Les filtres s'appliquent aussi au Gantt et au graphe, chemin critique compris.

## Planifier

Une carte entre dans le Gantt quand on coche **Au planning (visible dans le Gantt)**. Les autres restent de simples actions du Kanban.

### Règles

- Cocher « Au planning » y fait aussi entrer les tâches parentes ; le décocher en retire les sous-tâches. L'application demande confirmation et liste les cartes concernées.
- Une carte au planning a un **Début**, une **Durée** et une **Fin**, réglés dans le calendrier de la ligne **Dates** : la fin y est l'échéance. Changer la durée recalcule la fin, et inversement ; une durée seule, sans début, date la tâche à l'enregistrement.
- Les durées se comptent en **jours travaillés** du projet, début et fin compris (réglés par un administrateur du projet, du lundi au vendredi par défaut).
- Une tâche parente ne se date pas à la main : ses dates et son avancement sont **calculés depuis ses sous-tâches au planning**. La fiche signale les sous-tâches hors planning non terminées.
- Un **jalon** dure 0 jour : sa fin est son début. Il s'affiche en losange.
- **🔒 Verrouillée dans le Gantt** empêche de déplacer ou d'étirer la barre ; l'avancement reste modifiable. Une tâche verrouillée ne suit plus ses liens.
- **Avancement %** : de 0 à 100, saisi dans la fiche ou en tirant la poignée de la barre.

## Le Gantt

### Barre d'outils

| Bouton | Rôle |
|---|---|
| ◧ | Masque ou affiche les colonnes de gauche (Tâche, Jours, Responsable, Début) pour donner toute la largeur au planning. |
| − / + | Zoom : jour, semaine, mois, trimestre, année. |
| Aujourd'hui | Revient à la date du jour. |
| 🕓 Versions | Ouvre le panneau Versions et historique : figer, afficher une version, comparer deux entrées (voir [Versions et dérive](#versions-et-derive)). |
| Chemin critique | Met en évidence les tâches dont le moindre retard repousse la fin du projet. |
| Niveaux | N'affiche que les N premiers niveaux : les tâches plus profondes sont résumées dans la barre de leur parent. Pratique pour un export vers des slides. |
| Couleur | Colore les barres par lot, tag, responsable, statut ou criticité. |
| ⤓ Exporter | Exporte en image PNG ou en PDF une plage de dates, en pleine largeur, telle qu'elle est affichée (niveaux, comparaison, chemin critique). |
| 🔗 Partager | Copie un lien qui rouvre ce Gantt avec ta recherche, tes filtres et tes réglages (voir [Partager le Gantt par un lien](#partager-le-gantt-par-un-lien)). |

Les réglages d'affichage (zoom, couleur, niveaux, grille) sont retenus dans ton navigateur.

### Modifier au glisser

- **Glisser une barre** change ses dates ; **étirer son bord droit** change sa durée.
- **Tirer la poignée d'avancement** change le pourcentage.
- **Glisser une ligne dans la grille** de gauche la range ailleurs : entre deux tâches pour changer l'ordre, ou sous une autre tâche pour changer de parent (six niveaux au plus).
- **Double-cliquer une barre** ouvre la fiche de la carte.
- Le **+** d'une ligne ajoute une sous-tâche au planning.

### Dépendances

Pour lier deux tâches, **tire un trait depuis le rond au bout d'une barre** jusqu'au début ou à la fin d'une autre. **Double-clique une flèche** pour choisir son type et son décalage, ou la supprimer.

Tu peux aussi tout faire **depuis la fiche**, pratique quand les barres sont trop petites pour viser : sous les dates, la section repliable **Dépendances** regroupe les **Prédécesseurs** et les **Successeurs** de la tâche.

- Chaque lien s'affiche sur une ligne : la tâche, puis son type et son décalage. **✎** ouvre le type et le décalage pour les modifier, **🗑** supprime ce lien seul.
- **+** au bout de « Prédécesseurs » ou « Successeurs » ajoute un lien : choisis son type, puis tape une partie du nom de la tâche et choisis-la dans la liste (ou Entrée). Le décalage se règle ensuite avec ✎.
- Les changements partent avec **Enregistrer**, et le planning est recalé comme depuis le Gantt.
- Un lien posé sur une **tâche parente** s'applique aussi à ses sous-tâches : il apparaît dans leur fiche sous « Liens posés sur une tâche parente », en lecture. Pour le retirer, clique sur « via … » et supprime-le dans la fiche du parent.
- Seules les tâches au planning sont proposées : ni la tâche elle-même, ni sa tâche parente ou ses sous-tâches, ni une tâche qui créerait une boucle.

| Type | La tâche suivante… |
|---|---|
| Fin → début (FD) | commence après la fin de la précédente (le cas courant). |
| Début → début (DD) | commence au plus tôt avec la précédente. |
| Fin → fin (FF) | finit au plus tôt avec la précédente. |
| Début → fin (DF) | finit au plus tôt au début de la précédente. |

- Le **décalage** se compte en jours travaillés : positif pour une attente, négatif pour un chevauchement.
- Une tâche liée démarre **dès que possible** : quand une précédente bouge, les suivantes sont recalées d'autant, à durée égale. Un message indique combien de tâches ont été reportées.
- Un lien qui créerait une boucle est refusé, comme un lien entre une tâche et sa tâche parente ou ses sous-tâches.
- Une tâche verrouillée ne bouge pas : si elle commence avant la fin d'une tâche dont elle dépend, elle s'affiche en **conflit** ⚠. Décale-la ou déverrouille-la.

### Versions et dérive

**🕓 Versions** ouvre, à droite du Gantt, le panneau **Versions et historique**. Un graphe vertical montre le **planning actuel** en tête (pastille creuse, en italique), puis les versions figées (pastilles pleines), de la plus récente à la plus ancienne. La colonne **Modifié** indique qui a figé la version et quand. L'entrée affichée dans le Gantt est surlignée en bleu.

- **＋ Créer une version** : donne un nom (par exemple « Baseline COPIL ») et une description facultative. Les dates, l'avancement, les liens et l'ordre des tâches au planning sont enregistrés dans l'onglet « Versions » du classeur.
- **Clic sur une entrée** : le Gantt affiche cette version telle qu'elle était au figeage, en lecture seule, avec un bandeau violet. Un clic sur **Planning actuel** (ou **Revenir au planning actuel** dans le bandeau) retrouve le planning modifiable. Une version figée avant le 29 octobre 2026 s'affiche sans les flèches des liens.
- **› Voir les changements** sous une entrée : ce qui a changé depuis l'entrée précédente (fin du projet, tâches décalées, ajoutées, retirées), avec un lien **Comparer en détail**.
- **⇄ Comparer** : clique la **Base** (encadrée en bleu), puis la **Cible** (encadrée en rouge), n'importe lesquelles, planning actuel compris. Tu peux aussi faire un **clic droit** sur une entrée puis **Comparer** : la Base est alors ce qui est affiché, et la Cible l'entrée cliquée.
- Pendant une comparaison, le Gantt affiche la Cible. Les dates de la Base y apparaissent en barres bleues, les tâches qui diffèrent sont entourées de rouge, et la colonne **Écart** donne le décalage de fin. En bas du panneau, la section **Comparer** liste les différences : **≠** dates différentes, **<** dans la Base seulement, **>** dans la Cible seulement, **⇅** rattachée ailleurs dans l'arbre. Un clic sur une ligne amène le Gantt sur la tâche. **Lister toutes les tâches** ajoute les tâches identiques, et **Inverser** échange la Base et la Cible.
- L'onglet **Glissements** de la section Comparer (quand la Base est une version figée) répond à « pourquoi ça a pris du temps ? ». Il liste les tâches qui finissent plus tard que dans la Base, la plus en retard par elle-même en tête. La barre sépare la part **propre** (en plein) de la part **subie** (hachurée), c'est-à-dire le retard venu d'une précédente, nommée sous la tâche. L'Activité depuis le figeage de la Base y ajoute le nombre de reports d'échéance, les jours passés « Bloqué » ou « En attente », et le dernier commentaire. Ces jours ne sont justes que si l'on passe vraiment les tâches dans ces statuts. Un clic situe la tâche dans le Gantt, un double-clic ouvre sa carte.
- **Arrêter la comparaison** (dans le bandeau ou par le × de la section) retire les barres bleues et l'écart, sans quitter l'entrée affichée.

### Partager le Gantt par un lien

Un lien vers l'appli peut ouvrir directement un projet, sur la vue et avec le réglage du Gantt de ton choix. Il sert à envoyer un planning par e-mail ou dans un chat, ou à l'intégrer dans un Google Site.

**Le plus simple : le bouton 🔗 Partager** de la barre d'outils du Gantt. Il affiche le lien de ce que tu vois et le copie : la recherche, la recherche avancée, le zoom, les niveaux, la couleur, le chemin critique et la grille. Coche **Pour intégrer dans un site** pour obtenir la version à coller dans un Google Site (lecture seule, sans en-tête). Si la copie est refusée par le navigateur, sélectionne le lien affiché et copie-le avec Ctrl+C.

Le lien ne donne aucun droit : le destinataire doit déjà avoir accès au projet (voir **Qui voit le planning ?** plus bas). Une version affichée ou comparée n'en fait pas partie.

Pour écrire un lien à la main :

**1. Récupérer l'adresse de base.** Ouvre le projet dans l'appli et copie l'adresse du navigateur : elle se termine par `/exec?projet=CODE`. Le code du projet est aussi affiché dans la liste des projets, à droite de son nom.

**2. Ajouter les paramètres** à la suite, chacun précédé de `&` :

| Paramètre | Valeurs | Effet |
|---|---|---|
| `projet` | code du projet, par exemple `MIGR` | Projet ouvert. Déjà présent dans l'adresse copiée. |
| `vue` | `gantt`, `graphe` ou `kanban` | Vue affichée à l'ouverture. |
| `embed` | `1` | Affiche la vue seule, en lecture : pas d'en-tête, ni glisser, ni création. Pour un Google Site. |
| `niveaux` | `1` à `6`, ou `tous` | Niveaux dépliés dans le Gantt : `1` = lots seuls. |
| `zoom` | `jour`, `semaine`, `mois`, `trimestre` ou `annee` | Échelle de temps du Gantt. |
| `couleur` | `lot`, `tag`, `porteur`, `statut` ou `criticite` | Couleur des barres du Gantt. |
| `critique` | `1` ou `0` | Affiche ou non le chemin critique. |
| `grille` | `1` ou `0` | Affiche ou masque les colonnes de gauche du Gantt. |
| `recherche` | texte | Recherche dans le titre et la description des cartes. |
| `filtres` | recherche avancée | Lignes de la recherche avancée. Plus simple à obtenir avec 🔗 Partager qu'à écrire. |
| `reperer` | `1` | La recherche surligne et centre au lieu de réduire la vue (mode **Locate**). |
| `carte` | identifiant d'une carte | Ouvre directement la fiche de cette carte. C'est le lien de l'e-mail « carte confiée ». |

`niveaux`, `zoom`, `couleur`, `critique` et `grille` valent à l'ouverture seulement : chacun peut ensuite les changer, et ses propres réglages ne sont pas modifiés. `recherche` et `filtres` s'appliquent au projet du lien, sur toutes ses vues. L'ordre des paramètres n'a pas d'importance. Exemples :

- planning des lots sur l'année, à envoyer par e-mail : `…/exec?projet=MIGR&vue=gantt&niveaux=1&zoom=annee` ;
- Gantt à intégrer dans un Google Site : `…/exec?projet=MIGR&vue=gantt&embed=1&niveaux=2&zoom=trimestre` ;
- graphe des dépendances intégré : `…/exec?projet=MIGR&vue=graphe&embed=1`.

**3. L'intégrer dans un Google Site**

1. Dans Google Sites, **Insérer › Intégrer › Par URL**, colle le lien avec `&embed=1`, puis **Insérer**.
2. Agrandis le cadre aux poignées : le Gantt prend toute la place disponible.
3. Pour un bouton plein écran, **Insérer › Bouton**, avec le même lien **sans** `&embed=1` (l'appli complète, sur le Gantt) ou avec (le Gantt seul, en grand). Il s'ouvre dans un nouvel onglet.

Dans le cadre, un clic sur une barre ouvre la fiche en lecture, et le lien **Ouvrir dans MyAssistant ↗** ouvre l'appli complète dans un onglet.

**Qui voit le planning ?**

- Le planning est à jour à chaque affichage : l'appli lit le classeur du projet avec le compte de la personne qui regarde. Il faut donc être connecté à son compte Google professionnel.
- Par défaut, seuls les **membres du projet** le voient. Les autres voient un cadre qui indique qu'ils n'ont accès à aucun projet.
- Pour que tout le domaine le voie, y compris des personnes non inscrites, un administrateur de l'application coche **Lecture par tout le domaine** dans l'administration du projet (voir **Projets** plus bas). Le lien n'ouvre alors jamais que de la lecture : `embed=1` ou non, un non-membre ne peut rien modifier.
- La première fois, Google demande à chacun d'autoriser l'appli. Dans un cadre, cet écran peut ne pas s'afficher : ouvre une fois l'appli dans un onglet (lien **Ouvrir dans MyAssistant ↗** ou bouton plein écran), accepte, puis recharge la page du Site.
- Si le cadre reste vide ou demande une connexion, c'est souvent qu'il y a plusieurs comptes Google ouverts dans le navigateur : ouvre le Site dans une fenêtre où seul le compte professionnel est connecté.

## Le graphe des dépendances

La vue **Graphe** montre les tâches au planning et leurs liens, sous forme de diagramme de réseau. On peut y tracer un lien ; on le modifie ou on le retire dans la fiche ou le Gantt.

- Chaque nœud montre le titre, les dates, la durée, le porteur et l'avancement. Les jalons ont leur propre forme. Les tâches parentes sont masquées ; un lien posé sur une tâche parente est dessiné à part.
- Le **chemin critique** est en rouge, avec le nombre de tâches critiques.
- **Extrémités ouvertes** entoure les tâches sans précédente ou sans suivante : c'est l'outil pour vérifier la logique du planning. Les compteurs indiquent les tâches sans précédente, sans suivante et sans aucun lien.
- Les tâches sont rangées en colonnes dans l'ordre des dépendances.
- **◎ Focus** sert à suivre une chaîne : bouton allumé, clique une tâche, le graphe ne montre plus qu'elle (sur fond bleu), ses précédentes à gauche et ses suivantes à droite. **Profondeur** règle le nombre de liens suivis de chaque côté (1, 2, 3, 5 ou *Toute* la chaîne) et **Sens** limite aux précédentes ou aux suivantes. Une tâche au bord indique combien d'autres sont masquées au-delà (« ◀ +2 avant », « +1 après ▶ »). Clique une autre tâche pour recentrer dessus ; **← Retour** (ou **Échap**) revient à la tâche d'avant, **✕ Tout le graphe** revient à la vue complète, et un nouveau clic sur **◎ Focus** éteint le mode. Un clic sur la tâche centrale, ou sur son nom dans la barre, ouvre sa fiche. Autour d'une tâche, les filtres ne s'appliquent pas : ils servent à trouver la tâche à centrer. Le mode, la profondeur et le sens sont retenus par ton navigateur.
- **⏱ Simuler un retard** répond à « et si cette tâche prenait N jours de retard ? » : bouton allumé, clique la tâche (encadrée en violet), puis règle le retard en jours travaillés du projet (5 par défaut ; un nombre négatif simule une avance). Le graphe montre alors le planning simulé : chaque tâche qui glisse passe en orange avec son glissement (« ⏱ +3 j »), le chemin critique est recalculé, et la barre résume combien de tâches glissent, la nouvelle fin du projet et les jalons touchés. Une tâche verrouillée ne bouge pas mais apparaît en conflit. Le calcul suit les mêmes règles que le recalage automatique (types de liens, décalages, jours travaillés), mais **rien n'est enregistré** : **✕ Arrêter** (ou **Échap**) revient au planning réel. Avec **◎ Focus** allumé, la tâche choisie est aussi centrée, pratique avec *Sens* sur *Suivantes* pour ne voir que la chaîne touchée.
- **Regrouper** : range les tâches de chaque tâche parente dans un cadre à son nom, teinté de la couleur du lot. *Niveau 1* fait une bande par lot ; *Niveaux 1 et 2* (jusqu'à *1 à 5*) emboîte les sous-lots dans leur lot, chaque niveau dans le précédent ; un lot sans sous-lot garde un cadre serré. Les colonnes suivent toujours l'ordre des dépendances, et un clic sur le nom d'un cadre ouvre la fiche de la tâche parente. Le réglage est retenu par ton navigateur. Si tu modifies le projet, **glisse une tâche dans un autre cadre** pour la ranger sous cette tâche parente, comme avec **Déplacer…** dans la fiche : le cadre visé s'allume en bleu (en rouge si le déplacement dépasserait la profondeur maximale). Lâchée hors des cadres ou dans un cadre qui la contient déjà, la tâche revient à sa place. Le déplacement est noté dans l'Activité de la carte. Pour emmener un sous-lot entier, glisse le **nom de son cadre** de la même façon : toute la branche suit (un simple clic sur le nom ouvre toujours la fiche).
- **Ajuster** montre tout le graphe ; la molette zoome, le glisser déplace la vue.
- Avec un filtre, une précédente ou une suivante hors filtre reste visible, grisée.
- **Image PNG** enregistre le graphe tel qu'il est affiché.
- Un clic sur un nœud ouvre la fiche de la carte (en *Focus*, il centre le graphe sur la tâche).
- **Tracer un lien** (si tu modifies le projet) : glisse d'une tâche vers sa tâche suivante, puis choisis le type et le décalage, comme dans le Gantt. Les liens en double, les boucles et les liens entre une tâche et sa parente sont refusés. On peut enchaîner plusieurs liens ; **Échap** ou un nouveau clic sur le bouton arrête le tracé.
- Un clic sur une **flèche** ouvre la fiche de la tâche suivante, rubrique **Dépendances** dépliée : c'est là qu'on change le type ou le décalage, ou qu'on retire le lien. Pour un lien en pointillé, c'est la fiche de la tâche qui porte le lien, parfois la tâche parente.

## Le tableau de bord

La vue **Tableau de bord** résume l'avancement du projet, pour préparer un rapport. Elle est en lecture seule et suit la recherche et la recherche avancée : filtre sur un lot ou un tag pour obtenir le tableau de bord de cette partie du projet.

- On compte les tâches **sans sous-tâche** (une tâche parente n'est que la somme de ses enfants), hors occurrences de tâches récurrentes. Avec un filtre, une tâche compte si elle ou l'une de ses tâches parentes est trouvée.
- Les **compteurs** donnent les tâches ouvertes, terminées, en retard et bloquées ou en attente. Une tâche est **en retard** si elle n'est pas terminée et que son échéance, ou à défaut sa fin au planning, est passée.
- **Avancement par…** montre une barre par groupe, découpée par état, avec la part des tâches terminées (sans pondération par la durée) et le nombre de tâches en retard.
- **Regrouper par** choisit les groupes : *Tag*, *Tâche parente (1er niveau)*, *Responsable*, *Priorité*, ou un champ personnalisé de type liste. Tags et champs valent aussi pour les sous-tâches de la carte qui les porte. Une tâche à plusieurs tags ou responsables compte dans chacun. Le réglage est retenu par ton navigateur, pour chaque projet.
- **Comparer à** choisit le point de départ des écarts : *Il y a 7 jours* (par défaut, pour un point hebdomadaire), une **version figée** du Gantt, ou *Rien*. Le projet à cette date est reconstitué à partir de l'Activité (changements d'état, de dates et de place) : chaque compteur affiche son écart, chaque barre son évolution en points, et **Terminées** le nombre de tâches terminées depuis. Les tâches supprimées depuis ne sont plus comptées, et l'historique ne remonte pas avant l'arrivée de l'Activité. Pour un rapport fiable, fige une version du Gantt chaque semaine avant ton rapport et compare-toi à elle.
- **Jalons** liste les jalons au planning, par date, avec leur date prévue dans la version (ou il y a 7 jours), leur date actuelle et la **dérive** en jours calendaires. La part **subie** est celle où le jalon a été poussé par une tâche précédente, comme dans l'onglet Glissements du Gantt. Un clic sur un jalon ouvre sa fiche.
- **Suivi par tag** liste les tâches ouvertes qui portent un des tags choisis (risques, demandes de support, décisions…), avec leur responsable, leur état, leur échéance et leur dernier commentaire. Clique sur les tags en tête du bloc pour les suivre ou non ; au départ, ceux dont le nom parle de risque, de support ou de décision sont cochés. Le choix est retenu par ton navigateur, pour chaque projet.
- **Copier en image**, sur chaque bloc, et **Copier tout en image**, dans la barre du haut, copient le bloc (ou tout le tableau de bord) pour le coller dans une slide ou un mail. Si le navigateur refuse la copie, l'image est téléchargée en PNG.

## La timeline

La vue **Timeline** montre le projet comme un arbre de branches, en une image pour une présentation. Elle est en lecture seule et suit la recherche et la recherche avancée.

- La **ligne centrale** porte tous les jalons au planning, par date. Un jalon terminé est plein.
- Chaque **lot** est une branche : une tâche du niveau choisi dans **Lots** (niveau 1 par défaut), avec son avancement en pourcentage. Le trait plein couvre la part avancée, le pointillé le reste. Les séries de tâches récurrentes ne sont pas des lots.
- Les branches ne se saisissent pas, elles **se déduisent des liens** : un lot part du jalon dont dépend l'une de ses tâches (ou un jalon qu'il contient à son début) et rejoint le jalon qu'il alimente (ou un jalon qu'il contient à sa fin). Un fil fin relie le jalon au lot quand ils sont éloignés. Un lien d'un lot vers un autre est un **raccord** fin entre les deux branches.
- Un lot sans jalon de départ ou d'arrivée finit par un **rond vide** : c'est souvent un lien qui manque dans le Gantt.
- **Points** montre sur chaque branche les tâches qui portent le tag choisi (par exemple les livrables clés).
- **Comparer à** (*Semaine dernière* par défaut, une version figée, ou *Rien*) place un losange rouge en pointillé là où chaque jalon était, avec le glissement en jours et la part subie, comme dans le tableau de bord.
- **Zoom** : les boutons **−** et **+** (ou Ctrl + molette, Cmd sur Mac) passent par les mêmes crans que le Gantt, *Jour*, *Semaine*, *Mois*, *Trimestre*, *Année*, plus **Tout le projet** (par défaut) qui fait tenir la timeline dans la largeur de l'écran. Quand elle déborde, glisse le fond pour la faire défiler ; **Aujourd'hui** y revient. Le zoom est retenu par ton navigateur.
- Un clic sur un lot, un point ou un jalon ouvre sa fiche. **Copier en image** copie la timeline pour la coller dans une slide ; si le navigateur refuse la copie, l'image est téléchargée en PNG. Les réglages sont retenus par ton navigateur, pour chaque projet.

## La charge

La vue **Charge** montre, sur ce projet seulement, combien chaque personne a de travail par semaine, comparé à ce qu'elle peut y consacrer. Elle suit la recherche et la recherche avancée. Elle ne déplace aucune date.

- Une ligne par **porteur**, plus **Sans responsable** pour les tâches qui n'en ont pas ; une colonne par semaine (numéro et lundi), sur 12 semaines à partir de la semaine en cours. **‹ Avant** et **Après ›** décalent de 4 semaines, **Cette semaine** revient au début.
- Chaque case additionne le **travail** (en jours) de la personne cette semaine-là : chaque jour travaillé d'une tâche, entre son début et sa fin (ou le seul jour de son échéance), pèse l'**affectation** du porteur, saisie dans la section **Effort** de la fiche. Sans saisie, une tâche **au planning** compte 100 % pour chacun de ses porteurs. Une tâche de deux semaines où Alice est à 50 % pèse 2,5 j par semaine pour elle.
- La couleur compare à la **capacité** de la personne : bleu jusqu'à 80 %, jaune de 80 à 100 %, rouge au-delà. La capacité vaut les jours travaillés de la semaine × le pourcentage de la colonne **Capacité** (100 % par défaut). Un admin du projet clique ce pourcentage pour le changer, par exemple 50 % pour quelqu'un à mi-temps sur le projet.
- **+n** compte les **actions hors planning sans affectation** : elles occupent la personne mais ne pèsent rien tant qu'on ne leur donne pas un % ou des jours. Une ancienne carte qui n'avait qu'une charge en jours la voit répartie à parts égales entre ses porteurs.
- Comptent les tâches **sans sous-tâche** (la charge d'une tâche parente est ignorée), pas terminées, qui ne sont pas des jalons. Pour une série récurrente, ce sont ses occurrences qui comptent.
- **En retard** regroupe les tâches dont la fin est passée sans qu'elles soient terminées ; **Non planifiées**, celles qui n'ont aucune date (sans dates, un % ne donne pas de jours).
- Un clic sur une case liste ses tâches avec l'affectation et le travail de chacune ; un clic sur une tâche ouvre sa fiche.
- La vue ne voit pas les autres projets ni les congés. Pour bloquer des congés, crée une tâche « Congés » au planning confiée à la personne, sur les jours d'absence.

## Tâches récurrentes

Le champ **Récurrence** d'une carte crée une série : chaque occurrence devient une **sous-tâche datée** (« Titre 1 », « Titre 2 »…).

- Rythme : **quotidien** (tous les N jours travaillés), **hebdomadaire** (toutes les N semaines, les jours cochés) ou **mensuel** (tous les N mois).
- **À partir du** : date de la première occurrence ; **Durée de chaque occurrence** en jours.
- Fin obligatoire : **après N occurrences** ou **le** une date donnée ; 100 occurrences au plus.
- Modifier la série régénère les occurrences pas encore commencées ; celles commencées ou terminées sont gardées.
- Google Tasks ne reçoit que les occurrences des 7 prochains jours.
- Une tâche au sixième et dernier niveau ne peut pas porter de récurrence (ses occurrences seraient un septième niveau).

## Modèles de tâches

Un modèle est une carte, ou une branche de tâches, réutilisable dans le même projet : une décision, un risque, la checklist d'une mise en production…

- **Créer un modèle** : ouvre une carte, clique sur **⋯** en haut à droite de sa fiche puis sur **Enregistrer comme modèle…**, et choisis **+ Nouveau modèle** : la carte et toutes ses sous-tâches deviennent un modèle. Pour un modèle sans carte dans le projet, remplis **+ Nouvelle carte** et coche **Enregistrer seulement comme modèle** en bas.
- **Utiliser un modèle** : dans **+ Nouvelle carte**, clique sur **⋯ › Partir d'un modèle…** en haut à droite et cherche-le par son nom. Le formulaire se pré-remplit (titre, tags, porteurs, champs personnalisés, description) et tu peux tout retoucher avant **Créer**. Les sous-tâches du modèle sont créées avec la carte, sous la carte parente choisie. Le modèle choisi est rappelé en haut du formulaire, où **Sans modèle** annule le choix.
- **Appliquer un modèle à une carte existante** : **⋯ › Appliquer un modèle…** ajoute les sous-tâches du modèle sous la carte ouverte, datées à partir de son début (ou de son échéance), sinon d'aujourd'hui. La carte elle-même ne change pas.
- Un modèle retient aussi ses **champs affichés** : retire avec **×** ceux qui ne servent pas (par exemple, pour une décision, ne garder que Type, Statut décision et Décidé par). Les cartes créées depuis lui n'affichent que ceux-là, et **Afficher un champ…** en remet un au besoin.
- La copie est remise à « À faire » et ne reprend ni la récurrence ni le lien Google Tasks. Si le modèle a des dates, elles sont décalées en jours travaillés pour commencer au **début** (ou à l'**échéance**) saisi, sinon aujourd'hui.
- **Modifier un modèle** : dans la liste des modèles (**⋯ › Modèles du projet…**), **Modifier** ouvre l'espace Modèles sur ce modèle : le Kanban, le Gantt et le graphe montrent les modèles du projet, sous un bandeau ambre. Tu y travailles comme dans le projet : ouvrir une carte, ajouter ou déplacer des sous-tâches sur plusieurs niveaux, régler dates et dépendances, supprimer une branche ; **+ Nouveau modèle** y crée un modèle vide à compléter. Ces tâches restent hors du projet et de Google Tasks, ne préviennent personne par e-mail et ne peuvent pas être récurrentes ; les versions n'y sont pas proposées. **Revenir au projet**, dans le bandeau, en ressort.
- **Remplacer un modèle**, à la façon de ClickUp : retouche une carte du projet, puis **⋯ › Enregistrer comme modèle…** et clique sur le modèle à remplacer. Il garde son nom et sa place ; son contenu devient celui de la carte. Le **×** d'une ligne retire un modèle. Les cartes déjà créées depuis un modèle ne changent jamais.

## Importer un compte rendu

**Importer › Depuis un compte rendu…** crée d'un coup les actions et les décisions d'une réunion. Colle à gauche le bloc « Next steps » d'un compte rendu Gemini, ou toute liste au même format, une ligne par élément :

- `[Prénom Nom] Titre : description #tag échéance:15/11/2026 P1` pour une action ;
- `Décision : Titre : description #tag` pour une décision ;
- `Risque : [Porteur] Titre : description #tag` pour un risque.

Ce que fait l'aperçu :

- **[Porteur]** est rapproché des utilisateurs, des porteurs déjà vus dans le projet, puis de l'annuaire. Un porteur introuvable reste en texte, sans e-mail ; un porteur qui n'a pas accès au projet est signalé. `[The group]` ou `[ ]` donne une carte sans porteur.
- Une **décision** reçoit le tag **DECISION** et un **risque** le tag **RISK** (créés dans le projet s'ils n'existent pas ; un tag « Décision » ou « Risque » existant est repris), pour les suivre dans le tableau de bord. Chacun part aussi du **modèle du projet dont le nom contient « Décision » ou « Risque »** (en anglais aussi), s'il existe.
- Si au moins une ligne suit ce format, les autres lignes sont ignorées, sauf celles qui ressemblent à une décision (« agreed », « validé »…) : elles sont proposées **décochées**. Sans aucune ligne à ce format, chaque ligne devient une action.
- Une ligne dont le titre ressemble à une carte ouverte du projet arrive **décochée**, pour éviter un double import.
- Dans l'aperçu, coche ce que tu gardes, corrige un titre ou retire un porteur. Un tag inconnu du projet est ignoré.
- La **Source** (par exemple « Comité réseau du 03/11/2026 ») et le lien du compte rendu deviennent l'**Origine** de chaque carte, et une ligne s'ajoute à son Activité. **Créer sous** choisit la carte parente.
- Les porteurs reçoivent l'e-mail habituel, et la carte part dans leur liste Google « MyAssistant » s'ils utilisent l'appli.

Pour mieux repérer les décisions et les risques, un skill Gemini « Extracteur d'actions » peut produire ce format à partir de n'importe quel compte rendu, mail ou fil de discussion.

## Importer un fichier de planning

**Importer › Depuis un fichier de planning…** reprend d'un coup un projet venu d'un autre outil, par exemple **Celoxis** : dans Celoxis, menu du projet › More › Export, au format XML. Tout planning exporté dans ce même format XML standard convient aussi.

- Choisis le fichier .xml : l'aperçu montre le nombre de tâches, de jalons et de liens, les dates du planning, les personnes affectées et les premières lignes de l'arborescence. Rien n'est écrit avant **Importer**.
- **Repris** : l'arborescence (les tâches récapitulatives deviennent des cartes parentes), les dates des tâches, les jalons, les liens avec leur type (fin → début, début → début, fin → fin, début → fin) et leur décalage en jours, l'avancement (100 % = terminée), les notes (dans la description) et les personnes affectées, rapprochées des utilisateurs, des porteurs du projet puis de l'annuaire. Une affectation à moins de 100 % est reprise dans la charge.
- **Pas repris** : les calendriers (les jours travaillés sont ceux du projet), les champs personnalisés, les tâches inactives et les décalages exprimés en %. Au-delà de 6 niveaux, les tâches sont rattachées au dernier niveau permis. L'aperçu le signale.
- Toute tâche datée arrive au planning. **Créer sous** choisit la carte parente ; le plus simple est un projet vide, créé par un admin.
- **Figer une version après l'import** (coché par défaut) garde le planning tel qu'il est arrivé : la vue Gantt montrera ensuite ce qui a glissé depuis.
- Personne n'est prévenu par e-mail. Réimporter le même fichier crée des doublons.

## Exporter vers Zoho Projects

Dans le menu du projet (clic sur son nom en haut à gauche), **⇪ Exporter pour Zoho Projects…** ouvre une fenêtre qui prépare des fichiers CSV pour l'import de Zoho Projects (Tâches › Importer, format CSV).

### Choisir les tâches

- **Tout le projet**, ou **les jalons et les tâches avec un tag** (par exemple un tag « Zoho » posé sur les livrables qui intéressent les autres projets). Dans ce cas, leurs tâches parentes sont ajoutées pour garder la structure.
- **Niveaux au plus** (4 par défaut) : au-delà, une tâche remonte sous son ancêtre du dernier niveau gardé, pour respecter la limite de ton portail Zoho.
- Le choix est retenu pour le projet dans ce navigateur.

Le fichier contient :

- une ligne par tâche, les parents avant leurs enfants : la colonne **Parent Task ID** recrée l'arborescence ;
- **Predecessor** reprend les dépendances entre tâches exportées au format de Zoho (`T3 FS + 2d`), avec les quatre types de lien et le décalage ;
- dates de début et de fin pour une tâche au planning, échéance comme date de fin sinon (dates au format `aaaa-mm-jj`, à choisir dans l'assistant d'import) ;
- responsables par e-mail, statut, priorité (P0 et P1 deviennent High), avancement, tags, et une colonne par champ personnalisé ;
- un **jalon** devient une tâche d'un jour avec le tag « Milestone » : les jalons de Zoho sont des objets à part ;
- les liens et l'origine de la carte, à la fin de la description ;
- la colonne **MyAssistant ID** : importe-la dans un champ personnalisé Zoho pour retrouver chaque tâche.

Réimporter le fichier dans Zoho crée de nouvelles tâches au lieu de mettre à jour les anciennes : l'export sert au premier chargement.

### Reporter les glissements

**Dates à reporter dans Zoho** télécharge, pour les mêmes tâches, celles dont le début ou la fin a bougé depuis une version figée du planning (Gantt › Versions), et celles apparues depuis, avec l'ancienne et la nouvelle date et le glissement de fin en jours, les plus gros d'abord. Fige une version après chaque mise à jour de Zoho : la prochaine liste ne contiendra que ce qui a bougé depuis. Retrouve chaque tâche dans Zoho par son MyAssistant ID.

Ne passent pas : l'Activité, les observateurs, la récurrence et le lien avec Google Tasks. Règle les jours ouvrés du projet Zoho avant l'import : Zoho recalcule les dates des tâches liées avec son propre calendrier.

## Google Tasks

Chacun synchronise **ses propres** listes Google Tasks avec les projets où il est éditeur ou admin. Qui n'est lecteur que de ses projets n'a ni **Importer › Depuis Google Tasks**, ni « À trier », ni la synchro automatique : il ne pourrait rien écrire dans un projet. S'il perd ses derniers droits d'éditeur, sa synchro automatique se coupe d'elle-même.

### Synchroniser

- **Importer › Depuis Google Tasks**, dans l'en-tête, lance une synchro, puis affiche ce qui est arrivé.
- Dans le menu de ton avatar, **Synchro Google Tasks automatique** la relance toutes les 30 minutes, du lundi au vendredi de 7 h à 20 h, même navigateur fermé. L'import à la main, lui, marche à toute heure.

### Ce qui est synchronisé

- **Une liste Google au nom d'un projet** (son nom ou son code, sans tenir compte des majuscules ni des accents) est rangée dans ce projet : chaque tâche ouverte y devient une carte. Une liste qui correspond à plusieurs projets est ignorée.
- **Tes cartes ouvertes sans sous-tâche** sont envoyées dans une seule liste Google, **« MyAssistant »**, avec le code du projet devant le titre (`[MIGR] Relancer François`). L'application reste maître du titre et de l'échéance.
- **Terminé / pas terminé** se synchronise dans les deux sens : le côté modifié en dernier l'emporte.
- Une carte venue d'un mail Gmail garde le lien vers ce mail (**Origine**).
- Une carte supprimée dans l'application n'est jamais réimportée.

### 📥 À trier

Les tâches ouvertes de tes autres listes Google attendent dans **À trier** (le compteur s'affiche dans l'en-tête). Pour chacune :

- **Ranger** : choisis un projet et, si tu veux, un lot ; la tâche devient une carte liée à Google Tasks.
- **Rattacher…** : lie la tâche Google à une carte qui existe déjà. L'application garde son titre et son échéance ; les notes de la tâche Google deviennent un commentaire.
- **Ignorer** : ne plus la proposer (elle reste dans Google Tasks).

Après une synchro, la section **Importées dans un projet** liste les tâches rangées d'office. **Ignorer** les retire du projet sans les toucher dans Google ; elles passent alors dans « À trier » pour être rangées ailleurs.

## Administration

Le bouton **⚙ Administration** apparaît pour un administrateur de l'application ou d'au moins un projet. Le menu de gauche liste tes projets, puis les réglages de l'application.

### Rôles

| Rôle | Peut… |
|---|---|
| Administrateur de l'application | Tout gérer : créer et renommer des projets, inscrire des utilisateurs, mettre à jour les classeurs. Voit tous les projets. |
| Admin du projet | Gérer les membres, tags, champs personnalisés et jours travaillés du projet, et modifier ses cartes. |
| Éditeur | Créer et modifier les cartes du projet, y ranger ses Google Tasks. |
| Lecteur | Consulter le projet, sans rien modifier. Sur un projet ouvert à tout le domaine, toute personne du domaine est lectrice, même non inscrite. |

Les droits réels sont des **partages Drive** : chaque projet est un classeur Google Sheets, partagé en modification avec ses admins et éditeurs, en lecture avec ses lecteurs.

### Projets

- **Créer le projet** (administrateur de l'application) : un nom et, si tu veux, un code court (par exemple `MIGR`) ; laissé vide, le code est numéroté automatiquement `PRJ-00001`, `PRJ-00002`… Le code ne change plus ensuite : il figure dans les liens, devant les titres dans Google Tasks et dans le nom du classeur. Le classeur du projet est créé dans le dossier par défaut des projets (voir **Paramètres**), indiqué sous le formulaire ; **Changer de dossier pour ce projet** permet de coller le lien d'un autre dossier Drive pour ce projet seulement. Les projets existants ne bougent pas : tu peux les déplacer toi-même dans Drive, leurs liens et leurs partages restent valables (dans un Drive partagé, seuls les gestionnaires peuvent déplacer un fichier).
- **Nom et couleur** (administrateur de l'application) : renomme le projet ou change sa couleur. Le code ne change pas : il figure dans les liens déjà envoyés, devant le titre des tâches dans Google Tasks et dans le nom du classeur, qui reste donc le même.
- **Description** : objectif, périmètre, jalons clés, acteurs, acronymes. Le texte s'affiche en tête de l'onglet **README**, le premier du classeur, suivi d'une description de chaque onglet et de chaque colonne, des champs personnalisés et des tags du projet. L'appli réécrit cet onglet à chaque changement : ne le modifie pas à la main. Pour faire analyser le projet par Gemini, donne-lui le classeur avec @ : il lit d'abord cet onglet. L'onglet est dans la langue de l'appli de qui enregistre la description. Tous les membres le voient, lecteurs compris.
- **Membres** : inscris un utilisateur actif avec son rôle. Le rôle est aussi appliqué au partage Drive du classeur ; retirer un membre retire le partage. Google n'envoie plus son e-mail de partage : coche **Envoyer une invitation** pour que le nouveau membre reçoive, de ta part, un e-mail avec le projet, son rôle et le lien direct vers l'appli (en français et en anglais). La première fois, il y trouve aussi les trois étapes de la première ouverture (dont l'écran d'autorisation Google) et ses premiers pas ; une fois qu'il a ouvert l'appli, les invitations suivantes sont courtes. Il peut répondre directement à l'e-mail : la réponse t'arrive. Case décochée, aucun e-mail ne part ; un changement de rôle n'en envoie pas. Si ton compte n'a pas encore autorisé l'envoi d'e-mails, le membre n'est pas inscrit : un bandeau propose **Autoriser l'envoi d'e-mails**, accepte l'écran Google puis clique de nouveau sur **Ajouter**.
- **Tags** : les tags proposés sur les cartes, avec leur couleur. Un tag retiré reste sur les cartes qui l'ont déjà.
- **Champs personnalisés** : texte, nombre, date, liste ou case à cocher. Choisis s'ils s'affichent **sur la carte** et dans quel ordre. Le type ne change plus une fois le champ créé ; un champ retiré garde ses valeurs dans le classeur mais n'est plus affiché.
- **Jours travaillés** : les jours de la semaine qui comptent dans les durées et les décalages. Les dates déjà posées ne bougent pas ; le changement compte à la prochaine modification du planning.
- **Lecture par tout le domaine** (administrateur de l'application) : toute personne du domaine peut consulter le projet en lecture, sans être inscrite, par exemple dans un Gantt intégré à un Google Site. Le classeur du projet et le classeur central passent en « Toute personne du domaine disposant du lien », en lecture : personne ne reçoit d'e-mail, mais qui a le lien peut aussi ouvrir le classeur brut. Un utilisateur désactivé reste exclu. Décocher remet le partage « Restreint ».
- **Ouvrir le classeur** et **Ouvrir le tableau** mènent au Google Sheet et au Kanban du projet.

### Application

- **Utilisateurs** : les personnes qui peuvent utiliser l'application, avec leur rôle (Administrateur ou Membre) et leur état (actif ou non). Un membre ne voit que les projets où il est inscrit. Ajouter un utilisateur lui partage le classeur central en lecture (en écriture pour un administrateur) ; si quelqu'un a pourtant le message « Tu n'as pas accès au classeur central » (ajouté à la main dans le classeur, partage retiré dans Drive), **Réparer les accès** remet les partages qui manquent, sur le classeur central et sur les classeurs projet, sans rien enlever ni envoyer d'e-mail.
- **Modèle des classeurs** : après une mise à jour de l'application, **Vérifier les classeurs** liste ceux qui ont du retard et **Tout mettre à jour** ajoute les colonnes et onglets manquants. Rien n'est jamais supprimé. Un classeur est aussi mis à jour à son ouverture.
- **Sauvegardes** : coche **Sauvegarder chaque nuit** pour qu'une copie du classeur central et de chaque classeur projet soit faite vers 2 h du matin, dans un dossier daté. Choisis combien en garder (14 par défaut) : les plus anciennes vont à la corbeille de Drive, récupérables 30 jours ; une sauvegarde incomplète ne chasse jamais les bonnes. La sauvegarde tourne avec le compte de l'administrateur qui l'a activée (un administrateur de l'application est éditeur de tous les classeurs) ; en cas d'échec, Google lui envoie un e-mail. **Sauvegarder maintenant** en fait une tout de suite, par exemple avant une grosse modification.
  - **Dossier** (réglé dans **Paramètres**) : par défaut « MyAssistant_Sauvegardes », créé à côté du classeur central. Mieux vaut coller le lien d'un dossier hors du Drive partagé des classeurs : une sauvegarde rangée au même endroit disparaît avec lui. Le dossier peut être déplacé dans Drive, l'application le retrouve. Il contient les données de tous les projets : ne le partage qu'aux administrateurs.
  - **Restaurer un projet** : choisis la sauvegarde, puis le projet. Ses tâches, tags, activité, versions, champs et réglages redeviennent ce qu'ils étaient, dans le même classeur : les liens envoyés, les partages et les membres ne changent pas. Tout ce qui a été fait depuis dans ce projet est remplacé ; l'état d'avant est d'abord copié dans le dossier des sauvegardes. Des Google Tasks liées à des cartes créées après la sauvegarde peuvent revenir dans « À trier ». Le classeur central se restaure à la main, depuis sa copie dans le dossier daté.
- **Paramètres** : le **dossier des nouveaux projets**, où chaque nouveau classeur projet est créé par défaut (colle le lien d'un dossier Drive, par exemple « MyAssistant_Projects », puis **Changer de dossier** ; vide : le dossier du classeur central). Si ce dossier ne s'ouvre plus, les projets sont créés à côté du classeur central et l'administration le signale. Le **dossier des sauvegardes** se règle au même endroit (voir **Sauvegardes**).

### Première installation

Au tout premier lancement, la personne qui a déployé l'application choisit le **classeur central** (liste des utilisateurs et registre des projets) : en créer un nouveau, ou reprendre un Google Sheet existant, par exemple dans le Drive partagé. Elle devient administratrice de l'application. Les autres personnes y accèdent une fois ajoutées comme utilisateurs ; rien n'est partagé avant.

## Astuces et dépannage

- **Je ne vois aucun projet** : demande à un administrateur de t'inscrire comme membre d'un projet.
- **Une modification n'apparaît pas** : attends la fin de la pastille « Enregistrement… », puis recharge la page.
- **Après une mise à jour de l'application**, si l'écran semble ancien : patiente une à deux minutes, puis recharge avec **Ctrl+F5**. Le numéro de build (commit et date) est affiché en bas du menu de ton avatar, et à côté du titre de l'administration : compare-le au dernier commit de la branche principale pour savoir si la bonne version est déployée.
- **Ce qui a changé** : l'entrée « Nouveautés » du menu de ton avatar liste les évolutions récentes, jour par jour. Un point bleu sur l'avatar signale qu'il y en a depuis ta dernière visite ; les lignes concernées sont surlignées.
- **Le Gantt ou le graphe ne s'affiche pas** : ces vues chargent une bibliothèque depuis Internet ; un bloqueur de publicité ou le réseau peut l'empêcher.
- **Les données sont dans Google Sheets** : chaque projet a son classeur (onglets Tasks, Members, Tags, Activity, Versions, Fields). Évite de le modifier à la main pendant que l'application travaille.
- Les préférences d'affichage (vue, tri, sous-tâches, zoom, couleur, niveaux) sont propres à chaque navigateur.
