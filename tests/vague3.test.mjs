// Essais des briques pures de la vague 3 : Factur-X créée, jours fériés, pénalités.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DOMParser } from '@xmldom/xmldom';
import { construireXml, calculerTotaux, versCentimes } from '../src/commun/facturx-creer.js';
import { lireCii, controler } from '../src/commun/facture.js';

const base = {
  type: '380', numero: 'FA-2026-0100', date: '2026-12-07', echeance: '2027-01-06', conditions: 'Paiement à 30 jours.',
  vendeur: { nom: 'Menuiserie Exemple & Fils', siren: '123456782', tva: 'FR11123456782', adresse: '1 rue de l’Essai', cp: '79000', ville: 'Niort', pays: 'FR', email: 'contact@exemple.fr' },
  acheteur: { nom: 'Client <Fictif> SARL', siren: '987654324', adresse: '2 avenue du Test', cp: '17000', ville: 'La Rochelle', pays: 'FR', email: 'compta@client.fr' },
  iban: 'FR76 3000 6000 0112 3456 7890 189',
  lignes: [{ nom: 'Pose de fenêtre', quantite: 2, prix: 40000, taux: 20 }, { nom: 'Déplacement', quantite: 1.5, prix: 3333, taux: 20 }, { nom: 'Livre', quantite: 1, prix: 1999, taux: 5.5 }],
};
const lire = (x) => lireCii(new DOMParser().parseFromString(x, 'text/xml'));

test('totaux en centimes', () => {
  const t = calculerTotaux(base.lignes);
  assert.equal(t.ht, 80000 + 5000 + 1999);
  assert.equal(t.ventilation.length, 2);
  assert.equal(t.tva, Math.round(85000 * 0.2) + Math.round(1999 * 0.055));
  assert.equal(versCentimes('1 234,5'), 123450);
});

test('Factur-X normale : relue sans erreur', () => {
  const f = lire(construireXml(base));
  assert.equal(f.numero, 'FA-2026-0100');
  assert.equal(f.acheteur.nom, 'Client <Fictif> SARL');
  const r = controler(f, { nomPiece: 'factur-x.xml', xmp: '<fx:ConformanceLevel>EN 16931</fx:ConformanceLevel>' });
  assert.deepEqual(r.controles.filter((c) => c.statut === 'erreur').map((c) => c.id), []);
  assert.deepEqual(r.controles.filter((c) => c.statut === 'avert').map((c) => c.id), []);
});

test('franchise en base : catégorie E, motif, TVA nulle', () => {
  const x = construireXml({ ...base, regime: 'franchise', vendeur: { ...base.vendeur, tva: '' } });
  assert.ok(x.includes('VATEX-FR-FRANCHISE') && x.includes('schemeID="FC"'));
  const f = lire(x);
  assert.equal(f.totaux.tva, '0.00');
  assert.deepEqual(controler(f, {}).controles.filter((c) => c.statut === 'erreur').map((c) => c.id), []);
});

test('xlsx : nombres et textes', async () => {
  const { enNombre, classeur } = await import('../src/commun/xlsx.js');
  assert.equal(enNombre('1 234,56'), 1234.56);
  assert.equal(enNombre('12,5'), 12.5);
  assert.equal(enNombre('1,234.5', '.'), 1234.5);
  assert.equal(enNombre('007'), null);
  assert.equal(enNombre('79000'), 79000);
  assert.equal(enNombre('06 12 34 56 78'), null);
  assert.equal(enNombre('2026-12-07'), null);
  const { unzipSync, strFromU8 } = await import('fflate');
  const z = unzipSync(classeur([['Nom', 'Prix'], ['Café <noir>', '2,50']]));
  const f = strFromU8(z['xl/worksheets/sheet1.xml']);
  assert.ok(f.includes('Café &lt;noir&gt;') && f.includes('<v>2.5</v>'));
});

