// Lire un QR code dans une image (capture, photo, ou image collée avec Ctrl+V). Décodage jsQR (Apache-2.0), sur l'appareil.
// Le lien trouvé n'est jamais ouvert tout seul : on l'affiche d'abord.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, monterOutilFichiers, el, erreurVisiteur } from '../commun/commun.js';
import { bitmapDe } from '../commun/image-sortie.js';
import { ligneCopie } from '../commun/outil-saisie.js';

const t = creerT(lireTextes());
const outil = monterOutilFichiers(document.querySelector('[data-outil]'), {
  cle: 'lire-qr-code', t, accepte: 'image/*,.heic,.heif',
  async executer([f], _o, progres) {
    const { default: jsQR } = await import('jsqr');
    const b = await bitmapDe(f);
    progres(0.3);
    // Plusieurs tailles : un QR petit dans une grande photo se lit mieux réduit, un petit QR mieux agrandi.
    let code = null;
    for (const cible of [1600, 1000, 2400, 600]) {
      const e = Math.min(1, cible / Math.max(b.width, b.height)) || 1;
      const c = Object.assign(document.createElement('canvas'), { width: Math.round(b.width * e), height: Math.round(b.height * e) });
      const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(b, 0, 0, c.width, c.height);
      const d = g.getImageData(0, 0, c.width, c.height);
      code = jsQR(d.data, d.width, d.height, { inversionAttempts: 'attemptBoth' });
      if (code) break;
    }
    b.close?.();
    progres(1);
    if (!code) throw erreurVisiteur(t('outil.aucun'), t('outil.aucun_conseil'), 'format');
    const texte = code.data;
    return {
      titre: t('outil.trouve'),
      rendu(c) {
        c.append(ligneCopie(t, t('outil.contenu'), texte));
        const genre = analyser(texte);
        c.append(el('p', { class: 'ro-verdict-titre', texte: t(`outil.genre_${genre.type}`) }));
        if (genre.type === 'lien') {
          c.append(el('p', {}, t('outil.domaine'), ' ', el('strong', { texte: genre.domaine })));
          if (genre.alertes.length) c.append(el('ul', { class: 'ro-alertes' }, ...genre.alertes.map((a) => el('li', { texte: t(`outil.alerte_${a}`) }))));
          c.append(el('p', { class: 'ro-aide', texte: t('outil.conseil_lien') }));
          c.append(el('p', {}, el('a', { href: genre.url, rel: 'noopener noreferrer nofollow', target: '_blank', class: 'ro-bouton2' }, t('outil.ouvrir'))));
        }
      },
      resultats: [],
    };
  },
});

// Coller une capture avec Ctrl+V n'importe où sur la page.
document.addEventListener('paste', (e) => {
  const item = [...(e.clipboardData?.items || [])].find((i) => i.type.startsWith('image/'));
  if (!item) return;
  const f = item.getAsFile();
  if (f) outil.ajouter([new File([f], 'capture.png', { type: f.type })]);
});

export function analyser(texte) {
  if (/^WIFI:/i.test(texte)) return { type: 'wifi' };
  if (/^BEGIN:VCARD/i.test(texte)) return { type: 'vcard' };
  if (/^BCD\n/.test(texte)) return { type: 'sepa' };
  if (/^(mailto|tel|sms):/i.test(texte)) return { type: 'contact' };
  let u;
  try { u = new URL(texte); } catch { return { type: 'texte' }; }
  if (!/^https?:$/.test(u.protocol)) return { type: 'texte' };
  const alertes = [];
  if (u.protocol === 'http:') alertes.push('http');
  if (/^\d+\.\d+\.\d+\.\d+$/.test(u.hostname)) alertes.push('ip');
  if (/^xn--|\.xn--/.test(u.hostname)) alertes.push('punycode');
  if (/(^|\.)(bit\.ly|tinyurl\.com|t\.co|goo\.gl|ow\.ly|is\.gd|buff\.ly|cutt\.ly|rebrand\.ly|shorturl\.at|t\.ly|qrco\.de|qr\.page)$/i.test(u.hostname)) alertes.push('raccourci');
  if (u.username || u.password || /@/.test(u.href.split('//')[1]?.split('/')[0] || '')) alertes.push('arobase');
  return { type: 'lien', url: u.href, domaine: u.hostname, alertes };
}
