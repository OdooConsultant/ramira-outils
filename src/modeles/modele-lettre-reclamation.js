// Lettre de réclamation à une entreprise (produit défectueux, service mal rendu, retard de livraison…).
// Texte écrit par Ramira à partir des règles publiées sur service-public.gouv.fr (fiche F11094).
// Vérifié le 11/12/2026. Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { coordonnees, remise, lieuDate } from './communs.js';
import { societeExpediteur, destinataire, EXPEDITEUR, DESTINATAIRE, SIGNATURE } from './communs-courrier.js';

export default {
  slug: 'modele-lettre-reclamation',
  titre: 'Lettre de réclamation',
  nomFichier: 'lettre-reclamation',
  source: { type: 'ramira', url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F11094', verifie: '2026-12-11' },
  relu: '2026-12-11',
  regles: [
    { texte: 'Pour un bien acheté par un consommateur, la garantie légale de conformité couvre les défauts qui apparaissent dans les 2 ans après la livraison. Le vendeur doit réparer ou remplacer le bien.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F11094', libelle: 'Garantie légale de conformité (service-public.gouv.fr)' },
    { texte: 'Une réclamation écrite est souvent exigée avant de saisir un médiateur. En cas de litige, faites appel au médiateur indiqué par l’entreprise, puis au juge si besoin.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F11094', libelle: 'Médiation' },
  ],
  etapes: [
    { titre: 'Vous', champs: [...societeExpediteur(), ...coordonnees()] },
    { titre: 'L’entreprise', champs: destinataire({ libelle: 'Nom de l’entreprise', aide: 'Comme sur la facture ou le bon de commande.', exemple: 'Électro Maison SAS' }) },
    {
      titre: 'Votre réclamation',
      champs: [
        remise(),
        { id: 'reference', libelle: 'Référence de commande ou de contrat', facultatif: true, aide: 'Numéro de commande, de client ou de dossier.', exemple: 'Commande n° 784512' },
        { id: 'date_achat', libelle: 'Date d’achat ou de la prestation', type: 'date', aide: 'Elle sert à calculer les délais de garantie.' },
        { id: 'objet', libelle: 'Produit ou service concerné', aide: 'En quelques mots.', exemple: 'un lave-linge de marque Exemple, modèle LX 800' },
        { id: 'probleme', libelle: 'Le problème', type: 'zone', aide: 'Les faits, dans l’ordre, avec les dates.', exemple: 'Depuis le 2 décembre, l’appareil s’arrête en cours de cycle et affiche le code E21. Le technicien venu le 5 décembre n’a pas trouvé la panne.' },
        { id: 'demande', libelle: 'Ce que vous demandez', type: 'choix', aide: 'Choisissez la solution attendue.',
          options: [['reparation', 'Une réparation', 'la réparation du produit, sans frais pour moi'], ['remplacement', 'Un remplacement', 'son remplacement par un produit identique en état de marche'], ['remboursement', 'Un remboursement', 'le remboursement de la somme payée'], ['geste', 'Un geste commercial', 'un geste commercial pour compenser le préjudice subi'], ['execution', 'L’exécution de la prestation', 'l’exécution complète de la prestation prévue']] },
        { id: 'delai', libelle: 'Délai de réponse souhaité', aide: 'Par exemple « 15 jours ».', exemple: '15 jours' },
        { id: 'pieces', libelle: 'Pièces jointes', facultatif: true, aide: 'Facultatif : facture, photos, échanges…', exemple: 'copie de la facture, photos de l’écran d’erreur' },
      ],
    },
    { titre: 'Lieu et date', champs: lieuDate() },
  ],
  document: [
    { zone: 'expediteur', texte: EXPEDITEUR },
    { zone: 'destinataire', texte: DESTINATAIRE },
    { zone: 'lieu-date', texte: 'À {lieu}, le {date_lettre}' },
    { zone: 'mention', texte: '{remise}' },
    { zone: 'objet', texte: 'Réclamation[[ – {reference}]]' },
    { zone: 'p', texte: '{civilite},' },
    { zone: 'p', texte: 'Le {date_achat}, j’ai acheté auprès de votre entreprise {objet}.' },
    { zone: 'p', texte: '{probleme}' },
    { zone: 'p', texte: 'Je vous demande donc {demande}.' },
    { zone: 'p', texte: 'Merci de me répondre dans un délai de {delai} à compter de la réception de cette lettre. À défaut, je saisirai le médiateur compétent ou la justice.' },
    { zone: 'p', texte: 'Pièces jointes : {pieces}' },
    { zone: 'p', texte: 'Je vous prie d’agréer, {civilite}, l’expression de mes salutations distinguées.' },
    { zone: 'signature', texte: SIGNATURE },
  ],
};
