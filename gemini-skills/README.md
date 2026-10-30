# Skills Gemini

Instructions de skills Gemini (anciennement « Gems ») utilisés autour de MyAssistant. L'appli n'appelle aucune IA elle-même : sans projet Google Cloud, ni le service Vertex AI d'Apps Script ni les agents Gemini Enterprise ne sont utilisables. L'IA reste donc dans Gemini, côté Workspace, et l'appli ne fait que lire ou écrire des formats simples.

Chaque fichier contient le texte à coller dans les instructions du skill, précédé d'une courte notice.

| Fichier | Rôle |
|---|---|
| [extracteur-actions.md](extracteur-actions.md) | Extrait les actions et les décisions d'un compte rendu, d'un mail ou d'un chat, une ligne par élément. |

Quand un skill change de format de sortie, mettre à jour ici le code qui le lit (s'il existe) dans la même PR.
