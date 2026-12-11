// Lettre du salarié qui demande un congé de solidarité familiale pour assister un proche en fin de vie.
// Texte repris du modèle de service-public.gouv.fr (DILA, Licence Ouverte 2.0), adapté par Ramira.
// Règles vérifiées le 11/12/2026 sur la fiche F1767. Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { coordonnees, employeur, remise, lieuDate } from './communs.js';

export default {
  slug: 'modele-demande-conge-solidarite-familiale',
  titre: 'Demande de congé de solidarité familiale',
  nomFichier: 'demande-conge-solidarite-familiale',
  source: { type: 'dila', url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/R33696', verifie: '2026-12-11' },
  relu: '2026-12-11',
  regles: [
    { texte: 'Le congé est ouvert sans condition d’ancienneté. Prévenez l’employeur au moins 15 jours avant, ou sans délai en cas d’urgence attestée par le médecin.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F1767', libelle: 'Congé de solidarité familiale (service-public.gouv.fr)' },
    { texte: 'Sauf accord collectif, il dure 3 mois au plus, renouvelable une fois. Il peut être fractionné ou pris à temps partiel avec l’accord de l’employeur.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F1767', libelle: 'Durée et forme du congé' },
  ],
  etapes: [
    { titre: 'Vos coordonnées', champs: coordonnees() },
    { titre: 'Votre employeur', champs: employeur() },
    {
      titre: 'Votre congé',
      champs: [
        remise(),
        { id: 'proche', libelle: 'La personne accompagnée', aide: 'Son lien avec vous : parent, enfant, conjoint, personne qui vit chez vous…', exemple: 'mon père' },
        { id: 'debut', libelle: 'Date de début', type: 'date', aide: '15 jours après l’envoi, ou plus tôt en cas d’urgence.' },
        { id: 'urgence', libelle: 'Urgence médicale', type: 'choix', aide: 'Si le médecin atteste l’urgence, le congé commence dès réception.',
          options: [['non', 'Non'], ['oui', 'Oui']] },
        { id: 'forme', libelle: 'Forme du congé', type: 'choix', aide: 'Fractionné ou temps partiel : avec l’accord de l’employeur.',
          options: [
            ['continu', 'En continu', 'de manière continue'],
            ['fractionne', 'Fractionné', 'de manière fractionnée'],
            ['partiel', 'À temps partiel', 'sous la forme d’une activité à temps partiel'],
          ] },
        { id: 'retour', libelle: 'Date prévue de retour', type: 'date', facultatif: true, aide: 'Une estimation. Vous pourrez la modifier.' },
      ],
    },
    { titre: 'Lieu et date', champs: lieuDate() },
  ],
  document: [
    { zone: 'expediteur', texte: '{prenom} {nom}\n{adresse}\n{complement}\n{cp} {ville}\n{telephone}\n{email}' },
    { zone: 'destinataire', texte: '{societe}\n[[À l’attention de {dest_nom}]]\n{dest_fonction}\n{emp_adresse}\n{emp_complement}\n{emp_cp} {emp_ville}' },
    { zone: 'lieu-date', texte: 'À {lieu}, le {date_lettre}' },
    { zone: 'mention', texte: '{remise}' },
    { zone: 'objet', texte: 'Demande de congé de solidarité familiale' },
    { zone: 'p', texte: '{civilite},' },
    { zone: 'p', texte: 'Conformément aux articles L3142-6 à L3142-13 du Code du travail, je vous informe de mon souhait de bénéficier d’un congé de solidarité familiale pour assister {proche}, qui souffre d’une pathologie mettant en jeu le pronostic vital ou se trouve en phase avancée ou terminale d’une affection grave et incurable.' },
    { zone: 'p', texte: 'Je prendrai ce congé à compter du {debut}, {forme}.' },
    { zone: 'p', texte: 'Le médecin atteste l’urgence de la situation. Je vous demande donc que le congé débute dès la réception de cette lettre.', si: 'urgence=oui' },
    { zone: 'p', texte: 'Mon retour dans l’entreprise est prévu le {retour}.' },
    { zone: 'p', texte: 'Vous trouverez joint le certificat médical établi par le médecin traitant de la personne que j’assiste.' },
    { zone: 'p', texte: 'Je vous prie d’agréer, {civilite}, l’expression de mes salutations distinguées.' },
    { zone: 'signature', texte: '{prenom} {nom}' },
  ],
};
