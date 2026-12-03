/**
 * Projet de démo AERO : un démonstrateur de propulsion électrique (fictif),
 * du lancement à la revue de qualification, pour faire voir l'outil sur un
 * planning réaliste : arbre à six niveaux, quatre types de lien avec décalage
 * (et avance), jalons de revue, chemin critique, conflit de verrou,
 * affectations en % et capacités (vue Charge), observateurs, champs
 * personnalisés, trois versions figées avec glissements propres et subis.
 *
 * Les durées et les liens sont donnés ; les dates sont calculées ici en jours
 * travaillés (lundi-vendredi), avec les mêmes règles que model/schedule.ts,
 * pour que l'app n'ait rien à recaler à l'ouverture (vérifié par le test).
 * Aucune dépendance : appelé par generate-demo-data.mjs.
 */

const DAY_MS = 86400000;

/** Calendrier lundi-vendredi, mêmes numéros de jour que model/calendar.ts › workCalendar. */
export const workdays = {
  startIdx(iso) {
    const n = Date.parse(iso + 'T00:00:00Z') / DAY_MS;
    const m = n + 3;
    const weeks = Math.floor(m / 7);
    return weeks * 5 + Math.min(5, m - weeks * 7);
  },
  fromIdx(i) {
    const weeks = Math.floor(i / 5);
    return new Date((weeks * 7 + (i - weeks * 5) - 3) * DAY_MS).toISOString().slice(0, 10);
  }
};

const TOKEN = /^(.+?)(?::(FS|SS|FF|SF)([+-]\d+)?)?$/;
const parseDep = tok => {
  const m = TOKEN.exec(tok);
  return { id: m[1], type: m[2] || 'FS', lag: m[3] ? parseInt(m[3], 10) : 0 };
};

/**
 * Personnes du projet : celles de la démo existante (P) plus trois. `ME` = vous.
 * Renvoie la liste des tâches (format de generate-demo-data.mjs, dates déjà
 * en ISO), les versions, l'activité et le reste du classeur.
 */
