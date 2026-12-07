// Mots prononçables pour les phrases de passe : 3 syllabes consonne + voyelle (ex. « bamiro »).
// 18 consonnes × 5 voyelles = 90 syllabes ; 90³ = 729 000 mots possibles, soit 19,5 bits de hasard par mot.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
const C = 'bdfgjklmnprstvzchv'.slice(0, 17).split('').concat(['ch']);
const V = ['a', 'e', 'i', 'o', 'u'];
const S = C.flatMap((c) => V.map((v) => c + v));
export const NB_MOTS = S.length ** 3;
export function mot(i) {
  const a = i % S.length, b = Math.floor(i / S.length) % S.length, c = Math.floor(i / S.length / S.length) % S.length;
  return S[a] + S[b] + S[c];
}
