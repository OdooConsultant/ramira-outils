// Indemnités kilométriques : barème fiscal publié par l'administration (voitures, motos, cyclomoteurs), majoration de 20 % pour l'électrique.
// Barème applicable aux revenus 2025 (déclaration 2026), identique à celui de 2024. Vérifié le 07/12/2026.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, el, vider, puces, caseACocher } from '../commun/commun.js';
import { monterOutilTexte, champTexte, boutonCopier } from '../commun/outil-texte.js';
import { carteResultat } from '../commun/outil-saisie.js';

const t = creerT(lireTextes());
const { corps, utilise } = monterOutilTexte(document.querySelector('[data-outil]'), 'indemnites-kilometriques');
export const VERIFIE = '07/12/2026';

// [plafond de la tranche, coefficient, somme fixe]
export const BAREME = {
  voiture: {
    seuils: [5000, 20000],
    '3': [[0.529, 0], [0.316, 1065], [0.370, 0]], '4': [[0.606, 0], [0.340, 1330], [0.407, 0]], '5': [[0.636, 0], [0.357, 1395], [0.427, 0]],
    '6': [[0.665, 0], [0.374, 1457], [0.447, 0]], '7': [[0.697, 0], [0.394, 1515], [0.470, 0]],
  },
  moto: { seuils: [3000, 6000], '2': [[0.395, 0], [0.099, 891], [0.248, 0]], '5': [[0.468, 0], [0.082, 1158], [0.275, 0]], '6': [[0.606, 0], [0.079, 1583], [0.343, 0]] },
  cyclo: { seuils: [3000, 6000], '0': [[0.315, 0], [0.079, 711], [0.198, 0]] },
};
export function calculer(vehicule, puissance, km, electrique = false) {
  const b = BAREME[vehicule];
  const tranche = km <= b.seuils[0] ? 0 : km <= b.seuils[1] ? 1 : 2;
  const [coef, fixe] = b[puissance][tranche];
  const base = km * coef + fixe;
  const montant = Math.round(base * (electrique ? 1.2 : 1));
  return { tranche, coef, fixe, base, montant };
}

const PUISSANCES = { voiture: ['3', '4', '5', '6', '7'], moto: ['2', '5', '6'], cyclo: ['0'] };
const vehicule = puces(corps, { titre: t('outil.vehicule'), nom: 'v', valeur: 'voiture', choix: [{ valeur: 'voiture', libelle: t('outil.voiture') }, { valeur: 'moto', libelle: t('outil.moto') }, { valeur: 'cyclo', libelle: t('outil.cyclo') }] });
const blocPuissance = el('div');
corps.append(blocPuissance);
let puissance = null;
function majPuissances() {
  vider(blocPuissance);
  const v = vehicule.lire();
  puissance = puces(blocPuissance, { titre: t('outil.puissance'), nom: 'p', valeur: PUISSANCES[v][v === 'voiture' ? 2 : 0], choix: PUISSANCES[v].map((p) => ({ valeur: p, libelle: t(`outil.p_${v}_${p}`) })) });
  puissance.groupe.addEventListener('change', maj);
  blocPuissance.hidden = v === 'cyclo';
}
const km = champTexte(corps, { libelle: t('outil.km'), type: 'number', attrs: { min: '0', max: '200000', inputmode: 'numeric', placeholder: '8000' } });
const aide = el('details', { class: 'ro-aide-calcul' }, el('summary', { texte: t('outil.calculer_km') }));
const grille = el('div', { class: 'ro-deux-colonnes' });
aide.append(grille);
corps.append(aide);
const aller = champTexte(grille, { libelle: t('outil.aller'), type: 'number', attrs: { min: '0', inputmode: 'decimal' } });
const jours = champTexte(grille, { libelle: t('outil.jours'), type: 'number', valeur: '218', attrs: { min: '0', max: '366', inputmode: 'numeric' } });
const elec = caseACocher(corps, { libelle: t('outil.electrique') });
const sortie = el('div', { 'aria-live': 'polite' });
corps.append(sortie, el('p', { class: 'ro-aide', texte: t('outil.note', { date: VERIFIE }) }));

const euros = (x) => x.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
function maj() {
  vider(sortie);
  const d = Math.round(Number(km.value));
  if (!(d > 0)) return;
  utilise();
  const v = vehicule.lire();
  const r = calculer(v, v === 'cyclo' ? '0' : puissance.lire(), d, elec.checked);
  const formule = r.fixe ? `(${d.toLocaleString('fr-FR')} km × ${r.coef.toLocaleString('fr-FR')}) + ${r.fixe.toLocaleString('fr-FR')} €` : `${d.toLocaleString('fr-FR')} km × ${r.coef.toLocaleString('fr-FR')}`;
  const lignes = [t('outil.formule', { formule }), elec.checked ? t('outil.majoration') : null, t('outil.par_km', { v: (r.montant / d).toLocaleString('fr-FR', { maximumFractionDigits: 3 }) })].filter(Boolean);
  if (d > 40 * 2 * 230 && v === 'voiture') lignes.push(t('outil.limite_40'));
  const texte = [t('outil.resultat', { montant: euros(r.montant) }), ...lignes].join('\n');
  sortie.append(carteResultat('info', t('outil.resultat', { montant: euros(r.montant) }), lignes), el('div', { class: 'ro-ligne-boutons' }, boutonCopier(t, () => texte)));
}
function majAide() {
  const a = Number(aller.value.replace(',', '.')), j = Number(jours.value);
  if (a > 0 && j > 0) { km.value = String(Math.round(a * 2 * j)); maj(); }
}
vehicule.groupe.addEventListener('change', () => { majPuissances(); maj(); });
km.addEventListener('input', maj);
elec.addEventListener('change', maj);
[aller, jours].forEach((x) => x.addEventListener('input', majAide));
majPuissances();
