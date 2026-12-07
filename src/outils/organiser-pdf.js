// Supprimer ou réordonner les pages d'un PDF : vignettes (pdf.js), copie des pages dans le nouvel ordre (pdf-lib).
// Logique reprise de BentoPDF (organize : copyPages), AGPL-3.0.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, monterOutilFichiers, el, nomSans, erreurVisiteur } from '../commun/commun.js';
import { dessinerVignettes } from '../commun/vignettes.js';

const t = creerT(lireTextes());
monterOutilFichiers(document.querySelector('[data-outil]'), {
  cle: 'organiser-pdf', t, accepte: '.pdf,application/pdf',
  reglages(boite, [f]) {
    const grille = el('div', { class: 'ro-vignettes' });
    const compte = el('p', { class: 'ro-etiquette' });
    boite.append(el('p', { class: 'ro-aide', texte: t('outil.aide_vignettes') }), compte, grille);
    const maj = () => {
      const cartes = [...grille.querySelectorAll('.ro-vignette')];
      const gardees = cartes.filter((c) => !c.classList.contains('ro-retiree'));
      compte.textContent = t('outil.compte', { n: gardees.length, total: cartes.length });
      cartes.forEach((c, k) => {
        c.querySelector('[data-gauche]').disabled = k === 0;
        c.querySelector('[data-droite]').disabled = k === cartes.length - 1;
      });
    };
    let glisse = null;
    dessinerVignettes(f, grille, t, (i, place) => {
      const carte = el('div', { class: 'ro-vignette', draggable: 'true', 'data-page': String(i) });
      const suppr = el('button', { type: 'button', class: 'ro-icone ro-vignette-suppr', 'aria-label': t('outil.supprimer', { n: i + 1 }), 'aria-pressed': 'false' }, '×');
      suppr.addEventListener('click', () => { const r = carte.classList.toggle('ro-retiree'); suppr.setAttribute('aria-pressed', String(r)); maj(); });
      const bouger = (sens) => {
        const voisin = sens < 0 ? carte.previousElementSibling : carte.nextElementSibling;
        if (!voisin) return;
        sens < 0 ? grille.insertBefore(carte, voisin) : grille.insertBefore(voisin, carte);
        maj();
      };
      carte.append(el('div', { class: 'ro-vignette-cadre' }, place), suppr,
        el('div', { class: 'ro-vignette-pied' },
          el('button', { type: 'button', class: 'ro-icone', 'data-gauche': '', 'aria-label': t('outil.avant', { n: i + 1 }), onclick: () => bouger(-1) }, '←'),
          el('span', { texte: String(i + 1) }),
          el('button', { type: 'button', class: 'ro-icone', 'data-droite': '', 'aria-label': t('outil.apres', { n: i + 1 }), onclick: () => bouger(1) }, '→')));
      carte.addEventListener('dragstart', () => { glisse = carte; carte.classList.add('ro-glisse'); });
      carte.addEventListener('dragend', () => { carte.classList.remove('ro-glisse'); glisse = null; maj(); });
      carte.addEventListener('dragover', (e) => {
        e.preventDefault();
        if (!glisse || glisse === carte) return;
        const r = carte.getBoundingClientRect();
        grille.insertBefore(glisse, e.clientX < r.left + r.width / 2 ? carte : carte.nextSibling);
      });
      return carte;
    }).then(maj).catch(() => { grille.textContent = t('outil.apercu_impossible'); });
    return () => {
      const ordre = [...grille.querySelectorAll('.ro-vignette')].filter((c) => !c.classList.contains('ro-retiree')).map((c) => Number(c.dataset.page));
      if (!grille.querySelector('.ro-vignette')) throw new Error(t('zone.lecture_pages'));
      if (!ordre.length) throw new Error(t('outil.aucune_page'));
      return { ordre };
    };
  },
  async executer([f], o, progres) {
    const { PDFDocument } = await import('pdf-lib');
    const source = await PDFDocument.load(await f.arrayBuffer(), { updateMetadata: false });
    if (o.ordre.some((i) => i >= source.getPageCount())) throw erreurVisiteur(t('zone.erreur_lecture'));
    const doc = await PDFDocument.create();
    (await doc.copyPages(source, o.ordre)).forEach((p) => doc.addPage(p));
    progres(0.8);
    return { resultats: [{ nom: `${nomSans(f.name)}-organise.pdf`, blob: new Blob([await doc.save({ useObjectStreams: true })], { type: 'application/pdf' }) }] };
  },
});
