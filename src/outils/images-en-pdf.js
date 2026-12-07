// Images en PDF. Inspiré de l'outil image-to-pdf de BentoPDF (AGPL-3.0) : une image par page, A4 ou taille de l'image.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, monterOutilFichiers, puces, souffle, canvasVersBlob } from '../commun/commun.js';
import { estHeic, heicVersBlob } from '../commun/heic.js';

const t = creerT(lireTextes());
const A4 = [595.28, 841.89];
const LETTRE_US = [612, 792]; // 8,5 × 11 pouces

async function versJpegOuPng(f) {
  if (estHeic(f)) return { type: 'jpg', octets: new Uint8Array(await (await heicVersBlob(f)).arrayBuffer()) };
  if (/jpe?g$/i.test(f.type) || /\.jpe?g$/i.test(f.name)) return { type: 'jpg', octets: new Uint8Array(await f.arrayBuffer()) };
  if (/png$/i.test(f.type)) return { type: 'png', octets: new Uint8Array(await f.arrayBuffer()) };
  const b = await createImageBitmap(f);
  const c = Object.assign(document.createElement('canvas'), { width: b.width, height: b.height });
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(b, 0, 0);
  return { type: 'jpg', octets: new Uint8Array(await (await canvasVersBlob(c, 'image/jpeg', 0.92)).arrayBuffer()) };
}

monterOutilFichiers(document.querySelector('[data-outil]'), {
  cle: 'images-en-pdf', t, accepte: 'image/*,.heic,.heif', multiple: true, reordonnable: true,
  reglages(boite) {
    const format = puces(boite, { titre: t('outil.format_page'), nom: 'format', valeur: 'a4', choix: [
      { valeur: 'a4', libelle: t('outil.format_a4') }, { valeur: 'letter', libelle: t('outil.format_letter') }, { valeur: 'image', libelle: t('outil.format_image') }] });
    return () => ({ format: format.lire() });
  },
  async executer(fichiers, o, progres) {
    const { PDFDocument } = await import('pdf-lib');
    const doc = await PDFDocument.create();
    for (let i = 0; i < fichiers.length; i++) {
      const { type, octets } = await versJpegOuPng(fichiers[i]);
      const image = type === 'png' ? await doc.embedPng(octets) : await doc.embedJpg(octets);
      if (o.format === 'image') {
        const page = doc.addPage([image.width * 0.75, image.height * 0.75]);
        page.drawImage(image, { x: 0, y: 0, width: page.getWidth(), height: page.getHeight() });
      } else {
        const paysage = image.width > image.height;
        const papier = o.format === 'letter' ? LETTRE_US : A4;
        const [pl, ph] = paysage ? [papier[1], papier[0]] : papier;
        const page = doc.addPage([pl, ph]);
        const marge = 28;
        const k = Math.min((pl - 2 * marge) / image.width, (ph - 2 * marge) / image.height, 1);
        const w = image.width * k, h = image.height * k;
        page.drawImage(image, { x: (pl - w) / 2, y: (ph - h) / 2, width: w, height: h });
      }
      progres((i + 1) / (fichiers.length + 1));
      await souffle();
    }
    const octets = await doc.save();
    return { resultats: [{ nom: t('outil.nom_resultat'), blob: new Blob([octets], { type: 'application/pdf' }) }] };
  },
});
