// Déclaration de non-condamnation et de filiation, à joindre à l'immatriculation (RCS, RNE).
// Texte repris du modèle de service-public.gouv.fr (DILA, Licence Ouverte 2.0), adapté par Ramira.
// Vérifié le 11/12/2026. Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lieuDate } from './communs.js';

export default {
  slug: 'modele-attestation-non-condamnation',
  titre: 'Déclaration de non-condamnation et de filiation',
  nomFichier: 'attestation-non-condamnation',
  source: { type: 'dila', url: 'https://entreprendre.service-public.gouv.fr/vosdroits/R44809', verifie: '2026-12-11' },
  relu: '2026-12-11',
  regles: [
    { texte: 'Cette déclaration est demandée au dirigeant, au commerçant ou à l’artisan lors de l’immatriculation de l’entreprise (article A. 123-51 du Code de commerce).', lien: 'https://entreprendre.service-public.gouv.fr/vosdroits/R44809', libelle: 'Déclaration de non-condamnation (entreprendre.service-public.gouv.fr)' },
    { texte: 'Donner de mauvaise foi des indications fausses pour une immatriculation est puni de 4 500 € d’amende et de 6 mois de prison (article L. 123-5 du Code de commerce).', lien: 'https://entreprendre.service-public.gouv.fr/vosdroits/R44809', libelle: 'Sanction en cas de fausse déclaration' },
  ],
  etapes: [
    {
      titre: 'Vous',
      champs: [
        { id: 'genre', libelle: 'Accord dans le texte', type: 'choix', options: [['f', 'Féminin'], ['m', 'Masculin']], aide: 'Pour écrire « soussignée, née » ou « soussigné, né ».' },
        { id: 'prenoms', libelle: 'Vos prénoms', aide: 'Tous vos prénoms, dans l’ordre de l’état civil.', exemple: 'Camille Marie' },
        { id: 'nom', libelle: 'Votre nom de naissance', aide: 'Le nom inscrit sur l’acte de naissance.', exemple: 'Martin' },
        { id: 'naissance', libelle: 'Date de naissance', type: 'date', aide: 'Comme sur votre pièce d’identité.' },
        { id: 'lieu_naissance', libelle: 'Lieu de naissance', aide: 'Hors de France, ajoutez le pays : « Milan (Italie) ».', exemple: 'Poitiers' },
        { id: 'adresse', libelle: 'Adresse', aide: 'Numéro et nom de la rue.', exemple: '12 rue des Lilas' },
        { id: 'complement', libelle: 'Complément d’adresse', facultatif: true, aide: 'Bâtiment, étage, lieu-dit…', exemple: 'Bâtiment B' },
        { id: 'cp', libelle: 'Code postal', aide: '5 chiffres.', exemple: '79000' },
        { id: 'ville', libelle: 'Commune', aide: 'La ville de votre domicile.', exemple: 'Niort' },
      ],
    },
    {
      titre: 'Vos parents',
      champs: [
        { id: 'pere', libelle: 'Prénoms et nom de votre père', aide: 'Laissez vide si la filiation n’est pas établie, puis complétez à la main.', facultatif: true, exemple: 'Jean Martin' },
        { id: 'mere', libelle: 'Prénoms et nom de naissance de votre mère', aide: 'Son nom de jeune fille.', facultatif: true, exemple: 'Sophie Leroy' },
      ],
    },
    { titre: 'Lieu et date', champs: lieuDate() },
  ],
  document: [
    { zone: 'titre', texte: 'Déclaration de non-condamnation et de filiation' },
    { zone: 'p', texte: 'En application de l’article A. 123-51 du Code de commerce,' },
    { zone: 'p', texte: 'Je {genre=f ? soussignée | soussigné} {prenoms} {nom},\n{genre=f ? née | né} le {naissance} à {lieu_naissance},\n[[de {pere}]]\n[[et de {mere},]]\ndemeurant {adresse}[[, {complement}]], {cp} {ville},' },
    { zone: 'p', texte: 'déclare n’avoir fait l’objet d’aucune condamnation pénale, ni d’aucune sanction civile ou administrative, de nature à m’interdire de gérer, d’administrer, de diriger ou de contrôler une personne morale, ou d’exercer une activité commerciale.' },
    { zone: 'lieu-date', texte: 'Fait à {lieu}, le {date_lettre}' },
    { zone: 'signature', texte: 'Signature\n{prenoms} {nom}' },
    { zone: 'p', texte: 'Article L. 123-5 du Code de commerce (alinéa 1) : « Le fait de donner, de mauvaise foi, des indications inexactes ou incomplètes en vue d’une immatriculation, d’une radiation ou d’une mention complémentaire ou rectificative au registre du commerce et des sociétés est puni d’une amende de 4 500 € et d’un emprisonnement de six mois. »' },
  ],
};
