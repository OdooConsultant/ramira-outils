// Panneau commun des QR « à formulaire » (Wi-Fi, carte de visite, paiement SEPA) : champs à gauche, aperçu à droite.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { el, vider, telecharger, mesure, icone, canvasVersBlob } from './commun.js';
import { matrice, versCanvas, versSvg } from './qr.js';

// cfg = { cle, t, construire(conteneurChamps, maj) -> () => ({ texte, erreur }), nomFichier, niveau }
export function monterOutilQr(racine, cfg) {
  const { t } = cfg;
  vider(racine);
  racine.classList.add('ro-outil');
  mesure('outil_vu', { outil: cfg.cle, langue: document.documentElement.lang });
  const champs = el('div', { class: 'ro-qr-reglages' });
  const apercu = el('div', { class: 'ro-qr-apercu', role: 'img', 'aria-label': 'QR code' });
  const message = el('p', { class: 'ro-erreur-locale', role: 'alert' });
  const bPng = el('button', { type: 'button', class: 'ro-bouton' }, icone('telecharger', 20), t('zone.png'));
  const bSvg = el('button', { type: 'button', class: 'ro-bouton2' }, icone('telecharger', 20), t('zone.svg'));
  const contenu = el('details', { class: 'ro-details' }, el('summary', { texte: t('zone.contenu_qr') }), el('pre', { class: 'ro-pre' }));
  let minuterie;
  const maj = () => { clearTimeout(minuterie); minuterie = setTimeout(dessiner, 150); };
  const lire = cfg.construire(champs, maj);
  champs.append(message);
  racine.append(el('div', { class: 'ro-qr' }, champs,
    el('div', { class: 'ro-qr-sortie' }, apercu, el('div', { class: 'ro-ligne-boutons' }, bPng, bSvg), contenu,
      cfg.note ? el('p', { class: 'ro-aide', texte: cfg.note }) : null)));
  let courant = null;
  function dessiner() {
    message.textContent = '';
    vider(apercu);
    courant = null;
    bPng.disabled = bSvg.disabled = true;
    const { texte, erreur } = lire();
    contenu.querySelector('pre').textContent = texte || '';
    if (erreur) { message.textContent = erreur; return; }
    if (!texte) return;
    try { courant = matrice(texte, cfg.niveau || 'M'); } catch { message.textContent = t('zone.trop_long'); return; }
    apercu.append(versCanvas(courant, { taille: 360 }));
    bPng.disabled = bSvg.disabled = false;
  }
  bPng.addEventListener('click', async () => {
    if (!courant) return;
    telecharger(await canvasVersBlob(versCanvas(courant, { taille: 1024 }), 'image/png'), `${cfg.nomFichier || cfg.cle}.png`);
    mesure('outil_telecharge', { outil: cfg.cle, format: 'png' });
  });
  bSvg.addEventListener('click', () => {
    if (!courant) return;
    telecharger(new Blob([versSvg(courant)], { type: 'image/svg+xml' }), `${cfg.nomFichier || cfg.cle}.svg`);
    mesure('outil_telecharge', { outil: cfg.cle, format: 'svg' });
  });
  dessiner();
  return { dessiner };
}

// Champ texte simple avec étiquette, branché sur maj.
export function champQr(conteneur, maj, { libelle, type = 'text', valeur = '', attrs = {}, aide }) {
  const id = 'ro-' + Math.random().toString(36).slice(2, 8);
  const input = el('input', { id, type, class: 'ro-champ', autocomplete: 'off', ...attrs });
  input.value = valeur;
  input.addEventListener('input', maj);
  conteneur.append(el('div', { class: 'ro-champ-bloc' }, el('label', { for: id, class: 'ro-etiquette', texte: libelle }), input, aide ? el('p', { class: 'ro-aide', texte: aide }) : null));
  return input;
}
