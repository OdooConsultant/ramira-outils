// Pivoter un PDF : page par page ou tout le document. Rotation /Rotate de pdf-lib, comme BentoPDF (rotate), AGPL-3.0.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, monterOutilFichiers, el, nomSans } from '../commun/commun.js';
import { dessinerVignettes } from '../commun/vignettes.js';

const t = creerT(lireTextes());
monterOutilFichiers(document.querySelector('[data-outil]'), {
  cle: 'pivoter-pdf', t, accepte: '.pdf,application/pdf',
  reglages(boite, [f]) {
    let angles = [];
    const grille = el('div', { class: 'ro-vignettes' });
    const appliquer = (i, carte) => { carte.querySelector('.ro-vignette-cadre').style.transform = `rotate(${angles[i]}deg)`; carte.querySelector('.ro-vignette-angle').textContent = angles[i] ? `${angles[i]}°` : ''; };
    const toutes = [];
    const tourner = (delta) => { angles = angles.map((a) => (a + delta + 360) % 360); toutes.forEach((c, i) => appliquer(i, c)); };
    boite.append(el('div', { class: 'ro-ligne-boutons' },
      el('button', { type: 'button', class: 'ro-bouton2 petit', onclick: () => tourner(-90) }, `↺ ${t('outil.tout_gauche')}`),
      el('button', { type: 'button', class: 'ro-bouton2 petit', onclick: () => tourner(90) }, `↻ ${t('outil.tout_droite')}`)),
      el('p', { class: 'ro-aide', texte: t('outil.aide_vignettes') }), grille);
    dessinerVignettes(f, grille, t, (i, place) => {
      angles[i] = 0;
      const carte = el('div', { class: 'ro-vignette' },
        el('div', { class: 'ro-vignette-cadre' }, place),
        el('div', { class: 'ro-vignette-pied' },
          el('button', { type: 'button', class: 'ro-icone', 'aria-label': t('outil.page_gauche', { n: i + 1 }), onclick: () => { angles[i] = (angles[i] + 270) % 360; appliquer(i, carte); } }, '↺'),
          el('span', { texte: String(i + 1) }), el('span', { class: 'ro-vignette-angle' }),
          el('button', { type: 'button', class: 'ro-icone', 'aria-label': t('outil.page_droite', { n: i + 1 }), onclick: () => { angles[i] = (angles[i] + 90) % 360; appliquer(i, carte); } }, '↻')));
      toutes.push(carte);
      return carte;
    }).catch(() => { grille.textContent = t('outil.apercu_impossible'); });
    return () => ({ angles });
  },
  async executer([f], o, progres) {
    const { PDFDocument, degrees } = await import('pdf-lib');
    const doc = await PDFDocument.load(await f.arrayBuffer(), { updateMetadata: false });
    const pages = doc.getPages();
    pages.forEach((p, i) => {
      const a = o.angles[i] || 0;
      if (a) p.setRotation(degrees((p.getRotation().angle + a) % 360));
    });
    progres(0.8);
    return { resultats: [{ nom: `${nomSans(f.name)}-pivote.pdf`, blob: new Blob([await doc.save({ useObjectStreams: true })], { type: 'application/pdf' }) }] };
  },
});
