// Lettre du salarié qui informe son employeur de son congé de paternité et d'accueil de l'enfant.
// Texte repris du modèle de service-public.gouv.fr (DILA, Licence Ouverte 2.0), adapté par Ramira.
// Règles vérifiées le 11/12/2026 sur la fiche F3156. Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { coordonnees, employeur, remise, lieuDate } from './communs.js';

export default {
  slug: 'modele-demande-conge-paternite',
  titre: 'Demande de congé de paternité et d’accueil de l’enfant',
  nomFichier: 'demande-conge-paternite',
  source: { type: 'dila', url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/R32176', verifie: '2026-12-11' },
  relu: '2026-12-11',
  regles: [
    { texte: 'Le congé dure 25 jours calendaires (32 pour des naissances multiples). Les 4 premiers jours suivent obligatoirement les 3 jours de congé de naissance. Les 21 autres jours sont facultatifs.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F3156', libelle: 'Congé de paternité et d’accueil (service-public.gouv.fr)' },
    { texte: 'Prévenez l’employeur au moins 1 mois avant chaque période facultative. Elle se prend dans les 6 mois après la naissance, en 2 morceaux au plus, d’au moins 5 jours chacun.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F3156', libelle: 'Délai et fractionnement' },
  ],
  etapes: [
    { titre: 'Vos coordonnées', champs: coordonnees() },
    { titre: 'Votre employeur', champs: employeur() },
    {
      titre: 'Votre congé',
      champs: [
        remise(),
        { id: 'naissance', libelle: 'Date de naissance (ou prévue)', type: 'date', aide: 'La date réelle ou la date prévue de l’accouchement.' },
        { id: 'prevue', libelle: 'La naissance a-t-elle eu lieu ?', type: 'choix', aide: 'Pour écrire « est né » ou « est prévue ».',
          options: [['prevue', 'Pas encore', 'est prévue le'], ['faite', 'Oui', 'a eu lieu le']] },
        { id: 'debut', libelle: 'Premier jour de congé', type: 'date', aide: 'Le début de la période facultative que vous demandez.' },
        { id: 'fin', libelle: 'Dernier jour de congé', type: 'date', aide: 'Le jour inclus avant votre retour.' },
        { id: 'jours', libelle: 'Nombre de jours calendaires', type: 'nombre', aide: '21 au plus (28 pour des jumeaux ou plus) pour la période facultative.', exemple: '21' },
      ],
    },
    { titre: 'Lieu et date', champs: lieuDate() },
  ],
  document: [
    { zone: 'expediteur', texte: '{prenom} {nom}\n{adresse}\n{complement}\n{cp} {ville}\n{telephone}\n{email}' },
    { zone: 'destinataire', texte: '{societe}\n[[À l’attention de {dest_nom}]]\n{dest_fonction}\n{emp_adresse}\n{emp_complement}\n{emp_cp} {emp_ville}' },
    { zone: 'lieu-date', texte: 'À {lieu}, le {date_lettre}' },
    { zone: 'mention', texte: '{remise}' },
    { zone: 'objet', texte: 'Congé de paternité et d’accueil de l’enfant' },
    { zone: 'p', texte: '{civilite},' },
    { zone: 'p', texte: 'La naissance de mon enfant {prevue} {naissance}.' },
    { zone: 'p', texte: 'Conformément à l’article L1225-35 du Code du travail, je vous informe que je prendrai la période facultative de mon congé de paternité et d’accueil de l’enfant du {debut} au {fin} inclus, soit {jours} jours calendaires.' },
    { zone: 'p', texte: 'Je reprendrai mon poste le lendemain de cette date.' },
    { zone: 'p', texte: 'Je vous prie d’agréer, {civilite}, l’expression de mes salutations distinguées.' },
    { zone: 'signature', texte: '{prenom} {nom}' },
  ],
};
