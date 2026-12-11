// Lettre du salarié qui met fin à sa période d'essai, avec le délai de prévenance de 24 ou 48 heures.
// Texte repris du modèle du Code du travail numérique (ministère du Travail, Licence Ouverte 2.0), adapté par Ramira.
// Règles vérifiées le 11/12/2026 sur la fiche F1643. Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { coordonnees, employeur, remise, lieuDate } from './communs.js';

export default {
  slug: 'modele-rupture-periode-essai-salarie',
  titre: 'Rupture de la période d’essai par le salarié',
  nomFichier: 'rupture-periode-essai-salarie',
  source: { type: 'cdtn', url: 'https://code.travail.gouv.fr/modeles-de-courriers/rupture-du-contrat-en-periode-dessai-par-le-salarie', verifie: '2026-12-11' },
  relu: '2026-12-11',
  regles: [
    { texte: 'Le salarié qui part pendant l’essai respecte un délai de prévenance : 24 heures s’il est dans l’entreprise depuis moins de 8 jours, 48 heures ensuite (article L1221-26 du Code du travail).', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F1643', libelle: 'Période d’essai (service-public.gouv.fr)' },
    { texte: 'Vous n’avez pas à donner de motif. Aucune indemnité de rupture n’est due, mais l’employeur doit payer les jours travaillés et remettre les documents de fin de contrat.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F1643', libelle: 'Fin de la période d’essai' },
  ],
  etapes: [
    { titre: 'Vos coordonnées', champs: coordonnees() },
    { titre: 'Votre employeur', champs: employeur() },
    {
      titre: 'Votre départ',
      champs: [
        remise(),
        { id: 'presence', libelle: 'Vous êtes dans l’entreprise depuis', type: 'choix', aide: 'Comptez les jours depuis votre arrivée.',
          options: [['moins8', 'Moins de 8 jours', 'de 24 heures, car ma présence dans l’entreprise est inférieure à 8 jours'], ['plus8', '8 jours ou plus', 'de 48 heures, car ma présence dans l’entreprise atteint au moins 8 jours']] },
      ],
    },
    { titre: 'Lieu et date', champs: lieuDate() },
  ],
  document: [
    { zone: 'expediteur', texte: '{prenom} {nom}\n{adresse}\n{complement}\n{cp} {ville}\n{telephone}\n{email}' },
    { zone: 'destinataire', texte: '{societe}\n[[À l’attention de {dest_nom}]]\n{dest_fonction}\n{emp_adresse}\n{emp_complement}\n{emp_cp} {emp_ville}' },
    { zone: 'lieu-date', texte: 'À {lieu}, le {date_lettre}' },
    { zone: 'mention', texte: '{remise}' },
    { zone: 'objet', texte: 'Rupture de la période d’essai' },
    { zone: 'p', texte: '{civilite},' },
    { zone: 'p', texte: 'Je vous informe que je souhaite mettre fin à ma période d’essai.' },
    { zone: 'p', texte: 'Conformément à l’article L1221-26 du Code du travail, je quitterai mes fonctions au terme du délai de prévenance {presence}.' },
    { zone: 'p', texte: 'Je vous demande de bien vouloir préparer les documents de fin de contrat nécessaires à mon départ :\n– mon dernier bulletin de salaire et son paiement ;\n– mon certificat de travail ;\n– mon reçu pour solde de tout compte ;\n– mon attestation France Travail.' },
    { zone: 'p', texte: 'Je vous prie d’agréer, {civilite}, l’expression de ma considération distinguée.' },
    { zone: 'signature', texte: '{prenom} {nom}' },
  ],
};
