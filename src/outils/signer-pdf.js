// Signer un PDF : signature dessinée, importée ou tapée, posée à la main sur la page choisie.
// C'est une signature « image » (comme une signature scannée), pas une signature électronique certifiée.
// Idée reprise de BentoPDF (sign-pdf), AGPL-3.0 ; code écrit pour Ramira.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, monterOutilFichiers, el, champ, curseur, puces, nomSans, canvasVersBlob, lireImage } from '../commun/commun.js';
import { ouvrirPdf, vignette } from '../commun/pdfjs.js';
import { repere, texteEnCanvas } from '../commun/repere.js';

const t = creerT(lireTextes());

function padSignature(conteneur) {
  const c = el('canvas', { class: 'ro-pad', width: '600', height: '220', 'aria-label': t('outil.zone_dessin') });
  const g = c.getContext('2d');
  g.lineWidth = 3.2; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#0d2a6b';
  let trace = false, vide = true, dernier = null;
  const pos = (e) => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * (c.width / r.width), (e.clientY - r.top) * (c.height / r.height)]; };
  c.addEventListener('pointerdown', (e) => { trace = true; vide = false; dernier = pos(e); c.setPointerCapture(e.pointerId); c.dispatchEvent(new Event('change')); });
  c.addEventListener('pointermove', (e) => {
    if (!trace) return;
    const p = pos(e);
    g.beginPath(); g.moveTo(...dernier); g.lineTo(...p); g.stroke();
    dernier = p;
  });
  const fin = () => { if (trace) { trace = false; c.dispatchEvent(new Event('change')); } };
  c.addEventListener('pointerup', fin); c.addEventListener('pointercancel', fin);
  const effacer = el('button', { type: 'button', class: 'ro-lien', onclick: () => { g.clearRect(0, 0, c.width, c.height); vide = true; c.dispatchEvent(new Event('change')); } }, t('outil.effacer'));
  conteneur.append(c, effacer);
  return { canvas: c, estVide: () => vide };
}

