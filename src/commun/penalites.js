// Pénalités de retard entre professionnels (article L441-10 du Code de commerce) : calcul partagé par l'outil
// penalites-de-retard et par les lettres de relance. Sans DOM, testable sous node.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only

// Taux de refinancement principal de la BCE en vigueur le premier jour du semestre (Banque de France).
// Vérifié le 07/12/2026. Taux de l'intérêt légal « autres cas » du 2d semestre 2026 : 2,75 % (arrêté du 26 juin 2026).
export const VERIFIE = '07/12/2026';
export const BCE = { '2024-1': 4.5, '2024-2': 4.25, '2025-1': 3.15, '2025-2': 2.15, '2026-1': 2.15, '2026-2': 2.4 };
export const MINIMUM = { semestre: '2026-2', taux: 8.25 }; // 3 × 2,75 %
export const semestre = (d) => `${d.getUTCFullYear()}-${d.getUTCMonth() < 6 ? 1 : 2}`;
const connus = Object.keys(BCE).sort();
export function tauxLegal(s) {
  if (BCE[s] != null) return { taux: BCE[s] + 10, connu: true };
  const proche = s < connus[0] ? connus[0] : connus[connus.length - 1];
  return { taux: BCE[proche] + 10, connu: false };
}

export const UTC = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(Date.UTC(+v.slice(0, 4), +v.slice(5, 7) - 1, +v.slice(8, 10))) : null);
export const plus = (d, n) => new Date(d.getTime() + n * 86400000);

// Retard du lendemain de l'échéance au jour du paiement inclus. Découpé par semestre si le taux légal est choisi.
export function calculer(centimes, echeance, paiement, choix, tauxLibre) {
  const jours = Math.round((paiement - echeance) / 86400000);
  if (jours <= 0) return { jours: 0, tranches: [], penalites: 0 };
  const tranches = [];
  let d = plus(echeance, 1);
  while (d <= paiement) {
    const s = semestre(d);
    const finSem = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() < 6 ? 5 : 11, d.getUTCMonth() < 6 ? 30 : 31));
    const f = finSem < paiement ? finSem : paiement;
    const n = Math.round((f - d) / 86400000) + 1;
    const taux = choix === 'legal' ? tauxLegal(s) : { taux: choix === 'minimum' ? MINIMUM.taux : tauxLibre, connu: true };
    const montant = (centimes * taux.taux * n) / 100 / 365;
    const precedente = tranches[tranches.length - 1];
    if (precedente && precedente.taux === taux.taux && choix !== 'legal') { precedente.jours += n; precedente.montant += montant; precedente.fin = f; } else tranches.push({ debut: d, fin: f, jours: n, taux: taux.taux, connu: taux.connu, montant });
    d = plus(f, 1);
  }
  return { jours, tranches, penalites: Math.round(tranches.reduce((s, x) => s + x.montant, 0)) };
}

export const INDEMNITE_FORFAITAIRE = 4000; // 40 € en centimes (article D441-5 du Code de commerce)
