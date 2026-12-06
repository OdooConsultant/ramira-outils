// Compresser une image (JPG, PNG, WebP) avec l'encodeur du navigateur. Réencodage repris de BentoPDF (AGPL-3.0).
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, monterOutilFichiers, puces, curseur, souffle, nomSans, canvasVersBlob } from '../commun/commun.js';

const t = creerT(lireTextes());
monterOutilFichiers(document.querySelector('[data-outil]'), {
  cle: 'compresser-image', t, accepte: 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp', multiple: true, nomZip: 'images-compressees',
  reglages(boite) {
    const qualite = curseur(boite, { libelle: t('outil.qualite'), min: 30, max: 95, valeur: 75, format: (v) => `${v} %` });
    const format = puces(boite, { titre: t('outil.format_sortie'), nom: 'format', valeur: 'meme', choix: [
      { valeur: 'meme', libelle: t('outil.meme_format') }, { valeur: 'jpg', libelle: 'JPG' }, { valeur: 'webp', libelle: 'WebP' }] });
    const largeur = puces(boite, { titre: t('outil.largeur_max'), nom: 'l', valeur: 0, choix: [
      { valeur: 0, libelle: t('outil.largeur_aucune') }, { valeur: 2560, libelle: '2560 px' }, { valeur: 1920, libelle: '1920 px' }, { valeur: 1280, libelle: '1280 px' }] });
    return () => ({ qualite: Number(qualite.value) / 100, format: format.lire(), largeur: largeur.lire() });
  },
  async executer(fichiers, o, progres) {
    const resultats = [];
    for (let i = 0; i < fichiers.length; i++) {
      const f = fichiers[i];
      const b = await createImageBitmap(f);
      let l = b.width, h = b.height;
      if (o.largeur && l > o.largeur) { h = Math.round(h * o.largeur / l); l = o.largeur; }
      const c = Object.assign(document.createElement('canvas'), { width: l, height: h });
      const g = c.getContext('2d');
      const ext = o.format === 'webp' || (o.format === 'meme' && /webp/.test(f.type)) ? 'webp' : 'jpg';
      if (ext === 'jpg') { g.fillStyle = '#fff'; g.fillRect(0, 0, l, h); }
      g.drawImage(b, 0, 0, l, h);
      b.close?.();
      let blob = await canvasVersBlob(c, ext === 'webp' ? 'image/webp' : 'image/jpeg', o.qualite);
      let nom = `${nomSans(f.name)}-compresse.${ext}`, note = '';
      if (blob.size >= f.size && !o.largeur && (o.format === 'meme')) { blob = f; nom = f.name; note = t('zone.pas_de_gain'); }
      resultats.push({ nom, blob, avant: f.size, apres: blob.size, note });
      progres((i + 1) / fichiers.length);
      await souffle();
    }
    return { resultats };
  },
});
