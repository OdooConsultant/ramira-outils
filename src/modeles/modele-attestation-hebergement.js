// Attestation d'hébergement (sur l'honneur), par la personne qui héberge.
// Texte repris du modèle de service-public.gouv.fr (DILA, Licence Ouverte 2.0), adapté par Ramira (accords féminin et masculin).
// Règles vérifiées le 11/12/2026. Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lieuDate } from './communs.js';

const GENRE = [['f', 'Féminin'], ['m', 'Masculin']];

export default {
  slug: 'modele-attestation-hebergement',
  titre: 'Attestation d’hébergement',
  nomFichier: 'attestation-hebergement',
  source: { type: 'dila', url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/R39697', verifie: '2026-12-11' },
  relu: '2026-12-11',
  regles: [
    { texte: 'Joignez à l’attestation une copie de votre pièce d’identité et un justificatif de domicile à votre nom (facture d’énergie, avis d’imposition, quittance de loyer).', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/R39697', libelle: 'Attestation d’hébergement (service-public.gouv.fr)' },
    { texte: 'Faire une fausse attestation est puni d’un an de prison et de 15 000 € d’amende (article 441-7 du Code pénal).', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/R31806', libelle: 'Attestation sur l’honneur (service-public.gouv.fr)' },
  ],
  etapes: [
    {
      titre: 'La personne qui héberge',
      champs: [
        { id: 'h_prenom', libelle: 'Prénom', aide: 'Vous, qui signez l’attestation.', exemple: 'Camille' },
        { id: 'h_nom', libelle: 'Nom', aide: 'Comme sur votre pièce d’identité.', exemple: 'Martin' },
        { id: 'h_genre', libelle: 'Accord dans le texte', type: 'choix', options: GENRE, aide: 'Pour écrire « soussignée, née » ou « soussigné, né ».' },
        { id: 'h_naissance', libelle: 'Date de naissance', type: 'date', aide: 'Comme sur votre pièce d’identité.' },
        { id: 'h_lieu', libelle: 'Lieu de naissance', aide: 'Hors de France, ajoutez le pays : « Milan (Italie) ».', exemple: 'Poitiers' },
      ],
    },
    {
      titre: 'La personne hébergée',
      champs: [
        { id: 'e_prenom', libelle: 'Prénom', aide: 'La personne qui vit chez vous.', exemple: 'Lucas' },
        { id: 'e_nom', libelle: 'Nom', aide: 'Comme sur sa pièce d’identité.', exemple: 'Bernard' },
        { id: 'e_genre', libelle: 'Accord dans le texte', type: 'choix', options: GENRE, aide: 'Pour écrire « née » ou « né ».' },
        { id: 'e_naissance', libelle: 'Date de naissance', type: 'date', aide: 'Comme sur sa pièce d’identité.' },
        { id: 'e_lieu', libelle: 'Lieu de naissance', aide: 'Hors de France, ajoutez le pays.', exemple: 'Lyon' },
      ],
    },
    {
      titre: 'Le logement',
      champs: [
        { id: 'depuis', libelle: 'Hébergée depuis le', type: 'date', aide: 'Pour votre enfant, sa date de naissance ou celle de votre emménagement.' },
        { id: 'adresse', libelle: 'Adresse du logement', aide: 'Numéro et nom de la rue.', exemple: '12 rue des Lilas' },
        { id: 'complement', libelle: 'Complément d’adresse', facultatif: true, aide: 'Bâtiment, étage, lieu-dit…', exemple: 'Bâtiment B' },
        { id: 'cp', libelle: 'Code postal', aide: '5 chiffres.', exemple: '79000' },
        { id: 'ville', libelle: 'Commune', aide: 'La ville du logement.', exemple: 'Niort' },
      ],
    },
    { titre: 'Lieu et date', champs: lieuDate() },
  ],
  document: [
    { zone: 'titre', texte: 'Attestation d’hébergement' },
    { zone: 'p', texte: 'Je {h_genre=f ? soussignée | soussigné} {h_prenom} {h_nom}, {h_genre=f ? née | né} le {h_naissance} à {h_lieu},' },
    { zone: 'p', texte: 'déclare sur l’honneur héberger à mon domicile {e_prenom} {e_nom}, {e_genre=f ? née | né} le {e_naissance} à {e_lieu}, depuis le {depuis}, à l’adresse suivante :' },
    { zone: 'p', texte: '{adresse}\n{complement}\n{cp} {ville}' },
    { zone: 'p', texte: 'Fait pour servir et valoir ce que de droit.' },
    { zone: 'lieu-date', texte: 'Fait à {lieu}, le {date_lettre}' },
    { zone: 'signature', texte: '{h_prenom} {h_nom}' },
  ],
};
