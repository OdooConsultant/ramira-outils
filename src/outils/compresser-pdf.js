// Compresser un PDF : réencode les images (JPEG et images brutes 8 bits) et range les objets en flux.
// Réencodage des images repris de BentoPDF (image-compress), AGPL-3.0. Le texte et les vecteurs ne changent pas.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, monterOutilFichiers, puces, souffle, nomSans } from '../commun/commun.js';
import { compressImageBytes } from '../bentopdf/images.js';

const t = creerT(lireTextes());
const NIVEAUX = {
  leger: { jpegQuality: 0.85, maxDimension: 0 },
  moyen: { jpegQuality: 0.7, maxDimension: 2000 },
  fort: { jpegQuality: 0.5, maxDimension: 1400 },
};

monterOutilFichiers(document.querySelector('[data-outil]'), {
  cle: 'compresser-pdf', t, accepte: '.pdf,application/pdf',
  reglages(boite) {
    const n = puces(boite, { titre: t('outil.niveau'), nom: 'niveau', valeur: 'moyen', choix: ['leger', 'moyen', 'fort'].map((v) => ({ valeur: v, libelle: t(`outil.niveau_${v}`), aide: t(`outil.niveau_${v}_aide`) })) });
    return () => ({ niveau: n.lire() });
  },
  async executer([f], o, progres) {
    const lib = await import('pdf-lib');
    const { PDFDocument, PDFName, PDFRawStream, PDFNumber, PDFArray, decodePDFRawStream } = lib;
    const original = new Uint8Array(await f.arrayBuffer());
    const doc = await PDFDocument.load(original, { updateMetadata: false });
    const ctx = doc.context;
    const reglage = NIVEAUX[o.niveau] || NIVEAUX.moyen;
    const objets = ctx.enumerateIndirectObjects().filter(([, obj]) => obj instanceof PDFRawStream && obj.dict.get(PDFName.of('Subtype')) === PDFName.of('Image'));
    const nom = (d, k) => { const v = d.get(PDFName.of(k)); return v instanceof PDFName ? v.decodeText() : v instanceof PDFArray && v.size() === 1 && v.get(0) instanceof PDFName ? v.get(0).decodeText() : null; };
    const nombre = (d, k) => { const v = d.lookup(PDFName.of(k)); return v instanceof PDFNumber ? v.asNumber() : null; };
    for (let i = 0; i < objets.length; i++) {
      const [ref, flux] = objets[i];
      const d = flux.dict;
      progres(i / (objets.length + 1));
      if (i % 3 === 0) await souffle();
      try {
        const filtre = nom(d, 'Filter');
        const espace = nom(d, 'ColorSpace');
        const l = nombre(d, 'Width'), h = nombre(d, 'Height'), bits = nombre(d, 'BitsPerComponent');
        if (!l || !h || d.get(PDFName.of('Decode')) || d.get(PDFName.of('ImageMask'))) continue;
        let entree = null;
        if (filtre === 'DCTDecode') {
          if (espace === 'DeviceCMYK') continue;
          entree = flux.contents;
        } else if (filtre === 'FlateDecode' && bits === 8 && (espace === 'DeviceRGB' || espace === 'DeviceGray') && !d.get(PDFName.of('DecodeParms'))) {
          const brut = decodePDFRawStream(flux).decode();
          const canaux = espace === 'DeviceRGB' ? 3 : 1;
          if (brut.length < l * h * canaux) continue;
          const rgba = new Uint8ClampedArray(l * h * 4);
          for (let p = 0, q = 0; p < l * h; p++, q += canaux) {
            rgba[p * 4] = brut[q]; rgba[p * 4 + 1] = brut[q + (canaux === 3 ? 1 : 0)]; rgba[p * 4 + 2] = brut[q + (canaux === 3 ? 2 : 0)]; rgba[p * 4 + 3] = 255;
          }
          const c = new OffscreenCanvas(l, h);
          c.getContext('2d').putImageData(new ImageData(rgba, l, h), 0, 0);
          entree = new Uint8Array(await (await c.convertToBlob({ type: 'image/png' })).arrayBuffer());
        } else continue;
        const res = await compressImageBytes(entree, reglage);
        if (!res || res.bytes.length >= flux.contents.length * 0.95) continue;
        const dict = d.clone(ctx);
        dict.set(PDFName.of('Filter'), PDFName.of('DCTDecode'));
        dict.set(PDFName.of('Width'), PDFNumber.of(res.width));
        dict.set(PDFName.of('Height'), PDFNumber.of(res.height));
        dict.set(PDFName.of('BitsPerComponent'), PDFNumber.of(8));
        dict.set(PDFName.of('ColorSpace'), PDFName.of('DeviceRGB'));
        dict.delete(PDFName.of('DecodeParms'));
        dict.set(PDFName.of('Length'), PDFNumber.of(res.bytes.length));
        ctx.assign(ref, PDFRawStream.of(dict, res.bytes));
      } catch { /* image laissée telle quelle */ }
    }
    const octets = await doc.save({ useObjectStreams: true });
    progres(1);
    const garde = octets.length >= original.length;
    const blob = new Blob([garde ? original : octets], { type: 'application/pdf' });
    return { resultats: [{ nom: `${nomSans(f.name)}-compresse.pdf`, blob, avant: original.length, apres: blob.size, note: garde ? t('outil.garde_original') : '' }] };
  },
});
