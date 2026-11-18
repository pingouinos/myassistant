# Propriété et licence

Copyright © 2026 Airbus [ENTITÉ À PRÉCISER, par exemple « Airbus Operations SAS »]. Tous droits réservés.

## Cession

Ce logiciel, MyAssistant, a été cédé le [DATE] par Sébastien Couet (l'auteur) à [ENTITÉ AIRBUS] (le cessionnaire), dans les conditions de [RÉFÉRENCE DE L'ACCORD DE CESSION SIGNÉ]. Le cessionnaire en assure désormais la maintenance et l'évolution, et en fixe les conditions d'usage interne.

## Droit de réutilisation conservé par l'auteur

Conformément à l'accord cité ci-dessus, le cessionnaire concède à l'auteur une licence non exclusive, gratuite, perpétuelle, mondiale et irrévocable d'utiliser, de copier, de modifier et de distribuer la version du code source cédée à la date ci-dessus, ainsi que ses œuvres dérivées, y compris dans un cadre professionnel pour un autre employeur ou client.

Cette licence ne couvre pas :
- les modifications apportées au code par le cessionnaire après la date de cession ;
- les données, configurations et documents propres au cessionnaire ;
- les marques et noms du cessionnaire.

En cas de divergence, l'accord de cession signé prévaut sur le présent fichier.

## Composants tiers

Aucune bibliothèque tierce n'est bundlée dans `projects.gs`. Deux bibliothèques sont chargées par le navigateur depuis un CDN public (jsDelivr, puis unpkg en secours) :

| Bibliothèque | Usage | Licence | À vérifier |
|---|---|---|---|
| `dhtmlx-gantt` v10, édition Standard | vue Gantt (`ui/index.html`) | **GPL v2** (une licence commerciale existe chez l'éditeur) | Compatibilité de la GPL avec un usage interne, et chargement depuis un CDN public autorisé ou non |
| `vis-network` | vue Graphe (`ui/network.js`) | Apache-2.0 ou MIT, au choix | Chargement depuis un CDN public autorisé ou non |

Les dépendances de développement (esbuild, TypeScript, Vitest, ExcelJS, clasp…) servent à construire et tester, et ne sont pas livrées dans l'application.
