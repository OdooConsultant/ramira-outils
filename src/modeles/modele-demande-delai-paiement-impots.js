// Demande de délai de paiement (plan de règlement) d'un impôt professionnel au service des impôts des entreprises.
// Texte écrit par Ramira à partir des règles publiées sur impots.gouv.fr et entreprendre.service-public.gouv.fr.
// Vérifié le 11/12/2026. Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { coordonnees, remise, lieuDate } from './communs.js';
import { societeExpediteur, destinataire, EXPEDITEUR, DESTINATAIRE, SIGNATURE } from './communs-courrier.js';

export default {
  slug: 'modele-demande-delai-paiement-impots',
  titre: 'Demande de délai de paiement aux impôts',
  nomFichier: 'demande-delai-paiement-impots',
  source: { type: 'ramira', url: 'https://www.impots.gouv.fr/professionnel/delais-de-paiement', verifie: '2026-12-11' },
  relu: '2026-12-11',
  regles: [
    { texte: 'La demande n’a pas de forme imposée. Elle doit contenir des propositions précises d’échéancier. La messagerie sécurisée de l’espace professionnel est le moyen le plus rapide.', lien: 'https://www.impots.gouv.fr/professionnel/delais-de-paiement', libelle: 'Délais de paiement (impots.gouv.fr)' },
    { texte: 'Le plan est accordé à titre exceptionnel, pour des difficultés passagères. Il dure au plus deux ans. Le comptable peut demander une garantie ; s’il est respecté, il suspend les poursuites.', lien: 'https://entreprendre.service-public.gouv.fr/vosdroits/F38095', libelle: 'Délais de paiement d’une société (entreprendre.service-public.gouv.fr)' },
  ],
  etapes: [
    { titre: 'Votre entreprise', champs: [...societeExpediteur({ facultatif: false }), ...coordonnees()] },
    { titre: 'Le service des impôts', champs: destinataire({ libelle: 'Nom du service des impôts', aide: 'Le SIE indiqué sur votre avis ou dans votre espace professionnel.', exemple: 'Service des impôts des entreprises de Niort' }) },
    {
      titre: 'La dette et votre proposition',
      champs: [
        remise(),
        { id: 'impot', libelle: 'Impôt concerné', aide: 'Impôt sur les sociétés, TVA, CFE…', exemple: 'solde d’impôt sur les sociétés 2025' },
        { id: 'reference', libelle: 'Référence de l’avis', facultatif: true, aide: 'Le numéro de l’avis ou de la déclaration.', exemple: '2026 12 345 678' },
        { id: 'montant', libelle: 'Montant dû (en euros)', type: 'montant', aide: 'Le montant restant à payer.', exemple: '6 000,00' },
        { id: 'echeance', libelle: 'Date limite de paiement', type: 'date', aide: 'Celle écrite sur l’avis.' },
        { id: 'motif', libelle: 'Raison de la difficulté', type: 'zone', aide: 'Expliquez simplement : baisse d’activité, client qui ne paie pas, sinistre…', exemple: 'Un client important a été placé en redressement judiciaire et ne nous a pas réglé 18 000 € de factures.' },
        { id: 'acompte', libelle: 'Acompte versé tout de suite (en euros)', type: 'montant', facultatif: true, aide: 'Facultatif, mais il montre votre bonne foi.', exemple: '1 000,00' },
        { id: 'nb', libelle: 'Nombre d’échéances mensuelles', type: 'nombre', aide: 'Le plan ne peut pas dépasser 24 mois.', exemple: '5' },
        { id: 'mensualite', libelle: 'Montant de chaque échéance (en euros)', type: 'montant', aide: 'Montant dû moins l’acompte, divisé par le nombre d’échéances.', exemple: '1 000,00' },
        { id: 'premiere', libelle: 'Date de la première échéance', type: 'date', aide: 'Le jour où vous commencez à payer.' },
        { id: 'garantie', libelle: 'Garantie proposée', facultatif: true, aide: 'Facultatif : caution du dirigeant, nantissement…', exemple: 'la caution personnelle de la gérante' },
      ],
    },
    { titre: 'Lieu et date', champs: lieuDate() },
  ],
  document: [
    { zone: 'expediteur', texte: EXPEDITEUR },
    { zone: 'destinataire', texte: DESTINATAIRE },
    { zone: 'lieu-date', texte: 'À {lieu}, le {date_lettre}' },
    { zone: 'mention', texte: '{remise}' },
    { zone: 'objet', texte: 'Demande de délai de paiement – {impot}' },
    { zone: 'p', texte: 'Référence : {reference}' },
    { zone: 'p', texte: '{civilite},' },
    { zone: 'p', texte: 'Notre entreprise {exp_societe} doit la somme de {montant} au titre de : {impot}. Cette somme est exigible au {echeance}.' },
    { zone: 'p', texte: 'Nous traversons une difficulté passagère de trésorerie. {motif}' },
    { zone: 'p', texte: 'Nous ne pouvons pas régler cette somme en une seule fois à la date prévue. Nous sollicitons donc un plan de règlement selon l’échéancier suivant :' },
    { zone: 'p', texte: '[[– un acompte de {acompte}, versé dès maintenant ;]]\n– {nb} échéances mensuelles de {mensualite}, la première le {premiere}.' },
    { zone: 'p', texte: 'Pour garantir ce plan, nous proposons {garantie}.' },
    { zone: 'p', texte: 'Nous nous engageons à respecter ces échéances et à payer nos impôts courants à leur date. Nous restons à votre disposition pour tout document utile à l’examen de notre demande.' },
    { zone: 'p', texte: 'Nous vous prions d’agréer, {civilite}, l’expression de nos salutations distinguées.' },
    { zone: 'signature', texte: SIGNATURE },
  ],
};
