// Comparer deux textes : différences surlignées mot par mot (jsdiff, BSD-3-Clause), ou ligne par ligne.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, el, vider, puces } from '../commun/commun.js';
import { monterOutilTexte, zoneTexte } from '../commun/outil-texte.js';

const t = creerT(lireTextes());
const { corps, utilise } = monterOutilTexte(document.querySelector('[data-outil]'), 'comparer-textes');
const deux = el('div', { class: 'ro-deux-colonnes' });
corps.append(deux);
const a = zoneTexte(deux, { libelle: t('outil.original'), lignes: 10 });
const b = zoneTexte(deux, { libelle: t('outil.modifie'), lignes: 10 });
const mode = puces(corps, { titre: t('outil.niveau'), nom: 'mode', valeur: 'mots', choix: [{ valeur: 'mots', libelle: t('outil.mots') }, { valeur: 'lignes', libelle: t('outil.lignes') }, { valeur: 'caracteres', libelle: t('outil.caracteres') }] });
const bouton = el('button', { type: 'button', class: 'ro-bouton' }, t('outil.bouton'));
corps.append(el('div', { class: 'ro-ligne-boutons' }, bouton));
const bilan = el('p', { class: 'ro-etiquette', 'aria-live': 'polite' });
const rendu = el('div', { class: 'ro-diff', tabindex: '0', 'aria-label': t('outil.resultat') });
corps.append(bilan, rendu, el('p', { class: 'ro-aide', texte: t('outil.note') }));

async function comparer() {
  vider(rendu);
  if (!a.value && !b.value) return;
  utilise();
  const { diffWordsWithSpace, diffLines, diffChars } = await import('diff');
  const f = { mots: diffWordsWithSpace, lignes: diffLines, caracteres: diffChars }[mode.lire()];
  const parts = f(a.value, b.value);
  let ajouts = 0, retraits = 0;
  for (const p of parts) {
    if (p.added) { ajouts++; rendu.append(el('ins', { texte: p.value })); } else if (p.removed) { retraits++; rendu.append(el('del', { texte: p.value })); } else rendu.append(document.createTextNode(p.value));
  }
  bilan.textContent = ajouts || retraits ? t('outil.bilan', { ajouts, retraits }) : t('outil.identiques');
}
bouton.addEventListener('click', comparer);
mode.groupe.addEventListener('change', () => { if (rendu.childNodes.length) comparer(); });
