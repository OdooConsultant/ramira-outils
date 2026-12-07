// Enregistrement audio ou vidéo avec MediaRecorder : choix du format accepté par le navigateur, minuterie, arrêt propre des pistes.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only

export function formatEnregistrement(video) {
  const choix = video
    ? [['video/mp4;codecs=avc1,mp4a.40.2', 'mp4'], ['video/mp4', 'mp4'], ['video/webm;codecs=vp9,opus', 'webm'], ['video/webm', 'webm']]
    : [['audio/mp4', 'm4a'], ['audio/webm;codecs=opus', 'webm'], ['audio/ogg;codecs=opus', 'ogg'], ['audio/webm', 'webm']];
  for (const [type, ext] of choix) if (window.MediaRecorder?.isTypeSupported?.(type)) return { type, ext };
  return { type: '', ext: video ? 'webm' : 'webm' };
}

export function enregistrer(flux, { video = false, surFin, surTemps }) {
  const { type, ext } = formatEnregistrement(video);
  const rec = new MediaRecorder(flux, type ? { mimeType: type } : {});
  const morceaux = [];
  const debut = Date.now();
  let pause = 0, debutPause = 0;
  const minuterie = setInterval(() => { if (rec.state === 'recording') surTemps?.((Date.now() - debut - pause) / 1000); }, 250);
  rec.ondataavailable = (e) => { if (e.data.size) morceaux.push(e.data); };
  rec.onstop = () => {
    clearInterval(minuterie);
    flux.getTracks().forEach((p) => p.stop());
    surFin?.(new Blob(morceaux, { type: rec.mimeType || type || (video ? 'video/webm' : 'audio/webm') }), ext, (Date.now() - debut - pause) / 1000);
  };
  // Si l'utilisateur arrête le partage depuis le navigateur, on termine l'enregistrement.
  flux.getTracks().forEach((p) => p.addEventListener('ended', () => { if (rec.state !== 'inactive') rec.stop(); }));
  rec.start(1000);
  return {
    rec,
    pause() { if (rec.state === 'recording') { rec.pause(); debutPause = Date.now(); } else if (rec.state === 'paused') { rec.resume(); pause += Date.now() - debutPause; } return rec.state; },
    arreter() { if (rec.state !== 'inactive') rec.stop(); },
  };
}

export const chrono = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
