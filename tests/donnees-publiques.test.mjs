// Essais des briques « données publiques » (API de l'État), sans réseau : saisie, adresses d'appel, lecture des réponses.
// Les réponses ci-dessous reprennent la forme réelle des API, relevée le 10/12/2026.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { requete } from '../src/commun/donnees-publiques.js';
import * as E from '../src/commun/entreprise.js';
import * as R from '../src/commun/rappels.js';
import * as C from '../src/commun/communes.js';
import * as F from '../src/commun/jours-feries.js';

test('requete : espaces en %20, valeurs vides retirées', () => {
  assert.equal(requete('https://x/y', { a: 'b c', d: '', e: undefined, f: 2 }), 'https://x/y?a=b%20c&f=2');
});

test('entreprise : la clé de Luhn est vérifiée avant tout appel', () => {
  assert.deepEqual(E.analyserSaisie('934 806 480'), { type: 'siren', valeur: '934806480', cleOk: true });
  assert.equal(E.analyserSaisie('934806481').cleOk, false);
  assert.deepEqual(E.analyserSaisie('934 806 480 00018'), { type: 'siret', valeur: '93480648000018', cleOk: true });
  assert.equal(E.analyserSaisie('9348O648O00018').cleOk, true, 'lettre O lue comme zéro');
  assert.equal(E.analyserSaisie('12345678').type, 'longueur');
  assert.equal(E.analyserSaisie('Boulangerie Niort').type, 'nom');
  assert.equal(E.analyserSaisie('Orange').valeur, 'Orange', 'un nom avec un O reste un nom');
  assert.equal(E.analyserSaisie('ab').type, 'court');
  assert.equal(E.analyserSaisie('  '), null);
});

test('entreprise : lieu, adresse d’appel', () => {
  assert.deepEqual(E.analyserLieu('79000'), { code_postal: '79000' });
  assert.deepEqual(E.analyserLieu('2a'), { departement: '2A' });
  assert.deepEqual(E.analyserLieu('974'), { departement: '974' });
  assert.equal(E.analyserLieu('7900').invalide, true);
  assert.equal(E.urlRecherche({ q: 'boulangerie niort', actives: true, lieu: { departement: '79' } }),
    'https://recherche-entreprises.api.gouv.fr/search?q=boulangerie%20niort&page=1&per_page=10&limite_matching_etablissements=10&etat_administratif=A&departement=79');
});

test('entreprise : lecture d’un résultat (siège, établissements, NAF, diffusion partielle)', () => {
  const r = E.lireReponse({ total_results: 1, total_pages: 1, page: 1, results: [{
    siren: '507788933', nom_complet: 'BOULANGERIES ET TRADITIONS', etat_administratif: 'A', date_creation: '2008-07-01', activite_principale: '10.71C',
    categorie_entreprise: 'PME', nombre_etablissements: 4, nombre_etablissements_ouverts: 2, statut_diffusion: 'O', complements: { est_entrepreneur_individuel: false },
    siege: { siret: '50778893300012', adresse: '130 AVENUE DE LIMOGES 79000 NIORT', etat_administratif: 'A', est_siege: true },
    matching_etablissements: [
      { siret: '50778893300012', adresse: '130 AVENUE DE LIMOGES 79000 NIORT', etat_administratif: 'A', est_siege: true },
      { siret: '50778893300020', adresse: '25 RUE DE BRIOUX 79000 NIORT', etat_administratif: 'F', date_fermeture: '2010-05-31' },
    ] }] });
  assert.equal(r.total, 1);
  const e = r.entreprises[0];
  assert.equal(e.libelleActivite, 'Boulangerie et boulangerie-pâtisserie');
  assert.equal(e.etablissements.length, 1, 'le siège n’est pas répété');
  assert.equal(e.etablissements[0].actif, false);
  assert.equal(e.nbOuverts, 2);
  const p = E.lireEntreprise({ siren: '123456782', nom_complet: '[NON-DIFFUSIBLE]', statut_diffusion: 'P', etat_administratif: 'C', siege: { adresse: '[NON-DIFFUSIBLE]' } });
  assert.equal(p.nom, '');
  assert.equal(p.siege.adresse, '');
  assert.equal(p.actif, false);
  assert.equal(p.diffusionPartielle, true);
  assert.equal(E.siretLisible('50778893300012'), '507 788 933 00012');
});

