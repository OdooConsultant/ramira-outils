// Lettre de l'ancien salarié qui réclame ses documents de fin de contrat (certificat, solde, attestation France Travail).
// Texte repris du modèle du Code du travail numérique (ministère du Travail, Licence Ouverte 2.0), adapté par Ramira.
// Règles vérifiées le 11/12/2026 sur la fiche F21789. Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { coordonnees, employeur, remise, lieuDate } from './communs.js';

export default {
  slug: 'modele-lettre-reclamation-documents-fin-de-contrat',
  titre: 'Réclamation des documents de fin de contrat',
  nomFichier: 'reclamation-documents-fin-de-contrat',
  source: { type: 'cdtn', url: 'https://code.travail.gouv.fr/modeles-de-courriers/lettre-de-reclamation-des-documents-de-fin-de-contrat', verifie: '2026-12-11' },
  relu: '2026-12-11',
  regles: [
    { texte: 'À la fin du contrat, l’employeur remet le certificat de travail, l’attestation France Travail et le reçu pour solde de tout compte. Ces documents sont « quérables » : ils sont tenus à votre disposition.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F21789', libelle: 'Documents de fin de contrat (service-public.gouv.fr)' },
    { texte: 'Sans attestation, vous ne pouvez pas vous inscrire sereinement à France Travail. En cas de refus, le conseil de prud’hommes peut ordonner leur remise en référé.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F21789', libelle: 'Si l’employeur ne les remet pas' },
  ],
  etapes: [
    { titre: 'Vos coordonnées', champs: coordonnees() },
    { titre: 'Votre ancien employeur', champs: employeur({ societe: 'Nom de l’ancien employeur' }) },
    {
      titre: 'Les documents',
      champs: [
        remise(),
        { id: 'fin_contrat', libelle: 'Date de fin du contrat', type: 'date', aide: 'Le dernier jour du préavis ou du contrat.' },
        { id: 'passage', libelle: 'Date où vous êtes passé les chercher', type: 'date', facultatif: true, aide: 'Laissez vide si vous n’y êtes pas allé.' },
        { id: 'docs', libelle: 'Documents manquants', type: 'choix', aide: 'Tous, ou seulement certains.',
          options: [
            ['tous', 'Tous', 'mon certificat de travail, mon attestation France Travail et mon reçu pour solde de tout compte'],
            ['certif', 'Certificat de travail', 'mon certificat de travail'],
            ['attest', 'Attestation France Travail', 'mon attestation France Travail'],
            ['solde', 'Solde de tout compte', 'mon reçu pour solde de tout compte'],
          ] },
        { id: 'envoi', libelle: 'Comment les recevoir', type: 'choix', aide: 'Vous pouvez demander l’envoi à votre adresse.',
          options: [['poste', 'Par courrier à mon adresse', 'de me les envoyer par courrier à l’adresse indiquée en haut de cette lettre'], ['dispo', 'Je passe les chercher', 'de me prévenir de la date à laquelle je peux venir les chercher']] },
      ],
    },
    { titre: 'Lieu et date', champs: lieuDate() },
  ],
  document: [
    { zone: 'expediteur', texte: '{prenom} {nom}\n{adresse}\n{complement}\n{cp} {ville}\n{telephone}\n{email}' },
    { zone: 'destinataire', texte: '{societe}\n[[À l’attention de {dest_nom}]]\n{dest_fonction}\n{emp_adresse}\n{emp_complement}\n{emp_cp} {emp_ville}' },
    { zone: 'lieu-date', texte: 'À {lieu}, le {date_lettre}' },
    { zone: 'mention', texte: '{remise}' },
    { zone: 'objet', texte: 'Réclamation de mes documents de fin de contrat' },
    { zone: 'p', texte: '{civilite},' },
    { zone: 'p', texte: 'Mon contrat de travail a pris fin le {fin_contrat}.' },
    { zone: 'p', texte: 'Lors de mon passage dans vos locaux le {passage}, les documents de fin de contrat ne m’ont pas été remis.' },
    { zone: 'p', texte: 'À ce jour, je n’ai toujours pas reçu {docs}.' },
    { zone: 'p', texte: 'Ces documents sont obligatoires (articles L1234-19, L1234-20 et R1234-9 du Code du travail). Ils me sont nécessaires pour faire valoir mes droits.' },
    { zone: 'p', texte: 'Je vous demande {envoi}, dans les meilleurs délais.' },
    { zone: 'p', texte: 'Je vous prie d’agréer, {civilite}, mes salutations distinguées.' },
    { zone: 'signature', texte: '{prenom} {nom}' },
  ],
};
