// Lecture et rendu des pages PDF avec pdf.js (Mozilla, Apache-2.0), chargé seulement quand on en a besoin.
// Le « worker » de pdf.js est un fichier à part (lib/pdf.worker.min.mjs), servi depuis le même site.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only

let pdfjs = null;
const racineOutils = () => import.meta.url.replace(/(partage\/)?[^/]*$/, '');

export async function chargerPdfjs() {
  if (!pdfjs) {
    pdfjs = await import('pdfjs-dist');
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('lib/pdf.worker.min.mjs', racineOutils()).href;
  }
  return pdfjs;
}

// Ouvre un PDF (octets). mot de passe facultatif. Lève une erreur « mot_de_passe » si besoin.
export async function ouvrirPdf(octets, motDePasse) {
  const lib = await chargerPdfjs();
  const tache = lib.getDocument({ data: octets, password: motDePasse, isEvalSupported: false, disableFontFace: false });
  try {
    return await tache.promise;
  } catch (e) {
    if (e?.name === 'PasswordException') {
      const err = new Error('mot_de_passe');
      err.code = 'mot_de_passe';
      err.incorrect = e.code === 2;
      throw err;
    }
    throw e;
  }
}

// Dessine une page (numéro à partir de 1) dans un canvas, à l'échelle demandée (1 = 72 ppp).
export async function rendrePage(doc, numero, echelle = 1, fondBlanc = true) {
  const page = await doc.getPage(numero);
  const vue = page.getViewport({ scale: echelle });
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.floor(vue.width));
  c.height = Math.max(1, Math.floor(vue.height));
  const g = c.getContext('2d');
  if (fondBlanc) { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); }
  await page.render({ canvasContext: g, viewport: vue }).promise;
  page.cleanup();
  return c;
}

// Vignette d'une page, largeur fixe en pixels.
export async function vignette(doc, numero, largeur = 160) {
  const page = await doc.getPage(numero);
  const v1 = page.getViewport({ scale: 1 });
  return rendrePage(doc, numero, largeur / v1.width);
}
