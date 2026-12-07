// PDF en texte : le texte de chaque page lu par PDF.js (Apache-2.0). Pas de reconnaissance de caractères : un scan n'a pas de texte.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, monterOutilFichiers, el, caseACocher, nomSans, erreurVisiteur } from '../commun/commun.js';
import { ouvrirPdf } from '../commun/pdfjs.js';
import { boutonCopier } from '../commun/outil-texte.js';

const t = creerT(lireTextes());

// Reconstruit les lignes à partir des morceaux de texte de PDF.js (hasEOL, ou saut vertical).
export function lignesDe(items) {
  let s = '', y = null;
  for (const it of items) {
    const yy = it.transform ? it.transform[5] : null;
    if (y != null && yy != null && Math.abs(yy - y) > 2 && !s.endsWith('\n')) s += '\n';
    s += it.str;
    if (it.hasEOL) s += '\n';
    y = yy;
  }
  return s.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

monterOutilFichiers(document.querySelector('[data-outil]'), {
  cle: 'pdf-en-texte', t, accepte: '.pdf,application/pdf',
  reglages(boite) {
    const separer = caseACocher(boite, { libelle: t('outil.separer'), coche: true });
    return () => ({ separer: separer.checked });
  },
  async executer([f], o, progres) {
    const doc = await ouvrirPdf(new Uint8Array(await f.arrayBuffer()));
    const pages = [];
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n);
      pages.push(lignesDe((await page.getTextContent()).items));
      page.cleanup();
      progres(n / doc.numPages);
    }
    const texte = pages.map((p, i) => (o.separer ? `--- ${t('outil.page', { n: i + 1 })} ---\n${p}` : p)).join('\n\n');
    const vides = pages.filter((p) => !p).length;
    if (vides === pages.length) throw erreurVisiteur(t('outil.aucun_texte'), t('outil.aucun_texte_conseil'), 'vide');
    return {
      rendu(c) {
        const z = el('textarea', { class: 'ro-champ ro-texte', rows: '14', readonly: true, 'aria-label': t('outil.texte') });
        z.value = texte;
        c.append(el('p', { class: 'ro-etiquette', texte: t('outil.bilan', { pages: pages.length, car: texte.length.toLocaleString(document.documentElement.lang || 'fr') }) }), z, el('div', { class: 'ro-ligne-boutons' }, boutonCopier(t, () => texte)));
        if (vides) c.append(el('p', { class: 'ro-aide', texte: t('outil.pages_vides', { n: vides }) }));
      },
      resultats: [{ nom: `${nomSans(f.name)}.txt`, blob: new Blob([texte], { type: 'text/plain;charset=utf-8' }) }],
    };
  },
});
