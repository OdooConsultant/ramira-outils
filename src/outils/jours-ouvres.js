// Jours ouvrés, ouvrables et calendaires entre deux dates (France), ou date atteinte après N jours ouvrés.
// Jours fériés : jeu officiel « Jours fériés en France » (calendrier.api.gouv.fr, data.gouv.fr, Licence Ouverte 2.0),
// par zone (métropole, Alsace-Moselle, outre-mer). Repli sur le calcul local si l'API ne répond pas.
// Ce qui part vers l'API : la zone et l'année, rien d'autre. Les dates tapées restent sur l'appareil.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, el, vider, puces, mesure } from '../commun/commun.js';
import { monterOutilTexte, champTexte, listeControles } from '../commun/outil-texte.js';
import { carteResultat } from '../commun/outil-saisie.js';
import { lireJson, blocSource, LICENCE_OUVERTE } from '../commun/donnees-publiques.js';
import { ZONES, feriesLocaux, urlFeries, lireFeriesApi, compter, ajouter, anneesUtiles, plus, SOURCE_SOLIDARITE } from '../commun/jours-feries.js';

const t = creerT(lireTextes());
const { corps, utilise } = monterOutilTexte(document.querySelector('[data-outil]'), 'jours-ouvres');

const UTC = (a, m, j) => new Date(Date.UTC(a, m - 1, j));
const lireDate = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? UTC(+v.slice(0, 4), +v.slice(5, 7), +v.slice(8, 10)) : null);
const fmt = (d) => d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const aujourdhui = new Date().toISOString().slice(0, 10);

// Jours fériés par zone et par année : réponse de l'API gardée pour la visite, sinon calcul local.
const cache = new Map(); // `${zone}:${annee}` → { feries: Map, source: 'api' | 'hors_periode' }
const enEchec = new Set();
const cle = (z, a) => `${z}:${a}`;
function feriesDe(z) {
  return (a) => cache.get(cle(z, a))?.feries ?? feriesLocaux(a, z);
}
async function charger(z, annees) {
  const manquent = annees.filter((a) => !cache.has(cle(z, a)) && !enEchec.has(cle(z, a)));
  await Promise.all(manquent.map(async (a) => {
    try {
      const json = await lireJson(urlFeries(z, a), { delai: 6000 });
      const f = json === null ? null : lireFeriesApi(json, a);
      cache.set(cle(z, a), f ? { feries: f, source: 'api' } : { feries: feriesLocaux(a, z), source: 'hors_periode' });
    } catch {
      enEchec.add(cle(z, a));
      mesure('outil_erreur', { outil: 'jours-ouvres', code: 'api_feries' });
    }
  }));
  return manquent.length > 0;
}
// D'où viennent les jours fériés de ces années ?
function origine(z, annees) {
  const api = annees.filter((a) => cache.get(cle(z, a))?.source === 'api');
  const hors = annees.filter((a) => cache.get(cle(z, a))?.source === 'hors_periode');
  const echec = annees.filter((a) => enEchec.has(cle(z, a)));
  const attente = annees.filter((a) => !cache.has(cle(z, a)) && !enEchec.has(cle(z, a)));
  return { api, hors, echec, attente };
}

const mode = puces(corps, { titre: t('outil.mode'), nom: 'mode', valeur: 'entre', choix: [{ valeur: 'entre', libelle: t('outil.entre') }, { valeur: 'ajout', libelle: t('outil.ajout') }] });
const champs = el('div', { class: 'ro-reglages ro-deux-colonnes' });
corps.append(champs);
const debut = champTexte(champs, { libelle: t('outil.debut'), type: 'date', valeur: aujourdhui });
const fin = champTexte(champs, { libelle: t('outil.fin'), type: 'date', valeur: `${new Date().getFullYear()}-12-31` });
const nb = champTexte(champs, { libelle: t('outil.nombre'), type: 'number', valeur: '10', attrs: { min: '1', max: '3650', inputmode: 'numeric' } });
const typeAjout = puces(corps, { titre: t('outil.compter_en'), nom: 'type', valeur: 'ouvres', choix: [{ valeur: 'ouvres', libelle: t('outil.ouvres') }, { valeur: 'ouvrables', libelle: t('outil.ouvrables') }] });
const zoneId = 'ro-zone-feries';
const choixZone = el('select', { id: zoneId, class: 'ro-champ' }, ZONES.map((z) => el('option', { value: z.cle }, t(`outil.z_${z.cle.replace(/-/g, '_')}`))));
corps.append(el('div', { class: 'ro-champ-bloc' }, el('label', { for: zoneId, class: 'ro-etiquette', texte: t('outil.zone') }), choixZone));
const sortie = el('div', { 'aria-live': 'polite' });
const etat = el('p', { class: 'ro-aide' });
const detail = el('div');
corps.append(sortie, etat, detail, el('p', { class: 'ro-aide' }, `${t('outil.note')} `,
  el('a', { href: SOURCE_SOLIDARITE, target: '_blank', rel: 'noopener' }, t('outil.note_lien'))),
  blocSource(t, { jeux: [{ nom: t('outil.jeu'), url: 'https://www.data.gouv.fr/datasets/jours-feries-en-france' }], api: { nom: 'calendrier.api.gouv.fr', url: 'https://www.data.gouv.fr/dataservices/jours-feries' }, licence: LICENCE_OUVERTE }));

