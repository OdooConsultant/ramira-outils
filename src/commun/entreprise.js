// Fiche d'entreprise : lecture de l'API Recherche d'entreprises (https://recherche-entreprises.api.gouv.fr, sans clé).
// Données : base Sirene de l'Insee et RNE, Licence Ouverte 2.0. Fonctions pures, testées sans réseau.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { sirenValide, siretValide } from './facture.js';
import { requete } from './donnees-publiques.js';
import { NAF } from './naf.js';

export const API_ENTREPRISES = 'https://recherche-entreprises.api.gouv.fr/search';
export const PAR_PAGE = 10;

// Que contient le champ ? Un SIREN, un SIRET, ou un nom. La clé de Luhn est vérifiée ici, avant tout appel.
export function analyserSaisie(brut) {
  const s = String(brut ?? '').trim();
  if (!s) return null;
  const numero = /^[\d\s.\-_/oO]+$/.test(s) && /\d/.test(s);
  const chiffres = numero ? s.replace(/[oO]/g, '0').replace(/[\s.\-_/]/g, '') : '';
  if (numero) {
    if (chiffres.length === 9) return { type: 'siren', valeur: chiffres, cleOk: sirenValide(chiffres) };
    if (chiffres.length === 14) return { type: 'siret', valeur: chiffres, cleOk: siretValide(chiffres) };
    if (chiffres.length >= 3 && chiffres.length <= 6) return { type: 'nom', valeur: s };
    return { type: 'longueur', valeur: chiffres, n: chiffres.length };
  }
  const propre = s.replace(/\s+/g, ' ');
  if (propre.replace(/[^\p{L}\p{N}]/gu, '').length < 3) return { type: 'court', valeur: propre };
  return { type: 'nom', valeur: propre.slice(0, 120) };
}

// Lieu facultatif : code postal (5 chiffres) ou département (2 chiffres, 2A, 2B, 971 à 976).
export function analyserLieu(brut) {
  const s = String(brut ?? '').trim().toUpperCase().replace(/\s/g, '');
  if (!s) return {};
  if (/^\d{5}$/.test(s)) return { code_postal: s };
  if (/^(\d{2}|2A|2B|97[1-6])$/.test(s)) return { departement: s };
  return { invalide: true };
}

export function urlRecherche({ q, page = 1, actives = false, lieu = {} }) {
  return requete(API_ENTREPRISES, {
    q, page, per_page: PAR_PAGE, limite_matching_etablissements: 10,
    etat_administratif: actives ? 'A' : undefined,
    code_postal: lieu.code_postal, departement: lieu.departement,
  });
}

export const libelleNaf = (code) => (code ? NAF[code] ?? '' : '');

const nonDiffusible = (v) => typeof v === 'string' && /NON-DIFFUSIBLE/i.test(v);
const propre = (v) => (v == null || nonDiffusible(v) ? '' : String(v).trim());

function lireEtablissement(e) {
  if (!e) return null;
  return {
    siret: propre(e.siret), adresse: propre(e.adresse), actif: e.etat_administratif !== 'F', siege: Boolean(e.est_siege),
    activite: propre(e.activite_principale), creation: propre(e.date_creation), fermeture: propre(e.date_fermeture),
    enseignes: Array.isArray(e.liste_enseignes) ? e.liste_enseignes.filter(Boolean) : [],
  };
}

// Une ligne de résultat de l'API, réduite à ce que l'outil montre.
export function lireEntreprise(r) {
  const siege = lireEtablissement(r.siege);
  const vus = new Set(siege?.siret ? [siege.siret] : []);
  const autres = (r.matching_etablissements || []).map(lireEtablissement).filter((e) => e?.siret && !vus.has(e.siret) && vus.add(e.siret));
  return {
    siren: propre(r.siren),
    nom: propre(r.nom_complet) || propre(r.nom_raison_sociale),
    sigle: propre(r.sigle),
    actif: r.etat_administratif !== 'C',
    creation: propre(r.date_creation),
    fermeture: propre(r.date_fermeture),
    activite: propre(r.activite_principale),
    libelleActivite: libelleNaf(propre(r.activite_principale)),
    categorie: propre(r.categorie_entreprise),
    entrepreneurIndividuel: Boolean(r.complements?.est_entrepreneur_individuel),
    diffusionPartielle: r.statut_diffusion === 'P',
    nbEtablissements: Number(r.nombre_etablissements) || 0,
    nbOuverts: Number(r.nombre_etablissements_ouverts) || 0,
    siege,
    etablissements: autres,
    miseAJour: propre(r.date_mise_a_jour_insee || r.date_mise_a_jour),
  };
}

export function lireReponse(json) {
  return {
    total: Number(json?.total_results) || 0,
    pages: Number(json?.total_pages) || 0,
    page: Number(json?.page) || 1,
    entreprises: Array.isArray(json?.results) ? json.results.map(lireEntreprise) : [],
  };
}

export const groupes = (n) => String(n).replace(/(\d{3})(?=\d)/g, '$1 ');
export const siretLisible = (s) => (s && s.length === 14 ? `${groupes(s.slice(0, 9))} ${s.slice(9)}` : s);
export const lienAnnuaire = (siren) => `https://annuaire-entreprises.data.gouv.fr/entreprise/${siren}`;
