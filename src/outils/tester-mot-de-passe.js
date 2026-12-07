// Tester un mot de passe : estimation de la solidité dans le navigateur. Le mot de passe n'est ni envoyé ni mesuré.
// Estimation simple et prudente : longueur × variété, moins les mots de passe connus, suites, répétitions, dates et mots courants.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, el, vider } from '../commun/commun.js';
import { monterOutilTexte } from '../commun/outil-texte.js';
import { carteResultat } from '../commun/outil-saisie.js';

const textes = lireTextes();
const t = creerT(textes);
const { corps, utilise } = monterOutilTexte(document.querySelector('[data-outil]'), 'tester-mot-de-passe');
const idc = 'ro-mdp';
const champ = el('input', { id: idc, type: 'password', class: 'ro-champ ro-champ-grand', autocomplete: 'off', spellcheck: 'false', autocapitalize: 'off' });
const voir = el('button', { type: 'button', class: 'ro-bouton2 petit', 'aria-pressed': 'false' }, t('outil.afficher'));
voir.addEventListener('click', () => { const v = champ.type === 'password'; champ.type = v ? 'text' : 'password'; voir.setAttribute('aria-pressed', String(v)); voir.textContent = t(v ? 'outil.masquer' : 'outil.afficher'); });
corps.append(el('label', { for: idc, class: 'ro-etiquette', texte: t('outil.label') }), el('div', { class: 'ro-ligne-champ' }, champ, voir));
const sortie = el('div', { 'aria-live': 'polite' });
corps.append(sortie, el('p', { class: 'ro-aide', texte: t('outil.note') }));

// Mots de passe parmi les plus utilisés (listes publiques de fuites), et mots courants.
const CONNUS = new Set(('123456 123456789 12345678 password azerty 12345 qwerty 1234567 111111 123123 abc123 1234567890 000000 iloveyou 1234 '
  + 'password1 motdepasse soleil marseille doudou loulou chouchou bonjour nicolas camille julien qwerty123 azertyuiop 654321 666666 '
  + '121212 123321 dragon monkey football baseball letmein master sunshine princess welcome admin admin123 root passw0rd p@ssw0rd '
  + 'shadow superman michael charlie jordan liverpool chelsea arsenal barcelona juventus naruto pokemon starwars matrix hello '
  + 'freedom whatever trustno1 qazwsx 1q2w3e4r 1q2w3e 1qaz2wsx zaq12wsx 112233 159753 147258369 987654321 motdepasse1 '
  + 'jetaime chocolat coucou papa maman doudou1 azerty123 azerty1 bienvenue france paris lyon toulouse nantes niort').split(/\s+/));
const MOTS = ('pass mot passe secret amour love admin user test bonjour salut chat chien soleil lune maison famille enfant bebe '
  + 'princesse prince dragon football foot sport musique guitare piano jesus dieu angel ange coeur heart summer winter hiver ete '
  + 'printemps automne noel paques money argent banque orange free google apple samsung facebook').split(' ');
