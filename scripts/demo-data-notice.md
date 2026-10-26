# Jeu de démo de MyAssistant Projects

Deux projets fictifs qui font voir chaque fonctionnalité de l'app `projects` :

- **DEMO** · Migration ERP : 35 tâches sur 4 lots ;
- **DEMO2** · Migration messagerie : 6 tâches, surtout là pour le sélecteur de projets et les rôles.

Les dates sont calculées à partir du jour de génération. Pour un jeu à jour, relancer `npm run demo-data`.

## Fichiers

| Fichier | À coller dans |
|---|---|
| `Demo_Central_Users.xlsx` | onglet `Users` du classeur central (`MyAssistant_Data`) |
| `Demo_Project_DEMO.xlsx` | onglets `Tasks`, `Members`, `Tags`, `Activity`, `Versions`, `Fields` de `MyAssistant_Project_DEMO` |
| `Demo_Project_DEMO2.xlsx` | mêmes onglets dans `MyAssistant_Project_DEMO2` (`Versions` et `Fields` y sont vides) |

## Import

1. **Créer les deux projets dans l'app.** Administration › nouveau projet : code `DEMO`, nom « Migration ERP (démo) », puis code `DEMO2`, nom « Migration messagerie (démo) ». L'app crée les classeurs, les inscrit au registre et vous met admin.
2. **Ouvrir les trois fichiers .xlsx** dans Drive avec Google Sheets.
3. **Mettre vos adresses.** Dans chacun des trois fichiers, Ctrl+H avec « Rechercher dans toutes les feuilles » coché : d'abord `vous@votre-domaine.fr` → votre adresse, puis `votre-domaine.fr` → votre domaine. Les collègues fictifs (Alice, Bob, Chloé, David, Emma) n'ont pas besoin d'exister : ils apparaissent comme porteurs et membres, et rien ne leur est partagé tant qu'on ne les modifie pas dans l'Administration.
4. **Copier les lignes, onglet par onglet.** Dans le fichier de démo, cliquer A2, puis Ctrl+Maj+Fin, puis Ctrl+C. Dans le classeur cible, même onglet, cliquer la première cellule vide de la colonne A, puis Ctrl+Maj+V (valeurs uniquement).
   - Dans `Members`, coller sous votre propre ligne.
   - Dans `Users`, coller sous les lignes existantes.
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

## Attention

- **Google Tasks.** Une synchro lancée depuis l'app (bouton, ou synchro automatique toutes les 15 min si elle est activée) pousse vos tâches ouvertes sans sous-tâche dans votre liste Google « MyAssistant », sous la forme « [DEMO] titre ». Cela fait neuf tâches (huit dans DEMO, une dans DEMO2). Si vous n'en voulez pas, ne synchronisez pas pendant la démo.
- **Nettoyage.** Supprimer les deux classeurs `MyAssistant_Project_DEMO*`, les lignes DEMO et DEMO2 de l'onglet `ProjectRegistry`, et les cinq lignes ajoutées dans `Users`.
