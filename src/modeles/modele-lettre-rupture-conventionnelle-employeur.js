// Lettre de l'employeur proposant un entretien en vue d'une éventuelle rupture conventionnelle.
// Texte repris du modèle du Code du travail numérique (ministère du Travail, Licence Ouverte 2.0), adapté par Ramira.
// Règles vérifiées le 11/12/2026 (fiche F19030). Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lieuDate } from './communs.js';
import { entreprise, salarie, remiseEmployeur, EXPEDITEUR_ENTREPRISE, DESTINATAIRE_SALARIE, MENTION_REMISE } from './communs-employeur.js';

export default {
  slug: 'modele-lettre-rupture-conventionnelle-employeur',
  titre: 'Proposition d’entretien en vue d’une rupture conventionnelle',
  nomFichier: 'proposition-rupture-conventionnelle',
  source: { type: 'cdtn', url: 'https://code.travail.gouv.fr/modeles-de-courriers/proposition-dentretien-en-vue-dune-eventuelle-rupture-conventionnelle', verifie: '2026-12-11' },
  relu: '2026-12-11',
  regles: [
    { texte: 'La rupture conventionnelle ne concerne que le CDI. Elle demande l’accord des deux parties : aucune ne peut l’imposer à l’autre (article L. 1237-11 du Code du travail).', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F19030', libelle: 'Rupture conventionnelle (service-public.gouv.fr)' },
    { texte: 'Après la signature, chaque partie a 15 jours calendaires pour se rétracter. La convention doit ensuite être homologuée en ligne sur le service TéléRC.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F19030', libelle: 'Rétractation et homologation' },
  ],
  etapes: [
    { titre: 'L’employeur', champs: entreprise() },
    { titre: 'Le salarié', champs: salarie() },
    {
      titre: 'L’entretien proposé',
      champs: [
        ...remiseEmployeur(),
        { id: 'date_entretien', libelle: 'Date proposée', type: 'date', aide: 'La loi ne fixe pas de délai. Laissez le temps de se renseigner.' },
        { id: 'heure', libelle: 'Heure', aide: 'Par exemple « 9 h 30 ».', exemple: '9 h 30' },
        { id: 'lieu_entretien', libelle: 'Lieu de l’entretien', type: 'zone', aide: 'Adresse et bureau.', exemple: 'Bureau de la direction, 5 avenue de Paris, 79000 Niort' },
        { id: 'cse', libelle: 'L’entreprise a-t-elle un CSE (représentants du personnel) ?', type: 'choix', aide: 'Sans CSE, le salarié peut aussi choisir un conseiller du salarié.',
          options: [['oui', 'Oui'], ['non', 'Non']] },
        { id: 'adresse_liste', libelle: 'Où consulter la liste des conseillers', si: 'cse=non', aide: 'Adresse de l’inspection du travail ou de la mairie.', exemple: 'Mairie de Niort, place Martin Bastard, 79000 Niort' },
      ],
    },
    { titre: 'Lieu et date', champs: lieuDate() },
  ],
  document: [
    { zone: 'expediteur', texte: EXPEDITEUR_ENTREPRISE },
    { zone: 'destinataire', texte: DESTINATAIRE_SALARIE },
    { zone: 'lieu-date', texte: 'À {lieu}, le {date_lettre}' },
    { zone: 'mention', texte: MENTION_REMISE },
    { zone: 'objet', texte: 'Proposition d’entretien en vue d’une éventuelle rupture conventionnelle' },
    { zone: 'p', texte: '{civilite},' },
    { zone: 'p', texte: 'Nous souhaitons échanger avec vous sur une éventuelle rupture conventionnelle de votre contrat de travail, dans le cadre de l’article L. 1237-11 du Code du travail.' },
    { zone: 'p', texte: 'Nous vous proposons un premier entretien le {date_entretien} à {heure}, à l’adresse suivante :\n{lieu_entretien}' },
    { zone: 'p', texte: 'Cette proposition ne vous engage pas. Vous restez libre de refuser cette rupture. Si cette date ne vous convient pas, nous pouvons en convenir d’une autre.' },
    { zone: 'p', si: 'cse=oui', texte: 'Vous pouvez vous faire assister lors de cet entretien par une personne de votre choix appartenant au personnel de l’entreprise.' },
    { zone: 'p', si: 'cse=non', texte: 'Vous pouvez vous faire assister lors de cet entretien par une personne de votre choix appartenant au personnel de l’entreprise, ou par un conseiller du salarié. La liste des conseillers peut être consultée à l’adresse suivante : {adresse_liste}.' },
    { zone: 'p', texte: 'Si vous choisissez d’être {civilite=madame ? assistée | assisté}, merci de nous en prévenir : nous pourrons alors être assistés nous aussi. Avant l’entretien, vous pouvez vous renseigner auprès de France Travail sur vos droits à l’assurance chômage.' },
    { zone: 'p', texte: 'Veuillez agréer, {civilite}, l’expression de notre considération distinguée.' },
    { zone: 'signature', texte: '{ent_rep}\n{ent_fonction}' },
  ],
};
