// Lettre du salarié qui demande un congé parental d'éducation, à temps plein ou à temps partiel.
// Texte repris du modèle de service-public.gouv.fr (DILA, Licence Ouverte 2.0), adapté par Ramira.
// Règles vérifiées le 11/12/2026 sur la fiche F2280. Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { coordonnees, employeur, remise, lieuDate } from './communs.js';

export default {
  slug: 'modele-demande-conge-parental',
  titre: 'Demande de congé parental d’éducation',
  nomFichier: 'demande-conge-parental',
  source: { type: 'dila', url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/R32169', verifie: '2026-12-11' },
  relu: '2026-12-11',
  regles: [
    { texte: 'Il faut 1 an d’ancienneté à la naissance ou à l’arrivée de l’enfant. Le congé dure un an au plus, renouvelable jusqu’aux 3 ans de l’enfant.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F2280', libelle: 'Congé parental d’éducation (service-public.gouv.fr)' },
    { texte: 'Prévenez l’employeur 1 mois avant la fin du congé de maternité ou d’adoption si le congé parental suit directement. Sinon, 2 mois avant le début du congé.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F2280', libelle: 'Délai pour prévenir l’employeur' },
  ],
  etapes: [
    { titre: 'Vos coordonnées', champs: coordonnees() },
    { titre: 'Votre employeur', champs: employeur() },
    {
      titre: 'Votre congé',
      champs: [
        remise({ autre: false }),
        { id: 'enfant', libelle: 'Prénom de l’enfant', aide: 'L’enfant pour qui vous prenez le congé.', exemple: 'Lina' },
        { id: 'naissance', libelle: 'Date de naissance ou d’arrivée au foyer', type: 'date', aide: 'Pour une adoption, la date d’arrivée.' },
        { id: 'forme', libelle: 'Forme du congé', type: 'choix', aide: 'Arrêt total ou travail réduit.',
          options: [['plein', 'À temps plein', 'à temps plein'], ['partiel', 'À temps partiel', 'à temps partiel']] },
        { id: 'heures', libelle: 'Heures par semaine souhaitées', type: 'nombre', si: 'forme=partiel', aide: 'Au moins 16 heures par semaine.', exemple: '24' },
        { id: 'debut', libelle: 'Date de début', type: 'date', aide: 'Le premier jour du congé.' },
        { id: 'duree', libelle: 'Durée (en mois)', type: 'nombre', aide: '12 mois au plus pour une première demande.', exemple: '12' },
      ],
    },
    { titre: 'Lieu et date', champs: lieuDate() },
  ],
  document: [
    { zone: 'expediteur', texte: '{prenom} {nom}\n{adresse}\n{complement}\n{cp} {ville}\n{telephone}\n{email}' },
    { zone: 'destinataire', texte: '{societe}\n[[À l’attention de {dest_nom}]]\n{dest_fonction}\n{emp_adresse}\n{emp_complement}\n{emp_cp} {emp_ville}' },
    { zone: 'lieu-date', texte: 'À {lieu}, le {date_lettre}' },
    { zone: 'mention', texte: '{remise}' },
    { zone: 'objet', texte: 'Demande de congé parental d’éducation {forme}' },
    { zone: 'p', texte: '{civilite},' },
    { zone: 'p', texte: 'À la suite de la naissance ou de l’arrivée au foyer de mon enfant {enfant}, le {naissance}, je souhaite bénéficier d’un congé parental d’éducation {forme}.' },
    { zone: 'p', texte: 'Je souhaite travailler {heures} heures par semaine pendant cette période.', si: 'forme=partiel' },
    { zone: 'p', texte: 'Ce congé débutera le {debut}, pour une durée de {duree} mois.' },
    { zone: 'p', texte: 'Je vous adresse cette demande dans le délai prévu par l’article L1225-50 du Code du travail.' },
    { zone: 'p', texte: 'Je vous prie d’agréer, {civilite}, l’expression de mes salutations distinguées.' },
    { zone: 'signature', texte: '{prenom} {nom}' },
  ],
};
