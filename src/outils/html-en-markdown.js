// HTML en Markdown (turndown, MIT). Le HTML collé est lu par le navigateur sans exécuter ses scripts.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, el, puces } from '../commun/commun.js';
import { monterOutilTexte, zoneTexte, sortieCode, boutonCopier, boutonTelecharger } from '../commun/outil-texte.js';

const t = creerT(lireTextes());
const cle = 'html-en-markdown';
const { corps, utilise } = monterOutilTexte(document.querySelector('[data-outil]'), cle);
const entree = zoneTexte(corps, { libelle: t('outil.html'), lignes: 10, placeholder: '<h1>Titre</h1>\n<p>Un paragraphe avec <strong>du gras</strong>.</p>' });
const titres = puces(corps, { titre: t('outil.style_titres'), nom: 'titres', valeur: 'atx', choix: [{ valeur: 'atx', libelle: '# Titre' }, { valeur: 'setext', libelle: 'Titre\\n=====' }] });
const puceStyle = puces(corps, { titre: t('outil.style_listes'), nom: 'puce', valeur: '-', choix: [{ valeur: '-', libelle: '- point' }, { valeur: '*', libelle: '* point' }] });
const { zone, boutons } = sortieCode(corps, { libelle: t('outil.markdown'), lignes: 12 });
boutons.append(boutonCopier(t, () => zone.value, 'ro-bouton'), boutonTelecharger(t, t('outil.telecharger'), () => ({ blob: new Blob([zone.value], { type: 'text/markdown;charset=utf-8' }), nom: 'texte.md' }), cle));
boutons.lastElementChild.className = 'ro-bouton2';
corps.append(el('p', { class: 'ro-aide', texte: t('outil.note') }));

let Turndown = null;
async function maj() {
  if (!entree.value.trim()) { zone.value = ''; return; }
  utilise();
  Turndown = Turndown || (await import('turndown')).default;
  const td = new Turndown({ headingStyle: titres.lire(), bulletListMarker: puceStyle.lire(), codeBlockStyle: 'fenced', emDelimiter: '*' });
  td.remove(['script', 'style', 'noscript', 'iframe', 'form']);
  // DOMParser : pas de chargement d'images ni d'exécution de scripts.
  const doc = new DOMParser().parseFromString(entree.value, 'text/html');
  zone.value = td.turndown(doc.body).trim() + '\n';
}
entree.addEventListener('input', maj);
[titres, puceStyle].forEach((p) => p.groupe.addEventListener('change', maj));