// Recadre un canvas sur son contenu non transparent.
function rogner(src) {
  const g = src.getContext('2d');
  const { data, width, height } = g.getImageData(0, 0, src.width, src.height);
  let x0 = width, y0 = height, x1 = -1, y1 = -1;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    if (data[(y * width + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  if (x1 < 0) return null;
  const m = 6;
  x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m); x1 = Math.min(width - 1, x1 + m); y1 = Math.min(height - 1, y1 + m);
  const c = Object.assign(document.createElement('canvas'), { width: x1 - x0 + 1, height: y1 - y0 + 1 });
  c.getContext('2d').drawImage(src, x0, y0, c.width, c.height, 0, 0, c.width, c.height);
  return c;
}

monterOutilFichiers(document.querySelector('[data-outil]'), {
  cle: 'signer-pdf', t, accepte: '.pdf,application/pdf',
  reglages(boite, [f]) {
    const mode = puces(boite, { titre: t('outil.signature'), nom: 'mode', valeur: 'dessin', choix: [
      { valeur: 'dessin', libelle: t('outil.dessiner') }, { valeur: 'image', libelle: t('outil.importer') }, { valeur: 'texte', libelle: t('outil.taper') }] });
    const zoneDessin = el('div', { class: 'ro-pad-bloc' });
    const pad = padSignature(zoneDessin);
    const zoneImage = el('div', { class: 'ro-champ-bloc' });
    const entreeImage = el('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp', class: 'ro-champ' });
    zoneImage.append(el('label', { class: 'ro-etiquette', texte: t('outil.image_label') }), entreeImage, el('p', { class: 'ro-aide', texte: t('outil.image_aide') }));
    const zoneTexte = el('div');
    const nom = champ(zoneTexte, { libelle: t('outil.nom_signature'), valeur: '', attrs: { maxlength: '60' } });
    boite.append(zoneDessin, zoneImage, zoneTexte);
    const mention = champ(boite, { libelle: t('outil.mention'), valeur: '', attrs: { maxlength: '120', placeholder: t('outil.mention_exemple', { date: new Date().toLocaleDateString(document.documentElement.lang || 'fr') }) } });
    const largeur = curseur(boite, { libelle: t('outil.taille'), min: 10, max: 60, valeur: 28, format: (v) => `${v} %` });
    const numero = champ(boite, { libelle: t('outil.page'), type: 'number', valeur: '1', attrs: { min: '1' } });
    const cadre = el('div', { class: 'ro-apercu-page ro-signature-cadre' });
    const tampon = el('div', { class: 'ro-tampon', tabindex: '0', 'aria-label': t('outil.deplacer') });
    boite.append(el('p', { class: 'ro-etiquette', texte: t('outil.placer') }), el('p', { class: 'ro-aide', texte: t('outil.placer_aide') }), cadre);

    let imageImportee = null, doc = null, pos = { x: 0.6, y: 0.8 }, total = 1;
    const majMode = () => { const m = mode.lire(); zoneDessin.hidden = m !== 'dessin'; zoneImage.hidden = m !== 'image'; zoneTexte.hidden = m !== 'texte'; composer(); };
    mode.groupe.addEventListener('change', majMode);
    entreeImage.addEventListener('change', async () => {
      const fi = entreeImage.files[0];
      imageImportee = fi ? await lireImage(fi) : null;
      composer();
    });

    // Image finale = signature + mention dessous.
    let compose = null;
    function composer() {
      let sig = null;
      const m = mode.lire();
      if (m === 'dessin' && !pad.estVide()) sig = rogner(pad.canvas);
      if (m === 'image' && imageImportee) {
        sig = Object.assign(document.createElement('canvas'), { width: imageImportee.naturalWidth || imageImportee.width, height: imageImportee.naturalHeight || imageImportee.height });
        sig.getContext('2d').drawImage(imageImportee, 0, 0);
      }
      if (m === 'texte' && nom.value.trim()) sig = rogner(texteEnCanvas(nom.value.trim(), { taille: 90, couleur: '#0d2a6b', police: '"Segoe Script", "Brush Script MT", "Lucida Handwriting", cursive', gras: false }));
      const txt = mention.value.trim();
      if (!sig && !txt) { compose = null; placer(); return; }
      const lig = txt ? rogner(texteEnCanvas(txt, { taille: 34, couleur: '#222', gras: false })) : null;
      const L = Math.max(sig ? sig.width : 0, lig ? lig.width * (sig ? Math.min(1, sig.width / lig.width * 1.4) : 1) : 0);
      const ech = lig && sig ? Math.min(1, (sig.width * 1.4) / lig.width) : 1;
      const hl = lig ? lig.height * ech : 0;
      const c = Object.assign(document.createElement('canvas'), { width: Math.ceil(Math.max(L, lig ? lig.width * ech : 0)), height: Math.ceil((lig ? hl + 8 : 0) + (sig ? sig.height : 0)) });
      const g = c.getContext('2d');
      if (lig) g.drawImage(lig, (c.width - lig.width * ech) / 2, 0, lig.width * ech, hl);
      if (sig) g.drawImage(sig, (c.width - sig.width) / 2, lig ? hl + 8 : 0);
      compose = c;
      placer();
    }
    function placer() {
      tampon.replaceChildren();
      if (!compose) { tampon.hidden = true; return; }
      tampon.hidden = false;
      const img = el('img', { alt: '', src: compose.toDataURL('image/png'), draggable: 'false' });
      tampon.append(img);
      tampon.style.width = `${largeur.value}%`;
      tampon.style.left = `${pos.x * 100}%`;
      tampon.style.top = `${pos.y * 100}%`;
      requestAnimationFrame(borner);
    }
    function borner() {
      const r = cadre.getBoundingClientRect(), s = tampon.getBoundingClientRect();
      if (!r.width) return;
      pos.x = Math.min(Math.max(0, pos.x), Math.max(0, 1 - s.width / r.width));
      pos.y = Math.min(Math.max(0, pos.y), Math.max(0, 1 - s.height / r.height));
      tampon.style.left = `${pos.x * 100}%`; tampon.style.top = `${pos.y * 100}%`;
    }
    pad.canvas.addEventListener('change', composer);
    nom.addEventListener('input', composer);
    mention.addEventListener('input', composer);
    largeur.addEventListener('input', placer);
    // Glisser le tampon (souris, doigt) ou le déplacer aux flèches du clavier.
    let depart = null;
    tampon.addEventListener('pointerdown', (e) => { const r = cadre.getBoundingClientRect(); depart = { x: e.clientX, y: e.clientY, px: pos.x, py: pos.y, w: r.width, h: r.height }; tampon.setPointerCapture(e.pointerId); e.preventDefault(); });
    tampon.addEventListener('pointermove', (e) => { if (!depart) return; pos.x = depart.px + (e.clientX - depart.x) / depart.w; pos.y = depart.py + (e.clientY - depart.y) / depart.h; borner(); });
    tampon.addEventListener('pointerup', () => { depart = null; });
    tampon.addEventListener('keydown', (e) => {
      const d = { ArrowLeft: [-0.01, 0], ArrowRight: [0.01, 0], ArrowUp: [0, -0.01], ArrowDown: [0, 0.01] }[e.key];
      if (!d) return;
      e.preventDefault(); pos.x += d[0]; pos.y += d[1]; borner();
    });
    async function montrerPage() {
      if (!doc) return;
      const n = Math.min(Math.max(1, parseInt(numero.value, 10) || 1), total);
      const c = await vignette(doc, n, 560);
      c.className = 'ro-page-fond';
      cadre.replaceChildren(c, tampon);
      placer();
    }
    numero.addEventListener('change', montrerPage);
    (async () => {
      doc = await ouvrirPdf(new Uint8Array(await f.arrayBuffer()));
      total = doc.numPages;
      numero.max = String(total);
      numero.value = String(total);
      await montrerPage();
    })().catch(() => { cadre.textContent = t('outil.apercu_impossible'); });
    majMode();
    return () => {
      if (!compose) throw new Error(t('outil.signature_vide'));
      const r = cadre.getBoundingClientRect(), s = tampon.getBoundingClientRect();
      return { compose, page: Math.min(Math.max(1, parseInt(numero.value, 10) || 1), total) - 1, x: pos.x, y: pos.y, l: s.width / r.width, h: s.height / r.height };
    };
  },
  async executer([f], o, progres) {
    const { PDFDocument, degrees } = await import('pdf-lib');
    const doc = await PDFDocument.load(await f.arrayBuffer(), { updateMetadata: false });
    const png = await doc.embedPng(await (await canvasVersBlob(o.compose, 'image/png')).arrayBuffer());
    const p = doc.getPage(o.page);
    const r = repere(p);
    const w = o.l * r.largeur, h = o.h * r.hauteur;
    const u = o.x * r.largeur, v = r.hauteur - (o.y + o.h) * r.hauteur;
    const { x, y, angle } = r.point(u, v);
    p.drawImage(png, { x, y, width: w, height: h, rotate: degrees(angle) });
    progres(0.8);
    return { resultats: [{ nom: `${nomSans(f.name)}-signe.pdf`, blob: new Blob([await doc.save({ useObjectStreams: true })], { type: 'application/pdf' }) }] };
  },
});
