// Lettre de congé du locataire (résiliation du bail d'habitation) : vide, meublé, zone tendue, bail mobilité.
// Texte écrit par Ramira à partir de la loi du 6 juillet 1989 et des fiches de service-public.gouv.fr.
// Règles vérifiées le 11/12/2026 sur les fiches F1168 et F34759. Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { coordonnees, CIVILITE, lieuDate } from './communs.js';

export default {
  slug: 'modele-lettre-resiliation-bail',
  titre: 'Lettre de résiliation de bail (congé du locataire)',
  nomFichier: 'lettre-resiliation-bail',
  source: { type: 'ramira', verifie: '2026-12-11' },
  relu: '2026-12-11',
  regles: [
    { texte: 'Préavis du locataire : 3 mois pour un logement vide, 1 mois pour un meublé ou un bail mobilité. Il est réduit à 1 mois en zone tendue et dans certains cas (premier emploi, mutation, perte d’emploi, RSA, AAH, raison de santé).', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F1168', libelle: 'Préavis du locataire (service-public.gouv.fr)' },
    { texte: 'Le congé s’envoie par lettre recommandée avec accusé de réception, par commissaire de justice ou en main propre contre émargement. Un simple e-mail ne suffit pas. Le préavis court à partir de la réception.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F1168', libelle: 'Formalités du congé' },
    { texte: 'Pour un bail mobilité, le préavis est d’un mois, quelle que soit la raison du départ.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F34759', libelle: 'Bail mobilité (service-public.gouv.fr)' },
  ],
  etapes: [
    { titre: 'Vos coordonnées', champs: [...coordonnees(), { id: 'colocataire', libelle: 'Autre locataire qui signe', facultatif: true, aide: 'Le conjoint ou le colocataire qui part avec vous.', exemple: 'Léa Martin' }] },
    {
      titre: 'Le propriétaire',
      champs: [
        { id: 'bailleur', libelle: 'Nom du propriétaire ou de l’agence', aide: 'Celui qui encaisse le loyer.', exemple: 'Agence du Marais' },
        { id: 'civilite', libelle: 'La lettre commence par', type: 'choix', options: CIVILITE, aide: 'Choisissez « Je ne sais pas » pour une agence.' },
        { id: 'bai_adresse', libelle: 'Adresse', aide: 'L’adresse indiquée dans le bail ou sur l’avis d’échéance.', exemple: '20 place de la Brèche' },
        { id: 'bai_cp', libelle: 'Code postal', aide: '5 chiffres.', exemple: '79000' },
        { id: 'bai_ville', libelle: 'Commune', aide: 'La ville de l’adresse.', exemple: 'Niort' },
      ],
    },
    {
      titre: 'Votre départ',
      champs: [
        { id: 'remise', libelle: 'Comment allez-vous la remettre ?', type: 'choix', aide: 'Le recommandé ou la remise contre signature prouvent la date de réception.',
          options: [['lrar', 'Recommandé avec accusé de réception', 'Lettre recommandée avec accusé de réception'], ['main', 'Remise en main propre', 'Lettre remise en main propre contre émargement ou récépissé']] },
        { id: 'logement', libelle: 'Adresse du logement loué', aide: 'Si c’est votre adresse actuelle, recopiez-la.', exemple: '12 rue des Lilas, 79000 Niort' },
        { id: 'debut_bail', libelle: 'Date de signature du bail', type: 'date', facultatif: true, aide: 'Elle figure en dernière page du bail.' },
        { id: 'cas', libelle: 'Votre situation', type: 'choix', aide: 'Elle fixe la durée du préavis.',
          options: [
            ['vide', 'Logement vide (3 mois)', 'Conformément à l’article 15 de la loi du 6 juillet 1989, mon préavis est de trois mois.'],
            ['meuble', 'Logement meublé (1 mois)', 'S’agissant d’un logement meublé, mon préavis est d’un mois (article 25-8 de la loi du 6 juillet 1989).'],
            ['mobilite', 'Bail mobilité (1 mois)', 'S’agissant d’un bail mobilité, mon préavis est d’un mois (article 25-15 de la loi du 6 juillet 1989).'],
            ['zone', 'Vide en zone tendue (1 mois)', 'Le logement est situé en zone tendue. Mon préavis est donc réduit à un mois (article 15 de la loi du 6 juillet 1989).'],
            ['reduit', 'Vide, cas de préavis réduit (1 mois)', 'Je bénéficie d’un préavis réduit à un mois (article 15 de la loi du 6 juillet 1989).'],
          ] },
        { id: 'justif', libelle: 'Raison du préavis réduit', si: 'cas=reduit', aide: 'Mutation, perte d’emploi, premier emploi, RSA, AAH, santé… Joignez la preuve.', exemple: 'mutation professionnelle' },
        { id: 'date_depart', libelle: 'Date de départ envisagée', type: 'date', facultatif: true, aide: 'Pour fixer l’état des lieux et la remise des clés.' },
      ],
    },
    { titre: 'Lieu et date', champs: lieuDate() },
  ],
  document: [
    { zone: 'expediteur', texte: '{prenom} {nom}\n{colocataire}\n{adresse}\n{complement}\n{cp} {ville}\n{telephone}\n{email}' },
    { zone: 'destinataire', texte: '{bailleur}\n{bai_adresse}\n{bai_cp} {bai_ville}' },
    { zone: 'lieu-date', texte: 'À {lieu}, le {date_lettre}' },
    { zone: 'mention', texte: '{remise}' },
    { zone: 'objet', texte: 'Congé du logement loué au {logement}' },
    { zone: 'p', texte: '{civilite},' },
    { zone: 'p', texte: 'Je vous informe de ma décision de quitter le logement que je loue au {logement}[[, selon le bail signé le {debut_bail}]]. Cette lettre vaut congé.' },
    { zone: 'p', texte: '{cas}' },
    { zone: 'p', texte: 'Ce préavis est justifié par : {justif}. Le justificatif est joint à cette lettre.', si: 'cas=reduit' },
    { zone: 'p', texte: 'Le préavis court à compter de la réception de cette lettre.' },
    { zone: 'p', texte: '[[Je prévois de libérer le logement le {date_depart}. ]]Je vous propose de convenir ensemble d’une date pour l’état des lieux de sortie et la remise des clés.' },
    { zone: 'p', texte: 'Je vous remercie de me restituer le dépôt de garantie dans les délais légaux, à l’adresse que je vous communiquerai.' },
    { zone: 'p', texte: 'Je vous prie d’agréer, {civilite}, l’expression de mes salutations distinguées.' },
    { zone: 'signature', texte: '{prenom} {nom}\n{colocataire}' },
  ],
};
