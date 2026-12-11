// Reconnaissance de dette entre particuliers ou entre une entreprise et un client.
// Texte écrit par Ramira (le modèle INC cité par service-public.gouv.fr n'est pas sous Licence Ouverte : rien n'en est repris).
// Règle de l'article 1376 du Code civil : la somme doit être écrite à la main par le débiteur, en chiffres et en lettres.
// Vérifié le 11/12/2026. Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lieuDate } from './communs.js';

export default {
  slug: 'modele-reconnaissance-de-dette',
  titre: 'Reconnaissance de dette',
  nomFichier: 'reconnaissance-de-dette',
  source: { type: 'ramira' },
  relu: '2026-12-11',
  regles: [
    { texte: 'Le débiteur doit écrire lui-même, à la main, la somme en chiffres et en lettres, puis signer (article 1376 du Code civil). Le document garde une ligne pour cette mention.', lien: 'https://www.service-public.gouv.fr/particuliers/actualites/A17903', libelle: 'À quoi sert une reconnaissance de dette (service-public.gouv.fr)' },
    { texte: 'Un prêt de plus de 5 000 € entre particuliers se déclare aux impôts (formulaire 2062), en même temps que la déclaration de revenus.', lien: 'https://www.economie.gouv.fr/cedef/fiches-pratiques/comment-declarer-un-pret-familial', libelle: 'Déclarer un prêt familial (economie.gouv.fr)' },
  ],
  etapes: [
    {
      titre: 'La personne qui doit l’argent',
      champs: [
        { id: 'd_nom', libelle: 'Prénom et nom', aide: 'Le débiteur, qui signe ce document.', exemple: 'Lucas Bernard' },
        { id: 'd_naissance', libelle: 'Date de naissance', type: 'date', facultatif: true, aide: 'Évite toute confusion avec un homonyme.' },
        { id: 'd_adresse', libelle: 'Adresse complète', aide: 'Rue, code postal et commune.', exemple: '8 place du Marché, 79000 Niort' },
      ],
    },
    {
      titre: 'La personne qui a prêté',
      champs: [
        { id: 'c_nom', libelle: 'Prénom et nom, ou nom de l’entreprise', aide: 'Le créancier, à qui l’argent est dû.', exemple: 'Camille Martin' },
        { id: 'c_adresse', libelle: 'Adresse complète', aide: 'Rue, code postal et commune.', exemple: '12 rue des Lilas, 79000 Niort' },
      ],
    },
    {
      titre: 'La dette',
      champs: [
        { id: 'montant', libelle: 'Montant dû (en euros)', type: 'montant', aide: 'Le total restant dû. Il est aussi écrit en lettres.', exemple: '2 500' },
        { id: 'origine', libelle: 'D’où vient la dette', type: 'choix', aide: 'Choisissez ce qui décrit le mieux la situation.',
          options: [['pret', 'Un prêt d’argent', 'un prêt d’argent'], ['facture', 'Une facture non payée', 'une facture restée impayée'], ['autre', 'Autre', 'la cause décrite ci-dessous']] },
        { id: 'date_remise', libelle: 'Date du prêt ou de la facture', type: 'date', aide: 'Le jour où l’argent a été remis, ou la date de la facture.' },
        { id: 'details', libelle: 'Précisions', type: 'zone', facultatif: true, aide: 'Numéro de facture, mode de versement (virement, chèque)…', exemple: 'Virement du 3 mars sur mon compte' },
      ],
    },
    {
      titre: 'Le remboursement',
      champs: [
        { id: 'mode', libelle: 'Remboursement', type: 'choix', aide: 'En une fois à une date, ou par versements réguliers.',
          options: [['une_fois', 'En une fois'], ['echeances', 'Par mensualités']] },
        { id: 'date_limite', libelle: 'Au plus tard le', type: 'date', si: 'mode=une_fois', aide: 'La date limite du remboursement.' },
        { id: 'nb_mois', libelle: 'Nombre de mensualités', type: 'nombre', si: 'mode=echeances', aide: 'Par exemple 10.', exemple: '10' },
        { id: 'mensualite', libelle: 'Montant de chaque mensualité (en euros)', type: 'montant', si: 'mode=echeances', aide: 'Le total des mensualités doit égaler le montant dû.', exemple: '250' },
        { id: 'premiere', libelle: 'Première mensualité le', type: 'date', si: 'mode=echeances', aide: 'Les suivantes tombent le même jour, chaque mois.' },
        { id: 'interets', libelle: 'Intérêts', type: 'choix', aide: 'Sans mention, un prêt entre particuliers est sans intérêts.',
          options: [['non', 'Sans intérêts'], ['oui', 'Avec intérêts']] },
        { id: 'taux', libelle: 'Taux annuel (en %)', si: 'interets=oui', aide: 'Il ne doit pas dépasser le taux de l’usure publié par la Banque de France.', exemple: '2' },
      ],
    },
    { titre: 'Lieu et date', champs: lieuDate() },
  ],
  document: [
    { zone: 'titre', texte: 'Reconnaissance de dette' },
    { zone: 'p', texte: 'Je soussigné(e) {d_nom}[[, né(e) le {d_naissance}]], demeurant {d_adresse},' },
    { zone: 'p', texte: 'reconnais devoir à {c_nom}, demeurant {c_adresse}, la somme de {montant} ({montant|lettres}).' },
    { zone: 'p', texte: 'Cette somme correspond à {origine} du {date_remise}.[[ {details}]]' },
    { zone: 'p', si: 'mode=une_fois', texte: 'Je m’engage à rembourser cette somme en une seule fois, au plus tard le {date_limite}.' },
    { zone: 'p', si: 'mode=echeances', texte: 'Je m’engage à rembourser cette somme en {nb_mois} mensualités de {mensualite}, la première le {premiere}, puis le même jour de chaque mois suivant.' },
    { zone: 'p', si: 'interets=non', texte: 'Cette somme ne porte pas intérêt.' },
    { zone: 'p', si: 'interets=oui', texte: 'Cette somme porte intérêt au taux annuel de {taux} %, calculé sur le capital restant dû.' },
    { zone: 'p', texte: 'Mention écrite à la main par le débiteur, en chiffres et en lettres :\n« Bon pour la somme de ……………………………… euros (……………………………………………………………………………… euros). »' },
    { zone: 'lieu-date', texte: 'Fait à {lieu}, le {date_lettre}, en deux exemplaires' },
    { zone: 'signature', texte: 'Signature du débiteur\n{d_nom}' },
  ],
};
