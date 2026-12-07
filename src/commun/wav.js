// Encodage WAV (PCM 16 bits) d'un AudioBuffer, ou d'un morceau de celui-ci.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only

export function versWav(buffer, debut = 0, fin = buffer.duration, { fondu = 0 } = {}) {
  const taux = buffer.sampleRate, canaux = Math.min(2, buffer.numberOfChannels);
  const i0 = Math.max(0, Math.floor(debut * taux)), i1 = Math.min(buffer.length, Math.ceil(fin * taux));
  const n = Math.max(0, i1 - i0);
  const out = new DataView(new ArrayBuffer(44 + n * canaux * 2));
  const ecrire = (o, s) => [...s].forEach((c, i) => out.setUint8(o + i, c.charCodeAt(0)));
  ecrire(0, 'RIFF'); out.setUint32(4, 36 + n * canaux * 2, true); ecrire(8, 'WAVE'); ecrire(12, 'fmt ');
  out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, canaux, true); out.setUint32(24, taux, true);
  out.setUint32(28, taux * canaux * 2, true); out.setUint16(32, canaux * 2, true); out.setUint16(34, 16, true);
  ecrire(36, 'data'); out.setUint32(40, n * canaux * 2, true);
  const donnees = Array.from({ length: canaux }, (_, c) => buffer.getChannelData(c));
  const nf = Math.floor(fondu * taux);
  let p = 44;
  for (let i = 0; i < n; i++) {
    const g = nf ? Math.min(1, i / nf, (n - 1 - i) / nf) : 1;
    for (let c = 0; c < canaux; c++) {
      const v = Math.max(-1, Math.min(1, donnees[c][i0 + i] * g));
      out.setInt16(p, v < 0 ? v * 0x8000 : v * 0x7fff, true); p += 2;
    }
  }
  return new Blob([out.buffer], { type: 'audio/wav' });
}

export function dessinerOnde(canvas, buffer, debut = 0, fin = buffer.duration) {
  const g = canvas.getContext('2d'), W = canvas.width, H = canvas.height;
  const d = buffer.getChannelData(0), pas = Math.max(1, Math.floor(d.length / W));
  g.clearRect(0, 0, W, H);
  const x0 = (debut / buffer.duration) * W, x1 = (fin / buffer.duration) * W;
  g.fillStyle = '#effaf2'; g.fillRect(x0, 0, x1 - x0, H);
  for (let x = 0; x < W; x++) {
    let min = 1, max = -1;
    for (let i = x * pas; i < (x + 1) * pas && i < d.length; i++) { const v = d[i]; if (v < min) min = v; if (v > max) max = v; }
    g.fillStyle = x >= x0 && x <= x1 ? '#14532d' : '#b6c6bc';
    g.fillRect(x, ((1 + min) * H) / 2, 1, Math.max(1, ((max - min) * H) / 2));
  }
}
