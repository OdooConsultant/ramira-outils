// Lettre de résiliation d'un contrat d'assurance (auto, moto, habitation, santé…) : échéance, après un an, changement de situation.
// Texte écrit par Ramira à partir des règles publiées sur service-public.gouv.fr.
// Règles vérifiées le 11/12/2026 sur les fiches F2659 et F19083. Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { coordonnees, remise, lieuDate } from './communs.js';

const ASSUREUR = [
  { id: 'assureur', libelle: 'Nom de l’assureur', aide: 'La compagnie, la mutuelle ou le courtier indiqué sur votre contrat.', exemple: 'Mutuelle Atlantique Assurances' },
  { id: 'ass_service', libelle: 'Service', facultatif: true, aide: 'Par exemple « Service résiliations ».', exemple: 'Service résiliations' },
  { id: 'ass_adresse', libelle: 'Adresse', aide: 'L’adresse de gestion indiquée sur votre avis d’échéance.', exemple: '3 boulevard du Port' },
  { id: 'ass_cp', libelle: 'Code postal', aide: '5 chiffres.', exemple: '17000' },
  { id: 'ass_ville', libelle: 'Commune', aide: 'La ville de l’adresse.', exemple: 'La Rochelle' },
];

export default {
  slug: 'modele-lettre-resiliation-assurance',
  titre: 'Lettre de résiliation d’assurance',
  nomFichier: 'lettre-resiliation-assurance',
  source: { type: 'ramira', verifie: '2026-12-11' },
  relu: '2026-12-11',
  regles: [
    { texte: 'Après un an de contrat, une assurance auto, moto ou habitation se résilie à tout moment. La résiliation prend effet un mois après la réception de votre demande.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F2659', libelle: 'Assurance auto : résiliation (service-public.gouv.fr)' },
    { texte: 'À l’échéance annuelle, envoyez la demande avant la date limite donnée par l’avis d’échéance (en général 2 mois avant). Après un déménagement, un mariage ou un changement d’emploi, vous avez 3 mois pour résilier.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F19083', libelle: 'Assurance habitation : résiliation (service-public.gouv.fr)' },
  ],
  etapes: [
    { titre: 'Vos coordonnées', champs: coordonnees() },
    { titre: 'Votre assureur', champs: ASSUREUR },
    {
      titre: 'Votre contrat',
      champs: [
        remise(),
        { id: 'type_contrat', libelle: 'Type d’assurance', type: 'choix', aide: 'Le contrat que vous voulez arrêter.',
          options: [['auto', 'Auto ou moto', 'assurance automobile'], ['habitation', 'Habitation', 'assurance habitation'], ['sante', 'Complémentaire santé', 'complémentaire santé'], ['emprunteur', 'Assurance emprunteur', 'assurance emprunteur'], ['autre', 'Autre', 'assurance']] },
        { id: 'contrat', libelle: 'Numéro de contrat', aide: 'Il figure sur votre avis d’échéance ou votre attestation.', exemple: 'HAB-2024-558812' },
        { id: 'objet_assure', libelle: 'Bien ou personne assurée', facultatif: true, aide: 'Par exemple l’immatriculation ou l’adresse du logement.', exemple: 'AB-123-CD' },
        { id: 'motif', libelle: 'Motif de la résiliation', type: 'choix', aide: 'Choisissez le cas qui permet de résilier sans frais.',
          options: [
            ['un_an', 'Contrat de plus d’un an', 'Mon contrat a plus d’un an. Je demande sa résiliation, qui prendra effet un mois après la réception de cette lettre.'],
            ['echeance', 'À l’échéance annuelle', 'Je demande la résiliation de ce contrat à sa prochaine échéance annuelle.'],
            ['situation', 'Changement de situation', 'Ma situation a changé. Je demande la résiliation de ce contrat, qui prendra effet un mois après la réception de cette lettre.'],
            ['vente', 'Vente du véhicule ou du bien', 'Le bien assuré a été vendu. Je demande la résiliation de ce contrat, qui prendra effet un mois après la réception de cette lettre.'],
          ] },
        { id: 'evenement', libelle: 'Événement et date', facultatif: true, si: 'motif=situation,vente', aide: 'Ce qui a changé et quand. À justifier par une pièce jointe.', exemple: 'déménagement le 15 novembre 2026' },
      ],
    },
    { titre: 'Lieu et date', champs: lieuDate() },
  ],
  document: [
    { zone: 'expediteur', texte: '{prenom} {nom}\n{adresse}\n{complement}\n{cp} {ville}\n{telephone}\n{email}' },
    { zone: 'destinataire', texte: '{assureur}\n{ass_service}\n{ass_adresse}\n{ass_cp} {ass_ville}' },
    { zone: 'lieu-date', texte: 'À {lieu}, le {date_lettre}' },
    { zone: 'mention', texte: '{remise}' },
    { zone: 'objet', texte: 'Résiliation du contrat n° {contrat}' },
    { zone: 'p', texte: 'Madame, Monsieur,' },
    { zone: 'p', texte: 'Je suis titulaire chez vous d’un contrat d’{type_contrat} portant le numéro {contrat}[[, qui couvre {objet_assure}]].' },
    { zone: 'p', texte: '{motif}' },
    { zone: 'p', texte: '[[Il s’agit de : {evenement}. ]]Vous trouverez le justificatif joint à cette lettre.', si: 'motif=situation,vente' },
    { zone: 'p', texte: 'Je vous remercie de me confirmer par écrit la date de fin du contrat. Merci de me rembourser la part de cotisation payée pour la période qui suit cette date.' },
    { zone: 'p', texte: 'Je vous prie d’agréer, Madame, Monsieur, mes salutations distinguées.' },
    { zone: 'signature', texte: '{prenom} {nom}' },
  ],
};
