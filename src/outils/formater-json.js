// Mettre en forme un JSON : indenter, réduire, trier les clés, réparer (jsonrepair, ISC). Erreur expliquée avec ligne et colonne.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, el, puces, caseACocher } from '../commun/commun.js';
import { monterOutilTexte, zoneTexte, sortieCode, boutonCopier, boutonTelecharger } from '../commun/outil-texte.js';
import { carteResultat } from '../commun/outil-saisie.js';

const t = creerT(lireTextes());
const cle = 'formater-json';
const { corps, utilise } = monterOutilTexte(document.querySelector('[data-outil]'), cle);
const entree = zoneTexte(corps, { libelle: t('outil.json'), lignes: 10, placeholder: '{"nom": "Ramira", "outils": [1, 2, 3]}' });
const action = puces(corps, { titre: t('outil.action'), nom: 'action', valeur: '2', choix: [{ valeur: '2', libelle: t('outil.indenter_2') }, { valeur: '4', libelle: t('outil.indenter_4') }, { valeur: 'tab', libelle: t('outil.tabulations') }, { valeur: '0', libelle: t('outil.reduire') }] });
const trier = caseACocher(corps, { libelle: t('outil.trier') });
const boutonReparer = el('button', { type: 'button', class: 'ro-bouton2', hidden: true }, t('outil.reparer'));
const etat = el('div', { 'aria-live': 'polite' });
corps.append(etat, el('div', { class: 'ro-ligne-boutons' }, boutonReparer));
const { zone, boutons } = sortieCode(corps, { libelle: t('outil.resultat'), lignes: 14 });
boutons.append(boutonCopier(t, () => zone.value, 'ro-bouton'), boutonTelecharger(t, t('outil.telecharger'), () => ({ blob: new Blob([zone.value], { type: 'application/json' }), nom: 'donnees.json' }), cle));
boutons.lastElementChild.className = 'ro-bouton2';

const trierCles = (v) => (Array.isArray(v) ? v.map(trierCles) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, trierCles(v[k])])) : v);

// Position d'une erreur JSON.parse → ligne et colonne (les navigateurs donnent « position N » ou « line L column C »).
export function position(message, texte) {
  const lc = /line (\d+) column (\d+)/i.exec(message);
  if (lc) return { ligne: +lc[1], colonne: +lc[2] };
  const p = /position (\d+)/i.exec(message);
  if (!p) return null;
  const avant = texte.slice(0, +p[1]).split('\n');
  return { ligne: avant.length, colonne: avant[avant.length - 1].length + 1 };
}
export function formater(texte, indent, tri) {
  let v = JSON.parse(texte);
  if (tri) v = trierCles(v);
  return JSON.stringify(v, null, indent === 'tab' ? '\t' : Number(indent));
}

function maj() {
  etat.replaceChildren();
  boutonReparer.hidden = true;
  const s = entree.value.trim();
  if (!s) { zone.value = ''; return; }
  utilise();
  try {
    zone.value = formater(s, action.lire(), trier.checked);
    etat.append(carteResultat('ok', t('outil.valide')));
  } catch (e) {
    zone.value = '';
    const p = position(e.message, s);
    etat.append(carteResultat('ko', t('outil.invalide'), [p ? t('outil.position', p) : e.message, t('outil.conseil')]));
    boutonReparer.hidden = false;
  }
}
boutonReparer.addEventListener('click', async () => {
  const { jsonrepair } = await import('jsonrepair');
  try { entree.value = jsonrepair(entree.value); maj(); etat.append(el('p', { class: 'ro-aide', texte: t('outil.repare') })); } catch { etat.append(carteResultat('ko', t('outil.irreparable'))); }
});
entree.addEventListener('input', maj);
trier.addEventListener('change', maj);
action.groupe.addEventListener('change', maj);
