// Le QR code produit se relit et donne exactement le texte saisi (accents compris).
import test from 'node:test';
import assert from 'node:assert/strict';
import jsQR from 'jsqr';
import { matrice } from '../src/commun/qr.js';
function lire(texte, niveau) {
  const m = matrice(texte, niveau); const k = 6, marge = 4, total = (m.n + marge * 2) * k;
  const px = new Uint8ClampedArray(total * total * 4).fill(255);
  for (let l = 0; l < m.n; l++) for (let c = 0; c < m.n; c++) if (m.sombre(l, c))
    for (let y = 0; y < k; y++) for (let x = 0; x < k; x++) { const i = (((l + marge) * k + y) * total + (c + marge) * k + x) * 4; px[i] = px[i + 1] = px[i + 2] = 0; }
  return jsQR(px, total, total)?.data;
}
for (const [texte, niveau] of [['https://exemple.fr/menu?table=4', 'M'], ['Café crème à 2,50 € — ok', 'H'], ['WIFI:T:WPA;S:Maison;P:motdepasse;;', 'L']]) {
  test(`QR ${niveau} : ${texte}`, () => assert.equal(lire(texte, niveau), texte));
}
