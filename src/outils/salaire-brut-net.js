// Salaire brut en net, net en brut et coût employeur, calculés dans le navigateur avec les règles officielles de l'URSSAF.
// Source : modele-social (dépôt betagouv/mon-entreprise, MIT), contrôle : https://mon-entreprise.urssaf.fr/simulateurs/salaire-brut-net
// Vérifié le 11/12/2026 (10 cas identiques à l'API officielle, tests/salaire.test.mjs).
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, el, vider, puces } from '../commun/commun.js';
import { monterOutilTexte, champTexte, boutonCopier } from '../commun/outil-texte.js';
import { carteResultat } from '../commun/outil-saisie.js';
import { imprimer, echapHtml } from '../commun/impression.js';
import { encadreSimulation, mentionPied, CONSEILS } from '../commun/simulation.js';
import { chargerMoteur, calculerSalaire, horsPeriode, VERIFIE } from '../commun/salaire.js';

const t = creerT(lireTextes());
const racine = document.querySelector('[data-outil]');
const { corps, utilise } = monterOutilTexte(racine, 'salaire-brut-net');
const depart = new URLSearchParams(location.search).get('entree') || racine.dataset.entree || 'brut';

const euros = (v) => v.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
const lireNombre = (c) => { const v = c.value.replace(/[\s  €%]/g, '').replace(',', '.'); return v && /^\d+(\.\d+)?$/.test(v) ? Number(v) : null; };

const montant = champTexte(corps, { libelle: t('outil.montant'), placeholder: '2 500', attrs: { inputmode: 'decimal', autocomplete: 'off' } });
const entree = puces(corps, { titre: t('outil.entree'), nom: 'entree', valeur: ['brut', 'brut_annuel', 'net', 'cout'].includes(depart) ? depart : 'brut', choix: [
  { valeur: 'brut', libelle: t('outil.entree_brut') }, { valeur: 'brut_annuel', libelle: t('outil.entree_brut_annuel') },
  { valeur: 'net', libelle: t('outil.entree_net') }, { valeur: 'cout', libelle: t('outil.entree_cout') }] });
const statut = puces(corps, { titre: t('outil.statut'), nom: 'statut', valeur: 'non-cadre', choix: [
  { valeur: 'non-cadre', libelle: t('outil.non_cadre') }, { valeur: 'cadre', libelle: t('outil.cadre') }] });
const temps = puces(corps, { titre: t('outil.temps'), nom: 'temps', valeur: 'plein', choix: [
  { valeur: 'plein', libelle: t('outil.temps_plein'), aide: t('outil.temps_plein_aide') }, { valeur: 'partiel', libelle: t('outil.temps_partiel') }] });
const blocHeures = el('div', { class: 'ro-reglages' });
corps.append(blocHeures);
const heures = champTexte(blocHeures, { libelle: t('outil.heures'), valeur: '24', attrs: { inputmode: 'decimal' } });
const contrat = puces(corps, { titre: t('outil.contrat'), nom: 'contrat', valeur: 'CDI', choix: [
  { valeur: 'CDI', libelle: t('outil.cdi') }, { valeur: 'CDD', libelle: t('outil.cdd'), aide: t('outil.cdd_aide') }] });
const blocCdd = el('div', { class: 'ro-reglages' });
corps.append(blocCdd);
const duree = champTexte(blocCdd, { libelle: t('outil.duree_cdd'), valeur: '6', attrs: { inputmode: 'numeric' } });
const effectif = puces(corps, { titre: t('outil.effectif'), nom: 'effectif', valeur: 'moins-11', choix: [
  { valeur: 'moins-11', libelle: t('outil.effectif_1') }, { valeur: '11-49', libelle: t('outil.effectif_2') }, { valeur: '50-plus', libelle: t('outil.effectif_3') }] });
const options = el('div', { class: 'ro-reglages ro-deux-colonnes' });
corps.append(options);
const mobilite = champTexte(options, { libelle: t('outil.mobilite'), placeholder: '0', aide: t('outil.mobilite_aide'), attrs: { inputmode: 'decimal' } });
const impot = champTexte(options, { libelle: t('outil.impot'), placeholder: t('outil.impot_vide'), aide: t('outil.impot_aide'), attrs: { inputmode: 'decimal' } });

const sortie = el('div', { 'aria-live': 'polite' });
corps.append(sortie, el('p', { class: 'ro-aide', texte: t('outil.note', { date: VERIFIE }) }),
  el('p', { class: 'ro-aide' }, t('outil.hors_champ'), ' ', el('a', { href: 'https://mon-entreprise.urssaf.fr/simulateurs/salaire-brut-net', rel: 'noopener', target: '_blank', texte: t('outil.simulateur_officiel') })));

let moteur = null;
let dernier = null;

function lire() {
  const m = lireNombre(montant);
  if (m == null || m <= 0) return null;
  const h = lireNombre(heures);
  const tauxI = impot.value.trim() ? lireNombre(impot) : null;
  return {
    montant: m, entree: entree.lire(), cadre: statut.lire() === 'cadre',
    tempsPartiel: temps.lire() === 'partiel', heures: h && h > 0 && h < 35 ? h : 24,
    contrat: contrat.lire(), dureeCdd: lireNombre(duree) || 1, effectif: effectif.lire(),
    tauxMobilite: lireNombre(mobilite), tauxImpot: tauxI,
  };
}

