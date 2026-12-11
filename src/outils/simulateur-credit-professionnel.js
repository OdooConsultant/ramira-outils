// Simulateur de crédit et de leasing professionnel : mensualité, loyer, tableau d'amortissement (CSV, PDF), comparaison.
// Calculs : src/commun/credit.js (mathématiques financières classiques). Taux d'usure : lien vers la Banque de France.
// Vérifié le 11/12/2026.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, el, vider, puces, telecharger, mesure } from '../commun/commun.js';
import { monterOutilTexte, champTexte } from '../commun/outil-texte.js';
import { carteResultat } from '../commun/outil-saisie.js';
import { calculerCredit, calculerLeasing, comparer, enCsv, USURE, VERIFIE } from '../commun/credit.js';
import { documentPdf } from '../commun/pdf-document.js';
import { encadreSimulation, mentionPied, CONSEILS } from '../commun/simulation.js';

const t = creerT(lireTextes());
const racine = document.querySelector('[data-outil]');
const { corps, utilise } = monterOutilTexte(racine, 'simulateur-credit-professionnel');
const depart = new URLSearchParams(location.search).get('onglet') || racine.dataset.onglet || 'credit';

const euros = (v) => v.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
const pct = (v) => `${v.toLocaleString('fr-FR', { maximumFractionDigits: 3 })} %`;
const nb = (c) => { const v = c.value.replace(/[\s  €%]/g, '').replace(',', '.'); return v === '' ? 0 : /^\d+(\.\d+)?$/.test(v) ? Number(v) : NaN; };

const onglet = puces(corps, { titre: t('outil.onglet'), nom: 'onglet', valeur: ['credit', 'leasing', 'comparer'].includes(depart) ? depart : 'credit', choix: [
  { valeur: 'credit', libelle: t('outil.onglet_credit') }, { valeur: 'leasing', libelle: t('outil.onglet_leasing') }, { valeur: 'comparer', libelle: t('outil.onglet_comparer') }] });

// ---- Crédit
const blocCredit = el('fieldset', { class: 'ro-reglages ro-deux-colonnes' }, el('legend', { class: 'ro-etiquette', texte: t('outil.titre_credit') }));
const cMontant = champTexte(blocCredit, { libelle: t('outil.montant'), valeur: '25000', attrs: { inputmode: 'decimal' } });
const cApport = champTexte(blocCredit, { libelle: t('outil.apport'), valeur: '0', attrs: { inputmode: 'decimal' } });
const cTaux = champTexte(blocCredit, { libelle: t('outil.taux'), valeur: '4,5', attrs: { inputmode: 'decimal' } });
const cDuree = champTexte(blocCredit, { libelle: t('outil.duree'), valeur: '60', attrs: { inputmode: 'numeric' } });
const cDiffere = champTexte(blocCredit, { libelle: t('outil.differe'), valeur: '0', aide: t('outil.differe_aide'), attrs: { inputmode: 'numeric' } });
const cFrais = champTexte(blocCredit, { libelle: t('outil.frais'), valeur: '0', attrs: { inputmode: 'decimal' } });
const cAssurance = champTexte(blocCredit, { libelle: t('outil.assurance'), valeur: '0', attrs: { inputmode: 'decimal' } });
corps.append(blocCredit);
const modeAssurance = puces(blocCredit, { titre: t('outil.assurance_mode'), nom: 'assurance', valeur: 'pct', choix: [
  { valeur: 'pct', libelle: t('outil.assurance_pct') }, { valeur: 'euros', libelle: t('outil.assurance_euros') }] });

