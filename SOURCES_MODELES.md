# Sources des modèles de documents (src/modeles/)

Relevé du 11/12/2026.

## Licences vérifiées

| Site | Page lue | Ce qu'elle dit | Ce qu'on en fait |
|---|---|---|---|
| service-public.gouv.fr (DILA) | https://www.service-public.gouv.fr/P10025 (mentions légales) et pied de chaque page | « Sauf mention contraire, tous les contenus de ce site sont sous licence etalab-2.0 » (Licence Ouverte 2.0). Exceptions : photos de l'accueil, marques « Service Public » et « Service-Public.fr ». | Textes de modèles repris et adaptés, avec la source et la licence citées sur la page du modèle. On ne reprend ni logo ni marque. |
| code.travail.gouv.fr (ministère du Travail) | https://code.travail.gouv.fr/mentions-legales | « Sauf mention explicite de propriété intellectuelle détenue par des tiers, les contenus de ce site sont proposés sous licence etalab-2.0 ». | Idem. |
| inc-conso.fr (Institut national de la consommation) | Modèles cités par service-public.gouv.fr avec « Émetteur : INC » | Ce n'est pas un contenu de la DILA : la mention etalab de service-public.gouv.fr ne le couvre pas. | Rien n'est repris. Pour ces sujets (résiliation d'assurance, reconnaissance de dette…), le texte est écrit par Ramira à partir des règles officielles. |
| Sites privés (La Poste, éditeurs juridiques…) | — | Droits réservés. | Servent seulement à la liste des sujets. Aucun texte repris. |
| github.com/Ah6259/documents-tunisie | — | « Tous droits réservés ». | Non ouvert (salle blanche) : le moteur est écrit sans le regarder. |

Licence Ouverte 2.0 : https://github.com/etalab/licence-ouverte/blob/master/LO.md
Obligation : citer la source (producteur) et la date de dernière mise à jour. La page de chaque modèle affiche « Source : service-public.gouv.fr (Direction de l'information légale et administrative), Licence Ouverte 2.0. Texte adapté par Ramira » ou la même phrase pour code.travail.gouv.fr, avec le lien vers le modèle d'origine et la date de relecture.
Le document produit (la lettre de l'utilisateur) ne porte aucune mention de source ni d'avertissement : demande du porteur du 11/12/2026.

## Type de source dans chaque fichier

Chaque fichier `src/modeles/<slug>.js` porte `source: { type, url, verifie }` :
- `dila` : texte repris de service-public.gouv.fr, adapté ;
- `cdtn` : texte repris de code.travail.gouv.fr, adapté ;
- `ramira` : texte écrit par Ramira ; les règles citées ont leur lien officiel.

## Liste des modèles

47 modèles. Type : dila, cdtn ou ramira (voir plus haut).

| Modèle | Adresse | Type | Source ou règle officielle |
|---|---|---|---|
| modele-acte-de-caution-solidaire | https://ramira.fr/outils/modele-acte-de-caution-solidaire/ | dila | https://www.service-public.gouv.fr/particuliers/vosdroits/R42281 |
| modele-attestation-de-stage | https://ramira.fr/outils/modele-attestation-de-stage/ | dila | https://www.service-public.gouv.fr/simulateur/calcul/Attestation_De_Stage |
| modele-attestation-employeur | https://ramira.fr/outils/modele-attestation-employeur/ | cdtn | https://code.travail.gouv.fr/modeles-de-courriers/attestation-de-travail |
| modele-attestation-hebergement | https://ramira.fr/outils/modele-attestation-hebergement/ | dila | https://www.service-public.gouv.fr/particuliers/vosdroits/R39697 |
| modele-attestation-non-condamnation | https://ramira.fr/outils/modele-attestation-non-condamnation/ | dila | https://entreprendre.service-public.gouv.fr/vosdroits/R44809 |
| modele-attestation-sur-l-honneur | https://ramira.fr/outils/modele-attestation-sur-l-honneur/ | dila | https://www.service-public.gouv.fr/particuliers/vosdroits/R31806 |
| modele-bon-pour-accord-devis | https://ramira.fr/outils/modele-bon-pour-accord-devis/ | ramira | https://www.service-public.gouv.fr/particuliers/vosdroits/F31144 |
| modele-certificat-de-travail | https://ramira.fr/outils/modele-certificat-de-travail/ | dila | https://www.service-public.gouv.fr/particuliers/vosdroits/R49377 |
| modele-convocation-entretien-prealable-licenciement | https://ramira.fr/outils/modele-convocation-entretien-prealable-licenciement/ | cdtn | https://code.travail.gouv.fr/modeles-de-courriers/convocation-a-un-entretien-prealable-au-licenciement-pour-motif-personnel |
| modele-convocation-entretien-prealable-sanction | https://ramira.fr/outils/modele-convocation-entretien-prealable-sanction/ | cdtn | https://code.travail.gouv.fr/modeles-de-courriers/convocation-a-un-entretien-prealable-a-une-sanction-disciplinaire |
| modele-demande-certificat-de-non-paiement | https://ramira.fr/outils/modele-demande-certificat-de-non-paiement/ | dila | https://entreprendre.service-public.gouv.fr/vosdroits/R22237 |
| modele-demande-conge-naissance | https://ramira.fr/outils/modele-demande-conge-naissance/ | cdtn | https://code.travail.gouv.fr/modeles-de-courriers/conge-supplementaire-de-naissance-comment-informer-son-employeur |
| modele-demande-conge-parental | https://ramira.fr/outils/modele-demande-conge-parental/ | dila | https://www.service-public.gouv.fr/particuliers/vosdroits/R32169 |
| modele-demande-conge-paternite | https://ramira.fr/outils/modele-demande-conge-paternite/ | dila | https://www.service-public.gouv.fr/particuliers/vosdroits/R32176 |
| modele-demande-conge-proche-aidant | https://ramira.fr/outils/modele-demande-conge-proche-aidant/ | dila | https://www.service-public.gouv.fr/particuliers/vosdroits/R46971 |
| modele-demande-conge-sabbatique | https://ramira.fr/outils/modele-demande-conge-sabbatique/ | dila | https://www.service-public.gouv.fr/particuliers/vosdroits/R32166 |
| modele-demande-conge-sans-solde | https://ramira.fr/outils/modele-demande-conge-sans-solde/ | ramira | undefined |
| modele-demande-conge-solidarite-familiale | https://ramira.fr/outils/modele-demande-conge-solidarite-familiale/ | dila | https://www.service-public.gouv.fr/particuliers/vosdroits/R33696 |
| modele-demande-delai-paiement-fournisseur | https://ramira.fr/outils/modele-demande-delai-paiement-fournisseur/ | ramira | https://entreprendre.service-public.gouv.fr/vosdroits/F23211 |
| modele-demande-delai-paiement-impots | https://ramira.fr/outils/modele-demande-delai-paiement-impots/ | ramira | https://www.impots.gouv.fr/professionnel/delais-de-paiement |
| modele-demande-delai-paiement-urssaf | https://ramira.fr/outils/modele-demande-delai-paiement-urssaf/ | ramira | https://entreprendre.service-public.gouv.fr/vosdroits/F38672 |
| modele-demande-salaire-par-virement | https://ramira.fr/outils/modele-demande-salaire-par-virement/ | dila | https://www.service-public.gouv.fr/particuliers/vosdroits/R12472 |
| modele-lettre-arret-prelevement | https://ramira.fr/outils/modele-lettre-arret-prelevement/ | dila | https://www.service-public.gouv.fr/particuliers/vosdroits/R14623 |
| modele-lettre-contestation-facture | https://ramira.fr/outils/modele-lettre-contestation-facture/ | ramira | https://entreprendre.service-public.gouv.fr/vosdroits/F23208 |
| modele-lettre-de-demission | https://ramira.fr/outils/modele-lettre-de-demission/ | dila | https://www.service-public.gouv.fr/particuliers/vosdroits/R32161 |
| modele-lettre-depart-a-la-retraite | https://ramira.fr/outils/modele-lettre-depart-a-la-retraite/ | dila | https://www.service-public.gouv.fr/particuliers/vosdroits/R42265 |
| modele-lettre-reclamation-conges-payes | https://ramira.fr/outils/modele-lettre-reclamation-conges-payes/ | cdtn | https://code.travail.gouv.fr/modeles-de-courriers/reclamation-de-conges-payes |
| modele-lettre-reclamation-documents-fin-de-contrat | https://ramira.fr/outils/modele-lettre-reclamation-documents-fin-de-contrat/ | cdtn | https://code.travail.gouv.fr/modeles-de-courriers/lettre-de-reclamation-des-documents-de-fin-de-contrat |
| modele-lettre-reclamation-heures-supplementaires | https://ramira.fr/outils/modele-lettre-reclamation-heures-supplementaires/ | cdtn | https://code.travail.gouv.fr/modeles-de-courriers/lettre-de-reclamation-des-heures-supplementaires |
| modele-lettre-reclamation-salaire | https://ramira.fr/outils/modele-lettre-reclamation-salaire/ | cdtn | https://code.travail.gouv.fr/modeles-de-courriers/demande-de-paiement-de-salaire |
| modele-lettre-reclamation | https://ramira.fr/outils/modele-lettre-reclamation/ | ramira | https://www.service-public.gouv.fr/particuliers/vosdroits/F11094 |
| modele-lettre-resiliation-abonnement | https://ramira.fr/outils/modele-lettre-resiliation-abonnement/ | ramira | undefined |
| modele-lettre-resiliation-assurance | https://ramira.fr/outils/modele-lettre-resiliation-assurance/ | ramira | undefined |
| modele-lettre-resiliation-bail | https://ramira.fr/outils/modele-lettre-resiliation-bail/ | ramira | undefined |
| modele-lettre-rupture-conventionnelle-employeur | https://ramira.fr/outils/modele-lettre-rupture-conventionnelle-employeur/ | cdtn | https://code.travail.gouv.fr/modeles-de-courriers/proposition-dentretien-en-vue-dune-eventuelle-rupture-conventionnelle |
| modele-lettre-rupture-conventionnelle | https://ramira.fr/outils/modele-lettre-rupture-conventionnelle/ | cdtn | https://code.travail.gouv.fr/modeles-de-courriers/demande-de-rendez-vous-en-vue-dune-rupture-conventionnelle |
| modele-lettre-signalement-harcelement | https://ramira.fr/outils/modele-lettre-signalement-harcelement/ | cdtn | https://code.travail.gouv.fr/modeles-de-courriers/signalement-de-faits-pouvant-relever-du-harcelement-moral-ou-sexuel |
| modele-procuration | https://ramira.fr/outils/modele-procuration/ | ramira | https://www.service-public.gouv.fr/particuliers/vosdroits/R58727 |
| modele-promesse-d-embauche | https://ramira.fr/outils/modele-promesse-d-embauche/ | cdtn | https://code.travail.gouv.fr/modeles-de-courriers/promesse-dembauche |
| modele-quittance-de-loyer | https://ramira.fr/outils/modele-quittance-de-loyer/ | ramira | undefined |
| modele-reconnaissance-de-dette | https://ramira.fr/outils/modele-reconnaissance-de-dette/ | ramira | undefined |
| modele-renouvellement-periode-d-essai | https://ramira.fr/outils/modele-renouvellement-periode-d-essai/ | cdtn | https://code.travail.gouv.fr/modeles-de-courriers/demande-daccord-du-salarie-pour-le-renouvellement-dune-periode-dessai |
| modele-rupture-cdd-commun-accord | https://ramira.fr/outils/modele-rupture-cdd-commun-accord/ | cdtn | https://code.travail.gouv.fr/modeles-de-courriers/rupture-dun-contrat-de-travail-a-duree-determinee-dun-commun-accord |
| modele-rupture-contrat-apprentissage | https://ramira.fr/outils/modele-rupture-contrat-apprentissage/ | cdtn | https://code.travail.gouv.fr/modeles-de-courriers/rupture-dun-contrat-dapprentissage-dun-commun-accord |
| modele-rupture-periode-essai-employeur | https://ramira.fr/outils/modele-rupture-periode-essai-employeur/ | cdtn | https://code.travail.gouv.fr/modeles-de-courriers/rupture-de-periode-dessai-par-lemployeur |
| modele-rupture-periode-essai-salarie | https://ramira.fr/outils/modele-rupture-periode-essai-salarie/ | cdtn | https://code.travail.gouv.fr/modeles-de-courriers/rupture-du-contrat-en-periode-dessai-par-le-salarie |
| modele-solde-de-tout-compte | https://ramira.fr/outils/modele-solde-de-tout-compte/ | dila | https://www.service-public.gouv.fr/particuliers/vosdroits/R58643 |
