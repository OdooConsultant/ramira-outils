// Générateur de code-barres EAN-13, EAN-8, UPC-A, Code 128 : PNG ou SVG. Encodeur écrit pour Ramira (commun/codebarres.js).
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, el, vider, puces, curseur, telecharger, mesure, icone, canvasVersBlob, caseACocher } from '../commun/commun.js';
import { preparerGs1, barres, versSvg } from '../commun/codebarres.js';

const t = creerT(lireTextes());
const racine = document.querySelector('[data-outil]');
vider(racine);
racine.classList.add('ro-outil');
mesure('outil_vu', { outil: 'generateur-code-barres', langue: document.documentElement.lang });
const reglages = el('div', { class: 'ro-qr-reglages' });
const type = puces(reglages, { titre: t('outil.type'), nom: 'type', valeur: 'ean13', choix: [
  { valeur: 'ean13', libelle: 'EAN-13' }, { valeur: 'ean8', libelle: 'EAN-8' }, { valeur: 'upca', libelle: 'UPC-A' }, { valeur: 'code128', libelle: 'Code 128' }] });
const id = 'ro-cb';
const saisie = el('input', { id, class: 'ro-champ', autocomplete: 'off', spellcheck: 'false', value: '376123450001' });
const aide = el('p', { class: 'ro-aide' });
reglages.append(el('label', { for: id, class: 'ro-etiquette', texte: t('outil.valeur') }), saisie, aide);
const module = curseur(reglages, { libelle: t('outil.epaisseur'), min: 1, max: 6, valeur: 3, format: (v) => `${v} px` });
const hauteur = curseur(reglages, { libelle: t('outil.hauteur'), min: 30, max: 200, valeur: 90, format: (v) => `${v} px` });
const texteSous = caseACocher(reglages, { libelle: t('outil.texte_sous'), coche: true });
const message = el('p', { class: 'ro-erreur-locale', role: 'alert' });
reglages.append(message);
const apercu = el('div', { class: 'ro-cb-apercu', role: 'img', 'aria-label': t('outil.apercu') });
const bPng = el('button', { type: 'button', class: 'ro-bouton' }, icone('telecharger', 20), t('zone.png'));
const bSvg = el('button', { type: 'button', class: 'ro-bouton2' }, icone('telecharger', 20), t('zone.svg'));
racine.append(el('div', { class: 'ro-qr' }, reglages, el('div', { class: 'ro-qr-sortie' }, apercu, el('div', { class: 'ro-ligne-boutons' }, bPng, bSvg), el('p', { class: 'ro-aide', texte: t('outil.tester') }))));

let svg = null, nom = 'code-barres';
function dessiner() {
  message.textContent = ''; svg = null; vider(apercu);
  bPng.disabled = bSvg.disabled = true;
  const ty = type.lire();
  aide.textContent = t(`outil.aide_${ty}`);
  const v = saisie.value.trim();
  if (!v) return;
  let code = v;
  try {
    if (ty !== 'code128') {
      const r = preparerGs1(ty, v);
      code = r.code;
      if (r.ajoute) message.textContent = t('outil.cle_ajoutee', { cle: code.slice(-1) });
    }
    const suite = barres(ty, code);
    svg = versSvg(suite, { module: Number(module.value), hauteur: Number(hauteur.value), texte: texteSous.checked ? code : '' });
    nom = `${ty}-${code.replace(/[^A-Za-z0-9-]/g, '').slice(0, 30) || 'code'}`;
  } catch (e) {
    message.textContent = t(`outil.erreur_${e.code || 'chiffres'}`, { long: e.long, attendu: e.attendu, ch: e.ch });
    return;
  }
  apercu.innerHTML = svg;
  bPng.disabled = bSvg.disabled = false;
}
[saisie, module, hauteur].forEach((x) => x.addEventListener('input', dessiner));
texteSous.addEventListener('change', dessiner);
type.groupe.addEventListener('change', () => {
  const ex = { ean13: '376123450001', ean8: '9638507', upca: '03600029145', code128: 'RAMIRA-2026' }[type.lire()];
  saisie.value = ex; dessiner();
});
bSvg.addEventListener('click', () => { if (svg) { telecharger(new Blob([svg], { type: 'image/svg+xml' }), `${nom}.svg`); mesure('outil_telecharge', { outil: 'generateur-code-barres', format: 'svg' }); } });
bPng.addEventListener('click', async () => {
  if (!svg) return;
  const img = new Image();
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  await new Promise((r, j) => { img.onload = r; img.onerror = j; img.src = url; });
  const c = Object.assign(document.createElement('canvas'), { width: img.width * 2, height: img.height * 2 });
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(img, 0, 0, c.width, c.height);
  URL.revokeObjectURL(url);
  telecharger(await canvasVersBlob(c, 'image/png'), `${nom}.png`);
  mesure('outil_telecharge', { outil: 'generateur-code-barres', format: 'png' });
});
dessiner();
