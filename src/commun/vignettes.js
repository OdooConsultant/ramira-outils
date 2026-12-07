// Grille de vignettes des pages d'un PDF (pivoter, organiser) : rendu progressif avec pdf.js.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { el } from './commun.js';
import { ouvrirPdf, vignette } from './pdfjs.js';

// Dessine les vignettes dans `grille`. carte(i, canvas) doit renvoyer l'élément à afficher pour la page i (0-based).
export async function dessinerVignettes(fichier, grille, t, carte) {
  const attente = el('p', { class: 'ro-aide', texte: t('zone.lecture_pages') });
  grille.append(attente);
  const doc = await ouvrirPdf(new Uint8Array(await fichier.arrayBuffer()));
  attente.remove();
  const n = doc.numPages;
  const cartes = [];
  for (let i = 0; i < n; i++) {
    const place = el('div', { class: 'ro-vignette-vide' });
    const c = carte(i, place);
    cartes.push(c);
    grille.append(c);
  }
  // Rendu par petits paquets pour garder la page fluide.
  for (let i = 0; i < n; i++) {
    if (!grille.isConnected) break;
    const canvas = await vignette(doc, i + 1, 150);
    canvas.className = 'ro-vignette-img';
    cartes[i].querySelector('.ro-vignette-vide')?.replaceWith(canvas);
  }
  return { n, doc };
}
