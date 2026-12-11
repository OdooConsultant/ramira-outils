// Lettre du salarié qui demande un congé sans solde (absence non payée accordée par l'employeur).
// Texte écrit par Ramira à partir des règles publiées sur service-public.gouv.fr et code.travail.gouv.fr.
// Règles vérifiées le 11/12/2026 sur la fiche F10431. Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { coordonnees, employeur, remise, lieuDate } from './communs.js';

export default {
  slug: 'modele-demande-conge-sans-solde',
  titre: 'Demande de congé sans solde',
  nomFichier: 'demande-conge-sans-solde',
  source: { type: 'ramira', verifie: '2026-12-11' },
  relu: '2026-12-11',
  regles: [
    { texte: 'Le Code du travail ne prévoit pas le congé sans solde. L’employeur est libre d’accepter ou de refuser, sauf règle de la convention collective. Demandez une réponse écrite.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F10431', libelle: 'Congé sans solde (service-public.gouv.fr)' },
    { texte: 'Pendant le congé, le contrat est suspendu : pas de salaire, pas d’acquisition de congés payés. Le salarié retrouve son poste à la date prévue.', lien: 'https://code.travail.gouv.fr/fiche-ministere-travail/le-conge-sans-solde', libelle: 'Le congé sans solde (code.travail.gouv.fr)' },
  ],
  etapes: [
    { titre: 'Vos coordonnées', champs: coordonnees() },
    { titre: 'Votre employeur', champs: employeur() },
    {
      titre: 'Votre absence',
      champs: [
        remise(),
        { id: 'poste', libelle: 'Votre poste', aide: 'L’intitulé de votre emploi.', exemple: 'assistante commerciale' },
        { id: 'du', libelle: 'Du', type: 'date', aide: 'Premier jour d’absence.' },
        { id: 'au', libelle: 'Au', type: 'date', aide: 'Dernier jour d’absence, inclus.' },
        { id: 'motif', libelle: 'Raison (facultatif)', type: 'zone', facultatif: true, aide: 'Vous n’êtes pas obligé de la donner. Elle peut aider l’employeur à dire oui.', exemple: 'Je souhaite accompagner un projet familial à l’étranger.' },
        { id: 'organisation', libelle: 'Ce que vous proposez', type: 'zone', facultatif: true, aide: 'Passation, remplacement, dossiers terminés avant le départ…', exemple: 'Je terminerai les dossiers en cours et formerai la personne qui me remplacera.' },
      ],
    },
    { titre: 'Lieu et date', champs: lieuDate() },
  ],
  document: [
    { zone: 'expediteur', texte: '{prenom} {nom}\n{adresse}\n{complement}\n{cp} {ville}\n{telephone}\n{email}' },
    { zone: 'destinataire', texte: '{societe}\n[[À l’attention de {dest_nom}]]\n{dest_fonction}\n{emp_adresse}\n{emp_complement}\n{emp_cp} {emp_ville}' },
    { zone: 'lieu-date', texte: 'À {lieu}, le {date_lettre}' },
    { zone: 'mention', texte: '{remise}' },
    { zone: 'objet', texte: 'Demande de congé sans solde' },
    { zone: 'p', texte: '{civilite},' },
    { zone: 'p', texte: 'J’occupe le poste de {poste} dans votre entreprise. Je vous demande l’autorisation de m’absenter sans rémunération du {du} au {au} inclus.' },
    { zone: 'p', texte: '{motif}' },
    { zone: 'p', texte: '{organisation}' },
    { zone: 'p', texte: 'Je reprendrai mon poste le lendemain de cette période. Je vous remercie de me faire part de votre réponse par écrit.' },
    { zone: 'p', texte: 'Je vous prie d’agréer, {civilite}, l’expression de mes salutations distinguées.' },
    { zone: 'signature', texte: '{prenom} {nom}' },
  ],
};
