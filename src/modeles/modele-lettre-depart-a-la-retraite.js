// Lettre du salarié qui informe son employeur de son départ volontaire à la retraite (secteur privé).
// Texte repris du modèle de service-public.gouv.fr (DILA, Licence Ouverte 2.0), adapté par Ramira.
// Règles vérifiées le 11/12/2026. Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { coordonnees, employeur, remise, lieuDate } from './communs.js';

export default {
  slug: 'modele-lettre-depart-a-la-retraite',
  titre: 'Lettre de départ à la retraite',
  nomFichier: 'lettre-depart-retraite',
  source: { type: 'dila', url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/R42265', verifie: '2026-12-11' },
  relu: '2026-12-11',
  regles: [
    { texte: 'Le préavis de départ volontaire à la retraite a la même durée que celui d’un licenciement : 1 mois entre 6 mois et 2 ans d’ancienneté, 2 mois au-delà, sauf règle plus favorable de la convention collective.', lien: 'https://entreprendre.service-public.gouv.fr/vosdroits/R70939', libelle: 'Calculer le préavis de départ à la retraite (service-public.gouv.fr)' },
    { texte: 'Demandez d’abord votre retraite auprès de vos caisses, en général 6 mois avant la date choisie. La date de départ est le 1er jour d’un mois.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F17904', libelle: 'Je prépare ma retraite (service-public.gouv.fr)' },
  ],
  etapes: [
    { titre: 'Vos coordonnées', champs: coordonnees() },
    { titre: 'Votre employeur', champs: employeur() },
    {
      titre: 'Votre départ',
      champs: [
        remise({ autre: false }),
        { id: 'preavis', libelle: 'Durée du préavis (en mois)', type: 'nombre', aide: 'En général 2 mois si vous avez plus de 2 ans d’ancienneté.', exemple: '2' },
        { id: 'date_depart', libelle: 'Date de départ à la retraite', type: 'date', aide: 'Le 1er jour d’un mois, après la fin du préavis.' },
      ],
    },
    { titre: 'Lieu et date', champs: lieuDate() },
  ],
  document: [
    { zone: 'expediteur', texte: '{prenom} {nom}\n{adresse}\n{complement}\n{cp} {ville}\n{telephone}\n{email}' },
    { zone: 'destinataire', texte: '{societe}\n[[À l’attention de {dest_nom}]]\n{dest_fonction}\n{emp_adresse}\n{emp_complement}\n{emp_cp} {emp_ville}' },
    { zone: 'lieu-date', texte: 'À {lieu}, le {date_lettre}' },
    { zone: 'mention', texte: '{remise}' },
    { zone: 'objet', texte: 'Notification de départ volontaire à la retraite' },
    { zone: 'p', texte: '{civilite},' },
    { zone: 'p', texte: 'J’ai l’honneur de vous informer de ma décision de faire valoir mes droits à la retraite.' },
    { zone: 'p', texte: 'Compte tenu du préavis de {preavis} mois à respecter, mon départ prendra effet le {date_depart}.' },
    { zone: 'p', texte: 'Je vous remercie de me remettre, à mon départ, mon certificat de travail, mon reçu pour solde de tout compte et mon attestation France Travail.' },
    { zone: 'p', texte: 'Je vous prie de recevoir, {civilite}, mes salutations distinguées.' },
    { zone: 'signature', texte: '{prenom} {nom}' },
  ],
};
