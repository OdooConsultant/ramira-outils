// Lettre du salarié qui demande un entretien en vue d'une rupture conventionnelle (CDI).
// Texte repris du modèle du Code du travail numérique (ministère du Travail, Licence Ouverte 2.0), adapté par Ramira.
// Règles vérifiées le 11/12/2026 sur la fiche F19030. Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { coordonnees, employeur, remise, lieuDate } from './communs.js';

export default {
  slug: 'modele-lettre-rupture-conventionnelle',
  titre: 'Demande d’entretien en vue d’une rupture conventionnelle',
  nomFichier: 'demande-rupture-conventionnelle',
  source: { type: 'cdtn', url: 'https://code.travail.gouv.fr/modeles-de-courriers/demande-de-rendez-vous-en-vue-dune-rupture-conventionnelle', verifie: '2026-12-11' },
  relu: '2026-12-11',
  regles: [
    { texte: 'La rupture conventionnelle demande l’accord du salarié et de l’employeur. Après la signature, chacun a 15 jours calendaires pour se rétracter, puis la convention part en homologation.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F19030', libelle: 'Rupture conventionnelle (service-public.gouv.fr)' },
    { texte: 'L’indemnité de rupture ne peut pas être inférieure à l’indemnité légale de licenciement. Cette lettre ne fait qu’ouvrir la discussion : elle ne vous engage pas à partir.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F19030', libelle: 'Indemnité de rupture conventionnelle' },
  ],
  etapes: [
    { titre: 'Vos coordonnées', champs: coordonnees() },
    { titre: 'Votre employeur', champs: employeur() },
    {
      titre: 'Votre demande',
      champs: [
        remise(),
        { id: 'delai', libelle: 'Vous souhaitez un rendez-vous', type: 'choix', aide: 'Un délai indicatif : l’employeur choisit la date.',
          options: [['mois', 'Ce mois-ci', 'ce mois-ci'], ['quinze', 'Dans les 15 jours', 'dans les quinze jours'], ['libre', 'Sans délai précis', 'dans les prochaines semaines']] },
        { id: 'date_souhaitee', libelle: 'Date de fin de contrat souhaitée', type: 'date', facultatif: true, aide: 'Laissez vide pour en parler pendant l’entretien.' },
      ],
    },
    { titre: 'Lieu et date', champs: lieuDate() },
  ],
  document: [
    { zone: 'expediteur', texte: '{prenom} {nom}\n{adresse}\n{complement}\n{cp} {ville}\n{telephone}\n{email}' },
    { zone: 'destinataire', texte: '{societe}\n[[À l’attention de {dest_nom}]]\n{dest_fonction}\n{emp_adresse}\n{emp_complement}\n{emp_cp} {emp_ville}' },
    { zone: 'lieu-date', texte: 'À {lieu}, le {date_lettre}' },
    { zone: 'mention', texte: '{remise}' },
    { zone: 'objet', texte: 'Demande de rendez-vous en vue d’une éventuelle rupture conventionnelle' },
    { zone: 'p', texte: '{civilite},' },
    { zone: 'p', texte: 'Je sollicite un entretien afin de vous proposer que nous convenions ensemble, si vous en êtes d’accord, de la rupture de mon contrat de travail dans le cadre légal de la rupture conventionnelle.' },
    { zone: 'p', texte: 'À cette occasion, nous pourrons fixer d’un commun accord les conditions de la rupture de mon contrat de travail[[, notamment sa date de fin, que je souhaiterais voir fixée au {date_souhaitee}]].' },
    { zone: 'p', texte: 'Seriez-vous disponible pour un rendez-vous {delai}, à la date qui vous convient ?' },
    { zone: 'p', texte: 'Vous pouvez me joindre aux coordonnées indiquées en haut de cette lettre.' },
    { zone: 'p', texte: 'Je vous prie d’agréer, {civilite}, l’expression de ma considération distinguée.' },
    { zone: 'signature', texte: '{prenom} {nom}' },
  ],
};
