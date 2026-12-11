// Rappels de produits : jeu RappelConso V2 (DGCCRF), API Opendatasoft de data.economie.gouv.fr, sans clé.
// Logique reprise de l'appli « Rappels produits » (apps-mobiles, RecallRepository + Gtin du socle) : mêmes champs,
// mêmes filtres, réponse refiltrée sur l'appareil pour un code-barres. Fonctions pures, testées sans réseau.
// Règles de l'appli reprises ici : une réponse est toujours datée ; jamais « produit sûr », seulement « aucun rappel
// publié » ; le lot décide (égalité stricte après nettoyage) ; sans lot, on ne conclut jamais « concerné ».
// Jeu revérifié le 11/12/2026 : rappelconso-v2-gtin-espaces répond (200, CORS *), 10 catégories, lignes
// d'identification « GTIN$lot$type de date$date de début$date de fin ».
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { cleGs1 } from './codebarres.js';
import { requete } from './donnees-publiques.js';

export const API_RAPPELS = 'https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets/rappelconso-v2-gtin-espaces/records';
export const PAR_PAGE = 20;
// Appli « Rappels produits » (apps-mobiles/apps/rappels_produits) : liens de store à remplir quand elle sera publiée.
// Vides, l'encadré « Suivez vos produits sur votre téléphone » ne s'affiche pas.
export const APPLI_RAPPELS = { android: '', ios: '' };

// Champs lus : seulement ceux que l'outil montre (réponse plus légère).
export const CHAMPS = ['numero_fiche', 'id', 'libelle', 'marque_produit', 'modeles_ou_references', 'categorie_produit',
  'sous_categorie_produit', 'date_publication', 'motif_rappel', 'risques_encourus', 'preconisations_sanitaires',
  'description_complementaire_risque', 'conduites_a_tenir_par_le_consommateur', 'identification_produits',
  'distributeurs', 'zone_geographique_de_vente', 'date_de_fin_de_la_procedure_de_rappel', 'lien_vers_la_fiche_rappel'].join(',');

// Les 10 catégories publiées (valeurs exactes du champ categorie_produit, relevées le 10/12/2026).
export const CATEGORIES = ['alimentation', 'automobiles et moyens de déplacement', 'bébés-enfants (hors alimentaire)',
  'maison-habitat', 'appareils électriques, outils', 'hygiène-beauté', 'vêtements, mode, epi', 'sports-loisirs',
  'equipements de communication', 'autres'];

/* ------------------------------------------------------------------ Codes-barres (GTIN) */

export const normaliserGtin = (s) => String(s ?? '').replace(/[\s\-_./]/g, '');
const formeGtin = (c) => /^\d+$/.test(c) && [8, 12, 13, 14].includes(c.length);
export function gtinValide(s) {
  const c = normaliserGtin(s);
  return formeGtin(c) && cleGs1(c.slice(0, -1)) === c.at(-1);
}
// Forme à 14 chiffres pour comparer deux écritures du même produit (UPC-A 12 chiffres = EAN-13 avec un 0 devant).
export const canonique = (s) => { const c = normaliserGtin(s); return formeGtin(c) ? c.padStart(14, '0') : c; };
// Écritures usuelles du même code, pour interroger une base qui garde le texte publié.
export function variantes(s) {
  const c = normaliserGtin(s);
  if (!c) return [];
  if (!formeGtin(c)) return [c];
  const out = new Set([c]);
  if (c.length === 12) out.add(`0${c}`);
  if (c.length === 13 && c.startsWith('0')) out.add(c.slice(1));
  if (c.length === 14 && c.startsWith('0')) { out.add(c.slice(1)); if (c.startsWith('00')) out.add(c.slice(2)); }
  return [...out];
}

/* ------------------------------------------------------------------ Filtres (langage ODSQL) */

