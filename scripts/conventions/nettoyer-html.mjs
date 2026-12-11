// Nettoie le HTML des réponses du Code du travail numérique avant de l'afficher sur ramira.fr :
// seules quelques balises de texte restent, sans attribut (sauf les liens). Les mots expliqués au survol
// (<webcomponent-tooltip content="…">) deviennent <span class="cc-mot" title="…">, comme dans la maquette validée.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only

const GARDE = new Set(['p', 'ul', 'ol', 'li', 'strong', 'em', 'b', 'i', 'br', 'h3', 'h4', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'details', 'summary', 'a', 'span', 'div', 'sup']);
const echap = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const BASE = 'https://code.travail.gouv.fr';

export function lienAbsolu(href) {
  if (!href) return '';
  const h = href.replace(/&amp;/g, '&').trim();
  if (/^https?:\/\//i.test(h)) return h.replace(/^http:/i, 'https:');
  if (h.startsWith('/')) return BASE + h;
  return '';
}

export function nettoyerHtml(brut) {
  if (!brut) return '';
  let s = String(brut);
  s = s.replace(/<(script|style|iframe|object|embed|svg|img|figure|picture|video|audio|form|button|input)[\s\S]*?(<\/\1>|\/>|>)/gi, '');
  // Mots expliqués : on garde le mot et l'explication (décodée).
  s = s.replace(/<webcomponent-tooltip\s+content="([^"]*)"\s*>([\s\S]*?)<\/webcomponent-tooltip>/gi, (_, c, mot) => {
    let t = '';
    try { t = decodeURIComponent(c); } catch { t = c; }
    return `<span class="cc-mot" title="${echap(t.replace(/\s+/g, ' ').trim())}">${mot}</span>`;
  });
  s = s.replace(/<\/?webcomponent-tooltip-cc>/gi, '');
  s = s.replace(/<\/?webcomponent-[a-z-]*[^>]*>/gi, '');
  // h1, h2 → h3 ; h5, h6 → h4.
  s = s.replace(/<(\/?)h[12](\s[^>]*)?>/gi, '<$1h3>').replace(/<(\/?)h[56](\s[^>]*)?>/gi, '<$1h4>');
  s = s.replace(/<(\/?)([a-z][a-z0-9-]*)([^>]*)>/gi, (tout, ferme, nom, attrs) => {
    const n = nom.toLowerCase();
    if (!GARDE.has(n)) return '';
    if (ferme) return `</${n}>`;
    if (n === 'a') {
      const m = attrs.match(/href\s*=\s*"([^"]*)"/i);
      const href = lienAbsolu(m?.[1]);
      return href ? `<a href="${echap(href)}" rel="noopener" target="_blank">` : '<a>';
    }
    if (n === 'span') {
      const t = attrs.match(/class="cc-mot"\s+title="([^"]*)"/);
      return t ? `<span class="cc-mot" title="${t[1]}">` : '<span>';
    }
    if (n === 'div') return /class="alert"/.test(attrs) ? '<div class="cc-note">' : '<div>';
    if (n === 'details') return '<details>';
    if (n === 'td' || n === 'th') {
      const cs = attrs.match(/colspan="(\d+)"/i), rs = attrs.match(/rowspan="(\d+)"/i);
      return `<${n}${cs ? ` colspan="${cs[1]}"` : ''}${rs ? ` rowspan="${rs[1]}"` : ''}>`;
    }
    return `<${n}>`;
  });
  s = s.replace(/<a>([\s\S]*?)<\/a>/g, '$1');
  s = s.replace(/&nbsp;/g, ' ').replace(/<p>\s*<\/p>/g, '').replace(/\n\s*\n+/g, '\n').trim();
  return s;
}

// Texte brut (pour la lecture à voix haute et les extraits).
export const texteBrut = (html) => String(html || '').replace(/<[^>]+>/g, ' ').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

// Lien Légifrance propre : on garde l'identifiant de l'article (KALIARTI, LEGIARTI) et le conteneur.
export function lienOfficiel(url) {
  const u = lienAbsolu(url);
  const kali = u.match(/KALIARTI\d{12}/);
  if (kali) return `https://www.legifrance.gouv.fr/conv_coll/article/${kali[0]}`;
  return u;
}
