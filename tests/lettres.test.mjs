// Lettres de relance : pénalités identiques à l'outil penalites-de-retard, particulier sans 40 €, plusieurs factures, champs vides, Word.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { unzipSync, zipSync, strToU8, strFromU8 } from 'fflate';
import { DOMParser } from '@xmldom/xmldom';
import { calculer, UTC } from '../src/commun/penalites.js';
import { calculerMontants, construireLettre, enTexte, fichiersDocx, centimes, VIDE } from '../src/commun/lettres-relance.js';

const base = {
  niveau: 'relance2', debiteur: 'pro', dateLettre: '2026-12-11', delai: 8, taux: 'legal', ville: 'Niort',
  creancier: { nom: 'Menuiserie Exemple', adresse: '1 rue de l’Essai\n79000 Niort', siret: '12345678200017' },
  debiteurNom: 'Client Fictif SARL', debiteurAdresse: '2 avenue du Test\n17000 La Rochelle',
  factures: [{ numero: 'FA-2026-101', date: '2026-09-01', echeance: '2026-10-01', montant: 240000 }],
};

test('montants en centimes', () => {
  assert.equal(centimes('2 400,50'), 240050);
  assert.equal(centimes('abc'), null);
});

test('pénalités = le calcul de l’outil penalites-de-retard, + 40 € par facture', () => {
  const m = calculerMontants(base);
  const attendu = calculer(240000, UTC('2026-10-01'), UTC('2026-12-11'), 'legal').penalites;
  assert.equal(m.penalites, attendu);
  assert.ok(attendu > 0);
  assert.equal(m.indemnites, 4000);
  assert.equal(m.total, 240000 + attendu + 4000);
  assert.equal(m.dateLimite, '2026-12-19');
});

test('particulier : pas d’indemnité de 40 €, pas de pénalités commerciales, intérêts au taux légal à la mise en demeure', () => {
  const d = { ...base, debiteur: 'particulier', niveau: 'demeure' };
  const m = calculerMontants(d);
  assert.equal(m.indemnites, 0);
  assert.equal(m.penalites, 0);
  assert.equal(m.total, 240000);
  const l = construireLettre(d);
  const texte = enTexte(d, l);
  assert.ok(!texte.includes('40 €'));
  assert.match(texte, /1344-1 du Code civil/);
  assert.equal(l.mention, 'Lettre recommandée avec accusé de réception');
});

test('1re relance : rappel des pénalités sans les réclamer', () => {
  const m = calculerMontants({ ...base, niveau: 'relance1' });
  assert.equal(m.total, 240000);
  assert.match(enTexte({ ...base, niveau: 'relance1' }, construireLettre({ ...base, niveau: 'relance1' })), /L441-10/);
});

test('plusieurs factures : total juste', () => {
  const d = { ...base, factures: [...base.factures, { numero: 'FA-2026-115', date: '2026-10-10', echeance: '2026-11-09', montant: 99999 }] };
  const m = calculerMontants(d);
  assert.equal(m.principal, 339999);
  assert.equal(m.indemnites, 8000);
  assert.equal(m.total, m.principal + m.lignes[0].penalites + m.lignes[1].penalites + 8000);
  assert.match(construireLettre(d).objet, /factures n° FA-2026-101, FA-2026-115/);
});

test('champ oublié : « … » dans le texte et alerte', () => {
  const d = { ...base, creancier: { nom: '', adresse: '' }, factures: [{ numero: '', date: '', echeance: '', montant: null }] };
  const l = construireLettre(d);
  assert.ok(l.manquants.includes('creancier_nom') && l.manquants.includes('facture_1_numero') && l.manquants.includes('facture_1_echeance'));
  const t = enTexte(d, l);
  assert.ok(t.includes(VIDE));
  assert.ok(!/undefined|null|NaN/.test(t));
  assert.equal(construireLettre(base).manquants.length, 0);
});

test('les trois niveaux disent des choses différentes', () => {
  const textes = ['relance1', 'relance2', 'demeure'].map((niveau) => enTexte({ ...base, niveau }, construireLettre({ ...base, niveau })));
  assert.equal(new Set(textes).size, 3);
  assert.match(textes[2], /mets en demeure/);
  assert.match(textes[2], /injonction de payer/);
});

test('fichier Word : XML bien formé, texte présent', () => {
  const d = { ...base, iban: 'FR76 3000 6000 0112 3456 7890 189', creancier: { ...base.creancier, nom: 'A & B <Menuiserie>' } };
  const f = fichiersDocx(d, construireLettre(d));
  const zip = zipSync(Object.fromEntries(Object.entries(f).map(([k, v]) => [k, strToU8(v)])));
  const xml = strFromU8(unzipSync(zip)['word/document.xml']);
  let erreurs = 0;
  new DOMParser({ onError: () => { erreurs++; } }).parseFromString(xml, 'text/xml');
  assert.equal(erreurs, 0);
  assert.ok(xml.includes('A &amp; B &lt;Menuiserie&gt;') && xml.includes('FR76 3000'));
});
