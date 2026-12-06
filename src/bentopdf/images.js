// Repris de BentoPDF (https://github.com/alam00000/bentopdf), fichier src/js/utils/image-compress.ts
// Copyright (C) BentoPDF contributors — AGPL-3.0-only.
// Modifications (07/12/2026, Ramira) : JavaScript ; réglages passés en paramètre (qualité, dimension maximale) ;
// createImageBitmap ; renvoie null quand l'image ne peut pas être lue (l'appelant garde l'original).
// SPDX-License-Identifier: AGPL-3.0-only

export async function compressImageBytes(bytes, { jpegQuality, maxDimension }) {
  let bitmap;
  try {
    bitmap = await createImageBitmap(new Blob([bytes]));
  } catch {
    return null;
  }
  let width = bitmap.width;
  let height = bitmap.height;
  if (maxDimension > 0 && (width > maxDimension || height > maxDimension)) {
    const ratio = Math.min(maxDimension / width, maxDimension / height);
    width = Math.max(1, Math.round(width * ratio));
    height = Math.max(1, Math.round(height * ratio));
  }
  const canvas = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(width, height) : Object.assign(document.createElement('canvas'), { width, height });
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close?.();
  const blob = canvas.convertToBlob
    ? await canvas.convertToBlob({ type: 'image/jpeg', quality: jpegQuality })
    : await new Promise((r) => canvas.toBlob(r, 'image/jpeg', jpegQuality));
  if (!blob) return null;
  return { bytes: new Uint8Array(await blob.arrayBuffer()), width, height };
}
