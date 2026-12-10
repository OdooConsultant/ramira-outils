// Numéro de TVA intracommunautaire français : clé = (12 + 3 × (SIREN mod 97)) mod 97. Contrôle aussi un numéro donné.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, el, vider } from '../commun/commun.js';
import { monterOutilSaisie, carteResultat, ligneCopie } from '../commun/outil-saisie.js';
import { sirenValide, tvaFrValide } from '../commun/facture.js';

const t = creerT(lireTextes());
const { corps, utilise } = monterOutilSaisie(document.querySelector('[data-outil]'), { cle: 'numero-tva-intracommunautaire', t });
const id = 'ro-tva';
const champ = el('input', { id, class: 'ro-champ ro-champ-grand', autocomplete: 'off', spellcheck: 'false', placeholder: '732 829 320', maxlength: '40', autocapitalize: 'characters' });
const sortie = el('div', { 'aria-live': 'polite' });
corps.append(el('label', { for: id, class: 'ro-etiquette', texte: t('outil.label') }), champ, el('p', { class: 'ro-aide', texte: t('outil.aide') }), sortie);

export const cleTva = (siren) => String((12 + 3 * (Number(siren) % 97)) % 97).padStart(2, '0');

champ.addEventListener('input', () => {
  vider(sortie);
  const v = champ.value.replace(/[\s.\-_/]/g, '').toUpperCase();
  if (!v) return;
  utilise();
  if (/^FR/.test(v)) {
    const r = tvaFrValide(v);
    if (r === null) { sortie.append(carteResultat('ko', t('outil.forme_fr'))); return; }
    const siren = v.slice(4);
    const lignes = [t('outil.siren_inclus', { siren })];
    if (!/^\d{2}$/.test(v.slice(2, 4))) { sortie.append(carteResultat('info', t('outil.cle_lettres'), lignes)); return; }
    if (!sirenValide(siren)) lignes.push(t('outil.siren_ko'));
    sortie.append(carteResultat(r ? 'ok' : 'ko', t(r ? 'outil.numero_ok' : 'outil.numero_ko'), lignes));
    if (!r && sirenValide(siren)) sortie.append(ligneCopie(t, t('outil.numero_attendu'), `FR${cleTva(siren)}${siren}`));
    return;
  }
  if (!/^\d+$/.test(v)) { sortie.append(carteResultat('ko', t('outil.pas_chiffres'))); return; }
  let siren = v;
  const lignes = [];
  if (v.length === 14) { siren = v.slice(0, 9); lignes.push(t('outil.siret_colle')); }
  if (siren.length !== 9) { sortie.append(carteResultat('ko', t('outil.longueur', { n: v.length }))); return; }
  if (!sirenValide(siren)) { sortie.append(carteResultat('ko', t('outil.siren_ko'), [t('outil.siren_ko_aide')])); return; }
  const numero = `FR${cleTva(siren)}${siren}`;
  sortie.append(carteResultat('ok', t('outil.calcule'), [...lignes, t('outil.limite')]),
    ligneCopie(t, t('outil.sans_espaces'), numero),
    ligneCopie(t, t('outil.avec_espaces'), `FR ${cleTva(siren)} ${siren.replace(/(\d{3})(?=\d)/g, '$1 ')}`));
});

// Lien venu de la fiche d'entreprise (#siren=…) : le numéro est repris tel quel, le calcul reste sur l'appareil.
const venu = /^#siren=(\d{9})$/.exec(location.hash);
if (venu) { champ.value = venu[1]; champ.dispatchEvent(new Event('input')); }
