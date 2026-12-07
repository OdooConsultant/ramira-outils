// Outils « à saisie » (SIRET, TVA, IBAN, calculs) : un champ, un résultat qui se met à jour en tapant.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { el, vider, mesure, icone } from './commun.js';

export function monterOutilSaisie(racine, { cle, t }) {
  vider(racine);
  racine.classList.add('ro-outil');
  mesure('outil_vu', { outil: cle, langue: document.documentElement.lang });
  const corps = el('div', { class: 'ro-saisie' });
  racine.append(corps);
  let compte = false;
  return {
    corps,
    // Mesure « outil_lance » une fois par visite, sans jamais envoyer ce qui est tapé.
    utilise() { if (!compte) { compte = true; mesure('outil_lance', { outil: cle }); } },
  };
}

// Carte de résultat : etat = 'ok' | 'ko' | 'info'.
export function carteResultat(etat, titre, lignes = []) {
  return el('div', { class: `ro-verdict ro-verdict-${etat}`, role: 'status' },
    icone(etat === 'ok' ? 'ok' : etat === 'ko' ? 'erreur' : 'alerte', 24),
    el('div', {}, el('p', { class: 'ro-verdict-titre', texte: titre }), ...lignes.map((l) => (l instanceof Node ? l : el('p', { texte: l })))));
}

// Valeur + bouton « Copier ».
export function ligneCopie(t, libelle, valeur) {
  const b = el('button', { type: 'button', class: 'ro-bouton2 petit' }, t('zone.copier'));
  b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(valeur); b.textContent = t('zone.copie'); setTimeout(() => { b.textContent = t('zone.copier'); }, 1500); } catch { /* presse-papiers refusé */ }
  });
  return el('div', { class: 'ro-copie' }, el('span', { class: 'ro-etiquette', texte: libelle }), el('code', { class: 'ro-code', texte: valeur }), b);
}
