// Calcul HT, TVA, TTC aux taux français (20 %, 10 %, 5,5 %, 2,1 %). Calcul en centimes pour éviter les erreurs d'arrondi.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, el, vider, puces } from '../commun/commun.js';
import { monterOutilSaisie, ligneCopie } from '../commun/outil-saisie.js';

const t = creerT(lireTextes());
const { corps, utilise } = monterOutilSaisie(document.querySelector('[data-outil]'), { cle: 'calcul-tva', t });
const id = 'ro-montant';
const montant = el('input', { id, class: 'ro-champ ro-champ-grand', inputmode: 'decimal', autocomplete: 'off', placeholder: '100,00' });
const sens = puces(corps, { titre: t('outil.montant_est'), nom: 'sens', valeur: 'ht', choix: [{ valeur: 'ht', libelle: t('outil.ht') }, { valeur: 'ttc', libelle: t('outil.ttc') }] });
corps.prepend(el('label', { for: id, class: 'ro-etiquette', texte: t('outil.montant') }), montant);
const taux = puces(corps, { titre: t('outil.taux'), nom: 'taux', valeur: 2000, choix: [
  { valeur: 2000, libelle: '20 %', aide: t('outil.taux_20') }, { valeur: 1000, libelle: '10 %', aide: t('outil.taux_10') },
  { valeur: 550, libelle: '5,5 %', aide: t('outil.taux_55') }, { valeur: 210, libelle: '2,1 %', aide: t('outil.taux_21') }] });
const sortie = el('div', { class: 'ro-tva-sortie', 'aria-live': 'polite' });
corps.append(sortie, el('p', { class: 'ro-aide', texte: t('outil.note_franchise') }));

const euros = (c) => (c / 100).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// taux en centièmes de pour cent (2000 = 20 %). Renvoie des centimes.
export function calculer(centimes, tauxBp, sensSaisie) {
  if (sensSaisie === 'ht') {
    const tva = Math.round((centimes * tauxBp) / 10000);
    return { ht: centimes, tva, ttc: centimes + tva };
  }
  const ht = Math.round((centimes * 10000) / (10000 + tauxBp));
  return { ht, tva: centimes - ht, ttc: centimes };
}

function maj() {
  vider(sortie);
  const v = montant.value.replace(/\s| /g, '').replace(',', '.');
  if (!v) return;
  if (!/^\d+(\.\d*)?$/.test(v)) { sortie.append(el('p', { class: 'ro-erreur-locale', texte: t('outil.montant_faux') })); return; }
  utilise();
  const r = calculer(Math.round(Number(v) * 100), taux.lire(), sens.lire());
  sortie.append(ligneCopie(t, t('outil.ht'), euros(r.ht)), ligneCopie(t, t('outil.tva', { taux: (taux.lire() / 100).toLocaleString('fr-FR') }), euros(r.tva)), ligneCopie(t, t('outil.ttc'), euros(r.ttc)));
}
montant.addEventListener('input', maj);
sens.groupe.addEventListener('change', maj);
taux.groupe.addEventListener('change', maj);
