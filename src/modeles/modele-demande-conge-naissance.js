// Lettre du salarié qui informe son employeur de son congé supplémentaire de naissance (1 ou 2 mois, depuis 2026).
// Texte repris du modèle du Code du travail numérique (ministère du Travail, Licence Ouverte 2.0), adapté par Ramira.
// Règles vérifiées le 11/12/2026 sur la fiche F39685. Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { coordonnees, employeur, remise, lieuDate } from './communs.js';

export default {
  slug: 'modele-demande-conge-naissance',
  titre: 'Demande de congé supplémentaire de naissance',
  nomFichier: 'demande-conge-supplementaire-naissance',
  source: { type: 'cdtn', url: 'https://code.travail.gouv.fr/modeles-de-courriers/conge-supplementaire-de-naissance-comment-informer-son-employeur', verifie: '2026-12-11' },
  relu: '2026-12-11',
  regles: [
    { texte: 'Chaque parent peut prendre 1 ou 2 mois. Deux mois peuvent être pris d’un bloc ou en deux périodes d’un mois. Le congé suit le congé de maternité, de paternité ou d’adoption.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F39685', libelle: 'Congé supplémentaire de naissance (service-public.gouv.fr)' },
    { texte: 'Prévenez l’employeur 1 mois avant le début du congé, par recommandé ou remise contre récépissé. Le délai est plus court si le congé suit directement le congé de paternité ou d’adoption.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F39685', libelle: 'Délai pour prévenir l’employeur' },
  ],
  etapes: [
    { titre: 'Vos coordonnées', champs: coordonnees() },
    { titre: 'Votre employeur', champs: employeur() },
    {
      titre: 'Votre congé',
      champs: [
        remise({ autre: false }),
        { id: 'naissance', libelle: 'Date de naissance ou d’arrivée de l’enfant', type: 'date', aide: 'Pour une adoption, la date d’arrivée au foyer.' },
        { id: 'formule', libelle: 'Durée choisie', type: 'choix', aide: '1 mois, 2 mois d’un bloc, ou 2 fois 1 mois.',
          options: [['un', '1 mois'], ['deux', '2 mois d’un bloc'], ['fraction', '2 périodes d’un mois']] },
        { id: 'debut', libelle: 'Début du congé', type: 'date', aide: 'Le premier jour d’absence.' },
        { id: 'debut2', libelle: 'Début de la 2e période', type: 'date', si: 'formule=fraction', aide: 'Le premier jour de la seconde période d’un mois.' },
      ],
    },
    { titre: 'Lieu et date', champs: lieuDate() },
  ],
  document: [
    { zone: 'expediteur', texte: '{prenom} {nom}\n{adresse}\n{complement}\n{cp} {ville}\n{telephone}\n{email}' },
    { zone: 'destinataire', texte: '{societe}\n[[À l’attention de {dest_nom}]]\n{dest_fonction}\n{emp_adresse}\n{emp_complement}\n{emp_cp} {emp_ville}' },
    { zone: 'lieu-date', texte: 'À {lieu}, le {date_lettre}' },
    { zone: 'mention', texte: '{remise}' },
    { zone: 'objet', texte: 'Information de prise du congé supplémentaire de naissance' },
    { zone: 'p', texte: '{civilite},' },
    { zone: 'p', texte: 'La naissance ou l’arrivée de mon enfant dans mon foyer a eu lieu le {naissance}. Je vous informe que je souhaite bénéficier du congé supplémentaire de naissance prévu par le Code du travail.' },
    { zone: 'p', texte: 'Je prendrai ce congé pour une durée d’un mois, à compter du {debut}.', si: 'formule=un' },
    { zone: 'p', texte: 'Je prendrai ce congé pour une durée de deux mois consécutifs, à compter du {debut}.', si: 'formule=deux' },
    { zone: 'p', texte: 'Je prendrai ce congé en deux périodes d’un mois : la première à compter du {debut}, la seconde à compter du {debut2}.', si: 'formule=fraction' },
    { zone: 'p', texte: 'J’ai pris en totalité mon congé de maternité, de paternité et d’accueil de l’enfant ou d’adoption avant ce congé.' },
    { zone: 'p', texte: 'Je vous prie d’agréer, {civilite}, l’expression de mes salutations distinguées.' },
    { zone: 'signature', texte: '{prenom} {nom}' },
  ],
};
