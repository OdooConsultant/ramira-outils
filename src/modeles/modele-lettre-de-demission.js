// Lettre de démission d'un salarié en CDI (secteur privé).
// Texte repris du modèle de service-public.gouv.fr (DILA, Licence Ouverte 2.0), adapté par Ramira : préavis effectué ou dispense demandée.
// Règles vérifiées le 11/12/2026 sur la fiche F2883. Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { coordonnees, employeur, remise, lieuDate } from './communs.js';

export default {
  slug: 'modele-lettre-de-demission',
  titre: 'Lettre de démission',
  nomFichier: 'lettre-de-demission',
  source: { type: 'dila', url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/R32161', verifie: '2026-12-11' },
  relu: '2026-12-11',
  regles: [
    { texte: 'Aucune forme n’est imposée, mais une lettre datée prouve la date de votre démission. Le préavis commence le jour où l’employeur la reçoit.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F2883', libelle: 'Démission d’un salarié (service-public.gouv.fr)' },
    { texte: 'La durée du préavis est fixée par la convention collective, le contrat de travail ou un usage. L’employeur peut accepter de vous en dispenser.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F2883', libelle: 'Durée du préavis' },
  ],
  etapes: [
    { titre: 'Vos coordonnées', champs: coordonnees() },
    { titre: 'Votre employeur', champs: employeur() },
    {
      titre: 'Votre démission',
      champs: [
        remise(),
        { id: 'poste', libelle: 'Votre poste', aide: 'L’intitulé écrit sur votre contrat ou vos fiches de paie.', exemple: 'Assistante commerciale' },
        { id: 'debut', libelle: 'Date d’entrée dans l’entreprise', type: 'date', aide: 'Le premier jour de votre contrat.' },
        { id: 'preavis_source', libelle: 'Votre préavis est fixé par', type: 'choix', aide: 'Regardez d’abord votre convention collective, puis votre contrat.',
          options: [['convention', 'La convention collective', 'la convention collective applicable'], ['contrat', 'Mon contrat de travail', 'mon contrat de travail'], ['accord', 'Un accord d’entreprise', 'l’accord d’entreprise']] },
        { id: 'preavis_duree', libelle: 'Durée du préavis', aide: 'Écrivez la durée en toutes lettres, par exemple « deux mois ».', exemple: 'un mois' },
        { id: 'preavis_choix', libelle: 'Pour le préavis, vous souhaitez', type: 'choix', aide: 'La dispense n’est possible qu’avec l’accord de l’employeur.',
          options: [['effectuer', 'L’effectuer'], ['dispense', 'Demander à en être dispensé']] },
        { id: 'dernier_jour', libelle: 'Dernier jour de travail prévu', type: 'date', facultatif: true, si: 'preavis_choix=effectuer', aide: 'Date de réception de la lettre plus la durée du préavis. Laissez vide si vous ne la connaissez pas.' },
      ],
    },
    { titre: 'Lieu et date', champs: lieuDate() },
  ],
  document: [
    { zone: 'expediteur', texte: '{prenom} {nom}\n{adresse}\n{complement}\n{cp} {ville}\n{telephone}\n{email}' },
    { zone: 'destinataire', texte: '{societe}\n[[À l’attention de {dest_nom}]]\n{dest_fonction}\n{emp_adresse}\n{emp_complement}\n{emp_cp} {emp_ville}' },
    { zone: 'lieu-date', texte: 'À {lieu}, le {date_lettre}' },
    { zone: 'mention', texte: '{remise}' },
    { zone: 'objet', texte: 'Démission' },
    { zone: 'p', texte: '{civilite},' },
    { zone: 'p', texte: 'Je vous informe par cette lettre de ma décision de démissionner de mon poste de {poste}, que j’occupe depuis le {debut} au sein de {societe}.' },
    { zone: 'p', texte: 'J’ai bien noté que {preavis_source} prévoit un préavis d’une durée de {preavis_duree}.' },
    { zone: 'p', si: 'preavis_choix=effectuer', texte: 'J’effectuerai ce préavis, qui commence à la réception de cette lettre.[[ Mon dernier jour de travail sera le {dernier_jour}.]]' },
    { zone: 'p', si: 'preavis_choix=dispense', texte: 'Je vous demande de bien vouloir me dispenser d’effectuer ce préavis. Je vous remercie de me confirmer par écrit votre accord sur cette dispense et sur la date de fin de mon contrat.' },
    { zone: 'p', texte: 'Lors de mon dernier jour de travail, je vous demande de me remettre mon reçu pour solde de tout compte, mon certificat de travail et mon attestation France Travail.' },
    { zone: 'p', texte: 'Je vous prie d’agréer, {civilite}, l’expression de mes salutations distinguées.' },
    { zone: 'signature', texte: '{prenom} {nom}' },
  ],
};
