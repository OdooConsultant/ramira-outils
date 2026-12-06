// Générateur de QR code : le code contient directement le lien ou le texte. Il ne s'éteint jamais.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, el, vider, telecharger, mesure, puces, icone, canvasVersBlob } from '../commun/commun.js';
import { matrice, versCanvas, versSvg } from '../commun/qr.js';

const t = creerT(lireTextes());
const racine = document.querySelector('[data-outil]');
vider(racine);
racine.classList.add('ro-outil');
mesure('outil_vu', { outil: 'generateur-qr-code', langue: document.documentElement.lang });

const id = 'ro-qr-texte';
const zone = el('textarea', { id, class: 'ro-champ ro-texte', rows: '3', placeholder: t('outil.contenu_placeholder'), maxlength: '2900' });
zone.value = 'https://';
const couleur = el('input', { type: 'color', value: '#000000', id: 'ro-qr-c', class: 'ro-couleur' });
const fond = el('input', { type: 'color', value: '#ffffff', id: 'ro-qr-f', class: 'ro-couleur' });
const reglages = el('div', { class: 'ro-reglages' });
const taille = puces(reglages, { titre: t('outil.taille'), nom: 'taille', valeur: 1024, choix: [{ valeur: 512, libelle: '512 px' }, { valeur: 1024, libelle: '1024 px' }, { valeur: 2048, libelle: '2048 px' }] });
const niveau = puces(reglages, { titre: t('outil.correction'), nom: 'ec', valeur: 'M', choix: ['L', 'M', 'Q', 'H'].map((v) => ({ valeur: v, libelle: t(`outil.correction_${v.toLowerCase()}`) })) });
const apercu = el('div', { class: 'ro-qr-apercu', role: 'img', 'aria-label': 'QR code' });
const message = el('p', { class: 'ro-erreur-locale', role: 'alert' });
const bPng = el('button', { type: 'button', class: 'ro-bouton' }, icone('telecharger', 20), t('outil.png'));
const bSvg = el('button', { type: 'button', class: 'ro-bouton2' }, icone('telecharger', 20), t('outil.svg'));

racine.append(el('div', { class: 'ro-qr' },
  el('div', { class: 'ro-qr-reglages' },
    el('label', { for: id, class: 'ro-etiquette', texte: t('outil.contenu') }), zone,
    el('div', { class: 'ro-couleurs' },
      el('label', { for: 'ro-qr-c', class: 'ro-couleur-bloc' }, couleur, t('outil.couleur')),
      el('label', { for: 'ro-qr-f', class: 'ro-couleur-bloc' }, fond, t('outil.fond'))),
    reglages, message),
  el('div', { class: 'ro-qr-sortie' }, apercu, el('div', { class: 'ro-ligne-boutons' }, bPng, bSvg), el('p', { class: 'ro-aide', texte: t('outil.jamais_eteint') }))));

let courant = null;
function dessiner() {
  message.textContent = '';
  const texte = zone.value.trim();
  vider(apercu);
  courant = null;
  bPng.disabled = bSvg.disabled = true;
  if (!texte) return;
  try {
    courant = matrice(texte, niveau.lire());
  } catch {
    message.textContent = t('outil.trop_long');
    return;
  }
  apercu.append(versCanvas(courant, { taille: 360, couleur: couleur.value, fond: fond.value }));
  bPng.disabled = bSvg.disabled = false;
}
let minuterie;
const plusTard = () => { clearTimeout(minuterie); minuterie = setTimeout(dessiner, 120); };
[zone, couleur, fond].forEach((x) => x.addEventListener('input', plusTard));
[taille.groupe, niveau.groupe].forEach((g) => g.addEventListener('change', dessiner));
bPng.addEventListener('click', async () => {
  if (!courant) return;
  const blob = await canvasVersBlob(versCanvas(courant, { taille: taille.lire(), couleur: couleur.value, fond: fond.value }), 'image/png');
  telecharger(blob, 'qr-code.png');
  mesure('outil_telecharge', { outil: 'generateur-qr-code', format: 'png' });
});
bSvg.addEventListener('click', () => {
  if (!courant) return;
  telecharger(new Blob([versSvg(courant, { couleur: couleur.value, fond: fond.value })], { type: 'image/svg+xml' }), 'qr-code.svg');
  mesure('outil_telecharge', { outil: 'generateur-qr-code', format: 'svg' });
});
dessiner();
