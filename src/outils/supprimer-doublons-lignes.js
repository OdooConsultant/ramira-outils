// Retirer les lignes en double d'une liste, avec options : casse, espaces, lignes vides, tri.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, el, puces, caseACocher } from '../commun/commun.js';
import { monterOutilTexte, zoneTexte, sortieCode, boutonCopier, boutonTelecharger } from '../commun/outil-texte.js';

const t = creerT(lireTextes());
const langue = document.documentElement.lang || 'fr';
const cle = 'supprimer-doublons-lignes';
const { corps, utilise } = monterOutilTexte(document.querySelector('[data-outil]'), cle);
const entree = zoneTexte(corps, { libelle: t('outil.liste'), lignes: 10, placeholder: t('outil.placeholder') });
const options = el('div', { class: 'ro-cases' });
corps.append(options);
const casse = caseACocher(options, { libelle: t('outil.ignorer_casse'), coche: true });
const espaces = caseACocher(options, { libelle: t('outil.ignorer_espaces'), coche: true });
const vides = caseACocher(options, { libelle: t('outil.retirer_vides'), coche: true });
const tri = puces(corps, { titre: t('outil.ordre'), nom: 'tri', valeur: 'garder', choix: [{ valeur: 'garder', libelle: t('outil.garder') }, { valeur: 'az', libelle: t('outil.az') }, { valeur: 'za', libelle: t('outil.za') }] });
const bilan = el('p', { class: 'ro-etiquette', 'aria-live': 'polite' });
corps.append(bilan);
const { zone, boutons } = sortieCode(corps, { libelle: t('outil.resultat'), lignes: 10 });
boutons.append(boutonCopier(t, () => zone.value, 'ro-bouton'), boutonTelecharger(t, t('outil.telecharger'), () => ({ blob: new Blob([zone.value], { type: 'text/plain;charset=utf-8' }), nom: 'liste-sans-doublons.txt' }), cle));
boutons.lastElementChild.className = 'ro-bouton2';

export function dedoublonner(texte, o, lang = 'fr') {
  const lignes = texte.split(/\r?\n/);
  const vus = new Set();
  const garde = [];
  let doublons = 0, videsRetirees = 0;
  for (const l of lignes) {
    const ligne = o.espaces ? l.trim() : l;
    if (o.vides && !ligne.trim()) { videsRetirees++; continue; }
    const k = o.casse ? ligne.toLocaleLowerCase(lang) : ligne;
    if (vus.has(k)) { doublons++; continue; }
    vus.add(k); garde.push(ligne);
  }
  if (o.tri !== 'garder') {
    const c = new Intl.Collator(lang, { numeric: true, sensitivity: 'base' });
    garde.sort(c.compare);
    if (o.tri === 'za') garde.reverse();
  }
  return { texte: garde.join('\n'), avant: lignes.length, apres: garde.length, doublons, vides: videsRetirees };
}
function maj() {
  if (!entree.value) { zone.value = ''; bilan.textContent = ''; return; }
  utilise();
  const r = dedoublonner(entree.value, { casse: casse.checked, espaces: espaces.checked, vides: vides.checked, tri: tri.lire() }, langue);
  zone.value = r.texte;
  bilan.textContent = t('outil.bilan', { avant: r.avant, apres: r.apres, doublons: r.doublons, vides: r.vides });
}
entree.addEventListener('input', maj);
[casse, espaces, vides].forEach((c) => c.addEventListener('change', maj));
tri.groupe.addEventListener('change', maj);
