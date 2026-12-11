// Reçu pour solde de tout compte : les sommes versées au salarié à la fin du contrat.
// Texte repris du modèle de service-public.gouv.fr (DILA, Licence Ouverte 2.0), adapté par Ramira (jusqu'à 6 lignes).
// Règle des 6 mois vérifiée le 11/12/2026 sur la fiche F86. Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lieuDate } from './communs.js';
import { entreprise, salarie, EXPEDITEUR_ENTREPRISE, DESTINATAIRE_SALARIE } from './communs-employeur.js';

const EXEMPLES = ['Salaire du dernier mois', 'Indemnité compensatrice de congés payés', 'Indemnité de licenciement', 'Indemnité de fin de contrat (CDD)', 'Indemnité compensatrice de préavis', 'Prime de fin d’année au prorata'];
const ligne = (n) => [
  { id: `nature${n}`, libelle: `Somme n° ${n} : nature`, facultatif: n > 1, aide: n === 1 ? 'Salaire, indemnité de congés payés, indemnité de licenciement…' : 'Laissez vide si rien d’autre n’est versé.', exemple: EXEMPLES[n - 1] },
  { id: `montant${n}`, libelle: `Somme n° ${n} : montant net (en euros)`, type: 'montant', si: n > 1 ? `nature${n}` : '', aide: 'Le montant net, comme sur le dernier bulletin.', exemple: ['1 850,00', '920,40', '2 300,00', '640,00', '1 850,00', '150,00'][n - 1] },
];

export default {
  slug: 'modele-solde-de-tout-compte',
  titre: 'Reçu pour solde de tout compte',
  nomFichier: 'solde-de-tout-compte',
  source: { type: 'dila', url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/R58643', verifie: '2026-12-11' },
  relu: '2026-12-11',
  regles: [
    { texte: 'Le reçu fait l’inventaire des sommes versées au salarié à la fin du contrat. Il est établi en deux exemplaires, dont un est remis au salarié.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F86', libelle: 'Solde de tout compte (service-public.gouv.fr)' },
    { texte: 'Une fois signé, le salarié peut le contester pendant 6 mois pour les sommes qui y figurent. Sans signature, le délai pour réclamer est plus long.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F86', libelle: 'Délai de contestation' },
  ],
  etapes: [
    { titre: 'L’employeur', champs: entreprise() },
    { titre: 'Le salarié', champs: salarie() },
    {
      titre: 'Les sommes versées',
      champs: [
        ...[1, 2, 3, 4, 5, 6].flatMap(ligne),
        { id: 'total', libelle: 'Total net versé (en euros)', type: 'montant', aide: 'Additionnez les montants ci-dessus. Il est aussi écrit en lettres.', exemple: '7 710,40' },
        { id: 'paiement', libelle: 'Mode de paiement', type: 'choix', facultatif: true, aide: 'Facultatif.',
          options: [['virement', 'Virement', 'par virement'], ['cheque', 'Chèque', 'par chèque']] },
      ],
    },
    { titre: 'Lieu et date', champs: lieuDate() },
  ],
  document: [
    { zone: 'expediteur', texte: EXPEDITEUR_ENTREPRISE },
    { zone: 'destinataire', texte: DESTINATAIRE_SALARIE },
    { zone: 'objet', texte: 'Reçu pour solde de tout compte' },
    { zone: 'p', texte: '{civilite},' },
    { zone: 'p', texte: 'À l’occasion de la fin de votre contrat de travail, les sommes suivantes vous sont versées[[ {paiement}]] :' },
    { zone: 'p', texte: '– {nature1} : {montant1}\n[[– {nature2} : {montant2}]]\n[[– {nature3} : {montant3}]]\n[[– {nature4} : {montant4}]]\n[[– {nature5} : {montant5}]]\n[[– {nature6} : {montant6}]]' },
    { zone: 'p', texte: 'Soit un total net de {total} ({total|lettres}).' },
    { zone: 'lieu-date', texte: 'Fait à {lieu}, le {date_lettre}, en deux exemplaires' },
    { zone: 'signature', texte: 'Pour l’employeur\n{ent_rep}, {ent_fonction}' },
    { zone: 'p', texte: 'Je {civilite=madame ? soussignée | soussigné} {sal_prenom} {sal_nom} reconnais avoir reçu de mon employeur, pour solde de tout compte, les sommes indiquées ci-dessus. Je peux dénoncer ce reçu, pour les sommes qui y figurent, dans les six mois qui suivent sa signature.' },
    { zone: 'p', texte: 'Le présent reçu est établi en deux exemplaires. Un exemplaire est remis au salarié.' },
    { zone: 'signature', texte: 'Fait à ……………………, le ……………………\nSignature du salarié\n{sal_prenom} {sal_nom}' },
  ],
};