// Guillemets et barres obliques inverses retirés : la saisie ne peut pas sortir de la chaîne du filtre.
export const nettoyerMots = (q) => String(q ?? '').replace(/["\\]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);

// Filtres essayés dans l'ordre : le premier refusé (erreur 400) passe au suivant, comme dans l'appli.
export function filtresMots(q) {
  const m = nettoyerMots(q);
  return [`search(libelle, "${m}") OR search(marque_produit, "${m}") OR search(modeles_ou_references, "${m}")`, `"${m}"`];
}
export function filtresGtin(code) {
  const v = variantes(code);
  return [v.map((x) => `search(identification_produits, "${x}")`).join(' OR '), v.map((x) => `"${x}"`).join(' OR ')];
}
export const filtreCategorie = (c) => (CATEGORIES.includes(c) ? `categorie_produit = "${c}"` : '');

export function combiner(...parties) {
  const p = parties.filter(Boolean);
  return p.length > 1 ? p.map((x) => `(${x})`).join(' AND ') : p[0] ?? '';
}

export function urlRappels({ where = '', limite = PAR_PAGE, decalage = 0 } = {}) {
  return requete(API_RAPPELS, { select: CHAMPS, where: where || undefined, order_by: 'date_publication desc', limit: limite, offset: decalage || undefined });
}

/* ------------------------------------------------------------------ Lecture d'une fiche */

const texte = (v) => (v == null ? '' : String(v).trim());
const phrase = (s) => { const x = texte(s); return x ? x[0].toUpperCase() + x.slice(1) : ''; };

// identification_produits : une ligne par produit, « GTIN$lot$type de date$date$date de fin » (champs vides possibles).
// Deux dates = une plage (« du … au … »). Le type de date « non concerné » est retiré.
export function lireIdentifiants(liste) {
  const l = Array.isArray(liste) ? liste : liste ? [liste] : [];
  return l.map((ligne) => {
    const [gtin = '', lot = '', typeDate = '', date = '', dateFin = ''] = String(ligne).split('$').map((x) => x.trim());
    const g = normaliserGtin(gtin);
    const type = /^non concern/i.test(typeDate) ? '' : typeDate;
    return { gtin: gtinValide(g) ? g : '', brut: gtinValide(g) ? '' : gtin, lot, typeDate: type, date, dateFin: dateFin && dateFin !== date ? dateFin : '' };
  }).filter((x) => x.gtin || x.brut || x.lot || x.date);
}

/* ------------------------------------------------------------------ Lots */

// Un lot se compare sans casse, sans espaces ni séparateurs, et sans le mot « lot » ou « n° » devant (comme l'appli).
export function normaliserLot(s) {
  return String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim()
    .replace(/^(N[°O]\s*)?(LOTS?\b\s*:?\s*)?(N[°O]\s*:?\s*)?/, '')
    .replace(/[\s\-_./:°]/g, '');
}
export const tousLesLots = (texte) => /^tous les lots$/i.test(String(texte ?? '').trim());
// Le champ lot publié peut citer plusieurs lots : « 26211006 et 26211005 », « A / B », « r42  r43 ». On ne garde que des
// morceaux entiers. Une plage (« 299 à 331 ») ou une phrase ne donne jamais « rappelé » : elle reste « à vérifier ».
export function lotsPublies(texte) {
  const s = String(texte ?? '').trim();
  if (!s || tousLesLots(s)) return [];
  return s.split(/\s*(?:[,;|]|\s\/\s|\s-\s|\set\s|\s{2,})\s*/i).map(normaliserLot).filter((x) => x.length >= 2);
}

// Verdict d'une vérification par code-barres, comme l'appli :
// 'lot_rappele' (le lot tapé est cité, ou la fiche vise tous les lots), 'lot_a_verifier' (référence rappelée, lot
// absent ou différent : on ne dit jamais « non concerné »), 'aucun_rappel' (jamais « sûr »).
export function verdictCode(rappels, code, lot = '') {
  const vises = rappels.filter((r) => couvreGtin(r, code));
  if (!vises.length) return { verdict: 'aucun_rappel', rappels: [] };
  const l = normaliserLot(lot);
  const lignes = (r) => r.identifiants.filter((i) => !i.gtin || canonique(i.gtin) === canonique(code));
  const tous = vises.filter((r) => lignes(r).some((i) => tousLesLots(i.lot)));
  const exacts = l ? vises.filter((r) => lignes(r).some((i) => lotsPublies(i.lot).includes(l))) : [];
  const touches = [...new Set([...exacts, ...tous])];
  if (touches.length) return { verdict: 'lot_rappele', rappels: touches, tousLesLots: !exacts.length };
  return { verdict: 'lot_a_verifier', rappels: vises, lotTape: Boolean(l) };
}

export function lireRappel(r) {
  const ids = lireIdentifiants(r.identification_produits);
  const marque = texte(r.marque_produit);
  return {
    fiche: texte(r.numero_fiche) || texte(r.id),
    titre: phrase(r.libelle),
    marque: marque === '/' ? '' : phrase(marque),
    references: texte(r.modeles_ou_references).split('¤').map((s) => s.trim()).filter(Boolean),
    categorie: phrase(r.categorie_produit),
    sousCategorie: phrase(r.sous_categorie_produit),
    publie: texte(r.date_publication),
    motif: phrase(r.motif_rappel),
    risques: [r.risques_encourus, r.description_complementaire_risque, r.preconisations_sanitaires].map(phrase).filter(Boolean),
    conduites: texte(r.conduites_a_tenir_par_le_consommateur).split('|').map(phrase).filter(Boolean),
    identifiants: ids,
    distributeurs: phrase(r.distributeurs),
    zone: phrase(r.zone_geographique_de_vente),
    finProcedure: texte(r.date_de_fin_de_la_procedure_de_rappel),
    lien: /^https:\/\/rappel\.conso\.gouv\.fr\//.test(texte(r.lien_vers_la_fiche_rappel)) ? texte(r.lien_vers_la_fiche_rappel) : '',
  };
}

export function lireReponse(json) {
  return { total: Number(json?.total_count) || 0, rappels: Array.isArray(json?.results) ? json.results.map(lireRappel) : [] };
}

// Vrai si la fiche cite ce code-barres (comparaison sur la forme à 14 chiffres).
export const couvreGtin = (rappel, code) => rappel.identifiants.some((i) => i.gtin && canonique(i.gtin) === canonique(code));

// La procédure de rappel est-elle terminée à cette date ?
export const procedureTerminee = (rappel, aujourdhui = new Date().toISOString().slice(0, 10)) => Boolean(rappel.finProcedure) && rappel.finProcedure.slice(0, 10) < aujourdhui;
