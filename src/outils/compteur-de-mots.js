// Compteur de mots : mots, caractères, phrases, paragraphes, temps de lecture. Découpage Intl.Segmenter (toutes langues, y compris chinois, japonais, thaï).
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, el, vider } from '../commun/commun.js';
import { monterOutilTexte, zoneTexte, champTexte, nombre } from '../commun/outil-texte.js';

const t = creerT(lireTextes());
const langue = document.documentElement.lang || 'fr';
const { corps, utilise } = monterOutilTexte(document.querySelector('[data-outil]'), 'compteur-de-mots');
const texte = zoneTexte(corps, { libelle: t('outil.texte'), lignes: 10, placeholder: t('outil.placeholder') });
texte.setAttribute('spellcheck', 'true');
const limites = el('div', { class: 'ro-reglages ro-deux-colonnes' });
corps.append(limites);
const limiteMots = champTexte(limites, { libelle: t('outil.limite_mots'), type: 'number', attrs: { min: '1', inputmode: 'numeric' } });
const limiteCar = champTexte(limites, { libelle: t('outil.limite_caracteres'), type: 'number', attrs: { min: '1', inputmode: 'numeric' } });
const grille = el('div', { class: 'ro-chiffres', 'aria-live': 'polite' });
const alertes = el('ul', { class: 'ro-alertes' });
corps.append(grille, alertes, el('p', { class: 'ro-aide', texte: t('outil.note') }));

const segMots = 'Segmenter' in Intl ? new Intl.Segmenter(langue, { granularity: 'word' }) : null;
const segPhrases = 'Segmenter' in Intl ? new Intl.Segmenter(langue, { granularity: 'sentence' }) : null;

export function compter(s) {
  const graphemes = [...('Segmenter' in Intl ? new Intl.Segmenter(langue, { granularity: 'grapheme' }).segment(s) : s)].length;
  const sansEspaces = [...s.replace(/\s/g, '')].length;
  let mots = 0;
  if (segMots) { for (const x of segMots.segment(s)) if (x.isWordLike) mots++; } else mots = (s.match(/\S+/g) || []).length;
  let phrases = 0;
  if (segPhrases) { for (const x of segPhrases.segment(s)) if (/\p{L}|\p{N}/u.test(x.segment)) phrases++; } else phrases = (s.match(/[^.!?]+[.!?]*/g) || []).filter((x) => x.trim()).length;
  const paragraphes = s.split(/\n\s*\n/).filter((p) => p.trim()).length;
  return { mots, caracteres: graphemes, sansEspaces, phrases, paragraphes };
}

const duree = (minutes) => {
  if (minutes < 1) return t('outil.secondes', { n: Math.max(1, Math.round(minutes * 60)) });
  const m = Math.round(minutes);
  return m < 60 ? t('outil.minutes', { n: m }) : t('outil.heures', { h: Math.floor(m / 60), m: String(m % 60).padStart(2, '0') });
};

function maj() {
  const s = texte.value;
  if (s) utilise();
  const c = compter(s);
  vider(grille);
  const carte = (valeur, libelle) => grille.append(el('div', { class: 'ro-chiffre' }, el('strong', { texte: valeur }), el('span', { texte: libelle })));
  carte(nombre(c.mots, langue), t('outil.mots', { n: c.mots }));
  carte(nombre(c.caracteres, langue), t('outil.caracteres'));
  carte(nombre(c.sansEspaces, langue), t('outil.sans_espaces'));
  carte(nombre(c.phrases, langue), t('outil.phrases', { n: c.phrases }));
  carte(nombre(c.paragraphes, langue), t('outil.paragraphes', { n: c.paragraphes }));
  carte(c.mots ? duree(c.mots / 230) : '—', t('outil.lecture'));
  carte(c.mots ? duree(c.mots / 150) : '—', t('outil.voix_haute'));
  vider(alertes);
  const lm = Number(limiteMots.value), lc = Number(limiteCar.value);
  if (lm > 0) alertes.append(el('li', { class: c.mots > lm ? 'ro-ko' : 'ro-ok', texte: c.mots > lm ? t('outil.trop_mots', { n: c.mots - lm }) : t('outil.reste_mots', { n: lm - c.mots }) }));
  if (lc > 0) alertes.append(el('li', { class: c.caracteres > lc ? 'ro-ko' : 'ro-ok', texte: c.caracteres > lc ? t('outil.trop_caracteres', { n: c.caracteres - lc }) : t('outil.reste_caracteres', { n: lc - c.caracteres }) }));
}
[texte, limiteMots, limiteCar].forEach((x) => x.addEventListener('input', maj));
maj();
