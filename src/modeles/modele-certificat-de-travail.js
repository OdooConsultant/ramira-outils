// Certificat de travail remis par l'employeur à la fin du contrat.
// Texte repris du modèle de service-public.gouv.fr (DILA, Licence Ouverte 2.0), adapté par Ramira (jusqu'à 3 postes, portabilité).
// Mentions vérifiées le 11/12/2026 sur la fiche F87. Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lieuDate } from './communs.js';
import { entreprise, salarie } from './communs-employeur.js';

const poste = (n, facultatif) => [
  { id: `poste${n}`, libelle: n === 1 ? 'Emploi occupé' : `${n}e emploi occupé`, facultatif, aide: n === 1 ? 'L’intitulé du poste, comme sur les bulletins de paie.' : 'Seulement si le salarié a changé de poste.', exemple: n === 1 ? 'Vendeur' : 'Responsable de rayon' },
  { id: `debut${n}`, libelle: 'Du', type: 'date', si: n === 1 ? '' : `poste${n}`, aide: 'Premier jour dans ce poste.' },
  { id: `fin${n}`, libelle: 'Au', type: 'date', si: n === 1 ? '' : `poste${n}`, aide: 'Dernier jour dans ce poste.' },
];

export default {
  slug: 'modele-certificat-de-travail',
  titre: 'Certificat de travail',
  nomFichier: 'certificat-de-travail',
  source: { type: 'dila', url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/R49377', verifie: '2026-12-11' },
  relu: '2026-12-11',
  regles: [
    { texte: 'L’employeur doit remettre un certificat de travail à tout salarié qui quitte l’entreprise, quelle que soit la raison du départ. Il indique les dates d’entrée et de sortie et les emplois occupés, avec leurs périodes.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F87', libelle: 'Certificat de travail (service-public.gouv.fr)' },
    { texte: 'Il mentionne aussi le maintien gratuit des garanties santé et prévoyance pendant le chômage (portabilité), si le salarié en bénéficiait.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F21789', libelle: 'Documents de fin de contrat' },
  ],
  etapes: [
    { titre: 'L’employeur', champs: entreprise() },
    { titre: 'Le salarié', champs: salarie() },
    {
      titre: 'Les emplois',
      champs: [
        { id: 'entree', libelle: 'Date d’entrée dans l’entreprise', type: 'date', aide: 'Le premier jour du contrat.' },
        { id: 'sortie', libelle: 'Date de sortie', type: 'date', aide: 'Le dernier jour du contrat, préavis compris (même non effectué).' },
        ...poste(1, false), ...poste(2, true), ...poste(3, true),
        { id: 'portabilite', libelle: 'Garanties santé et prévoyance', type: 'choix', aide: 'Le maintien est gratuit pendant le chômage, dans la limite de 12 mois.',
          options: [['oui', 'Le salarié en bénéficiait'], ['non', 'Pas de garanties à maintenir']] },
        { id: 'fin_garanties', libelle: 'Maintien des garanties jusqu’au', type: 'date', si: 'portabilite=oui', aide: 'Date de fin du maintien, selon la durée du dernier contrat.' },
      ],
    },
    { titre: 'Lieu et date', champs: lieuDate() },
  ],
  document: [
    { zone: 'expediteur', texte: '{ent_nom}\n{ent_adresse}\n{ent_complement}\n{ent_cp} {ent_ville}' },
    { zone: 'titre', texte: 'Certificat de travail' },
    { zone: 'p', texte: 'Je soussigné(e) {ent_rep}, {ent_fonction} de {ent_nom}, certifie que {civilite} {sal_prenom} {sal_nom}, demeurant {sal_adresse}[[, {sal_complement}]], {sal_cp} {sal_ville}, a travaillé dans notre entreprise du {entree} au {sortie}.' },
    { zone: 'p', texte: '{civilite=madame ? Elle | Il} a occupé :\n– l’emploi de {poste1}, du {debut1} au {fin1} ;\n[[– l’emploi de {poste2}, du {debut2} au {fin2} ;]]\n[[– l’emploi de {poste3}, du {debut3} au {fin3}.]]' },
    { zone: 'p', si: 'portabilite=oui', texte: '{civilite=madame ? Elle | Il} conserve gratuitement le bénéfice des garanties de santé et de prévoyance de l’entreprise jusqu’au {fin_garanties}, au titre du maintien des droits prévu par l’article L. 911-8 du Code de la sécurité sociale, sous réserve d’être {civilite=madame ? prise | pris} en charge par l’assurance chômage.' },
    { zone: 'p', texte: 'Ce certificat est délivré pour servir et valoir ce que de droit.' },
    { zone: 'lieu-date', texte: 'Fait à {lieu}, le {date_lettre}' },
    { zone: 'signature', texte: '{ent_rep}\n{ent_fonction}' },
  ],
};
