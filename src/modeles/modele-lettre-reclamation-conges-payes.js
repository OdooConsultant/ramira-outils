// Lettre du salarié qui demande à poser les congés payés acquis et non pris.
// Texte repris du modèle du Code du travail numérique (ministère du Travail, Licence Ouverte 2.0), adapté par Ramira.
// Règles vérifiées le 11/12/2026 sur la fiche F2258. Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { coordonnees, employeur, remise, lieuDate } from './communs.js';

export default {
  slug: 'modele-lettre-reclamation-conges-payes',
  titre: 'Réclamation de congés payés',
  nomFichier: 'reclamation-conges-payes',
  source: { type: 'cdtn', url: 'https://code.travail.gouv.fr/modeles-de-courriers/reclamation-de-conges-payes', verifie: '2026-12-11' },
  relu: '2026-12-11',
  regles: [
    { texte: 'Un salarié acquiert 2,5 jours ouvrables de congé par mois de travail, soit 30 jours ouvrables (5 semaines) par an. La période de référence va en général du 1er juin au 31 mai.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F2258', libelle: 'Congés payés (service-public.gouv.fr)' },
    { texte: 'L’employeur doit permettre au salarié de prendre ses congés. Il fixe les dates de départ après avis du CSE, et les communique au moins un mois à l’avance.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F2258', libelle: 'Prise des congés' },
  ],
  etapes: [
    { titre: 'Vos coordonnées', champs: coordonnees() },
    { titre: 'Votre employeur', champs: employeur() },
    {
      titre: 'Vos congés',
      champs: [
        remise(),
        { id: 'fin_ref', libelle: 'Fin de la période de référence', type: 'date', aide: 'En général le 31 mai. Voir votre bulletin de paie.' },
        { id: 'acquis', libelle: 'Jours acquis', type: 'nombre', aide: 'Indiqués sur votre bulletin de paie.', exemple: '30' },
        { id: 'pris', libelle: 'Jours déjà pris', type: 'nombre', aide: 'Comptez tous les jours posés.', exemple: '12' },
        { id: 'reste', libelle: 'Jours restants', type: 'nombre', aide: 'Acquis moins pris.', exemple: '18' },
        { id: 'du', libelle: 'Je souhaite les prendre du', type: 'date', aide: 'Premier jour d’absence.' },
        { id: 'au', libelle: 'au', type: 'date', aide: 'Dernier jour d’absence.' },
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
    { zone: 'objet', texte: 'Demande de prise de congés payés' },
    { zone: 'p', texte: '{civilite},' },
    { zone: 'p', texte: 'Pour la période de référence qui s’est terminée le {fin_ref}, j’ai acquis {acquis} jours de congés payés. J’en ai pris {pris}. Il m’en reste donc {reste}.' },
    { zone: 'p', texte: 'Je vous demande de pouvoir prendre ces jours du {du} au {au}.' },
    { zone: 'p', texte: 'Je vous rappelle que l’employeur doit permettre au salarié d’exercer son droit à congé (articles L3141-1 et suivants du Code du travail).' },
    { zone: 'p', texte: 'Sans réponse de votre part, je me réserve la possibilité de saisir le conseil de prud’hommes.' },
    { zone: 'p', texte: 'Je vous prie d’agréer, {civilite}, mes salutations distinguées.' },
    { zone: 'signature', texte: '{prenom} {nom}' },
    { zone: 'p', texte: 'Copie : inspection du travail', si: 'copie=oui' },
  ],
};
