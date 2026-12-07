// Vérifier un IBAN : longueur du pays et clé modulo 97 (ISO 13616). L'IBAN n'est envoyé nulle part.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, el, vider } from '../commun/commun.js';
import { monterOutilSaisie, carteResultat, ligneCopie } from '../commun/outil-saisie.js';
import { ibanValide } from '../commun/facture.js';

// Longueurs officielles (registre IBAN SWIFT), pays de la zone SEPA et quelques autres courants.
const LONGUEURS = { AD: 24, AE: 23, AL: 28, AT: 20, AZ: 28, BA: 20, BE: 16, BG: 22, BH: 22, BR: 29, CH: 21, CR: 22, CY: 28, CZ: 24, DE: 22, DK: 18, DO: 28, EE: 20, EG: 29, ES: 24, FI: 18, FO: 18, FR: 27, GB: 22, GE: 22, GI: 23, GL: 18, GR: 27, GT: 28, HR: 21, HU: 28, IE: 22, IL: 23, IQ: 23, IS: 26, IT: 27, JO: 30, KW: 30, KZ: 20, LB: 28, LC: 32, LI: 21, LT: 20, LU: 20, LV: 21, MC: 27, MD: 24, ME: 22, MK: 19, MR: 27, MT: 31, MU: 30, NL: 18, NO: 15, PK: 24, PL: 28, PS: 29, PT: 25, QA: 29, RO: 24, RS: 22, SA: 24, SC: 31, SE: 24, SI: 19, SK: 24, SM: 27, ST: 25, SV: 28, TL: 23, TN: 24, TR: 26, UA: 29, VA: 22, VG: 24, XK: 20 };

const t = creerT(lireTextes());
const { corps, utilise } = monterOutilSaisie(document.querySelector('[data-outil]'), { cle: 'verifier-iban', t });
const id = 'ro-iban';
const champ = el('input', { id, class: 'ro-champ ro-champ-grand', autocomplete: 'off', spellcheck: 'false', placeholder: 'FR76 3000 6000 0112 3456 7890 189', maxlength: '50', autocapitalize: 'characters' });
const sortie = el('div', { 'aria-live': 'polite' });
corps.append(el('label', { for: id, class: 'ro-etiquette', texte: t('outil.label') }), champ, sortie);

champ.addEventListener('input', () => {
  vider(sortie);
  const v = champ.value.replace(/[\s.\-]/g, '').toUpperCase();
  if (!v) return;
  utilise();
  const pays = v.slice(0, 2);
  if (!/^[A-Z]{2}\d{2}/.test(v)) { sortie.append(carteResultat('ko', t('outil.debut'))); return; }
  const attendu = LONGUEURS[pays];
  if (attendu && v.length !== attendu) { sortie.append(carteResultat('ko', t('outil.longueur', { pays, n: attendu, saisi: v.length }))); return; }
  const ok = ibanValide(v);
  const groupes = v.replace(/(.{4})(?=.)/g, '$1 ');
  const lignes = [];
  if (!attendu) lignes.push(t('outil.pays_inconnu', { pays }));
  if (ok && pays === 'FR') lignes.push(t('outil.detail_fr', { banque: v.slice(4, 9), guichet: v.slice(9, 14), compte: v.slice(14, 25), cle: v.slice(25, 27) }));
  lignes.push(t(ok ? 'outil.limite' : 'outil.conseil_ko'));
  sortie.append(carteResultat(ok ? 'ok' : 'ko', t(ok ? 'outil.ok' : 'outil.ko'), lignes));
  if (ok) sortie.append(ligneCopie(t, t('outil.forme_papier'), groupes), ligneCopie(t, t('outil.forme_electronique'), v));
});