// ---- Leasing
const blocLeasing = el('fieldset', { class: 'ro-reglages ro-deux-colonnes' }, el('legend', { class: 'ro-etiquette', texte: t('outil.titre_leasing') }));
const lPrix = champTexte(blocLeasing, { libelle: t('outil.prix'), valeur: '25000', attrs: { inputmode: 'decimal' } });
const lPremier = champTexte(blocLeasing, { libelle: t('outil.premier_loyer'), valeur: '2500', aide: t('outil.premier_loyer_aide'), attrs: { inputmode: 'decimal' } });
const lDuree = champTexte(blocLeasing, { libelle: t('outil.duree_leasing'), valeur: '48', attrs: { inputmode: 'numeric' } });
const lTaux = champTexte(blocLeasing, { libelle: t('outil.taux_leasing'), valeur: '5', aide: t('outil.taux_leasing_aide'), attrs: { inputmode: 'decimal' } });
const lVr = champTexte(blocLeasing, { libelle: t('outil.valeur_residuelle'), valeur: '2500', aide: t('outil.valeur_residuelle_aide'), attrs: { inputmode: 'decimal' } });
corps.append(blocLeasing);
const moment = puces(blocLeasing, { titre: t('outil.moment'), nom: 'moment', valeur: 'debut', choix: [
  { valeur: 'debut', libelle: t('outil.moment_debut') }, { valeur: 'fin', libelle: t('outil.moment_fin') }] });

const sortie = el('div', { 'aria-live': 'polite' });
corps.append(sortie,
  el('p', { class: 'ro-aide' }, t('outil.usure'), ' ', el('a', { href: USURE.source, rel: 'noopener', target: '_blank', texte: t('outil.usure_lien') })),
  el('p', { class: 'ro-aide', texte: t('outil.note', { date: VERIFIE }) }));

function lireCredit() {
  const p = { montant: nb(cMontant), apport: nb(cApport), tauxAnnuel: nb(cTaux), duree: nb(cDuree), differe: nb(cDiffere), frais: nb(cFrais),
    assurance: { mode: modeAssurance.lire(), valeur: nb(cAssurance) } };
  if ([p.montant, p.apport, p.tauxAnnuel, p.duree, p.differe, p.frais, p.assurance.valeur].some((x) => !Number.isFinite(x))) return { erreur: t('outil.nombre_faux') };
  if (p.montant <= 0 || p.apport >= p.montant) return { erreur: t('outil.montant_faux') };
  if (p.duree < 1 || p.duree > 360) return { erreur: t('outil.duree_fausse') };
  if (p.tauxAnnuel > 30) return { erreur: t('outil.taux_faux') };
  if (p.differe > 12 || p.differe >= p.duree) return { erreur: t('outil.differe_faux') };
  return { p };
}
function lireLeasing() {
  const p = { prix: nb(lPrix), premierLoyer: nb(lPremier), duree: nb(lDuree), tauxAnnuel: nb(lTaux), valeurResiduelle: nb(lVr), debut: moment.lire() === 'debut' };
  if ([p.prix, p.premierLoyer, p.duree, p.tauxAnnuel, p.valeurResiduelle].some((x) => !Number.isFinite(x))) return { erreur: t('outil.nombre_faux') };
  if (p.prix <= 0 || p.premierLoyer + p.valeurResiduelle >= p.prix) return { erreur: t('outil.prix_faux') };
  if (p.duree < 1 || p.duree > 120) return { erreur: t('outil.duree_fausse') };
  if (p.tauxAnnuel > 30) return { erreur: t('outil.taux_faux') };
  return { p };
}

const entetesCredit = () => [t('outil.col_mois'), t('outil.col_echeance'), t('outil.col_interets'), t('outil.col_capital'), t('outil.col_assurance'), t('outil.col_restant')];
const lignesCredit = (r) => r.lignes.map((l) => [l.mois, l.echeance, l.interets, l.capital, l.assurance, l.restant]);
const entetesLeasing = () => [t('outil.col_mois'), t('outil.col_loyer'), t('outil.col_interets'), t('outil.col_capital'), t('outil.col_restant')];
const lignesLeasing = (r) => r.lignes.map((l) => [l.mois, l.loyer, l.interets, l.capital, l.restant]);

function tableauEcran(entete, lignes) {
  const tb = el('tbody');
  for (const l of lignes) tb.append(el('tr', {}, l.map((v, i) => el('td', { texte: i === 0 ? String(v) : euros(v), style: i ? 'text-align:end;white-space:nowrap' : '' }))));
  return el('details', { class: 'ro-details' }, el('summary', { texte: t('outil.voir_tableau', { n: lignes.length }) }),
    el('div', { class: 'ro-tableau-cadre' }, el('table', { class: 'ro-tableau' }, el('thead', {}, el('tr', {}, entete.map((h) => el('th', { texte: h })))), tb)));
}

