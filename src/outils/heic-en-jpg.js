// HEIC en JPG (photos d'iPhone). Décodage par le navigateur si possible, sinon heic2any (fichier LGPL à part).
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, monterOutilFichiers, puces, souffle, nomSans } from '../commun/commun.js';
import { heicVersBlob } from '../commun/heic.js';

const t = creerT(lireTextes());
monterOutilFichiers(document.querySelector('[data-outil]'), {
  cle: 'heic-en-jpg', t, accepte: '.heic,.heif,image/heic,image/heif', multiple: true, nomZip: 'photos-jpg',
  reglages(boite) {
    const format = puces(boite, { titre: t('outil.format_sortie'), nom: 'format', valeur: 'jpg', choix: [{ valeur: 'jpg', libelle: 'JPG' }, { valeur: 'png', libelle: 'PNG' }] });
    const qualite = puces(boite, { titre: t('outil.qualite'), nom: 'q', valeur: 0.92, choix: [{ valeur: 0.8, libelle: '80 %' }, { valeur: 0.92, libelle: '92 %' }, { valeur: 1, libelle: '100 %' }] });
    return () => ({ format: format.lire(), qualite: qualite.lire() });
  },
  async executer(fichiers, o, progres) {
    const resultats = [];
    const type = o.format === 'png' ? 'image/png' : 'image/jpeg';
    for (let i = 0; i < fichiers.length; i++) {
      const blob = await heicVersBlob(fichiers[i], type, o.qualite);
      resultats.push({ nom: `${nomSans(fichiers[i].name)}.${o.format}`, blob, avant: fichiers[i].size, apres: blob.size });
      progres((i + 1) / fichiers.length);
      await souffle();
    }
    return { resultats };
  },
});
