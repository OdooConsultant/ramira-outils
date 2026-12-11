// Attestation sur l'honneur libre : la personne décrit elle-même les faits qu'elle atteste.
// Texte repris du modèle de service-public.gouv.fr (DILA, Licence Ouverte 2.0), adapté par Ramira (accords).
// Règles vérifiées le 11/12/2026. Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { coordonnees, lieuDate } from './communs.js';

export default {
  slug: 'modele-attestation-sur-l-honneur',
  titre: 'Attestation sur l’honneur',
  nomFichier: 'attestation-sur-l-honneur',
  source: { type: 'dila', url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/R31806', verifie: '2026-12-11' },
  relu: '2026-12-11',
  regles: [
    { texte: 'Une attestation sur l’honneur engage votre parole. Écrire des faits faux est puni d’un an de prison et de 15 000 € d’amende (article 441-7 du Code pénal).', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/R31806', libelle: 'Attestation sur l’honneur (service-public.gouv.fr)' },
    { texte: 'Certains organismes imposent leur propre formulaire (Cerfa). Vérifiez d’abord ce qu’ils demandent, et joignez les justificatifs utiles.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/R31806', libelle: 'Quand utiliser ce modèle' },
  ],
  etapes: [
    {
      titre: 'Qui atteste',
      champs: [
        ...coordonnees({ contact: false }).slice(0, 2),
        { id: 'genre', libelle: 'Accord dans le texte', type: 'choix', options: [['f', 'Féminin'], ['m', 'Masculin']], aide: 'Pour écrire « soussignée » ou « soussigné ».' },
        ...coordonnees({ contact: false }).slice(2),
      ],
    },
    {
      titre: 'Ce que vous attestez',
      champs: [
        { id: 'faits', libelle: 'Les faits', type: 'zone', aide: 'Des faits précis, datés, que vous avez vus ou vécus. La phrase commence par « que ».', exemple: 'je vis seul dans mon logement depuis le 1er janvier 2026' },
      ],
    },
    { titre: 'Lieu et date', champs: lieuDate() },
  ],
  document: [
    { zone: 'titre', texte: 'Attestation sur l’honneur' },
    { zone: 'p', texte: 'Je {genre=f ? soussignée | soussigné} {prenom} {nom}, demeurant {adresse}[[, {complement}]], {cp} {ville},' },
    { zone: 'p', texte: 'atteste sur l’honneur que {faits}' },
    { zone: 'p', texte: 'Fait pour servir et valoir ce que de droit.' },
    { zone: 'lieu-date', texte: 'Fait à {lieu}, le {date_lettre}' },
    { zone: 'signature', texte: '{prenom} {nom}' },
  ],
};
