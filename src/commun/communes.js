// Code postal ↔ commune : API Découpage administratif (https://geo.api.gouv.fr, sans clé).
// Sources de l'API : Code officiel géographique et populations légales de l'Insee, base officielle des codes postaux
// de La Poste (Licence Ouverte). Fonctions pures, testées sans réseau.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { requete } from './donnees-publiques.js';

export const API_GEO = 'https://geo.api.gouv.fr/communes';
const CHAMPS = 'nom,code,codesPostaux,population,departement,region';
export const MAX_NOM = 20;

// Code postal (5 chiffres), département (2 chiffres, 2A, 2B, 971 à 976) ou nom de commune.
export function analyserSaisie(brut) {
  const s = String(brut ?? '').trim();
  if (!s) return null;
  const compact = s.replace(/\s/g, '').toUpperCase();
  if (/^\d{5}$/.test(compact)) return { type: 'cp', valeur: compact };
  if (/^\d{1,4}$/.test(compact)) return /^\d{2}$/.test(compact) || /^97[1-6]$/.test(compact) ? { type: 'dep', valeur: compact } : { type: 'incomplet', valeur: compact };
  if (/^2[AB]$/.test(compact)) return { type: 'dep', valeur: compact };
  const nom = s.replace(/\s+/g, ' ').slice(0, 80);
  if (nom.replace(/[^\p{L}]/gu, '').length < 2) return { type: 'court', valeur: nom };
  return { type: 'nom', valeur: nom };
}

export function urlCommunes(a) {
  if (a.type === 'cp') return requete(API_GEO, { codePostal: a.valeur, fields: CHAMPS });
  if (a.type === 'dep') return requete(API_GEO, { codeDepartement: a.valeur, fields: CHAMPS });
  if (a.type === 'nom') return requete(API_GEO, { nom: a.valeur, fields: CHAMPS, boost: 'population', limit: MAX_NOM });
  return '';
}

export function lireCommunes(json, a) {
  const l = (Array.isArray(json) ? json : []).map((c) => ({
    nom: String(c.nom ?? ''), insee: String(c.code ?? ''), codesPostaux: Array.isArray(c.codesPostaux) ? [...c.codesPostaux].sort() : [],
    population: Number.isFinite(c.population) ? c.population : null,
    departement: c.departement ? { code: String(c.departement.code), nom: String(c.departement.nom) } : null,
    region: c.region ? { code: String(c.region.code), nom: String(c.region.nom) } : null,
  }));
  // Recherche par nom : l'ordre de l'API (pertinence, puis population) est gardé. Sinon : la plus peuplée d'abord.
  if (a?.type !== 'nom') l.sort((x, y) => (y.population ?? -1) - (x.population ?? -1) || x.nom.localeCompare(y.nom, 'fr'));
  return l;
}

// Pour un code postal cherché, les autres codes postaux de la commune viennent après.
export function codesAffiches(commune, cherche) {
  if (!cherche) return commune.codesPostaux;
  return [cherche, ...commune.codesPostaux.filter((c) => c !== cherche)].filter((c, i, t) => commune.codesPostaux.includes(c) && t.indexOf(c) === i);
}

export const nombreLisible = (n, langue = 'fr') => (n == null ? '' : n.toLocaleString(langue === 'fr' ? 'fr-FR' : 'en-GB'));

// Département d'un code postal, sans appel (pour les outils qui ont seulement besoin du département : appels d'offres,
// versement mobilité). Règle de La Poste : les 2 premiers chiffres, 3 pour l'outre-mer (97x, 98x).
// Corse (20xxx) : 200 et 201 → 2A, 202 à 206 → 2B ; « sur: false » car quelques communes font exception.
// Monaco (980xx) n'est pas un département. Pour un résultat certain, lire la commune avec urlCommunes().
export function departementDuCodePostal(cp) {
  const c = String(cp ?? '').replace(/\s/g, '');
  if (!/^\d{5}$/.test(c) || c.startsWith('00')) return null;
  if (c.startsWith('980')) return null;
  if (/^9[78]/.test(c)) return { code: c.slice(0, 3), sur: true };
  if (c.startsWith('20')) return { code: +c[2] <= 1 ? '2A' : '2B', sur: false };
  return { code: c.slice(0, 2), sur: true };
}
