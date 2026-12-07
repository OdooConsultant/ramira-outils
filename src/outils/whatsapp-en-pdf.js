// Conversation WhatsApp en PDF : lit l'export (.txt, ou .zip avec les photos), met en page en bulles datées, impression en PDF par le navigateur.
// Formats d'export reconnus : iPhone « [07/12/2026 14:03:12] Nom: texte » et Android « 07/12/2026, 14:03 - Nom: texte » (et variantes de date).
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, monterOutilFichiers, el, champ, nomSans, erreurVisiteur } from '../commun/commun.js';
import { imprimer, echapHtml } from '../commun/impression.js';

const t = creerT(lireTextes());
const LIGNE = /^‎?\[?(\d{1,4}[./-]\d{1,2}[./-]\d{1,4})[,\s]+(\d{1,2}[:.]\d{2}(?:[:.]\d{2})?(?:\s?[APap]\.?[Mm]\.?)?)\]?\s?(?:-|–)?\s?([^:]{1,80}?):\s([\s\S]*)$/;
const SYSTEME = /^‎?\[?(\d{1,4}[./-]\d{1,2}[./-]\d{1,4})[,\s]+(\d{1,2}[:.]\d{2}(?:[:.]\d{2})?(?:\s?[APap]\.?[Mm]\.?)?)\]?\s?(?:-|–)?\s?([\s\S]*)$/;
const PIECE = /<(?:pièce jointe|attached|joint)\s*:\s*([^>]+)>|^‎?([\w-]+\.(?:jpe?g|png|webp|gif))\s*\((?:fichier joint|file attached)\)/i;

export function analyser(texte) {
  const messages = [];
  for (const brute of texte.replace(/\r/g, '').split('\n')) {
    const l = brute.replace(/[‎ ]/g, (c) => (c === ' ' ? ' ' : ''));
    const m = LIGNE.exec(l);
    if (m) { messages.push({ date: m[1], heure: m[2], auteur: m[3].trim(), texte: m[4] }); continue; }
    const s = SYSTEME.exec(l);
    if (s && /\d/.test(s[2])) { messages.push({ date: s[1], heure: s[2], auteur: null, texte: s[3] }); continue; }
    if (messages.length) messages[messages.length - 1].texte += `\n${l}`;
  }
  return messages;
}

async function lireExport(f) {
  if (/\.zip$/i.test(f.name)) {
    const { unzipSync } = await import('fflate');
    const z = unzipSync(new Uint8Array(await f.arrayBuffer()));
    const nomTxt = Object.keys(z).find((n) => /\.txt$/i.test(n));
    if (!nomTxt) throw erreurVisiteur(t('outil.pas_de_txt'), t('outil.pas_de_txt_conseil'), 'lecture');
    const images = {};
    for (const [n, b] of Object.entries(z)) if (/\.(jpe?g|png|webp|gif)$/i.test(n)) images[n.split('/').pop()] = b;
    return { texte: new TextDecoder().decode(z[nomTxt]), images };
  }
  return { texte: await f.text(), images: {} };
}

monterOutilFichiers(document.querySelector('[data-outil]'), {
  cle: 'whatsapp-en-pdf', t, accepte: '.txt,.zip,text/plain,application/zip',
  reglages(boite) {
    const moi = champ(boite, { libelle: t('outil.moi'), attrs: { maxlength: '80', placeholder: t('outil.moi_exemple') } });
    boite.append(el('p', { class: 'ro-aide', texte: t('outil.moi_aide') }));
    const titre = champ(boite, { libelle: t('outil.titre'), valeur: t('outil.titre_defaut'), attrs: { maxlength: '120' } });
    return () => ({ moi: moi.value.trim(), titre: titre.value.trim() });
  },
  async executer([f], o, progres) {
    const { texte, images } = await lireExport(f);
    progres(0.4);
    const messages = analyser(texte);
    if (!messages.length) throw erreurVisiteur(t('outil.aucun_message'), t('outil.aucun_message_conseil'), 'lecture');
    const auteurs = [...new Set(messages.map((m) => m.auteur).filter(Boolean))];
    const urls = Object.fromEntries(Object.entries(images).map(([n, b]) => [n, URL.createObjectURL(new Blob([b]))]));
    let jour = '';
    const corpsHtml = messages.map((m) => {
      const sep = m.date !== jour ? `<p class="jour">${echapHtml((jour = m.date))}</p>` : '';
      if (!m.auteur) return `${sep}<p class="sys">${echapHtml(m.texte)} · ${echapHtml(m.heure)}</p>`;
      const p = PIECE.exec(m.texte);
      const nomImg = p && (p[1] || p[2])?.trim();
      const contenu = nomImg && urls[nomImg] ? `<img src="${urls[nomImg]}" alt="${echapHtml(nomImg)}">` : echapHtml(m.texte).replace(/\n/g, '<br>');
      const mien = o.moi && m.auteur.toLowerCase() === o.moi.toLowerCase();
      return `${sep}<div class="msg${mien ? ' moi' : ''}"><b>${echapHtml(m.auteur)}</b><div>${contenu}</div><small>${echapHtml(m.date)} ${echapHtml(m.heure)}</small></div>`;
    }).join('');
    const style = `<style>@page{size:A4;margin:14mm}body{font:10.5pt/1.45 system-ui,"Segoe UI","Noto Sans",Arial,sans-serif;color:#111}
h1{font-size:15pt;margin:0 0 4pt}.meta{color:#555;font-size:9pt;margin:0 0 12pt}.jour{text-align:center;color:#555;font-size:9pt;margin:12pt 0 6pt}
.sys{text-align:center;color:#666;font-size:8.5pt;font-style:italic}.msg{max-width:78%;margin:4pt 0;padding:5pt 8pt;border-radius:8pt;background:#f1f1f1;page-break-inside:avoid;overflow-wrap:anywhere}
.msg.moi{margin-inline-start:auto;background:#dcf8c6}.msg b{display:block;font-size:9pt;color:#075e54}.msg small{display:block;text-align:end;color:#666;font-size:8pt}.msg img{max-width:100%;max-height:220pt}</style>`;
    const page = `${style}<h1>${echapHtml(o.titre)}</h1><p class="meta">${echapHtml(t('outil.meta', { n: messages.length, du: messages[0].date, au: messages[messages.length - 1].date, auteurs: auteurs.join(', ') }))}</p>${corpsHtml}`;
    progres(0.9);
    return {
      titre: t('outil.pret', { n: messages.length }),
      rendu(c) {
        const b = el('button', { type: 'button', class: 'ro-bouton' }, t('outil.imprimer'));
        b.addEventListener('click', () => imprimer(page, { titre: o.titre || nomSans(f.name) }));
        c.append(el('p', { texte: t('outil.consigne') }), el('div', { class: 'ro-ligne-boutons' }, b), el('p', { class: 'ro-aide', texte: t('outil.preuve') }));
      },
    };
  },
});
