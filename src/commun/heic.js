// Décodage HEIC : d'abord le navigateur (Safari sait le faire), sinon heic2any (MIT) qui embarque libheif (LGPL-3.0).
// heic2any est servi tel quel, dans un fichier à part (lib/heic2any.min.js), non modifié : la LGPL est respectée.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only

let promesse = null;
function chargerHeic2any() {
  if (window.heic2any) return Promise.resolve(window.heic2any);
  if (!promesse) {
    promesse = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      // Ce module peut finir dans dist/partage/ (morceau commun) : on repart du dossier racine des outils.
      s.src = new URL('lib/heic2any.min.js', import.meta.url.replace(/(partage\/)?[^/]*$/, '')).href;
      s.onload = () => (window.heic2any ? resolve(window.heic2any) : reject(new Error('heic2any')));
      s.onerror = () => { promesse = null; reject(new Error('heic2any')); };
      document.head.append(s);
    });
  }
  return promesse;
}

export function estHeic(f) {
  return /\.(heic|heif)$/i.test(f.name) || /image\/hei[cf]/i.test(f.type);
}

// Rend un Blob lisible par le navigateur (PNG ou JPEG) à partir d'un fichier HEIC.
export async function heicVersBlob(f, type = 'image/jpeg', qualite = 0.92) {
  try {
    const b = await createImageBitmap(f);
    const c = new OffscreenCanvas(b.width, b.height);
    c.getContext('2d').drawImage(b, 0, 0);
    b.close?.();
    return await c.convertToBlob({ type, quality: qualite });
  } catch { /* le navigateur ne lit pas le HEIC : on passe par heic2any */ }
  const heic2any = await chargerHeic2any();
  // Une erreur dans le décodeur (page sans le bon en-tête de sécurité, mémoire) n'arrive pas toujours jusqu'ici :
  // on écoute aussi les erreurs de la page, et on abandonne après 2 minutes, pour ne jamais rester bloqué à 0 %.
  let ecoute;
  const echec = new Promise((_, reject) => {
    ecoute = (e) => reject(new Error(String(e?.message || 'heic2any')));
    window.addEventListener('error', ecoute);
    setTimeout(() => reject(new Error('heic2any : délai dépassé')), 120000);
  });
  echec.catch(() => {}); // évite une alerte « promesse rejetée » quand la conversion a réussi avant
  try {
    const r = await Promise.race([heic2any({ blob: f, toType: type, quality: qualite }), echec]);
    return Array.isArray(r) ? r[0] : r;
  } finally {
    window.removeEventListener('error', ecoute);
  }
}
