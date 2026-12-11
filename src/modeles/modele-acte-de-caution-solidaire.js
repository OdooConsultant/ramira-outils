// Acte de cautionnement d'un locataire (caution solidaire ou simple) pour un bail d'habitation.
// Texte repris du modèle de service-public.gouv.fr (DILA, Licence Ouverte 2.0), adapté par Ramira.
// Règles vérifiées le 11/12/2026 sur la fiche F31267. Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lieuDate } from './communs.js';

export default {
  slug: 'modele-acte-de-caution-solidaire',
  titre: 'Acte de caution solidaire',
  nomFichier: 'acte-de-caution-solidaire',
  source: { type: 'dila', url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/R42281', verifie: '2026-12-11' },
  relu: '2026-12-11',
  regles: [
    { texte: 'La caution solidaire peut être appelée dès le premier impayé, sans que le propriétaire poursuive d’abord le locataire. La caution simple ne paie qu’après les poursuites contre le locataire.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F31267', libelle: 'Caution du locataire (service-public.gouv.fr)' },
    { texte: 'La caution écrit elle-même la mention de son engagement et le montant maximum (article 2297 du Code civil). Le propriétaire lui remet un exemplaire du bail.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F31267', libelle: 'Forme de l’acte de cautionnement' },
  ],
  etapes: [
    {
      titre: 'La caution',
      champs: [
        { id: 'c_prenom', libelle: 'Prénom de la caution', aide: 'La personne qui s’engage à payer.', exemple: 'Nadia' },
        { id: 'c_nom', libelle: 'Nom de la caution', aide: 'Le nom de famille ou d’usage.', exemple: 'Benali' },
        { id: 'c_naissance', libelle: 'Date de naissance', type: 'date', aide: 'Elle identifie la caution sans erreur.' },
        { id: 'c_lieu_naissance', libelle: 'Lieu de naissance', aide: 'La commune de naissance.', exemple: 'Poitiers' },
        { id: 'c_adresse', libelle: 'Adresse complète', aide: 'Rue, code postal et commune.', exemple: '7 allée des Chênes, 86000 Poitiers' },
      ],
    },
    {
      titre: 'Le bail',
      champs: [
        { id: 'locataire', libelle: 'Prénom et nom du locataire', aide: 'La personne garantie.', exemple: 'Yanis Benali' },
        { id: 'bailleur', libelle: 'Nom du propriétaire', aide: 'Personne ou société qui loue le logement.', exemple: 'Madame Hélène Roux' },
        { id: 'b_adresse', libelle: 'Adresse du propriétaire', aide: 'Rue, code postal et commune.', exemple: '15 rue Ricard, 79000 Niort' },
        { id: 'logement', libelle: 'Adresse du logement loué', aide: 'Avec l’étage ou le numéro d’appartement.', exemple: '4 rue Victor-Hugo, appartement 12, 79000 Niort' },
        { id: 'loyer', libelle: 'Montant du loyer', type: 'montant', aide: 'Le loyer indiqué dans le bail.' },
        { id: 'rythme', libelle: 'Le loyer est payé', type: 'choix', aide: 'En général chaque mois.',
          options: [['mois', 'Chaque mois', 'mois'], ['trimestre', 'Chaque trimestre', 'trimestre'], ['an', 'Chaque année', 'an']] },
        { id: 'revision', libelle: 'Date de révision du loyer', aide: 'Le jour et le mois prévus au bail.', exemple: '1er septembre' },
        { id: 'irl', libelle: 'Trimestre de référence de l’IRL', aide: 'Indiqué dans le bail.', exemple: '2e trimestre 2026' },
      ],
    },
    {
      titre: 'L’engagement',
      champs: [
        { id: 'type', libelle: 'Type de caution', type: 'choix', aide: 'La caution solidaire est la plus demandée.',
          options: [['solidaire', 'Solidaire', 'solidaire'], ['simple', 'Simple', 'simple']] },
        { id: 'plafond', libelle: 'Montant maximum garanti', type: 'montant', aide: 'Souvent le loyer charges comprises × 12 × durée du bail.' },
        { id: 'duree', libelle: 'Durée de l’engagement', type: 'choix', aide: 'Une durée précise protège la caution.',
          options: [['indeterminee', 'Indéterminée', 'indéterminée'], ['determinee', 'Déterminée', 'déterminée']] },
        { id: 'duree_txt', libelle: 'Durée précise', si: 'duree=determinee', aide: 'Par exemple « 3 ans à compter de la signature du bail ».', exemple: '3 ans à compter de la signature du bail' },
      ],
    },
    { titre: 'Lieu et date', champs: lieuDate() },
  ],
  document: [
    { zone: 'titre', texte: 'Acte de cautionnement' },
    { zone: 'p', texte: 'Je soussigné(e) {c_prenom} {c_nom}, né(e) le {c_naissance} à {c_lieu_naissance}, demeurant {c_adresse}, déclare me porter caution {type} de {locataire} pour les obligations résultant du bail qui lui a été consenti par {bailleur}, demeurant {b_adresse}, pour la location du logement situé {logement}.' },
    { zone: 'p', texte: 'J’ai pris connaissance du montant du loyer de {loyer|lettres}, soit {loyer|euros} par {rythme}. Il sera révisé chaque année le {revision}, selon la variation de l’indice de référence des loyers publié par l’INSEE au {irl}.' },
    { zone: 'p', texte: 'Cet engagement vaut pour le paiement, en cas de défaillance du locataire, des loyers, des indemnités d’occupation, des charges, des réparations et dégradations locatives, des impôts et taxes, des frais et dépens de procédure et des coûts des actes dus, dans la limite de {plafond|lettres}, soit {plafond|euros}, en principal et accessoires.' },
    { zone: 'p', texte: 'Cet engagement est valable pour une durée indéterminée.', si: 'duree=indeterminee' },
    { zone: 'p', texte: 'Cet engagement est valable pour une durée déterminée : {duree_txt}.', si: 'duree=determinee' },
    { zone: 'p', texte: 'Je reconnais avoir pris connaissance de l’avant-dernier alinéa de l’article 22-1 de la loi du 6 juillet 1989, selon lequel : « Lorsque le cautionnement d’obligations résultant d’un contrat de location conclu en application du présent titre ne comporte aucune indication de durée ou lorsque la durée du cautionnement est stipulée indéterminée, la caution peut le résilier unilatéralement. La résiliation prend effet au terme du contrat de location, qu’il s’agisse du contrat initial ou d’un contrat reconduit ou renouvelé au cours duquel le bailleur reçoit notification de la résiliation. »' },
    { zone: 'p', texte: 'Je reconnais également avoir pris connaissance de l’article 2297 du Code civil, selon lequel : « Si la caution est privée des bénéfices de discussion ou de division, elle reconnaît ne pouvoir exiger du créancier qu’il poursuive d’abord le débiteur ou qu’il divise ses poursuites entre les cautions. À défaut, elle conserve le droit de se prévaloir de ces bénéfices. »' },
    { zone: 'p', texte: 'Je reconnais avoir reçu un exemplaire du contrat de location.' },
    { zone: 'p', texte: 'Mention écrite à la main par la caution :\n« Je m’engage, en qualité de caution, à payer au bailleur ce que lui doit le locataire s’il n’y satisfait pas lui-même, dans la limite de ……………………………… euros (……………………………………………………………………………… euros). »' },
    { zone: 'p', texte: '« Je renonce aux bénéfices de discussion et de division : je ne pourrai pas exiger du bailleur qu’il poursuive d’abord le locataire. »', si: 'type=solidaire' },
    { zone: 'lieu-date', texte: 'Fait à {lieu}, le {date_lettre}' },
    { zone: 'signature', texte: '{c_prenom} {c_nom}' },
  ],
};
