// Word en PDF : le .docx est converti en HTML par mammoth.js (BSD-2-Clause), puis imprimé en PDF par le navigateur.
// Mise en page simple : titres, paragraphes, listes, tableaux, images. Pas d'en-têtes, pieds de page ni mise en page fine.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, monterOutilFichiers, el, puces, nomSans, erreurVisiteur } from '../commun/commun.js';
import { imprimer } from '../commun/impression.js';

const t = creerT(lireTextes());
const STYLE = (format, marge) => `<style>@page{size:${format};margin:${marge}mm}body{font:11pt/1.5 Calibri,Carlito,"Segoe UI",Arial,sans-serif;color:#000}
h1{font-size:20pt}h2{font-size:16pt}h3{font-size:13pt}h1,h2,h3{page-break-after:avoid}img{max-width:100%}table{border-collapse:collapse;width:100%;margin:8pt 0}
td,th{border:1px solid #999;padding:4pt 6pt;vertical-align:top}p{margin:0 0 6pt}tr{page-break-inside:avoid}</style>`;

let html = '', avertissements = [];
async function convertir(f) {
  const { default: mammoth } = await import('mammoth/mammoth.browser.js');
  try {
    const r = await mammoth.convertToHtml({ arrayBuffer: await f.arrayBuffer() });
    return { html: r.value, messages: r.messages.filter((m) => m.type === 'warning') };
  } catch { throw erreurVisiteur(t('outil.illisible'), t('outil.illisible_conseil'), 'lecture'); }
}

monterOutilFichiers(document.querySelector('[data-outil]'), {
  cle: 'word-en-pdf', t, accepte: '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  reglages(boite, [f]) {
    const format = puces(boite, { titre: t('outil.format'), nom: 'format', valeur: 'A4', choix: [{ valeur: 'A4', libelle: 'A4' }, { valeur: 'letter', libelle: t('outil.lettre') }] });
    const marge = puces(boite, { titre: t('outil.marges'), nom: 'marge', valeur: 20, choix: [{ valeur: 12, libelle: t('outil.etroites') }, { valeur: 20, libelle: t('outil.normales') }, { valeur: 25, libelle: t('outil.larges') }] });
    if (/\.doc$/i.test(f.name)) boite.append(el('p', { class: 'ro-erreur-locale', texte: t('outil.ancien_doc') }));
    return () => ({ format: format.lire(), marge: marge.lire() });
  },
  async executer([f], o, progres) {
    if (/\.doc$/i.test(f.name)) throw erreurVisiteur(t('outil.ancien_doc'), '', 'format');
    ({ html, messages: avertissements } = await convertir(f));
    progres(0.8);
    const page = STYLE(o.format, o.marge) + html;
    return {
      titre: t('outil.pret'),
      rendu(c) {
        const b = el('button', { type: 'button', class: 'ro-bouton' }, t('outil.imprimer'));
        b.addEventListener('click', () => imprimer(page, { titre: nomSans(f.name) }));
        c.append(el('p', { texte: t('outil.consigne') }), el('div', { class: 'ro-ligne-boutons' }, b));
        if (avertissements.length) c.append(el('p', { class: 'ro-aide', texte: t('outil.avertissements', { n: avertissements.length }) }));
        const cadre = el('iframe', { class: 'ro-apercu-html', sandbox: '', title: t('outil.apercu'), srcdoc: page });
        c.append(el('p', { class: 'ro-etiquette', texte: t('outil.apercu') }), cadre);
      },
      resultats: [{ nom: `${nomSans(f.name)}.html`, blob: new Blob([`<!doctype html><html><head><meta charset="utf-8"><title>${nomSans(f.name)}</title></head><body>${page}</body></html>`], { type: 'text/html' }), note: t('outil.note_html') }],
    };
  },
});
