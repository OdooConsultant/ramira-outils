// Pénalités de retard entre professionnels (article L441-10 du Code de commerce) et indemnité forfaitaire de 40 €.
// Taux par défaut : taux de refinancement de la BCE au 1er janvier ou au 1er juillet, majoré de 10 points, semestre par semestre.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, el, vider, puces, caseACocher } from '../commun/commun.js';
import { monterOutilTexte, champTexte, boutonCopier } from '../commun/outil-texte.js';
import { carteResultat } from '../commun/outil-saisie.js';

const t = creerT(lireTextes());
const { corps, utilise } = monterOutilTexte(document.querySelector('[data-outil]'), 'penalites-de-retard');

// Taux de refinancement principal de la BCE en vigueur le premier jour du semestre (Banque de France).
// Vérifié le 07/12/2026. Taux de l'intérêt légal « autres cas » du 2d semestre 2026 : 2,75 % (arrêté du 26 juin 2026).
export const VERIFIE = '07/12/2026';
export const BCE = { '2024-1': 4.5, '2024-2': 4.25, '2025-1': 3.15, '2025-2': 2.15, '2026-1': 2.15, '2026-2': 2.4 };
export const MINIMUM = { semestre: '2026-2', taux: 8.25 }; // 3 × 2,75 %
const semestre = (d) => `${d.getUTCFullYear()}-${d.getUTCMonth() < 6 ? 1 : 2}`;
const connus = Object.keys(BCE).sort();
export function tauxLegal(s) {
  if (BCE[s] != null) return { taux: BCE[s] + 10, connu: true };
  const proche = s < connus[0] ? connus[0] : connus[connus.length - 1];
  return { taux: BCE[proche] + 10, connu: false };
}

const UTC = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(Date.UTC(+v.slice(0, 4), +v.slice(5, 7) - 1, +v.slice(8, 10))) : null);
const plus = (d, n) => new Date(d.getTime() + n * 86400000);

// Retard du lendemain de l'échéance au jour du paiement inclus. Découpé par semestre si le taux légal est choisi.
export function calculer(centimes, echeance, paiement, choix, tauxLibre) {
  const jours = Math.round((paiement - echeance) / 86400000);
  if (jours <= 0) return { jours: 0, tranches: [], penalites: 0 };
  const tranches = [];
  let d = plus(echeance, 1);
  while (d <= paiement) {
    const s = semestre(d);
    const finSem = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() < 6 ? 5 : 11, d.getUTCMonth() < 6 ? 30 : 31));
    const f = finSem < paiement ? finSem : paiement;
    const n = Math.round((f - d) / 86400000) + 1;
    const taux = choix === 'legal' ? tauxLegal(s) : { taux: choix === 'minimum' ? MINIMUM.taux : tauxLibre, connu: true };
    const montant = (centimes * taux.taux * n) / 100 / 365;
    const precedente = tranches[tranches.length - 1];
    if (precedente && precedente.taux === taux.taux && choix !== 'legal') { precedente.jours += n; precedente.montant += montant; precedente.fin = f; } else tranches.push({ debut: d, fin: f, jours: n, taux: taux.taux, connu: taux.connu, montant });
    d = plus(f, 1);
  }
  return { jours, tranches, penalites: Math.round(tranches.reduce((s, x) => s + x.montant, 0)) };
}

const euros = (c) => (c / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
const pct = (x) => `${x.toLocaleString('fr-FR', { maximumFractionDigits: 3 })} %`;
const date = (d) => d.toLocaleDateString('fr-FR', { timeZone: 'UTC' });

const champs = el('div', { class: 'ro-reglages ro-deux-colonnes' });
corps.append(champs);
const montant = champTexte(champs, { libelle: t('outil.montant'), placeholder: '2 400,00', attrs: { inputmode: 'decimal', autocomplete: 'off' } });
const echeance = champTexte(champs, { libelle: t('outil.echeance'), type: 'date' });
const paiement = champTexte(champs, { libelle: t('outil.paiement'), type: 'date', valeur: new Date().toISOString().slice(0, 10), aide: t('outil.paiement_aide') });
const choix = puces(corps, { titre: t('outil.taux'), nom: 'taux', valeur: 'legal', choix: [
  { valeur: 'legal', libelle: t('outil.taux_legal'), aide: t('outil.taux_legal_aide', { taux: pct(tauxLegal(semestre(new Date())).taux) }) },
  { valeur: 'minimum', libelle: t('outil.taux_minimum'), aide: t('outil.taux_minimum_aide', { taux: pct(MINIMUM.taux) }) },
  { valeur: 'libre', libelle: t('outil.taux_libre'), aide: t('outil.taux_libre_aide') }] });
const libreBloc = el('div', { class: 'ro-reglages' });
corps.append(libreBloc);
const libre = champTexte(libreBloc, { libelle: t('outil.taux_cgv'), placeholder: '10', attrs: { inputmode: 'decimal' } });
const indemnite = caseACocher(corps, { libelle: t('outil.indemnite'), coche: true });
const sortie = el('div', { 'aria-live': 'polite' });
corps.append(sortie, el('p', { class: 'ro-aide', texte: t('outil.note', { date: VERIFIE }) }));

function maj() {
  libreBloc.hidden = choix.lire() !== 'libre';
  vider(sortie);
  const v = montant.value.replace(/[\s  €]/g, '').replace(',', '.');
  const e = UTC(echeance.value), p = UTC(paiement.value);
  if (!v || !e || !p) return;
  if (!/^\d+(\.\d{0,2})?$/.test(v)) { sortie.append(carteResultat('ko', t('outil.montant_faux'))); return; }
  const tl = Number(libre.value.replace(',', '.'));
  if (choix.lire() === 'libre' && !(tl > 0 && tl < 100)) { sortie.append(carteResultat('info', t('outil.taux_manquant'))); return; }
  utilise();
  const c = Math.round(Number(v) * 100);
  const r = calculer(c, e, p, choix.lire(), tl);
  if (!r.jours) { sortie.append(carteResultat('ok', t('outil.pas_de_retard'))); return; }
  const forfait = indemnite.checked ? 4000 : 0;
  const lignes = [t('outil.base', { montant: euros(c) }), t('outil.retard', { n: r.jours, debut: date(plus(e, 1)), fin: date(p) })];
  for (const x of r.tranches) lignes.push(t('outil.tranche', { debut: date(x.debut), fin: date(x.fin), n: x.jours, taux: pct(x.taux), montant: euros(Math.round(x.montant)) }) + (x.connu ? '' : ` ${t('outil.taux_estime')}`));
  lignes.push(t('outil.total_penalites', { montant: euros(r.penalites) }));
  if (forfait) lignes.push(t('outil.forfait'));
  const total = r.penalites + forfait;
  const texte = [t('outil.titre_total', { montant: euros(total) }), ...lignes.filter((x) => typeof x === 'string')].join('\n');
  sortie.append(carteResultat('info', t('outil.titre_total', { montant: euros(total) }), lignes));
  if (choix.lire() === 'libre' && tl < MINIMUM.taux) sortie.append(carteResultat('ko', t('outil.sous_minimum', { taux: pct(MINIMUM.taux) })));
  if (r.tranches.some((x) => !x.connu)) sortie.append(el('p', { class: 'ro-aide', texte: t('outil.taux_estime_aide') }));
  sortie.append(el('div', { class: 'ro-ligne-boutons' }, boutonCopier(t, () => texte)));
}
[montant, echeance, paiement, libre].forEach((x) => x.addEventListener('input', maj));
indemnite.addEventListener('change', maj);
choix.groupe.addEventListener('change', maj);
maj();
