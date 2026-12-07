// Vérifier les balises SEO d'un code HTML collé : title, description, H1, canonique, robots, hreflang, Open Graph, JSON-LD, images sans alt.
// Le HTML est lu avec DOMParser, sans exécuter ses scripts ni charger ses images.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, el, vider } from '../commun/commun.js';
import { monterOutilTexte, zoneTexte, listeControles } from '../commun/outil-texte.js';

const t = creerT(lireTextes());
const { corps, utilise } = monterOutilTexte(document.querySelector('[data-outil]'), 'verifier-balises-seo');
const html = zoneTexte(corps, { libelle: t('outil.code'), lignes: 10, placeholder: '<!doctype html>\n<html lang="fr">\n<head>\n  <title>…</title>' });
const bouton = el('button', { type: 'button', class: 'ro-bouton' }, t('outil.bouton'));
corps.append(el('div', { class: 'ro-ligne-boutons' }, bouton));
const bilan = el('div', { 'aria-live': 'polite' });
corps.append(bilan, el('p', { class: 'ro-aide', texte: t('outil.note') }));

const court = (s, n = 90) => (s.length > n ? `${s.slice(0, n)}…` : s);

export function analyser(source) {
  const doc = new DOMParser().parseFromString(source, 'text/html');
  const c = [];
  const ajoute = (statut, cle, vars = {}) => c.push({ statut, titre: t(`outil.t_${cle}`), texte: t(`outil.${cle}_${statut}`, vars) });
  const meta = (attr, v) => doc.querySelector(`meta[${attr}="${v}" i]`)?.getAttribute('content')?.trim() ?? null;

  const titres = [...doc.querySelectorAll('head title, title')];
  const titre = titres[0]?.textContent.replace(/\s+/g, ' ').trim() || '';
  if (!titre) ajoute('erreur', 'title');
  else if (titres.length > 1) ajoute('avert', 'title', { n: titres.length, v: court(titre), l: titre.length });
  else ajoute(titre.length > 60 || titre.length < 20 ? 'info' : 'ok', 'title', { v: court(titre), l: titre.length });

  const desc = meta('name', 'description');
  if (desc == null || !desc) ajoute('erreur', 'description');
  else ajoute(desc.length > 160 || desc.length < 70 ? 'info' : 'ok', 'description', { v: court(desc, 120), l: desc.length });

  const h1 = [...doc.querySelectorAll('h1')].map((h) => h.textContent.replace(/\s+/g, ' ').trim());
  if (!h1.length) ajoute('erreur', 'h1');
  else if (h1.length > 1) ajoute('avert', 'h1', { n: h1.length, v: court(h1.join(' | ')) });
  else ajoute('ok', 'h1', { v: court(h1[0]) });
  const h2 = doc.querySelectorAll('h2').length;
  ajoute(h2 ? 'ok' : 'info', 'h2', { n: h2 });

  const canon = doc.querySelector('link[rel~="canonical" i]')?.getAttribute('href')?.trim();
  if (!canon) ajoute('avert', 'canonical');
  else ajoute(/^https?:\/\//i.test(canon) ? 'ok' : 'info', 'canonical', { v: court(canon) });

  const robots = [meta('name', 'robots'), meta('name', 'googlebot')].filter(Boolean).join(', ');
  ajoute(/noindex/i.test(robots) ? 'erreur' : 'ok', 'robots', { v: robots || '—' });

  const lang = doc.documentElement.getAttribute('lang');
  ajoute(lang ? 'ok' : 'avert', 'lang', { v: lang || '' });
  ajoute(meta('name', 'viewport') ? 'ok' : 'avert', 'viewport');

  const hreflang = [...doc.querySelectorAll('link[rel~="alternate" i][hreflang]')].map((l) => l.getAttribute('hreflang'));
  if (hreflang.length) ajoute(hreflang.some((h) => h.toLowerCase() === 'x-default') ? 'ok' : 'info', 'hreflang', { n: hreflang.length, v: court(hreflang.join(', '), 120) });

  const og = ['og:title', 'og:description', 'og:image'].filter((p) => !meta('property', p));
  ajoute(og.length ? 'avert' : 'ok', 'og', { v: og.join(', ') });

  const blocs = [...doc.querySelectorAll('script[type="application/ld+json" i]')];
  if (!blocs.length) ajoute('info', 'jsonld');
  else {
    const types = []; let fautes = 0;
    for (const b of blocs) {
      try {
        const j = JSON.parse(b.textContent);
        const parcourir = (x) => { if (Array.isArray(x)) x.forEach(parcourir); else if (x && typeof x === 'object') { if (x['@type']) types.push([].concat(x['@type']).join('/')); if (x['@graph']) parcourir(x['@graph']); } };
        parcourir(j);
      } catch { fautes++; }
    }
    ajoute(fautes ? 'erreur' : 'ok', 'jsonld', { n: blocs.length, f: fautes, v: [...new Set(types)].join(', ') || '—' });
  }

  const imgs = [...doc.querySelectorAll('img')];
  const sansAlt = imgs.filter((i) => !i.hasAttribute('alt')).length;
  if (imgs.length) ajoute(sansAlt ? 'avert' : 'ok', 'alt', { n: sansAlt, total: imgs.length });
  return c;
}

bouton.addEventListener('click', () => {
  vider(bilan);
  const s = html.value.trim();
  if (!s) { bilan.append(el('p', { class: 'ro-erreur-locale', texte: t('outil.vide') })); return; }
  if (!/<\s*(html|head|title|meta|h1|body)\b/i.test(s)) { bilan.append(el('p', { class: 'ro-erreur-locale', texte: t('outil.pas_html') })); return; }
  utilise();
  const c = analyser(s);
  const n = { erreur: 0, avert: 0 };
  c.forEach((x) => { if (n[x.statut] != null) n[x.statut]++; });
  bilan.append(el('p', { class: 'ro-etiquette', texte: t('outil.resume', { e: n.erreur, a: n.avert }) }));
  listeControles(bilan.appendChild(el('div')), c);
});
