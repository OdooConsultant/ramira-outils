// Générateur de robots.txt : pages exclues, sitemap, et choix robot par robot pour les robots d'IA.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, el, caseACocher } from '../commun/commun.js';
import { monterOutilTexte, champTexte, zoneTexte, sortieCode, boutonCopier, boutonTelecharger } from '../commun/outil-texte.js';

const t = creerT(lireTextes());
const cleOutil = 'generateur-robots-txt';
const { corps, utilise } = monterOutilTexte(document.querySelector('[data-outil]'), cleOutil);

// Robots d'IA connus (noms publiés par leurs éditeurs). « recherche » : sert à citer le site dans les réponses.
export const ROBOTS_IA = [
  { ua: 'GPTBot', editeur: 'OpenAI', role: 'entrainement' },
  { ua: 'OAI-SearchBot', editeur: 'OpenAI', role: 'recherche' },
  { ua: 'ChatGPT-User', editeur: 'OpenAI', role: 'visite' },
  { ua: 'ClaudeBot', editeur: 'Anthropic', role: 'entrainement' },
  { ua: 'Claude-SearchBot', editeur: 'Anthropic', role: 'recherche' },
  { ua: 'Claude-User', editeur: 'Anthropic', role: 'visite' },
  { ua: 'PerplexityBot', editeur: 'Perplexity', role: 'recherche' },
  { ua: 'Google-Extended', editeur: 'Google', role: 'entrainement' },
  { ua: 'Applebot-Extended', editeur: 'Apple', role: 'entrainement' },
  { ua: 'Meta-ExternalAgent', editeur: 'Meta', role: 'entrainement' },
  { ua: 'Amazonbot', editeur: 'Amazon', role: 'entrainement' },
  { ua: 'CCBot', editeur: 'Common Crawl', role: 'entrainement' },
  { ua: 'Bytespider', editeur: 'ByteDance', role: 'entrainement' },
  { ua: 'MistralAI-User', editeur: 'Mistral AI', role: 'visite' },
];

const fermer = caseACocher(corps, { libelle: t('outil.fermer_tout') });
const exclus = zoneTexte(corps, { libelle: t('outil.exclus'), lignes: 4, placeholder: '/admin/\n/panier/\n/recherche?', attrs: { 'aria-describedby': 'ro-exclus-aide' } });
corps.append(el('p', { class: 'ro-aide', id: 'ro-exclus-aide', texte: t('outil.exclus_aide') }));
const sitemap = champTexte(corps, { libelle: t('outil.sitemap'), type: 'url', placeholder: 'https://www.exemple.fr/sitemap.xml' });
const tableau = el('table', { class: 'ro-tableau' },
  el('thead', {}, el('tr', {}, el('th', { scope: 'col', texte: t('outil.robot') }), el('th', { scope: 'col', texte: t('outil.role') }), el('th', { scope: 'col', texte: t('outil.autoriser') }))));
const tbody = el('tbody');
tableau.append(tbody);
const cases = ROBOTS_IA.map((r) => {
  const c = el('input', { type: 'checkbox', class: 'ro-case', 'aria-label': `${t('outil.autoriser')} ${r.ua}` });
  c.checked = true;
  c.addEventListener('change', maj);
  tbody.append(el('tr', {}, el('td', {}, el('code', { texte: r.ua }), ` · ${r.editeur}`), el('td', { texte: t(`outil.role_${r.role}`) }), el('td', {}, c)));
  return c;
});
const raccourcis = el('div', { class: 'ro-ligne-boutons' },
  el('button', { type: 'button', class: 'ro-lien', onclick: () => { cases.forEach((c) => { c.checked = true; }); maj(); } }, t('outil.tout_autoriser')),
  el('button', { type: 'button', class: 'ro-lien', onclick: () => { cases.forEach((c, i) => { c.checked = ROBOTS_IA[i].role !== 'entrainement'; }); maj(); } }, t('outil.bloquer_entrainement')),
  el('button', { type: 'button', class: 'ro-lien', onclick: () => { cases.forEach((c) => { c.checked = false; }); maj(); } }, t('outil.tout_bloquer')));
corps.append(el('p', { class: 'ro-etiquette', texte: t('outil.robots_ia') }), el('p', { class: 'ro-aide', texte: t('outil.robots_ia_aide') }), raccourcis, el('div', { class: 'ro-tableau-cadre' }, tableau));
const { zone, boutons } = sortieCode(corps, { libelle: t('outil.apercu'), lignes: 14 });
boutons.append(boutonTelecharger(t, t('outil.telecharger'), () => ({ blob: new Blob([zone.value], { type: 'text/plain;charset=utf-8' }), nom: 'robots.txt' }), cleOutil), boutonCopier(t, () => zone.value));
const alertes = el('ul', { class: 'ro-alertes' });
corps.append(alertes, el('p', { class: 'ro-aide', texte: t('outil.note') }));

export function construire({ fermerTout, chemins, sitemap: sm, bloques }) {
  const l = ['User-agent: *'];
  if (fermerTout) l.push('Disallow: /');
  else if (chemins.length) chemins.forEach((c) => l.push(`Disallow: ${c}`));
  else l.push('Allow: /');
  if (!fermerTout && bloques.length) { l.push(''); bloques.forEach((ua) => l.push(`User-agent: ${ua}`)); l.push('Disallow: /'); }
  if (sm) l.push('', `Sitemap: ${sm}`);
  return l.join('\n') + '\n';
}

function maj() {
  const chemins = [...new Set(exclus.value.split('\n').map((x) => x.trim()).filter(Boolean).map((x) => (x.startsWith('/') || x.startsWith('*') ? x : `/${x}`)))];
  const bloques = ROBOTS_IA.filter((_, i) => !cases[i].checked).map((r) => r.ua);
  zone.value = construire({ fermerTout: fermer.checked, chemins, sitemap: sitemap.value.trim(), bloques });
  if (chemins.length || sitemap.value || bloques.length || fermer.checked) utilise();
  alertes.replaceChildren();
  const a = [];
  if (fermer.checked) a.push(t('outil.alerte_fermer'));
  if (chemins.some((c) => /^\/(wp-content|assets|_astro|static|css|js)\b/i.test(c))) a.push(t('outil.alerte_ressources'));
  if (sitemap.value && !/^https?:\/\//.test(sitemap.value.trim())) a.push(t('outil.alerte_sitemap'));
  if (chemins.some((c) => /\s/.test(c))) a.push(t('outil.alerte_espace'));
  a.forEach((x) => alertes.append(el('li', { texte: x })));
}
[exclus, sitemap].forEach((x) => x.addEventListener('input', maj));
fermer.addEventListener('change', maj);
maj();
