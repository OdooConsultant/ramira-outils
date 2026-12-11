// Lettre du salarié qui demande que son salaire soit versé par virement sur son compte bancaire.
// Texte repris du modèle de service-public.gouv.fr (DILA, Licence Ouverte 2.0), adapté par Ramira.
// Règles vérifiées le 11/12/2026 sur la fiche F2308. Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { coordonnees, employeur, lieuDate } from './communs.js';

export default {
  slug: 'modele-demande-salaire-par-virement',
  titre: 'Demande de versement du salaire par virement',
  nomFichier: 'demande-salaire-par-virement',
  source: { type: 'dila', url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/R12472', verifie: '2026-12-11' },
  relu: '2026-12-11',
  regles: [
    { texte: 'Le salaire se verse par virement, par chèque ou en espèces. Les espèces ne sont possibles que pour un salaire inférieur à 1 500 €, à la demande du salarié.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F2308', libelle: 'Paiement du salaire (service-public.gouv.fr)' },
    { texte: 'Joignez un RIB à votre nom. Ne donnez jamais vos codes bancaires : un RIB suffit pour recevoir un virement.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F2308', libelle: 'Modes de paiement du salaire' },
  ],
  etapes: [
    { titre: 'Vos coordonnées', champs: coordonnees() },
    { titre: 'Votre employeur', champs: employeur() },
    {
      titre: 'Votre demande',
      champs: [
        { id: 'a_partir', libelle: 'À partir de la paie de', aide: 'Le mois souhaité pour le premier virement.', exemple: 'janvier 2027' },
        { id: 'banque', libelle: 'Nom de votre banque', facultatif: true, aide: 'Le RIB joint suffit. Ne recopiez pas votre IBAN ici.', exemple: 'Banque Populaire' },
      ],
    },
    { titre: 'Lieu et date', champs: lieuDate() },
  ],
  document: [
    { zone: 'expediteur', texte: '{prenom} {nom}\n{adresse}\n{complement}\n{cp} {ville}\n{telephone}\n{email}' },
    { zone: 'destinataire', texte: '{societe}\n[[À l’attention de {dest_nom}]]\n{dest_fonction}\n{emp_adresse}\n{emp_complement}\n{emp_cp} {emp_ville}' },
    { zone: 'lieu-date', texte: 'À {lieu}, le {date_lettre}' },
    { zone: 'objet', texte: 'Demande de versement de mon salaire par virement' },
    { zone: 'p', texte: '{civilite},' },
    { zone: 'p', texte: 'Je vous demande de bien vouloir me verser mon salaire par virement bancaire, à partir de la paie de {a_partir}.' },
    { zone: 'p', texte: 'Vous trouverez joint mon relevé d’identité bancaire (RIB)[[, établi par {banque}]].' },
    { zone: 'p', texte: 'Je vous remercie par avance.' },
    { zone: 'p', texte: 'Cordialement,' },
    { zone: 'signature', texte: '{prenom} {nom}' },
  ],
};
