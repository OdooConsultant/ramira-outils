// Jours ouvrés, ouvrables et calendaires entre deux dates (France), ou date atteinte après N jours ouvrés.
// Jours fériés calculés pour chaque année (Pâques : algorithme de Meeus/Jones/Butcher). Option Alsace-Moselle.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, el, vider, puces, caseACocher } from '../commun/commun.js';
import { monterOutilTexte, champTexte, listeControles } from '../commun/outil-texte.js';
import { carteResultat } from '../commun/outil-saisie.js';

const t = creerT(lireTextes());
const { corps, utilise } = monterOutilTexte(document.querySelector('[data-outil]'), 'jours-ouvres');

const UTC = (a, m, j) => new Date(Date.UTC(a, m - 1, j));
const cle = (d) => d.toISOString().slice(0, 10);
const plus = (d, n) => new Date(d.getTime() + n * 86400000);

export function paques(a) {
  const b = a % 19, c = Math.floor(a / 100), d = a % 100, e = Math.floor(c / 4), f = c % 4, g = Math.floor((c + 8) / 25), h = Math.floor((c - g + 1) / 3);
  const i = (19 * b + c - e - h + 15) % 30, k = Math.floor(d / 4), l = d % 4, m = (32 + 2 * f + 2 * k - i - l) % 7, n = Math.floor((b + 11 * i + 2 * m) / 451);
  const mois = Math.floor((i + m - 7 * n + 114) / 31), jour = ((i + m - 7 * n + 114) % 31) + 1;
  return UTC(a, mois, jour);
}

export function feries(a, alsace = false) {
  const p = paques(a);
  const l = [
    [UTC(a, 1, 1), 'jour_an'], [plus(p, 1), 'lundi_paques'], [UTC(a, 5, 1), 'fete_travail'], [UTC(a, 5, 8), 'victoire'],
    [plus(p, 39), 'ascension'], [plus(p, 50), 'lundi_pentecote'], [UTC(a, 7, 14), 'fete_nationale'], [UTC(a, 8, 15), 'assomption'],
    [UTC(a, 11, 1), 'toussaint'], [UTC(a, 11, 11), 'armistice'], [UTC(a, 12, 25), 'noel'],
  ];
  if (alsace) l.push([plus(p, -2), 'vendredi_saint'], [UTC(a, 12, 26), 'saint_etienne']);
  return new Map(l.map(([d, n]) => [cle(d), n]));
}

// Compte du jour de début au jour de fin, les deux inclus.
export function compter(debut, fin, alsace = false) {
  const r = { calendaires: 0, ouvrables: 0, ouvres: 0, samedis: 0, dimanches: 0, feries: [] };
  const cache = new Map();
  for (let d = debut; d <= fin; d = plus(d, 1)) {
    const a = d.getUTCFullYear();
    if (!cache.has(a)) cache.set(a, feries(a, alsace));
    const f = cache.get(a).get(cle(d));
    const js = d.getUTCDay();
    r.calendaires++;
    if (js === 0) r.dimanches++;
    if (js === 6) r.samedis++;
    if (f) r.feries.push({ date: d, nom: f, semaine: js !== 0 && js !== 6 });
    if (js !== 0 && !f) r.ouvrables++;
    if (js !== 0 && js !== 6 && !f) r.ouvres++;
  }
  return r;
}

// Date atteinte en ajoutant n jours ouvrés (ou ouvrables) après la date de départ (le jour de départ ne compte pas).
export function ajouter(depart, n, alsace = false, ouvrables = false) {
  let d = depart, reste = n;
  const cache = new Map();
  while (reste > 0) {
    d = plus(d, 1);
    const a = d.getUTCFullYear();
    if (!cache.has(a)) cache.set(a, feries(a, alsace));
    const js = d.getUTCDay();
    if (js !== 0 && (ouvrables || js !== 6) && !cache.get(a).get(cle(d))) reste--;
  }
  return d;
}

const lireDate = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? UTC(+v.slice(0, 4), +v.slice(5, 7), +v.slice(8, 10)) : null);
const fmt = (d) => d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const aujourdhui = new Date().toISOString().slice(0, 10);

