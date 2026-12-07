// Numéroter les pages d'un PDF (pdf-lib, police Helvetica intégrée). Positions et formats repris de BentoPDF (add-page-numbers), AGPL-3.0.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, monterOutilFichiers, puces, champ, curseur, nomSans } from '../commun/commun.js';

const t = creerT(lireTextes());
monterOutilFichiers(document.querySelector('[data-outil]'), {
  cle: 'numeroter-pages-pdf', t, accepte: '.pdf,application/pdf',
  reglages(boite) {
    const format = puces(boite, { titre: t('outil.format'), nom: 'format', valeur: 'n_sur', choix: [
      { valeur: 'n', libelle: '1' }, { valeur: 'n_sur', libelle: '1 / 12' }, { valeur: 'page', libelle: t('outil.format_page_exemple') }] });
    const position = puces(boite, { titre: t('outil.position'), nom: 'pos', valeur: 'bas-centre', choix: [
      { valeur: 'bas-gauche', libelle: t('outil.bas_gauche') }, { valeur: 'bas-centre', libelle: t('outil.bas_centre') }, { valeur: 'bas-droite', libelle: t('outil.bas_droite') },
      { valeur: 'haut-gauche', libelle: t('outil.haut_gauche') }, { valeur: 'haut-centre', libelle: t('outil.haut_centre') }, { valeur: 'haut-droite', libelle: t('outil.haut_droite') }] });
    const taille = curseur(boite, { libelle: t('outil.taille'), min: 8, max: 20, valeur: 11, format: (v) => `${v} pt` });
    const premiere = champ(boite, { libelle: t('outil.premiere_page'), type: 'number', valeur: '1', attrs: { min: '1' } });
    const depart = champ(boite, { libelle: t('outil.premier_numero'), type: 'number', valeur: '1', attrs: { min: '0' } });
    return () => ({ format: format.lire(), position: position.lire(), taille: Number(taille.value),
      premiere: Math.max(1, parseInt(premiere.value, 10) || 1), depart: Math.max(0, parseInt(depart.value, 10) || 1) });
  },
  async executer([f], o, progres) {
    const { PDFDocument, StandardFonts, rgb, degrees } = await import('pdf-lib');
    const doc = await PDFDocument.load(await f.arrayBuffer(), { updateMetadata: false });
    const police = await doc.embedFont(StandardFonts.Helvetica);
    const pages = doc.getPages();
    const total = pages.length - (o.premiere - 1) + (o.depart - 1);
    // Helvetica ne connaît que les caractères latins : le mot « Page » est remplacé si la langue ne s'écrit pas en latin.
    const motPage = (n) => { const s = t('outil.format_page', { n, total }); return /^[\x20-\xff]*$/.test(s) ? s : `${n} / ${total}`; };
    pages.forEach((p, i) => {
      if (i < o.premiere - 1) return;
      const n = i - (o.premiere - 1) + o.depart;
      const texte = o.format === 'n' ? String(n) : o.format === 'n_sur' ? `${n} / ${total}` : motPage(n);
      ecrire(p, texte, o, police, rgb(0.2, 0.2, 0.2), degrees);
    });
    progres(0.8);
    return { resultats: [{ nom: `${nomSans(f.name)}-numerote.pdf`, blob: new Blob([await doc.save({ useObjectStreams: true })], { type: 'application/pdf' }) }] };
  },
});

// Écrit le numéro dans le repère de la page telle qu'elle s'affiche (pages tournées comprises).
function ecrire(p, texte, o, police, couleur, degrees) {
  const box = p.getCropBox();
  const W = box.width, H = box.height;
  const angle = ((p.getRotation().angle % 360) + 360) % 360;
  const dw = angle % 180 ? H : W, dh = angle % 180 ? W : H;
  const l = police.widthOfTextAtSize(texte, o.taille);
  const marge = 28;
  const [v, h] = o.position.split('-');
  const u = h === 'gauche' ? marge : h === 'droite' ? dw - marge - l : (dw - l) / 2;
  const w = v === 'bas' ? marge * 0.75 : dh - marge * 0.75 - o.taille;
  let x = u, y = w;
  if (angle === 90) { x = W - w; y = u; } else if (angle === 180) { x = W - u; y = H - w; } else if (angle === 270) { x = w; y = H - u; }
  p.drawText(texte, { x: box.x + x, y: box.y + y, size: o.taille, font: police, color: couleur, rotate: degrees(angle) });
}
