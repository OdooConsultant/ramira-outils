// Rupture d'un contrat d'apprentissage d'un commun accord.
// Texte repris du modèle du Code du travail numérique (ministère du Travail, Licence Ouverte 2.0), adapté par Ramira.
// Règles vérifiées le 11/12/2026 (fiche F2918). Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lieuDate } from './communs.js';
import { entreprise, salarie } from './communs-employeur.js';

export default {
  slug: 'modele-rupture-contrat-apprentissage',
  titre: 'Rupture d’un contrat d’apprentissage d’un commun accord',
  nomFichier: 'rupture-contrat-apprentissage',
  source: { type: 'cdtn', url: 'https://code.travail.gouv.fr/modeles-de-courriers/rupture-dun-contrat-dapprentissage-dun-commun-accord', verifie: '2026-12-11' },
  relu: '2026-12-11',
  regles: [
    { texte: 'Après les 45 premiers jours de formation pratique en entreprise, le contrat peut être rompu par un accord écrit signé de l’employeur et de l’apprenti (article L. 6222-18 du Code du travail). Pendant ces 45 jours, chacun peut rompre seul.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F2918', libelle: 'Contrat d’apprentissage (service-public.gouv.fr)' },
    { texte: 'Si l’apprenti est mineur, son représentant légal signe aussi. L’employeur informe le CFA et l’opérateur de compétences (Opco) qui a enregistré le contrat.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F2918', libelle: 'Apprenti mineur et information' },
  ],
  etapes: [
    { titre: 'L’employeur', champs: entreprise() },
    { titre: 'L’apprenti', champs: salarie({ qui: 'apprenti' }) },
    {
      titre: 'Le contrat',
      champs: [
        { id: 'numero', libelle: 'Numéro d’enregistrement du contrat', facultatif: true, aide: 'Donné par l’Opco lors du dépôt du contrat.', exemple: '079202612000123' },
        { id: 'debut', libelle: 'Date de début du contrat', type: 'date', aide: 'Le premier jour du contrat.' },
        { id: 'diplome', libelle: 'Diplôme préparé', aide: 'Le titre ou diplôme visé.', exemple: 'CAP boulanger' },
        { id: 'cfa', libelle: 'Nom du CFA', aide: 'Le centre de formation d’apprentis.', exemple: 'CFA des métiers de Niort' },
        { id: 'fin', libelle: 'Date de fin convenue', type: 'date', aide: 'Le dernier jour du contrat.' },
        { id: 'mineur', libelle: 'L’apprenti est-il mineur ?', type: 'choix', aide: 'Si oui, son représentant légal signe aussi.',
          options: [['non', 'Non'], ['oui', 'Oui']] },
        { id: 'representant', libelle: 'Prénom et nom du représentant légal', si: 'mineur=oui', aide: 'Le parent ou le tuteur.', exemple: 'Nadia Bernard' },
      ],
    },
    { titre: 'Lieu et date', champs: lieuDate() },
  ],
  document: [
    { zone: 'titre', texte: 'Rupture d’un commun accord d’un contrat d’apprentissage' },
    { zone: 'p', texte: 'Entre les soussignés :' },
    { zone: 'p', texte: '{ent_nom}, {ent_adresse}[[, {ent_complement}]], {ent_cp} {ent_ville}, représentée par {ent_rep}, {ent_fonction}, ci-après « l’employeur »,' },
    { zone: 'p', texte: 'et {civilite} {sal_prenom} {sal_nom}, {sal_adresse}[[, {sal_complement}]], {sal_cp} {sal_ville}, ci-après « l’apprenti ».' },
    { zone: 'p', si: 'mineur=oui', texte: 'L’apprenti étant mineur, {civilite=madame ? elle | il} est {civilite=madame ? représentée | représenté} par {representant}, son représentant légal, qui signe aussi cet accord.' },
    { zone: 'p', texte: 'Le contrat d’apprentissage[[ enregistré sous le numéro {numero}]] a commencé le {debut}. Il prépare au diplôme suivant : {diplome}, avec le centre de formation {cfa}.' },
    { zone: 'p', texte: 'En application de l’article L. 6222-18 du Code du travail, les parties décident d’un commun accord de rompre ce contrat. Il prendra fin le {fin}.' },
    { zone: 'p', texte: 'Une copie de cet accord sera adressée au centre de formation et à l’organisme qui a enregistré le contrat.' },
    { zone: 'lieu-date', texte: 'Fait à {lieu}, le {date_lettre}, en {mineur=oui ? trois | deux} exemplaires' },
    { zone: 'signature', texte: 'Pour l’employeur : {ent_rep}, {ent_fonction}\n\nL’apprenti : {sal_prenom} {sal_nom}' },
    { zone: 'signature', si: 'mineur=oui', texte: 'Le représentant légal : {representant}' },
  ],
};
