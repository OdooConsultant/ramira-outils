// Couper un fichier audio : le navigateur décode le fichier (MP3, M4A, WAV, OGG…), on garde le passage choisi, sortie WAV.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, monterOutilFichiers, el, curseur, nomSans, erreurVisiteur } from '../commun/commun.js';
import { versWav, dessinerOnde } from '../commun/wav.js';

const t = creerT(lireTextes());
const fmt = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
let contexte = null;
async function decoder(f) {
  contexte = contexte || new AudioContext();
  try { return await contexte.decodeAudioData(await f.arrayBuffer()); } catch { throw erreurVisiteur(t('outil.illisible'), t('outil.illisible_conseil'), 'lecture'); }
}

monterOutilFichiers(document.querySelector('[data-outil]'), {
  cle: 'couper-audio', t, accepte: 'audio/*,.mp3,.m4a,.wav,.ogg,.opus,.flac,.aac,.webm',
  reglages(boite, [f]) {
    const onde = el('canvas', { class: 'ro-onde', width: '800', height: '120', role: 'img', 'aria-label': t('outil.onde') });
    const info = el('p', { class: 'ro-aide', texte: t('zone.lecture_pages') });
    boite.append(onde, info);
    let buf = null;
    const debut = curseur(boite, { libelle: t('outil.debut'), min: 0, max: 1, pas: 0.1, valeur: 0, format: fmt });
    const fin = curseur(boite, { libelle: t('outil.fin'), min: 0, max: 1, pas: 0.1, valeur: 1, format: fmt });
    const fondu = el('input', { type: 'checkbox', id: 'ro-ca-f', class: 'ro-case' });
    boite.append(el('div', { class: 'ro-case-bloc' }, fondu, el('label', { for: 'ro-ca-f', texte: t('outil.fondu') })));
    const ecouter = el('button', { type: 'button', class: 'ro-bouton2' }, t('outil.ecouter'));
    boite.append(el('div', { class: 'ro-ligne-boutons' }, ecouter));
    let source = null;
    const lire = () => ({ debut: Math.min(+debut.value, +fin.value), fin: Math.max(+debut.value, +fin.value), fondu: fondu.checked ? 0.5 : 0 });
    const majOnde = () => { if (buf) { const o = lire(); dessinerOnde(onde, buf, o.debut, o.fin); info.textContent = t('outil.duree', { total: fmt(buf.duration), garde: fmt(o.fin - o.debut) }); } };
    [debut, fin].forEach((c) => c.addEventListener('input', majOnde));
    ecouter.addEventListener('click', () => {
      if (!buf) return;
      if (source) { source.stop(); source = null; ecouter.textContent = t('outil.ecouter'); return; }
      const o = lire();
      source = contexte.createBufferSource(); source.buffer = buf; source.connect(contexte.destination);
      source.onended = () => { source = null; ecouter.textContent = t('outil.ecouter'); };
      contexte.resume(); source.start(0, o.debut, o.fin - o.debut); ecouter.textContent = t('outil.arreter');
    });
    decoder(f).then((b) => {
      buf = b;
      for (const c of [debut, fin]) { c.max = String(Math.floor(b.duration * 10) / 10); }
      fin.value = fin.max; fin.dispatchEvent(new Event('input'));
      majOnde();
    }).catch((e) => { info.textContent = e.message; });
    return () => { if (!buf) throw new Error(t('outil.attendre')); const o = lire(); if (o.fin - o.debut < 0.1) throw new Error(t('outil.trop_court')); if (source) source.stop(); return o; };
  },
  async executer([f], o, progres) {
    const buf = await decoder(f);
    progres(0.5);
    const blob = versWav(buf, o.debut, o.fin, { fondu: o.fondu });
    return { resultats: [{ nom: `${nomSans(f.name)}-extrait.wav`, blob, note: t('outil.note_wav', { duree: fmt(o.fin - o.debut) }) }] };
  },
});
