/**
 * Notes de version (ui/releases.md) : une section `## <date>` par jour, une
 * puce par modification visible, terminée par son numéro de PR entre
 * parenthèses, « (#249) » ou « (#233, #235) ». Le plus grand numéro sert de
 * repère côté client : la pastille « Nouveautés » s'allume tant que le
 * navigateur n'a pas vu ce numéro.
 */

/** Numéros cités par une ligne de notes, dans l'ordre. */
export function releaseNumbers(line: string): number[] {
  const tail = /\(((?:#\d+(?:,\s*)?)+)\)\s*$/.exec(line);
  return tail ? (tail[1].match(/\d+/g) || []).map(Number) : [];
}

/** Numéro le plus récent des notes, 0 s'il n'y en a aucun. */
export function latestRelease(source: string): number {
  return String(source || '').split('\n')
    .reduce((max, line) => Math.max(max, ...releaseNumbers(line)), 0);
}
