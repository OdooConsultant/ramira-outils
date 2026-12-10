// Vérifier un SIRET ou un SIREN : clé de Luhn (cas particulier de La Poste). Rien n'est envoyé ni consulté en ligne.
// Un numéro juste propose un lien vers la fiche de l'entreprise (API de l'État), ouverte seulement si l'on clique.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, el, vider } from '../commun/commun.js';
import { monterOutilSaisie, carteResultat } from '../commun/outil-saisie.js';
import { sirenValide, siretValide } from '../commun/facture.js';

const textes = lireTextes();
const t = creerT(textes);
// Lien vers la fiche officielle de l'entreprise (outil « Recherche d'entreprise »), seulement si sa page existe dans
// cette langue. Le numéro passe dans le fragment (#) : il ne part pas vers ramira.fr, et rien ne part avant le clic.
const lienFiche = textes.liens?.['recherche-entreprise-siret'];
const LIBELLE_FICHE = { fr: 'Voir la fiche officielle de l’entreprise', en: 'See the official company record' };
const { corps, utilise } = monterOutilSaisie(document.querySelector('[data-outil]'), { cle: 'verifier-siret', t });
const id = 'ro-siret';
const champ = el('input', { id, class: 'ro-champ ro-champ-grand', inputmode: 'numeric', autocomplete: 'off', spellcheck: 'false', placeholder: '732 829 320 00074', maxlength: '40' });
const sortie = el('div', { 'aria-live': 'polite' });
corps.append(el('label', { for: id, class: 'ro-etiquette', texte: t('outil.label') }), champ, sortie);

export function analyser(brut) {
  const lettreO = /[oO]/.test(brut);
  const v = brut.replace(/[oO]/g, '0').replace(/[\s.\-_/]/g, '');
  if (!v) return null;
  if (!/^\d+$/.test(v)) return { etat: 'ko', cle: 'pas_chiffres' };
  if (v.length === 9) return { etat: sirenValide(v) ? 'ok' : 'ko', cle: sirenValide(v) ? 'siren_ok' : 'siren_ko', siren: v, lettreO };
  if (v.length === 14) {
    const ok = siretValide(v);
    return { etat: ok ? 'ok' : 'ko', cle: ok ? 'siret_ok' : 'siret_ko', siren: v.slice(0, 9), nic: v.slice(9), sirenOk: sirenValide(v.slice(0, 9)), poste: v.startsWith('356000000'), lettreO };
  }
  return { etat: 'ko', cle: 'longueur', n: v.length };
}

champ.addEventListener('input', () => {
  vider(sortie);
  const r = analyser(champ.value);
  if (!r) return;
  utilise();
  const lignes = [];
  if (r.siren && r.nic) {
    lignes.push(t('outil.detail_siren', { siren: r.siren.replace(/(\d{3})(?=\d)/g, '$1 ') }), t('outil.detail_nic', { nic: r.nic }));
    if (r.etat === 'ko' && r.sirenOk) lignes.push(t('outil.siren_bon_nic_faux'));
  }
  if (r.poste) lignes.push(t('outil.poste'));
  if (r.lettreO) lignes.push(t('outil.lettre_o'));
  if (r.etat === 'ok') lignes.push(t('outil.limite'));
  else if (r.cle !== 'longueur' && r.cle !== 'pas_chiffres') lignes.push(t('outil.conseil_ko'));
  sortie.append(carteResultat(r.etat, t(`outil.${r.cle}`, { n: r.n }), lignes));
  if (r.etat === 'ok' && lienFiche && LIBELLE_FICHE[textes.langue]) {
    const v = r.nic ? `siret=${r.siren}${r.nic}` : `siren=${r.siren}`;
    sortie.append(el('p', {}, el('a', { class: 'ro-bouton2 petit', href: `${lienFiche}#${v}` }, `${LIBELLE_FICHE[textes.langue]} →`)));
  }
});
