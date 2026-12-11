// Lettre du salarié qui réclame le paiement ou le repos de ses heures supplémentaires.
// Texte repris du modèle du Code du travail numérique (ministère du Travail, Licence Ouverte 2.0), adapté par Ramira.
// Règles vérifiées le 11/12/2026 sur la fiche F2391. Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { coordonnees, employeur, remise, lieuDate } from './communs.js';

export default {
  slug: 'modele-lettre-reclamation-heures-supplementaires',
  titre: 'Réclamation des heures supplémentaires',
  nomFichier: 'reclamation-heures-supplementaires',
  source: { type: 'cdtn', url: 'https://code.travail.gouv.fr/modeles-de-courriers/lettre-de-reclamation-des-heures-supplementaires', verifie: '2026-12-11' },
  relu: '2026-12-11',
  regles: [
    { texte: 'Sauf accord collectif, une heure supplémentaire est majorée de 25 % pour les 8 premières heures au-delà de 35 heures, puis de 50 %. Elle peut aussi être remplacée par un repos équivalent.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F2391', libelle: 'Heures supplémentaires (service-public.gouv.fr)' },
    { texte: 'Les salaires non payés se réclament dans les 3 ans. Gardez vos preuves : plannings, e-mails, relevés d’heures, badges.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F2308', libelle: 'Paiement du salaire (service-public.gouv.fr)' },
  ],
  etapes: [
    { titre: 'Vos coordonnées', champs: coordonnees() },
    { titre: 'Votre employeur', champs: employeur() },
    {
      titre: 'Vos heures',
      champs: [
        remise(),
        { id: 'nb_heures', libelle: 'Nombre d’heures supplémentaires', type: 'nombre', aide: 'Le total des heures faites au-delà de votre durée de travail.', exemple: '24' },
        { id: 'du', libelle: 'Période : du', type: 'date', aide: 'Le premier jour concerné.' },
        { id: 'au', libelle: 'Période : au', type: 'date', aide: 'Le dernier jour concerné.' },
        { id: 'situation', libelle: 'Ce qui manque', type: 'choix', aide: 'Choisissez ce que l’employeur n’a pas fait.',
          options: [
            ['paye', 'Ni payées ni récupérées', 'Ces heures ne m’ont pas été payées et je n’ai bénéficié d’aucun repos en contrepartie.'],
            ['partiel', 'En partie seulement', 'Ces heures ne m’ont été payées ou récupérées qu’en partie.'],
          ] },
        { id: 'montant', libelle: 'Montant que vous réclamez', type: 'montant', facultatif: true, aide: 'Avec les majorations. Laissez vide si vous ne l’avez pas calculé.' },
        { id: 'delai', libelle: 'Délai de réponse (en jours)', type: 'nombre', aide: 'En général 8 ou 15 jours.', exemple: '15' },
        { id: 'copie', libelle: 'Copie à l’inspection du travail', type: 'choix', aide: 'Facultatif. Cela montre que vous connaissez vos droits.',
          options: [['non', 'Non'], ['oui', 'Oui']] },
      ],
    },
    { titre: 'Lieu et date', champs: lieuDate() },
  ],
  document: [
    { zone: 'expediteur', texte: '{prenom} {nom}\n{adresse}\n{complement}\n{cp} {ville}\n{telephone}\n{email}' },
    { zone: 'destinataire', texte: '{societe}\n[[À l’attention de {dest_nom}]]\n{dest_fonction}\n{emp_adresse}\n{emp_complement}\n{emp_cp} {emp_ville}' },
    { zone: 'lieu-date', texte: 'À {lieu}, le {date_lettre}' },
    { zone: 'mention', texte: '{remise}' },
    { zone: 'objet', texte: 'Réclamation du paiement de mes heures supplémentaires' },
    { zone: 'p', texte: '{civilite},' },
    { zone: 'p', texte: 'Du {du} au {au}, j’ai effectué {nb_heures} heures supplémentaires à votre demande ou avec votre accord.' },
    { zone: 'p', texte: '{situation}' },
    { zone: 'p', texte: 'Conformément aux articles L3121-28 et suivants du Code du travail, ces heures doivent être payées avec les majorations prévues, ou compensées par un repos équivalent.' },
    { zone: 'p', texte: 'Je vous demande de me verser la somme due[[, soit {montant|euros}]], dans un délai de {delai} jours à compter de la réception de cette lettre.' },
    { zone: 'p', texte: 'À défaut, je me réserve le droit de saisir le conseil de prud’hommes.' },
    { zone: 'p', texte: 'Je vous prie d’agréer, {civilite}, l’expression de mes salutations distinguées.' },
    { zone: 'signature', texte: '{prenom} {nom}' },
    { zone: 'p', texte: 'Copie : inspection du travail', si: 'copie=oui' },
  ],
};
