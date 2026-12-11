// Fiche d'entreprise : lecture de l'API Recherche d'entreprises (https://recherche-entreprises.api.gouv.fr, sans clé).
// Données : base Sirene de l'Insee et RNE, Licence Ouverte 2.0. Fonctions pures, testées sans réseau.
// Mêmes champs que la fiche de Truelle (truelle/app/Services/RechercheEntreprises) : raison sociale, SIREN, SIRET,
// adresse en trois parties, NAF rév. 2 et NAF 2025, état actif, tranche d'effectif, numéro de TVA. Champs vérifiés le 11/12/2026.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { sirenValide, siretValide, numeroTvaFr } from './facture.js';
import { requete } from './donnees-publiques.js';
import { NAF } from './naf.js';
import { NAF_2025 } from './naf2025.js';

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
export const libelleNaf2025 = (code) => (code ? NAF_2025[code] ?? '' : '');
// La NAF 2025 remplace la NAF rév. 2 dans Sirene au 1er janvier 2027 (Insee). Avant, le code officiel reste la NAF rév. 2.
export const BASCULE_NAF_2025 = '2027-01-01';
export const naf2025EnVigueur = (jour = new Date().toISOString().slice(0, 10)) => jour >= BASCULE_NAF_2025;

// Tranches d'effectif salarié de Sirene (codes de l'Insee). « NN » : aucun salarié déclaré sur l'année de référence.
export const TRANCHES_EFFECTIF = {
  NN: 'Pas de salarié déclaré', '00': '0 salarié au 31 décembre', '01': '1 ou 2 salariés', '02': '3 à 5 salariés',
  '03': '6 à 9 salariés', 11: '10 à 19 salariés', 12: '20 à 49 salariés', 21: '50 à 99 salariés', 22: '100 à 199 salariés',
  31: '200 à 249 salariés', 32: '250 à 499 salariés', 41: '500 à 999 salariés', 42: '1 000 à 1 999 salariés',
  51: '2 000 à 4 999 salariés', 52: '5 000 à 9 999 salariés', 53: '10 000 salariés et plus',
};
export const libelleEffectif = (code) => (code ? TRANCHES_EFFECTIF[code] ?? '' : '');

const nonDiffusible = (v) => typeof v === 'string' && /NON-DIFFUSIBLE|\[ND\]/i.test(v);
const propre = (v) => (v == null || nonDiffusible(v) ? '' : String(v).trim());

// Adresse en trois parties (voie, code postal, commune), comme Truelle. Une partie masquée ([ND]) est laissée vide.
export function adresseEnParties(e) {
  if (!e) return { voie: '', codePostal: '', commune: '' };
  const voie = [e.numero_voie, e.indice_repetition, e.type_voie, e.libelle_voie].map(propre).filter(Boolean).join(' ');
  const codePostal = propre(e.code_postal);
  // Les établissements « trouvés » n'ont que l'adresse d'un bloc : la voie est ce qui précède le code postal.
  const bloc = propre(e.adresse);
  const avant = !voie && codePostal && bloc.includes(` ${codePostal} `) ? bloc.slice(0, bloc.indexOf(` ${codePostal} `)).trim() : '';
  return {
    voie: [voie || avant, propre(e.complement_adresse)].filter(Boolean).join(', '),
    codePostal,
    commune: propre(e.libelle_commune) || propre(e.libelle_commune_etranger),
  };
}

function lireEtablissement(e) {
  if (!e) return null;
  return {
    siret: propre(e.siret), adresse: propre(e.adresse), parties: adresseEnParties(e), actif: e.etat_administratif !== 'F', siege: Boolean(e.est_siege),
    activite: propre(e.activite_principale), activite2025: propre(e.activite_principale_naf25), nomCommercial: propre(e.nom_commercial),
    creation: propre(e.date_creation), fermeture: propre(e.date_fermeture),
    enseignes: Array.isArray(e.liste_enseignes) ? e.liste_enseignes.filter(Boolean) : [],
    conventions: listeIdcc(e.liste_idcc),
  };
}

// Conventions collectives déclarées (IDCC, sans zéros devant). 9999 = « sans convention » dans les déclarations sociales.
export function listeIdcc(l) {
  return Array.isArray(l) ? [...new Set(l.map((x) => String(Number(x))).filter((x) => x !== 'NaN' && x !== '0' && x !== '9999'))] : [];
}

