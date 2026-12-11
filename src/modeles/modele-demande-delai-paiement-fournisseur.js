// Demande d'échéancier de paiement à un fournisseur, entre professionnels.
// Texte écrit par Ramira à partir des règles publiées sur entreprendre.service-public.gouv.fr (fiche F23211).
// Vérifié le 11/12/2026. Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { coordonnees, remise, lieuDate } from './communs.js';
import { societeExpediteur, destinataire, EXPEDITEUR, DESTINATAIRE, SIGNATURE } from './communs-courrier.js';

export default {
  slug: 'modele-demande-delai-paiement-fournisseur',
  titre: 'Demande de délai de paiement à un fournisseur',
  nomFichier: 'demande-delai-paiement-fournisseur',
  source: { type: 'ramira', url: 'https://entreprendre.service-public.gouv.fr/vosdroits/F23211', verifie: '2026-12-11' },
  relu: '2026-12-11',
  regles: [
    { texte: 'Entre professionnels, le délai de paiement est en principe de 60 jours après la facture, ou 45 jours fin de mois si le contrat le prévoit. Au-delà, des pénalités de retard et une indemnité de 40 € sont dues.', lien: 'https://entreprendre.service-public.gouv.fr/vosdroits/F23211', libelle: 'Délais de paiement entre entreprises (entreprendre.service-public.gouv.fr)' },
    { texte: 'Le fournisseur est libre d’accepter ou non un échéancier. Demandez-le avant l’échéance et faites confirmer l’accord par écrit.', lien: 'https://entreprendre.service-public.gouv.fr/vosdroits/F23211', libelle: 'Accord écrit' },
  ],
  etapes: [
    { titre: 'Votre entreprise', champs: [...societeExpediteur({ facultatif: false }), ...coordonnees()] },
    { titre: 'Le fournisseur', champs: destinataire({ libelle: 'Nom du fournisseur', aide: 'Comme sur la facture.', exemple: 'Matériaux Ouest SAS' }) },
    {
      titre: 'La facture et votre proposition',
      champs: [
        remise(),
        { id: 'client', libelle: 'Votre numéro de client', facultatif: true, aide: 'Sur la facture, s’il existe.', exemple: 'C-4521' },
        { id: 'facture', libelle: 'Numéro de la facture', aide: 'Ou plusieurs numéros séparés par des virgules.', exemple: 'F2026-1187' },
        { id: 'date_facture', libelle: 'Date de la facture', type: 'date', aide: 'La date d’émission.' },
        { id: 'montant', libelle: 'Montant à payer (en euros)', type: 'montant', aide: 'Le montant TTC restant dû.', exemple: '4 800,00' },
        { id: 'echeance', libelle: 'Échéance prévue', type: 'date', aide: 'La date limite écrite sur la facture.' },
        { id: 'motif', libelle: 'Raison de la demande', type: 'zone', aide: 'Une ou deux phrases suffisent.', exemple: 'Un de nos clients a décalé de deux mois le paiement d’un chantier important.' },
        { id: 'nb', libelle: 'Nombre de versements', type: 'nombre', aide: 'Combien de paiements vous proposez.', exemple: '3' },
        { id: 'versement', libelle: 'Montant de chaque versement (en euros)', type: 'montant', aide: 'Montant dû divisé par le nombre de versements.', exemple: '1 600,00' },
        { id: 'premier', libelle: 'Date du premier versement', type: 'date', aide: 'Les suivants tombent le même jour des mois suivants.' },
      ],
    },
    { titre: 'Lieu et date', champs: lieuDate() },
  ],
  document: [
    { zone: 'expediteur', texte: EXPEDITEUR },
    { zone: 'destinataire', texte: DESTINATAIRE },
    { zone: 'lieu-date', texte: 'À {lieu}, le {date_lettre}' },
    { zone: 'mention', texte: '{remise}' },
    { zone: 'objet', texte: 'Demande d’échéancier – facture n° {facture}' },
    { zone: 'p', texte: 'Client n° {client}' },
    { zone: 'p', texte: '{civilite},' },
    { zone: 'p', texte: 'Votre facture n° {facture} du {date_facture}, d’un montant de {montant}, arrive à échéance le {echeance}.' },
    { zone: 'p', texte: '{motif} Notre trésorerie ne nous permet pas de la régler en une seule fois à cette date.' },
    { zone: 'p', texte: 'Nous vous proposons de la payer en {nb} versements mensuels de {versement}, le premier le {premier}.' },
    { zone: 'p', texte: 'Nous tenons à notre relation commerciale et nous nous engageons à respecter strictement ces dates. Merci de nous confirmer votre accord par écrit.' },
    { zone: 'p', texte: 'Nous vous prions d’agréer, {civilite}, l’expression de nos salutations distinguées.' },
    { zone: 'signature', texte: SIGNATURE },
  ],
};
