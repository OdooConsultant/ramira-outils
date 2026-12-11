// « Ma convention collective en clair » : règles de la loi (Code du travail) et calculs simples, sans DOM, testés.
// Chaque chiffre vient d'un article relu le 11/12/2026 sur code.travail.gouv.fr (texte officiel des articles)
// ou sur service-public.gouv.fr. Les règles des conventions viennent des données préparées (scripts/conventions).
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { feriesLocaux, compter, ajouter, cleDate, jourOuvreSuivant } from './jours-feries.js';

export const VERIFIE = '2026-12-11';
export const article = (id) => `https://code.travail.gouv.fr/code-du-travail/${id.toLowerCase()}`;

// Montants publics en vigueur au 11/12/2026.
export const SMIC = {
  horaire: 12.51, mensuel35h: 1897.35, // code.travail.gouv.fr « Quel est le salaire minimum ? », mis à jour le 01/12/2026
  source: 'https://code.travail.gouv.fr/contribution/quel-est-le-salaire-minimum',
};
export const IJSS = {
  // service-public.gouv.fr F3053 (vérifié le 01/12/2026) : 50 %, 3 salaires / 91,25, salaire retenu plafonné à 1,4 Smic = 2 656,29 € par mois.
  // L'exemple chiffré de cette page donne un maximum de 42,97 € qui correspond à un ancien plafond : on ne l'affiche pas, on le recalcule.
  taux: 0.5, diviseur: 91.25, plafondMensuel: 2656.29, carence: 3,
  source: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F3053',
};

/* ------------------------------------------------------------------ Dates */

