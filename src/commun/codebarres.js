// Codes-barres EAN-13, EAN-8, UPC-A et Code 128 (jeu B, et jeu C pour les longues suites de chiffres).
// Écrit pour Ramira d'après les normes publiques (GS1, ISO/IEC 15417). Rend une suite de barres (1 = noir).
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only

const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
const G = L.map((c) => [...c].map((b) => (b === '1' ? '0' : '1')).reverse().join(''));
const R = L.map((c) => [...c].map((b) => (b === '1' ? '0' : '1')).join(''));
const PARITE = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];

// Clé GS1 (modulo 10, poids 3 et 1 depuis la droite).
export function cleGs1(chiffres) {
  let s = 0;
  [...chiffres].reverse().forEach((c, i) => { s += Number(c) * (i % 2 === 0 ? 3 : 1); });
  return String((10 - (s % 10)) % 10);
}

// Complète ou contrôle un numéro EAN/UPC. Renvoie { code, ajoute } ou lève une erreur parlante.
export function preparerGs1(type, saisie) {
  const v = saisie.replace(/[\s-]/g, '');
  const long = { ean13: 13, ean8: 8, upca: 12 }[type];
  if (!/^\d+$/.test(v)) throw Object.assign(new Error('chiffres'), { code: 'chiffres' });
  if (v.length === long - 1) return { code: v + cleGs1(v), ajoute: true };
  if (v.length !== long) throw Object.assign(new Error('longueur'), { code: 'longueur', long });
  if (cleGs1(v.slice(0, -1)) !== v.slice(-1)) throw Object.assign(new Error('cle'), { code: 'cle', attendu: cleGs1(v.slice(0, -1)) });
  return { code: v, ajoute: false };
}

export function barresEan13(code) {
  const p = PARITE[Number(code[0])];
  let b = '101';
  for (let i = 1; i <= 6; i++) b += (p[i - 1] === 'L' ? L : G)[Number(code[i])];
  b += '01010';
  for (let i = 7; i <= 12; i++) b += R[Number(code[i])];
  return b + '101';
}
export function barresEan8(code) {
  let b = '101';
  for (let i = 0; i < 4; i++) b += L[Number(code[i])];
  b += '01010';
  for (let i = 4; i < 8; i++) b += R[Number(code[i])];
  return b + '101';
}
export const barresUpca = (code) => barresEan13('0' + code);

// Code 128 : motifs des 107 symboles (largeurs barre/espace).
const MOTIFS = '212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112'.split(' ');

export function barresCode128(texte) {
  if (!texte.length) throw Object.assign(new Error('vide'), { code: 'vide' });
  for (const ch of texte) { const c = ch.charCodeAt(0); if (c < 32 || c > 126) throw Object.assign(new Error('caractere'), { code: 'caractere', ch }); }
  const valeurs = [];
  // Jeu C si le texte n'est fait que de chiffres en nombre pair (≥ 4) ; sinon jeu B.
  if (/^\d+$/.test(texte) && texte.length >= 4 && texte.length % 2 === 0) {
    valeurs.push(105);
    for (let i = 0; i < texte.length; i += 2) valeurs.push(Number(texte.slice(i, i + 2)));
  } else {
    valeurs.push(104);
    for (const ch of texte) valeurs.push(ch.charCodeAt(0) - 32);
  }
  let somme = valeurs[0];
  for (let i = 1; i < valeurs.length; i++) somme += valeurs[i] * i;
  valeurs.push(somme % 103, 106);
  let b = '';
  for (const v of valeurs) {
    [...MOTIFS[v]].forEach((w, i) => { b += (i % 2 === 0 ? '1' : '0').repeat(Number(w)); });
  }
  return b;
}

export function barres(type, code) {
  if (type === 'ean13') return barresEan13(code);
  if (type === 'ean8') return barresEan8(code);
  if (type === 'upca') return barresUpca(code);
  return barresCode128(code);
}

// SVG : module = largeur d'une barre fine, marge = 10 modules (zone calme), texte lisible sous les barres.
export function versSvg(suite, { module = 2, hauteur = 80, texte = '', couleur = '#000', fond = '#fff' } = {}) {
  const marge = 10 * module;
  const largeur = suite.length * module + 2 * marge;
  const ht = texte ? hauteur + 22 : hauteur;
  let rects = '';
  let i = 0;
  while (i < suite.length) {
    if (suite[i] === '1') {
      let j = i; while (j < suite.length && suite[j] === '1') j++;
      rects += `<rect x="${marge + i * module}" y="${marge / 2}" width="${(j - i) * module}" height="${hauteur}"/>`;
      i = j;
    } else i++;
  }
  const t = texte ? `<text x="${largeur / 2}" y="${marge / 2 + hauteur + 18}" font-family="monospace" font-size="16" text-anchor="middle" fill="${couleur}">${texte.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${largeur}" height="${ht + marge}" viewBox="0 0 ${largeur} ${ht + marge}"><rect width="100%" height="100%" fill="${fond}"/><g fill="${couleur}">${rects}</g>${t}</svg>`;
}