export function aeroSpec(ME, P) {
  const A = P.alice, B = P.bob, C = P.chloe, D = P.david, H = P.hugo, I = P.ines, K = P.karim;
  const MOTOTECH = { name: 'MotoTech (fournisseur moteur)', email: '' };
  const key = p => (p.email || p.name).toLowerCase();

  // dur = jours travaillés, début et fin compris. b1/b2/b3 = durée dans V1/V2/V3 si différente.
  // anchor = début en jours travaillés depuis aujourd'hui, pour une tâche sans précédente.
  const tasks = [
    { id: 'M0', title: 'Lancement du programme', milestone: true, anchor: -85, owners: [ME], priority: 'P0', tags: ['Revue'],
      description: 'Kick-off avec le client et les fournisseurs pressentis.',
      links: ['Support de lancement | https://docs.google.com/presentation/d/1DEMOaeroKickoffXXXXXXXXXXXXXXXXXXXX/edit'] },

    // Lot 1 — Spécification
    { id: 'S', title: 'Lot 1 · Spécification système', owners: [A], tags: ['Système'] },
    { id: 'S1', parent: 'S', title: 'Analyse du besoin opérationnel', dur: 10, deps: ['M0'], owners: [A, ME], assign: { [key(ME)]: 30 }, tags: ['Système'],
      cf: { 'Réf. exigence': 'BES-001 à BES-042' } },
    { id: 'S2', parent: 'S', title: 'Spécification technique de besoin', owners: [A], tags: ['Système'],
      links: ['STB v2.1 | https://docs.google.com/document/d/1DEMOaeroStbXXXXXXXXXXXXXXXXXXXXXXXX/edit'] },
    { id: 'S2a', parent: 'S2', title: 'Exigences de performance', dur: 8, deps: ['S1'], owners: [A], tags: ['Système'], cf: { 'Réf. exigence': 'STB-PERF' } },
    { id: 'S2b', parent: 'S2', title: 'Analyse fonctionnelle des dangers', dur: 10, deps: ['S1:SS+3'], owners: [C, A], assign: { [key(A)]: 40 }, tags: ['Qualité'],
      description: 'Démarre 3 jours après l\'analyse du besoin (lien début → début + 3 j).', cf: { 'Réf. exigence': 'STB-SAF' } },
    { id: 'S2c', parent: 'S2', title: 'Exigences d\'environnement', dur: 6, deps: ['S2a'], owners: [I], tags: ['Essais'], cf: { 'Réf. exigence': 'STB-ENV' } },
    { id: 'SRR', parent: 'S', title: 'Revue des exigences (SRR)', milestone: true, deps: ['S2'], owners: [ME], priority: 'P0', tags: ['Revue', 'COPIL'],
      cf: { 'Revue client': true }, watchers: [K] },

    // Lot 2 — Conception préliminaire
    { id: 'P', title: 'Lot 2 · Conception préliminaire', owners: [A], tags: ['Système'] },
    { id: 'P1', parent: 'P', title: 'Architecture de la chaîne de propulsion', dur: 15, deps: ['SRR'], owners: [A, B], assign: { [key(A)]: 80, [key(B)]: 50 }, tags: ['Système', 'Électrique'],
      links: ['Synoptique | https://docs.google.com/drawings/d/1DEMOaeroSynoptiqueXXXXXXXXXXXXXXXXX/edit'] },
    { id: 'P2', parent: 'P', title: 'Bilan de masse et de puissance', dur: 10, deps: ['P1:SS+5'], owners: [H, B], assign: { [key(B)]: 30 }, tags: ['Mécanique', 'Électrique'] },
    { id: 'P3', parent: 'P', title: 'Analyse de sécurité préliminaire', dur: 12, deps: ['P1:FF+2'], owners: [C], tags: ['Qualité'],
      description: 'Finit au plus tôt 2 jours après l\'architecture (lien fin → fin + 2 j).' },
    { id: 'P4', parent: 'P', title: 'Consultation fournisseurs', owners: [K], tags: ['Fournisseur'] },
    { id: 'P4a', parent: 'P4', title: 'Cahier des charges moteur', dur: 5, deps: ['SRR'], owners: [B, K], assign: { [key(K)]: 50 }, tags: ['Fournisseur', 'Électrique'] },
    { id: 'P4b', parent: 'P4', title: 'Cahier des charges batterie', dur: 5, deps: ['P4a:SS'], owners: [B, K], assign: { [key(K)]: 50 }, tags: ['Fournisseur', 'Électrique'] },
    { id: 'P4c', parent: 'P4', title: 'Dépouillement des offres', dur: 8, b1: 5, deps: ['P4a', 'P4b:FS+10'], owners: [K, B], tags: ['Fournisseur'],
      description: 'Commence 10 jours après l\'envoi du dernier cahier des charges : délai de réponse des fournisseurs.',
      cf: { 'Coût (k€)': 12 } },
    { id: 'P4c1', parent: 'P4c', title: 'Envoyer la grille de notation aux évaluateurs', action: true, due: -54, state: 'Done', owners: [K], type: 'Email', tags: ['Fournisseur'] },
    { id: 'P4d', parent: 'P4', title: 'Choix des fournisseurs', milestone: true, deps: ['P4c'], owners: [K], priority: 'P1', tags: ['Fournisseur'],
      cf: { Fournisseur: 'MotoTech', 'Coût (k€)': 480 } },
    { id: 'PDR', parent: 'P', title: 'Revue de conception préliminaire (PDR)', milestone: true, deps: ['P2', 'P3', 'P4'], owners: [ME], priority: 'P0', tags: ['Revue', 'COPIL'],
      cf: { 'Revue client': true } },

    // Lot 3 — Conception détaillée
    { id: 'C', title: 'Lot 3 · Conception détaillée', owners: [B], tags: ['Système'] },
    { id: 'C1', parent: 'C', title: 'Moteur et onduleur', owners: [B], tags: ['Électrique'] },
    { id: 'C1a', parent: 'C1', title: 'Interface mécanique moteur', dur: 10, deps: ['PDR'], owners: [H, MOTOTECH], tags: ['Mécanique', 'Fournisseur'], cf: { Fournisseur: 'MotoTech' } },
    { id: 'C1b', parent: 'C1', title: 'Définition de l\'onduleur', dur: 15, deps: ['PDR'], owners: [B], tags: ['Électrique'] },
    { id: 'C2', parent: 'C', title: 'Pack batterie', owners: [B], tags: ['Électrique'] },
    { id: 'C2a', parent: 'C2', title: 'Architecture du pack', dur: 12, deps: ['PDR'], owners: [B], assign: { [key(B)]: 60 }, tags: ['Électrique'], cf: { Fournisseur: 'CellPower' } },
    { id: 'C2b', parent: 'C2', title: 'Système de gestion batterie (BMS)', dur: 15, deps: ['C2a:SS+5'], owners: [D, B], assign: { [key(B)]: 40 }, tags: ['Électrique', 'Logiciel'],
      cf: { 'DAL logiciel': 'C' } },
    { id: 'C3', parent: 'C', title: 'Logiciel de contrôle moteur', owners: [D], tags: ['Logiciel'], cf: { 'DAL logiciel': 'B' } },
    { id: 'C3a', parent: 'C3', title: 'Spécification logiciel', dur: 12, deps: ['PDR'], owners: [D], tags: ['Logiciel'], cf: { 'DAL logiciel': 'B', 'Réf. exigence': 'SRD-MCU' } },
    { id: 'C3b', parent: 'C3', title: 'Conception logiciel', dur: 18, b1: 14, b2: 14, deps: ['C3a'], owners: [D, A], assign: { [key(A)]: 30 }, tags: ['Logiciel'],
      cf: { 'DAL logiciel': 'B' } },
    { id: 'C3c', parent: 'C3', title: 'Codage et tests unitaires', dur: 25, deps: ['C3b:SS+10'], owners: [D, A], assign: { [key(A)]: 30 }, tags: ['Logiciel'],
      description: 'Commence 10 jours après le début de la conception, par incréments (lien début → début + 10 j).',
      cf: { 'DAL logiciel': 'B' }, watchers: [C],
      links: ['Dépôt de code | https://example.com/git/mcu-firmware', 'Plan de tests | https://docs.google.com/spreadsheets/d/1DEMOaeroPlanTestsXXXXXXXXXXXXXXXXXX/edit'] },
    { id: 'C3c1', parent: 'C3c', title: 'Revue de code du module de régulation de couple', action: true, due: 3, state: 'In progress', priority: 'P1', owners: [A], type: 'Meeting', tags: ['Logiciel'],
      watchers: [D] },
    { id: 'C4', parent: 'C', title: 'Intégration mécanique', owners: [H], tags: ['Mécanique'] },
    { id: 'C4a', parent: 'C4', title: 'Plans du support moteur', dur: 10, deps: ['C1a'], owners: [H], tags: ['Mécanique'] },
    { id: 'C4b', parent: 'C4', title: 'Calculs de tenue mécanique', dur: 8, deps: ['C4a:FF+3'], owners: [H], tags: ['Mécanique'],
      description: 'Finit 3 jours après les plans (fin → fin + 3 j) : les calculs suivent les plans.' },
    { id: 'CDR', parent: 'C', title: 'Revue de conception détaillée (CDR)', milestone: true, deps: ['C1', 'C2', 'C4', 'C3b'], owners: [ME], priority: 'P0', tags: ['Revue', 'COPIL'],
      cf: { 'Revue client': true }, watchers: [K, I] },

    // Lot 4 — Fabrication : la branche « Moteur » descend à six niveaux.
    { id: 'F', title: 'Lot 4 · Fabrication et approvisionnement', owners: [K], tags: ['Fournisseur'] },
    { id: 'F1', parent: 'F', title: 'Moteur électrique', owners: [MOTOTECH, B], tags: ['Fournisseur', 'Électrique'], cf: { Fournisseur: 'MotoTech', 'Coût (k€)': 310 } },
    { id: 'F1a', parent: 'F1', title: 'Stator', owners: [MOTOTECH], tags: ['Fournisseur'] },
    { id: 'F1a1', parent: 'F1a', title: 'Bobinage', owners: [MOTOTECH], tags: ['Fournisseur'] },
    { id: 'F1a1a', parent: 'F1a1', title: 'Bobinage des phases', dur: 8, b3: 6, deps: ['CDR'], owners: [MOTOTECH], tags: ['Fournisseur'], state: 'In progress',
      description: 'Une bobine refaite après contrôle visuel : 2 jours de plus annoncés par MotoTech.' },
    { id: 'F1a1b', parent: 'F1a1', title: 'Contrôle diélectrique', dur: 2, deps: ['F1a1a'], owners: [MOTOTECH, C], tags: ['Fournisseur', 'Qualité'] },
    { id: 'F1a1b1', parent: 'F1a1b', title: 'Envoyer le PV d\'essai diélectrique au client', action: true, due: 6, owners: [C], type: 'Email', tags: ['Qualité'],
      description: 'Sixième niveau de l\'arbre : Lot 4 › Moteur › Stator › Bobinage › Contrôle diélectrique › cette action.' },
    { id: 'F1b', parent: 'F1', title: 'Rotor et aimants', dur: 12, deps: ['CDR'], owners: [MOTOTECH], tags: ['Fournisseur'] },
    { id: 'F1c', parent: 'F1', title: 'Assemblage et essais de réception moteur', dur: 5, deps: ['F1a', 'F1b'], owners: [MOTOTECH, B], tags: ['Fournisseur', 'Essais'] },
    { id: 'F1d', parent: 'F1', title: 'Livraison moteur (date contractuelle)', milestone: true, deps: ['F1c'], locked: 'yes', lockShift: -3, owners: [K], priority: 'P0',
      tags: ['Fournisseur', 'Risque'], activeFields: ['Fournisseur', 'Livraison promise'],
      description: 'Verrouillée sur la date du contrat : l\'assemblage finit après, d\'où le ⚠ de conflit dans le Gantt.' },
    { id: 'F2', parent: 'F', title: 'Pack batterie', owners: [K, B], tags: ['Fournisseur', 'Électrique'], cf: { Fournisseur: 'CellPower', 'Coût (k€)': 145 } },
    { id: 'F2a', parent: 'F2', title: 'Approvisionnement des cellules', dur: 30, b1: 25, b2: 25, b3: 27, deps: ['P4d:FS+5'], owners: [K], tags: ['Fournisseur', 'Risque'],
      state: 'Waiting', progress: 85, priority: 'P0', cf: { Fournisseur: 'CellPower' },
      description: 'Commandées 5 jours après le choix des fournisseurs, avant même la CDR : délai d\'approvisionnement long.' },
    { id: 'F2b', parent: 'F2', title: 'Assemblage des modules', dur: 10, deps: ['F2a', 'C2'], owners: [B], tags: ['Électrique'], state: 'Not started',
      description: 'Attend les dernières cellules : ne peut pas commencer à la date prévue.' },
    { id: 'F2c', parent: 'F2', title: 'Essais de réception batterie', dur: 4, deps: ['F2b'], owners: [I, B], assign: { [key(B)]: 50 }, tags: ['Essais'] },
    { id: 'F3', parent: 'F', title: 'Banc d\'essai', owners: [I], tags: ['Essais'] },
    { id: 'F3a', parent: 'F3', title: 'Conception du banc', dur: 15, deps: ['PDR'], owners: [I, H], assign: { [key(H)]: 50 }, tags: ['Essais', 'Mécanique'] },
    { id: 'F3b', parent: 'F3', title: 'Fabrication du banc', dur: 15, deps: ['F3a'], owners: [I], tags: ['Essais'], cf: { Fournisseur: 'Usinage Sud', 'Coût (k€)': 65 } },
    { id: 'F3c', parent: 'F3', title: 'Instrumentation du banc', dur: 8, deps: ['F3b:SS+7'], owners: [I], tags: ['Essais', 'Risque'], state: 'Blocked', progress: 60, priority: 'P0',
      description: 'Bloqué : les capteurs de couple ne sont pas livrés.' },
    { id: 'F4', parent: 'F', title: 'Support moteur usiné', dur: 12, deps: ['C4'], owners: [H], tags: ['Mécanique', 'Fournisseur'], cf: { Fournisseur: 'Usinage Sud', 'Coût (k€)': 18 } },

    // Lot 5 — Intégration et essais
    { id: 'E', title: 'Lot 5 · Intégration et essais', owners: [I], tags: ['Essais'] },
    { id: 'TRR', parent: 'E', title: 'Revue d\'aptitude aux essais (TRR)', milestone: true, deps: ['F1d', 'F2c', 'F3', 'F4', 'C3c'], owners: [ME], priority: 'P0', tags: ['Revue'] },
    { id: 'E1', parent: 'E', title: 'Location du banc provisoire', dur: 20, deps: ['E2:SF'], owners: [I], tags: ['Essais'], cf: { 'Coût (k€)': 9 },
      description: 'Lien début → fin : la location s\'arrête quand l\'intégration sur le vrai banc commence.' },
    { id: 'E2', parent: 'E', title: 'Intégration sur banc', dur: 8, deps: ['TRR'], owners: [I, B, D], assign: { [key(B)]: 50, [key(D)]: 50 }, tags: ['Essais'] },
    { id: 'E3', parent: 'E', title: 'Essais fonctionnels', dur: 10, deps: ['E2'], owners: [I], tags: ['Essais'] },
    { id: 'E4', parent: 'E', title: 'Essais d\'endurance 50 h', dur: 15, deps: ['E3'], owners: [I, B], assign: { [key(B)]: 50 }, tags: ['Essais'] },
    { id: 'E5', parent: 'E', title: 'Essais d\'environnement', dur: 12, deps: ['E3:SS+5'], owners: [I, C], assign: { [key(C)]: 30 }, tags: ['Essais', 'Qualité'] },
    { id: 'E6', parent: 'E', title: 'Rapport d\'essais', dur: 6, deps: ['E4:FF+2', 'E5'], owners: [I], tags: ['Essais'] },

    // Lot 6 — Qualification
    { id: 'Q', title: 'Lot 6 · Qualification', owners: [C], tags: ['Qualité'] },
    { id: 'Q1', parent: 'Q', title: 'Plan de certification', dur: 10, deps: ['PDR'], owners: [C], tags: ['Qualité'] },
    { id: 'Q1a', parent: 'Q1', title: 'Soumettre le plan de certification à l\'autorité', action: true, due: -20, state: 'Done', owners: [C], type: 'Email', tags: ['Qualité'] },
    { id: 'Q2', parent: 'Q', title: 'Revue de qualification', milestone: true, deps: ['E6', 'Q1'], owners: [ME], priority: 'P0', tags: ['Revue', 'COPIL'], cf: { 'Revue client': true } },
    { id: 'Q3', parent: 'Q', title: 'Dossier de justification', dur: 15, deps: ['E6:FS-3'], owners: [C, A], assign: { [key(A)]: 50 }, tags: ['Qualité'],
      description: 'Commence 3 jours avant la fin du rapport d\'essais (avance de 3 j, décalage négatif).' },
    { id: 'Q4', title: 'Fin du démonstrateur', milestone: true, deps: ['Q3', 'Q2'], owners: [ME], priority: 'P0', tags: ['Revue', 'COPIL'] },

    // Pilotage : séries récurrentes et actions du Kanban
    { id: 'G', title: 'Pilotage du programme', owners: [ME], tags: ['COPIL'], plan: true },
    { id: 'G1', parent: 'G', title: 'COPIL programme', state: 'Not started', priority: 'P1', type: 'Meeting, Presentation', owners: [ME, A], tags: ['COPIL'],
      plan: true, rec: { pattern: 'Monthly', start: -110, count: 7 }, occStates: ['Done', 'Done', 'Done', 'Done'],
      description: 'Série mensuelle au planning : ses occurrences sont des sous-tâches, repliées dans le Gantt.' },
    { id: 'G2', parent: 'G', title: 'Point d\'avancement équipe', state: 'Not started', type: 'Meeting', owners: [ME, A, B, C, D, I],
      rec: { pattern: 'Weekly', start: 'monday-7', count: 8 }, occStates: ['Done', 'In progress'],
      description: 'Série hebdomadaire hors planning.' },
    { id: 'G3', parent: 'G', title: 'Relancer CellPower sur le dernier lot de cellules', action: true, due: -2, state: 'In progress', priority: 'P0', type: 'Email', owners: [K],
      tags: ['Risque', 'Fournisseur'], source: 'Google Tasks', sourceId: 'GTASK:demoListKarim:demoTaskKarim01', tasksAccount: K.email,
      description: 'Venue de la liste Google Tasks de Karim : seule sa session la modifie dans Google.' },
    { id: 'G4', parent: 'G', title: 'Préparer le support du prochain COPIL', action: true, due: 4, state: 'Not started', priority: 'P1', type: 'Presentation', owners: [ME],
      tags: ['COPIL'], watchers: [A, C],
      links: ['Support COPIL | https://docs.google.com/presentation/d/1DEMOaeroCopilXXXXXXXXXXXXXXXXXXXXXX/edit', 'Tableau de suivi budget | https://docs.google.com/spreadsheets/d/1DEMOaeroBudgetXXXXXXXXXXXXXXXXXXXXX/edit'] },
    { id: 'G5', parent: 'G', title: 'Faire signer l\'avenant au contrat MotoTech', action: true, due: 8, state: 'Waiting', priority: 'P1', type: 'Files update', owners: [K],
      tags: ['Fournisseur'], description: 'En attente de la direction juridique.' },
    { id: 'G6', parent: 'G', title: 'Trouver une deuxième source pour les cellules', action: true, state: 'Not started', priority: 'P2', owners: [], tags: ['Risque'],
      description: 'Sans porteur ni échéance : à attribuer au prochain point.' },
    { id: 'G7', parent: 'G', title: 'Mettre à jour le registre des risques', action: true, due: 1, state: 'Not started', priority: 'P3', type: 'Files update', owners: [ME], tags: ['Risque'] },
    { id: 'G8', parent: 'G', title: 'Archiver les comptes rendus de la phase de spécification', action: true, due: -30, state: 'Done', priority: 'P3', type: 'Files update', owners: [A] },

    // Modèle de tâche (« Depuis un modèle »)
    { id: 'TPL', title: 'Campagne d\'essai', template: true, owners: [I], tags: ['Essais'], plan: true,
      description: 'Modèle : procédure, exécution, rapport. À appliquer sous un lot d\'essais.' },
    { id: 'TPL1', parent: 'TPL', title: 'Rédiger la procédure d\'essai', template: true, plan: true, anchor: 20, dur: 5, owners: [I], type: 'Files update' },
    { id: 'TPL2', parent: 'TPL', title: 'Exécuter les essais', template: true, plan: true, dur: 5, deps: ['TPL1'], owners: [I] },
    { id: 'TPL3', parent: 'TPL', title: 'Rédiger le rapport d\'essai', template: true, plan: true, dur: 3, deps: ['TPL2'], owners: [I], type: 'Files update' }
  ];

  const comments = [
    ['M0', -85, A, 'Kick-off tenu chez le client, 18 participants. Compte rendu dans les liens.'],
    ['S2b', -70, C, 'Trois conditions catastrophiques identifiées, toutes couvertes par une exigence.'],
    ['SRR', -60, ME, 'SRR passée avec 4 actions mineures, toutes soldées depuis.'],
    ['P4c', -45, K, 'Les offres batterie arrivent avec 3 jours de retard : dépouillement rallongé d\'autant.'],
    ['P4d', -38, K, 'MotoTech retenu pour le moteur, CellPower pour les cellules.'],
    ['PDR', -37, ME, 'PDR validée. Point ouvert : marge de masse faible sur le pack batterie.'],
    ['C3b', -30, D, 'Conception rallongée : le client a ajouté le mode dégradé à mi-puissance.'],
    ['C3b', -29, ME, 'Accepté au COPIL, la CDR reste tenue grâce au chevauchement avec le codage.'],
    ['F2a', -12, K, 'CellPower annonce deux semaines de retard sur le dernier lot.'],
    ['F2a', -2, K, 'Nouvelle date ferme : encore 3 jours de plus. Toute la suite glisse d\'autant, risque remonté au COPIL.'],
    ['CDR', -8, ME, 'CDR passée. Deux réserves sur le support moteur, levées depuis.'],
    ['F3c', -6, I, 'Capteurs de couple bloqués en douane, le transitaire relance.'],
    ['F3c', -1, B, 'On peut prêter un capteur du labo pour avancer le câblage en attendant.'],
    ['F1a1a', -2, B, 'MotoTech refait une bobine après contrôle visuel : 2 jours de plus.'],
    ['F1d', -2, K, 'La date contractuelle ne tient plus. Avenant en préparation (voir l\'action).'],
    ['C3c', -4, D, 'Incrément 2 livré : régulation de couple et gestion des défauts.'],
    ['E4', -5, I, 'Créneau de nuit réservé au labo pour les 50 heures.'],
    ['G4', -1, A, 'Je t\'envoie la courbe de masse à jour demain matin.']
  ];
  // [tâche, jours travaillés depuis aujourd'hui, qui, avant, après]
  const states = [
    ['F2a', -12, K, 'In progress', 'Waiting'],
    ['F3c', -6, I, 'In progress', 'Blocked'],
    ['G5', -4, K, 'In progress', 'Waiting'],
    ['G3', -3, K, 'Not started', 'In progress']
  ];
  const versions = [
    { id: 'V1', name: 'Référence SRR', durKey: 'b1', at: -60, note: 'Planning validé à la revue des exigences.' },
    { id: 'V2', name: 'Référence PDR', parentId: 'V1', durKey: 'b2', at: -37, note: 'Fournisseurs choisis, dépouillement plus long que prévu.' },
    { id: 'V3', name: 'Point hebdo semaine dernière', parentId: 'V2', durKey: 'b3', at: -5, note: 'Avant l\'annonce du retard de bobinage.' }
  ];
  const fields = [
    ['Fournisseur', 'select', ['MotoTech', 'CellPower', 'Usinage Sud', 'Interne'], true],
    ['Coût (k€)', 'number', [], true],
    ['DAL logiciel', 'select', ['A', 'B', 'C', 'D', 'E'], true],
    ['Réf. exigence', 'text', [], false],
    ['Revue client', 'checkbox', [], true],
    ['Livraison promise', 'date', [], false]
  ];
  const tags = [
    ['Revue', '#8e24aa'], ['COPIL', '#3f51b5'], ['Système', '#039be5'], ['Électrique', '#f6bf26'], ['Mécanique', '#616161'],
    ['Logiciel', '#33b679'], ['Essais', '#f4511e'], ['Qualité', '#7986cb'], ['Fournisseur', '#795548'], ['Risque', '#d50000']
  ];
  const members = [[A, 'admin'], [B, 'editor'], [C, 'editor'], [D, 'editor'], [H, 'editor'], [I, 'editor'], [K, 'viewer']];
  // Vue Charge : Karim à mi-temps sur le projet, Alice à 80 %.
  const capacity = { [key(K)]: 50, [key(A)]: 80 };
  const description = 'Démonstrateur de propulsion électrique pour avion léger (projet fictif de démonstration).\n'
    + 'Cycle en V : spécification, conception préliminaire et détaillée, fabrication avec deux fournisseurs, essais sur banc, qualification.\n'
    + 'Revues client : SRR, PDR, CDR, TRR, revue de qualification.';
  return { tasks, comments, states, versions, fields, tags, members, capacity, description };
}

