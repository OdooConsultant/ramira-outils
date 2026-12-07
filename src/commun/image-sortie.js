// Lecture d'une image (HEIC compris) et enregistrement dans un format choisi.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { canvasVersBlob, nomSans } from './commun.js';
import { estHeic, heicVersBlob } from './heic.js';

export async function bitmapDe(f) {
  const source = estHeic(f) ? await heicVersBlob(f, 'image/png') : f;
  return createImageBitmap(source, { imageOrientation: 'from-image' });
}

export function extensionDe(f) {
  if (/png/.test(f.type) || /\.png$/i.test(f.name)) return 'png';
  if (/webp/.test(f.type) || /\.webp$/i.test(f.name)) return 'webp';
  return 'jpg';
}

// format : 'jpg' | 'png' | 'webp' | 'meme'. Fond blanc pour le JPG (pas de transparence).
export async function enregistrer(canvas, f, format, qualite = 0.9, suffixe = '') {
  const ext = format === 'meme' ? extensionDe(f) : format;
  if (ext === 'jpg') {
    const c = Object.assign(document.createElement('canvas'), { width: canvas.width, height: canvas.height });
    const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(canvas, 0, 0);
    canvas = c;
  }
  const type = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }[ext];
  const blob = await canvasVersBlob(canvas, type, qualite);
  return { nom: `${nomSans(f.name)}${suffixe}.${ext}`, blob };
}
