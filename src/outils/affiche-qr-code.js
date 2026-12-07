// Affiche A4 avec un QR code : titre, QR, texte d'appel, en PDF à imprimer. Aucune mention ajoutée sur l'affiche.
// Les textes sont dessinés en image (toutes langues et écritures), le QR en carrés vectoriels (net à toute taille).
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, el, vider, puces, mesure, telecharger, canvasVersBlob } from '../commun/commun.js';
import { monterOutilTexte, champTexte, zoneTexte } from '../commun/outil-texte.js';
import { matrice, versCanvas } from '../commun/qr.js';

const t = creerT(lireTextes());
const cle = 'affiche-qr-code';
const { corps, utilise } = monterOutilTexte(document.querySelector('[data-outil]'), cle);
const contenu = champTexte(corps, { libelle: t('outil.contenu'), placeholder: 'https://www.exemple.fr/', aide: t('outil.contenu_aide'), attrs: { maxlength: '1200' } });
const titre = champTexte(corps, { libelle: t('outil.titre'), valeur: t('outil.titre_defaut'), attrs: { maxlength: '60' } });
const appel = zoneTexte(corps, { libelle: t('outil.appel'), lignes: 2, valeur: t('outil.appel_defaut'), attrs: { maxlength: '160' } });
const format = puces(corps, { titre: t('outil.format'), nom: 'format', valeur: 'a4', choix: [{ valeur: 'a4', libelle: 'A4' }, { valeur: 'a5', libelle: 'A5' }, { valeur: 'lettre', libelle: t('outil.lettre') }] });
const couleurId = 'ro-aff-c';
const couleur = el('input', { type: 'color', id: couleurId, value: '#14532d', class: 'ro-couleur' });
corps.append(el('label', { for: couleurId, class: 'ro-couleur-bloc' }, couleur, t('outil.couleur')));
const apercu = el('div', { class: 'ro-apercu-page ro-affiche' });
const erreur = el('p', { class: 'ro-erreur-locale', role: 'alert' });
const bouton = el('button', { type: 'button', class: 'ro-bouton' }, t('outil.bouton'));
corps.append(el('p', { class: 'ro-etiquette', texte: t('outil.apercu') }), apercu, erreur, el('div', { class: 'ro-ligne-boutons' }, bouton), el('p', { class: 'ro-aide', texte: t('outil.note') }));

const FORMATS = { a4: [595.28, 841.89], a5: [419.53, 595.28], lettre: [612, 792] };

// Texte sur plusieurs lignes, centré, rendu en canvas transparent (largeur max en px).
function texteImage(s, { taille, couleur: c, gras = true, largeur }) {
  const g0 = document.createElement('canvas').getContext('2d');
  const police = `${gras ? 800 : 500} ${taille}px system-ui, "Segoe UI", "Noto Sans", sans-serif`;
  g0.font = police;
  const lignes = [];
  for (const par of s.split('\n')) {
    let l = '';
    for (const mot of par.split(/(\s+)/)) { if (g0.measureText(l + mot).width > largeur && l.trim()) { lignes.push(l.trim()); l = mot.trimStart(); } else l += mot; }
    lignes.push(l.trim());
  }
  const h = Math.ceil(taille * 1.25);
  const c2 = Object.assign(document.createElement('canvas'), { width: largeur, height: Math.max(1, h * lignes.length) });
  const g = c2.getContext('2d');
  g.font = police; g.fillStyle = c; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.direction = document.documentElement.dir === 'rtl' ? 'rtl' : 'ltr';
  lignes.forEach((l, i) => g.fillText(l, largeur / 2, h * i + h / 2));
  return c2;
}

function lire() {
  const v = contenu.value.trim();
  if (!v) throw new Error(t('outil.vide'));
  let m;
  try { m = matrice(v, 'Q'); } catch { throw new Error(t('zone.trop_long')); }
  return { m, titre: titre.value.trim(), appel: appel.value.trim(), format: format.lire(), couleur: couleur.value };
}

