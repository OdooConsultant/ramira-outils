// Attestation employeur (attestation de travail ou d'emploi) : l'employeur certifie qu'une personne travaille chez lui.
// Texte repris du modèle du Code du travail numérique (ministère du Travail, Licence Ouverte 2.0), adapté par Ramira.
// Vérifié le 11/12/2026. Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lieuDate } from './communs.js';
import { entreprise, CIVILITE_SALARIE } from './communs-employeur.js';

export default {
  slug: 'modele-attestation-employeur',
  titre: 'Attestation de travail',
  nomFichier: 'attestation-employeur',
  source: { type: 'cdtn', url: 'https://code.travail.gouv.fr/modeles-de-courriers/attestation-de-travail', verifie: '2026-12-11' },
  relu: '2026-12-11',
  regles: [
    { texte: 'Aucune loi n’oblige à la remettre : l’employeur la donne à la demande du salarié, par exemple pour une banque ou un bailleur. Une convention collective peut en fixer le contenu.', lien: 'https://code.travail.gouv.fr/modeles-de-courriers/attestation-de-travail', libelle: 'Attestation d’emploi (code.travail.gouv.fr)' },
    { texte: 'Elle ne remplace pas les documents de fin de contrat : certificat de travail, reçu pour solde de tout compte et attestation France Travail (faite en ligne).', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F21789', libelle: 'Documents de fin de contrat (service-public.gouv.fr)' },
  ],
  etapes: [
    { titre: 'L’entreprise', champs: entreprise({ siret: true }) },
    {
      titre: 'Le salarié',
      champs: [
        { id: 'civilite', libelle: 'Civilité du salarié', type: 'choix', options: CIVILITE_SALARIE, aide: 'Sert aux accords du texte (« né » ou « née »).' },
        { id: 'sal_prenom', libelle: 'Prénom du salarié', aide: 'Tel qu’il figure sur le contrat.', exemple: 'Lucas' },
        { id: 'sal_nom', libelle: 'Nom du salarié', aide: 'Le nom de famille, ou le nom d’usage.', exemple: 'Bernard' },
        { id: 'sal_naissance', libelle: 'Date de naissance', type: 'date', facultatif: true, aide: 'Utile pour une banque ou un bailleur.' },
        { id: 'sal_lieu', libelle: 'Lieu de naissance', facultatif: true, si: 'sal_naissance', aide: 'Hors de France, ajoutez le pays.', exemple: 'Poitiers' },
        { id: 'sal_adresse', libelle: 'Adresse complète', facultatif: true, aide: 'Rue, code postal et commune.', exemple: '8 place du Marché, 79000 Niort' },
      ],
    },
    {
      titre: 'L’emploi',
      champs: [
        { id: 'poste', libelle: 'Poste occupé', aide: 'L’intitulé du poste sur le contrat.', exemple: 'Vendeur en boulangerie' },
        { id: 'contrat', libelle: 'Type de contrat', type: 'choix', aide: 'Pour un CDD, la date de fin est connue ou dépend d’un événement.',
          options: [['cdi', 'CDI'], ['cdd', 'CDD avec une date de fin'], ['cdd_imprecis', 'CDD sans date de fin précise']] },
        { id: 'type_contrat', libelle: 'Nom exact du contrat', si: 'contrat=cdd,cdd_imprecis', aide: 'Par exemple « contrat à durée déterminée de remplacement ».', exemple: 'contrat à durée déterminée' },
        { id: 'debut', libelle: 'Date d’entrée', type: 'date', aide: 'Le premier jour du contrat.' },
        { id: 'fin', libelle: 'Date de fin prévue', type: 'date', si: 'contrat=cdd', aide: 'Le terme écrit dans le contrat.' },
        { id: 'temps', libelle: 'Temps de travail', type: 'choix', facultatif: true, aide: 'Facultatif. Souvent demandé par les bailleurs.',
          options: [['plein', 'Temps plein', 'à temps plein'], ['partiel', 'Temps partiel', 'à temps partiel']] },
        { id: 'anciennete', libelle: 'Ancienneté à ce jour', facultatif: true, aide: 'Par exemple « 2 ans et 3 mois ».', exemple: '2 ans et 3 mois' },
      ],
    },
    { titre: 'Lieu et date', champs: lieuDate() },
  ],
  document: [
    { zone: 'expediteur', texte: '{ent_nom}\n{ent_adresse}\n{ent_complement}\n{ent_cp} {ent_ville}\n[[SIRET : {ent_siret}]]' },
    { zone: 'titre', texte: 'Attestation de travail' },
    { zone: 'p', texte: 'Je soussigné(e) {ent_rep}, {ent_fonction} de {ent_nom}, atteste que {civilite} {sal_prenom} {sal_nom}[[, {civilite=madame ? née | né} le {sal_naissance}]][[ à {sal_lieu}]][[, demeurant {sal_adresse}]], est {civilite=madame ? employée | employé} dans notre entreprise en qualité de {poste}[[ {temps}]].' },
    { zone: 'p', si: 'contrat=cdi', texte: 'Son contrat de travail à durée indéterminée a commencé le {debut}.' },
    { zone: 'p', si: 'contrat=cdd', texte: 'Son contrat, conclu sous la forme d’un {type_contrat}, a commencé le {debut}. Son terme est fixé au {fin}.' },
    { zone: 'p', si: 'contrat=cdd_imprecis', texte: 'Son contrat, conclu sous la forme d’un {type_contrat}, a commencé le {debut}. Il prendra fin quand l’événement prévu au contrat se réalisera.' },
    { zone: 'p', texte: 'À ce jour, son ancienneté est de {anciennete}.' },
    { zone: 'p', texte: 'Cette attestation est délivrée à la demande de {civilite=madame ? l’intéressée | l’intéressé}, pour servir et valoir ce que de droit.' },
    { zone: 'lieu-date', texte: 'Fait à {lieu}, le {date_lettre}' },
    { zone: 'signature', texte: '{ent_rep}\n{ent_fonction}' },
  ],
};
