// Générateur de llms.txt (proposition llmstxt.org) : titre, résumé, puis des rubriques de liens en Markdown.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, el, icone } from '../commun/commun.js';
import { monterOutilTexte, champTexte, zoneTexte, sortieCode, boutonCopier, boutonTelecharger } from '../commun/outil-texte.js';

const t = creerT(lireTextes());
const cleOutil = 'generateur-llms-txt';
const { corps, utilise } = monterOutilTexte(document.querySelector('[data-outil]'), cleOutil);
const nom = champTexte(corps, { libelle: t('outil.nom'), placeholder: t('outil.nom_exemple'), attrs: { maxlength: '120' } });
const resume = zoneTexte(corps, { libelle: t('outil.resume'), lignes: 2, placeholder: t('outil.resume_exemple'), attrs: { maxlength: '400' } });
const details = zoneTexte(corps, { libelle: t('outil.details'), lignes: 3, placeholder: t('outil.details_exemple'), attrs: { maxlength: '2000' } });
const rubriques = el('div', { class: 'ro-rubriques' });
const ajouterRub = el('button', { type: 'button', class: 'ro-bouton2' }, `+ ${t('outil.ajouter_rubrique')}`);
corps.append(el('p', { class: 'ro-etiquette', texte: t('outil.rubriques') }), el('p', { class: 'ro-aide', texte: t('outil.rubriques_aide') }), rubriques, ajouterRub);
const { zone, boutons } = sortieCode(corps, { libelle: t('outil.apercu'), lignes: 14 });
boutons.append(boutonTelecharger(t, t('outil.telecharger'), () => ({ blob: new Blob([zone.value], { type: 'text/plain;charset=utf-8' }), nom: 'llms.txt' }), cleOutil), boutonCopier(t, () => zone.value));
const alertes = el('ul', { class: 'ro-alertes' });
corps.append(alertes, el('p', { class: 'ro-aide', texte: t('outil.note') }));

function lien(rub, u = '', titre = '', desc = '') {
  const l = el('div', { class: 'ro-lien-ligne' });
  const cu = el('input', { class: 'ro-champ', type: 'url', placeholder: 'https://www.exemple.fr/page/', 'aria-label': t('outil.adresse') });
  const ct = el('input', { class: 'ro-champ', placeholder: t('outil.titre_page'), 'aria-label': t('outil.titre_page') });
  const cd = el('input', { class: 'ro-champ', placeholder: t('outil.description'), 'aria-label': t('outil.description') });
  cu.value = u; ct.value = titre; cd.value = desc;
  [cu, ct, cd].forEach((x) => x.addEventListener('input', maj));
  l.append(cu, ct, cd, el('button', { type: 'button', class: 'ro-icone', 'aria-label': t('outil.retirer'), onclick: () => { l.remove(); maj(); } }, icone('croix', 18)));
  rub.querySelector('.ro-liens').append(l);
}
function rubrique(titre = '') {
  const r = el('fieldset', { class: 'ro-rubrique' });
  const ct = el('input', { class: 'ro-champ ro-champ-titre', placeholder: t('outil.rubrique_exemple'), 'aria-label': t('outil.nom_rubrique') });
  ct.value = titre;
  ct.addEventListener('input', maj);
  r.append(ct, el('div', { class: 'ro-liens' }),
    el('div', { class: 'ro-ligne-boutons' },
      el('button', { type: 'button', class: 'ro-lien', onclick: () => { lien(r); maj(); } }, `+ ${t('outil.ajouter_lien')}`),
      el('button', { type: 'button', class: 'ro-lien', onclick: () => { r.remove(); maj(); } }, t('outil.retirer_rubrique'))));
  rubriques.append(r);
  lien(r);
  return r;
}

const propre = (s) => s.replace(/\s+/g, ' ').trim();
export function construire({ nom: n, resume: r, details: d, rubriques: rs }) {
  const l = [`# ${propre(n)}`, ''];
  if (propre(r)) l.push(`> ${propre(r)}`, '');
  if (d.trim()) l.push(d.trim(), '');
  for (const rub of rs) {
    const liens = rub.liens.filter((x) => x.url);
    if (!liens.length) continue;
    l.push(`## ${propre(rub.titre) || 'Pages'}`, '');
    for (const x of liens) l.push(`- [${propre(x.titre) || x.url}](${x.url.trim()})${propre(x.desc) ? `: ${propre(x.desc)}` : ''}`);
    l.push('');
  }
  return l.join('\n').trimEnd() + '\n';
}

function maj() {
  const donnees = {
    nom: nom.value, resume: resume.value, details: details.value,
    rubriques: [...rubriques.querySelectorAll('.ro-rubrique')].map((r) => ({
      titre: r.querySelector('.ro-champ-titre').value,
      liens: [...r.querySelectorAll('.ro-lien-ligne')].map((l) => { const [u, ti, de] = l.querySelectorAll('input'); return { url: u.value.trim(), titre: ti.value, desc: de.value }; }),
    })),
  };
  alertes.replaceChildren();
  if (!propre(donnees.nom)) { zone.value = ''; return; }
  utilise();
  zone.value = construire(donnees);
  const mauvais = donnees.rubriques.flatMap((r) => r.liens).filter((x) => x.url && !/^https?:\/\/[^\s/]+\.[^\s]+/.test(x.url));
  if (mauvais.length) alertes.append(el('li', { texte: t('outil.adresse_fausse', { n: mauvais.length }) }));
  if (!propre(donnees.resume)) alertes.append(el('li', { texte: t('outil.resume_vide') }));
}
[nom, resume, details].forEach((x) => x.addEventListener('input', maj));
ajouterRub.addEventListener('click', () => { rubrique(); maj(); });
rubrique(t('outil.rubrique_defaut'));
maj();
