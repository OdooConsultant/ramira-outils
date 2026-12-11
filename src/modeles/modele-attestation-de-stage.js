// Attestation de stage remise par l'organisme d'accueil à la fin du stage.
// Texte repris du modèle de service-public.gouv.fr (DILA, Licence Ouverte 2.0), adapté par Ramira.
// Règles vérifiées le 11/12/2026 (fiche F16734). Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lieuDate } from './communs.js';
import { entreprise, salarie } from './communs-employeur.js';

export default {
  slug: 'modele-attestation-de-stage',
  titre: 'Attestation de stage',
  nomFichier: 'attestation-de-stage',
  source: { type: 'dila', url: 'https://www.service-public.gouv.fr/simulateur/calcul/Attestation_De_Stage', verifie: '2026-12-11' },
  relu: '2026-12-11',
  regles: [
    { texte: 'À la fin du stage, l’organisme d’accueil remet une attestation au stagiaire. Elle indique la durée effective du stage et le montant total de la gratification versée.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F16734', libelle: 'Stage d’un étudiant (service-public.gouv.fr)' },
    { texte: 'Pour la durée, 7 heures de présence comptent pour 1 jour et 22 jours pour 1 mois. Cette attestation permet de faire valider, sous conditions, jusqu’à 2 trimestres de retraite pour un stage gratifié.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F16734', libelle: 'Durée et retraite' },
  ],
  etapes: [
    { titre: 'L’organisme d’accueil', champs: entreprise({ siret: true }) },
    {
      titre: 'Le stagiaire',
      champs: [
        ...salarie({ qui: 'stagiaire' }),
        { id: 'sal_naissance', libelle: 'Date de naissance', type: 'date', aide: 'Comme sur la convention de stage.' },
      ],
    },
    {
      titre: 'Le stage',
      champs: [
        { id: 'formation', libelle: 'Formation suivie', aide: 'Le diplôme ou le cursus.', exemple: 'BTS Comptabilité et gestion, 2e année' },
        { id: 'etablissement', libelle: 'Établissement d’enseignement', aide: 'L’école ou l’université qui a signé la convention.', exemple: 'Lycée Jean Macé, Niort' },
        { id: 'debut', libelle: 'Début du stage', type: 'date', aide: 'Premier jour dans l’organisme.' },
        { id: 'fin', libelle: 'Fin du stage', type: 'date', aide: 'Dernier jour dans l’organisme.' },
        { id: 'duree', libelle: 'Durée effective totale', aide: 'En mois et jours. 7 heures = 1 jour, 22 jours = 1 mois.', exemple: '2 mois et 10 jours' },
        { id: 'gratification', libelle: 'Montant total de la gratification (en euros)', type: 'montant', facultatif: true, aide: 'Laissez vide si le stage n’a pas été gratifié.', exemple: '1 520,00' },
        { id: 'missions', libelle: 'Missions confiées', type: 'zone', facultatif: true, aide: 'Facultatif : une ou deux phrases.', exemple: 'Saisie comptable, rapprochements bancaires et préparation des déclarations de TVA.' },
      ],
    },
    { titre: 'Lieu et date', champs: lieuDate() },
  ],
  document: [
    { zone: 'expediteur', texte: '{ent_nom}\n{ent_adresse}\n{ent_complement}\n{ent_cp} {ent_ville}\n[[SIRET : {ent_siret}]]' },
    { zone: 'titre', texte: 'Attestation de stage' },
    { zone: 'p', texte: 'Je soussigné(e) {ent_rep}, {ent_fonction} de {ent_nom}, atteste que {civilite} {sal_prenom} {sal_nom}, {civilite=madame ? née | né} le {sal_naissance}, demeurant {sal_adresse}[[, {sal_complement}]], {sal_cp} {sal_ville},' },
    { zone: 'p', texte: '{civilite=madame ? étudiante | étudiant} en {formation} ({etablissement}), a effectué un stage dans notre organisme du {debut} au {fin}.' },
    { zone: 'p', texte: 'La durée effective totale du stage est de {duree}.' },
    { zone: 'p', texte: 'Missions confiées : {missions}' },
    { zone: 'p', texte: '{gratification ? Le montant total de la gratification versée au stagiaire s’élève à | Ce stage n’a pas donné lieu au versement d’une gratification}[[ {gratification} ({gratification|lettres})]].' },
    { zone: 'p', si: 'gratification', texte: 'L’attestation de stage permet au stagiaire de demander la prise en compte de ce stage pour sa retraite, dans les conditions de l’article L. 351-17 du Code de la sécurité sociale. La demande est faite dans les deux ans qui suivent la fin du stage.' },
    { zone: 'lieu-date', texte: 'Fait à {lieu}, le {date_lettre}' },
    { zone: 'signature', texte: '{ent_rep}\n{ent_fonction}\nCachet de l’organisme' },
  ],
};
