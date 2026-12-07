// Pages PDF tournées (/Rotate) : passer du repère « page affichée » au repère de la page.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only

// Taille affichée et fonction (u, v) affichés → { x, y, angle } à donner à drawText/drawImage de pdf-lib.
export function repere(page) {
  const box = page.getCropBox();
  const W = box.width, H = box.height;
  const angle = ((page.getRotation().angle % 360) + 360) % 360;
  const dw = angle % 180 ? H : W, dh = angle % 180 ? W : H;
  const point = (u, v) => {
    let x = u, y = v;
    if (angle === 90) { x = W - v; y = u; } else if (angle === 180) { x = W - u; y = H - v; } else if (angle === 270) { x = v; y = H - u; }
    return { x: box.x + x, y: box.y + y, angle };
  };
  return { largeur: dw, hauteur: dh, point, angle };
}

// Texte → image PNG (toutes les écritures du monde, sans police à embarquer).
export function texteEnCanvas(texte, { taille = 48, couleur = '#000', police = 'system-ui, "Segoe UI", "Noto Sans", sans-serif', gras = true } = {}) {
  const c = document.createElement('canvas');
  const g = c.getContext('2d');
  const fonte = `${gras ? '700 ' : ''}${taille}px ${police}`;
  g.font = fonte;
  const lignes = String(texte).split('\n');
  const l = Math.ceil(Math.max(...lignes.map((x) => g.measureText(x).width))) + taille;
  const h = Math.ceil(taille * 1.3 * lignes.length + taille * 0.4);
  c.width = Math.max(1, l); c.height = Math.max(1, h);
  g.font = fonte;
  g.fillStyle = couleur;
  g.textBaseline = 'top';
  g.textAlign = 'center';
  lignes.forEach((x, i) => g.fillText(x, c.width / 2, taille * 0.2 + i * taille * 1.3));
  return c;
}
