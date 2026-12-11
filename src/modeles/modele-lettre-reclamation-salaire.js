// Lettre du salarié qui réclame un salaire non versé, avec un délai de paiement.
// Texte repris du modèle du Code du travail numérique (ministère du Travail, Licence Ouverte 2.0), adapté par Ramira.
// Règles vérifiées le 11/12/2026 sur la fiche F2308. Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { coordonnees, employeur, remise, lieuDate } from './communs.js';

export default {
  slug: 'modele-lettre-reclamation-salaire',
  titre: 'Réclamation de salaire impayé',
  nomFichier: 'reclamation-salaire',
  source: { type: 'cdtn', url: 'https://code.travail.gouv.fr/modeles-de-courriers/demande-de-paiement-de-salaire', verifie: '2026-12-11' },
  relu: '2026-12-11',
  regles: [
    { texte: 'Le salaire est payé au moins une fois par mois, à date fixe. Un retard peut donner droit à des dommages et intérêts.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F2308', libelle: 'Paiement du salaire (service-public.gouv.fr)' },
    { texte: 'Vous avez 3 ans pour réclamer un salaire non payé devant le conseil de prud’hommes. Un référé permet d’aller vite quand la dette n’est pas contestable.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F2308', libelle: 'Salaire non payé : recours' },
  ],
  etapes: [
    { titre: 'Vos coordonnées', champs: coordonnees() },
    { titre: 'Votre employeur', champs: employeur() },
    {
      titre: 'Le salaire dû',
      champs: [
        remise(),
        { id: 'periodes', libelle: 'Mois non payés', aide: 'Listez les mois ou la période, séparés par des virgules.', exemple: 'octobre et novembre 2026' },
        { id: 'montant', libelle: 'Montant net dû', type: 'montant', facultatif: true, aide: 'D’après vos bulletins de paie. Laissez vide si vous n’avez pas de bulletin.' },
        { id: 'deja', libelle: 'Avez-vous déjà réclamé ?', type: 'choix', aide: 'Par oral ou par écrit.',
          options: [['non', 'Non, c’est la première fois'], ['oui', 'Oui, sans résultat']] },
        { id: 'delai', libelle: 'Délai de paiement (en jours)', type: 'nombre', aide: '8 jours, c’est l’usage.', exemple: '8' },
        { id: 'copie', libelle: 'Copie à l’inspection du travail', type: 'choix', aide: 'Facultatif.', options: [['non', 'Non'], ['oui', 'Oui']] },
      ],
    },
    { titre: 'Lieu et date', champs: lieuDate() },
  ],
  document: [
    { zone: 'expediteur', texte: '{prenom} {nom}\n{adresse}\n{complement}\n{cp} {ville}\n{telephone}\n{email}' },
    { zone: 'destinataire', texte: '{societe}\n[[À l’attention de {dest_nom}]]\n{dest_fonction}\n{emp_adresse}\n{emp_complement}\n{emp_cp} {emp_ville}' },
    { zone: 'lieu-date', texte: 'À {lieu}, le {date_lettre}' },
    { zone: 'mention', texte: '{remise}' },
    { zone: 'objet', texte: 'Demande de paiement de salaire' },
    { zone: 'p', texte: '{civilite},' },
    { zone: 'p', texte: 'Je n’ai pas reçu le salaire qui m’est dû pour : {periodes}[[, soit un montant net de {montant|euros}]].' },
    { zone: 'p', texte: 'Je vous ai déjà signalé ce retard, sans résultat à ce jour.', si: 'deja=oui' },
    { zone: 'p', texte: 'L’article L3242-1 du Code du travail impose le paiement du salaire une fois par mois.' },
    { zone: 'p', texte: 'Je vous mets en demeure de me verser cette somme dans un délai de {delai} jours à compter de la réception de cette lettre.' },
    { zone: 'p', texte: 'À défaut, je saisirai le conseil de prud’hommes pour obtenir le paiement de mon salaire et la réparation du préjudice subi.' },
    { zone: 'p', texte: 'Je vous prie d’agréer, {civilite}, mes salutations distinguées.' },
    { zone: 'signature', texte: '{prenom} {nom}' },
    { zone: 'p', texte: 'Copie : inspection du travail', si: 'copie=oui' },
  ],
};
