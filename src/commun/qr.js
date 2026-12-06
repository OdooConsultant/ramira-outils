// QR codes : matrice (qrcode-generator, MIT), rendu en canvas (PNG) et en SVG. Aucun serveur, aucune mention ajoutée.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import qrcode from 'qrcode-generator';

qrcode.stringToBytes = (s) => Array.from(new TextEncoder().encode(s));

export function matrice(texte, niveau = 'M') {
  const qr = qrcode(0, niveau);
  qr.addData(texte, 'Byte');
  qr.make();
  const n = qr.getModuleCount();
  return { n, sombre: (l, c) => qr.isDark(l, c) };
}

export function versCanvas(m, { taille = 512, couleur = '#000000', fond = '#ffffff', marge = 4 } = {}) {
  const total = m.n + marge * 2;
  const k = Math.max(1, Math.floor(taille / total));
  const c = document.createElement('canvas');
  c.width = c.height = k * total;
  const g = c.getContext('2d');
  g.fillStyle = fond; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = couleur;
  for (let l = 0; l < m.n; l++) for (let col = 0; col < m.n; col++) if (m.sombre(l, col)) g.fillRect((col + marge) * k, (l + marge) * k, k, k);
  return c;
}

export function versSvg(m, { couleur = '#000000', fond = '#ffffff', marge = 4 } = {}) {
  const total = m.n + marge * 2;
  let d = '';
  for (let l = 0; l < m.n; l++) for (let c = 0; c < m.n; c++) if (m.sombre(l, c)) d += `M${c + marge} ${l + marge}h1v1h-1z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="${fond}"/><path fill="${couleur}" d="${d}"/></svg>`;
}
