# Skills Gemini

Instructions de skills Gemini (anciennement « Gems ») utilisés autour de MyAssistant. L'appli n'appelle aucune IA elle-même : sans projet Google Cloud, ni le service Vertex AI d'Apps Script ni les agents Gemini Enterprise ne sont utilisables. L'IA reste donc dans Gemini, côté Workspace, et l'appli ne fait que lire ou écrire des formats simples.

Chaque fichier contient le texte à coller dans les instructions du skill, précédé d'une courte notice.

| Fichier | Rôle |
|---|---|
| [extracteur-actions.md](extracteur-actions.md) | Extrait les actions, les décisions et les risques d'un compte rendu, d'un mail ou d'un chat, une ligne par élément. |

Quand un skill change de format de sortie, mettre à jour ici le code qui le lit (s'il existe) dans la même PR.

## Donner un classeur projet à un skill

Chaque classeur projet commence par un onglet `README`, écrit par l'appli : la description du projet (Administration › projet › Description), puis le rôle de chaque onglet et de chaque colonne, les champs personnalisés et les tags du projet (`packages/projects/src/model/readme.ts`). Un skill qui lit un classeur projet avec @ doit commencer ses instructions par :

> Lis d'abord l'onglet README du classeur : il décrit le projet et explique comment lire les autres onglets (arbre des tâches par parentId, liens du Gantt, champs personnalisés). Ignore les lignes de Tasks dont status vaut « deleted » ou template vaut TRUE.

Le skill lit le classeur, il n'y écrit jamais.
