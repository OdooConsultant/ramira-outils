// Redimensionner des images : pixels ou pourcentage, proportions gardées si on veut. Canvas du navigateur.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, monterOutilFichiers, puces, champ, caseACocher, curseur, souffle, erreurVisiteur } from '../commun/commun.js';
import { bitmapDe, enregistrer } from '../commun/image-sortie.js';

const t = creerT(lireTextes());
monterOutilFichiers(document.querySelector('[data-outil]'), {
  cle: 'redimensionner-image', t, accepte: 'image/*,.heic,.heif', multiple: true, nomZip: 'images-redimensionnees',
  reglages(boite, fichiers) {
    const mode = puces(boite, { titre: t('outil.mode'), nom: 'mode', valeur: 'px', choix: [{ valeur: 'px', libelle: t('outil.pixels') }, { valeur: 'pct', libelle: t('outil.pourcentage') }] });
    const l = champ(boite, { libelle: t('outil.largeur'), type: 'number', valeur: '1200', attrs: { min: '1', max: '16000' } });
    const h = champ(boite, { libelle: t('outil.hauteur'), type: 'number', valeur: '', attrs: { min: '1', max: '16000', placeholder: t('outil.auto') } });
    const verrou = caseACocher(boite, { libelle: t('outil.garder_proportions'), coche: true });
    const pct = curseur(boite, { libelle: t('outil.pourcentage'), min: 5, max: 200, valeur: 50, format: (v) => `${v} %` });
    const format = puces(boite, { titre: t('outil.format'), nom: 'format', valeur: 'meme', choix: [
      { valeur: 'meme', libelle: t('outil.meme_format') }, { valeur: 'jpg', libelle: 'JPG' }, { valeur: 'png', libelle: 'PNG' }, { valeur: 'webp', libelle: 'WebP' }] });
    let ratio = null;
    if (fichiers.length === 1) bitmapDe(fichiers[0]).then((b) => { ratio = b.width / b.height; l.value = String(b.width); h.value = String(b.height); b.close?.(); }).catch(() => {});
    l.addEventListener('input', () => { if (verrou.checked && ratio && fichiers.length === 1) h.value = String(Math.max(1, Math.round(Number(l.value) / ratio))); });
    h.addEventListener('input', () => { if (verrou.checked && ratio && fichiers.length === 1) l.value = String(Math.max(1, Math.round(Number(h.value) * ratio))); });
    const maj = () => { const px = mode.lire() === 'px'; l.parentElement.hidden = h.parentElement.hidden = verrou.parentElement.hidden = !px; pct.parentElement.hidden = px; };
    mode.groupe.addEventListener('change', maj); maj();
    return () => {
      const o = { mode: mode.lire(), l: parseInt(l.value, 10) || 0, h: parseInt(h.value, 10) || 0, verrou: verrou.checked, pct: Number(pct.value) / 100, format: format.lire() };
      if (o.mode === 'px' && !o.l && !o.h) throw new Error(t('outil.taille_vide'));
      return o;
    };
  },
  async executer(fichiers, o, progres) {
    const resultats = [];
    for (let i = 0; i < fichiers.length; i++) {
      const f = fichiers[i];
      const b = await bitmapDe(f);
      let L, H;
      if (o.mode === 'pct') { L = Math.round(b.width * o.pct); H = Math.round(b.height * o.pct); }
      else if (o.verrou || !o.l || !o.h) {
        // Proportions gardées : la plus contraignante des deux tailles l'emporte.
        const r = Math.min(o.l ? o.l / b.width : Infinity, o.h ? o.h / b.height : Infinity);
        L = Math.round(b.width * r); H = Math.round(b.height * r);
      } else { L = o.l; H = o.h; }
      L = Math.max(1, L); H = Math.max(1, H);
      if (L * H > 268e6) throw erreurVisiteur(t('outil.trop_grand'));
      const c = Object.assign(document.createElement('canvas'), { width: L, height: H });
      const g = c.getContext('2d');
      g.imageSmoothingQuality = 'high';
      g.drawImage(b, 0, 0, L, H);
      b.close?.();
      const r = await enregistrer(c, f, o.format, 0.9, `-${L}x${H}`);
      resultats.push({ ...r, note: `${L} × ${H} px` });
      progres((i + 1) / fichiers.length);
      await souffle();
    }
    return { resultats };
  },
});
