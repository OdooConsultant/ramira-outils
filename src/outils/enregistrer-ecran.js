// Enregistrer son écran : partage d'écran du navigateur (getDisplayMedia), son du système et micro en option, MediaRecorder.
// Sur téléphone, la plupart des navigateurs ne permettent pas le partage d'écran : l'outil le dit.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, el, vider, mesure, telecharger, caseACocher } from '../commun/commun.js';
import { monterOutilTexte } from '../commun/outil-texte.js';
import { enregistrer, chrono } from '../commun/enregistreur.js';

const t = creerT(lireTextes());
const cle = 'enregistrer-ecran';
const { corps, utilise } = monterOutilTexte(document.querySelector('[data-outil]'), cle);
const possible = !!(navigator.mediaDevices?.getDisplayMedia && window.MediaRecorder);
const son = caseACocher(corps, { libelle: t('outil.son_systeme'), coche: true });
const micro = caseACocher(corps, { libelle: t('outil.micro') });
const temps = el('p', { class: 'ro-chrono', texte: '00:00' });
const demarrer = el('button', { type: 'button', class: 'ro-bouton', disabled: !possible }, t('outil.demarrer'));
const pauseB = el('button', { type: 'button', class: 'ro-bouton2', hidden: true }, t('outil.pause'));
const stop = el('button', { type: 'button', class: 'ro-bouton2', hidden: true }, t('outil.arreter'));
const etat = el('div', { 'aria-live': 'polite' });
const resultat = el('div');
corps.append(temps, el('div', { class: 'ro-ligne-boutons' }, demarrer, pauseB, stop), etat, resultat, el('p', { class: 'ro-aide', texte: t('outil.note') }));
if (!possible) etat.append(el('p', { class: 'ro-erreur-locale', texte: t('outil.non_pris_en_charge') }));

let session = null;
demarrer.addEventListener('click', async () => {
  vider(etat); vider(resultat);
  let ecran;
  try { ecran = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30 }, audio: son.checked }); } catch { etat.append(el('p', { class: 'ro-aide', texte: t('outil.annule') })); return; }
  const pistes = [...ecran.getTracks()];
  if (micro.checked) {
    try {
      const m = await navigator.mediaDevices.getUserMedia({ audio: true });
      // Son de l'écran + micro : mélangés en une seule piste audio.
      if (ecran.getAudioTracks().length) {
        const ctx = new AudioContext(), dest = ctx.createMediaStreamDestination();
        ctx.createMediaStreamSource(new MediaStream(ecran.getAudioTracks())).connect(dest);
        ctx.createMediaStreamSource(m).connect(dest);
        pistes.splice(0, pistes.length, ...ecran.getVideoTracks(), ...dest.stream.getAudioTracks());
        m.getTracks().forEach((p) => ecran.getVideoTracks()[0].addEventListener('ended', () => p.stop()));
      } else pistes.push(...m.getAudioTracks());
    } catch { etat.append(el('p', { class: 'ro-aide', texte: t('outil.sans_micro') })); }
  }
  utilise();
  const flux = new MediaStream(pistes);
  ecran.getVideoTracks()[0].addEventListener('ended', () => session?.arreter());
  session = enregistrer(flux, {
    video: true,
    surTemps: (s) => { temps.textContent = chrono(s); },
    surFin: (blob, ext, duree) => {
      ecran.getTracks().forEach((p) => p.stop());
      session = null; demarrer.hidden = false; pauseB.hidden = true; stop.hidden = true;
      const url = URL.createObjectURL(blob);
      const nom = `ecran-${new Date().toISOString().slice(0, 16).replace(/[T:]/g, '-')}.${ext}`;
      resultat.append(el('p', { class: 'ro-pret', texte: t('outil.pret', { duree: chrono(duree), taille: (blob.size / 1048576).toFixed(1) }) }), el('video', { controls: true, src: url, class: 'ro-lecteur' }),
        el('div', { class: 'ro-ligne-boutons' }, el('button', { type: 'button', class: 'ro-bouton', onclick: () => { telecharger(blob, nom); mesure('outil_telecharge', { outil: cle }); } }, t('outil.telecharger', { ext: ext.toUpperCase() }))));
      if (ext === 'webm') resultat.append(el('p', { class: 'ro-aide', texte: t('outil.note_webm') }));
    },
  });
  demarrer.hidden = true; pauseB.hidden = false; stop.hidden = false;
});
pauseB.addEventListener('click', () => { const e = session?.pause(); pauseB.textContent = t(e === 'paused' ? 'outil.reprendre' : 'outil.pause'); });
stop.addEventListener('click', () => session?.arreter());