function dessinerApercu() {
  vider(apercu); erreur.textContent = '';
  let o;
  try { o = lire(); } catch (e) { if (contenu.value.trim()) erreur.textContent = e.message; return; }
  const [W, H] = FORMATS[o.format];
  const k = 300 / W;
  const c = Object.assign(document.createElement('canvas'), { width: 300, height: Math.round(H * k) });
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  composer(g, o, W, H, k);
  c.setAttribute('role', 'img'); c.setAttribute('aria-label', t('outil.apercu'));
  apercu.append(c);
}

// Mise en page commune à l'aperçu (canvas) : titre en haut, QR au centre, appel dessous.
function composer(g, o, W, H, k) {
  g.fillStyle = o.couleur; g.fillRect(0, 0, W * k, 10 * k);
  if (o.titre) { const im = texteImage(o.titre, { taille: 44 * k * 4, couleur: o.couleur, largeur: (W - 80) * k * 4 }); g.drawImage(im, 40 * k, 60 * k, im.width / 4, im.height / 4); }
  const cote = Math.min(W - 140, H * 0.5);
  const q = versCanvas(o.m, { taille: 1024, marge: 2 });
  g.imageSmoothingEnabled = false;
  g.drawImage(q, ((W - cote) / 2) * k, (H * 0.25) * k, cote * k, cote * k);
  if (o.appel) { const im = texteImage(o.appel, { taille: 24 * k * 4, couleur: '#10231a', gras: false, largeur: (W - 100) * k * 4 }); g.drawImage(im, 50 * k, (H * 0.25 + cote + 30) * k, im.width / 4, im.height / 4); }
}

bouton.addEventListener('click', async () => {
  erreur.textContent = '';
  let o;
  try { o = lire(); } catch (e) { erreur.textContent = e.message; return; }
  utilise();
  const { PDFDocument, rgb } = await import('pdf-lib');
  const [W, H] = FORMATS[o.format];
  const doc = await PDFDocument.create();
  doc.setTitle(o.titre || 'QR'); doc.setProducer(''); doc.setCreator('');
  const p = doc.addPage([W, H]);
  const hex = (h) => rgb(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255);
  p.drawRectangle({ x: 0, y: H - 10, width: W, height: 10, color: hex(o.couleur) });
  const poser = async (im, x, yHaut, echelle) => { const png = await doc.embedPng(await (await canvasVersBlob(im, 'image/png')).arrayBuffer()); p.drawImage(png, { x, y: H - yHaut - im.height / echelle, width: im.width / echelle, height: im.height / echelle }); };
  if (o.titre) await poser(texteImage(o.titre, { taille: 44 * 4, couleur: o.couleur, largeur: (W - 80) * 4 }), 40, 60, 4);
  const cote = Math.min(W - 140, H * 0.5);
  const total = o.m.n + 4, mod = cote / total, x0 = (W - cote) / 2, y0 = H - H * 0.25;
  for (let l = 0; l < o.m.n; l++) for (let c = 0; c < o.m.n; c++) if (o.m.sombre(l, c)) p.drawRectangle({ x: x0 + (c + 2) * mod, y: y0 - (l + 3) * mod, width: mod + 0.05, height: mod + 0.05, color: rgb(0, 0, 0) });
  if (o.appel) await poser(texteImage(o.appel, { taille: 24 * 4, couleur: '#10231a', gras: false, largeur: (W - 100) * 4 }), 50, H * 0.25 + cote + 30, 4);
  telecharger(new Blob([await doc.save()], { type: 'application/pdf' }), `affiche-qr-${o.format}.pdf`);
  mesure('outil_telecharge', { outil: cle });
});
[contenu, titre, appel, couleur].forEach((x) => x.addEventListener('input', dessinerApercu));
format.groupe.addEventListener('change', dessinerApercu);
dessinerApercu();
