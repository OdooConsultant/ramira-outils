// Demande de certificat de non-paiement d'un chèque sans provision, à la banque de l'émetteur.
// Texte repris du modèle de entreprendre.service-public.gouv.fr (DILA, Licence Ouverte 2.0), adapté par Ramira.
// Règles vérifiées le 11/12/2026 (fiche F1537). Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { coordonnees, remise, lieuDate } from './communs.js';
import { societeExpediteur, destinataire, EXPEDITEUR, DESTINATAIRE, SIGNATURE } from './communs-courrier.js';

export default {
  slug: 'modele-demande-certificat-de-non-paiement',
  titre: 'Demande de certificat de non-paiement',
  nomFichier: 'demande-certificat-non-paiement',
  source: { type: 'dila', url: 'https://entreprendre.service-public.gouv.fr/vosdroits/R22237', verifie: '2026-12-11' },
  relu: '2026-12-11',
  regles: [
    { texte: 'Si un chèque de plus de 15 € n’est toujours pas payé 30 jours après son premier rejet, la banque de l’émetteur délivre gratuitement un certificat de non-paiement.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F1537', libelle: 'Chèque sans provision (service-public.gouv.fr)' },
    { texte: 'Un commissaire de justice peut ensuite signifier ce certificat à l’émetteur. Sans paiement sous 15 jours, il peut engager une saisie.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F1537', libelle: 'Procédure forcée' },
  ],
  etapes: [
    { titre: 'Vous (bénéficiaire du chèque)', champs: [...societeExpediteur(), ...coordonnees(), { id: 'compte', libelle: 'Votre numéro de compte', aide: 'Le compte sur lequel le chèque a été déposé.', exemple: 'FR76 1234 5678 9012 3456 7890 123' }] },
    { titre: 'La banque de l’émetteur', champs: destinataire({ libelle: 'Nom de la banque de l’émetteur', aide: 'Elle est imprimée sur le chèque.', exemple: 'Banque Exemple, agence de Niort' }) },
    {
      titre: 'Le chèque',
      champs: [
        remise(),
        { id: 'numero', libelle: 'Numéro du chèque', aide: 'En bas du chèque, à gauche.', exemple: '0001234' },
        { id: 'montant', libelle: 'Montant (en euros)', type: 'montant', aide: 'Le montant écrit sur le chèque.', exemple: '480,00' },
        { id: 'emetteur', libelle: 'Nom de l’émetteur', aide: 'La personne ou l’entreprise qui a signé le chèque.', exemple: 'Paul Lefèvre' },
        { id: 'rejet', libelle: 'Date du premier rejet', type: 'date', aide: 'Sur l’avis de rejet de votre banque. Il faut au moins 30 jours depuis.' },
      ],
    },
    { titre: 'Lieu et date', champs: lieuDate() },
  ],
  document: [
    { zone: 'expediteur', texte: EXPEDITEUR + '\nCompte n° {compte}' },
    { zone: 'destinataire', texte: DESTINATAIRE },
    { zone: 'lieu-date', texte: 'À {lieu}, le {date_lettre}' },
    { zone: 'mention', texte: '{remise}' },
    { zone: 'objet', texte: 'Demande de certificat de non-paiement' },
    { zone: 'p', texte: '{civilite},' },
    { zone: 'p', texte: 'Le chèque n° {numero}, d’un montant de {montant}, établi à mon ordre par {emetteur} et tiré sur votre établissement, a été rejeté le {rejet} pour défaut de provision.' },
    { zone: 'p', texte: 'Plus de 30 jours après ce rejet, il n’a toujours pas été payé.' },
    { zone: 'p', texte: 'Je vous prie donc de bien vouloir m’adresser un certificat de non-paiement, en vue d’une éventuelle procédure de recouvrement.' },
    { zone: 'p', texte: 'Je vous prie d’agréer, {civilite}, l’expression de mes salutations distinguées.' },
    { zone: 'signature', texte: SIGNATURE },
  ],
};
