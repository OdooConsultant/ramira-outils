// Lettre du salarié qui demande un congé de proche aidant pour accompagner un proche handicapé ou en perte d'autonomie.
// Texte repris du modèle de service-public.gouv.fr (DILA, Licence Ouverte 2.0), adapté par Ramira.
// Règles vérifiées le 11/12/2026 sur la fiche F16920. Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { coordonnees, employeur, remise, lieuDate } from './communs.js';

export default {
  slug: 'modele-demande-conge-proche-aidant',
  titre: 'Demande de congé de proche aidant',
  nomFichier: 'demande-conge-proche-aidant',
  source: { type: 'dila', url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/R46971', verifie: '2026-12-11' },
  relu: '2026-12-11',
  regles: [
    { texte: 'Sauf accord collectif, le congé dure 3 mois au plus, renouvelable, dans la limite d’un an sur toute la carrière. Il peut être fractionné ou pris à temps partiel avec l’accord de l’employeur.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F16920', libelle: 'Congé de proche aidant (service-public.gouv.fr)' },
    { texte: 'La demande part au moins 1 mois avant le début du congé, avec les justificatifs. Une allocation (AJPA) peut être versée par la CAF ou la MSA.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F16920', libelle: 'Délai et allocation journalière' },
  ],
  etapes: [
    { titre: 'Vos coordonnées', champs: coordonnees() },
    { titre: 'Votre employeur', champs: employeur() },
    {
      titre: 'Votre congé',
      champs: [
        remise(),
        { id: 'proche', libelle: 'La personne aidée', aide: 'Son lien avec vous, et son nom si vous le souhaitez.', exemple: 'ma mère, Madame Jeanne Martin' },
        { id: 'debut', libelle: 'Date de début', type: 'date', aide: 'Au moins 1 mois après l’envoi, sauf urgence.' },
        { id: 'duree', libelle: 'Durée', aide: 'En jours, semaines ou mois.', exemple: '3 mois' },
        { id: 'forme', libelle: 'Forme du congé', type: 'choix', aide: 'Fractionné ou temps partiel : avec l’accord de l’employeur.',
          options: [
            ['continu', 'En continu', 'de manière continue'],
            ['fractionne', 'Fractionné', 'de manière fractionnée, selon le calendrier joint'],
            ['partiel', 'À temps partiel', 'sous la forme d’un travail à temps partiel'],
          ] },
        { id: 'quotite', libelle: 'Temps de travail souhaité', si: 'forme=partiel', aide: 'Par exemple 50 % ou 3 jours par semaine.', exemple: '50 %' },
      ],
    },
    { titre: 'Lieu et date', champs: lieuDate() },
  ],
  document: [
    { zone: 'expediteur', texte: '{prenom} {nom}\n{adresse}\n{complement}\n{cp} {ville}\n{telephone}\n{email}' },
    { zone: 'destinataire', texte: '{societe}\n[[À l’attention de {dest_nom}]]\n{dest_fonction}\n{emp_adresse}\n{emp_complement}\n{emp_cp} {emp_ville}' },
    { zone: 'lieu-date', texte: 'À {lieu}, le {date_lettre}' },
    { zone: 'mention', texte: '{remise}' },
    { zone: 'objet', texte: 'Demande de congé de proche aidant' },
    { zone: 'p', texte: '{civilite},' },
    { zone: 'p', texte: 'Je souhaite bénéficier d’un congé de proche aidant, prévu aux articles L3142-16 et suivants du Code du travail, afin d’accompagner {proche}.' },
    { zone: 'p', texte: 'Je souhaite prendre ce congé à compter du {debut}, pour une durée de {duree}, {forme}.' },
    { zone: 'p', texte: 'Le temps de travail que je souhaite conserver est de {quotite}.', si: 'forme=partiel' },
    { zone: 'p', texte: 'Vous trouverez joints à cette lettre les justificatifs demandés : une déclaration sur l’honneur de mon lien avec la personne aidée, et la copie de la décision justifiant son handicap ou sa perte d’autonomie.' },
    { zone: 'p', texte: 'Je vous prie d’agréer, {civilite}, l’expression de mes salutations distinguées.' },
    { zone: 'signature', texte: '{prenom} {nom}' },
  ],
};