function texteDetail(r) {
  const l = [`${t('outil.carte_net')} : ${euros(r.netAvantImpot)} par mois (${euros(r.netAvantImpot * 12)} par an)`,
    `${t('outil.carte_apres')} : ${euros(r.netApresImpot)} par mois`, `${t('outil.carte_cout')} : ${euros(r.cout)} par mois (${euros(r.cout * 12)} par an)`,
    `${t('outil.brut')} : ${euros(r.brutTotal)} par mois`, '', t('outil.part_salarie')];
  for (const x of r.salarie) l.push(`- ${x.libelle} : ${euros(x.montant)}`);
  l.push(`${t('outil.total')} : ${euros(r.cotisationsSalarie)}`, '', t('outil.part_employeur'));
  for (const x of r.employeur) l.push(`- ${x.libelle} : ${euros(x.montant)}`);
  l.push(`${t('outil.total')} : ${euros(r.cotisationsEmployeur)}`, '', t('outil.mention'));
  return l.join('\n');
}

function tableau(titre, lignes, total) {
  const tb = el('tbody');
  for (const x of lignes) tb.append(el('tr', {}, el('td', { texte: x.libelle }), el('td', { texte: euros(x.montant), style: 'text-align:end' })));
  tb.append(el('tr', { class: 'ro-ligne-total' }, el('th', { texte: t('outil.total') }), el('th', { texte: euros(total), style: 'text-align:end' })));
  return el('div', { class: 'ro-tableau-cadre' }, el('table', { class: 'ro-tableau' }, el('caption', { class: 'ro-etiquette', texte: titre }), tb));
}

async function maj() {
  blocHeures.hidden = temps.lire() !== 'partiel';
  blocCdd.hidden = contrat.lire() !== 'CDD';
  const p = lire();
  vider(sortie);
  if (!p) { if (montant.value.trim()) sortie.append(carteResultat('ko', t('outil.montant_faux'))); return; }
  if (p.tauxImpot != null && !(p.tauxImpot >= 0 && p.tauxImpot < 60)) { sortie.append(carteResultat('ko', t('outil.impot_faux'))); return; }
  utilise();
  if (!moteur) {
    sortie.append(el('p', { class: 'ro-aide', texte: t('outil.chargement') }));
    try { moteur = await chargerMoteur(); } catch { vider(sortie); sortie.append(carteResultat('ko', t('outil.erreur_moteur'))); return; }
  }
  let r;
  try { r = calculerSalaire(moteur, p); } catch { vider(sortie); sortie.append(carteResultat('ko', t('outil.erreur_calcul'))); return; }
  dernier = r;
  vider(sortie);
  if (horsPeriode()) sortie.append(carteResultat('ko', t('outil.hors_periode')));
  const carte = (valeur, libelle, an) => el('div', { class: 'ro-chiffre' }, el('strong', { texte: euros(valeur) }), el('span', { texte: libelle }), el('span', { texte: t('outil.par_an', { montant: euros(an) }) }));
  sortie.append(el('div', { class: 'ro-chiffres' },
    carte(r.netAvantImpot, t('outil.carte_net'), r.netAvantImpot * 12),
    carte(r.netApresImpot, p.tauxImpot == null ? t('outil.carte_apres_neutre', { taux: r.tauxImpot.toLocaleString('fr-FR') }) : t('outil.carte_apres'), r.netApresImpot * 12),
    carte(r.cout, t('outil.carte_cout'), r.cout * 12)));
  const lignes = [t('outil.ligne_brut', { montant: euros(r.brutTotal) })];
  if (r.indemnitesCdd) lignes.push(t('outil.ligne_cdd', { montant: euros(r.indemnitesCdd) }));
  if (r.reductionGenerale) lignes.push(t('outil.ligne_reduction', { montant: euros(r.reductionGenerale) }));
  sortie.append(carteResultat('info', t('outil.titre_resultat', { net: euros(r.netAvantImpot), cout: euros(r.cout) }), lignes), encadreSimulation(CONSEILS.salaire));
  const details = el('details', { class: 'ro-details', open: true }, el('summary', { texte: t('outil.voir_detail') }),
    tableau(t('outil.part_salarie'), r.salarie, r.cotisationsSalarie), tableau(t('outil.part_employeur'), r.employeur, r.cotisationsEmployeur));
  sortie.append(details, el('div', { class: 'ro-ligne-boutons' }, boutonCopier(t, () => texteDetail(dernier)),
    el('button', { type: 'button', class: 'ro-bouton2', onclick: () => imprimer(`<h1>${echapHtml(t('outil.titre_impression'))}</h1><pre style="font:14px/1.5 system-ui;white-space:pre-wrap">${echapHtml(texteDetail(dernier))}</pre><p style="font:11px system-ui;color:#555;margin-top:24px">${echapHtml(mentionPied(CONSEILS.salaire))}</p>`, { titre: t('outil.titre_impression') }) }, t('outil.imprimer'))));
}

let minuteur = 0;
const plusTard = () => { clearTimeout(minuteur); minuteur = setTimeout(maj, 250); };
[montant, heures, duree, mobilite, impot].forEach((x) => x.addEventListener('input', plusTard));
[entree, statut, temps, contrat, effectif].forEach((x) => x.groupe.addEventListener('change', maj));
maj();
