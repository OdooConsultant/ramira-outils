// Convocation à un entretien préalable au licenciement pour motif personnel.
// Texte repris du modèle du Code du travail numérique (ministère du Travail, Licence Ouverte 2.0), adapté par Ramira.
// Règles vérifiées le 11/12/2026 (fiche F2839). Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lieuDate } from './communs.js';
import { entreprise, salarie, remiseEmployeur, EXPEDITEUR_ENTREPRISE, DESTINATAIRE_SALARIE, MENTION_REMISE } from './communs-employeur.js';

export default {
  slug: 'modele-convocation-entretien-prealable-licenciement',
  titre: 'Convocation à un entretien préalable au licenciement',
  nomFichier: 'convocation-entretien-prealable-licenciement',
  source: { type: 'cdtn', url: 'https://code.travail.gouv.fr/modeles-de-courriers/convocation-a-un-entretien-prealable-au-licenciement-pour-motif-personnel', verifie: '2026-12-11' },
  relu: '2026-12-11',
  regles: [
    { texte: 'La lettre doit arriver au moins 5 jours ouvrables avant l’entretien. Le délai part du lendemain de la première présentation du recommandé ou de la remise en main propre. Le samedi compte ; le dimanche et les jours fériés non.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F2839', libelle: 'Procédure de licenciement pour motif personnel (service-public.gouv.fr)' },
    { texte: 'La lettre indique l’objet, la date, l’heure et le lieu de l’entretien, et la possibilité pour le salarié de se faire assister : par un membre du personnel, ou par un conseiller du salarié s’il n’y a pas de représentants du personnel.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F2839', libelle: 'Assistance du salarié' },
  ],
  etapes: [
    { titre: 'L’employeur', champs: entreprise() },
    { titre: 'Le salarié', champs: salarie() },
    {
      titre: 'L’entretien',
      champs: [
        ...remiseEmployeur(),
        { id: 'date_entretien', libelle: 'Date de l’entretien', type: 'date', aide: 'Au moins 5 jours ouvrables après la réception de la lettre.' },
        { id: 'heure', libelle: 'Heure', aide: 'Par exemple « 10 h 30 ».', exemple: '10 h 30' },
        { id: 'lieu_entretien', libelle: 'Lieu précis de l’entretien', type: 'zone', aide: 'Adresse, bâtiment, bureau ou salle.', exemple: 'Bureau de la direction, 5 avenue de Paris, 79000 Niort' },
        { id: 'cse', libelle: 'L’entreprise a-t-elle un CSE (représentants du personnel) ?', type: 'choix', aide: 'Sans CSE, le salarié peut aussi choisir un conseiller du salarié.',
          options: [['oui', 'Oui'], ['non', 'Non']] },
        { id: 'adresse_inspection', libelle: 'Adresse de l’inspection du travail', si: 'cse=non', aide: 'Où consulter la liste des conseillers du salarié.', exemple: 'Unité départementale de la Dreets, 2 rue de la Gare, 79000 Niort' },
        { id: 'adresse_mairie', libelle: 'Adresse de la mairie', si: 'cse=non', aide: 'La mairie du lieu de travail, ou celle du domicile du salarié s’il habite dans le même département.', exemple: 'Mairie de Niort, place Martin Bastard, 79000 Niort' },
      ],
    },
    { titre: 'Lieu et date', champs: lieuDate() },
  ],
  document: [
    { zone: 'expediteur', texte: EXPEDITEUR_ENTREPRISE },
    { zone: 'destinataire', texte: DESTINATAIRE_SALARIE },
    { zone: 'lieu-date', texte: 'À {lieu}, le {date_lettre}' },
    { zone: 'mention', texte: MENTION_REMISE },
    { zone: 'objet', texte: 'Convocation à un entretien préalable à un éventuel licenciement' },
    { zone: 'p', texte: '{civilite},' },
    { zone: 'p', texte: 'Nous envisageons à votre égard une mesure de licenciement.' },
    { zone: 'p', texte: 'En application des articles L. 1232-2 et R. 1232-1 du Code du travail, nous vous demandons de vous présenter le {date_entretien} à {heure}, à l’adresse suivante :\n{lieu_entretien}' },
    { zone: 'p', si: 'cse=oui', texte: 'Lors de cet entretien, vous pouvez vous faire assister par une personne de votre choix appartenant au personnel de l’entreprise.' },
    { zone: 'p', si: 'cse=non', texte: 'Lors de cet entretien, vous pouvez vous faire assister soit par une personne de votre choix appartenant au personnel de l’entreprise, soit par un conseiller du salarié. La liste des conseillers peut être consultée :\n– à l’inspection du travail : {adresse_inspection} ;\n– à la mairie : {adresse_mairie}.' },
    { zone: 'p', texte: 'Si vous souhaitez être {civilite=madame ? assistée | assisté}, merci de nous en informer pour l’organisation de l’entretien.' },
    { zone: 'p', texte: 'Veuillez agréer, {civilite}, l’expression de notre considération distinguée.' },
    { zone: 'signature', texte: '{ent_rep}\n{ent_fonction}' },
    { zone: 'p', si: 'remise=main', texte: 'Fait en deux exemplaires. Remis en main propre le ……………………\nSignature du salarié : {sal_prenom} {sal_nom}' },
  ],
};
