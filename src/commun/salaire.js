// Salaire brut, net et coût employeur, avec les règles officielles de l'URSSAF (modele-social, MIT) et le moteur publicodes (MIT).
// Source : https://mon-entreprise.urssaf.fr/simulateurs/salaire-brut-net (contrôle par l'API https://mon-entreprise.urssaf.fr/api/v1/evaluate).
// Règles vérifiées le 11/12/2026 : dépôt betagouv/mon-entreprise du 09/12/2026 (Smic du 1er décembre 2026), voir regles-urssaf.js.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
//
// Aucune fonction de ce fichier ne touche au réseau : les règles sont dans le paquet, chargé dans la page.

export const VERIFIE = '11/12/2026';
export const REGLES_AU = '2026-12-01'; // date des règles (Smic, plafond, taux) prise par le moteur
export const REGLES_JUSQU_AU = '2026-12-31'; // au-delà, l'écran prévient que les taux de l'année nouvelle ne sont pas encore là

// Ce que représente le montant tapé → règle publicodes et unité.
export const ENTREES = {
  brut: { regle: 'salarié . contrat . salaire brut', unite: '€/mois' },
  brut_annuel: { regle: 'salarié . contrat . salaire brut', unite: '€/an' },
  net: { regle: 'salarié . rémunération . net . à payer avant impôt', unite: '€/mois' },
  cout: { regle: 'salarié . coût total employeur', unite: '€/mois' },
};

const SEUILS = { 'moins-11': 'moins de 11', '11-49': 'moins de 50', '50-plus': 'moins de 150' };

// Lignes du détail. Chaque ligne : libellé, règle, côté. Les exonérations sont des montants à déduire.
export const LIGNES = [
  ['Sécurité sociale : vieillesse', 'salarié . cotisations . vieillesse . salarié', 'salarie'],
  ['Retraite complémentaire', 'salarié . cotisations . retraite complémentaire . salarié', 'salarie'],
  ['Contribution d’équilibre général (CEG)', 'salarié . cotisations . CEG . salarié', 'salarie'],
  ['Contribution d’équilibre technique (CET)', 'salarié . cotisations . CET . salarié', 'salarie'],
  ['APEC (cadres)', 'salarié . cotisations . APEC . salarié', 'salarie'],
  ['Prévoyance', 'salarié . cotisations . prévoyances . salarié', 'salarie'],
  ['CSG et CRDS', 'salarié . cotisations . CSG-CRDS', 'salarie'],
  ['Maladie (salarié)', 'salarié . cotisations . maladie . salarié', 'salarie'],
  ['Exonérations salariales', 'salarié . cotisations . exonérations . salarié', 'salarie', -1],
  ['Maladie, maternité, invalidité, décès', 'salarié . cotisations . maladie . employeur', 'employeur'],
  ['Sécurité sociale : vieillesse', 'salarié . cotisations . vieillesse . employeur', 'employeur'],
  ['Allocations familiales', 'salarié . cotisations . allocations familiales', 'employeur'],
  ['Accidents du travail', 'salarié . cotisations . ATMP', 'employeur'],
  ['Retraite complémentaire', 'salarié . cotisations . retraite complémentaire . employeur', 'employeur'],
  ['Contribution d’équilibre général (CEG)', 'salarié . cotisations . CEG . employeur', 'employeur'],
  ['Contribution d’équilibre technique (CET)', 'salarié . cotisations . CET . employeur', 'employeur'],
  ['APEC (cadres)', 'salarié . cotisations . APEC . employeur', 'employeur'],
  ['Prévoyance', 'salarié . cotisations . prévoyances . employeur', 'employeur'],
  ['Assurance chômage', 'salarié . cotisations . assurance chômage', 'employeur'],
  ['AGS (garantie des salaires)', 'salarié . cotisations . AGS', 'employeur'],
  ['FNAL (aide au logement)', 'salarié . cotisations . FNAL', 'employeur'],
  ['Contribution solidarité autonomie', 'salarié . cotisations . CSA', 'employeur'],
  ['Dialogue social', 'salarié . cotisations . contribution au dialogue social', 'employeur'],
  ['Formation professionnelle', 'salarié . cotisations . formation professionnelle', 'employeur'],
  ['Taxe d’apprentissage', 'salarié . cotisations . taxe d\'apprentissage', 'employeur'],
  ['Participation à l’effort de construction', 'salarié . cotisations . PEEC', 'employeur'],
  ['Versement mobilité', 'salarié . cotisations . versement mobilité', 'employeur'],
  ['Contribution CPF des CDD', 'salarié . cotisations . CPF CDD', 'employeur'],
  ['Réduction générale et autres exonérations', 'salarié . cotisations . exonérations . employeur', 'employeur', -1],
];

