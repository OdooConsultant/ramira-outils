// Champs communs aux courriers d'un professionnel ou d'un particulier à un organisme, une banque ou une entreprise.
// Chaque fonction renvoie de nouveaux objets : un modèle peut changer un libellé sans toucher aux autres.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { CIVILITE } from './communs.js';

// L'entreprise qui écrit, en plus des coordonnées de la personne (ids : exp_societe, exp_siret).
export function societeExpediteur({ facultatif = true, exemple = 'Atelier Martin' } = {}) {
  return [
    { id: 'exp_societe', libelle: 'Nom de votre entreprise', facultatif, aide: facultatif ? 'Laissez vide si vous écrivez en votre nom propre.' : 'La raison sociale, ou votre nom commercial.', exemple },
    { id: 'exp_siret', libelle: 'Numéro SIRET', facultatif: true, aide: '14 chiffres, sur l’avis de situation Insee.', exemple: '123 456 789 00012' },
  ];
}

// Destinataire (ids : dest_org, civilite, dest_nom, dest_service, dest_adresse, dest_complement, dest_cp, dest_ville).
export function destinataire({ libelle = 'Nom de l’organisme', aide = 'Le nom écrit sur le courrier reçu.', exemple = 'Société Exemple' } = {}) {
  return [
    { id: 'dest_org', libelle, aide, exemple },
    { id: 'civilite', libelle: 'La lettre commence par', type: 'choix', options: CIVILITE, aide: 'Choisissez « Je ne sais pas » si vous ne connaissez pas la personne.' },
    { id: 'dest_nom', libelle: 'Nom de la personne qui reçoit la lettre', facultatif: true, aide: 'Facultatif : la personne qui suit votre dossier.', exemple: 'Madame Claire Durand' },
    { id: 'dest_service', libelle: 'Service', facultatif: true, aide: 'Facultatif : service client, comptabilité, recouvrement…', exemple: 'Service clients' },
    { id: 'dest_adresse', libelle: 'Adresse', aide: 'L’adresse où envoyer la lettre.', exemple: '10 rue de la République' },
    { id: 'dest_complement', libelle: 'Complément d’adresse', facultatif: true, aide: 'Boîte postale, CS, bâtiment…', exemple: 'CS 10001' },
    { id: 'dest_cp', libelle: 'Code postal', aide: '5 chiffres.', exemple: '79000' },
    { id: 'dest_ville', libelle: 'Commune', aide: 'La ville de l’adresse.', exemple: 'Niort' },
  ];
}

export const EXPEDITEUR = '{exp_societe}\n{prenom} {nom}\n{adresse}\n{complement}\n{cp} {ville}\n[[SIRET : {exp_siret}]]\n{telephone}\n{email}';
export const EXPEDITEUR_PERSONNE = '{prenom} {nom}\n{adresse}\n{complement}\n{cp} {ville}\n{telephone}\n{email}';
export const DESTINATAIRE = '{dest_org}\n[[À l’attention de {dest_nom}]]\n{dest_service}\n{dest_adresse}\n{dest_complement}\n{dest_cp} {dest_ville}';
export const SIGNATURE = '{prenom} {nom}\n{exp_societe}';
