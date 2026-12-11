// Conventions collectives de la vague 1 (porteur, 11/12/2026) et questions du Code du travail numérique lues pour chacune.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only

// slug : adresse de la page sur ramira.fr (/convention-collective/<slug>/), mots tapés dans Google + numéro IDCC.
// kali : identifiant du texte de base sur Légifrance (KALICONT), relevé dans les références officielles.
export const CONVENTIONS = [
  { idcc: '3248', pageCdtn: 'https://code.travail.gouv.fr/convention-collective/3248-metallurgie', slug: 'metallurgie-3248', nom: 'Métallurgie', nomLong: 'Convention collective nationale de la métallurgie', secteur: 'industrie métallurgique : mécanique, automobile (construction), aéronautique, électronique' },
  { idcc: '1486', pageCdtn: 'https://code.travail.gouv.fr/convention-collective/1486-bureaux-detudes-techniques-cabinets-dingenieurs-conseils-et-societes-de', slug: 'syntec-1486', nom: 'Syntec', nomLong: 'Bureaux d’études techniques, cabinets d’ingénieurs-conseils et sociétés de conseils (Syntec)', secteur: 'bureaux d’études, informatique, conseil, ingénierie' },
  { idcc: '1090', pageCdtn: 'https://code.travail.gouv.fr/convention-collective/1090-services-de-lautomobile-commerce-et-reparation-de-lautomobile-du-cycle', slug: 'automobile-1090', nom: 'Services de l’automobile', nomLong: 'Services de l’automobile (commerce et réparation de l’automobile, du cycle et du motocycle)', secteur: 'garages, concessions, contrôle technique, location de véhicules' },
  { idcc: '573', pageCdtn: 'https://code.travail.gouv.fr/convention-collective/573-commerces-de-gros', slug: 'commerce-de-gros-573', nom: 'Commerce de gros', nomLong: 'Commerces de gros', secteur: 'grossistes, négoce entre entreprises' },
  { idcc: '1501', pageCdtn: 'https://code.travail.gouv.fr/convention-collective/1501-restauration-rapide', slug: 'restauration-rapide-1501', nom: 'Restauration rapide', nomLong: 'Restauration rapide', secteur: 'fast-food, vente à emporter, sandwicheries' },
  { idcc: '1979', pageCdtn: 'https://code.travail.gouv.fr/convention-collective/1979-hotels-cafes-restaurants', slug: 'hcr-1979', nom: 'HCR (hôtels, cafés, restaurants)', nomLong: 'Hôtels, cafés, restaurants (HCR)', secteur: 'hôtels, cafés, restaurants traditionnels' },
  { idcc: '413', pageCdtn: 'https://code.travail.gouv.fr/convention-collective/413-handicapes-etablissements-et-services-pour-les-personnes-inadaptees-et-han', slug: 'convention-66-413', nom: 'Convention 66', nomLong: 'Établissements et services pour personnes inadaptées et handicapées (convention 66)', secteur: 'établissements médico-sociaux, IME, ESAT, foyers, protection de l’enfance' },
  { idcc: '2205', kali: 'KALICONT000005635092', pageCdtn: 'https://code.travail.gouv.fr/convention-collective/2205-notariat', slug: 'notariat-2205', nom: 'Notariat', nomLong: 'Notariat', secteur: 'offices notariaux' },
  { idcc: '3239', pageCdtn: 'https://code.travail.gouv.fr/convention-collective/3239-particuliers-employeurs-et-emploi-a-domicile', slug: 'assistante-maternelle-3239', nom: 'Particuliers employeurs (assistante maternelle)', nomLong: 'Particuliers employeurs et emploi à domicile', secteur: 'assistantes maternelles, salariés du particulier employeur' },
  { idcc: '1518', pageCdtn: 'https://code.travail.gouv.fr/convention-collective/1518-education-culture-loisirs-et-animation-au-service-des-territoires-eclat', slug: 'eclat-animation-1518', nom: 'Éclat (animation)', nomLong: 'Éducation, culture, loisirs et animation au service des territoires (Éclat)', secteur: 'centres de loisirs, animation socioculturelle, associations d’éducation populaire' },
];

// cle : nom court interne ; slug : fin de l'adresse code.travail.gouv.fr/contribution/<idcc>-<slug> ;
// slugs : adresse propre à une convention quand elle diffère.
export const QUESTIONS_CDTN = [
  { cle: 'preavis-demission', slug: 'quelle-est-la-duree-du-preavis-en-cas-de-demission' },
  { cle: 'preavis-licenciement', slug: 'quelle-est-la-duree-de-preavis-en-cas-de-licenciement' },
  { cle: 'periode-essai', slug: 'quelle-est-la-duree-maximale-de-la-periode-dessai-sans-et-avec-renouvellement' },
  { cle: 'maladie', slug: 'en-cas-darret-maladie-du-salarie-lemployeur-doit-il-assurer-le-maintien-de-salaire' },
  { cle: 'heures-sup', slug: 'heures-supplementaires' },
  { cle: 'salaire-minimum', slug: 'quel-est-le-salaire-minimum', slugs: { 413: 'smic-grille-de-remuneration-conventionnelle-quel-doit-etre-votre-salaire-minimum' } },
  { cle: 'conges-anciennete', slug: 'conges-supplementaires-pour-anciennete' },
  { cle: 'anciennete', slug: 'comment-determiner-lanciennete-du-salarie' },
  { cle: 'rupture-conventionnelle', slug: 'quest-ce-quune-rupture-conventionnelle' },
  { cle: 'evenements-familiaux', slug: 'les-conges-pour-evenements-familiaux' },
];
