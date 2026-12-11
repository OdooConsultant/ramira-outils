// Petit document PDF A4 fait dans le navigateur avec pdf-lib (MIT) : titres, paragraphes, tableaux, QR code, image.
// Sert au tableau d'amortissement (crédit, leasing) et aux lettres de relance. Police Helvetica standard (alphabet latin).
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only

// Caractères que la police standard sait écrire (WinAnsi). Les autres deviennent un équivalent ou « ? ».
const WINANSI_EN_PLUS = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ';
export function nettoyer(s) {
  return String(s ?? '')
    .replace(/[    ]/g, ' ')
    .replace(/[‐‑]/g, '-')
    .replace(/[^\n\x20-\x7e\xa0-\xff]/g, (c) => (WINANSI_EN_PLUS.includes(c) ? c : '?'));
}

// Coupe un texte en lignes qui tiennent dans « largeur » points.
export function couper(texte, police, taille, largeur) {
  const lignes = [];
  for (const para of nettoyer(texte).split('\n')) {
    let ligne = '';
    for (const mot of para.split(' ')) {
      const essai = ligne ? `${ligne} ${mot}` : mot;
      if (police.widthOfTextAtSize(essai, taille) <= largeur || !ligne) ligne = essai;
      else { lignes.push(ligne); ligne = mot; }
    }
    lignes.push(ligne);
  }
  return lignes;
}

// blocs : [{ type: 'titre'|'para'|'petit'|'espace'|'tableau'|'qr'|'image'|'deux-colonnes', ... }]
// mention : texte court en petit en bas de chaque page (mention « simulation », voir simulation.js).
export async function documentPdf(blocs, { titre = 'Document', auteur = 'Ramira outils', pied = '', mention = '' } = {}) {
  const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
  const doc = await PDFDocument.create();
  doc.setTitle(nettoyer(titre)); doc.setAuthor(nettoyer(auteur)); doc.setProducer('ramira.fr/outils (pdf-lib)'); doc.setCreator('ramira.fr/outils');
  const normale = await doc.embedFont(StandardFonts.Helvetica);
  const grasse = await doc.embedFont(StandardFonts.HelveticaBold);
  const L = 595.28, H = 841.89, marge = 56, largeur = L - 2 * marge;
  const encre = rgb(0.1, 0.12, 0.14), gris = rgb(0.4, 0.43, 0.45), trait = rgb(0.8, 0.82, 0.84);
  let page, y;
  const nouvelle = () => { page = doc.addPage([L, H]); y = H - marge; };
  const place = (h) => { if (y - h < marge + 20) nouvelle(); };
  const ecrire = (texte, { taille = 11, gras = false, couleur = encre, x = marge, l = largeur, interligne = 1.35, droite = false } = {}) => {
    const police = gras ? grasse : normale;
    for (const ligne of couper(texte, police, taille, l)) {
      place(taille * interligne);
      const w = police.widthOfTextAtSize(ligne, taille);
      page.drawText(ligne, { x: droite ? x + l - w : x, y: y - taille, size: taille, font: police, color: couleur });
      y -= taille * interligne;
    }
  };
  nouvelle();
  for (const b of blocs) {
    if (b.type === 'titre') { y -= 4; ecrire(b.texte, { taille: b.taille || 16, gras: true }); y -= 6; }
    else if (b.type === 'para') { ecrire(b.texte, { taille: b.taille || 11, gras: b.gras, droite: b.droite }); y -= b.apres ?? 8; }
    else if (b.type === 'petit') { ecrire(b.texte, { taille: 8.5, couleur: gris }); y -= 6; }
    else if (b.type === 'espace') { y -= b.h || 12; }
    else if (b.type === 'deux-colonnes') {
      // Expéditeur à gauche, destinataire à droite (lettre).
      const haut = y;
      ecrire(b.gauche, { l: largeur / 2 - 10 });
      const basG = y; y = haut;
      ecrire(b.droite, { x: marge + largeur / 2 + 20, l: largeur / 2 - 20 });
      y = Math.min(basG, y) - 10;
    } else if (b.type === 'tableau') {
      const cols = b.entete.length;
      const w = b.largeurs || Array(cols).fill(largeur / cols);
      const ligne = (cellules, gras) => {
        place(16);
        let x = marge;
        cellules.forEach((c, i) => {
          const police = gras ? grasse : normale;
          const s = nettoyer(c);
          const tw = police.widthOfTextAtSize(s, 8.5);
          const droite = i > 0; // première colonne à gauche, chiffres à droite
          page.drawText(s, { x: droite ? x + w[i] - tw - 4 : x + 2, y: y - 11, size: 8.5, font: police, color: encre });
          x += w[i];
        });
        y -= 15;
        page.drawLine({ start: { x: marge, y: y + 2 }, end: { x: marge + largeur, y: y + 2 }, thickness: 0.4, color: trait });
      };
      ligne(b.entete, true);
      for (const l of b.lignes) { if (y - 16 < marge + 20) { nouvelle(); ligne(b.entete, true); } ligne(l, false); }
      y -= 8;
    } else if (b.type === 'qr') {
      // b.matrice = { n, sombre(l, c) } (src/commun/qr.js), dessinée en carrés : net à toutes les tailles.
      const cote = b.cote || 110, m = b.matrice, k = cote / (m.n + 8);
      place(cote + (b.legende ? 14 : 0));
      const x0 = b.droite ? marge + largeur - cote : marge;
      for (let l = 0; l < m.n; l++) for (let c = 0; c < m.n; c++) if (m.sombre(l, c)) page.drawRectangle({ x: x0 + (c + 4) * k, y: y - (l + 5) * k, width: k + 0.02, height: k + 0.02, color: rgb(0, 0, 0) });
      y -= cote;
      if (b.legende) ecrire(b.legende, { taille: 8.5, couleur: gris, x: x0, l: Math.max(cote, 200) });
      y -= 6;
    } else if (b.type === 'image') {
      const img = b.png ? await doc.embedPng(b.octets) : await doc.embedJpg(b.octets);
      const w = Math.min(b.largeur || 160, largeur), h = (img.height / img.width) * w;
      place(h);
      page.drawImage(img, { x: b.droite ? marge + largeur - w : marge, y: y - h, width: w, height: h });
      y -= h + 6;
    }
  }
  const pages = doc.getPages();
  const lignesMention = mention ? couper(mention, normale, 7, largeur) : [];
  pages.forEach((p, i) => {
    const bas = pied ? 31 : 22; // dernière ligne de la mention, au-dessus de la ligne « pied »
    lignesMention.forEach((l, k) => p.drawText(l, { x: marge, y: bas + (lignesMention.length - 1 - k) * 9, size: 7, font: normale, color: gris }));
    if (pied) p.drawText(nettoyer(`${pied} · ${i + 1}/${pages.length}`), { x: marge, y: 22, size: 7.5, font: normale, color: gris });
  });
  return new Blob([await doc.save()], { type: 'application/pdf' });
}
