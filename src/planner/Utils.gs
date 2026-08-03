/**
 * Utils.gs
 * -----------------------------------------------------------------------
 * Fonctions utilitaires pures (dates, chaînes, identifiants) partagées
 * par les autres fichiers serveur.
 * -----------------------------------------------------------------------
 */

/**
 * Normalise une chaîne pour la comparaison d'en-têtes de colonnes :
 * minuscules, sans accents, sans espaces ni ponctuation.
 * Ex: "Date Début" -> "datedebut", "Ressource(s)" -> "ressources"
 */
function normalizeKey_(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '') // retire les diacritiques (accents), ex: "é" -> "e"
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

/**
 * Convertit la valeur brute d'une cellule "date" en chaîne 'YYYY-MM-DD'
 * exploitable côté client. Gère à la fois les cellules formatées comme
 * dates par Sheets (objet Date) et les cellules texte.
 */
function formatDateForClient_(cellValue) {
  if (!cellValue) return null;
  var tz = Session.getScriptTimeZone();
  if (Object.prototype.toString.call(cellValue) === '[object Date]') {
    if (isNaN(cellValue.getTime())) return null;
    return Utilities.formatDate(cellValue, tz, 'yyyy-MM-dd');
  }
  var str = String(cellValue).trim();
  if (!str) return null;
  // Déjà au format ISO ?
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.substring(0, 10);

  // Texte au format JJ/MM/AAAA ou JJ-MM-AAAA (convention européenne) :
  // interprété explicitement plutôt que via new Date(), qui suppose le
  // format américain MM/JJ/AAAA et produit des dates fausses ou invalides
  // (ex: "23/09/2025" est le 23 septembre en JJ/MM/AAAA, mais un mois 23
  // inexistant si on le lit à tort en MM/JJ/AAAA).
  var eu = /^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/.exec(str);
  if (eu) {
    var day = parseInt(eu[1], 10);
    var month = parseInt(eu[2], 10);
    var year = parseInt(eu[3], 10);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      var euDate = new Date(year, month - 1, day);
      if (!isNaN(euDate.getTime())) return Utilities.formatDate(euDate, tz, 'yyyy-MM-dd');
    }
  }

  var parsed = new Date(str);
  if (!isNaN(parsed.getTime())) {
    return Utilities.formatDate(parsed, tz, 'yyyy-MM-dd');
  }
  return null;
}

/**
 * Convertit une chaîne 'YYYY-MM-DD' (envoyée par le client) en objet Date
 * au fuseau horaire du script, pour écriture dans une cellule Sheets.
 */
function formatDateForSheet_(isoDateString) {
  if (!isoDateString) return '';
  var parts = String(isoDateString).split('-');
  if (parts.length !== 3) return '';
  var y = parseInt(parts[0], 10);
  var m = parseInt(parts[1], 10);
  var d = parseInt(parts[2], 10);
  if (!y || !m || !d) return '';
  return new Date(y, m - 1, d);
}

/** Découpe la cellule "Dépendances" ("T1, T2") en tableau ['T1','T2']. */
function parseDependencies_(cellValue) {
  var str = String(cellValue || '').trim();
  if (!str) return [];
  return str.split(',')
    .map(function (s) { return s.trim(); })
    .filter(function (s) { return s !== ''; });
}

/** Assemble un tableau d'identifiants en chaîne "T1,T2" pour la cellule. */
function joinDependencies_(depsArray) {
  if (!depsArray || !depsArray.length) return '';
  return depsArray.join(',');
}

/**
 * Interprète une cellule "booléenne" (ex: colonne "Locked") de façon
 * tolérante : vraie case à cocher Sheets (booléen natif), ou texte
 * TRUE/yes/x/1/oui — insensible à la casse.
 */
function parseBoolean_(cellValue) {
  if (typeof cellValue === 'boolean') return cellValue;
  var s = String(cellValue || '').trim().toLowerCase();
  return s === 'true' || s === 'x' || s === 'yes' || s === 'oui' || s === '1';
}

/** Borne une valeur numérique entre min et max. */
function clamp_(num, min, max) {
  if (isNaN(num)) return min;
  return Math.max(min, Math.min(max, num));
}

/**
 * Génère le prochain identifiant de tâche disponible sous la forme "T<n>",
 * en se basant sur le plus grand suffixe numérique déjà utilisé. Reste
 * robuste même si des identifiants ne suivent pas ce format (ils sont
 * simplement ignorés dans le calcul du maximum).
 */
function generateTaskId_(existingIds) {
  var max = 0;
  (existingIds || []).forEach(function (id) {
    var match = /^T(\d+)$/.exec(String(id).trim());
    if (match) {
      var n = parseInt(match[1], 10);
      if (n > max) max = n;
    }
  });
  return 'T' + (max + 1);
}

/** Convertit une chaîne 'YYYY-MM-DD' en objet Date (fuseau local du script). */
function isoToDate_(iso) {
  var parts = String(iso).split('-');
  return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
}

/** Nombre de jours (entier, peut être négatif) entre deux dates 'YYYY-MM-DD'. */
function daysBetweenIso_(startIso, endIso) {
  var msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((isoToDate_(endIso).getTime() - isoToDate_(startIso).getTime()) / msPerDay);
}

/** Ajoute (ou retranche) un nombre de jours à une date 'YYYY-MM-DD', retourne une chaîne 'YYYY-MM-DD'. */
function addDaysIso_(iso, days) {
  var d = isoToDate_(iso);
  d.setDate(d.getDate() + days);
  var y = d.getFullYear();
  var m = String(d.getMonth() + 1).padStart(2, '0');
  var day = String(d.getDate()).padStart(2, '0');
  return y + '-' + m + '-' + day;
}
