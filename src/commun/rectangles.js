// Éditeur de rectangles sur une image (recadrer, flouter) : tracer, déplacer, agrandir. Coordonnées en fractions de l'image.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { el } from './commun.js';

export function editeurRectangles(zone, bitmap, { unique = false, ratio = 0, t, apercu = null, surChange = () => {} }) {
  const largeurMax = Math.min(900, zone.clientWidth || 640);
  const e = Math.min(1, largeurMax / bitmap.width);
  const c = el('canvas', { class: 'ro-editeur-canvas', width: String(Math.round(bitmap.width * e)), height: String(Math.round(bitmap.height * e)), 'aria-label': t('zone.editeur_aide'), role: 'img' });
  const g = c.getContext('2d');
  const liste = el('ul', { class: 'ro-zones' });
  zone.replaceChildren(c, unique ? '' : liste);
  let rects = unique ? [{ x: 0.1, y: 0.1, w: 0.8, h: 0.8 }] : [];
  let r0 = ratio;
  const POIGNEE = 14;

  function contraindre(r, coin = 'br') {
    r.w = Math.max(0.01, Math.min(1, r.w)); r.h = Math.max(0.01, Math.min(1, r.h));
    if (r0) {
      if (r.w / r.h > r0) r.w = r.h * r0; else r.h = r.w / r0;
      if (r.w > 1) { r.w = 1; r.h = 1 / r0; } if (r.h > 1) { r.h = 1; r.w = r0; }
      if (coin === 'tl') { /* l'ancre reste en bas à droite : géré par l'appelant */ }
    }
    r.x = Math.max(0, Math.min(1 - r.w, r.x)); r.y = Math.max(0, Math.min(1 - r.h, r.y));
    return r;
  }

  function dessiner() {
    g.clearRect(0, 0, c.width, c.height);
    g.drawImage(bitmap, 0, 0, c.width, c.height);
    if (apercu && rects.length) apercu(c, rects);
    if (unique && rects[0]) {
      const r = rects[0];
      g.fillStyle = 'rgba(0,0,0,.5)';
      g.beginPath(); g.rect(0, 0, c.width, c.height); g.rect(r.x * c.width, r.y * c.height, r.w * c.width, r.h * c.height); g.fill('evenodd');
    }
    rects.forEach((r) => {
      const [x, y, w, h] = [r.x * c.width, r.y * c.height, r.w * c.width, r.h * c.height];
      g.lineWidth = 2; g.strokeStyle = '#fff'; g.setLineDash([6, 4]); g.strokeRect(x, y, w, h); g.setLineDash([]);
      g.strokeStyle = '#14532d'; g.strokeRect(x - 1, y - 1, w + 2, h + 2);
      g.fillStyle = '#fff';
      [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].forEach(([a, b]) => { g.fillRect(a - 5, b - 5, 10, 10); g.strokeRect(a - 5, b - 5, 10, 10); });
    });
    if (!unique) {
      liste.replaceChildren(...rects.map((r, i) => el('li', {}, t('zone.zone_n', { n: i + 1 }),
        el('button', { type: 'button', class: 'ro-lien', onclick: () => { rects.splice(i, 1); dessiner(); } }, t('zone.retirer')))));
    }
    surChange(rects[0]);
  }

  const pos = (ev) => { const b = c.getBoundingClientRect(); return [(ev.clientX - b.left) / b.width, (ev.clientY - b.top) / b.height]; };
  let action = null;
  c.addEventListener('pointerdown', (ev) => {
    ev.preventDefault();
    c.setPointerCapture(ev.pointerId);
    const [px, py] = pos(ev);
    const b = c.getBoundingClientRect();
    const tolX = POIGNEE / b.width, tolY = POIGNEE / b.height;
    for (let i = rects.length - 1; i >= 0; i--) {
      const r = rects[i];
      const coins = { tl: [r.x, r.y], tr: [r.x + r.w, r.y], bl: [r.x, r.y + r.h], br: [r.x + r.w, r.y + r.h] };
      for (const [nom, [cx, cy]] of Object.entries(coins)) {
        if (Math.abs(px - cx) < tolX && Math.abs(py - cy) < tolY) { action = { type: 'coin', i, nom, depart: { ...r } }; return; }
      }
      if (px > r.x && px < r.x + r.w && py > r.y && py < r.y + r.h) { action = { type: 'deplacer', i, dx: px - r.x, dy: py - r.y }; return; }
    }
    const neuf = { x: px, y: py, w: 0.001, h: 0.001 };
    if (unique) rects = [neuf]; else rects.push(neuf);
    action = { type: 'tracer', i: rects.length - 1, ox: px, oy: py };
  });
  c.addEventListener('pointermove', (ev) => {
    if (!action) return;
    const [px, py] = pos(ev).map((v) => Math.max(0, Math.min(1, v)));
    const r = rects[action.i];
    if (action.type === 'deplacer') { r.x = px - action.dx; r.y = py - action.dy; contraindre(r); }
    else if (action.type === 'tracer') { r.x = Math.min(px, action.ox); r.y = Math.min(py, action.oy); r.w = Math.abs(px - action.ox); r.h = Math.abs(py - action.oy); if (r0) { const w = r.w, h = r.h; contraindre(r); if (px < action.ox) r.x = action.ox - r.w; if (py < action.oy) r.y = action.oy - r.h; void w; void h; } }
    else {
      const d = action.depart;
      const droite = d.x + d.w, bas = d.y + d.h;
      let x1 = action.nom.includes('l') ? px : d.x, x2 = action.nom.includes('r') ? px : droite;
      let y1 = action.nom.includes('t') ? py : d.y, y2 = action.nom.includes('b') ? py : bas;
      r.x = Math.min(x1, x2); r.y = Math.min(y1, y2); r.w = Math.abs(x2 - x1); r.h = Math.abs(y2 - y1);
      if (r0) { contraindre(r); if (action.nom.includes('l')) r.x = droite - r.w; if (action.nom.includes('t')) r.y = bas - r.h; }
      contraindre(r);
    }
    dessiner();
  });
  const fin = () => {
    if (!action) return;
    const r = rects[action.i];
    if (r && (r.w < 0.01 || r.h < 0.01)) { if (unique) rects = [{ x: 0.1, y: 0.1, w: 0.8, h: 0.8 }]; else rects.splice(action.i, 1); }
    action = null;
    dessiner();
  };
  c.addEventListener('pointerup', fin); c.addEventListener('pointercancel', fin);
  dessiner();
  return {
    rectangles: () => rects.map((r) => ({ ...r })),
    redessiner: dessiner,
    fixerRatio(r) {
      r0 = r || 0;
      if (unique && rects[0]) { const m = rects[0]; const cx = m.x + m.w / 2, cy = m.y + m.h / 2; m.w = 0.8; m.h = 0.8; contraindre(m); m.x = cx - m.w / 2; m.y = cy - m.h / 2; contraindre(m); }
      dessiner();
    },
  };
}
