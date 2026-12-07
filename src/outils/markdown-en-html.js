// Markdown en HTML (marked, MIT). L'aperçu est affiché dans un cadre isolé, sans scripts.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, el, caseACocher } from '../commun/commun.js';
import { monterOutilTexte, zoneTexte, sortieCode, boutonCopier, boutonTelecharger } from '../commun/outil-texte.js';

const t = creerT(lireTextes());
const cle = 'markdown-en-html';
const { corps, utilise } = monterOutilTexte(document.querySelector('[data-outil]'), cle);
const entree = zoneTexte(corps, { libelle: t('outil.markdown'), lignes: 10, placeholder: '# Titre\n\nUn paragraphe avec **du gras** et un [lien](https://exemple.fr).\n\n- point 1\n- point 2' });
const options = el('div', { class: 'ro-cases' });
corps.append(options);
const gfm = caseACocher(options, { libelle: t('outil.gfm'), coche: true });
const sauts = caseACocher(options, { libelle: t('outil.sauts') });
const { zone, boutons } = sortieCode(corps, { libelle: t('outil.html'), lignes: 10 });
boutons.append(boutonCopier(t, () => zone.value, 'ro-bouton'), boutonTelecharger(t, t('outil.telecharger'), () => ({ blob: new Blob([page(zone.value)], { type: 'text/html' }), nom: 'page.html' }), cle));
boutons.lastElementChild.className = 'ro-bouton2';
// sandbox vide : aucun script, aucun formulaire, aucune navigation depuis l'aperçu.
const cadre = el('iframe', { class: 'ro-apercu-html', sandbox: '', title: t('outil.apercu'), loading: 'lazy' });
corps.append(el('p', { class: 'ro-etiquette', texte: t('outil.apercu') }), cadre, el('p', { class: 'ro-aide', texte: t('outil.note') }));

const page = (corpsHtml) => `<!doctype html>\n<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Page</title></head>\n<body>\n${corpsHtml}</body></html>\n`;
let marked = null;
async function maj() {
  if (!entree.value.trim()) { zone.value = ''; cadre.srcdoc = ''; return; }
  utilise();
  marked = marked || (await import('marked')).marked;
  zone.value = marked.parse(entree.value, { gfm: gfm.checked, breaks: sauts.checked, async: false });
  cadre.srcdoc = `<style>body{font:16px/1.6 system-ui,sans-serif;margin:16px;color:#10231a}img{max-width:100%}pre{background:#f3f7f1;padding:8px;overflow:auto}table{border-collapse:collapse}td,th{border:1px solid #ccc;padding:4px 8px}</style>${zone.value}`;
}
entree.addEventListener('input', maj);
[gfm, sauts].forEach((c) => c.addEventListener('change', maj));
