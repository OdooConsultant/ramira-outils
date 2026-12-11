// Procuration (pouvoir) donnée à une personne pour une démarche précise.
// Texte écrit par Ramira. Le mandat est défini par l'article 1984 du Code civil.
// Vérifié le 11/12/2026. Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lieuDate } from './communs.js';

const personne = (p, qui, ex) => [
  { id: `${p}genre`, libelle: `Accord pour ${qui}`, type: 'choix', options: [['f', 'Féminin'], ['m', 'Masculin']], aide: 'Pour écrire « née » ou « né ».' },
  { id: `${p}prenom`, libelle: `Prénom de ${qui}`, aide: 'Comme sur la pièce d’identité.', exemple: ex[0] },
  { id: `${p}nom`, libelle: `Nom de ${qui}`, aide: 'Le nom de famille, ou le nom d’usage.', exemple: ex[1] },
  { id: `${p}naissance`, libelle: 'Date de naissance', type: 'date', aide: 'Elle évite toute confusion entre deux homonymes.' },
  { id: `${p}lieu_naissance`, libelle: 'Lieu de naissance', aide: 'Hors de France, ajoutez le pays.', exemple: ex[2] },
  { id: `${p}adresse`, libelle: 'Adresse complète', aide: 'Rue, code postal et commune.', exemple: ex[3] },
  { id: `${p}piece`, libelle: 'Pièce d’identité', facultatif: true, aide: 'Facultatif : type et numéro.', exemple: ex[4] },
];

export default {
  slug: 'modele-procuration',
  titre: 'Procuration',
  nomFichier: 'procuration',
  source: { type: 'ramira', url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/R58727', verifie: '2026-12-11' },
  relu: '2026-12-11',
  regles: [
    { texte: 'La procuration (ou mandat) permet à une personne d’agir en votre nom. Elle doit dire précisément ce que la personne peut faire et jusqu’à quand. Jointe à une copie de votre pièce d’identité, elle suffit pour beaucoup de démarches.', lien: 'https://www.justice.fr/fiche/faire-procuration-bancaire', libelle: 'Procuration (justice.fr)' },
    { texte: 'Certaines démarches ont leur propre formulaire : vote (maprocuration.gouv.fr), représentation en justice, banque, vente d’un bien. Utilisez alors le modèle de l’organisme.', lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/R58727', libelle: 'Pouvoir de représentation en justice (service-public.gouv.fr)' },
  ],
  etapes: [
    { titre: 'Vous (le mandant)', champs: personne('m_', 'vous', ['Camille', 'Martin', 'Poitiers', '12 rue des Lilas, 79000 Niort', 'carte d’identité n° X4RTBPFW4']) },
    { titre: 'La personne qui agit pour vous', champs: personne('d_', 'la personne', ['Julien', 'Moreau', 'La Rochelle', '4 rue Victor Hugo, 79000 Niort', 'passeport n° 21AB12345']) },
    {
      titre: 'Le pouvoir donné',
      champs: [
        { id: 'qualite', libelle: 'Vous agissez', type: 'choix', aide: 'Pour une société, indiquez son nom et votre fonction.',
          options: [['perso', 'En votre nom personnel'], ['societe', 'Pour une entreprise']] },
        { id: 'societe', libelle: 'Nom de l’entreprise', si: 'qualite=societe', aide: 'La raison sociale.', exemple: 'Atelier Martin SARL' },
        { id: 'fonction', libelle: 'Votre fonction', si: 'qualite=societe', aide: 'Gérant, président…', exemple: 'gérante' },
        { id: 'objet', libelle: 'Démarche confiée', type: 'zone', aide: 'Soyez précis : qui, quoi, où. Une ligne par action.', exemple: 'retirer en mon nom le recommandé n° 1A 123 456 7890 1 au bureau de poste de Niort Centre' },
        { id: 'organisme', libelle: 'Auprès de', facultatif: true, aide: 'Facultatif : l’organisme ou l’entreprise concernés.', exemple: 'La Poste' },
        { id: 'fin', libelle: 'Valable jusqu’au', type: 'date', facultatif: true, aide: 'Facultatif, mais conseillé. Sans date, elle vaut pour cette seule démarche.' },
      ],
    },
    { titre: 'Lieu et date', champs: lieuDate() },
  ],
  document: [
    { zone: 'titre', texte: 'Procuration' },
    { zone: 'p', texte: 'Je {m_genre=f ? soussignée | soussigné} {m_prenom} {m_nom}, {m_genre=f ? née | né} le {m_naissance} à {m_lieu_naissance}, demeurant {m_adresse}[[, titulaire de la pièce d’identité suivante : {m_piece}]],' },
    { zone: 'p', si: 'qualite=societe', texte: 'agissant en qualité de {fonction} de {societe},' },
    { zone: 'p', texte: 'donne pouvoir à {d_prenom} {d_nom}, {d_genre=f ? née | né} le {d_naissance} à {d_lieu_naissance}, demeurant {d_adresse}[[, titulaire de la pièce d’identité suivante : {d_piece}]],' },
    { zone: 'p', texte: 'pour, en mon nom et pour mon compte[[, auprès de {organisme}]] :\n{objet}' },
    { zone: 'p', texte: '{fin ? Cette procuration est valable jusqu’au | Cette procuration est valable pour cette seule démarche.}[[ {fin}.]]' },
    { zone: 'p', texte: 'La personne qui me représente devra présenter sa pièce d’identité, cette procuration et une copie de ma pièce d’identité.' },
    { zone: 'lieu-date', texte: 'Fait à {lieu}, le {date_lettre}' },
    { zone: 'signature', texte: 'Le mandant\n« Bon pour pouvoir »\n{m_prenom} {m_nom}' },
    { zone: 'signature', texte: 'Le mandataire\n« Bon pour acceptation de pouvoir »\n{d_prenom} {d_nom}' },
  ],
};