test('rappels : GTIN, variantes et filtres (comme l’appli Rappels produits)', () => {
  assert.equal(R.gtinValide('3527480143494'), true);
  assert.equal(R.gtinValide('3527480143495'), false);
  assert.equal(R.gtinValide('036000291452'), true, 'UPC-A');
  assert.deepEqual(R.variantes('036000291452'), ['036000291452', '0036000291452']);
  assert.deepEqual(R.variantes('0036000291452'), ['0036000291452', '036000291452']);
  assert.equal(R.canonique('036000291452'), R.canonique('0036000291452'));
  assert.deepEqual(R.filtresGtin('3527480143494'), ['search(identification_produits, "3527480143494")', '"3527480143494"']);
  assert.equal(R.filtresMots('lait "infantile\\')[0], 'search(libelle, "lait infantile") OR search(marque_produit, "lait infantile") OR search(modeles_ou_references, "lait infantile")');
  assert.equal(R.filtreCategorie('alimentation'), 'categorie_produit = "alimentation"');
  assert.equal(R.filtreCategorie('x" OR 1=1'), '', 'catégorie hors liste refusée');
  assert.equal(R.combiner('a', '', 'b'), '(a) AND (b)');
  assert.equal(R.combiner('', 'b'), 'b');
  const u = R.urlRappels({ where: 'x = "y"', decalage: 20 });
  assert.ok(u.startsWith('https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets/rappelconso-v2-gtin-espaces/records?select='));
  assert.ok(u.includes('&where=x%20%3D%20%22y%22&order_by=date_publication%20desc&limit=20&offset=20'));
});

test('rappels : lecture d’une fiche réelle', () => {
  const { total, rappels } = R.lireReponse({ total_count: 2, results: [{
    numero_fiche: '2024-03-0058', libelle: 'tourte bouchée à la reine 600g', marque_produit: 'produits de la cigogne', categorie_produit: 'alimentation',
    sous_categorie_produit: 'plats préparés et snacks', date_publication: '2024-03-06T14:19:34+00:00', motif_rappel: "anomalie d'étiquetage du produit",
    risques_encourus: "anomalie d'étiquetage", conduites_a_tenir_par_le_consommateur: 'ne plus consommer|rapporter le produit au point de vente',
    identification_produits: ['3527480143494$108$date limite de consommation$2023-03-20$', '$6 3130348$$$'],
    date_de_fin_de_la_procedure_de_rappel: '2024-04-02', lien_vers_la_fiche_rappel: 'https://rappel.conso.gouv.fr/fiche-rappel/13985/interne',
    modeles_ou_references: 'tourte 600g ¤ tourte 300g',
  }] });
  assert.equal(total, 2);
  const r = rappels[0];
  assert.equal(r.titre, 'Tourte bouchée à la reine 600g');
  assert.deepEqual(r.conduites, ['Ne plus consommer', 'Rapporter le produit au point de vente']);
  assert.deepEqual(r.references, ['tourte 600g', 'tourte 300g']);
  assert.deepEqual(r.identifiants[0], { gtin: '3527480143494', brut: '', lot: '108', typeDate: 'date limite de consommation', date: '2023-03-20', dateFin: '' });
  assert.equal(r.identifiants[1].lot, '6 3130348');
  assert.equal(R.couvreGtin(r, '03527480143494'), true);
  assert.equal(R.couvreGtin(r, '3527480143495'), false);
  assert.equal(R.procedureTerminee(r, '2026-12-10'), true);
  assert.equal(R.lireRappel({ libelle: 'x', lien_vers_la_fiche_rappel: 'javascript:alert(1)' }).lien, '', 'lien hors de rappel.conso.gouv.fr refusé');
});

