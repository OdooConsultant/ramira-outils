// Code postal ↔ commune, dans les deux sens, avec département, région, code Insee et population.
// API Découpage administratif de l'État (geo.api.gouv.fr, sans clé) : Code officiel géographique et populations
// de l'Insee, base officielle des codes postaux de La Poste. Licence Ouverte.
// Ce qui part : ce que vous tapez (code postal, département ou début de nom), vers l'API de l'État, rien d'autre.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, el, vider, mesure } from '../commun/commun.js';
import { monterOutilSaisie, carteResultat } from '../commun/outil-saisie.js';
import { lireJson, blocSource, LICENCE_OUVERTE, apresPause } from '../commun/donnees-publiques.js';
import { analyserSaisie, urlCommunes, lireCommunes, codesAffiches, nombreLisible } from '../commun/communes.js';

const textes = lireTextes();
const t = creerT(textes);
const langue = textes.langue || 'fr';
const CLE = 'code-postal-commune';
const { corps, utilise } = monterOutilSaisie(document.querySelector('[data-outil]'), { cle: CLE, t });

const id = 'ro-commune';
const champ = el('input', { id, class: 'ro-champ ro-champ-grand', autocomplete: 'off', spellcheck: 'false', placeholder: t('outil.exemple'), maxlength: '80', enterkeyhint: 'search' });
const sortie = el('div', { 'aria-live': 'polite', class: 'ro-reglages' });
corps.append(el('label', { for: id, class: 'ro-etiquette', texte: t('outil.label') }), champ, el('p', { class: 'ro-aide', texte: t('outil.envoi') }), sortie,
  blocSource(t, { jeux: [
    { nom: t('outil.jeu_poste'), url: 'https://www.data.gouv.fr/datasets/base-officielle-des-codes-postaux' },
    { nom: t('outil.jeu_cog'), url: 'https://www.data.gouv.fr/datasets/code-officiel-geographique-1' },
  ], api: { nom: t('outil.api'), url: 'https://www.data.gouv.fr/dataservices/api-decoupage-administratif-api-geo' }, licence: LICENCE_OUVERTE }));

function tableau(communes, a) {
  const corpsT = el('tbody');
  for (const c of communes) {
    const cps = codesAffiches(c, a.type === 'cp' ? a.valeur : '');
    corpsT.append(el('tr', {},
      el('td', {}, el('strong', { texte: c.nom }), el('br'), el('span', { class: 'ro-regle', texte: `${t('outil.insee')} ${c.insee}` })),
      el('td', { texte: cps.length > 6 ? `${cps.slice(0, 6).join(', ')}… (${cps.length})` : cps.join(', ') }),
      el('td', { texte: c.departement ? `${c.departement.nom} (${c.departement.code})` : '' }),
      el('td', { texte: c.region?.nom ?? '' }),
      el('td', { texte: nombreLisible(c.population, langue) })));
  }
  return el('div', { class: 'ro-table-defile' }, el('table', { class: 'ro-table' },
    el('thead', {}, el('tr', {}, ...['commune', 'codes_postaux', 'departement', 'region', 'population'].map((k) => el('th', { texte: t(`outil.col_${k}`) })))), corpsT));
}

let enCours = null;
async function chercher() {
  const a = analyserSaisie(champ.value);
  vider(sortie);
  if (!a) return;
  if (a.type === 'incomplet' || a.type === 'court') { sortie.append(el('p', { class: 'ro-aide', texte: t(a.type === 'incomplet' ? 'outil.incomplet' : 'outil.court') })); return; }
  utilise();
  enCours?.abort();
  enCours = new AbortController();
  const attente = el('p', { class: 'ro-aide', texte: t('outil.recherche_en_cours') });
  sortie.append(attente);
  try {
    const communes = lireCommunes(await lireJson(urlCommunes(a), { signal: enCours.signal }), a);
    vider(sortie);
    if (!communes.length) {
      sortie.append(carteResultat('info', t(a.type === 'cp' ? 'outil.aucun_cp' : a.type === 'dep' ? 'outil.aucun_dep' : 'outil.aucun_nom', { q: a.valeur }), a.type === 'cp' ? [t('outil.aucun_cp_conseil')] : []));
      return;
    }
    if (a.type === 'cp') {
      sortie.append(carteResultat('ok', t('outil.cp_titre', { n: communes.length, cp: a.valeur }), [
        communes[0].departement ? t('outil.cp_lieu', { departement: `${communes[0].departement.nom} (${communes[0].departement.code})`, region: communes[0].region?.nom ?? '' }) : '',
      ].filter(Boolean)));
    } else if (a.type === 'dep') {
      const d = communes[0].departement;
      const pop = communes.reduce((s, c) => s + (c.population ?? 0), 0);
      sortie.append(carteResultat('ok', t('outil.dep_titre', { departement: d ? `${d.nom} (${d.code})` : a.valeur, region: communes[0].region?.nom ?? '' }),
        [t('outil.dep_detail', { n: communes.length, population: nombreLisible(pop, langue) })]));
    } else {
      sortie.append(el('p', { class: 'ro-etiquette', texte: t('outil.nom_titre', { n: communes.length }) }));
    }
    const montrer = a.type === 'dep' ? communes.slice(0, 50) : communes;
    sortie.append(tableau(montrer, a));
    if (montrer.length < communes.length) sortie.append(el('p', { class: 'ro-aide', texte: t('outil.dep_limite', { n: montrer.length }) }));
  } catch (err) {
    if (err.code === 'annule') return;
    vider(sortie);
    mesure('outil_erreur', { outil: CLE, code: `api_${err.code || 'reseau'}` });
    sortie.append(carteResultat('ko', t(err.code === 'trop' ? 'outil.erreur_trop' : 'outil.erreur_api'), [t('outil.erreur_conseil')]));
  }
}
champ.addEventListener('input', apresPause(chercher, 400));
champ.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); chercher(); } });