function boutonsExport(nom, titre, resume, entete, lignes) {
  const csv = el('button', { type: 'button', class: 'ro-bouton2', onclick: () => {
    telecharger(new Blob(['﻿' + enCsv(entete, lignes)], { type: 'text/csv;charset=utf-8' }), `${nom}.csv`); mesure('outil_telecharge', { outil: 'simulateur-credit-professionnel' });
  } }, t('outil.csv'));
  const pdf = el('button', { type: 'button', class: 'ro-bouton', onclick: async () => {
    pdf.disabled = true;
    try {
      const blob = await documentPdf([
        { type: 'titre', texte: titre },
        ...resume.map((x) => ({ type: 'para', texte: x, apres: 2 })),
        { type: 'espace' },
        { type: 'tableau', entete, lignes: lignes.map((l) => l.map((v, i) => (i === 0 ? String(v) : euros(v)))), largeurs: entete.length === 6 ? [40, 85, 85, 85, 85, 103.28] : [50, 105, 105, 105, 118.28] },
        { type: 'petit', texte: t('outil.mention_pdf', { date: new Date().toLocaleDateString('fr-FR') }) },
      ], { titre, pied: 'ramira.fr/outils', mention: mentionPied(CONSEILS.credit) });
      telecharger(blob, `${nom}.pdf`); mesure('outil_telecharge', { outil: 'simulateur-credit-professionnel' });
    } finally { pdf.disabled = false; }
  } }, t('outil.pdf'));
  return el('div', { class: 'ro-ligne-boutons' }, pdf, csv);
}

function rendreCredit(r) {
  const cartes = el('div', { class: 'ro-chiffres' },
    el('div', { class: 'ro-chiffre' }, el('strong', { texte: euros(r.mensualiteAvecAssurance) }), el('span', { texte: t('outil.par_mois_assurance') })),
    el('div', { class: 'ro-chiffre' }, el('strong', { texte: euros(r.coutTotal) }), el('span', { texte: t('outil.cout_credit') })),
    el('div', { class: 'ro-chiffre' }, el('strong', { texte: r.teg == null ? '—' : pct(r.teg) }), el('span', { texte: t('outil.teg') })));
  const lignes = [t('outil.l_finance', { montant: euros(r.finance) }), t('outil.l_mensualite', { montant: euros(r.mensualite), assurance: euros(r.assuranceMensuelle) })];
  if (r.differe) lignes.push(t('outil.l_differe', { n: r.differe, montant: euros(r.echeanceDiffere) }));
  lignes.push(t('outil.l_interets', { montant: euros(r.interets) }), t('outil.l_assurance', { montant: euros(r.assurance) }), t('outil.l_frais', { montant: euros(r.frais) }), t('outil.l_decaisse', { montant: euros(r.totalDecaisse) }));
  const resume = [t('outil.titre_credit'), ...lignes, `${t('outil.teg')} : ${r.teg == null ? '—' : pct(r.teg)}`];
  return [cartes, carteResultat('info', t('outil.resultat_credit', { montant: euros(r.mensualiteAvecAssurance), n: r.duree }), lignes), encadreSimulation(CONSEILS.credit),
    tableauEcran(entetesCredit(), lignesCredit(r)), boutonsExport('tableau-amortissement-credit', t('outil.pdf_titre_credit'), resume, entetesCredit(), lignesCredit(r))];
}

