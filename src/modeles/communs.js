// Groupes de champs communs aux modèles de documents (coordonnées, employeur, remise de la lettre, lieu et date).
// Chaque fonction renvoie de nouveaux objets : un modèle peut changer un libellé sans toucher aux autres.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only

// Formule d'appel : le texte écrit dans la lettre est le 3e élément.
export const CIVILITE = [['madame', 'Madame', 'Madame'], ['monsieur', 'Monsieur', 'Monsieur'], ['inconnu', 'Je ne sais pas', 'Madame, Monsieur']];

// Coordonnées d'une personne (ids : prenom, nom, adresse, complement, cp, ville, telephone, email).
// p = préfixe des ids (ex. 'sal_' → sal_prenom…) ; qui = complément des libellés (ex. 'du salarié').
export function coordonnees({ p = '', qui = '', contact = true } = {}) {
  const de = qui ? ` ${qui}` : '';
  const champs = [
    { id: `${p}prenom`, libelle: `Prénom${de}`, aide: 'Tel qu’il figure sur vos papiers.', exemple: 'Camille' },
    { id: `${p}nom`, libelle: `Nom${de}`, aide: 'Le nom de famille, ou le nom d’usage.', exemple: 'Martin' },
    { id: `${p}adresse`, libelle: `Adresse${de}`, aide: 'Numéro et nom de la rue.', exemple: '12 rue des Lilas' },
    { id: `${p}complement`, libelle: 'Complément d’adresse', facultatif: true, aide: 'Bâtiment, étage, lieu-dit…', exemple: 'Bâtiment B' },
    { id: `${p}cp`, libelle: 'Code postal', aide: '5 chiffres.', exemple: '79000' },
    { id: `${p}ville`, libelle: 'Commune', aide: 'La ville ou le village.', exemple: 'Niort' },
  ];
  if (contact) champs.push(
    { id: `${p}telephone`, libelle: 'Téléphone', type: 'tel', facultatif: true, aide: 'Utile pour qu’on vous réponde vite.', exemple: '06 12 34 56 78' },
    { id: `${p}email`, libelle: 'E-mail', type: 'email', facultatif: true, aide: 'Facultatif, comme le téléphone.', exemple: 'camille.martin@exemple.fr' },
  );
  return champs;
}

// Destinataire d'une lettre (ids : societe, civilite, dest_nom, dest_fonction, emp_adresse, emp_complement, emp_cp, emp_ville).
export function employeur({ societe = 'Nom de l’employeur', aideSociete = 'Le nom de l’entreprise, tel qu’il figure sur vos fiches de paie.', exemple = 'Boulangerie Dupont SARL' } = {}) {
  return [
    { id: 'societe', libelle: societe, aide: aideSociete, exemple },
    { id: 'civilite', libelle: 'La lettre commence par', type: 'choix', options: CIVILITE, aide: 'Choisissez « Je ne sais pas » si vous ne connaissez pas la personne.' },
    { id: 'dest_nom', libelle: 'Nom de la personne qui reçoit la lettre', facultatif: true, aide: 'Par exemple la directrice ou le responsable des ressources humaines.', exemple: 'Madame Claire Durand' },
    { id: 'dest_fonction', libelle: 'Sa fonction ou son service', facultatif: true, aide: 'Par exemple « Service des ressources humaines ».', exemple: 'Direction des ressources humaines' },
    { id: 'emp_adresse', libelle: 'Adresse', aide: 'L’adresse où envoyer la lettre.', exemple: '5 avenue de Paris' },
    { id: 'emp_complement', libelle: 'Complément d’adresse', facultatif: true, aide: 'Zone d’activité, boîte postale…', exemple: 'ZA des Granges' },
    { id: 'emp_cp', libelle: 'Code postal', aide: '5 chiffres.', exemple: '79000' },
    { id: 'emp_ville', libelle: 'Commune', aide: 'La ville de l’adresse.', exemple: 'Niort' },
  ];
}

// Façon d'envoyer la lettre (id : remise). Le texte écrit en tête de lettre est le 3e élément.
export function remise({ autre = true } = {}) {
  const options = [
    ['lrar', 'Recommandé avec accusé de réception', 'Lettre recommandée avec accusé de réception'],
    ['main', 'Remise en main propre', 'Lettre remise en main propre contre décharge'],
  ];
  if (autre) options.push(['autre', 'Autre (e-mail, courrier simple)', '']);
  return { id: 'remise', libelle: 'Comment allez-vous la remettre ?', type: 'choix', options, aide: 'Le recommandé ou la remise contre signature prouvent la date de réception.' };
}

// Lieu et date (ids : lieu, date_lettre).
export function lieuDate() {
  return [
    { id: 'lieu', libelle: 'Fait à', aide: 'La commune où vous écrivez la lettre.', exemple: 'Niort' },
    { id: 'date_lettre', libelle: 'Date', type: 'date', defaut: 'aujourdhui', aide: 'La date du jour est mise par défaut.' },
  ];
}
