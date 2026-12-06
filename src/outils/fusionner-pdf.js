// Fusionner des PDF. Logique de copie des pages reprise de BentoPDF (merge : copyPages de pdf-lib), AGPL-3.0.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, monterOutilFichiers, souffle } from '../commun/commun.js';

const t = creerT(lireTextes());
monterOutilFichiers(document.querySelector('[data-outil]'), {
  cle: 'fusionner-pdf', t, accepte: '.pdf,application/pdf', multiple: true, reordonnable: true, min: 2,
  async executer(fichiers, _o, progres) {
    const { PDFDocument } = await import('pdf-lib');
    const sortie = await PDFDocument.create();
    for (let i = 0; i < fichiers.length; i++) {
      const doc = await PDFDocument.load(await fichiers[i].arrayBuffer(), { updateMetadata: false });
      const pages = await sortie.copyPages(doc, doc.getPageIndices());
      pages.forEach((p) => sortie.addPage(p));
      progres((i + 1) / (fichiers.length + 1));
      await souffle();
    }
    const octets = await sortie.save({ useObjectStreams: true });
    progres(1);
    return { resultats: [{ nom: t('outil.nom_resultat'), blob: new Blob([octets], { type: 'application/pdf' }) }] };
  },
});