test('communes : saisie et adresses d’appel', () => {
  assert.deepEqual(C.analyserSaisie('79 230'), { type: 'cp', valeur: '79230' });
  assert.deepEqual(C.analyserSaisie('2b'), { type: 'dep', valeur: '2B' });
  assert.deepEqual(C.analyserSaisie('974'), { type: 'dep', valeur: '974' });
  assert.equal(C.analyserSaisie('792').type, 'incomplet');
  assert.equal(C.analyserSaisie('Niort').type, 'nom');
  assert.equal(C.analyserSaisie('y').type, 'court');
  assert.equal(C.urlCommunes({ type: 'cp', valeur: '79230' }), 'https://geo.api.gouv.fr/communes?codePostal=79230&fields=nom%2Ccode%2CcodesPostaux%2Cpopulation%2Cdepartement%2Cregion');
  assert.ok(C.urlCommunes({ type: 'nom', valeur: 'Saint Martin' }).includes('nom=Saint%20Martin&fields='));
});

test('communes : lecture, tri et codes postaux affichés', () => {
  const l = C.lireCommunes([
    { nom: 'Fors', code: '79125', codesPostaux: ['79230'], population: 1780, departement: { code: '79', nom: 'Deux-Sèvres' }, region: { code: '75', nom: 'Nouvelle-Aquitaine' } },
    { nom: 'Aiffres', code: '79003', codesPostaux: ['79230'], population: 5419, departement: { code: '79', nom: 'Deux-Sèvres' }, region: { code: '75', nom: 'Nouvelle-Aquitaine' } },
  ], { type: 'cp' });
  assert.deepEqual(l.map((c) => c.nom), ['Aiffres', 'Fors']);
  assert.deepEqual(C.codesAffiches({ codesPostaux: ['97200', '97234'] }, '97234'), ['97234', '97200']);
  assert.equal(C.nombreLisible(5419).replace(/\s/g, ' '), '5 419');
});

test('jours fériés : calcul local (repli) par zone', () => {
  assert.equal(F.cleDate(F.paques(2027)), '2027-03-28');
  const m = F.feriesLocaux(2027, 'metropole');
  assert.equal(m.size, 11);
  assert.equal(m.get('2027-05-17').cle, 'lundi_pentecote');
  const a = F.feriesLocaux(2027, 'alsace-moselle');
  assert.equal(a.size, 13);
  assert.equal(a.get('2027-03-26').cle, 'vendredi_saint');
  assert.equal(F.feriesLocaux(2026, 'la-reunion').get('2026-12-20').cle, 'abolition');
  assert.equal(F.feriesLocaux(2026, 'mayotte').get('2026-04-27').cle, 'abolition');
  assert.equal(F.urlFeries('alsace-moselle', 2027), 'https://calendrier.api.gouv.fr/jours-feries/alsace-moselle/2027.json');
  assert.equal(F.urlFeries('inconnue', 2027), 'https://calendrier.api.gouv.fr/jours-feries/metropole/2027.json');
});

