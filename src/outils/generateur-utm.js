// Générateur de liens UTM : ajoute utm_source, utm_medium, utm_campaign (et terme, contenu) à une adresse.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, el } from '../commun/commun.js';
import { monterOutilTexte, champTexte, boutonCopier } from '../commun/outil-texte.js';

const textes = lireTextes();
const t = creerT(textes);
const { corps, utilise } = monterOutilTexte(document.querySelector('[data-outil]'), 'generateur-utm');
const adresse = champTexte(corps, { libelle: t('outil.adresse'), type: 'url', placeholder: 'https://www.exemple.fr/offre/' });
const grille = el('div', { class: 'ro-reglages ro-deux-colonnes' });
corps.append(grille);
const liste = (id, valeurs) => { const d = el('datalist', { id }); valeurs.forEach((v) => d.append(el('option', { value: v }))); corps.append(d); return id; };
const source = champTexte(grille, { libelle: t('outil.source'), placeholder: 'newsletter', aide: t('outil.source_aide'), attrs: { list: liste('ro-utm-s', ['google', 'facebook', 'instagram', 'linkedin', 'newsletter', 'qr-code', 'flyer', 'youtube', 'tiktok']) } });
const support = champTexte(grille, { libelle: t('outil.support'), placeholder: 'email', aide: t('outil.support_aide'), attrs: { list: liste('ro-utm-m', ['email', 'social', 'cpc', 'display', 'affiche', 'qr', 'referral', 'sms']) } });
const campagne = champTexte(grille, { libelle: t('outil.campagne'), placeholder: 'soldes-hiver-2026', aide: t('outil.campagne_aide') });
const terme = champTexte(grille, { libelle: t('outil.terme'), aide: t('outil.terme_aide') });
const contenu = champTexte(grille, { libelle: t('outil.contenu'), aide: t('outil.contenu_aide') });
const resultat = el('div', { class: 'ro-copie ro-utm', 'aria-live': 'polite' });
const alertes = el('ul', { class: 'ro-alertes' });
corps.append(el('p', { class: 'ro-etiquette', texte: t('outil.lien') }), resultat, alertes, el('p', { class: 'ro-aide', texte: t('outil.note') }));
const code = el('code', { class: 'ro-code' });
let lienActuel = '';
const qr = textes.liens?.['generateur-qr-code'];
resultat.append(code, boutonCopier(t, () => lienActuel, 'ro-bouton petit'));

export function construire(base, params) {
  const u = new URL(base);
  for (const [k, v] of Object.entries(params)) { u.searchParams.delete(k); if (v) u.searchParams.set(k, v); }
  return u.toString();
}

function maj() {
  alertes.replaceChildren();
  const a = [];
  const champs = { utm_source: source.value.trim(), utm_medium: support.value.trim(), utm_campaign: campagne.value.trim(), utm_term: terme.value.trim(), utm_content: contenu.value.trim() };
  let base = adresse.value.trim();
  if (base && !/^https?:\/\//i.test(base)) base = `https://${base}`;
  lienActuel = '';
  code.textContent = t('outil.vide');
  if (!base) return;
  try { lienActuel = construire(base, champs); } catch { a.push(t('outil.adresse_fausse')); }
  if (lienActuel) { code.textContent = lienActuel; utilise(); }
  if (!champs.utm_source || !champs.utm_medium || !champs.utm_campaign) a.push(t('outil.trois_champs'));
  if (Object.values(champs).some((v) => /[A-Z]/.test(v))) a.push(t('outil.majuscules'));
  if (Object.values(champs).some((v) => /\s/.test(v))) a.push(t('outil.espaces'));
  if (/[?&]utm_/i.test(adresse.value) && lienActuel) a.push(t('outil.deja_utm'));
  a.forEach((x) => alertes.append(el('li', { texte: x })));
  if (lienActuel && qr) alertes.append(el('li', { class: 'ro-ok' }, el('a', { href: qr, class: 'ro-lien' }, t('outil.faire_qr'))));
}
[adresse, source, support, campagne, terme, contenu].forEach((x) => x.addEventListener('input', maj));
maj();
