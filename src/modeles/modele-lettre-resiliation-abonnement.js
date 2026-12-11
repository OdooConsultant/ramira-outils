// Lettre de résiliation d'un abonnement (box internet, mobile, salle de sport, presse, streaming…).
// Texte écrit par Ramira à partir des règles publiées sur service-public.gouv.fr.
// Règles vérifiées le 11/12/2026 sur la fiche F22486. Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { coordonnees, remise, lieuDate } from './communs.js';

export default {
  slug: 'modele-lettre-resiliation-abonnement',
  titre: 'Lettre de résiliation d’abonnement',
  nomFichier: 'lettre-resiliation-abonnement',
  source: { type: 'ramira', verifie: '2026-12-11' },
  relu: '2026-12-11',
  regles: [
    { texte: 'Pour un abonnement téléphone, internet ou télévision, la résiliation prend effet au plus tard 10 jours après la réception de votre demande, sauf si vous demandez une date plus lointaine.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F22486', libelle: 'Téléphone, internet, télévision : résiliation (service-public.gouv.fr)' },
    { texte: 'Pendant une période d’engagement, des frais peuvent rester dus, sauf motif légitime (perte d’emploi, déménagement hors zone couverte, maladie…). Lisez les conditions générales de votre contrat.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F22486', libelle: 'Engagement et motif légitime' },
  ],
  etapes: [
    { titre: 'Vos coordonnées', champs: coordonnees() },
    {
      titre: 'Le fournisseur',
      champs: [
        { id: 'fournisseur', libelle: 'Nom du fournisseur', aide: 'L’entreprise qui vous facture l’abonnement.', exemple: 'Club Forme Plus' },
        { id: 'four_service', libelle: 'Service', facultatif: true, aide: 'Par exemple « Service clients – résiliation ».', exemple: 'Service clients' },
        { id: 'four_adresse', libelle: 'Adresse', aide: 'L’adresse de résiliation indiquée dans le contrat.', exemple: '8 rue du Commerce' },
        { id: 'four_cp', libelle: 'Code postal', aide: '5 chiffres.', exemple: '86000' },
        { id: 'four_ville', libelle: 'Commune', aide: 'La ville de l’adresse.', exemple: 'Poitiers' },
      ],
    },
    {
      titre: 'Votre abonnement',
      champs: [
        remise(),
        { id: 'offre', libelle: 'Nom de l’offre', aide: 'Tel qu’il figure sur la facture.', exemple: 'Formule Liberté 12 mois' },
        { id: 'reference', libelle: 'Numéro client ou de ligne', aide: 'Il permet au fournisseur de retrouver votre contrat.', exemple: 'CL-0048213' },
        { id: 'debut', libelle: 'Date de début de l’abonnement', type: 'date', facultatif: true, aide: 'Laissez vide si vous ne la connaissez pas.' },
        { id: 'quand', libelle: 'Fin souhaitée', type: 'choix', aide: 'Le plus tôt possible, ou à une date choisie.',
          options: [['vite', 'Le plus tôt possible', 'dans le délai prévu par le contrat, le plus tôt possible'], ['date', 'À une date précise', 'à une date précise']] },
        { id: 'date_fin', libelle: 'Date de fin souhaitée', type: 'date', si: 'quand=date', aide: 'Elle doit respecter le préavis du contrat.' },
        { id: 'motif', libelle: 'Motif', type: 'zone', facultatif: true, aide: 'Utile seulement pour un motif légitime (perte d’emploi, déménagement…).', exemple: 'Je déménage dans une ville où votre club n’est pas présent.' },
        { id: 'materiel', libelle: 'Matériel à rendre', type: 'choix', aide: 'Box, décodeur, badge…',
          options: [['non', 'Aucun'], ['oui', 'Oui']] },
      ],
    },
    { titre: 'Lieu et date', champs: lieuDate() },
  ],
  document: [
    { zone: 'expediteur', texte: '{prenom} {nom}\n{adresse}\n{complement}\n{cp} {ville}\n{telephone}\n{email}' },
    { zone: 'destinataire', texte: '{fournisseur}\n{four_service}\n{four_adresse}\n{four_cp} {four_ville}' },
    { zone: 'lieu-date', texte: 'À {lieu}, le {date_lettre}' },
    { zone: 'mention', texte: '{remise}' },
    { zone: 'objet', texte: 'Résiliation de mon abonnement – référence {reference}' },
    { zone: 'p', texte: 'Madame, Monsieur,' },
    { zone: 'p', texte: 'Je suis titulaire de votre offre « {offre} »[[ depuis le {debut}]], sous la référence {reference}.' },
    { zone: 'p', texte: 'Par la présente, je mets fin à cet abonnement {quand}.', si: 'quand=vite' },
    { zone: 'p', texte: 'Par la présente, je mets fin à cet abonnement à compter du {date_fin}.', si: 'quand=date' },
    { zone: 'p', texte: '{motif}' },
    { zone: 'p', texte: 'Merci de m’indiquer comment vous rendre le matériel en ma possession.', si: 'materiel=oui' },
    { zone: 'p', texte: 'Je vous demande d’arrêter tout prélèvement après la date de fin et de me confirmer la résiliation par écrit.' },
    { zone: 'p', texte: 'Je vous prie d’agréer, Madame, Monsieur, mes salutations distinguées.' },
    { zone: 'signature', texte: '{prenom} {nom}' },
  ],
};
