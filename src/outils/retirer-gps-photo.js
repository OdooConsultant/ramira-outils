// Retirer la position GPS d'une photo JPEG sans la recompresser (aucune perte de qualité).
// Le bloc GPS de l'EXIF est vidé sur place ; le bloc XMP qui cite une position est retiré.
// Option « tout retirer » : EXIF, XMP, IPTC et commentaires retirés, seule l'orientation est gardée.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, monterOutilFichiers, caseACocher, souffle, nomSans, el, erreurVisiteur } from '../commun/commun.js';

const t = creerT(lireTextes());
const langue = document.documentElement.lang || 'fr';

// Découpe un JPEG en segments [marqueur, début, fin].
export function segments(o) {
  if (o[0] !== 0xff || o[1] !== 0xd8) return null;
  const liste = [];
  let i = 2;
  while (i < o.length - 4) {
    if (o[i] !== 0xff) return null;
    const m = o[i + 1];
    if (m === 0xda) { liste.push([m, i, o.length]); break; } // début des données de l'image : on garde la suite telle quelle
    if (m >= 0xd0 && m <= 0xd7) { i += 2; continue; }
    const l = (o[i + 2] << 8) | o[i + 3];
    liste.push([m, i, i + 2 + l]);
    i += 2 + l;
  }
  return liste;
}

const commence = (o, debut, texte) => [...texte].every((c, k) => o[debut + k] === c.charCodeAt(0));

// Vide le sous-dossier GPS d'un bloc EXIF (modifié sur place). Renvoie l'orientation trouvée.
export function viderGps(o, debutApp1) {
  const tiff = debutApp1 + 10; // FF E1 LL LL "Exif\0\0"
  const le = o[tiff] === 0x49;
  const u16 = (p) => (le ? o[p] | (o[p + 1] << 8) : (o[p] << 8) | o[p + 1]);
  const u32 = (p) => (le ? (o[p] | (o[p + 1] << 8) | (o[p + 2] << 16) | (o[p + 3] << 24)) >>> 0 : ((o[p] << 24) | (o[p + 1] << 16) | (o[p + 2] << 8) | o[p + 3]) >>> 0);
  const ifd0 = tiff + u32(tiff + 4);
  const n = u16(ifd0);
  let orientation = 1, gps = false;
  for (let k = 0; k < n; k++) {
    const e = ifd0 + 2 + k * 12;
    const tag = u16(e);
    if (tag === 0x0112) orientation = u16(e + 8);
    if (tag === 0x8825) {
      const g = tiff + u32(e + 8);
      const m = u16(g);
      const tailles = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 };
      for (let j = 0; j < m; j++) {
        const ge = g + 2 + j * 12;
        const octets = (tailles[u16(ge + 2)] || 1) * u32(ge + 4);
        if (octets > 4) { const p = tiff + u32(ge + 8); if (p + octets <= o.length) o.fill(0, p, p + octets); }
      }
      o.fill(0, g + 2, g + 2 + m * 12 + 4); // entrées et lien suivant
      o[g] = 0; o[g + 1] = 0; // 0 entrée
      gps = m > 0;
    }
  }
  return { orientation, gps };
}

function exifOrientation(orientation) {
  // APP1 minimal : en-tête TIFF petit-boutiste, IFD0 avec la seule balise Orientation.
  const tiff = [0x49, 0x49, 0x2a, 0, 8, 0, 0, 0, 1, 0, 0x12, 0x01, 3, 0, 1, 0, 0, 0, orientation & 0xff, 0, 0, 0, 0, 0, 0, 0];
  const corps = [0x45, 0x78, 0x69, 0x66, 0, 0, ...tiff];
  const l = corps.length + 2;
  return new Uint8Array([0xff, 0xe1, l >> 8, l & 0xff, ...corps]);
}

export function nettoyer(entree, toutRetirer) {
  const o = new Uint8Array(entree);
  const segs = segments(o);
  if (!segs) return null;
  const morceaux = [o.subarray(0, 2)];
  let orientation = 1;
  for (const [m, d, f] of segs) {
    const estExif = m === 0xe1 && commence(o, d + 4, 'Exif');
    const estXmp = m === 0xe1 && commence(o, d + 4, 'http://ns.adobe.com/');
    if (estExif) {
      const r = viderGps(o, d);
      orientation = r.orientation;
      if (toutRetirer) { if (orientation !== 1) morceaux.push(exifOrientation(orientation)); continue; }
    }
    if (estXmp) {
      const texte = new TextDecoder('latin1').decode(o.subarray(d, f));
      if (toutRetirer || /GPS/i.test(texte)) continue;
    }
    if (toutRetirer && (m === 0xed || m === 0xfe)) continue; // IPTC, commentaire
    morceaux.push(o.subarray(d, f));
  }
  return new Blob(morceaux, { type: 'image/jpeg' });
}

async function lireInfos(f) {
  try {
    const exifr = (await import('exifr/dist/lite.esm.mjs')).default;
    const d = (await exifr.parse(f, { gps: true, tiff: true, exif: true, xmp: true })) || {};
    return { lat: d.latitude, lon: d.longitude, appareil: [d.Make, d.Model].filter(Boolean).join(' '), date: d.DateTimeOriginal || d.CreateDate };
  } catch { return {}; }
}

monterOutilFichiers(document.querySelector('[data-outil]'), {
  cle: 'retirer-gps-photo', t, accepte: 'image/jpeg,.jpg,.jpeg', multiple: true, nomZip: 'photos-sans-gps',
  reglages(boite) {
    const tout = caseACocher(boite, { libelle: t('outil.tout_retirer') });
    return () => ({ tout: tout.checked });
  },
  async executer(fichiers, o, progres) {
    const resultats = [], infos = [];
    for (let i = 0; i < fichiers.length; i++) {
      const f = fichiers[i];
      const avant = await lireInfos(f);
      const blob = nettoyer(await f.arrayBuffer(), o.tout);
      if (!blob) throw erreurVisiteur(t('zone.erreur_format'), t('outil.accepte'), 'format');
      const apres = await lireInfos(blob);
      infos.push({ f, avant, apres });
      resultats.push({ nom: `${nomSans(f.name)}-sans-gps.jpg`, blob });
      progres((i + 1) / fichiers.length);
      await souffle();
    }
    return {
      titre: t('outil.fait'), resultats,
      rendu(c) {
        const fmt = (v) => new Intl.NumberFormat(langue, { maximumFractionDigits: 5 }).format(v);
        const liste = el('ul', { class: 'ro-infos' });
        for (const { f, avant, apres } of infos) {
          const lignes = [avant.lat != null ? t('outil.gps_oui', { lat: fmt(avant.lat), lon: fmt(avant.lon) }) : t('outil.gps_non')];
          if (avant.appareil) lignes.push(t('outil.appareil', { appareil: avant.appareil }));
          if (avant.date instanceof Date) lignes.push(t('outil.date_prise', { date: avant.date.toLocaleString(langue) }));
          liste.append(el('li', {}, el('strong', { texte: f.name }), ' — ', lignes.join(' · '), ' → ', apres.lat != null ? '⚠ GPS' : t('outil.gps_non')));
        }
        c.append(el('p', { class: 'ro-etiquette', texte: t('outil.trouve') }), liste);
      },
    };
  },
});
