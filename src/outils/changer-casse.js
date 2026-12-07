// Majuscules, minuscules, première lettre, sans accents, adresse web (slug). Règles de casse de la langue de la page.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, el, puces } from '../commun/commun.js';
import { monterOutilTexte, zoneTexte, sortieCode, boutonCopier } from '../commun/outil-texte.js';

const t = creerT(lireTextes());
const langue = document.documentElement.lang || 'fr';
const { corps, utilise } = monterOutilTexte(document.querySelector('[data-outil]'), 'changer-casse');
const entree = zoneTexte(corps, { libelle: t('outil.texte'), lignes: 6, placeholder: t('outil.placeholder') });
const choix = puces(corps, { titre: t('outil.transformation'), nom: 'casse', valeur: 'majuscules', choix: [
  { valeur: 'majuscules', libelle: t('outil.majuscules') }, { valeur: 'minuscules', libelle: t('outil.minuscules') },
  { valeur: 'phrase', libelle: t('outil.phrase') }, { valeur: 'mots', libelle: t('outil.mots') },
  { valeur: 'accents', libelle: t('outil.accents') }, { valeur: 'slug', libelle: t('outil.slug') }, { valeur: 'inverse', libelle: t('outil.inverse') }] });
const { zone, boutons } = sortieCode(corps, { libelle: t('outil.resultat'), lignes: 6 });
zone.classList.remove('ro-sortie-code');
boutons.append(boutonCopier(t, () => zone.value, 'ro-bouton'));

export const sansAccents = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/ß/g, 'ss').replace(/[Œœ]/g, (c) => (c === 'Œ' ? 'OE' : 'oe')).replace(/[Ææ]/g, (c) => (c === 'Æ' ? 'AE' : 'ae')).replace(/[Øø]/g, (c) => (c === 'Ø' ? 'O' : 'o')).replace(/[Łł]/g, (c) => (c === 'Ł' ? 'L' : 'l'));
export function transformer(s, mode, lang = 'fr') {
  switch (mode) {
    case 'majuscules': return s.toLocaleUpperCase(lang);
    case 'minuscules': return s.toLocaleLowerCase(lang);
    case 'phrase': return s.toLocaleLowerCase(lang).replace(/(^\s*|[.!?…]\s+|\n\s*)(\p{L})/gu, (m, a, b) => a + b.toLocaleUpperCase(lang));
    case 'mots': return s.toLocaleLowerCase(lang).replace(/(^|[\s\-(«"])(\p{L})/gu, (m, a, b) => a + b.toLocaleUpperCase(lang));
    case 'accents': return sansAccents(s);
    case 'slug': return sansAccents(s).toLowerCase().replace(/['’]/g, '-').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 120);
    case 'inverse': return [...s].map((c) => { const u = c.toLocaleUpperCase(lang); return c === u ? c.toLocaleLowerCase(lang) : u; }).join('');
    default: return s;
  }
}
function maj() {
  zone.value = transformer(entree.value, choix.lire(), langue);
  if (entree.value) utilise();
}
entree.addEventListener('input', maj);
choix.groupe.addEventListener('change', maj);
corps.append(el('p', { class: 'ro-aide', texte: t('outil.note') }));
