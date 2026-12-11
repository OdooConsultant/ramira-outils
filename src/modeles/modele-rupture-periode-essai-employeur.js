// Rupture de la période d'essai à l'initiative de l'employeur.
// Texte repris du modèle du Code du travail numérique (ministère du Travail, Licence Ouverte 2.0), adapté par Ramira.
// Délais de prévenance vérifiés le 11/12/2026 (fiche F1643). Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lieuDate } from './communs.js';
import { entreprise, salarie, remiseEmployeur, EXPEDITEUR_ENTREPRISE, DESTINATAIRE_SALARIE, MENTION_REMISE } from './communs-employeur.js';

export default {
  slug: 'modele-rupture-periode-essai-employeur',
  titre: 'Rupture de la période d’essai par l’employeur',
  nomFichier: 'rupture-periode-essai-employeur',
  source: { type: 'cdtn', url: 'https://code.travail.gouv.fr/modeles-de-courriers/rupture-de-periode-dessai-par-lemployeur', verifie: '2026-12-11' },
  relu: '2026-12-11',
  regles: [
    { texte: 'L’employeur prévient le salarié au moins 24 heures avant s’il est présent depuis moins de 8 jours, 48 heures entre 8 jours et 1 mois, 2 semaines après 1 mois, 1 mois après 3 mois de présence.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F1643', libelle: 'Période d’essai (service-public.gouv.fr)' },
    { texte: 'Le délai de prévenance ne prolonge pas la période d’essai. À la fin du contrat, l’employeur remet le certificat de travail, l’attestation France Travail et le reçu pour solde de tout compte.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F21789', libelle: 'Documents de fin de contrat' },
  ],
  etapes: [
    { titre: 'L’employeur', champs: entreprise() },
    { titre: 'Le salarié', champs: salarie() },
    {
      titre: 'La rupture',
      champs: [
        ...remiseEmployeur(),
        { id: 'contrat', libelle: 'Type de contrat', type: 'choix', aide: 'Comme sur le contrat signé.',
          options: [['cdi', 'CDI', 'contrat à durée indéterminée'], ['cdd', 'CDD', 'contrat à durée déterminée']] },
        { id: 'debut', libelle: 'Date d’embauche', type: 'date', aide: 'Le premier jour de travail.' },
        { id: 'presence', libelle: 'Temps de présence du salarié', type: 'choix', aide: 'Il fixe le délai de prévenance minimum.',
          options: [['moins8', 'Moins de 8 jours', '24 heures'], ['8j1m', 'De 8 jours à 1 mois', '48 heures'], ['1m3m', 'Plus de 1 mois', 'deux semaines'], ['plus3m', 'Plus de 3 mois', 'un mois']] },
        { id: 'dernier_jour', libelle: 'Dernier jour du contrat', type: 'date', aide: 'Après le délai de prévenance, et au plus tard à la fin de l’essai.' },
      ],
    },
    { titre: 'Lieu et date', champs: lieuDate() },
  ],
  document: [
    { zone: 'expediteur', texte: EXPEDITEUR_ENTREPRISE },
    { zone: 'destinataire', texte: DESTINATAIRE_SALARIE },
    { zone: 'lieu-date', texte: 'À {lieu}, le {date_lettre}' },
    { zone: 'mention', texte: MENTION_REMISE },
    { zone: 'objet', texte: 'Rupture de votre période d’essai' },
    { zone: 'p', texte: '{civilite},' },
    { zone: 'p', texte: 'Vous avez été {civilite=madame ? embauchée | embauché} le {debut} par un {contrat}, qui prévoit une période d’essai.' },
    { zone: 'p', texte: 'Nous vous informons que nous mettons fin à cette période d’essai. Conformément à l’article L. 1221-25 du Code du travail, nous respectons un délai de prévenance de {presence}.' },
    { zone: 'p', texte: 'Votre contrat prendra donc fin le {dernier_jour} au soir.' },
    { zone: 'p', texte: 'À cette date, nous vous remettrons votre certificat de travail, votre attestation destinée à France Travail et votre reçu pour solde de tout compte, avec les sommes qui vous restent dues.' },
    { zone: 'p', texte: 'Veuillez agréer, {civilite}, l’expression de nos salutations distinguées.' },
    { zone: 'signature', texte: '{ent_rep}\n{ent_fonction}' },
    { zone: 'p', si: 'remise=main', texte: 'Fait en deux exemplaires. Remis en main propre le ……………………\nSignature du salarié : {sal_prenom} {sal_nom}' },
  ],
};
