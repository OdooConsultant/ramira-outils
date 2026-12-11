// Promesse d'embauche (promesse unilatérale de contrat de travail).
// Texte repris du modèle du Code du travail numérique (ministère du Travail, Licence Ouverte 2.0), adapté par Ramira.
// Règles vérifiées le 11/12/2026 (fiches F39588 et F13867). Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lieuDate } from './communs.js';
import { entreprise, salarie, EXPEDITEUR_ENTREPRISE, DESTINATAIRE_SALARIE } from './communs-employeur.js';

export default {
  slug: 'modele-promesse-d-embauche',
  titre: 'Promesse d’embauche',
  nomFichier: 'promesse-d-embauche',
  source: { type: 'cdtn', url: 'https://code.travail.gouv.fr/modeles-de-courriers/promesse-dembauche', verifie: '2026-12-11' },
  relu: '2026-12-11',
  regles: [
    { texte: 'Une promesse de contrat précise l’emploi, la rémunération et la date d’entrée. Le candidat n’a plus qu’à l’accepter : l’employeur ne peut plus la retirer pendant le délai laissé pour répondre.', lien: 'https://entreprendre.service-public.gouv.fr/vosdroits/F39588', libelle: 'Offre ou promesse de contrat (entreprendre.service-public.gouv.fr)' },
    { texte: 'Si l’employeur la retire après l’acceptation, le juge peut traiter ce retrait comme un licenciement sans cause réelle et sérieuse.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F13867', libelle: 'Retrait d’une promesse d’embauche' },
  ],
  etapes: [
    { titre: 'L’employeur', champs: entreprise({ siret: true }) },
    { titre: 'Le candidat', champs: salarie({ qui: 'candidat' }) },
    {
      titre: 'Le poste proposé',
      champs: [
        { id: 'poste', libelle: 'Intitulé du poste', aide: 'Le nom du poste, tel qu’il figurera au contrat.', exemple: 'Comptable' },
        { id: 'contrat', libelle: 'Type de contrat', type: 'choix', aide: 'Pour un CDD, indiquez sa durée.',
          options: [['cdi', 'CDI', 'contrat à durée indéterminée'], ['cdd', 'CDD', 'contrat à durée déterminée']] },
        { id: 'duree_cdd', libelle: 'Durée du CDD', si: 'contrat=cdd', aide: 'Par exemple « six mois ».', exemple: 'six mois' },
        { id: 'temps', libelle: 'Temps de travail', type: 'choix', aide: 'Pour un temps partiel, indiquez les heures.',
          options: [['plein', 'Temps plein', 'à temps plein'], ['partiel', 'Temps partiel', 'à temps partiel']] },
        { id: 'heures', libelle: 'Heures par semaine', si: 'temps=partiel', aide: 'Par exemple « 24 heures ».', exemple: '24 heures' },
        { id: 'lieu_travail', libelle: 'Lieu de travail', aide: 'L’adresse ou la ville de l’établissement.', exemple: 'Niort' },
        { id: 'debut', libelle: 'Date d’entrée', type: 'date', aide: 'Le premier jour de travail prévu.' },
        { id: 'salaire', libelle: 'Rémunération brute (en euros)', type: 'montant', aide: 'Le montant brut, avant cotisations.', exemple: '2 400,00' },
        { id: 'periode', libelle: 'Ce montant est', type: 'choix', aide: 'Mensuel ou annuel.',
          options: [['mois', 'Par mois', 'mensuels'], ['an', 'Par an', 'annuels']] },
        { id: 'variable', libelle: 'Part variable ou primes', facultatif: true, aide: 'Facultatif : prime d’objectifs, 13e mois…', exemple: 'un 13e mois versé en décembre' },
        { id: 'essai', libelle: 'Période d’essai', facultatif: true, aide: 'Facultatif. Elle doit être reprise dans le contrat.', exemple: 'deux mois' },
        { id: 'reponse', libelle: 'Date limite de réponse', type: 'date', aide: 'Sans réponse à cette date, la promesse tombe.' },
      ],
    },
    { titre: 'Lieu et date', champs: lieuDate() },
  ],
  document: [
    { zone: 'expediteur', texte: EXPEDITEUR_ENTREPRISE + '\n[[SIRET : {ent_siret}]]' },
    { zone: 'destinataire', texte: DESTINATAIRE_SALARIE },
    { zone: 'lieu-date', texte: 'À {lieu}, le {date_lettre}' },
    { zone: 'objet', texte: 'Promesse d’embauche' },
    { zone: 'p', texte: '{civilite},' },
    { zone: 'p', texte: 'À la suite de nos échanges, nous avons le plaisir de vous confirmer notre engagement à vous embaucher au poste de {poste}, par un {contrat}[[ d’une durée de {duree_cdd}]], {temps}[[ ({heures} par semaine)]].' },
    { zone: 'p', texte: 'Votre lieu de travail sera situé à {lieu_travail}. Votre entrée en fonction est fixée au {debut}.' },
    { zone: 'p', texte: 'Votre rémunération sera de {salaire} bruts {periode}[[, auxquels s’ajoute {variable}]].' },
    { zone: 'p', texte: 'Votre contrat prévoira une période d’essai de {essai}.' },
    { zone: 'p', texte: 'Cette promesse est valable jusqu’au {reponse}. Pour l’accepter, retournez-nous un exemplaire signé avant cette date, précédé de la mention « Lu et approuvé, bon pour accord ». Sans réponse de votre part à cette date, nous considérerons que vous la refusez.' },
    { zone: 'p', texte: 'Votre contrat de travail vous sera remis au plus tard le jour de votre arrivée.' },
    { zone: 'p', texte: 'Veuillez agréer, {civilite}, l’expression de nos salutations distinguées.' },
    { zone: 'signature', texte: '{ent_rep}\n{ent_fonction}' },
    { zone: 'p', texte: 'Accepté le …………………… par {sal_prenom} {sal_nom}\n« Lu et approuvé, bon pour accord » et signature :' },
  ],
};
