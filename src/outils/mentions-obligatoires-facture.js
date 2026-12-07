// Mentions obligatoires d'une facture (France) : liste à cocher selon le statut et le cas. Rien n'est envoyé ni gardé.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, el, vider, puces, caseACocher } from '../commun/commun.js';
import { monterOutilTexte } from '../commun/outil-texte.js';

const t = creerT(lireTextes());
const { corps, utilise } = monterOutilTexte(document.querySelector('[data-outil]'), 'mentions-obligatoires-facture');

const statut = puces(corps, { titre: t('outil.statut'), nom: 'statut', valeur: 'societe', choix: [
  { valeur: 'societe', libelle: t('outil.societe') }, { valeur: 'ei', libelle: t('outil.ei') }, { valeur: 'micro', libelle: t('outil.micro') }] });
const tva = puces(corps, { titre: t('outil.tva'), nom: 'tva', valeur: 'oui', choix: [{ valeur: 'oui', libelle: t('outil.tva_oui') }, { valeur: 'franchise', libelle: t('outil.tva_franchise') }] });
const client = puces(corps, { titre: t('outil.client'), nom: 'client', valeur: 'pro', choix: [{ valeur: 'pro', libelle: t('outil.client_pro') }, { valeur: 'particulier', libelle: t('outil.client_particulier') }] });
const cas = el('fieldset', { class: 'ro-cases' }, el('legend', { class: 'ro-etiquette', texte: t('outil.cas') }));
corps.append(cas);
const biens = caseACocher(cas, { libelle: t('outil.cas_biens') });
const batiment = caseACocher(cas, { libelle: t('outil.cas_batiment') });
const autoliq = caseACocher(cas, { libelle: t('outil.cas_autoliquidation') });
const ue = caseACocher(cas, { libelle: t('outil.cas_ue') });
const acompte = caseACocher(cas, { libelle: t('outil.cas_acompte') });
const debits = caseACocher(cas, { libelle: t('outil.cas_debits') });
const compte = el('p', { class: 'ro-etiquette', 'aria-live': 'polite' });
const liste = el('div', { class: 'ro-checklist' });
corps.append(compte, liste, el('div', { class: 'ro-ligne-boutons' }, el('button', { type: 'button', class: 'ro-bouton2', onclick: () => window.print() }, t('outil.imprimer'))), el('p', { class: 'ro-aide', texte: t('outil.note') }));

// Chaque mention : clé de texte, et condition d'affichage.
export function mentions(o) {
  const m = [
    ['base', ['date', 'numero', 'vendeur', 'siren', 'client_nom', 'date_vente', 'designation', 'quantite_prix', 'reductions', 'totaux', 'echeance']],
  ];
  const s = [];
  if (o.statut === 'societe') s.push('forme_capital', 'rcs');
  if (o.statut === 'ei' || o.statut === 'micro') s.push('mention_ei');
  if (o.statut === 'micro' || o.statut === 'ei') s.push('rcs_rm');
  if (s.length) m.push(['statut', s]);
  const v = [];
  if (o.tva === 'franchise') v.push('franchise_293b');
  else { v.push('tva_taux', 'tva_numero'); if (o.client === 'pro') v.push('tva_numero_client'); }
  if (o.autoliq && o.tva !== 'franchise') v.push('autoliquidation');
  if (o.ue && o.client === 'pro') v.push('ue_numero', 'ue_mention');
  if (o.debits && o.tva !== 'franchise') v.push('debits');
  m.push(['tva', v]);
  const p = [];
  if (o.client === 'pro') p.push('penalites', 'indemnite_40', 'escompte');
  if (o.acompte) p.push('acompte');
  m.push(['paiement', p]);
  const c = [];
  if (o.batiment) c.push('assurance');
  if (o.biens) c.push('garantie');
  if (o.client === 'particulier' && o.batiment) c.push('devis');
  if (c.length) m.push(['metier', c]);
  const e = ['siren_client', 'adresse_livraison', 'nature', 'option_debits'];
  if (o.client === 'pro') m.push(['electronique', e]);
  return m.filter(([, l]) => l.length);
}

let coches = new Set();
function maj() {
  const o = { statut: statut.lire(), tva: tva.lire(), client: client.lire(), biens: biens.checked, batiment: batiment.checked, autoliq: autoliq.checked, ue: ue.checked, acompte: acompte.checked, debits: debits.checked };
  vider(liste);
  let total = 0;
  for (const [groupe, items] of mentions(o)) {
    const ul = el('ul', { class: 'ro-coches' });
    for (const k of items) {
      total++;
      const id = `ro-m-${k}`;
      const c = el('input', { type: 'checkbox', id, class: 'ro-case' });
      c.checked = coches.has(k);
      c.addEventListener('change', () => { utilise(); c.checked ? coches.add(k) : coches.delete(k); compter(); });
      ul.append(el('li', {}, c, el('label', { for: id }, el('strong', { texte: t(`outil.m_${k}`) }), el('span', { class: 'ro-aide', texte: t(`outil.a_${k}`) }))));
    }
    liste.append(el('h3', { class: 'ro-sous-titre', texte: t(`outil.g_${groupe}`) }), ul);
  }
  liste.dataset.total = String(total);
  compter();
}
function compter() {
  const total = Number(liste.dataset.total);
  const n = liste.querySelectorAll('input:checked').length;
  compte.textContent = t('outil.compte', { n, total });
}
[statut, tva, client].forEach((p) => p.groupe.addEventListener('change', maj));
[biens, batiment, autoliq, ue, acompte, debits].forEach((c) => c.addEventListener('change', maj));
maj();
