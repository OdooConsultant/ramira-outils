// Lettre du salarié qui demande un congé sabbatique de 6 à 11 mois (secteur privé).
// Texte repris du modèle de service-public.gouv.fr (DILA, Licence Ouverte 2.0), adapté par Ramira.
// Règles vérifiées le 11/12/2026 sur la fiche F2381. Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { coordonnees, employeur, remise, lieuDate } from './communs.js';

export default {
  slug: 'modele-demande-conge-sabbatique',
  titre: 'Demande de congé sabbatique',
  nomFichier: 'demande-conge-sabbatique',
  source: { type: 'dila', url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/R32166', verifie: '2026-12-11' },
  relu: '2026-12-11',
  regles: [
    { texte: 'Sauf accord collectif, il faut 36 mois d’ancienneté dans l’entreprise et 6 ans d’activité. Le congé dure de 6 à 11 mois.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F2381', libelle: 'Congé sabbatique (service-public.gouv.fr)' },
    { texte: 'Prévenez l’employeur au moins 3 mois avant le départ, en précisant la date et la durée. Sans réponse dans les 30 jours, le congé est accordé.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F2381', libelle: 'Délai de demande et réponse de l’employeur' },
  ],
  etapes: [
    { titre: 'Vos coordonnées', champs: coordonnees() },
    { titre: 'Votre employeur', champs: employeur() },
    {
      titre: 'Votre congé',
      champs: [
        remise({ autre: false }),
        { id: 'depart', libelle: 'Date de départ', type: 'date', aide: 'Au moins 3 mois après l’envoi de la lettre.' },
        { id: 'duree', libelle: 'Durée (en mois)', type: 'nombre', aide: 'Entre 6 et 11 mois, sauf accord collectif.', exemple: '9' },
        { id: 'retour', libelle: 'Date de retour prévue', type: 'date', facultatif: true, aide: 'Le jour où vous reprenez le travail.' },
      ],
    },
    { titre: 'Lieu et date', champs: lieuDate() },
  ],
  document: [
    { zone: 'expediteur', texte: '{prenom} {nom}\n{adresse}\n{complement}\n{cp} {ville}\n{telephone}\n{email}' },
    { zone: 'destinataire', texte: '{societe}\n[[À l’attention de {dest_nom}]]\n{dest_fonction}\n{emp_adresse}\n{emp_complement}\n{emp_cp} {emp_ville}' },
    { zone: 'lieu-date', texte: 'À {lieu}, le {date_lettre}' },
    { zone: 'mention', texte: '{remise}' },
    { zone: 'objet', texte: 'Demande de congé sabbatique' },
    { zone: 'p', texte: '{civilite},' },
    { zone: 'p', texte: 'Je vous informe de mon intention de prendre un congé sabbatique, conformément aux articles L3142-28 et suivants du Code du travail.' },
    { zone: 'p', texte: 'Je souhaite partir à compter du {depart}, pour une durée de {duree} mois[[, avec un retour dans l’entreprise le {retour}]].' },
    { zone: 'p', texte: 'Je remplis les conditions d’ancienneté et d’activité professionnelle prévues pour ce congé.' },
    { zone: 'p', texte: 'Je vous remercie de me confirmer votre accord par écrit.' },
    { zone: 'p', texte: 'Je vous prie d’agréer, {civilite}, l’expression de mes salutations distinguées.' },
    { zone: 'signature', texte: '{prenom} {nom}' },
  ],
};
