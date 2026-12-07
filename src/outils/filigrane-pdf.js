// Filigrane sur un PDF : le texte est dessiné en image (toutes langues), posé en travers de chaque page avec pdf-lib.
// Réglages inspirés de BentoPDF (add-watermark), AGPL-3.0.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, monterOutilFichiers, el, champ, curseur, puces, nomSans, canvasVersBlob } from '../commun/commun.js';
import { texteEnCanvas } from '../commun/repere.js';
import { ouvrirPdf, vignette } from '../commun/pdfjs.js';

const t = creerT(lireTextes());
monterOutilFichiers(document.querySelector('[data-outil]'), {
  cle: 'filigrane-pdf', t, accepte: '.pdf,application/pdf',
  reglages(boite, [f]) {
    const texte = champ(boite, { libelle: t('outil.texte'), valeur: t('outil.texte_defaut'), attrs: { maxlength: '80' } });
    const taille = curseur(boite, { libelle: t('outil.taille'), min: 20, max: 160, valeur: 64, format: (v) => `${v} pt` });
    const couleurId = 'ro-fil-c';
    const couleur = el('input', { type: 'color', id: couleurId, value: '#c62828', class: 'ro-couleur' });
    boite.append(el('label', { for: couleurId, class: 'ro-couleur-bloc' }, couleur, t('outil.couleur')));
    const opacite = curseur(boite, { libelle: t('outil.opacite'), min: 5, max: 100, valeur: 25, format: (v) => `${v} %` });
    const angle = curseur(boite, { libelle: t('outil.angle'), min: -90, max: 90, valeur: 45, format: (v) => `${v}°` });
    const mode = puces(boite, { titre: t('outil.disposition'), nom: 'mode', valeur: 'centre', choix: [
      { valeur: 'centre', libelle: t('outil.une_fois') }, { valeur: 'mosaique', libelle: t('outil.mosaique') }] });
    const apercu = el('div', { class: 'ro-apercu-page' });
    boite.append(el('p', { class: 'ro-etiquette', texte: t('outil.apercu') }), apercu);
    let fond = null;
    const lire = () => ({ texte: texte.value.trim(), taille: Number(taille.value), couleur: couleur.value, opacite: Number(opacite.value) / 100, angle: Number(angle.value), mode: mode.lire() });
    const dessiner = () => {
      if (!fond) return;
      const c = document.createElement('canvas');
      c.width = fond.width; c.height = fond.height;
      const g = c.getContext('2d');
      g.drawImage(fond, 0, 0);
      const o = lire();
      if (o.texte) poser(g, o, fond.width / fond.pageLargeur, c.width, c.height);
      apercu.replaceChildren(c);
    };
    [texte, taille, couleur, opacite, angle].forEach((x) => x.addEventListener('input', dessiner));
    mode.groupe.addEventListener('change', dessiner);
    (async () => {
      const doc = await ouvrirPdf(new Uint8Array(await f.arrayBuffer()));
      const page = await doc.getPage(1);
      fond = await vignette(doc, 1, 420);
      fond.pageLargeur = page.getViewport({ scale: 1 }).width;
      dessiner();
    })().catch(() => { apercu.textContent = t('outil.apercu_impossible'); });
    return () => { const o = lire(); if (!o.texte) throw new Error(t('outil.texte_vide')); return o; };
  },
  async executer([f], o, progres) {
    const { PDFDocument, degrees } = await import('pdf-lib');
    const doc = await PDFDocument.load(await f.arrayBuffer(), { updateMetadata: false });
    // Image du texte à 4 px par point, pour rester nette à l'impression.
    const img = texteEnCanvas(o.texte, { taille: o.taille * 4, couleur: o.couleur });
    const png = await doc.embedPng(await (await canvasVersBlob(img, 'image/png')).arrayBuffer());
    const w = img.width / 4, h = img.height / 4;
    const pages = doc.getPages();
    const th = (o.angle * Math.PI) / 180;
    pages.forEach((p, i) => {
      const box = p.getCropBox();
      const centres = o.mode === 'mosaique' ? grille(box, w, h) : [[box.x + box.width / 2, box.y + box.height / 2]];
      for (const [cx, cy] of centres) {
        // pdf-lib tourne l'image autour de son coin bas-gauche : on recale pour garder le centre.
        const x = cx - ((w / 2) * Math.cos(th) - (h / 2) * Math.sin(th));
        const y = cy - ((w / 2) * Math.sin(th) + (h / 2) * Math.cos(th));
        p.drawImage(png, { x, y, width: w, height: h, rotate: degrees(o.angle), opacity: o.opacite });
      }
      progres((i + 1) / (pages.length + 1));
    });
    return { resultats: [{ nom: `${nomSans(f.name)}-filigrane.pdf`, blob: new Blob([await doc.save({ useObjectStreams: true })], { type: 'application/pdf' }) }] };
  },
});

function grille(box, w, h) {
  const pasX = w * 1.3 + 40, pasY = h * 3 + 60;
  const c = [];
  for (let y = box.y + pasY / 2; y < box.y + box.height + pasY / 2; y += pasY) {
    for (let x = box.x + pasX / 2; x < box.x + box.width + pasX / 2; x += pasX) c.push([x, y]);
  }
  return c;
}

// Aperçu : même calcul que le PDF, sur un canvas (y vers le bas).
function poser(g, o, echelle, L, H) {
  const img = texteEnCanvas(o.texte, { taille: o.taille * echelle * 2, couleur: o.couleur });
  const w = img.width / 2, h = img.height / 2;
  const centres = o.mode === 'mosaique' ? grille({ x: 0, y: 0, width: L, height: H }, w, h) : [[L / 2, H / 2]];
  g.globalAlpha = o.opacite;
  for (const [cx, cy] of centres) {
    g.save(); g.translate(cx, H - cy); g.rotate((-o.angle * Math.PI) / 180); g.drawImage(img, -w / 2, -h / 2, w, h); g.restore();
  }
  g.globalAlpha = 1;
}
