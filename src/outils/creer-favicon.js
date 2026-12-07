// Créer un favicon : favicon.ico (16, 32, 48 px), PNG 180 (Apple), 192 et 512 (Android), manifeste et code HTML à coller.
// Le fichier ICO contient des images PNG (format accepté par tous les navigateurs actuels).
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, monterOutilFichiers, el, puces, curseur, canvasVersBlob } from '../commun/commun.js';
import { bitmapDe } from '../commun/image-sortie.js';
import { boutonCopier } from '../commun/outil-texte.js';

const t = creerT(lireTextes());

function carre(bmp, taille, o) {
  const c = Object.assign(document.createElement('canvas'), { width: taille, height: taille });
  const g = c.getContext('2d');
  g.imageSmoothingQuality = 'high';
  if (o.fond !== 'transparent') { g.fillStyle = o.couleur; g.fillRect(0, 0, taille, taille); }
  const marge = Math.round((taille * o.marge) / 100);
  const zone = taille - marge * 2;
  // « couvrir » : l'image remplit le carré (rognée) ; « contenir » : l'image entière tient dans le carré.
  const k = o.cadrage === 'couvrir' ? Math.max(zone / bmp.width, zone / bmp.height) : Math.min(zone / bmp.width, zone / bmp.height);
  const w = bmp.width * k, h = bmp.height * k;
  g.save(); g.beginPath(); g.rect(marge, marge, zone, zone); g.clip();
  g.drawImage(bmp, marge + (zone - w) / 2, marge + (zone - h) / 2, w, h);
  g.restore();
  return c;
}

// ICO : en-tête 6 octets, une entrée de 16 octets par image, puis les PNG.
export function ico(pngs) {
  const entete = 6 + 16 * pngs.length;
  const total = entete + pngs.reduce((s, p) => s + p.octets.length, 0);
  const b = new Uint8Array(total), v = new DataView(b.buffer);
  v.setUint16(2, 1, true); v.setUint16(4, pngs.length, true);
  let pos = entete;
  pngs.forEach((p, i) => {
    const e = 6 + 16 * i;
    b[e] = p.taille >= 256 ? 0 : p.taille; b[e + 1] = p.taille >= 256 ? 0 : p.taille;
    v.setUint16(e + 4, 1, true); v.setUint16(e + 6, 32, true);
    v.setUint32(e + 8, p.octets.length, true); v.setUint32(e + 12, pos, true);
    b.set(p.octets, pos); pos += p.octets.length;
  });
  return b;
}

const HTML = `<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/icon-192.png" type="image/png" sizes="192x192">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">`;

monterOutilFichiers(document.querySelector('[data-outil]'), {
  cle: 'creer-favicon', t, accepte: 'image/*,.heic,.heif,.svg', nomZip: 'favicon',
  reglages(boite, [f]) {
    const cadrage = puces(boite, { titre: t('outil.cadrage'), nom: 'cadrage', valeur: 'contenir', choix: [{ valeur: 'contenir', libelle: t('outil.contenir') }, { valeur: 'couvrir', libelle: t('outil.couvrir') }] });
    const fond = puces(boite, { titre: t('outil.fond'), nom: 'fond', valeur: 'transparent', choix: [{ valeur: 'transparent', libelle: t('outil.transparent') }, { valeur: 'couleur', libelle: t('outil.couleur') }] });
    const couleur = el('input', { type: 'color', id: 'ro-fav-c', value: '#ffffff', class: 'ro-couleur' });
    boite.append(el('label', { for: 'ro-fav-c', class: 'ro-couleur-bloc' }, couleur, t('outil.couleur_fond')));
    const marge = curseur(boite, { libelle: t('outil.marge'), min: 0, max: 25, valeur: 0, format: (v) => `${v} %` });
    const apercu = el('div', { class: 'ro-favicons' });
    boite.append(el('p', { class: 'ro-etiquette', texte: t('outil.apercu') }), apercu);
    let bmp = null;
    const lire = () => ({ cadrage: cadrage.lire(), fond: fond.lire(), couleur: couleur.value, marge: Number(marge.value) });
    const dessiner = () => { if (bmp) apercu.replaceChildren(...[16, 32, 64, 128].map((s) => { const c = carre(bmp, s, lire()); c.setAttribute('aria-label', `${s} px`); c.setAttribute('role', 'img'); return el('figure', {}, c, el('figcaption', { texte: `${s} px` })); })); };
    [cadrage, fond].forEach((p) => p.groupe.addEventListener('change', dessiner));
    [couleur, marge].forEach((x) => x.addEventListener('input', dessiner));
    bitmapDe(f).then((b) => { bmp = b; dessiner(); if (Math.min(b.width, b.height) < 512) apercu.after(el('p', { class: 'ro-aide', texte: t('outil.petite', { w: b.width, h: b.height }) })); }).catch(() => { apercu.textContent = t('outil.apercu_impossible'); });
    return lire;
  },
  async executer([f], o, progres) {
    const bmp = await bitmapDe(f);
    const png = async (s) => new Uint8Array(await (await canvasVersBlob(carre(bmp, s, o), 'image/png')).arrayBuffer());
    const icoImgs = [];
    for (const s of [16, 32, 48]) icoImgs.push({ taille: s, octets: await png(s) });
    progres(0.4);
    const manifeste = JSON.stringify({ name: '', short_name: '', icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }], theme_color: o.fond === 'couleur' ? o.couleur : '#ffffff', background_color: o.fond === 'couleur' ? o.couleur : '#ffffff', display: 'standalone' }, null, 2);
    const resultats = [
      { nom: 'favicon.ico', blob: new Blob([ico(icoImgs)], { type: 'image/x-icon' }) },
      { nom: 'apple-touch-icon.png', blob: new Blob([await png(180)], { type: 'image/png' }) },
      { nom: 'icon-192.png', blob: new Blob([await png(192)], { type: 'image/png' }) },
      { nom: 'icon-512.png', blob: new Blob([await png(512)], { type: 'image/png' }) },
      { nom: 'site.webmanifest', blob: new Blob([manifeste], { type: 'application/manifest+json' }) },
      { nom: 'favicon-code.html', blob: new Blob([HTML + '\n'], { type: 'text/html' }) },
    ];
    progres(0.95);
    return {
      resultats,
      rendu(c) {
        const z = el('textarea', { class: 'ro-champ ro-texte ro-sortie-code', rows: '4', readonly: true, 'aria-label': t('outil.code') });
        z.value = HTML;
        c.append(el('p', { class: 'ro-etiquette', texte: t('outil.code') }), z, el('div', { class: 'ro-ligne-boutons' }, boutonCopier(t, () => HTML)), el('p', { class: 'ro-aide', texte: t('outil.code_aide') }));
      },
    };
  },
});