const mode = puces(corps, { titre: t('outil.mode'), nom: 'mode', valeur: 'entre', choix: [{ valeur: 'entre', libelle: t('outil.entre') }, { valeur: 'ajout', libelle: t('outil.ajout') }] });
const champs = el('div', { class: 'ro-reglages ro-deux-colonnes' });
corps.append(champs);
const debut = champTexte(champs, { libelle: t('outil.debut'), type: 'date', valeur: aujourdhui });
const fin = champTexte(champs, { libelle: t('outil.fin'), type: 'date', valeur: `${new Date().getFullYear()}-12-31` });
const nb = champTexte(champs, { libelle: t('outil.nombre'), type: 'number', valeur: '10', attrs: { min: '1', max: '3650', inputmode: 'numeric' } });
const typeAjout = puces(corps, { titre: t('outil.compter_en'), nom: 'type', valeur: 'ouvres', choix: [{ valeur: 'ouvres', libelle: t('outil.ouvres') }, { valeur: 'ouvrables', libelle: t('outil.ouvrables') }] });
const alsace = caseACocher(corps, { libelle: t('outil.alsace') });
const sortie = el('div', { 'aria-live': 'polite' });
const detail = el('div');
corps.append(sortie, detail, el('p', { class: 'ro-aide', texte: t('outil.note') }));

function maj() {
  const m = mode.lire();
  fin.closest('.ro-champ-bloc').hidden = m !== 'entre';
  nb.closest('.ro-champ-bloc').hidden = m !== 'ajout';
  typeAjout.groupe.hidden = m !== 'ajout';
  debut.previousElementSibling.textContent = t(m === 'entre' ? 'outil.debut' : 'outil.depart');
  vider(sortie); vider(detail);
  const d1 = lireDate(debut.value);
  if (!d1) return;
  if (m === 'entre') {
    const d2 = lireDate(fin.value);
    if (!d2) return;
    if (d2 < d1) { sortie.append(carteResultat('ko', t('outil.ordre'))); return; }
    if ((d2 - d1) / 86400000 > 36600) { sortie.append(carteResultat('ko', t('outil.trop_long'))); return; }
    utilise();
    const r = compter(d1, d2, alsace.checked);
    const grille = el('div', { class: 'ro-chiffres' });
    for (const [v, k] of [[r.ouvres, 'ouvres'], [r.ouvrables, 'ouvrables'], [r.calendaires, 'calendaires'], [r.feries.length, 'feries']]) grille.append(el('div', { class: 'ro-chiffre' }, el('strong', { texte: String(v) }), el('span', { texte: t(`outil.r_${k}`) })));
    sortie.append(grille, el('p', { class: 'ro-aide', texte: t('outil.inclus', { debut: fmt(d1), fin: fmt(d2) }) }));
    if (r.feries.length) {
      detail.append(el('p', { class: 'ro-etiquette', texte: t('outil.liste_feries') }));
      listeControles(detail.appendChild(el('div')), r.feries.slice(0, 60).map((f) => ({ statut: f.semaine ? 'info' : 'ok', titre: fmt(f.date), texte: `${t(`outil.f_${f.nom}`)}${f.semaine ? '' : ` (${t('outil.week_end')})`}` })));
    }
  } else {
    const n = Math.round(Number(nb.value));
    if (!(n >= 1 && n <= 3650)) return;
    utilise();
    const ouvrables = typeAjout.lire() === 'ouvrables';
    const d = ajouter(d1, n, alsace.checked, ouvrables);
    sortie.append(carteResultat('ok', fmt(d), [t(ouvrables ? 'outil.apres_ouvrables' : 'outil.apres_ouvres', { n, depart: fmt(d1) })]));
  }
}
[debut, fin, nb].forEach((x) => x.addEventListener('input', maj));
alsace.addEventListener('change', maj);
mode.groupe.addEventListener('change', maj);
typeAjout.groupe.addEventListener('change', maj);
maj();