/**
 * Dates des tâches au planning, en numéros de jours travaillés, avec les
 * durées `durKey` (repli sur `dur`) : comme cascade() de model/schedule.ts,
 * une tâche liée commence au plus tôt que permettent ses liens ; une tâche
 * verrouillée garde la date posée (`fixed`).
 */
export function scheduleIdx(tasks, todayIdx, durKey, fixed = {}) {
  const byId = new Map(tasks.filter(t => t.plan).map(t => [t.id, t]));
  const kids = new Map();
  byId.forEach(t => { if (t.parent && byId.has(t.parent)) kids.set(t.parent, (kids.get(t.parent) || []).concat(t.id)); });
  const memo = new Map();
  const len = t => (t.milestone ? 0 : (t[durKey] ?? t.dur) - 1);
  const span = id => {
    if (memo.has(id)) return memo.get(id);
    const t = byId.get(id);
    const children = kids.get(id);
    let out;
    if (children && children.length) {
      const spans = children.map(span).filter(Boolean);
      out = spans.length ? { s: Math.min(...spans.map(x => x.s)), e: Math.max(...spans.map(x => x.e)) } : null;
    } else if (t.fixedIdx !== undefined) {
      out = { s: t.fixedIdx, e: t.fixedIdx + len(t) };
    } else if (fixed[id] !== undefined) {
      out = { s: fixed[id], e: fixed[id] + len(t) };
    } else {
      const deps = (t.deps || []).map(parseDep);
      let day = null;
      deps.forEach(dp => {
        const p = span(dp.id);
        const l = len(t);
        const v = dp.type === 'FS' ? p.e + (t.milestone ? 0 : 1) + dp.lag
          : dp.type === 'SS' ? p.s + dp.lag
            : dp.type === 'FF' ? p.e + dp.lag - l
              : p.s - 1 + dp.lag - l;
        if (day === null || v > day) day = v;
      });
      const s = day === null ? todayIdx + t.anchor : day;
      out = { s, e: s + len(t) };
    }
    memo.set(id, out);
    return out;
  };
  const result = {};
  byId.forEach((_, id) => { result[id] = span(id); });
  return result;
}