// Charge le moteur et les règles (environ 1 Mo non compressé), une seule fois, au premier calcul.
let moteur = null;
export async function chargerMoteur() {
  if (moteur) return moteur;
  const [{ default: Engine }, { default: regles }] = await Promise.all([import('publicodes'), import('./regles-urssaf.js')]);
  moteur = new Engine(regles, { logger: { log() {}, warn() {}, error() {} } });
  return moteur;
}

const nombre = (x) => String(Math.round(Number(x) * 100) / 100);

// p = { montant, entree: 'brut'|'brut_annuel'|'net'|'cout', cadre, tempsPartiel, heures, contrat: 'CDI'|'CDD', dureeCdd (mois),
//       effectif: 'moins-11'|'11-49'|'50-plus', tauxMobilite (%), tauxImpot (% ou null = taux neutre) }
export function situation(p) {
  const e = ENTREES[p.entree] || ENTREES.brut;
  // « dirigeant = non » : sans lui, le moteur ne sait pas que la personne est salariée et laisse l'impôt à zéro.
  const s = { [e.regle]: `${nombre(p.montant)} ${e.unite}`, dirigeant: 'non' };
  s['salarié . contrat . statut cadre'] = p.cadre ? 'oui' : 'non';
  s['salarié . contrat'] = p.contrat === 'CDD' ? "'CDD'" : "'CDI'";
  if (p.contrat === 'CDD') s['salarié . contrat . CDD . durée'] = `${Math.max(1, Math.round(p.dureeCdd || 1))} mois`;
  if (p.tempsPartiel) {
    s['salarié . contrat . temps de travail . temps partiel'] = 'oui';
    s['salarié . contrat . temps de travail . temps partiel . heures par semaine'] = `${nombre(p.heures)} heure/semaine`;
  }
  s['entreprise . salariés . effectif . seuil'] = `'${SEUILS[p.effectif] || SEUILS['moins-11']}'`;
  if (p.tauxMobilite != null && p.tauxMobilite > 0) s['établissement . commune . taux versement mobilité'] = `${nombre(p.tauxMobilite)} %`;
  if (p.tauxImpot != null) {
    s['impôt . méthode de calcul'] = "'taux personnalisé'";
    s['impôt . taux personnalisé'] = `${nombre(p.tauxImpot)} %`;
  } else s['impôt . méthode de calcul'] = "'taux neutre'";
  return s;
}

const euros = (v) => (v == null || !Number.isFinite(v) ? 0 : Math.round(v * 100) / 100);

// Calcule tout en mensuel (€/mois). Le moteur doit venir de chargerMoteur().
export function calculerSalaire(e, p) {
  e.setSituation(situation(p));
  const v = (regle, unite = '€/mois') => euros(e.evaluate({ valeur: regle, unité: unite }).nodeValue);
  const r = {
    brut: v('salarié . contrat . salaire brut'),
    brutTotal: v('salarié . rémunération . brut'),
    indemnitesCdd: p.contrat === 'CDD' ? v('salarié . rémunération . indemnités CDD') : 0,
    netAvantImpot: v('salarié . rémunération . net . à payer avant impôt'),
    netApresImpot: v('salarié . rémunération . net . payé après impôt'),
    impot: v('impôt . montant'),
    tauxImpot: euros(e.evaluate({ valeur: 'impôt . taux d\'imposition', unité: '%' }).nodeValue),
    cout: v('salarié . coût total employeur'),
    cotisationsSalarie: v('salarié . cotisations . salarié'),
    cotisationsEmployeur: v('salarié . cotisations . employeur'),
    reductionGenerale: v('salarié . cotisations . exonérations . RGDU'),
    salarie: [],
    employeur: [],
  };
  for (const [libelle, regle, cote, signe = 1] of LIGNES) {
    const m = v(regle);
    if (m) r[cote === 'salarie' ? 'salarie' : 'employeur'].push({ libelle, montant: euros(m * signe) });
  }
  // Ce que nos lignes ne couvrent pas (cotisations rares) : une ligne « autres », pour que le détail tombe juste.
  for (const [cote, total] of [['salarie', r.cotisationsSalarie], ['employeur', r.cotisationsEmployeur]]) {
    const reste = euros(total - r[cote].reduce((s, x) => s + x.montant, 0));
    if (Math.abs(reste) >= 0.01) r[cote].push({ libelle: 'Autres contributions', montant: reste });
  }
  return r;
}

// Les règles couvrent-elles la date du jour ?
export function horsPeriode(aujourdhui = new Date()) {
  return aujourdhui.toISOString().slice(0, 10) > REGLES_JUSQU_AU;
}
