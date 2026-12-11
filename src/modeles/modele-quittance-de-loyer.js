// Quittance de loyer remise par le propriétaire au locataire, une fois le loyer et les charges du mois payés.
// Texte écrit par Ramira à partir de l'article 21 de la loi du 6 juillet 1989 et de la fiche de service-public.gouv.fr.
// Règles vérifiées le 11/12/2026 sur la fiche F35247. Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { coordonnees, lieuDate } from './communs.js';

export default {
  slug: 'modele-quittance-de-loyer',
  titre: 'Quittance de loyer',
  nomFichier: 'quittance-de-loyer',
  source: { type: 'ramira', verifie: '2026-12-11' },
  relu: '2026-12-11',
  regles: [
    { texte: 'Le propriétaire remet gratuitement une quittance au locataire qui la demande. Elle distingue le loyer, les charges et, le cas échéant, la taxe d’ordures ménagères (article 21 de la loi du 6 juillet 1989).', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F35247', libelle: 'Quittance de loyer (service-public.gouv.fr)' },
    { texte: 'La quittance ne se donne qu’une fois le loyer payé en entier. Pour un paiement partiel, remettez un simple reçu.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F35247', libelle: 'Quittance ou reçu' },
  ],
  etapes: [
    { titre: 'Le propriétaire', champs: coordonnees({ p: 'b_', qui: 'du propriétaire', contact: false }) },
    { titre: 'Le locataire', champs: [
      { id: 'l_prenom', libelle: 'Prénom du locataire', aide: 'Tel qu’il figure dans le bail.', exemple: 'Lucas' },
      { id: 'l_nom', libelle: 'Nom du locataire', aide: 'Le nom inscrit dans le bail.', exemple: 'Bernard' },
      { id: 'logement', libelle: 'Adresse du logement loué', aide: 'Avec l’étage ou le numéro d’appartement.', exemple: '4 rue Victor-Hugo, appartement 12, 79000 Niort' },
    ] },
    {
      titre: 'Le paiement',
      champs: [
        { id: 'periode', libelle: 'Période payée', aide: 'Le mois ou la période de location.', exemple: 'décembre 2026' },
        { id: 'loyer', libelle: 'Loyer hors charges', type: 'montant', aide: 'Le loyer sans les charges.' },
        { id: 'charges', libelle: 'Provision pour charges', type: 'montant', aide: 'Les charges payées avec le loyer.' },
        { id: 'total', libelle: 'Total payé', type: 'montant', aide: 'Loyer plus charges.' },
        { id: 'date_paiement', libelle: 'Date du paiement', type: 'date', aide: 'Le jour où vous avez reçu la somme.' },
      ],
    },
    { titre: 'Lieu et date', champs: lieuDate() },
  ],
  document: [
    { zone: 'expediteur', texte: '{b_prenom} {b_nom}\n{b_adresse}\n{b_complement}\n{b_cp} {b_ville}' },
    { zone: 'destinataire', texte: '{l_prenom} {l_nom}\n{logement}' },
    { zone: 'titre', texte: 'Quittance de loyer – {periode}' },
    { zone: 'p', texte: 'Je soussigné(e) {b_prenom} {b_nom}, propriétaire du logement situé {logement}, déclare avoir reçu de {l_prenom} {l_nom} la somme de {total|euros} ({total|lettres}), au titre du loyer et des charges pour la période de {periode}.' },
    { zone: 'p', texte: 'Détail du paiement :\n– loyer hors charges : {loyer|euros} ;\n– provision pour charges : {charges|euros} ;\n– total : {total|euros}.' },
    { zone: 'p', texte: 'Paiement reçu le {date_paiement}.' },
    { zone: 'p', texte: 'Cette quittance annule tous les reçus qui auraient pu être établis précédemment pour la même période. Elle est donnée sous réserve de tous mes droits.' },
    { zone: 'lieu-date', texte: 'Fait à {lieu}, le {date_lettre}' },
    { zone: 'signature', texte: '{b_prenom} {b_nom}' },
  ],
};