test('jours fériés : réponse de l’API, même résultat que le calcul local', () => {
  const api = F.lireFeriesApi({ '2027-01-01': '1er janvier', '2027-03-26': 'Vendredi saint', '2027-03-29': 'Lundi de Pâques', '2027-05-01': '1er mai', '2027-05-06': 'Ascension', '2027-05-08': '8 mai', '2027-05-17': 'Lundi de Pentecôte', '2027-07-14': '14 juillet', '2027-08-15': 'Assomption', '2027-11-01': 'Toussaint', '2027-11-11': '11 novembre', '2027-12-25': 'Jour de Noël', '2027-12-26': '2ème jour de Noël' }, 2027);
  assert.equal(api.get('2027-12-26').nom, '2ème jour de Noël');
  assert.deepEqual([...api.keys()], [...F.feriesLocaux(2027, 'alsace-moselle').keys()]);
  assert.equal(F.lireFeriesApi('<html>', 2027), null);
  assert.equal(F.lireFeriesApi({}, 2027), null);
  const d = new Date(Date.UTC(2027, 0, 1)), f = new Date(Date.UTC(2027, 11, 31));
  const parApi = F.compter(d, f, () => api), local = F.compter(d, f, (y) => F.feriesLocaux(y, 'alsace-moselle'));
  assert.equal(parApi.ouvres, local.ouvres);
  assert.equal(parApi.ouvres, 253, '261 jours de semaine moins 8 fériés en semaine');
  assert.equal(F.cleDate(F.ajouter(new Date(Date.UTC(2027, 4, 7)), 1, () => api)), '2027-05-10', 'le 8 mai est un samedi');
  assert.deepEqual(F.anneesUtiles(new Date(Date.UTC(2026, 11, 1)), new Date(Date.UTC(2028, 0, 1))), [2026, 2027, 2028]);
});

test('entreprise : NAF 2025, tranche d’effectif, TVA publiée ou calculée (comme Truelle)', () => {
  const e = E.lireEntreprise({ siren: '552032534', nom_complet: 'DANONE', nom_raison_sociale: 'DANONE', etat_administratif: 'A',
    activite_principale: '70.10Z', activite_principale_naf25: '70.10Y', tranche_effectif_salarie: '42', annee_tranche_effectif_salarie: '2024',
    tva: ['FR27552032534'], siege: { siret: '55203253400703', numero_voie: '59', type_voie: 'RUE', libelle_voie: 'LA FAYETTE', code_postal: '75009', libelle_commune: 'PARIS', etat_administratif: 'A', est_siege: true } });
  assert.equal(e.libelleActivite2025, 'Activités des sièges sociaux');
  assert.equal(e.libelleTranche, '1 000 à 1 999 salariés');
  assert.equal(e.anneeTranche, '2024');
  assert.deepEqual([e.tva, e.tvaOrigine], ['FR27552032534', 'api']);
  assert.equal(E.blocCoordonnees(e), 'DANONE\n59 RUE LA FAYETTE\n75009 PARIS\nSIRET : 552 032 534 00703\nN° TVA : FR27552032534');
  const ei = E.lireEntreprise({ siren: '934806480', nom_complet: 'RAHMOUNI MOHAMED (CONSULTANT WEB)', tranche_effectif_salarie: 'NN', tva: null });
  assert.deepEqual([ei.tva, ei.tvaOrigine], ['FR72934806480', 'calcul'], 'même calcul que l’outil numéro de TVA');
  assert.equal(ei.libelleTranche, 'Pas de salarié déclaré');
  assert.equal(E.libelleNaf2025('73.30Y'), 'Activités de relations publiques et de communication');
  assert.equal(E.naf2025EnVigueur('2026-12-31'), false);
  assert.equal(E.naf2025EnVigueur('2027-01-01'), true);
});

test('entreprise : établissement demandé par SIRET, actif seulement si l’entreprise l’est aussi', () => {
  const r = { siren: '552032534', etat_administratif: 'A', siege: { siret: '55203253400703', etat_administratif: 'A', est_siege: true },
    matching_etablissements: [{ siret: '55203253400646', adresse: '17 BOULEVARD HAUSSMANN 75009 PARIS', code_postal: '75009', libelle_commune: 'PARIS', etat_administratif: 'F', date_fermeture: '2025-08-19' }] };
  const e = E.lireEntreprise(r, '55203253400646');
  assert.equal(e.cherche.siret, '55203253400646');
  assert.equal(e.cherche.actif, false);
  assert.deepEqual(e.cherche.parties, { voie: '17 BOULEVARD HAUSSMANN', codePostal: '75009', commune: 'PARIS' }, 'voie tirée de l’adresse d’un bloc');
  const fermee = E.lireEntreprise({ ...r, etat_administratif: 'C' }, '55203253400703');
  assert.equal(fermee.cherche.actif, false, 'établissement ouvert d’une entreprise cessée');
  assert.equal(E.lireEntreprise(r).cherche, null);
  assert.deepEqual(E.adresseEnParties({ numero_voie: '[ND]', libelle_voie: '[ND]', code_postal: '79000', libelle_commune: 'NIORT' }), { voie: '', codePostal: '79000', commune: 'NIORT' });
});

