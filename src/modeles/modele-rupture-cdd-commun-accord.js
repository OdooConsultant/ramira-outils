// Rupture d'un CDD d'un commun accord entre l'employeur et le salarié.
// Texte repris du modèle du Code du travail numérique (ministère du Travail, Licence Ouverte 2.0), adapté par Ramira.
// Règles vérifiées le 11/12/2026 (fiche F40). Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lieuDate } from './communs.js';
import { entreprise, salarie } from './communs-employeur.js';

export default {
  slug: 'modele-rupture-cdd-commun-accord',
  titre: 'Rupture d’un CDD d’un commun accord',
  nomFichier: 'rupture-cdd-commun-accord',
  source: { type: 'cdtn', url: 'https://code.travail.gouv.fr/modeles-de-courriers/rupture-dun-contrat-de-travail-a-duree-determinee-dun-commun-accord', verifie: '2026-12-11' },
  relu: '2026-12-11',
  regles: [
    { texte: 'Un CDD peut être rompu avant son terme si l’employeur et le salarié sont d’accord (article L. 1243-1 du Code du travail). Cet accord doit être clair et non équivoque : un écrit signé des deux parties le prouve.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F40', libelle: 'Fin d’un CDD (service-public.gouv.fr)' },
    { texte: 'L’indemnité de fin de contrat (prime de précarité) reste due, sauf exceptions. L’employeur remet aussi les documents de fin de contrat.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F40', libelle: 'Indemnité de fin de contrat' },
  ],
  etapes: [
    { titre: 'L’employeur', champs: entreprise() },
    { titre: 'Le salarié', champs: salarie() },
    {
      titre: 'Le contrat et la rupture',
      champs: [
        { id: 'poste', libelle: 'Poste occupé', aide: 'Comme sur le contrat.', exemple: 'Préparateur de commandes' },
        { id: 'debut', libelle: 'Date de début du CDD', type: 'date', aide: 'Le premier jour du contrat.' },
        { id: 'terme', libelle: 'Terme prévu', type: 'date', facultatif: true, aide: 'La fin prévue au contrat. Laissez vide si le terme est imprécis.' },
        { id: 'fin', libelle: 'Date de fin convenue', type: 'date', aide: 'Le dernier jour travaillé, choisi ensemble.' },
        { id: 'indemnite', libelle: 'Indemnité de fin de contrat', type: 'choix', aide: 'Elle n’est pas due pour un contrat saisonnier, un contrat d’usage ou un jeune en vacances scolaires.',
          options: [['oui', 'Elle est versée'], ['non', 'Elle n’est pas due']] },
      ],
    },
    { titre: 'Lieu et date', champs: lieuDate() },
  ],
  document: [
    { zone: 'titre', texte: 'Accord de rupture anticipée d’un contrat à durée déterminée' },
    { zone: 'p', texte: 'Entre les soussignés :' },
    { zone: 'p', texte: '{ent_nom}, {ent_adresse}[[, {ent_complement}]], {ent_cp} {ent_ville}, représentée par {ent_rep}, {ent_fonction}, ci-après « l’employeur »,' },
    { zone: 'p', texte: 'et {civilite} {sal_prenom} {sal_nom}, {sal_adresse}[[, {sal_complement}]], {sal_cp} {sal_ville}, ci-après « {civilite=madame ? la salariée | le salarié} ».' },
    { zone: 'p', texte: '{civilite} {sal_nom} a été {civilite=madame ? embauchée | embauché} le {debut} en qualité de {poste}, par un contrat à durée déterminée[[ dont le terme était fixé au {terme}]].' },
    { zone: 'p', texte: 'En application de l’article L. 1243-1 du Code du travail, les parties décident d’un commun accord de mettre fin à ce contrat avant son terme. Le contrat prendra fin le {fin} au soir.' },
    { zone: 'p', si: 'indemnite=oui', texte: '{civilite=madame ? La salariée | Le salarié} recevra l’indemnité de fin de contrat prévue à l’article L. 1243-8 du Code du travail, avec ses autres sommes dues.' },
    { zone: 'p', texte: 'Cette rupture d’un commun accord n’ouvre droit à aucuns dommages et intérêts. L’employeur remettra le certificat de travail, l’attestation destinée à France Travail et le reçu pour solde de tout compte.' },
    { zone: 'lieu-date', texte: 'Fait à {lieu}, le {date_lettre}, en deux exemplaires' },
    { zone: 'signature', texte: 'Pour l’employeur : {ent_rep}, {ent_fonction}\n\n{civilite=madame ? La salariée | Le salarié} : {sal_prenom} {sal_nom}' },
  ],
};
