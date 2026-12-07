// Flouter une partie d'une photo : flou, pixels ou bloc plein sur les zones tracées à la main.
// L'effet est « brûlé » dans les pixels : on ne peut pas le retirer du fichier enregistré.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, monterOutilFichiers, puces, curseur, el } from '../commun/commun.js';
import { bitmapDe, enregistrer } from '../commun/image-sortie.js';
import { editeurRectangles } from '../commun/rectangles.js';

const t = creerT(lireTextes());

// Applique l'effet sur un canvas, zones en fractions de l'image.
export function masquer(c, zones, effet, force) {
  const g = c.getContext('2d');
  for (const z of zones) {
    const x = Math.round(z.x * c.width), y = Math.round(z.y * c.height);
    const w = Math.max(1, Math.round(z.w * c.width)), h = Math.max(1, Math.round(z.h * c.height));
    if (effet === 'bloc') { g.fillStyle = '#000'; g.fillRect(x, y, w, h); continue; }
    const taillePixel = Math.max(4, Math.round(Math.max(w, h) / (60 - force * 0.5)));
    // Pixels : réduction puis agrandissement sans lissage. Flou : pixels d'abord (rien de lisible ne reste), puis flou.
    const petit = Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.ceil(w / taillePixel)), height: Math.max(1, Math.ceil(h / taillePixel)) });
    const gp = petit.getContext('2d');
    gp.drawImage(c, x, y, w, h, 0, 0, petit.width, petit.height);
    g.save();
    g.beginPath(); g.rect(x, y, w, h); g.clip();
    if (effet === 'pixels') { g.imageSmoothingEnabled = false; g.drawImage(petit, x, y, w, h); }
    else { g.imageSmoothingEnabled = true; g.filter = `blur(${Math.max(4, Math.round(Math.max(w, h) * force / 400))}px)`; g.drawImage(petit, x - w * 0.1, y - h * 0.1, w * 1.2, h * 1.2); g.filter = 'none'; }
    g.restore();
  }
}

monterOutilFichiers(document.querySelector('[data-outil]'), {
  cle: 'flouter-photo', t, accepte: 'image/*,.heic,.heif',
  reglages(boite, [f]) {
    const effet = puces(boite, { titre: t('outil.effet'), nom: 'effet', valeur: 'flou', choix: [
      { valeur: 'flou', libelle: t('outil.flou') }, { valeur: 'pixels', libelle: t('outil.pixels') }, { valeur: 'bloc', libelle: t('outil.bloc') }] });
    const force = curseur(boite, { libelle: t('outil.force'), min: 20, max: 100, valeur: 60, format: (v) => `${v} %` });
    const zone = el('div', { class: 'ro-editeur' });
    const info = el('p', { class: 'ro-aide', 'aria-live': 'polite' });
    boite.append(el('p', { class: 'ro-aide', texte: t('outil.aide_zones') }), zone, info);
    let editeur = null;
    const apercu = (c, zones) => masquer(c, zones, effet.lire(), Number(force.value));
    bitmapDe(f).then((b) => {
      editeur = editeurRectangles(zone, b, { unique: false, t, apercu, surChange: () => { info.textContent = t('outil.zones', { n: editeur ? editeur.rectangles().length : 0 }); } });
    }).catch(() => { zone.textContent = t('zone.erreur_format'); });
    effet.groupe.addEventListener('change', () => editeur?.redessiner());
    force.addEventListener('input', () => editeur?.redessiner());
    return () => {
      const zones = editeur?.rectangles() || [];
      if (!zones.length) throw new Error(t('outil.zones_vides'));
      return { zones, effet: effet.lire(), force: Number(force.value) };
    };
  },
  async executer([f], o, progres) {
    const b = await bitmapDe(f);
    const c = Object.assign(document.createElement('canvas'), { width: b.width, height: b.height });
    c.getContext('2d').drawImage(b, 0, 0);
    b.close?.();
    masquer(c, o.zones, o.effet, o.force);
    progres(0.8);
    // Réencodage complet : les métadonnées (EXIF, GPS) de l'original ne sont pas recopiées.
    const r = await enregistrer(c, f, 'meme', 0.92, '-masquee');
    return { resultats: [{ ...r, note: t('outil.note_exif') }] };
  },
});
