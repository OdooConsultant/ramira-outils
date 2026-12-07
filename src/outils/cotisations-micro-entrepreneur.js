// Cotisations d'un micro-entrepreneur : cotisations sociales, formation professionnelle (CFP), versement libératoire, sur le chiffre d'affaires déclaré.
// Taux 2026 vérifiés le 07/12/2026 (economie.gouv.fr, URSSAF). Chaque taux reste modifiable.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, el, vider, puces, caseACocher } from '../commun/commun.js';
import { monterOutilTexte, champTexte, boutonCopier } from '../commun/outil-texte.js';
import { carteResultat } from '../commun/outil-saisie.js';

const t = creerT(lireTextes());
const { corps, utilise } = monterOutilTexte(document.querySelector('[data-outil]'), 'cotisations-micro-entrepreneur');
export const VERIFIE = '07/12/2026';
// social : cotisations sociales ; vl : versement libératoire de l'impôt ; cfp : formation professionnelle (en %).
export const TAUX = {
  vente: { social: 12.3, vl: 1, cfp: 0.1 },
  bic: { social: 21.2, vl: 1.7, cfp: 0.1 },
  bic_artisan: { social: 21.2, vl: 1.7, cfp: 0.3 },
  bnc: { social: 25.6, vl: 2.2, cfp: 0.2 },
  cipav: { social: 23.2, vl: 2.2, cfp: 0.2 },
};
export function calculer(ca, activite, { vl = false, acre = 0 } = {}) {
  const x = TAUX[activite];
  const social = Math.round((ca * x.social * (1 - acre)) / 100);
  const cfp = Math.round((ca * x.cfp) / 100);
  const impot = vl ? Math.round((ca * x.vl) / 100) : 0;
  return { social, cfp, impot, total: social + cfp + impot, reste: ca - social - cfp - impot };
}

const activite = puces(corps, { titre: t('outil.activite'), nom: 'a', valeur: 'bnc', choix: [
  { valeur: 'vente', libelle: t('outil.vente'), aide: t('outil.vente_aide') }, { valeur: 'bic', libelle: t('outil.bic'), aide: t('outil.bic_aide') },
  { valeur: 'bic_artisan', libelle: t('outil.bic_artisan'), aide: t('outil.bic_artisan_aide') }, { valeur: 'bnc', libelle: t('outil.bnc'), aide: t('outil.bnc_aide') },
  { valeur: 'cipav', libelle: t('outil.cipav'), aide: t('outil.cipav_aide') }] });
const ca = champTexte(corps, { libelle: t('outil.ca'), placeholder: '3 000', aide: t('outil.ca_aide'), attrs: { inputmode: 'decimal', autocomplete: 'off' } });
const vl = caseACocher(corps, { libelle: t('outil.vl') });
const acre = puces(corps, { titre: t('outil.acre'), nom: 'acre', valeur: '0', choix: [{ valeur: '0', libelle: t('outil.acre_non') }, { valeur: '0.5', libelle: t('outil.acre_50'), aide: t('outil.acre_50_aide') }, { valeur: '0.25', libelle: t('outil.acre_25'), aide: t('outil.acre_25_aide') }] });
const sortie = el('div', { 'aria-live': 'polite' });
corps.append(sortie, el('p', { class: 'ro-aide', texte: t('outil.note', { date: VERIFIE }) }));

const euros = (c) => (c / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
const pct = (x) => `${x.toLocaleString('fr-FR')} %`;
function maj() {
  vider(sortie);
  const v = ca.value.replace(/[\s  €]/g, '').replace(',', '.');
  if (!v) return;
  if (!/^\d+(\.\d{0,2})?$/.test(v)) { sortie.append(carteResultat('ko', t('outil.ca_faux'))); return; }
  utilise();
  const c = Math.round(Number(v) * 100);
  const a = activite.lire(), x = TAUX[a];
  const reduc = Number(acre.lire());
  const r = calculer(c, a, { vl: vl.checked, acre: reduc });
  const lignes = [
    t('outil.l_social', { taux: pct(+(x.social * (1 - reduc)).toFixed(2)), montant: euros(r.social) }),
    t('outil.l_cfp', { taux: pct(x.cfp), montant: euros(r.cfp) }),
    vl.checked ? t('outil.l_vl', { taux: pct(x.vl), montant: euros(r.impot) }) : t('outil.l_sans_vl'),
    t('outil.l_reste', { montant: euros(r.reste) }),
  ];
  const titre = t('outil.total', { montant: euros(r.total) });
  sortie.append(carteResultat('info', titre, lignes), el('div', { class: 'ro-ligne-boutons' }, boutonCopier(t, () => [titre, ...lignes].join('\n'))));
}
ca.addEventListener('input', maj);
vl.addEventListener('change', maj);
[activite, acre].forEach((p) => p.groupe.addEventListener('change', maj));
