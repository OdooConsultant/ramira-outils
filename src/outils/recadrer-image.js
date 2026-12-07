// Recadrer une image : cadre déplaçable et redimensionnable, formats imposés (1:1, 4:5, 16:9…). Canvas du navigateur.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, monterOutilFichiers, puces, el } from '../commun/commun.js';
import { bitmapDe, enregistrer } from '../commun/image-sortie.js';
import { editeurRectangles } from '../commun/rectangles.js';

const t = creerT(lireTextes());
const RATIOS = { libre: 0, '1:1': 1, '4:5': 4 / 5, '16:9': 16 / 9, '9:16': 9 / 16, '3:2': 3 / 2, '4:3': 4 / 3, A4: 1 / Math.SQRT2 };
monterOutilFichiers(document.querySelector('[data-outil]'), {
  cle: 'recadrer-image', t, accepte: 'image/*,.heic,.heif',
  reglages(boite, [f]) {
    const ratio = puces(boite, { titre: t('outil.format_cadre'), nom: 'ratio', valeur: 'libre', choix: Object.keys(RATIOS).map((k) => ({ valeur: k, libelle: k === 'libre' ? t('outil.libre') : k })) });
    const format = puces(boite, { titre: t('outil.format'), nom: 'format', valeur: 'meme', choix: [
      { valeur: 'meme', libelle: t('outil.meme_format') }, { valeur: 'jpg', libelle: 'JPG' }, { valeur: 'png', libelle: 'PNG' }, { valeur: 'webp', libelle: 'WebP' }] });
    const zone = el('div', { class: 'ro-editeur' });
    const info = el('p', { class: 'ro-aide', 'aria-live': 'polite' });
    boite.append(el('p', { class: 'ro-aide', texte: t('outil.aide_cadre') }), zone, info);
    let editeur = null, bmp = null;
    bitmapDe(f).then((b) => {
      bmp = b;
      editeur = editeurRectangles(zone, b, { unique: true, ratio: 0, t, surChange: (r) => { if (r) info.textContent = `${Math.round(r.w * b.width)} × ${Math.round(r.h * b.height)} px`; } });
    }).catch(() => { zone.textContent = t('zone.erreur_format'); });
    ratio.groupe.addEventListener('change', () => editeur?.fixerRatio(RATIOS[ratio.lire()] * (bmp ? bmp.height / bmp.width : 1)));
    return () => {
      const r = editeur?.rectangles()[0];
      if (!r) throw new Error(t('outil.cadre_vide'));
      return { r, format: format.lire() };
    };
  },
  async executer([f], o, progres) {
    const b = await bitmapDe(f);
    const x = Math.round(o.r.x * b.width), y = Math.round(o.r.y * b.height);
    const w = Math.max(1, Math.round(o.r.w * b.width)), h = Math.max(1, Math.round(o.r.h * b.height));
    const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
    c.getContext('2d').drawImage(b, x, y, w, h, 0, 0, w, h);
    b.close?.();
    progres(0.8);
    const r = await enregistrer(c, f, o.format, 0.92, '-recadree');
    return { resultats: [{ ...r, note: `${w} × ${h} px` }] };
  },
});
