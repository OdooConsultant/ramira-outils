// Lettre du salarié, victime ou témoin, qui signale à l'employeur des faits pouvant relever du harcèlement moral ou sexuel.
// Texte repris du modèle du Code du travail numérique (ministère du Travail, Licence Ouverte 2.0), adapté par Ramira.
// Règles vérifiées le 11/12/2026 (fiche F1043, fiche CDTN harcèlement moral). Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { coordonnees, employeur, remise, lieuDate } from './communs.js';

export default {
  slug: 'modele-lettre-signalement-harcelement',
  titre: 'Signalement de harcèlement au travail',
  nomFichier: 'signalement-harcelement',
  source: { type: 'cdtn', url: 'https://code.travail.gouv.fr/modeles-de-courriers/signalement-de-faits-pouvant-relever-du-harcelement-moral-ou-sexuel', verifie: '2026-12-11' },
  relu: '2026-12-11',
  regles: [
    { texte: 'L’employeur doit protéger la santé et la sécurité des salariés. Informé de faits de harcèlement, il doit agir sans attendre. Un salarié ne peut pas être sanctionné pour avoir témoigné de bonne foi.', lien: 'https://code.travail.gouv.fr/fiche-ministere-travail/le-harcelement-moral', libelle: 'Le harcèlement moral (code.travail.gouv.fr)' },
    { texte: 'Rassemblez des preuves : e-mails, SMS, attestations de témoins, certificat médical. Vous pouvez aussi alerter le CSE, le médecin du travail ou l’inspection du travail.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F1043', libelle: 'Harcèlement sexuel ou sexiste (service-public.gouv.fr)' },
  ],
  etapes: [
    { titre: 'Vos coordonnées', champs: coordonnees() },
    { titre: 'Votre employeur', champs: employeur() },
    {
      titre: 'Les faits',
      champs: [
        remise(),
        { id: 'role', libelle: 'Vous êtes', type: 'choix', aide: 'Victime ou témoin des faits.',
          options: [['victime', 'Victime', 'victime'], ['temoin', 'Témoin', 'témoin']] },
        { id: 'depuis', libelle: 'Depuis quand', aide: 'Une date, ou « plusieurs semaines », « plusieurs mois ».', exemple: 'le mois de septembre 2026' },
        { id: 'personnes', libelle: 'Personne(s) en cause', aide: 'Nom et fonction de la ou des personnes.', exemple: 'Monsieur Paul Lefort, chef d’équipe' },
        { id: 'faits', libelle: 'Description des faits', type: 'zone', aide: 'Dates, lieux, moyens (e-mails, SMS, réunions) et ce qui a été dit ou fait.', exemple: 'Lors des réunions d’équipe du 7, du 14 et du 21 octobre, des remarques humiliantes ont été faites devant les collègues. Des messages dénigrants ont aussi été envoyés par SMS.' },
        { id: 'consequences', libelle: 'Conséquences', type: 'zone', facultatif: true, aide: 'Sur le travail (prime, mise à l’écart) et sur la santé (arrêt, stress).', exemple: 'Un arrêt de travail de deux semaines a été prescrit en novembre.' },
        { id: 'copie', libelle: 'Copie à l’inspection du travail', type: 'choix', aide: 'Facultatif. L’inspection peut intervenir dans l’entreprise.', options: [['non', 'Non'], ['oui', 'Oui']] },
      ],
    },
    { titre: 'Lieu et date', champs: lieuDate() },
  ],
  document: [
    { zone: 'expediteur', texte: '{prenom} {nom}\n{adresse}\n{complement}\n{cp} {ville}\n{telephone}\n{email}' },
    { zone: 'destinataire', texte: '{societe}\n[[À l’attention de {dest_nom}]]\n{dest_fonction}\n{emp_adresse}\n{emp_complement}\n{emp_cp} {emp_ville}' },
    { zone: 'lieu-date', texte: 'À {lieu}, le {date_lettre}' },
    { zone: 'mention', texte: '{remise}' },
    { zone: 'objet', texte: 'Signalement de faits pouvant relever du harcèlement' },
    { zone: 'p', texte: '{civilite},' },
    { zone: 'p', texte: 'Je vous écris pour vous signaler des faits dont je suis {role}.' },
    { zone: 'p', texte: 'Depuis {depuis}, des difficultés se produisent avec {personnes}.' },
    { zone: 'p', texte: 'Voici les faits : {faits}' },
    { zone: 'p', texte: 'Ces faits ont les conséquences suivantes : {consequences}' },
    { zone: 'p', texte: 'Ces faits pourraient caractériser un harcèlement. Je vous demande de prendre sans tarder les mesures nécessaires pour y mettre fin, assurer la sécurité et protéger la santé physique et mentale des salariés, comme le prévoit l’article L4121-1 du Code du travail.' },
    { zone: 'p', texte: 'Je me réserve le droit de saisir le conseil de prud’hommes pour faire reconnaître le caractère illicite de cette situation et obtenir la réparation du préjudice subi.', si: 'role=victime' },
    { zone: 'p', texte: 'Une copie de cette lettre est adressée à l’inspection du travail, dont je sollicite l’intervention.', si: 'copie=oui' },
    { zone: 'p', texte: 'Je vous prie d’agréer, {civilite}, l’expression de mes salutations distinguées.' },
    { zone: 'signature', texte: '{prenom} {nom}' },
  ],
};
