// Diviser un PDF. Analyse des plages reprise de BentoPDF (split-pdf-helpers), AGPL-3.0.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, monterOutilFichiers, puces, champ, souffle, nomSans, erreurVisiteur } from '../commun/commun.js';
import { parseRangeGroups, nTimesGroups, allPagesIndices, groupFilename } from '../bentopdf/pages.js';

const t = creerT(lireTextes());
monterOutilFichiers(document.querySelector('[data-outil]'), {
  cle: 'diviser-pdf', t, accepte: '.pdf,application/pdf', nomZip: 'pages',
  reglages(boite) {
    const mode = puces(boite, { titre: t('outil.mode'), nom: 'mode', valeur: 'plages', choix: [
      { valeur: 'plages', libelle: t('outil.mode_plages'), aide: t('outil.mode_plages_aide') },
      { valeur: 'chaque', libelle: t('outil.mode_chaque'), aide: t('outil.mode_chaque_aide') },
      { valeur: 'tous', libelle: t('outil.mode_tous'), aide: t('outil.mode_tous_aide') }] });
    const plages = champ(boite, { libelle: t('outil.plages_label'), valeur: '1-2', attrs: { inputmode: 'numeric', autocomplete: 'off' } });
    const n = champ(boite, { libelle: t('outil.tous_label'), type: 'number', valeur: '2', attrs: { min: '1' } });
    const maj = () => { plages.parentElement.hidden = mode.lire() !== 'plages'; n.parentElement.hidden = mode.lire() !== 'tous'; };
    mode.groupe.addEventListener('change', maj); maj();
    return () => ({ mode: mode.lire(), plages: plages.value, n: Math.max(1, parseInt(n.value, 10) || 1) });
  },
  async executer([f], o, progres) {
    const { PDFDocument } = await import('pdf-lib');
    const source = await PDFDocument.load(await f.arrayBuffer(), { updateMetadata: false });
    const total = source.getPageCount();
    let groupes;
    if (o.mode === 'chaque') groupes = allPagesIndices(total).map((i) => [i]);
    else if (o.mode === 'tous') groupes = nTimesGroups(o.n, total);
    else {
      const { indices } = parseRangeGroups(o.plages, total);
      if (!indices.length) throw erreurVisiteur(t('outil.plages_erreur', { n: total }));
      groupes = [indices];
    }
    const base = nomSans(f.name) + '-';
    const resultats = [];
    for (let g = 0; g < groupes.length; g++) {
      const doc = await PDFDocument.create();
      (await doc.copyPages(source, groupes[g])).forEach((p) => doc.addPage(p));
      resultats.push({ nom: groupFilename(groupes[g], base), blob: new Blob([await doc.save({ useObjectStreams: true })], { type: 'application/pdf' }) });
      progres((g + 1) / groupes.length);
      if (g % 5 === 0) await souffle();
    }
    return { resultats };
  },
});
