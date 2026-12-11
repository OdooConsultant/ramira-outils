// Lettre de contestation d'une facture (montant erroné, prestation non faite, double facturation…).
// Texte écrit par Ramira à partir des règles publiées sur entreprendre.service-public.gouv.fr (fiche F23208).
// Vérifié le 11/12/2026. Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { coordonnees, remise, lieuDate } from './communs.js';
import { societeExpediteur, destinataire, EXPEDITEUR, DESTINATAIRE, SIGNATURE } from './communs-courrier.js';

export default {
  slug: 'modele-lettre-contestation-facture',
  titre: 'Lettre de contestation de facture',
  nomFichier: 'contestation-facture',
  source: { type: 'ramira', url: 'https://entreprendre.service-public.gouv.fr/vosdroits/F23208', verifie: '2026-12-11' },
  relu: '2026-12-11',
  regles: [
    { texte: 'Une facture ne peut pas être modifiée une fois émise. Si elle est fausse, le vendeur la corrige par une facture rectificative ou un avoir qui fait référence à la facture d’origine.', lien: 'https://entreprendre.service-public.gouv.fr/vosdroits/F23208', libelle: 'Facturation (entreprendre.service-public.gouv.fr)' },
    { texte: 'Contestez vite et par écrit, en recommandé, avec les pièces qui prouvent l’erreur (devis, bon de commande, bon de livraison). Payez la partie que vous ne contestez pas.', lien: 'https://entreprendre.service-public.gouv.fr/vosdroits/F23208', libelle: 'Conseils' },
  ],
  etapes: [
    { titre: 'Vous', champs: [...societeExpediteur(), ...coordonnees()] },
    { titre: 'L’émetteur de la facture', champs: destinataire({ libelle: 'Nom de l’entreprise qui facture', aide: 'Comme sur la facture.', exemple: 'Télécom Services SA' }) },
    {
      titre: 'La facture contestée',
      champs: [
        remise(),
        { id: 'client', libelle: 'Votre numéro de client', facultatif: true, aide: 'Sur la facture.', exemple: '0012345678' },
        { id: 'facture', libelle: 'Numéro de la facture', aide: 'Écrit en haut de la facture.', exemple: 'FA-2026-11-0457' },
        { id: 'date_facture', libelle: 'Date de la facture', type: 'date', aide: 'La date d’émission.' },
        { id: 'montant', libelle: 'Montant facturé (en euros)', type: 'montant', aide: 'Le total TTC de la facture.', exemple: '1 250,00' },
        { id: 'motif', libelle: 'Motif de la contestation', type: 'choix', aide: 'Le motif principal. Vous détaillez ensuite.',
          options: [['montant', 'Montant différent du devis ou du tarif', 'le montant ne correspond pas au prix convenu'], ['non_fait', 'Prestation non faite ou incomplète', 'la prestation facturée n’a pas été réalisée en totalité'], ['non_commande', 'Produit ou service non commandé', 'cette facture porte sur un produit ou un service que je n’ai pas commandé'], ['double', 'Facturé deux fois', 'cette somme m’a déjà été facturée']] },
        { id: 'details', libelle: 'Explication', type: 'zone', aide: 'Les faits, avec les dates et les références des pièces.', exemple: 'Le devis D-2026-031 signé le 3 octobre prévoyait 980 € TTC. La facture indique 1 250 € sans travaux supplémentaires demandés.' },
        { id: 'montant_conteste', libelle: 'Montant contesté (en euros)', type: 'montant', facultatif: true, aide: 'Facultatif : la partie que vous refusez de payer.', exemple: '270,00' },
        { id: 'demande', libelle: 'Vous demandez', type: 'choix', aide: 'Ce que vous attendez du vendeur.',
          options: [['avoir', 'Un avoir ou une facture rectifiée', 'de m’adresser une facture rectifiée ou un avoir'], ['annulation', 'L’annulation de la facture', 'd’annuler purement et simplement cette facture'], ['remboursement', 'Le remboursement de la somme payée', 'de me rembourser la somme payée à tort']] },
        { id: 'pieces', libelle: 'Pièces jointes', facultatif: true, aide: 'Facultatif : copies du devis, de la commande…', exemple: 'copie du devis signé, copie de la facture' },
      ],
    },
    { titre: 'Lieu et date', champs: lieuDate() },
  ],
  document: [
    { zone: 'expediteur', texte: EXPEDITEUR },
    { zone: 'destinataire', texte: DESTINATAIRE },
    { zone: 'lieu-date', texte: 'À {lieu}, le {date_lettre}' },
    { zone: 'mention', texte: '{remise}' },
    { zone: 'objet', texte: 'Contestation de la facture n° {facture}' },
    { zone: 'p', texte: 'Client n° {client}' },
    { zone: 'p', texte: '{civilite},' },
    { zone: 'p', texte: 'J’ai reçu votre facture n° {facture} du {date_facture}, d’un montant de {montant}. Je la conteste : {motif}.' },
    { zone: 'p', texte: '{details}' },
    { zone: 'p', texte: 'Je conteste donc la somme de {montant_conteste}.' },
    { zone: 'p', texte: 'Je vous demande {demande}. Dans l’attente, je suspends le paiement de la somme contestée.' },
    { zone: 'p', texte: 'Pièces jointes : {pieces}' },
    { zone: 'p', texte: 'Je vous prie d’agréer, {civilite}, l’expression de mes salutations distinguées.' },
    { zone: 'signature', texte: SIGNATURE },
  ],
};
