// Convocation à un entretien préalable à une sanction disciplinaire (hors licenciement).
// Texte repris du modèle du Code du travail numérique (ministère du Travail, Licence Ouverte 2.0), adapté par Ramira.
// Règles vérifiées le 11/12/2026 (fiche F2234). Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lieuDate } from './communs.js';
import { entreprise, salarie, remiseEmployeur, EXPEDITEUR_ENTREPRISE, DESTINATAIRE_SALARIE, MENTION_REMISE } from './communs-employeur.js';

export default {
  slug: 'modele-convocation-entretien-prealable-sanction',
  titre: 'Convocation à un entretien préalable à une sanction disciplinaire',
  nomFichier: 'convocation-entretien-prealable-sanction',
  source: { type: 'cdtn', url: 'https://code.travail.gouv.fr/modeles-de-courriers/convocation-a-un-entretien-prealable-a-une-sanction-disciplinaire', verifie: '2026-12-11' },
  relu: '2026-12-11',
  regles: [
    { texte: 'L’entretien est obligatoire pour une sanction qui touche la présence, la fonction, la carrière ou le salaire (mise à pied, mutation, rétrogradation). La convocation part au plus tard 2 mois après que l’employeur a connu les faits.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F2234', libelle: 'Sanctions disciplinaires (service-public.gouv.fr)' },
    { texte: 'Pour une sanction, la loi ne fixe pas de délai entre la convocation et l’entretien : laissez un délai raisonnable. Si la sanction peut aller jusqu’au licenciement, appliquez la procédure de licenciement et son délai de 5 jours ouvrables.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F2839', libelle: 'Procédure de licenciement' },
    { texte: 'La sanction est notifiée au plus tôt 2 jours ouvrables et au plus tard 1 mois après l’entretien.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F2234', libelle: 'Délais de notification' },
  ],
  etapes: [
    { titre: 'L’employeur', champs: entreprise() },
    { titre: 'Le salarié', champs: salarie() },
    {
      titre: 'L’entretien',
      champs: [
        ...remiseEmployeur(),
        { id: 'date_entretien', libelle: 'Date de l’entretien', type: 'date', aide: 'Laissez au salarié le temps de préparer l’entretien.' },
        { id: 'heure', libelle: 'Heure', aide: 'Par exemple « 14 h ».', exemple: '14 h' },
        { id: 'lieu_entretien', libelle: 'Lieu précis de l’entretien', type: 'zone', aide: 'Adresse, bâtiment, bureau ou salle.', exemple: 'Salle de réunion, 5 avenue de Paris, 79000 Niort' },
        { id: 'jusqu_licenciement', libelle: 'La sanction peut-elle aller jusqu’au licenciement ?', type: 'choix', aide: 'Si oui, l’entretien doit avoir lieu au moins 5 jours ouvrables après la réception.',
          options: [['non', 'Non'], ['oui', 'Oui']] },
      ],
    },
    { titre: 'Lieu et date', champs: lieuDate() },
  ],
  document: [
    { zone: 'expediteur', texte: EXPEDITEUR_ENTREPRISE },
    { zone: 'destinataire', texte: DESTINATAIRE_SALARIE },
    { zone: 'lieu-date', texte: 'À {lieu}, le {date_lettre}' },
    { zone: 'mention', texte: MENTION_REMISE },
    { zone: 'objet', texte: '{jusqu_licenciement=oui ? Convocation à un entretien préalable à une sanction disciplinaire pouvant aller jusqu’au licenciement | Convocation à un entretien préalable à une sanction disciplinaire}' },
    { zone: 'p', texte: '{civilite},' },
    { zone: 'p', texte: 'Nous envisageons de prendre à votre égard une sanction disciplinaire{jusqu_licenciement=oui ? , qui pourrait aller jusqu’au licenciement | }.' },
    { zone: 'p', texte: 'Afin de recueillir vos explications sur les faits qui vous sont reprochés, nous vous demandons de vous présenter le {date_entretien} à {heure}, à l’adresse suivante :\n{lieu_entretien}' },
    { zone: 'p', texte: 'Lors de cet entretien, vous pouvez vous faire assister par une personne de votre choix appartenant au personnel de l’entreprise.' },
    { zone: 'p', texte: 'Veuillez agréer, {civilite}, l’expression de notre considération distinguée.' },
    { zone: 'signature', texte: '{ent_rep}\n{ent_fonction}' },
    { zone: 'p', si: 'remise=main', texte: 'Fait en deux exemplaires. Remis en main propre le ……………………\nSignature du salarié : {sal_prenom} {sal_nom}' },
  ],
};
