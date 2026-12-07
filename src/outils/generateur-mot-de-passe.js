// Générateur de mots de passe et de phrases de passe : hasard cryptographique du navigateur (crypto.getRandomValues).
// Rien n'est enregistré ni envoyé.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, el, vider, puces, curseur, caseACocher, mesure } from '../commun/commun.js';
import { ligneCopie } from '../commun/outil-saisie.js';
import { NB_MOTS, mot } from '../commun/mots.js';

const t = creerT(lireTextes());
const racine = document.querySelector('[data-outil]');
vider(racine);
racine.classList.add('ro-outil');
mesure('outil_vu', { outil: 'generateur-mot-de-passe', langue: document.documentElement.lang });

// Entier au hasard dans [0, n[ sans biais (rejet).
export function hasard(n) {
  const max = Math.floor(0x100000000 / n) * n;
  const u = new Uint32Array(1);
  do crypto.getRandomValues(u); while (u[0] >= max);
  return u[0] % n;
}

const JEUX = { min: 'abcdefghijkmnopqrstuvwxyz', maj: 'ABCDEFGHJKLMNPQRSTUVWXYZ', chiffres: '23456789', symboles: '!#$%&*+-=?@_~.,;:' };
const AMBIGUS = { min: 'l', maj: 'IO', chiffres: '01' };

export function motDePasse(longueur, jeux, ambigus = false) {
  const actifs = Object.keys(JEUX).filter((k) => jeux[k]);
  if (!actifs.length) return '';
  const alpha = actifs.map((k) => JEUX[k] + (ambigus ? AMBIGUS[k] || '' : ''));
  // Au moins un caractère de chaque jeu choisi, puis le reste au hasard, puis mélange.
  const car = alpha.map((a) => a[hasard(a.length)]);
  const tout = alpha.join('');
  while (car.length < longueur) car.push(tout[hasard(tout.length)]);
  for (let i = car.length - 1; i > 0; i--) { const j = hasard(i + 1); [car[i], car[j]] = [car[j], car[i]]; }
  return car.slice(0, longueur).join('');
}

export function phrase(nbMots, separateur, majuscule, chiffre) {
  const mots = Array.from({ length: nbMots }, () => mot(hasard(NB_MOTS))).map((m) => (majuscule ? m[0].toUpperCase() + m.slice(1) : m));
  if (chiffre) mots[hasard(mots.length)] += String(hasard(10));
  return mots.join(separateur);
}

const reglages = el('div', { class: 'ro-reglages' });
const mode = puces(reglages, { titre: t('outil.mode'), nom: 'mode', valeur: 'mdp', choix: [{ valeur: 'mdp', libelle: t('outil.mot_de_passe') }, { valeur: 'phrase', libelle: t('outil.phrase') }] });
const longueur = curseur(reglages, { libelle: t('outil.longueur'), min: 8, max: 64, valeur: 20, format: (v) => t('outil.caracteres', { n: v }) });
const cases = { min: caseACocher(reglages, { libelle: t('outil.minuscules'), coche: true }), maj: caseACocher(reglages, { libelle: t('outil.majuscules'), coche: true }), chiffres: caseACocher(reglages, { libelle: t('outil.chiffres'), coche: true }), symboles: caseACocher(reglages, { libelle: t('outil.symboles'), coche: true }) };
const ambigus = caseACocher(reglages, { libelle: t('outil.ambigus'), coche: false });
const nbMots = curseur(reglages, { libelle: t('outil.nb_mots'), min: 4, max: 10, valeur: 6, format: (v) => t('outil.mots', { n: v }) });
const sep = puces(reglages, { titre: t('outil.separateur'), nom: 'sep', valeur: '-', choix: [{ valeur: '-', libelle: '-' }, { valeur: '.', libelle: '.' }, { valeur: ' ', libelle: t('outil.espace') }, { valeur: '_', libelle: '_' }] });
const majPhrase = caseACocher(reglages, { libelle: t('outil.majuscule_mot'), coche: true });
const chiffrePhrase = caseACocher(reglages, { libelle: t('outil.chiffre_phrase'), coche: true });
const sortie = el('div', { class: 'ro-mdp-sortie', 'aria-live': 'polite' });
const force = el('p', { class: 'ro-aide' });
const nouveau = el('button', { type: 'button', class: 'ro-bouton' }, t('outil.nouveau'));
racine.append(el('div', { class: 'ro-saisie' }, sortie, force, el('div', { class: 'ro-ligne-boutons' }, nouveau), reglages));

function generer() {
  const p = mode.lire() === 'phrase';
  [longueur, ambigus, ...Object.values(cases)].forEach((x) => { x.parentElement.hidden = p; });
  [nbMots, majPhrase, chiffrePhrase].forEach((x) => { x.parentElement.hidden = !p; });
  sep.groupe.hidden = !p;
  let valeur, bits;
  if (p) {
    valeur = phrase(Number(nbMots.value), sep.lire(), majPhrase.checked, chiffrePhrase.checked);
    bits = Number(nbMots.value) * Math.log2(NB_MOTS) + (chiffrePhrase.checked ? Math.log2(10 * Number(nbMots.value)) : 0);
  } else {
    const jeux = Object.fromEntries(Object.entries(cases).map(([k, c]) => [k, c.checked]));
    valeur = motDePasse(Number(longueur.value), jeux, ambigus.checked);
    const n = Object.keys(JEUX).filter((k) => jeux[k]).reduce((s, k) => s + JEUX[k].length + (ambigus.checked ? (AMBIGUS[k] || '').length : 0), 0);
    bits = n ? Number(longueur.value) * Math.log2(n) : 0;
  }
  vider(sortie);
  if (!valeur) { force.textContent = t('outil.aucun_jeu'); return; }
  sortie.append(ligneCopie(t, t('outil.resultat'), valeur));
  const niveau = bits >= 100 ? 'tres_solide' : bits >= 70 ? 'solide' : bits >= 50 ? 'moyen' : 'faible';
  force.textContent = t('outil.force', { bits: Math.round(bits), niveau: t(`outil.niveau_${niveau}`) });
}
reglages.addEventListener('input', generer);
reglages.addEventListener('change', generer);
[mode.groupe, sep.groupe].forEach((g) => g.addEventListener('change', generer)); // les puces n'émettent pas d'événement qui remonte
nouveau.addEventListener('click', () => { generer(); mesure('outil_lance', { outil: 'generateur-mot-de-passe' }); });
generer();
