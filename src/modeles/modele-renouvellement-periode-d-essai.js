// Demande d'accord du salarié pour renouveler sa période d'essai.
// Texte repris du modèle du Code du travail numérique (ministère du Travail, Licence Ouverte 2.0), adapté par Ramira.
// Règles vérifiées le 11/12/2026 (fiche F1643). Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lieuDate } from './communs.js';
import { entreprise, salarie, remiseEmployeur, EXPEDITEUR_ENTREPRISE, DESTINATAIRE_SALARIE, MENTION_REMISE } from './communs-employeur.js';

export default {
  slug: 'modele-renouvellement-periode-d-essai',
  titre: 'Renouvellement de la période d’essai',
  nomFichier: 'renouvellement-periode-essai',
  source: { type: 'cdtn', url: 'https://code.travail.gouv.fr/modeles-de-courriers/demande-daccord-du-salarie-pour-le-renouvellement-dune-periode-dessai', verifie: '2026-12-11' },
  relu: '2026-12-11',
  regles: [
    { texte: 'Le renouvellement n’est possible qu’une fois, en CDI, si un accord de branche étendu le prévoit et si le contrat de travail le mentionne.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F1643', libelle: 'Période d’essai (service-public.gouv.fr)' },
    { texte: 'Le salarié doit donner un accord clair, écrit et signé, avant la fin de la première période. Renouvellement compris, l’essai ne dépasse pas 4 mois pour un employé ou un ouvrier, 6 mois pour un agent de maîtrise ou un technicien, 8 mois pour un cadre.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F1643', libelle: 'Durée maximale' },
  ],
  etapes: [
    { titre: 'L’employeur', champs: entreprise() },
    { titre: 'Le salarié', champs: salarie() },
    {
      titre: 'Le renouvellement',
      champs: [
        ...remiseEmployeur(),
        { id: 'debut', libelle: 'Date d’embauche', type: 'date', aide: 'Le premier jour de travail.' },
        { id: 'fin_initiale', libelle: 'Fin de la première période d’essai', type: 'date', aide: 'La lettre doit être acceptée avant cette date.' },
        { id: 'duree', libelle: 'Durée du renouvellement', aide: 'Par exemple « deux mois ».', exemple: 'deux mois' },
        { id: 'nouvelle_fin', libelle: 'Nouvelle date de fin', type: 'date', aide: 'Fin de l’essai après renouvellement.' },
        { id: 'accord_branche', libelle: 'Accord de branche qui prévoit le renouvellement', facultatif: true, aide: 'Facultatif : le nom de la convention collective.', exemple: 'convention collective nationale de la boulangerie-pâtisserie' },
      ],
    },
    { titre: 'Lieu et date', champs: lieuDate() },
  ],
  document: [
    { zone: 'expediteur', texte: EXPEDITEUR_ENTREPRISE },
    { zone: 'destinataire', texte: DESTINATAIRE_SALARIE },
    { zone: 'lieu-date', texte: 'À {lieu}, le {date_lettre}' },
    { zone: 'mention', texte: MENTION_REMISE },
    { zone: 'objet', texte: 'Demande d’accord pour le renouvellement de votre période d’essai' },
    { zone: 'p', texte: '{civilite},' },
    { zone: 'p', texte: 'Vous avez été {civilite=madame ? embauchée | embauché} le {debut}. Votre période d’essai prend fin le {fin_initiale}.' },
    { zone: 'p', texte: 'Comme le permettent votre contrat de travail[[ et la {accord_branche}]], nous vous proposons de renouveler cette période d’essai pour une durée de {duree}. Elle prendrait alors fin le {nouvelle_fin}.' },
    { zone: 'p', texte: 'Ce renouvellement nécessite votre accord. Si vous l’acceptez, merci de nous retourner un exemplaire de cette lettre avant le {fin_initiale}, avec la mention manuscrite ci-dessous, datée et signée.' },
    { zone: 'p', texte: 'Veuillez agréer, {civilite}, l’expression de nos salutations distinguées.' },
    { zone: 'signature', texte: '{ent_rep}\n{ent_fonction}' },
    { zone: 'p', texte: 'Mention à recopier à la main par le salarié :\n« J’accepte le renouvellement de ma période d’essai. »\nLe …………………… Signature de {sal_prenom} {sal_nom} :' },
  ],
};
