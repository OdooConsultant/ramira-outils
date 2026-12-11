// Demande de délai de paiement des cotisations sociales à l'Urssaf (entrepreneur individuel ou employeur).
// Texte écrit par Ramira à partir des règles publiées sur entreprendre.service-public.gouv.fr (fiche F38672).
// Vérifié le 11/12/2026. Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { coordonnees, remise, lieuDate } from './communs.js';
import { societeExpediteur, destinataire, EXPEDITEUR, DESTINATAIRE, SIGNATURE } from './communs-courrier.js';

export default {
  slug: 'modele-demande-delai-paiement-urssaf',
  titre: 'Demande de délai de paiement à l’Urssaf',
  nomFichier: 'demande-delai-paiement-urssaf',
  source: { type: 'ramira', url: 'https://entreprendre.service-public.gouv.fr/vosdroits/F38672', verifie: '2026-12-11' },
  relu: '2026-12-11',
  regles: [
    { texte: 'La demande précise le contexte (autres dettes, plan en cours), l’origine des difficultés, les actions prises pour redresser la situation et la durée d’échéancier souhaitée.', lien: 'https://entreprendre.service-public.gouv.fr/vosdroits/F38672', libelle: 'Délais de paiement à l’Urssaf (entreprendre.service-public.gouv.fr)' },
    { texte: 'En ligne, sur l’espace Urssaf, la réponse arrive en 48 heures ; par courrier ou téléphone, en 15 jours. La demande de délai vaut aussi demande de remise des majorations de retard. Au régime réel, vos déclarations de revenus doivent être à jour.', lien: 'https://entreprendre.service-public.gouv.fr/vosdroits/F38672', libelle: 'Délai de réponse' },
  ],
  etapes: [
    { titre: 'Vous', champs: [...societeExpediteur(), ...coordonnees()] },
    { titre: 'L’Urssaf', champs: destinataire({ libelle: 'Nom de l’Urssaf', aide: 'Celle de votre région, écrite sur vos échéanciers.', exemple: 'Urssaf Poitou-Charentes' }) },
    {
      titre: 'Votre demande',
      champs: [
        remise(),
        { id: 'compte', libelle: 'Numéro de compte cotisant', aide: 'Sur vos échéanciers ou votre espace Urssaf.', exemple: '547 0000012345' },
        { id: 'periode', libelle: 'Cotisations concernées', aide: 'La période ou les échéances impayées.', exemple: 'les échéances d’octobre à décembre 2026' },
        { id: 'montant', libelle: 'Montant dû (en euros)', type: 'montant', aide: 'Le total restant à payer.', exemple: '3 600,00' },
        { id: 'motif', libelle: 'Origine des difficultés', type: 'zone', aide: 'Ce qui s’est passé, en deux ou trois phrases.', exemple: 'Mon activité a fortement baissé après un arrêt maladie de deux mois.' },
        { id: 'actions', libelle: 'Actions prises pour redresser la situation', type: 'zone', aide: 'Ce que vous faites déjà : nouveaux clients, baisse des charges…', exemple: 'J’ai repris le travail à temps plein et signé deux nouveaux contrats de maintenance.' },
        { id: 'autres_dettes', libelle: 'Autres dettes ou plan en cours', facultatif: true, aide: 'Facultatif, mais l’Urssaf le demande : impôts, fournisseurs, plan d’apurement…', exemple: 'Aucun autre plan d’apurement en cours.' },
        { id: 'nb', libelle: 'Nombre de mois souhaités', type: 'nombre', aide: 'La durée de l’échéancier que vous proposez.', exemple: '6' },
        { id: 'mensualite', libelle: 'Montant mensuel proposé (en euros)', type: 'montant', facultatif: true, aide: 'Facultatif : ce que vous pouvez payer chaque mois.', exemple: '600,00' },
      ],
    },
    { titre: 'Lieu et date', champs: lieuDate() },
  ],
  document: [
    { zone: 'expediteur', texte: EXPEDITEUR },
    { zone: 'destinataire', texte: DESTINATAIRE },
    { zone: 'lieu-date', texte: 'À {lieu}, le {date_lettre}' },
    { zone: 'mention', texte: '{remise}' },
    { zone: 'objet', texte: 'Demande de délai de paiement des cotisations – compte n° {compte}' },
    { zone: 'p', texte: '{civilite},' },
    { zone: 'p', texte: 'Je reste redevable de {montant} de cotisations et contributions sociales, pour {periode}.' },
    { zone: 'p', texte: 'Origine des difficultés : {motif}' },
    { zone: 'p', texte: 'Mesures prises pour rétablir la situation : {actions}' },
    { zone: 'p', texte: 'Autres dettes : {autres_dettes}' },
    { zone: 'p', texte: 'Je vous demande de m’accorder un délai de paiement sur {nb} mois[[, par mensualités de {mensualite}]]. Je m’engage à payer en même temps mes cotisations courantes à leur échéance.' },
    { zone: 'p', texte: 'Je vous remercie également de bien vouloir examiner la remise des majorations de retard. Je tiens à votre disposition tout document utile.' },
    { zone: 'p', texte: 'Je vous prie d’agréer, {civilite}, l’expression de mes salutations distinguées.' },
    { zone: 'signature', texte: SIGNATURE },
  ],
};
