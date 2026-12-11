// Bon pour accord : le client accepte un devis par écrit.
// Texte écrit par Ramira à partir des règles publiées sur service-public.gouv.fr (fiche F31144).
// Vérifié le 11/12/2026. Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { coordonnees, lieuDate } from './communs.js';
import { societeExpediteur } from './communs-courrier.js';

export default {
  slug: 'modele-bon-pour-accord-devis',
  titre: 'Bon pour accord sur devis',
  nomFichier: 'bon-pour-accord-devis',
  source: { type: 'ramira', url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F31144', verifie: '2026-12-11' },
  relu: '2026-12-11',
  regles: [
    { texte: 'Un devis signé par le client, avec la mention « Bon pour accord », engage les deux parties : le prix et les travaux ne peuvent plus changer sans un nouvel accord.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F31144', libelle: 'Devis (service-public.gouv.fr)' },
    { texte: 'Le devis est obligatoire pour certaines activités, comme les travaux de dépannage et d’entretien dans le logement au-delà de 150 € TTC. Il est gratuit, sauf si le professionnel l’annonce avant.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F31144', libelle: 'Devis obligatoire : activités concernées' },
  ],
  etapes: [
    { titre: 'Le client', champs: [...societeExpediteur({ exemple: 'SCI Les Tilleuls' }), ...coordonnees({ contact: false })] },
    {
      titre: 'Le professionnel',
      champs: [
        { id: 'pro', libelle: 'Nom du professionnel', aide: 'Comme sur le devis.', exemple: 'Menuiserie Bernard' },
        { id: 'pro_adresse', libelle: 'Son adresse complète', facultatif: true, aide: 'Facultatif : rue, code postal et commune.', exemple: '3 rue du Port, 79000 Niort' },
      ],
    },
    {
      titre: 'Le devis',
      champs: [
        { id: 'devis', libelle: 'Numéro du devis', aide: 'Écrit en haut du devis.', exemple: 'D-2026-045' },
        { id: 'date_devis', libelle: 'Date du devis', type: 'date', aide: 'La date d’émission.' },
        { id: 'objet', libelle: 'Travaux ou prestation', aide: 'Résumé en quelques mots.', exemple: 'remplacement de trois fenêtres en PVC' },
        { id: 'montant_ht', libelle: 'Montant HT (en euros)', type: 'montant', facultatif: true, aide: 'Facultatif pour un particulier.', exemple: '3 500,00' },
        { id: 'montant', libelle: 'Montant TTC (en euros)', type: 'montant', aide: 'Le total à payer.', exemple: '3 692,50' },
        { id: 'acompte', libelle: 'Acompte versé à la signature (en euros)', type: 'montant', facultatif: true, aide: 'Facultatif : s’il est prévu au devis.', exemple: '1 100,00' },
        { id: 'debut', libelle: 'Date de début souhaitée', type: 'date', facultatif: true, aide: 'Facultatif.' },
        { id: 'reserves', libelle: 'Précisions ou réserves', type: 'zone', facultatif: true, aide: 'Facultatif : accès au chantier, couleur choisie…', exemple: 'Fenêtres en blanc, pose un jour de semaine.' },
      ],
    },
    { titre: 'Lieu et date', champs: lieuDate() },
  ],
  document: [
    { zone: 'titre', texte: 'Bon pour accord' },
    { zone: 'p', texte: '[[SIRET du client : {exp_siret}]]' },
    { zone: 'p', texte: 'Je soussigné(e) {prenom} {nom}[[, agissant pour {exp_societe}]], demeurant {adresse}[[, {complement}]], {cp} {ville},' },
    { zone: 'p', texte: 'accepte le devis n° {devis} du {date_devis}, établi par {pro}[[ ({pro_adresse})]], pour : {objet}.' },
    { zone: 'p', texte: 'Montant hors taxes : {montant_ht}\nMontant toutes taxes comprises : {montant} ({montant|lettres})\nAcompte versé à la signature : {acompte}\nDébut des travaux souhaité : {debut}' },
    { zone: 'p', texte: 'Précisions : {reserves}' },
    { zone: 'p', texte: 'J’accepte le devis sans modification de ses conditions, dont j’ai reçu un exemplaire.' },
    { zone: 'lieu-date', texte: 'Fait à {lieu}, le {date_lettre}' },
    { zone: 'signature', texte: 'Mention manuscrite « Bon pour accord » et signature\n{prenom} {nom}' },
  ],
};
