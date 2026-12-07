// Générateur de FAQ en JSON-LD (schema.org FAQPage), à coller dans une page.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, el, vider, icone } from '../commun/commun.js';
import { monterOutilTexte, sortieCode, boutonCopier } from '../commun/outil-texte.js';

const t = creerT(lireTextes());
const { corps, utilise } = monterOutilTexte(document.querySelector('[data-outil]'), 'generateur-json-ld-faq');
const liste = el('ol', { class: 'ro-paires' });
const ajouterBtn = el('button', { type: 'button', class: 'ro-bouton2' }, `+ ${t('outil.ajouter')}`);
corps.append(liste, ajouterBtn);
const alertes = el('ul', { class: 'ro-alertes' });
corps.append(alertes);
const { zone, boutons } = sortieCode(corps, { libelle: t('outil.code'), lignes: 14 });
boutons.append(boutonCopier(t, () => zone.value, 'ro-bouton'));
corps.append(el('p', { class: 'ro-aide', texte: t('outil.note') }));

let k = 0;
function paire(q = '', r = '') {
  const i = ++k;
  const qi = el('input', { id: `ro-q${i}`, class: 'ro-champ', maxlength: '300' });
  const ri = el('textarea', { id: `ro-r${i}`, class: 'ro-champ ro-texte', rows: '3', maxlength: '3000' });
  qi.value = q; ri.value = r;
  const li = el('li', { class: 'ro-paire' },
    el('div', { class: 'ro-champ-bloc' }, el('label', { for: qi.id, class: 'ro-etiquette', texte: t('outil.question') }), qi),
    el('div', { class: 'ro-champ-bloc' }, el('label', { for: ri.id, class: 'ro-etiquette', texte: t('outil.reponse') }), ri),
    el('button', { type: 'button', class: 'ro-icone', 'aria-label': t('outil.retirer'), onclick: () => { li.remove(); maj(); } }, icone('croix', 18)));
  [qi, ri].forEach((x) => x.addEventListener('input', maj));
  liste.append(li);
}

export function construire(paires) {
  const data = {
    '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: paires.map(({ q, r }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: r } })),
  };
  // « </ » est échappé : le bloc ne peut pas fermer la balise script par erreur.
  return `<script type="application/ld+json">\n${JSON.stringify(data, null, 2).replace(/<\//g, '<\\/')}\n</script>`;
}

function maj() {
  const paires = [...liste.querySelectorAll('.ro-paire')].map((li) => ({ q: li.querySelector('input').value.trim(), r: li.querySelector('textarea').value.trim().replace(/\s*\n\s*/g, ' ') })).filter((p) => p.q || p.r);
  vider(alertes);
  const a = [];
  if (paires.some((p) => !p.q || !p.r)) a.push(t('outil.incomplete'));
  const vus = new Set();
  if (paires.some((p) => { const x = p.q.toLowerCase(); const d = vus.has(x); vus.add(x); return d && x; })) a.push(t('outil.doublon'));
  if (paires.some((p) => /<(?!\/?(a|b|strong|em|i|br|p|ul|ol|li|h[1-6])\b)[a-z]/i.test(p.r))) a.push(t('outil.html'));
  a.forEach((x) => alertes.append(el('li', { texte: x })));
  const ok = paires.filter((p) => p.q && p.r);
  zone.value = ok.length ? construire(ok) : '';
  if (ok.length) utilise();
}
ajouterBtn.addEventListener('click', () => { paire(); liste.lastElementChild.querySelector('input').focus(); });
paire(); paire();
maj();