// Numéro de TVA : celui que publie l'API quand elle l'a (champ « tva »), sinon le calcul à partir du SIREN.
// Un numéro calculé n'est pas une preuve d'assujettissement : une entreprise en franchise de TVA peut ne pas en avoir.
export function numeroTva(r) {
  const publie = Array.isArray(r?.tva) ? propre(r.tva[0]) : '';
  if (/^FR[0-9A-Z]{2}\d{9}$/.test(publie)) return { numero: publie, origine: 'api' };
  const calcule = numeroTvaFr(propre(r?.siren));
  return calcule ? { numero: calcule, origine: 'calcul' } : { numero: '', origine: '' };
}

// Une ligne de résultat de l'API, réduite à ce que l'outil montre. siretCherche : l'établissement demandé (recherche
// par SIRET). Comme chez Truelle, cet établissement n'est actif que si lui ET l'entreprise sont actifs.
export function lireEntreprise(r, siretCherche = '') {
  const siege = lireEtablissement(r.siege);
  const vus = new Set(siege?.siret ? [siege.siret] : []);
  const autres = (r.matching_etablissements || []).map(lireEtablissement).filter((e) => e?.siret && !vus.has(e.siret) && vus.add(e.siret));
  const actif = r.etat_administratif !== 'C';
  const trouve = siretCherche ? [siege, ...autres].find((e) => e?.siret === siretCherche) ?? null : null;
  const tva = numeroTva(r);
  const activite = propre(r.activite_principale);
  const activite2025 = propre(r.activite_principale_naf25);
  const tranche = propre(r.tranche_effectif_salarie);
  return {
    siren: propre(r.siren),
    nom: propre(r.nom_complet) || propre(r.nom_raison_sociale),
    raisonSociale: propre(r.nom_raison_sociale) || propre(r.nom_complet),
    sigle: propre(r.sigle),
    actif,
    creation: propre(r.date_creation),
    fermeture: propre(r.date_fermeture),
    activite,
    libelleActivite: libelleNaf(activite),
    activite2025,
    libelleActivite2025: libelleNaf2025(activite2025),
    tranche,
    libelleTranche: libelleEffectif(tranche),
    anneeTranche: propre(r.annee_tranche_effectif_salarie),
    tva: tva.numero,
    tvaOrigine: tva.origine,
    categorie: propre(r.categorie_entreprise),
    entrepreneurIndividuel: Boolean(r.complements?.est_entrepreneur_individuel),
    diffusionPartielle: r.statut_diffusion === 'P',
    nbEtablissements: Number(r.nombre_etablissements) || 0,
    nbOuverts: Number(r.nombre_etablissements_ouverts) || 0,
    siege,
    etablissements: autres,
    // Établissement demandé par son SIRET (null si la recherche était un nom ou un SIREN).
    cherche: trouve ? { ...trouve, actif: trouve.actif && actif } : null,
    miseAJour: propre(r.date_mise_a_jour_insee || r.date_mise_a_jour),
    // Conventions collectives déclarées par l'entreprise (tous établissements) : liste_idcc des compléments.
    conventions: listeIdcc(r.complements?.liste_idcc),
  };
}

export function lireReponse(json, siretCherche = '') {
  return {
    total: Number(json?.total_results) || 0,
    pages: Number(json?.total_pages) || 0,
    page: Number(json?.page) || 1,
    entreprises: Array.isArray(json?.results) ? json.results.map((r) => lireEntreprise(r, siretCherche)) : [],
  };
}

// Bloc prêt à coller dans une facture, un devis ou l'en-tête d'une lettre : raison sociale, adresse, SIRET, TVA.
// Sert aussi aux futurs outils de lettres et de modèles (S5, S9). Rien d'inventé : une partie absente est omise.
export function blocCoordonnees(e, { libelleSiret = 'SIRET', libelleTva = 'N° TVA' } = {}) {
  const etab = e.cherche ?? e.siege;
  const p = etab?.parties ?? { voie: '', codePostal: '', commune: '' };
  return [
    e.raisonSociale || e.nom,
    p.voie,
    [p.codePostal, p.commune].filter(Boolean).join(' '),
    etab?.siret ? `${libelleSiret} : ${siretLisible(etab.siret)}` : (e.siren ? `SIREN : ${groupes(e.siren)}` : ''),
    e.tva ? `${libelleTva} : ${e.tva}` : '',
  ].filter(Boolean).join('\n');
}

export const groupes = (n) => String(n).replace(/(\d{3})(?=\d)/g, '$1 ');
export const siretLisible = (s) => (s && s.length === 14 ? `${groupes(s.slice(0, 9))} ${s.slice(9)}` : s);
export const lienAnnuaire = (siren) => `https://annuaire-entreprises.data.gouv.fr/entreprise/${siren}`;