let tour = 0;
function afficherOrigine(z, annees) {
  const o = origine(z, annees);
  const lignes = [];
  if (o.attente.length) lignes.push(t('outil.chargement'));
  if (o.api.length) lignes.push(t('outil.origine_api', { annees: o.api.join(', ') }));
  if (o.hors.length) lignes.push(t('outil.origine_hors', { annees: o.hors.join(', ') }));
  if (o.echec.length) lignes.push(t('outil.origine_echec', { annees: o.echec.join(', ') }));
  etat.textContent = lignes.join(' ');
}

function maj(apresChargement = false) {
  const m = mode.lire();
  fin.closest('.ro-champ-bloc').hidden = m !== 'entre';
  nb.closest('.ro-champ-bloc').hidden = m !== 'ajout';
  typeAjout.groupe.hidden = m !== 'ajout';
  debut.previousElementSibling.textContent = t(m === 'entre' ? 'outil.debut' : 'outil.depart');
  vider(sortie); vider(detail); etat.textContent = '';
  const z = choixZone.value;
  const d1 = lireDate(debut.value);
  if (!d1) return;
  let annees;
  if (m === 'entre') {
    const d2 = lireDate(fin.value);
    if (!d2) return;
    if (d2 < d1) { sortie.append(carteResultat('ko', t('outil.ordre'))); return; }
    if ((d2 - d1) / 86400000 > 36600) { sortie.append(carteResultat('ko', t('outil.trop_long'))); return; }
    utilise();
    annees = anneesUtiles(d1, d2);
    const r = compter(d1, d2, feriesDe(z));
    const grille = el('div', { class: 'ro-chiffres' });
    for (const [v, k] of [[r.ouvres, 'ouvres'], [r.ouvrables, 'ouvrables'], [r.calendaires, 'calendaires'], [r.feries.length, 'feries']]) grille.append(el('div', { class: 'ro-chiffre' }, el('strong', { texte: String(v) }), el('span', { texte: t(`outil.r_${k}`) })));
    sortie.append(grille, el('p', { class: 'ro-aide', texte: t('outil.inclus', { debut: fmt(d1), fin: fmt(d2) }) }));
    if (r.feries.length) {
      detail.append(el('p', { class: 'ro-etiquette', texte: t('outil.liste_feries') }));
      listeControles(detail.appendChild(el('div')), r.feries.slice(0, 60).map((f) => ({ statut: f.semaine ? 'info' : 'ok', titre: fmt(f.date), texte: `${f.nom ?? t(`outil.f_${f.cle}`)}${f.semaine ? '' : ` (${t('outil.week_end')})`}` })));
    }
  } else {
    const n = Math.round(Number(nb.value));
    if (!(n >= 1 && n <= 3650)) return;
    utilise();
    const ouvrables = typeAjout.lire() === 'ouvrables';
    annees = anneesUtiles(d1, plus(d1, Math.ceil(n * 1.6) + 14));
    const d = ajouter(d1, n, feriesDe(z), ouvrables);
    sortie.append(carteResultat('ok', fmt(d), [t(ouvrables ? 'outil.apres_ouvrables' : 'outil.apres_ouvres', { n, depart: fmt(d1) })]));
  }
  afficherOrigine(z, annees);
  // Années pas encore chargées : on les demande à l'API, puis on refait le calcul avec la liste officielle.
  if (!apresChargement) {
    const ici = ++tour;
    charger(z, annees).then((nouveau) => { if (nouveau && ici === tour) maj(true); });
  }
}
[debut, fin, nb].forEach((x) => x.addEventListener('input', () => maj()));
choixZone.addEventListener('change', () => maj());
mode.groupe.addEventListener('change', () => maj());
typeAjout.groupe.addEventListener('change', () => maj());
maj();
