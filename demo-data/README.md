# Jeu de démo de MyAssistant Projects

Trois projets fictifs qui font voir chaque fonctionnalité de l'app `projects` :

- **AERO** · Démonstrateur de propulsion électrique : un vrai planning de 7 mois, 92 tâches sur 6 niveaux, le plus parlant pour une démo (voir [AERO](#aero--démonstrateur-de-propulsion-électrique)) ;
- **DEMO** · Migration ERP : 35 tâches sur 4 lots ;
- **DEMO2** · Migration messagerie : 6 tâches, surtout là pour le sélecteur de projets et les rôles.

Les dates sont calculées à partir du jour de génération : les fichiers du dossier `demo-data/` du dépôt vieillissent (le projet AERO paraît en retard partout au bout de quelques semaines). Pour un jeu à jour, relancer `npm run demo-data`, qui réécrit ce dossier.

## Fichiers

| Fichier | À coller dans |
|---|---|
| `Demo_Central_Users.xlsx` | onglet `Users` du classeur central (`MyAssistant_Data`) |
| `Demo_Project_DEMO.xlsx` | onglets `Tasks`, `Members`, `Tags`, `Activity`, `Versions`, `Fields` de `MyAssistant_Project_DEMO` |
| `Demo_Project_DEMO2.xlsx` | mêmes onglets dans `MyAssistant_Project_DEMO2` (`Versions` et `Fields` y sont vides) |
| `Demo_Project_AERO.xlsx` | mêmes onglets, plus `Settings`, dans `MyAssistant_Project_AERO` |
| `Demo_Project_AERO.xml` | ou, plus vite : Importer › Depuis un fichier de planning, dans un projet AERO vide (voir plus bas) |

## Import

1. **Créer les projets dans l'app.** Administration › nouveau projet : code `DEMO`, nom « Migration ERP (démo) », puis code `DEMO2`, nom « Migration messagerie (démo) », et code `AERO`, nom « Démonstrateur propulsion électrique (démo) ». L'app crée les classeurs, les inscrit au registre et vous met admin.
2. **Ouvrir les fichiers .xlsx** dans Drive avec Google Sheets.
3. **Mettre vos adresses.** Dans chaque fichier, Ctrl+H avec « Rechercher dans toutes les feuilles » coché : d'abord `vous@votre-domaine.fr` → votre adresse, puis `votre-domaine.fr` → votre domaine. Les collègues fictifs (Alice, Bob, Chloé, David, Emma, Hugo, Inès, Karim) n'ont pas besoin d'exister : ils apparaissent comme porteurs et membres, et rien ne leur est partagé tant qu'on ne les modifie pas dans l'Administration.
4. **Copier les lignes, onglet par onglet.** Dans le fichier de démo, cliquer A2, puis Ctrl+Maj+Fin, puis Ctrl+C. Dans le classeur cible, même onglet, cliquer la première cellule vide de la colonne A, puis Ctrl+Maj+V (valeurs uniquement).
   - Dans `Members`, coller sous votre propre ligne.
   - Dans `Users`, coller sous les lignes existantes.
   - Dans `Settings` (AERO), coller sous les lignes existantes ; si une clé (`workingDays`…) y est déjà, garder une seule ligne, celle de la démo.
   - Les en-têtes de la ligne 1 sont dans le même ordre que ceux d'un classeur créé par l'app. Si vous collez dans un classeur plus ancien, vérifiez d'abord que la ligne 1 est identique.
5. **Recharger l'app** (Ctrl+F5) et choisir le projet DEMO.

## À regarder

- **Kanban**
  - Les cinq colonnes d'état et les priorités P0 à P3.
  - Des retards : « Relancer le fournisseur… » et « Envoyer le compte rendu atelier Achats ».
  - Des porteurs : plusieurs personnes, un porteur en texte libre (« Prestataire intégrateur »), une carte sans porteur ni échéance.
  - Les tags en couleur, les liens en vignettes (plusieurs par carte), le fil d'Ariane des sous-tâches.
- **Champs personnalisés.** DEMO a quatre champs (Administration › projet › Champs personnalisés) : Fournisseur (liste) et Contrat signé (case) en pastilles sur les cartes « Dossier d'architecture », « Paramétrage » et « Interface comptable », Budget (k€) et Recette prévue dans leur fiche. La recherche avancée les propose sous « Champs personnalisés » (ex. Budget (k€) est supérieur à 50).
- **Modèles.** « Depuis un modèle » (à côté de « + Nouvelle carte ») propose « Atelier métier » : support, atelier (jalon lié) et compte rendu, recréés sous la tâche choisie et décalés au jour choisi. Une carte ouverte s'enregistre en modèle avec « Enregistrer comme modèle ».
- **Arbre à 4 niveaux.** Lot 1 › Note de cadrage › Recueil des besoins › Envoyer le questionnaire. Lot 2 › Ateliers processus › Atelier Achats / Finance › actions.
- **Gantt**
  - Les lots prennent les dates et l'avancement cumulés de leurs enfants au planning.
  - Les dépendances fin → début.
  - Les jalons sont verrouillés 🔒 par défaut. « Go / No-go » est déverrouillé et se glisse.
  - **Conflit ⚠** sur « Interface comptable » : la tâche est verrouillée et commence avant la fin de sa dépendance.
  - Les actions hors planning rattachées à un lot sont comptées sur sa barre, sans barre à elles.
- **Versions.** V1 « Planning initial » et V2 « Re-planification » (fille de V1) : comparer à l'une ou l'autre pour voir la dérive par tâche et sur la fin du projet.
- **Activité d'une carte**
  - Des commentaires de plusieurs personnes.
  - Un commentaire modifié, sur « Dossier d'architecture ».
  - Le journal des changements : création, état, porteur, dates, verrou, « Au planning ».
- **Séries récurrentes.** « COPIL mensuel » (hors planning) et « Point hebdo équipe projet » (au planning, repliée dans le Gantt) portent leurs occurrences en sous-tâches, comme dans MS Project. Changer le rythme dans la fiche régénère celles pas encore commencées.
- **Google Tasks.** « Préparer la convocation du comité utilisateurs » est liée à une tâche de la liste d'Alice. Pour vous, elle n'est modifiable que dans l'app.
- **Suppression douce.** « Ancienne action supprimée » est dans le Sheet (`status` = deleted) mais pas dans l'app.
- **Rôles**
  - DEMO : Alice admin du projet, Bob et Chloé éditeurs, David lecteur.
  - DEMO2 : Bob admin, Emma éditrice, Alice lectrice.
  - Dans `Users`, Emma est inactive.

## AERO · Démonstrateur de propulsion électrique

Un cycle en V complet : spécification, conception préliminaire et détaillée, fabrication avec deux fournisseurs, essais sur banc, qualification. Le lancement est quatre mois avant le jour de génération : la conception est finie, la fabrication en cours, les essais à venir.

### Deux façons de le charger

- **Classeur (complet, recommandé).** Copier les onglets de `Demo_Project_AERO.xlsx` comme ci-dessus. Tout y est : tags, champs, commentaires, observateurs, versions, séries, actions, capacités.
- **Fichier XML (une minute).** Dans le projet AERO vide : Importer › Depuis un fichier de planning, choisir `Demo_Project_AERO.xml`, cocher « Figer une version ». C'est aussi la démonstration de l'import d'un export Celoxis ou MS Project. Le format ne transporte que le planning : arbre, dates, jalons, avancement, notes, liens typés avec décalage, personnes et % d'affectation. Pas de tags, champs, commentaires, observateurs, versions passées, séries, actions hors planning ni verrou. Les personnes absentes de l'annuaire restent en texte libre.

### À regarder

- **Arbre à 6 niveaux.** Lot 4 › Moteur électrique › Stator › Bobinage › Contrôle diélectrique › « Envoyer le PV d'essai diélectrique au client ».
- **Gantt**
  - Cinq revues client en jalons : SRR, PDR, CDR, TRR, revue de qualification, puis « Fin du démonstrateur ».
  - Les quatre types de lien, avec délai et avance : début → début + 3 j (« Analyse fonctionnelle des dangers »), fin → fin + 2 j (« Analyse de sécurité préliminaire »), début → fin (« Location du banc provisoire »), fin → début + 10 j (« Dépouillement des offres »), avance de 3 j (« Dossier de justification »).
  - Le chemin critique passe par l'approvisionnement des cellules de batterie, commandé dès le choix des fournisseurs.
  - **Conflit ⚠** sur « Livraison moteur (date contractuelle) » : verrouillée, elle tombe avant la fin de l'assemblage.
  - Calendrier lundi-vendredi : durées et décalages en jours travaillés.
- **Versions et glissements.** V1 « Référence SRR », V2 « Référence PDR », V3 « Point hebdo semaine dernière », en chaîne. Comparer à V1 : la fin du projet a glissé, une partie propre (dépouillement, conception logiciel, cellules), une partie subie. Comparer à V3 : 3 jours de plus sur les cellules cette semaine, et 2 sur le bobinage (hors chemin critique). L'onglet « Glissements » montre le dernier commentaire de chaque tâche.
- **Retards et blocages.** « Approvisionnement des cellules » en attente et en retard, « Instrumentation du banc » bloquée faute de capteurs, « Assemblage des modules » qui n'a pas pu démarrer.
- **Charge.** Affectations en % (Alice à 80 % sur l'architecture, Bob partagé entre plusieurs tâches…) et capacités : Karim à 50 % sur le projet, Alice à 80 %. Des surcharges apparaissent en décembre.
- **Champs personnalisés.** Fournisseur, Coût (k€), DAL logiciel, Réf. exigence, Revue client, Livraison promise. « Livraison moteur » n'affiche que deux champs sur sa carte.
- **Observateurs** sur les revues, le codage et la préparation du COPIL.
- **Pilotage.** COPIL mensuel au planning, point d'équipe hebdomadaire hors planning, actions du Kanban (dont une venue de la liste Google Tasks de Karim, une sans porteur ni échéance).
- **Modèle** « Campagne d'essai » (procédure, exécution, rapport, liés), dans « Depuis un modèle ».
- **Rôles.** Alice admin du projet, Bob, Chloé, David, Hugo et Inès éditeurs, Karim lecteur.

## Attention

- **Google Tasks.** Une synchro lancée depuis l'app (bouton, ou synchro automatique toutes les 15 min si elle est activée) pousse vos tâches ouvertes sans sous-tâche dans votre liste Google « MyAssistant », sous la forme « [DEMO] titre ». Cela fait neuf tâches pour DEMO et DEMO2, et une quinzaine de plus pour AERO (jalons et actions où vous êtes porteur). Si vous n'en voulez pas, ne synchronisez pas pendant la démo.
- **Nettoyage.** Supprimer les classeurs `MyAssistant_Project_DEMO*` et `MyAssistant_Project_AERO`, leurs lignes dans l'onglet `ProjectRegistry`, et les huit lignes ajoutées dans `Users`.
