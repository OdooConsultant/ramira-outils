// PDF en JPG ou PNG : chaque page rendue par pdf.js (Mozilla, Apache-2.0) dans un canvas, puis ZIP (fflate).
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, monterOutilFichiers, puces, curseur, champ, souffle, nomSans, canvasVersBlob, erreurVisiteur } from '../commun/commun.js';
import { ouvrirPdf, rendrePage } from '../commun/pdfjs.js';
import { parseRangeGroups } from '../bentopdf/pages.js';

const t = creerT(lireTextes());
monterOutilFichiers(document.querySelector('[data-outil]'), {
  cle: 'pdf-en-jpg', t, accepte: '.pdf,application/pdf', nomZip: 'pages',
  reglages(boite) {
    const format = puces(boite, { titre: t('outil.format'), nom: 'format', valeur: 'jpg', choix: [
      { valeur: 'jpg', libelle: 'JPG', aide: t('outil.jpg_aide') }, { valeur: 'png', libelle: 'PNG', aide: t('outil.png_aide') }] });
    const ppp = puces(boite, { titre: t('outil.resolution'), nom: 'ppp', valeur: 150, choix: [
      { valeur: 72, libelle: '72 ppp', aide: t('outil.ppp_72') }, { valeur: 150, libelle: '150 ppp', aide: t('outil.ppp_150') }, { valeur: 300, libelle: '300 ppp', aide: t('outil.ppp_300') }] });
    const qualite = curseur(boite, { libelle: t('outil.qualite'), min: 50, max: 100, valeur: 90, format: (v) => `${v} %` });
    format.groupe.addEventListener('change', () => { qualite.parentElement.hidden = format.lire() !== 'jpg'; });
    const pages = champ(boite, { libelle: t('outil.pages'), valeur: '', attrs: { placeholder: t('outil.pages_toutes'), inputmode: 'numeric' } });
    return () => ({ format: format.lire(), echelle: ppp.lire() / 72, qualite: Number(qualite.value) / 100, pages: pages.value.trim() });
  },
  async executer([f], o, progres) {
    const doc = await ouvrirPdf(new Uint8Array(await f.arrayBuffer()));
    const n = doc.numPages;
    let liste = [...Array(n).keys()];
    if (o.pages) {
      const { indices } = parseRangeGroups(o.pages, n);
      if (!indices.length) throw erreurVisiteur(t('outil.pages_erreur', { n }));
      liste = indices;
    }
    const resultats = [];
    const type = o.format === 'png' ? 'image/png' : 'image/jpeg';
    const chiffres = String(n).length;
    for (let k = 0; k < liste.length; k++) {
      const c = await rendrePage(doc, liste[k] + 1, o.echelle);
      const blob = await canvasVersBlob(c, type, o.qualite);
      c.width = c.height = 0;
      resultats.push({ nom: `${nomSans(f.name)}-page-${String(liste[k] + 1).padStart(chiffres, '0')}.${o.format}`, blob });
      progres((k + 1) / liste.length);
      await souffle();
    }
    doc.destroy();
    return { resultats };
  },
});
