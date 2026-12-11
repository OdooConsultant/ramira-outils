// Lettre à sa banque pour arrêter un prélèvement automatique.
// Texte repris du modèle de service-public.gouv.fr (DILA, Licence Ouverte 2.0), adapté par Ramira.
// Règles vérifiées le 11/12/2026 (fiche F20752). Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { coordonnees, remise, lieuDate } from './communs.js';
import { societeExpediteur, destinataire, EXPEDITEUR, DESTINATAIRE, SIGNATURE } from './communs-courrier.js';

export default {
  slug: 'modele-lettre-arret-prelevement',
  titre: 'Lettre d’arrêt de prélèvement',
  nomFichier: 'arret-prelevement',
  source: { type: 'dila', url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/R14623', verifie: '2026-12-11' },
  relu: '2026-12-11',
  regles: [
    { texte: 'Pour bloquer un prélèvement à venir, prévenez votre banque au plus tard la veille (jour ouvrable) de la date de débit. Pour y mettre fin pour toujours, révoquez aussi le mandat auprès du créancier, de préférence en recommandé.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F20752', libelle: 'Prélèvement bancaire (service-public.gouv.fr)' },
    { texte: 'Un prélèvement autorisé peut être contesté dans les 8 semaines après le débit ; un prélèvement non autorisé dans les 13 mois.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F20752', libelle: 'Délais de contestation' },
  ],
  etapes: [
    { titre: 'Vous', champs: [...societeExpediteur(), ...coordonnees(), { id: 'compte', libelle: 'Numéro de compte (IBAN)', aide: 'Le compte prélevé, sur votre RIB.', exemple: 'FR76 1234 5678 9012 3456 7890 123' }] },
    { titre: 'Votre banque', champs: destinataire({ libelle: 'Nom de votre banque', aide: 'Avec l’agence qui tient votre compte.', exemple: 'Banque Exemple, agence de Niort' }) },
    {
      titre: 'Le prélèvement',
      champs: [
        remise(),
        { id: 'creancier', libelle: 'Nom du créancier', aide: 'L’entreprise qui prélève, comme sur votre relevé.', exemple: 'Abonnement Plus SAS' },
        { id: 'ics', libelle: 'Référence du mandat (RUM) ou identifiant créancier (ICS)', facultatif: true, aide: 'Sur votre relevé, à côté du prélèvement.', exemple: 'RUM 2025-000123' },
        { id: 'frequence', libelle: 'Fréquence', type: 'choix', aide: 'Celle du prélèvement.',
          options: [['mois', 'Chaque mois', 'chaque mois'], ['trimestre', 'Chaque trimestre', 'chaque trimestre'], ['an', 'Chaque année', 'chaque année'], ['autre', 'Irrégulière', 'de façon irrégulière']] },
        { id: 'montant', libelle: 'Montant habituel (en euros)', type: 'montant', facultatif: true, aide: 'Facultatif : si le montant est fixe.', exemple: '29,90' },
        { id: 'a_partir', libelle: 'À partir du', type: 'date', aide: 'Le premier prélèvement à bloquer.' },
      ],
    },
    { titre: 'Lieu et date', champs: lieuDate() },
  ],
  document: [
    { zone: 'expediteur', texte: EXPEDITEUR },
    { zone: 'destinataire', texte: DESTINATAIRE },
    { zone: 'lieu-date', texte: 'À {lieu}, le {date_lettre}' },
    { zone: 'mention', texte: '{remise}' },
    { zone: 'objet', texte: 'Arrêt d’un prélèvement automatique – compte n° {compte}' },
    { zone: 'p', texte: '{civilite},' },
    { zone: 'p', texte: 'La société {creancier}[[ ({ics})]] prélève {frequence} sur mon compte n° {compte}[[ la somme de {montant}]].' },
    { zone: 'p', texte: 'Je vous demande de ne plus exécuter ce prélèvement à compter du {a_partir}, ni aucun des prélèvements suivants de ce créancier.' },
    { zone: 'p', texte: 'J’informe le créancier de cette décision par un courrier séparé.' },
    { zone: 'p', texte: 'Je vous remercie par avance et vous prie d’agréer, {civilite}, l’expression de ma considération distinguée.' },
    { zone: 'signature', texte: SIGNATURE },
  ],
};
