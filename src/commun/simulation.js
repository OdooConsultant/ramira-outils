// Mention « simulation » des simulateurs (salaire, crédit, calendrier, pénalités, lettres) : encadré près du résultat,
// et texte court pour le bas de page des PDF et des fichiers Word. Demande du porteur, 11/12/2026. Outils en français seulement.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { el, icone } from './commun.js';

// conseil : qui consulter pour un vrai avis, selon l'outil.
export const CONSEILS = {
  defaut: 'expert-comptable, URSSAF, avocat',
  salaire: 'expert-comptable, URSSAF',
  credit: 'banque, loueur, expert-comptable',
  calendrier: 'impots.gouv.fr, URSSAF, expert-comptable',
  penalites: 'expert-comptable, avocat',
  lettres: 'avocat, commissaire de justice',
};

export const mentionSimulation = (conseil = CONSEILS.defaut) =>
  `Ceci est une simulation donnée à titre indicatif. Elle n’engage pas Ramira et ne remplace pas un conseil (${conseil}).`;

// Texte du bas de page des fichiers produits (PDF, Word).
export const mentionPied = (conseil = CONSEILS.defaut) =>
  `Document fait avec ramira.fr/outils. Simulation donnée à titre indicatif : elle n’engage pas Ramira et ne remplace pas un conseil (${conseil}).`;

// Encadré visible, à placer juste sous le résultat.
export function encadreSimulation(conseil = CONSEILS.defaut) {
  return el('div', { class: 'ro-simulation', role: 'note' },
    icone('alerte', 22),
    el('p', {}, el('strong', { texte: 'Simulation. ' }), mentionSimulation(conseil)));
}