const xmlEscape = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const LINK_CODE = { FF: 0, FS: 1, SF: 2, SS: 3 };

/**
 * Le même projet en XML MS Project (ce qu'exportent Celoxis et MS Project),
 * pour « Importer › Depuis un fichier de planning » : tâches au planning
 * seulement, hiérarchie, dates, jalons, avancement, notes, liens typés avec
 * décalage, ressources et affectations en %. Tags, champs, commentaires,
 * versions, observateurs, séries et actions hors planning n'y passent pas.
 */
export function planXml(title, rows) {
  const live = rows.filter(r => r.status !== 'deleted' && !r.template && r.inPlanning);
  const kidsOf = new Map();
  live.forEach(r => kidsOf.set(r.parentId, (kidsOf.get(r.parentId) || []).concat(r)));
  const ordered = [];
  const walk = (parent, level, prefix) => (kidsOf.get(parent) || []).slice().sort((a, b) => a.order - b.order).forEach((r, i) => {
    const outline = prefix ? `${prefix}.${i + 1}` : String(i + 1);
    ordered.push({ r, level, outline });
    walk(r.id, level + 1, outline);
  });
  walk('', 1, '');
  const uid = new Map(ordered.map((x, i) => [x.r.id, i + 1]));
  const people = new Map();
  ordered.forEach(({ r }) => JSON.parse(r.ownerPeople || '[]').forEach(p => { if (!people.has(p.name)) people.set(p.name, { ...p, uid: people.size + 1 }); }));
  const hasKids = id => (kidsOf.get(id) || []).length > 0;
  const span = id => {
    const k = kidsOf.get(id) || [];
    const r = live.find(x => x.id === id);
    if (!k.length) return { s: r.start, e: r.end };
    const all = k.map(c => span(c.id));
    return { s: all.map(x => x.s).sort()[0], e: all.map(x => x.e).sort().pop() };
  };
  const tasksXml = ordered.map(({ r, level, outline }) => {
    const sp = span(r.id);
    const links = String(r.dependencies || '').split(',').map(s => s.trim()).filter(Boolean).map(tok => {
      const dp = parseDep(tok);
      return `      <PredecessorLink><PredecessorUID>${uid.get(dp.id)}</PredecessorUID><Type>${LINK_CODE[dp.type]}</Type>`
        + `<CrossProject>0</CrossProject><LinkLag>${dp.lag * 4800}</LinkLag><LagFormat>7</LagFormat></PredecessorLink>`;
    });
    return [
      '    <Task>',
      `      <UID>${uid.get(r.id)}</UID><ID>${uid.get(r.id)}</ID>`,
      `      <Name>${xmlEscape(r.title)}</Name>`,
      `      <OutlineNumber>${outline}</OutlineNumber><OutlineLevel>${level}</OutlineLevel>`,
      `      <Start>${sp.s}T08:00:00</Start><Finish>${r.milestone ? sp.s + 'T08:00:00' : sp.e + 'T17:00:00'}</Finish>`,
      `      <Milestone>${r.milestone ? 1 : 0}</Milestone><Summary>${hasKids(r.id) ? 1 : 0}</Summary>`,
      `      <PercentComplete>${hasKids(r.id) ? 0 : r.progress || 0}</PercentComplete>`,
      r.description ? `      <Notes>${xmlEscape(r.description)}</Notes>` : '',
      ...links,
      '    </Task>'
    ].filter(Boolean).join('\n');
  });
  const resXml = [...people.values()].map(p => `    <Resource><UID>${p.uid}</UID><ID>${p.uid}</ID><Name>${xmlEscape(p.name)}</Name>`
    + (p.email ? `<EmailAddress>${xmlEscape(p.email)}</EmailAddress>` : '') + '<Type>1</Type></Resource>');
  let aUid = 0;
  const asgXml = [];
  ordered.forEach(({ r }) => {
    if (hasKids(r.id)) return;
    const assign = JSON.parse(r.assignments || '{}');
    JSON.parse(r.ownerPeople || '[]').forEach(p => {
      const pct = assign[(p.email || p.name).toLowerCase()] ?? 100;
      asgXml.push(`    <Assignment><UID>${++aUid}</UID><TaskUID>${uid.get(r.id)}</TaskUID><ResourceUID>${people.get(p.name).uid}</ResourceUID><Units>${(pct / 100).toFixed(2)}</Units></Assignment>`);
    });
  });
  return [
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<Project xmlns="http://schemas.microsoft.com/project">',
    `  <Title>${xmlEscape(title)}</Title>`,
    '  <MinutesPerDay>480</MinutesPerDay>',
    '  <Tasks>', ...tasksXml, '  </Tasks>',
    '  <Resources>', ...resXml, '  </Resources>',
    '  <Assignments>', ...asgXml, '  </Assignments>',
    '</Project>', ''
  ].join('\n');
}