export const date = (iso) => new Date(`${iso}T00:00:00Z`);
export const iso = (d) => cleDate(d);
const MOIS_LONGS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export const dateLongue = (isoOuDate) => {
  const d = typeof isoOuDate === 'string' ? date(isoOuDate) : isoOuDate;
  return `${d.getUTCDate() === 1 ? '1er' : d.getUTCDate()} ${MOIS_LONGS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};
const joursDansMois = (a, m) => new Date(Date.UTC(a, m + 1, 0)).getUTCDate();

// Ajoute n mois « de date à date » (31 janvier + 1 mois = 28 ou 29 février).
export function plusMois(d, n) {
  const a = d.getUTCFullYear(), m = d.getUTCMonth() + n;
  const cible = new Date(Date.UTC(a, m, 1));
  return new Date(Date.UTC(cible.getUTCFullYear(), cible.getUTCMonth(), Math.min(d.getUTCDate(), joursDansMois(cible.getUTCFullYear(), cible.getUTCMonth()))));
}
export const plusJours = (d, n) => new Date(d.getTime() + n * 86400000);

// Durée (résultat des données préparées) → texte : 1 mois, 2 semaines, 8 jours, 15 jours calendaires.
export function texteDuree({ valeur, unite }) {
  const v = Number(valeur);
  const nombre = Number.isInteger(v) ? String(v) : v.toLocaleString('fr-FR');
  const u = String(unite || '').trim();
  if (u === 'mois') return `${nombre} mois`;
  if (u.startsWith('semaine')) return `${nombre} semaine${v > 1 ? 's' : ''}`;
  if (u.startsWith('jour')) {
    const reste = u.replace(/^jours?\s*/, '');
    return `${nombre} jour${v > 1 ? 's' : ''}${reste ? ' ' + reste : ''}`;
  }
  return `${nombre} ${u}`.trim();
}

// Date de fin d'une durée qui part de la date donnée (lettre remise, ou première présentation du courrier).
export function finDuree(debut, { valeur, unite }) {
  const u = String(unite || '');
  if (u === 'mois') return plusMois(debut, valeur);
  if (u.startsWith('semaine')) return plusJours(debut, 7 * valeur);
  if (u.startsWith('jour')) return plusJours(debut, valeur);
  return null;
}

// Ancienneté de date à date : années, mois et jours entiers, et total en mois (pour les seuils de la loi).
export function anciennete(entreeIso, sortieIso) {
  const a = date(entreeIso), b = date(sortieIso);
  if (!(b > a)) return null;
  let ans = b.getUTCFullYear() - a.getUTCFullYear();
  let mois = b.getUTCMonth() - a.getUTCMonth();
  let jours = b.getUTCDate() - a.getUTCDate();
  if (jours < 0) { mois -= 1; const prec = new Date(Date.UTC(b.getUTCFullYear(), b.getUTCMonth(), 0)); jours += joursDansMois(prec.getUTCFullYear(), prec.getUTCMonth()); }
  if (mois < 0) { ans -= 1; mois += 12; }
  const totalMois = ans * 12 + mois;
  return { ans, mois, jours, totalMois, annees: totalMois / 12 + jours / 365.25 };
}

export function texteAnciennete(a) {
  if (!a) return '';
  const p = [];
  if (a.ans) p.push(`${a.ans} an${a.ans > 1 ? 's' : ''}`);
  if (a.mois) p.push(`${a.mois} mois`);
  if (a.jours || !p.length) p.push(`${a.jours} jour${a.jours > 1 ? 's' : ''}`);
  return p.length > 1 ? `${p.slice(0, -1).join(', ')} et ${p[p.length - 1]}` : p[0];
}

/* ------------------------------------------------------------------ Licenciement (loi) */

// L. 1234-1 : préavis légal selon l'ancienneté continue. null sous 6 mois : la convention ou les usages décident.
export function preavisLicenciementLegal(totalMois) {
  if (totalMois < 6) return null;
  return { valeur: totalMois < 24 ? 1 : 2, unite: 'mois', article: 'L1234-1' };
}

// R. 1234-4 : salaire de référence = la formule la plus avantageuse (12 derniers mois ou 3 derniers mois).
export const salaireReference = (m12, m3) => Math.max(Number(m12) || 0, Number(m3) || 0);

// L. 1234-9 (8 mois d'ancienneté), R. 1234-1 (mois complets au-delà des années pleines), R. 1234-2 (1/4 jusqu'à 10 ans, 1/3 au-delà).
// Sert aux tests et au repli : le simulateur utilise le moteur officiel (convention-moteur.js).
export function indemniteLegaleLicenciement(totalMois, salaireRef) {
  if (totalMois < 8) return 0;
  const annees = totalMois / 12;
  const jusqua10 = Math.min(annees, 10), auDela = Math.max(annees - 10, 0);
  return Math.round((salaireRef * jusqua10 / 4 + salaireRef * auDela / 3) * 100) / 100;
}

/* ------------------------------------------------------------------ Rupture conventionnelle : les dates (L. 1237-13, L. 1237-14) */

// Règles de service-public.gouv.fr F19030 (vérifié le 07/12/2026) :
// - rétractation : 15 jours calendaires à partir du lendemain de la signature ;
// - instruction par l'administration : 15 jours ouvrables à partir du lendemain de la réception de la demande ;
// - si le dernier jour d'un délai tombe un samedi, un dimanche ou un jour férié, il est prolongé au premier jour ouvrable suivant ;
// - date de rupture : au plus tôt le lendemain de l'homologation.
// On suppose la demande envoyée en ligne (TéléRC) et reçue le lendemain de la fin du délai de rétractation.
export function calendrierRupture(signatureIso, { feriesDe = (a) => feriesLocaux(a) } = {}) {
  const decaler = (d) => jourOuvreSuivant(d, feriesDe, false);
  const signature = date(signatureIso);
  const finRetractation = decaler(plusJours(signature, 15));
  const envoi = plusJours(finRetractation, 1);
  const finInstruction = decaler(ajouter(envoi, 15, feriesDe, true));
  const departPossible = plusJours(finInstruction, 1);
  return { signature, finRetractation, envoi, finInstruction, departPossible };
}

/* ------------------------------------------------------------------ Congés payés */

// L. 3141-3 : 2,5 jours ouvrables par mois de travail effectif, 30 au plus.
// L. 3141-5-1 : un arrêt maladie non professionnel donne 2 jours ouvrables par mois, 24 au plus par période.
// L. 3141-7 : un nombre de jours qui n'est pas entier est arrondi au jour supérieur.
export function congesAcquis(moisTravailles, moisMaladie = 0) {
  const travail = Math.max(0, Math.min(12, Number(moisTravailles) || 0));
  const maladie = Math.max(0, Math.min(12 - travail, Number(moisMaladie) || 0));
  const brut = 2.5 * travail + Math.min(24, 2 * maladie);
  return { jours: Math.min(30, Math.ceil(brut - 1e-9)), brut, travail, maladie };
}

// L. 3141-24 : indemnité = le dixième de la rémunération brute de la période de référence (au prorata des jours pris),
// ou le salaire que la personne aurait touché en travaillant (« maintien de salaire ») si c'est plus. La plus haute s'applique.
// Le maintien est estimé ici avec 26 jours ouvrables par mois (méthode simplifiée, à vérifier sur la paie réelle).
export function indemniteConges({ brutPeriode, joursAcquis, joursPris, salaireMensuel }) {
  const dixieme = joursAcquis > 0 ? (brutPeriode / 10) * (joursPris / joursAcquis) : 0;
  const maintien = salaireMensuel > 0 ? (salaireMensuel / 26) * joursPris : 0;
  const r = (x) => Math.round(x * 100) / 100;
  return { dixieme: r(dixieme), maintien: r(maintien), retenue: r(Math.max(dixieme, maintien)), methode: dixieme >= maintien ? 'dixieme' : 'maintien' };
}

/* ------------------------------------------------------------------ Mois incomplet (entrée ou sortie en cours de mois) */

// La loi ne fixe pas une méthode unique. On montre les deux plus courantes :
// - jours calendaires : salaire × jours de présence / jours du mois ;
// - jours ouvrés réels : salaire × jours ouvrés de présence / jours ouvrés du mois (jours fériés de métropole retirés).
export function prorata(salaire, debutIso, finIso, { feriesDe = (a) => feriesLocaux(a) } = {}) {
  const d = date(debutIso), f = date(finIso);
  if (!(f >= d) || d.getUTCMonth() !== f.getUTCMonth() || d.getUTCFullYear() !== f.getUTCFullYear()) return null;
  const premier = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
  const dernier = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0));
  const mois = compter(premier, dernier, feriesDe), presence = compter(d, f, feriesDe);
  const r = (x) => Math.round(x * 100) / 100;
  return {
    calendaires: { jours: presence.calendaires, sur: mois.calendaires, montant: r(salaire * presence.calendaires / mois.calendaires) },
    ouvres: { jours: presence.ouvres, sur: mois.ouvres, montant: mois.ouvres ? r(salaire * presence.ouvres / mois.ouvres) : 0 },
  };
}

/* ------------------------------------------------------------------ Heures supplémentaires */

// L. 3121-36 : sans accord, +25 % pour les 8 premières heures au-delà de 35 h par semaine, +50 % ensuite.
// Un accord d'entreprise ou de branche peut prévoir d'autres taux (10 % au moins, L. 3121-33).
export function heuresSup(tauxHoraire, heuresSemaine) {
  const sup = Math.max(0, (Number(heuresSemaine) || 0) - 35);
  const a25 = Math.min(sup, 8), a50 = Math.max(sup - 8, 0);
  const r = (x) => Math.round(x * 100) / 100;
  return { heures: sup, a25, a50, montant25: r(a25 * tauxHoraire * 1.25), montant50: r(a50 * tauxHoraire * 1.5), total: r(a25 * tauxHoraire * 1.25 + a50 * tauxHoraire * 1.5), gainMajoration: r(a25 * tauxHoraire * 0.25 + a50 * tauxHoraire * 0.5) };
}

/* ------------------------------------------------------------------ Arrêt maladie */

// Indemnité journalière de la Sécurité sociale (service-public.gouv.fr F3053) : 50 % du salaire journalier de base
// (3 derniers salaires bruts / 91,25), salaire retenu plafonné à 1,4 Smic par mois, après 3 jours de carence.
export function indemniteJournaliere(salaireMensuelBrut) {
  // Arrondi au centime inférieur, comme l'exemple de service-public.gouv.fr (6 000 € / 91,25 = 65,75 € ; IJ = 32,87 €).
  const tronque = (x) => Math.floor(x * 100 + 1e-7) / 100;
  const retenu = Math.min(Number(salaireMensuelBrut) || 0, IJSS.plafondMensuel);
  const base = tronque((retenu * 3) / IJSS.diviseur);
  return { base, ij: tronque(base * IJSS.taux), plafonne: salaireMensuelBrut > IJSS.plafondMensuel };
}

// Maintien de salaire légal par l'employeur (L. 1226-1, D. 1226-1 et suivants, tableau du Code du travail numérique) :
// au moins 1 an d'ancienneté ; 7 jours de carence ; 90 % puis 66,66 % du brut, durées selon l'ancienneté.
export function maintienLegal(ansAnciennete) {
  const a = Math.floor(Number(ansAnciennete) || 0);
  if (a < 1) return null;
  const palier = a <= 5 ? 30 : a <= 10 ? 40 : a <= 15 ? 50 : a <= 20 ? 60 : a <= 25 ? 70 : a <= 30 ? 80 : 90;
  return { jours90: palier, jours66: palier, carence: 7, articles: ['L1226-1', 'D1226-1', 'D1226-2'] };
}

/* ------------------------------------------------------------------ Période d'essai */

// L. 1221-19 : durée maximale du CDI ; L. 1221-21 : renouvelable une fois si un accord de branche étendu le prévoit.
export const ESSAI_LEGAL = {
  ouvrier: { libelle: 'Ouvrier ou employé', mois: 2, max: 4 },
  technicien: { libelle: 'Technicien ou agent de maîtrise', mois: 3, max: 6 },
  cadre: { libelle: 'Cadre', mois: 4, max: 8 },
};

// Délai de prévenance pour mettre fin à l'essai. Employeur (L. 1221-25) : 24 h, 48 h, 2 semaines, 1 mois selon la présence.
// Salarié (L. 1221-26) : 48 h, ou 24 h sous 8 jours de présence.
export function delaiPrevenance(qui, joursPresence) {
  const j = Number(joursPresence) || 0;
  if (qui === 'salarie') return j < 8 ? { texte: '24 heures', article: 'L1221-26' } : { texte: '48 heures', article: 'L1221-26' };
  if (j < 8) return { texte: '24 heures', article: 'L1221-25' };
  if (j <= 31) return { texte: '48 heures', article: 'L1221-25' };
  if (j <= 92) return { texte: '2 semaines', article: 'L1221-25' };
  return { texte: '1 mois', article: 'L1221-25' };
}

/* ------------------------------------------------------------------ Arbres des préavis (données préparées) */

// Suit un arbre de questions avec les réponses données (indices des choix). Renvoie la question suivante ou la feuille.
export function suivre(arbre, reponses = []) {
  let n = arbre;
  const chemin = [];
  for (const i of reponses) {
    if (!n?.choix?.[i]) break;
    chemin.push({ question: n.question, reponse: n.choix[i].libelle });
    n = n.choix[i].suite;
  }
  return { noeud: n, chemin, fini: Boolean(n && !n.choix) };
}

export function feuilles(arbre, chemin = []) {
  if (!arbre) return [];
  if (!arbre.choix) return [{ chemin, ...arbre }];
  return arbre.choix.flatMap((c) => feuilles(c.suite, [...chemin, c.libelle]));
}

// Une feuille est affichable si elle a un chiffre et au moins un article (la règle : jamais de chiffre sans source).
export const feuilleSure = (f) => Boolean(f?.resultat && typeof f.resultat.valeur === 'number' && (f.references?.length || f.choisi === 'LEGAL'));

// La convention donne-t-elle plus que la loi ? (badge vert)
export const conventionPlus = (f) => f?.choisi === 'AGREEMENT';

/* ------------------------------------------------------------------ Lettres */

const blanc = '[…]';
export function lettreDemission({ nom = '', adresse = '', entreprise = '', adresseEntreprise = '', ville = '', dateLettre, preavis, fin, convention }) {
  return [
    nom || '[Votre prénom et nom]', adresse || '[Votre adresse]', '',
    entreprise || '[Nom de l’entreprise]', adresseEntreprise || '[Adresse de l’entreprise]', '',
    `${ville || '[Ville]'}, le ${dateLettre ? dateLongue(dateLettre) : blanc}`, '',
    'Objet : démission', 'Lettre remise en main propre contre décharge (ou envoyée en recommandé avec avis de réception)', '',
    'Madame, Monsieur,', '',
    'Je vous informe de ma démission de mon poste.', '',
    preavis
      ? `Mon préavis est de ${preavis}${convention ? `, selon la convention collective ${convention}` : ''}. Mon dernier jour de travail sera donc le ${fin ? dateLongue(fin) : blanc}, sauf accord entre nous sur une autre date.`
      : 'Je respecterai le préavis prévu par ma convention collective ou par les usages.',
    '',
    'Je vous remercie de me remettre à mon départ mon certificat de travail, mon reçu pour solde de tout compte et mon attestation France Travail.', '',
    'Je vous prie d’agréer, Madame, Monsieur, mes salutations distinguées.', '', '[Signature]',
  ].join('\n');
}

export function lettreDemandeRupture({ nom = '', adresse = '', entreprise = '', adresseEntreprise = '', ville = '', dateLettre }) {
  return [
    nom || '[Votre prénom et nom]', adresse || '[Votre adresse]', '',
    entreprise || '[Nom de l’entreprise]', adresseEntreprise || '[Adresse de l’entreprise]', '',
    `${ville || '[Ville]'}, le ${dateLettre ? dateLongue(dateLettre) : blanc}`, '',
    'Objet : demande d’entretien en vue d’une rupture conventionnelle', '',
    'Madame, Monsieur,', '',
    'Je souhaite vous rencontrer pour parler d’une rupture conventionnelle de mon contrat de travail, dans le cadre des articles L. 1237-11 et suivants du Code du travail.', '',
    'Je vous propose d’en parler lors d’un entretien, à la date qui vous conviendra. Je pourrai m’y faire assister, comme la loi le permet.', '',
    'Je vous prie d’agréer, Madame, Monsieur, mes salutations distinguées.', '', '[Signature]',
  ].join('\n');
}

export function lettreFinEssai({ nom = '', adresse = '', entreprise = '', adresseEntreprise = '', ville = '', dateLettre, delai, dernierJour }) {
  return [
    nom || '[Votre prénom et nom]', adresse || '[Votre adresse]', '',
    entreprise || '[Nom de l’entreprise]', adresseEntreprise || '[Adresse de l’entreprise]', '',
    `${ville || '[Ville]'}, le ${dateLettre ? dateLongue(dateLettre) : blanc}`, '',
    'Objet : fin de ma période d’essai', '',
    'Madame, Monsieur,', '',
    'Je vous informe que je mets fin à ma période d’essai.', '',
    `Je respecte le délai de prévenance de ${delai || blanc}. Mon dernier jour de travail sera le ${dernierJour ? dateLongue(dernierJour) : blanc}.`, '',
    'Je vous remercie de me remettre à mon départ mon certificat de travail, mon reçu pour solde de tout compte et mon attestation France Travail.', '',
    'Je vous prie d’agréer, Madame, Monsieur, mes salutations distinguées.', '', '[Signature]',
  ].join('\n');
}

export { iso as cle };
