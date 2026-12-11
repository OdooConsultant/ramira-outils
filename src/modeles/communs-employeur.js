// Champs et blocs communs aux courriers écrits par l'employeur (convocations, attestations, ruptures, certificat).
// L'entreprise écrit (expéditeur), le salarié reçoit (destinataire). Chaque fonction renvoie de nouveaux objets.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only

// Civilité du salarié : sert à la formule d'appel et aux accords (« né » ou « née », « le salarié » ou « la salariée »).
export const CIVILITE_SALARIE = [['madame', 'Madame'], ['monsieur', 'Monsieur']];

// L'entreprise et la personne qui signe (ids : ent_nom, ent_rep, ent_fonction, ent_adresse, ent_complement, ent_cp, ent_ville, ent_siret).
export function entreprise({ siret = false } = {}) {
  const champs = [
    { id: 'ent_nom', libelle: 'Nom de l’entreprise', aide: 'La raison sociale, ou votre nom si vous êtes entrepreneur individuel.', exemple: 'Boulangerie Dupont SARL' },
    { id: 'ent_rep', libelle: 'Prénom et nom du signataire', aide: 'La personne qui signe au nom de l’entreprise.', exemple: 'Claire Durand' },
    { id: 'ent_fonction', libelle: 'Fonction du signataire', aide: 'Gérante, directeur, responsable des ressources humaines…', exemple: 'Gérante' },
    { id: 'ent_adresse', libelle: 'Adresse de l’entreprise', aide: 'Numéro et nom de la rue.', exemple: '5 avenue de Paris' },
    { id: 'ent_complement', libelle: 'Complément d’adresse', facultatif: true, aide: 'Zone d’activité, bâtiment…', exemple: 'ZA des Granges' },
    { id: 'ent_cp', libelle: 'Code postal', aide: '5 chiffres.', exemple: '79000' },
    { id: 'ent_ville', libelle: 'Commune', aide: 'La ville de l’établissement.', exemple: 'Niort' },
  ];
  if (siret) champs.push({ id: 'ent_siret', libelle: 'Numéro SIRET', facultatif: true, aide: '14 chiffres, sur l’avis de situation Insee ou un bulletin de paie.', exemple: '123 456 789 00012' });
  return champs;
}

// Le salarié (ids : civilite, sal_prenom, sal_nom, sal_adresse, sal_complement, sal_cp, sal_ville).
export function salarie({ qui = 'salarié', adresse = true } = {}) {
  const champs = [
    { id: 'civilite', libelle: `Civilité du ${qui}`, type: 'choix', options: CIVILITE_SALARIE, aide: 'Sert à la formule d’appel et aux accords du texte.' },
    { id: 'sal_prenom', libelle: `Prénom du ${qui}`, aide: 'Tel qu’il figure sur le contrat.', exemple: 'Lucas' },
    { id: 'sal_nom', libelle: `Nom du ${qui}`, aide: 'Le nom de famille, ou le nom d’usage.', exemple: 'Bernard' },
  ];
  if (adresse) champs.push(
    { id: 'sal_adresse', libelle: 'Adresse', aide: 'L’adresse personnelle, pour l’envoi.', exemple: '8 place du Marché' },
    { id: 'sal_complement', libelle: 'Complément d’adresse', facultatif: true, aide: 'Bâtiment, étage, lieu-dit…', exemple: 'Appartement 3' },
    { id: 'sal_cp', libelle: 'Code postal', aide: '5 chiffres.', exemple: '79000' },
    { id: 'sal_ville', libelle: 'Commune', aide: 'La ville de son domicile.', exemple: 'Niort' },
  );
  return champs;
}

// Remise d'un courrier de l'employeur (ids : remise, num_lrar). Le 3e élément est écrit en tête de lettre.
export function remiseEmployeur() {
  return [
    { id: 'remise', libelle: 'Comment la lettre est-elle remise ?', type: 'choix', aide: 'Ces deux façons prouvent la date de réception.',
      options: [['lrar', 'Recommandé avec accusé de réception', 'Lettre recommandée avec accusé de réception'], ['main', 'En main propre contre décharge', 'Lettre remise en main propre contre décharge']] },
    { id: 'num_lrar', libelle: 'Numéro du recommandé', facultatif: true, si: 'remise=lrar', aide: 'Sur l’étiquette de La Poste. Laissez vide si vous ne l’avez pas encore.', exemple: '1A 123 456 7890 1' },
  ];
}

// Blocs d'en-tête : l'entreprise écrit au salarié.
export const EXPEDITEUR_ENTREPRISE = '{ent_nom}\n{ent_rep}, {ent_fonction}\n{ent_adresse}\n{ent_complement}\n{ent_cp} {ent_ville}';
export const DESTINATAIRE_SALARIE = '{civilite} {sal_prenom} {sal_nom}\n{sal_adresse}\n{sal_complement}\n{sal_cp} {sal_ville}';
export const MENTION_REMISE = '{remise}[[ n° {num_lrar}]]';
