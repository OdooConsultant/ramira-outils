// Aperçu dans Google : titre et description coupés comme sur la page de résultats (mesure en pixels, police Arial).
// Les limites (~600 px pour le titre sur ordinateur, ~920 px pour la description) sont des repères, pas des règles de Google.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, el, vider, puces, mesure } from '../commun/commun.js';

const t = creerT(lireTextes());
const racine = document.querySelector('[data-outil]');
vider(racine);
racine.classList.add('ro-outil');
mesure('outil_vu', { outil: 'apercu-google', langue: document.documentElement.lang });

const LIMITES = { ordinateur: { titre: 600, desc: 920, tailleTitre: 20, tailleDesc: 14 }, mobile: { titre: 520, desc: 680, tailleTitre: 18, tailleDesc: 14 } };
const g = document.createElement('canvas').getContext('2d');
export function largeur(texte, taille) { g.font = `${taille}px Arial, sans-serif`; return g.measureText(texte).width; }
export function couper(texte, max, taille) {
  if (largeur(texte, taille) <= max) return { texte, coupe: false };
  let s = texte;
  while (s.length && largeur(s + ' …', taille) > max) s = s.slice(0, -1);
  return { texte: s.replace(/\s+\S*$/, '') + ' …', coupe: true };
}

const champs = el('div', { class: 'ro-reglages' });
const zone = (libelle, attrs, ligne = true) => {
  const id = 'ro-' + Math.random().toString(36).slice(2, 7);
  const n = el(ligne ? 'input' : 'textarea', { id, class: `ro-champ${ligne ? '' : ' ro-texte'}`, ...attrs });
  const compteur = el('span', { class: 'ro-compteur' });
  champs.append(el('div', { class: 'ro-champ-bloc' }, el('label', { for: id, class: 'ro-etiquette' }, libelle, ' ', compteur), n));
  return { n, compteur };
};
const titre = zone(t('outil.titre'), { maxlength: '200', placeholder: t('outil.titre_exemple') });
const desc = zone(t('outil.description'), { maxlength: '500', rows: '3', placeholder: t('outil.description_exemple') }, false);
const url = zone(t('outil.adresse'), { maxlength: '300', placeholder: 'https://www.exemple.fr/page/' });
const appareil = puces(champs, { titre: t('outil.appareil'), nom: 'app', valeur: 'ordinateur', choix: [{ valeur: 'ordinateur', libelle: t('outil.ordinateur') }, { valeur: 'mobile', libelle: t('outil.mobile') }] });
const apercu = el('div', { class: 'ro-serp', 'aria-live': 'polite' });
const conseils = el('ul', { class: 'ro-alertes' });
racine.append(el('div', { class: 'ro-saisie' }, champs, el('p', { class: 'ro-etiquette', texte: t('outil.apercu') }), apercu, conseils, el('p', { class: 'ro-aide', texte: t('outil.note') })));

function fil(u) {
  try { const x = new URL(u); return [x.hostname.replace(/^www\./, ''), ...x.pathname.split('/').filter(Boolean)].join(' › '); } catch { return u || 'exemple.fr'; }
}
function maj() {
  const L = LIMITES[appareil.lire()];
  const tt = titre.n.value.trim(), dd = desc.n.value.trim();
  const ct = couper(tt || t('outil.titre_exemple'), L.titre, L.tailleTitre);
  const cd = couper(dd || t('outil.description_exemple'), L.desc, L.tailleDesc);
  titre.compteur.textContent = t('outil.compte', { n: tt.length, px: Math.round(largeur(tt, L.tailleTitre)), max: L.titre });
  desc.compteur.textContent = t('outil.compte', { n: dd.length, px: Math.round(largeur(dd, L.tailleDesc)), max: L.desc });
  apercu.className = `ro-serp ro-serp-${appareil.lire()}`;
  apercu.replaceChildren(
    el('div', { class: 'ro-serp-site' }, el('span', { class: 'ro-serp-favicon', 'aria-hidden': 'true' }), el('span', {}, el('span', { class: 'ro-serp-nom', texte: fil(url.n.value).split(' › ')[0] }), el('span', { class: 'ro-serp-url', texte: fil(url.n.value) }))),
    el('p', { class: 'ro-serp-titre', texte: ct.texte }),
    el('p', { class: 'ro-serp-desc', texte: cd.texte }));
  vider(conseils);
  const a = [];
  if (tt && ct.coupe) a.push(t('outil.titre_coupe'));
  if (tt && tt.length < 30) a.push(t('outil.titre_court'));
  if (dd && cd.coupe) a.push(t('outil.desc_coupee'));
  if (dd && dd.length < 70) a.push(t('outil.desc_courte'));
  if (tt && dd && tt.toLowerCase() === dd.toLowerCase()) a.push(t('outil.identiques'));
  a.forEach((x) => conseils.append(el('li', { texte: x })));
}
[titre.n, desc.n, url.n].forEach((x) => x.addEventListener('input', maj));
appareil.groupe.addEventListener('change', maj);
maj();
