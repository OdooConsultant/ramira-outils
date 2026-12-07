// Enregistrer sa voix : micro du navigateur, MediaRecorder, écoute puis téléchargement (format du navigateur, ou WAV).
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, el, vider, mesure, telecharger, caseACocher } from '../commun/commun.js';
import { monterOutilTexte } from '../commun/outil-texte.js';
import { enregistrer, chrono } from '../commun/enregistreur.js';
import { versWav } from '../commun/wav.js';

const t = creerT(lireTextes());
const cle = 'enregistrer-voix';
const { corps, utilise } = monterOutilTexte(document.querySelector('[data-outil]'), cle);
const reduction = caseACocher(corps, { libelle: t('outil.reduction'), coche: true });
const temps = el('p', { class: 'ro-chrono', 'aria-live': 'off', texte: '00:00' });
const niveau = el('div', { class: 'ro-niveau', 'aria-hidden': 'true' }, el('span'));
const demarrer = el('button', { type: 'button', class: 'ro-bouton' }, t('outil.demarrer'));
const pauseB = el('button', { type: 'button', class: 'ro-bouton2', hidden: true }, t('outil.pause'));
const stop = el('button', { type: 'button', class: 'ro-bouton2', hidden: true }, t('outil.arreter'));
const etat = el('div', { 'aria-live': 'polite' });
const resultat = el('div');
corps.append(temps, niveau, el('div', { class: 'ro-ligne-boutons' }, demarrer, pauseB, stop), etat, resultat, el('p', { class: 'ro-aide', texte: t('outil.note') }));

let session = null, analyse = null;
demarrer.addEventListener('click', async () => {
  vider(etat); vider(resultat);
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) { etat.append(el('p', { class: 'ro-erreur-locale', texte: t('outil.non_pris_en_charge') })); return; }
  let flux;
  try { flux = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: reduction.checked, noiseSuppression: reduction.checked, autoGainControl: reduction.checked } }); } catch (e) {
    etat.append(el('p', { class: 'ro-erreur-locale', texte: t(e?.name === 'NotAllowedError' ? 'outil.refuse' : 'outil.pas_de_micro') })); return;
  }
  utilise();
  const ctx = new AudioContext();
  const an = ctx.createAnalyser(); an.fftSize = 512;
  ctx.createMediaStreamSource(flux).connect(an);
  const d = new Uint8Array(an.fftSize);
  const boucle = () => { if (!session) return; an.getByteTimeDomainData(d); let m = 0; for (const v of d) m = Math.max(m, Math.abs(v - 128)); niveau.firstChild.style.width = `${Math.min(100, (m / 128) * 140)}%`; analyse = requestAnimationFrame(boucle); };
  session = enregistrer(flux, {
    surTemps: (s) => { temps.textContent = chrono(s); },
    surFin: (blob, ext, duree) => {
      cancelAnimationFrame(analyse); ctx.close(); session = null; niveau.firstChild.style.width = '0';
      demarrer.hidden = false; pauseB.hidden = true; stop.hidden = true;
      afficher(blob, ext, duree);
    },
  });
  boucle();
  demarrer.hidden = true; pauseB.hidden = false; stop.hidden = false;
});
pauseB.addEventListener('click', () => { const e = session?.pause(); pauseB.textContent = t(e === 'paused' ? 'outil.reprendre' : 'outil.pause'); });
stop.addEventListener('click', () => session?.arreter());

function afficher(blob, ext, duree) {
  const url = URL.createObjectURL(blob);
  const nom = `voix-${new Date().toISOString().slice(0, 16).replace(/[T:]/g, '-')}`;
  const wav = el('button', { type: 'button', class: 'ro-bouton2' }, t('outil.telecharger_wav'));
  wav.addEventListener('click', async () => {
    const ctx = new AudioContext();
    const buf = await ctx.decodeAudioData(await blob.arrayBuffer());
    telecharger(versWav(buf), `${nom}.wav`); ctx.close(); mesure('outil_telecharge', { outil: cle });
  });
  resultat.append(el('p', { class: 'ro-pret', texte: t('outil.pret', { duree: chrono(duree) }) }), el('audio', { controls: true, src: url, class: 'ro-lecteur' }),
    el('div', { class: 'ro-ligne-boutons' }, el('button', { type: 'button', class: 'ro-bouton', onclick: () => { telecharger(blob, `${nom}.${ext}`); mesure('outil_telecharge', { outil: cle }); } }, t('outil.telecharger', { ext: ext.toUpperCase() })), wav));
}
