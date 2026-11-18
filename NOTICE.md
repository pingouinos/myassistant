# Propriété et licence

<!-- À COMPLÉTER avant le premier push : ligne de copyright et licence validées avec Airbus. -->

Copyright © 2026 [TITULAIRE À CONFIRMER — par exemple « Airbus … »]. Tous droits réservés.

Code source cédé le [DATE] par Sébastien Couet à [ENTITÉ À CONFIRMER], qui en assure désormais la maintenance et l'évolution.

Licence : [À CONFIRMER — usage interne, propriétaire].

## Composants tiers

Aucune bibliothèque tierce n'est bundlée dans `projects.gs`. Deux bibliothèques sont chargées par le navigateur depuis un CDN public (jsDelivr, puis unpkg en secours) :

| Bibliothèque | Usage | Licence | À vérifier |
|---|---|---|---|
| `dhtmlx-gantt` v10, édition Standard | vue Gantt (`ui/index.html`) | **GPL v2** (une licence commerciale existe chez l'éditeur) | Compatibilité de la GPL avec un usage interne, et chargement depuis un CDN public autorisé ou non |
| `vis-network` | vue Graphe (`ui/network.js`) | Apache-2.0 ou MIT, au choix | Chargement depuis un CDN public autorisé ou non |

Les dépendances de développement (esbuild, TypeScript, Vitest, ExcelJS, clasp…) servent à construire et tester, et ne sont pas livrées dans l'application.