test('rappels : lots publiés et verdict par code-barres (comme l’appli)', () => {
  assert.equal(R.normaliserLot(' Lot 42922 '), '42922');
  assert.equal(R.normaliserLot('n° lot 27/11/2026'), '27112026');
  assert.deepEqual(R.lotsPublies('26211006 et 26211005'), ['26211006', '26211005']);
  assert.deepEqual(R.lotsPublies('1 16 04 25 / 1 29 04 25'), ['1160425', '1290425']);
  assert.deepEqual(R.lotsPublies('tous les lots'), []);
  const fiche = (lignes) => R.lireRappel({ libelle: 'x', identification_produits: lignes });
  const a = fiche(['3760190831057$446079$date limite de consommation$2026-11-23$2026-11-26']);
  assert.deepEqual([a.identifiants[0].date, a.identifiants[0].dateFin], ['2026-11-23', '2026-11-26']);
  assert.equal(R.verdictCode([a], '3760190831057', '446 079').verdict, 'lot_rappele');
  assert.equal(R.verdictCode([a], '3760190831057', '44607').verdict, 'lot_a_verifier', 'un début de lot ne suffit jamais');
  const sansLot = R.verdictCode([a], '3760190831057');
  assert.deepEqual([sansLot.verdict, sansLot.lotTape], ['lot_a_verifier', false], 'sans lot, jamais « concerné »');
  assert.equal(R.verdictCode([a], '3527480143494', '446079').verdict, 'aucun_rappel');
  const tous = R.verdictCode([fiche(['3770017360356$tous les lots$date de durabilité minimale$2028-11-19$'])], '3770017360356');
  assert.deepEqual([tous.verdict, tous.tousLesLots], ['lot_rappele', true]);
  const plage = fiche(['0202089000005$299 à 331 inclus$date limite de consommation$2026-10-26$2026-12-09']);
  assert.equal(R.verdictCode([plage], '0202089000005', '300').verdict, 'lot_a_verifier', 'une plage reste à vérifier');
  assert.equal(fiche(['$tous les lots$non concerné$$']).identifiants[0].typeDate, '');
});

test('communes : département d’un code postal sans appel', () => {
  assert.deepEqual(C.departementDuCodePostal('79 230'), { code: '79', sur: true });
  assert.deepEqual(C.departementDuCodePostal('97400'), { code: '974', sur: true });
  assert.deepEqual(C.departementDuCodePostal('20000'), { code: '2A', sur: false });
  assert.deepEqual(C.departementDuCodePostal('20200'), { code: '2B', sur: false });
  assert.equal(C.departementDuCodePostal('98000'), null, 'Monaco');
  assert.equal(C.departementDuCodePostal('7923'), null);
});

test('jours fériés : jour ouvré suivant (échéance qui glisse)', () => {
  const fr = (y) => F.feriesLocaux(y, 'metropole');
  assert.equal(F.cleDate(F.jourOuvreSuivant(new Date(Date.UTC(2027, 4, 1)), fr)), '2027-05-03', '1er mai 2027 un samedi');
  assert.equal(F.cleDate(F.jourOuvreSuivant(new Date(Date.UTC(2027, 4, 17)), fr)), '2027-05-18', 'lundi de Pentecôte');
  assert.equal(F.cleDate(F.jourOuvreSuivant(new Date(Date.UTC(2027, 4, 18)), fr)), '2027-05-18');
  assert.equal(F.cleDate(F.jourOuvreSuivant(new Date(Date.UTC(2027, 4, 1)), fr, true)), '2027-05-03', 'samedi férié : le dimanche ne compte pas, ouvrable suivant le lundi');
});
