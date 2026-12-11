// Jours fériés français (métropole, Alsace-Moselle) et report d'une échéance au jour ouvré suivant.
// Sources : Code du travail L3133-1 (11 fêtes légales) et L3134-13 (Alsace-Moselle : Vendredi saint, 26 décembre).
// Calcul de Pâques : algorithme de Meeus/Jones/Butcher (calendrier grégorien). Vérifié le 11/12/2026.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
//
// Note : la branche « pause-outils-data-gouv » prépare un module jours-feries.js plus complet (API officielle, outre-mer).
// Après la fusion, ce fichier pourra s'appuyer dessus.

const iso = (d) => d.toISOString().slice(0, 10);
const jour = (a, m, j) => new Date(Date.UTC(a, m - 1, j));
const plus = (d, n) => new Date(d.getTime() + n * 86400000);

export function paques(a) {
  const x = a % 19, b = Math.floor(a / 100), c = a % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * x + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((x + 11 * h + 22 * l) / 451);
  const mois = Math.floor((h + l - 7 * m + 114) / 31), j = ((h + l - 7 * m + 114) % 31) + 1;
  return jour(a, mois, j);
}

// zone : 'metropole' | 'alsace-moselle'
export function feries(a, zone = 'metropole') {
  const p = paques(a);
  const l = [
    [jour(a, 1, 1), 'Jour de l’an'], [plus(p, 1), 'Lundi de Pâques'], [jour(a, 5, 1), 'Fête du travail'], [jour(a, 5, 8), 'Victoire 1945'],
    [plus(p, 39), 'Ascension'], [plus(p, 50), 'Lundi de Pentecôte'], [jour(a, 7, 14), 'Fête nationale'], [jour(a, 8, 15), 'Assomption'],
    [jour(a, 11, 1), 'Toussaint'], [jour(a, 11, 11), 'Armistice 1918'], [jour(a, 12, 25), 'Noël'],
  ];
  if (zone === 'alsace-moselle') l.push([plus(p, -2), 'Vendredi saint'], [jour(a, 12, 26), 'Saint-Étienne']);
  return new Map(l.map(([d, nom]) => [iso(d), nom]));
}

export function estOuvre(dateIso, zone = 'metropole') {
  const d = new Date(`${dateIso}T00:00:00Z`);
  const js = d.getUTCDay();
  return js !== 0 && js !== 6 && !feries(d.getUTCFullYear(), zone).has(dateIso);
}

// Report au premier jour ouvré suivant (samedi, dimanche, jour férié). Renvoie la date et la raison du report.
export function reporter(dateIso, zone = 'metropole') {
  let d = new Date(`${dateIso}T00:00:00Z`);
  let raison = null;
  while (!estOuvre(iso(d), zone)) {
    if (!raison) {
      const js = d.getUTCDay();
      raison = feries(d.getUTCFullYear(), zone).get(iso(d)) || (js === 6 ? 'samedi' : 'dimanche');
    }
    d = plus(d, 1);
  }
  return { date: iso(d), reporte: raison ? { depuis: dateIso, raison } : null };
}

// n-ième jour ouvré après une date (exclue). Sert à la règle « 2e jour ouvré suivant le 1er mai ».
export function nemeJourOuvreApres(dateIso, n, zone = 'metropole') {
  let d = new Date(`${dateIso}T00:00:00Z`);
  let compte = 0;
  while (compte < n) { d = plus(d, 1); if (estOuvre(iso(d), zone)) compte++; }
  return iso(d);
}

export const ajouterJours = (dateIso, n) => iso(plus(new Date(`${dateIso}T00:00:00Z`), n));
export const dernierJourDuMois = (a, m) => iso(jour(a, m + 1, 0));
