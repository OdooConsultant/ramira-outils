// Mise en page PDF des blocs d'un modèle (modeles.js) avec pdf-lib (MIT) : A4, marges de 2,5 cm, Helvetica 11,
// retour à la ligne au mot, pages suivantes si besoin. Le texte reste du vrai texte (sélectionnable, lisible par les lecteurs d'écran).
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { texteLigne } from './modeles.js';

const A4 = [595.28, 841.89];
const MARGE = 70.87; // 2,5 cm
const TAILLE = 11;
const INTERLIGNE = 15.5;
const RETRAIT = 241; // 8,5 cm, comme dans le Word

// Caractères connus des polices standard (WinAnsi) ; les autres sont remplacés pour ne jamais faire échouer le PDF.
const WINANSI_EN_PLUS = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ';
export function nettoyerWinAnsi(s) {
  return String(s)
    .replace(/[    ]/g, ' ')
    .replace(/[‐‑‒]/g, '-')
    .replace(/[′]/g, '’')
    .replace(/[^\x20-\x7e\xa0-\xff]/g, (c) => (WINANSI_EN_PLUS.includes(c) ? c : c === '\t' ? ' ' : '?'));
}

// Coupe un texte en lignes de largeur max (au mot ; un mot trop long est coupé).
export function couperLignes(texte, largeurMax, mesurer) {
  const mots = texte.split(/ +/);
  const lignes = [];
  let ligne = '';
  for (let mot of mots) {
    while (mesurer(mot) > largeurMax && mot.length > 1) {
      let n = mot.length - 1;
      while (n > 1 && mesurer(mot.slice(0, n)) > largeurMax) n--;
      if (ligne) { lignes.push(ligne); ligne = ''; }
      lignes.push(mot.slice(0, n));
      mot = mot.slice(n);
    }
    const essai = ligne ? `${ligne} ${mot}` : mot;
    if (mesurer(essai) <= largeurMax || !ligne) ligne = essai;
    else { lignes.push(ligne); ligne = mot; }
  }
  lignes.push(ligne);
  return lignes;
}

// lib = module pdf-lib (chargé à la demande dans le navigateur, importé directement dans les tests).
export async function documentPdf(blocs, lib, { titre = 'Document' } = {}) {
  const { PDFDocument, StandardFonts, rgb } = lib;
  const doc = await PDFDocument.create();
  doc.setTitle(nettoyerWinAnsi(titre));
  doc.setLanguage('fr-FR');
  doc.setProducer('Ramira (ramira.fr/outils)');
  doc.setCreator('Ramira (ramira.fr/outils)');
  const normal = await doc.embedFont(StandardFonts.Helvetica);
  const gras = await doc.embedFont(StandardFonts.HelveticaBold);
  const noir = rgb(0.07, 0.07, 0.07);
  let page = doc.addPage(A4);
  let y = A4[1] - MARGE;
  const nouvellePage = () => { page = doc.addPage(A4); y = A4[1] - MARGE; };

  for (const bloc of blocs) {
    const z = bloc.zone;
    const x0 = z === 'destinataire' || z === 'lieu-date' || z === 'signature' ? MARGE + RETRAIT : MARGE;
    const largeur = A4[0] - MARGE - x0;
    if (z === 'signature') y -= INTERLIGNE * 2;
    if (z === 'titre') y -= INTERLIGNE;
    bloc.lignes.forEach((l, i) => {
      let texte = nettoyerWinAnsi(texteLigne(l));
      let police = normal;
      let prefixe = '';
      if (z === 'titre') { texte = texte.toUpperCase(); police = gras; }
      if (z === 'objet' && i === 0) { prefixe = 'Objet : '; police = gras; }
      const taille = z === 'titre' ? 13 : TAILLE;
      const mesurer = (s) => police.widthOfTextAtSize(s, taille);
      const morceaux = couperLignes(prefixe + texte, largeur, mesurer);
      for (const m of morceaux) {
        if (y < MARGE + INTERLIGNE) nouvellePage();
        const x = z === 'titre' ? (A4[0] - mesurer(m)) / 2 : x0;
        page.drawText(m, { x, y: y - taille, size: taille, font: police, color: noir });
        y -= INTERLIGNE;
      }
    });
    y -= z === 'titre' ? INTERLIGNE * 1.5 : INTERLIGNE * 0.9;
  }
  return doc.save();
}
