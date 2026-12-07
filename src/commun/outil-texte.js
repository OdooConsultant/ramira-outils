// Briques des outils « texte » (compteur, générateurs, convertisseurs) : zone de saisie, sortie copiable, téléchargement.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { el, vider, mesure, telecharger } from './commun.js';

let n = 0;
const id = () => `ro-t${++n}`;

// Monte l'outil : vide la racine, mesure la visite, renvoie le corps et utilise() (mesure une fois, sans le contenu).
export function monterOutilTexte(racine, cle) {
  vider(racine);
  racine.classList.add('ro-outil');
  mesure('outil_vu', { outil: cle, langue: document.documentElement.lang });
  const corps = el('div', { class: 'ro-saisie' });
  racine.append(corps);
  let compte = false;
  return { corps, utilise() { if (!compte) { compte = true; mesure('outil_lance', { outil: cle }); } } };
}

export function zoneTexte(conteneur, { libelle, lignes = 8, placeholder = '', valeur = '', attrs = {} }) {
  const i = id();
  const z = el('textarea', { id: i, class: 'ro-champ ro-texte', rows: String(lignes), placeholder, spellcheck: 'false', ...attrs });
  z.value = valeur;
  conteneur.append(el('div', { class: 'ro-champ-bloc' }, el('label', { for: i, class: 'ro-etiquette', texte: libelle }), z));
  return z;
}

export function champTexte(conteneur, { libelle, valeur = '', placeholder = '', type = 'text', aide = '', attrs = {} }) {
  const i = id();
  const c = el('input', { id: i, type, class: 'ro-champ', placeholder, ...attrs });
  c.value = valeur;
  conteneur.append(el('div', { class: 'ro-champ-bloc' }, el('label', { for: i, class: 'ro-etiquette', texte: libelle }), c, aide ? el('p', { class: 'ro-aide', texte: aide }) : null));
  return c;
}

// Bouton « Copier » lié à une fonction qui donne le texte.
export function boutonCopier(t, donner, classe = 'ro-bouton2') {
  const b = el('button', { type: 'button', class: classe }, t('zone.copier'));
  b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(donner()); b.textContent = t('zone.copie'); setTimeout(() => { b.textContent = t('zone.copier'); }, 1500); } catch { /* presse-papiers refusé */ }
  });
  return b;
}

export function boutonTelecharger(t, libelle, donner, cle) {
  return el('button', { type: 'button', class: 'ro-bouton', onclick: () => { const { blob, nom } = donner(); telecharger(blob, nom); mesure('outil_telecharge', { outil: cle }); } }, libelle || t('zone.telecharger'));
}

// Sortie en lecture seule (code ou texte) avec ses boutons.
export function sortieCode(conteneur, { libelle, lignes = 10 }) {
  const i = id();
  const z = el('textarea', { id: i, class: 'ro-champ ro-texte ro-sortie-code', rows: String(lignes), readonly: true, spellcheck: 'false' });
  const boutons = el('div', { class: 'ro-ligne-boutons' });
  conteneur.append(el('div', { class: 'ro-champ-bloc' }, el('label', { for: i, class: 'ro-etiquette', texte: libelle }), z), boutons);
  return { zone: z, boutons };
}

// Liste de contrôles : [{ statut: 'ok' | 'avert' | 'erreur' | 'info', texte }]
export function listeControles(conteneur, controles) {
  vider(conteneur);
  const ul = el('ul', { class: 'ro-controles' });
  for (const c of controles) ul.append(el('li', { class: `ro-ctrl ro-ctrl-${c.statut}` }, el('span', { class: 'ro-ctrl-pastille', 'aria-hidden': 'true' }), el('span', {}, c.titre ? el('strong', { texte: c.titre + ' ' }) : null, c.texte)));
  conteneur.append(ul);
}

export const nombre = (x, langue = document.documentElement.lang || 'fr', dec = 0) => Number(x).toLocaleString(langue, { minimumFractionDigits: dec, maximumFractionDigits: dec });
