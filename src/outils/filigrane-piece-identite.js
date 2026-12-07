// Filigrane sur la copie d'une pièce d'identité : texte répété en travers de toute l'image (destinataire, motif, date).
// L'image produite est neuve : les données cachées de la photo (EXIF, GPS) ne sont pas recopiées.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, monterOutilFichiers, el, champ, curseur } from '../commun/commun.js';
import { bitmapDe, enregistrer } from '../commun/image-sortie.js';

const t = creerT(lireTextes());
const date = new Date().toLocaleDateString('fr-FR');

// Dessine le texte en bandes obliques qui couvrent toute l'image (aucune zone libre assez grande pour être recadrée).
export function poser(g, L, H, o) {
  const taille = Math.max(12, Math.round((Math.min(L, H) * o.taille) / 100));
  g.save();
  g.globalAlpha = o.opacite;
  g.fillStyle = o.couleur;
  g.font = `600 ${taille}px system-ui, "Segoe UI", "Noto Sans", sans-serif`;
  g.textBaseline = 'middle';
  g.translate(L / 2, H / 2);
  g.rotate((-30 * Math.PI) / 180);
  const diag = Math.hypot(L, H);
  const motif = `${o.texte}     `;
  const larg = Math.max(g.measureText(motif).width, 1);
  const pas = taille * (o.serre ? 2.2 : 3.4);
  let ligne = 0;
  for (let y = -diag / 2; y <= diag / 2; y += pas, ligne++) {
    const decal = (ligne % 2) * (larg / 2);
    for (let x = -diag / 2 - larg + decal; x <= diag / 2; x += larg) g.fillText(motif, x, y);
  }
  g.restore();
}

monterOutilFichiers(document.querySelector('[data-outil]'), {
  cle: 'filigrane-piece-identite', t, accepte: 'image/*,.heic,.heif',
  reglages(boite, [f]) {
    const texte = champ(boite, { libelle: t('outil.texte'), valeur: t('outil.texte_defaut', { date }), attrs: { maxlength: '120' } });
    boite.append(el('p', { class: 'ro-aide', texte: t('outil.texte_aide') }));
    const taille = curseur(boite, { libelle: t('outil.taille'), min: 3, max: 12, valeur: 6, format: (v) => `${v} %` });
    const opacite = curseur(boite, { libelle: t('outil.opacite'), min: 20, max: 80, valeur: 45, format: (v) => `${v} %` });
    const couleurId = 'ro-fpi-c';
    const couleur = el('input', { type: 'color', id: couleurId, value: '#7a7a7a', class: 'ro-couleur' });
    boite.append(el('label', { for: couleurId, class: 'ro-couleur-bloc' }, couleur, t('outil.couleur')));
    const serreId = 'ro-fpi-s';
    const serre = el('input', { type: 'checkbox', id: serreId, class: 'ro-case' });
    serre.checked = true;
    boite.append(el('div', { class: 'ro-case-bloc' }, serre, el('label', { for: serreId, texte: t('outil.serre') })));
    const apercu = el('div', { class: 'ro-apercu-page' });
    boite.append(el('p', { class: 'ro-etiquette', texte: t('outil.apercu') }), apercu);
    let bmp = null;
    const lire = () => ({ texte: texte.value.trim(), taille: Number(taille.value), opacite: Number(opacite.value) / 100, couleur: couleur.value, serre: serre.checked });
    const dessiner = () => {
      if (!bmp) return;
      const echelle = Math.min(1, 640 / bmp.width);
      const c = Object.assign(document.createElement('canvas'), { width: Math.round(bmp.width * echelle), height: Math.round(bmp.height * echelle) });
      const g = c.getContext('2d');
      g.drawImage(bmp, 0, 0, c.width, c.height);
      const o = lire();
      if (o.texte) poser(g, c.width, c.height, o);
      c.setAttribute('role', 'img'); c.setAttribute('aria-label', t('outil.apercu'));
      apercu.replaceChildren(c);
    };
    [texte, taille, opacite, couleur].forEach((x) => x.addEventListener('input', dessiner));
    serre.addEventListener('change', dessiner);
    bitmapDe(f).then((b) => { bmp = b; dessiner(); }).catch(() => { apercu.textContent = t('outil.apercu_impossible'); });
    return () => { const o = lire(); if (!o.texte) throw new Error(t('outil.texte_vide')); return o; };
  },
  async executer([f], o, progres) {
    const bmp = await bitmapDe(f);
    progres(0.4);
    // Au plus 2 500 px de large : assez pour lire la pièce, pas assez pour une réutilisation en haute définition.
    const echelle = Math.min(1, 2500 / bmp.width);
    const c = Object.assign(document.createElement('canvas'), { width: Math.round(bmp.width * echelle), height: Math.round(bmp.height * echelle) });
    const g = c.getContext('2d');
    g.drawImage(bmp, 0, 0, c.width, c.height);
    poser(g, c.width, c.height, o);
    progres(0.8);
    const r = await enregistrer(c, f, 'jpg', 0.85, '-filigrane');
    return { resultats: [{ ...r, note: t('outil.note_exif') }] };
  },
});