const CLAVIER = ['azertyuiop', 'qsdfghjklm', 'wxcvbn', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm', '1234567890', 'abcdefghijklmnopqrstuvwxyz'];

export function evaluer(m) {
  const raisons = [];
  const bas = m.toLowerCase();
  const desLeet = bas.replace(/[@4]/g, 'a').replace(/3/g, 'e').replace(/[1!|]/g, 'i').replace(/0/g, 'o').replace(/[$5]/g, 's').replace(/7/g, 't');
  let pool = 0;
  if (/[a-z]/.test(m)) pool += 26;
  if (/[A-Z]/.test(m)) pool += 26;
  if (/\d/.test(m)) pool += 10;
  if (/[^a-zA-Z0-9]/.test(m)) pool += 33;
  if (/[^\x00-\x7f]/.test(m)) pool += 40;
  const longueur = [...m].length;
  let bits = longueur * Math.log2(Math.max(pool, 1));
  if (CONNUS.has(bas) || CONNUS.has(desLeet) || CONNUS.has(bas.replace(/\d+$/, ''))) { bits = Math.min(bits, 10); raisons.push('connu'); }
  // Suites de clavier ou d'alphabet (4 caractères ou plus), dans un sens ou dans l'autre.
  let suite = 0;
  for (const ligne of CLAVIER) for (const l of [ligne, [...ligne].reverse().join('')]) for (let k = l.length; k >= 4; k--) for (let i = 0; i + k <= l.length; i++) if (bas.includes(l.slice(i, i + k))) suite = Math.max(suite, k);
  if (suite) { bits -= suite * Math.log2(Math.max(pool, 1)) * 0.8; raisons.push('suite'); }
  const rep = (m.match(/(.)\1{2,}/g) || []).reduce((s, x) => s + x.length - 1, 0) + (/(.{2,})\1/.test(m) ? 3 : 0);
  if (rep) { bits -= rep * Math.log2(Math.max(pool, 1)) * 0.8; raisons.push('repetition'); }
  if (/(19[4-9]\d|20[0-4]\d)/.test(m) || /\b\d{2}[/.-]?\d{2}[/.-]?(\d{2}|\d{4})\b/.test(m)) { bits -= 8; raisons.push('date'); }
  const mot = MOTS.find((w) => desLeet.includes(w)) || [...CONNUS].find((w) => w.length >= 5 && /^[a-z]+$/.test(w) && desLeet.includes(w));
  if (mot) { bits -= mot.length * Math.log2(Math.max(pool, 1)) * 0.6; raisons.push('mot'); }
  // Mot + chiffres + signe : le premier modèle essayé par les logiciels d'attaque (dictionnaire × années × signes ≈ 2^32 essais).
  if (/^[A-Za-z][a-z]+\d{1,4}[!?.*@#$]?$/.test(m)) { bits = Math.min(bits, 32); raisons.push('modele'); }
  if (longueur < 12) raisons.push('court');
  if (pool <= 26 && longueur < 16) raisons.push('peu_varie');
  bits = Math.max(0, Math.round(bits));
  // Attaque hors ligne rapide : 10 milliards d'essais par seconde ; moyenne = la moitié de l'espace.
  const secondes = 2 ** bits / 2 / 1e10;
  const niveau = bits < 28 ? 0 : bits < 45 ? 1 : bits < 65 ? 2 : bits < 90 ? 3 : 4;
  return { bits, secondes, niveau, raisons, longueur, pool };
}

function duree(s) {
  if (s < 1) return t('outil.instant');
  const u = [['siecles', 3.15576e9], ['ans', 3.15576e7], ['jours', 86400], ['heures', 3600], ['minutes', 60], ['secondes', 1]];
  for (const [k, v] of u) if (s >= v) { const n = Math.floor(s / v); return n > 1e6 ? t('outil.siecles_inf') : t(`outil.d_${k}`, { n: n.toLocaleString(document.documentElement.lang || 'fr') }); }
  return t('outil.instant');
}

function maj() {
  vider(sortie);
  const m = champ.value;
  if (!m) return;
  utilise();
  const r = evaluer(m);
  const etat = r.niveau <= 1 ? 'ko' : r.niveau === 2 ? 'info' : 'ok';
  const jauge = el('div', { class: `ro-jauge ro-jauge-${r.niveau}`, role: 'img', 'aria-label': t(`outil.niveau_${r.niveau}`) }, ...[0, 1, 2, 3, 4].map((i) => el('span', { class: i <= r.niveau ? 'plein' : '' })));
  const lignes = [jauge, t('outil.temps', { duree: duree(r.secondes) }), t('outil.details', { n: r.longueur, bits: r.bits })];
  const liste = el('ul', { class: 'ro-alertes' }, ...r.raisons.map((x) => el('li', { texte: t(`outil.raison_${x}`) })));
  sortie.append(carteResultat(etat, t(`outil.niveau_${r.niveau}`), lignes));
  if (r.raisons.length) sortie.append(liste);
  const lien = textes.liens?.['generateur-mot-de-passe'];
  if (r.niveau <= 2 && lien) sortie.append(el('p', {}, el('a', { href: lien, class: 'ro-lien' }, t('outil.creer'))));
}
champ.addEventListener('input', maj);