function rendreLeasing(r) {
  const cartes = el('div', { class: 'ro-chiffres' },
    el('div', { class: 'ro-chiffre' }, el('strong', { texte: euros(r.loyer) }), el('span', { texte: t('outil.loyer_mois') })),
    el('div', { class: 'ro-chiffre' }, el('strong', { texte: euros(r.totalLoyers) }), el('span', { texte: t('outil.total_loyers') })),
    el('div', { class: 'ro-chiffre' }, el('strong', { texte: euros(r.cout) }), el('span', { texte: t('outil.cout_leasing') })));
  const lignes = [t('outil.l_premier', { montant: euros(r.premierLoyer) }), t('outil.l_loyers', { n: r.duree, montant: euros(r.loyer) }),
    t('outil.l_option', { montant: euros(r.valeurResiduelle) }), t('outil.l_total_option', { montant: euros(r.totalAvecOption) })];
  const resume = [t('outil.titre_leasing'), ...lignes];
  return [cartes, carteResultat('info', t('outil.resultat_leasing', { montant: euros(r.loyer), n: r.duree }), lignes), encadreSimulation(CONSEILS.credit),
    el('p', { class: 'ro-aide', texte: t('outil.tva_loyers') }),
    tableauEcran(entetesLeasing(), lignesLeasing(r)), boutonsExport('tableau-leasing', t('outil.pdf_titre_leasing'), resume, entetesLeasing(), lignesLeasing(r))];
}

function rendreComparaison(c, l) {
  const k = comparer(c, l);
  const tb = el('tbody',
    {}, el('tr', {}, el('th', { texte: t('outil.cmp_decaisse') }), el('td', { texte: euros(k.credit.decaisse) }), el('td', { texte: `${euros(k.leasing.decaisse)} (+ ${euros(l.valeurResiduelle)} ${t('outil.cmp_si_option')})` })),
    el('tr', {}, el('th', { texte: t('outil.cmp_mois') }), el('td', { texte: euros(c.mensualiteAvecAssurance) }), el('td', { texte: euros(l.loyer) })),
    el('tr', {}, el('th', { texte: t('outil.cmp_duree') }), el('td', { texte: t('outil.n_mois', { n: c.duree }) }), el('td', { texte: t('outil.n_mois', { n: l.duree }) })),
    el('tr', {}, el('th', { texte: t('outil.cmp_proprio') }), el('td', { texte: t('outil.cmp_proprio_credit') }), el('td', { texte: t('outil.cmp_proprio_leasing') })));
  const tableau = el('div', { class: 'ro-tableau-cadre' }, el('table', { class: 'ro-tableau' },
    el('thead', {}, el('tr', {}, el('th', { texte: '' }), el('th', { texte: t('outil.onglet_credit') }), el('th', { texte: t('outil.onglet_leasing') }))), tb));
  const verdict = k.ecart > 0 ? t('outil.cmp_credit_moins', { montant: euros(k.ecart) }) : k.ecart < 0 ? t('outil.cmp_leasing_moins', { montant: euros(-k.ecart) }) : t('outil.cmp_egal');
  const avert = c.duree !== l.duree ? el('p', { class: 'ro-aide', texte: t('outil.cmp_durees') }) : null;
  return [carteResultat('info', verdict, [t('outil.cmp_rappel')]), encadreSimulation(CONSEILS.credit), tableau, avert, el('p', { class: 'ro-aide', texte: t('outil.tva_loyers') })];
}

function maj() {
  const o = onglet.lire();
  blocCredit.hidden = o === 'leasing';
  blocLeasing.hidden = o === 'credit';
  vider(sortie);
  const c = o !== 'leasing' ? lireCredit() : null;
  const l = o !== 'credit' ? lireLeasing() : null;
  const erreur = c?.erreur || l?.erreur;
  if (erreur) { sortie.append(carteResultat('ko', erreur)); return; }
  utilise();
  if (o === 'credit') sortie.append(...rendreCredit(calculerCredit(c.p)));
  else if (o === 'leasing') sortie.append(...rendreLeasing(calculerLeasing(l.p)));
  else sortie.append(...rendreComparaison(calculerCredit(c.p), calculerLeasing(l.p)).filter(Boolean));
}

let minuteur = 0;
const plusTard = () => { clearTimeout(minuteur); minuteur = setTimeout(maj, 200); };
[cMontant, cApport, cTaux, cDuree, cDiffere, cFrais, cAssurance, lPrix, lPremier, lDuree, lTaux, lVr].forEach((x) => x.addEventListener('input', plusTard));
[onglet, modeAssurance, moment].forEach((x) => x.groupe.addEventListener('change', maj));
maj();
