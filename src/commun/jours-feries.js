// Jours fériés français : jeu officiel « Jours fériés en France » (API https://calendrier.api.gouv.fr, Licence Ouverte 2.0),
// avec repli sur un calcul local (Pâques : algorithme de Meeus/Jones/Butcher) si l'API ne répond pas
// ou si l'année n'est pas couverte (l'API couvre une vingtaine d'années passées et cinq à venir).
// Ce qui part vers l'API : seulement la zone et l'année. Les dates tapées restent sur l'appareil.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only

export const API_FERIES = 'https://calendrier.api.gouv.fr/jours-feries';

// Zones de l'API, dans l'ordre du menu. abolition : date (MM-JJ) de l'abolition de l'esclavage, pour le calcul local.
export const ZONES = [
  { cle: 'metropole' }, { cle: 'alsace-moselle', alsace: true },
  { cle: 'guadeloupe', abolition: '05-27' }, { cle: 'guyane', abolition: '06-10' }, { cle: 'martinique', abolition: '05-22' },
  { cle: 'la-reunion', abolition: '12-20' }, { cle: 'mayotte', abolition: '04-27' },
  { cle: 'saint-barthelemy', abolition: '10-09' }, { cle: 'saint-martin', abolition: '05-28' },
  { cle: 'saint-pierre-et-miquelon' }, { cle: 'nouvelle-caledonie' }, { cle: 'polynesie-francaise' }, { cle: 'wallis-et-futuna' },
];
export const zone = (cle) => ZONES.find((z) => z.cle === cle) ?? ZONES[0];

const UTC = (a, m, j) => new Date(Date.UTC(a, m - 1, j));
export const cleDate = (d) => d.toISOString().slice(0, 10);
export const plus = (d, n) => new Date(d.getTime() + n * 86400000);

export function paques(a) {
  const b = a % 19, c = Math.floor(a / 100), d = a % 100, e = Math.floor(c / 4), f = c % 4, g = Math.floor((c + 8) / 25), h = Math.floor((c - g + 1) / 3);
  const i = (19 * b + c - e - h + 15) % 30, k = Math.floor(d / 4), l = d % 4, m = (32 + 2 * f + 2 * k - i - l) % 7, n = Math.floor((b + 11 * i + 2 * m) / 451);
  const mois = Math.floor((i + m - 7 * n + 114) / 31), jour = ((i + m - 7 * n + 114) % 31) + 1;
  return UTC(a, mois, jour);
}

// Calcul local. Valeur : clé de nom (« f_<cle> » dans les textes de l'outil).
export function feriesLocaux(a, cleZone = 'metropole') {
  const z = zone(cleZone);
  const p = paques(a);
  const l = [
    [UTC(a, 1, 1), 'jour_an'], [plus(p, 1), 'lundi_paques'], [UTC(a, 5, 1), 'fete_travail'], [UTC(a, 5, 8), 'victoire'],
    [plus(p, 39), 'ascension'], [plus(p, 50), 'lundi_pentecote'], [UTC(a, 7, 14), 'fete_nationale'], [UTC(a, 8, 15), 'assomption'],
    [UTC(a, 11, 1), 'toussaint'], [UTC(a, 11, 11), 'armistice'], [UTC(a, 12, 25), 'noel'],
  ];
  if (z.alsace) l.push([plus(p, -2), 'vendredi_saint'], [UTC(a, 12, 26), 'saint_etienne']);
  if (z.abolition) l.push([UTC(a, +z.abolition.slice(0, 2), +z.abolition.slice(3)), 'abolition']);
  return new Map(l.sort((x, y) => x[0] - y[0]).map(([d, n]) => [cleDate(d), { cle: n }]));
}

export const urlFeries = (cleZone, annee) => `${API_FERIES}/${zone(cleZone).cle}/${annee}.json`;

// Réponse de l'API ({ "AAAA-MM-JJ": "nom" }) en Map date → { nom }. null si la réponse n'a pas la bonne forme.
export function lireFeriesApi(json, annee) {
  if (!json || typeof json !== 'object' || Array.isArray(json)) return null;
  const l = Object.entries(json).filter(([d, n]) => /^\d{4}-\d{2}-\d{2}$/.test(d) && d.startsWith(String(annee)) && typeof n === 'string');
  if (!l.length) return null;
  return new Map(l.sort(([a], [b]) => a.localeCompare(b)).map(([d, n]) => [d, { nom: n }]));
}

// Compte du jour de début au jour de fin, les deux inclus. feriesDe(annee) → Map date → { nom | cle }.
export function compter(debut, fin, feriesDe) {
  const r = { calendaires: 0, ouvrables: 0, ouvres: 0, samedis: 0, dimanches: 0, feries: [] };
  for (let d = debut; d <= fin; d = plus(d, 1)) {
    const f = feriesDe(d.getUTCFullYear()).get(cleDate(d));
    const js = d.getUTCDay();
    r.calendaires++;
    if (js === 0) r.dimanches++;
    if (js === 6) r.samedis++;
    if (f) r.feries.push({ date: d, ...f, semaine: js !== 0 && js !== 6 });
    if (js !== 0 && !f) r.ouvrables++;
    if (js !== 0 && js !== 6 && !f) r.ouvres++;
  }
  return r;
}

// Date atteinte en ajoutant n jours ouvrés (ou ouvrables) après la date de départ (le jour de départ ne compte pas).
export function ajouter(depart, n, feriesDe, ouvrables = false) {
  let d = depart, reste = n;
  while (reste > 0) {
    d = plus(d, 1);
    const js = d.getUTCDay();
    if (js !== 0 && (ouvrables || js !== 6) && !feriesDe(d.getUTCFullYear()).get(cleDate(d))) reste--;
  }
  return d;
}

// Années à charger pour un calcul (une période trop longue reste en calcul local au-delà de 12 ans).
export function anneesUtiles(debut, fin, max = 12) {
  const a = [];
  for (let y = debut.getUTCFullYear(); y <= fin.getUTCFullYear() && a.length < max; y++) a.push(y);
  return a;
}

// Premier jour ouvré à partir d'une date (elle-même si elle est ouvrée). Sert aux échéances : une échéance qui tombe
// un samedi, un dimanche ou un jour férié glisse au jour ouvré suivant. ouvrables : le samedi compte.
export function jourOuvreSuivant(date, feriesDe, ouvrables = false) {
  let d = date;
  for (let i = 0; i < 15; i++) {
    const js = d.getUTCDay();
    if (js !== 0 && (ouvrables || js !== 6) && !feriesDe(d.getUTCFullYear()).get(cleDate(d))) return d;
    d = plus(d, 1);
  }
  return d;
}

// Le lundi de Pentecôte est souvent la journée de solidarité : férié, mais il peut être travaillé (service-public.fr F2405).
export const SOURCE_SOLIDARITE = 'https://www.service-public.fr/professionnels-entreprises/vosdroits/F2405';
