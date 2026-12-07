// Convertir des images : JPG, PNG, WebP (et HEIC en entrée). Encodeur du navigateur.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, monterOutilFichiers, puces, curseur, souffle } from '../commun/commun.js';
import { bitmapDe, enregistrer } from '../commun/image-sortie.js';

const t = creerT(lireTextes());
monterOutilFichiers(document.querySelector('[data-outil]'), {
  cle: 'convertir-image', t, accepte: 'image/*,.heic,.heif', multiple: true, nomZip: 'images-converties',
  reglages(boite) {
    const format = puces(boite, { titre: t('outil.vers'), nom: 'format', valeur: 'jpg', choix: [
      { valeur: 'jpg', libelle: 'JPG', aide: t('outil.jpg_aide') }, { valeur: 'png', libelle: 'PNG', aide: t('outil.png_aide') }, { valeur: 'webp', libelle: 'WebP', aide: t('outil.webp_aide') }] });
    const qualite = curseur(boite, { libelle: t('outil.qualite'), min: 40, max: 100, valeur: 90, format: (v) => `${v} %` });
    format.groupe.addEventListener('change', () => { qualite.parentElement.hidden = format.lire() === 'png'; });
    return () => ({ format: format.lire(), qualite: Number(qualite.value) / 100 });
  },
  async executer(fichiers, o, progres) {
    const resultats = [];
    for (let i = 0; i < fichiers.length; i++) {
      const f = fichiers[i];
      const b = await bitmapDe(f);
      const c = Object.assign(document.createElement('canvas'), { width: b.width, height: b.height });
      c.getContext('2d').drawImage(b, 0, 0);
      b.close?.();
      const r = await enregistrer(c, f, o.format, o.qualite);
      resultats.push({ ...r, avant: f.size, apres: r.blob.size, note: o.format === 'jpg' && /png|webp/i.test(f.type) ? t('outil.fond_blanc') : '' });
      progres((i + 1) / fichiers.length);
      await souffle();
    }
    return { resultats };
  },
});
