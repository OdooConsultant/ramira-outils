// Essais des briques pures de la vague 2 : codes-barres, contenus de QR, mots de passe.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleGs1, preparerGs1, barresEan13, barresEan8, barresCode128 } from '../src/commun/codebarres.js';
import { texteWifi, texteVcard, texteSepa, referenceRfValide } from '../src/commun/donnees-qr.js';
import { NB_MOTS, mot } from '../src/commun/mots.js';

test('clé GS1', () => {
  assert.equal(cleGs1('400638133393'), '1'); // 4006381333931
  assert.equal(cleGs1('9638507'), '4'); // EAN-8 96385074
  assert.deepEqual(preparerGs1('ean13', '400638133393'), { code: '4006381333931', ajoute: true });
  assert.throws(() => preparerGs1('ean13', '4006381333932'), (e) => e.code === 'cle' && e.attendu === '1');
});

test('EAN-13 et EAN-8 : longueur des barres', () => {
  assert.equal(barresEan13('4006381333931').length, 95);
  assert.equal(barresEan8('96385074').length, 67);
  // Premier chiffre 4 → parité LGLLGG ; le chiffre 0 en L = 0001101.
  assert.ok(barresEan13('4006381333931').startsWith('101' + '0001101'));
});

test('Code 128 : motifs, clé et longueur', () => {
  const b = barresCode128('RAMIRA');
  // départ (11) + 6 caractères (11) + clé (11) + arrêt (13)
  assert.equal(b.length, 11 * 8 + 13);
  assert.ok(b.endsWith('1100011101011'));
  assert.equal(barresCode128('123456').length, 11 * 5 + 13); // jeu C : 3 paires
  assert.throws(() => barresCode128('é'), (e) => e.code === 'caractere');
});

test('Wi-Fi, vCard, SEPA', () => {
  assert.equal(texteWifi({ ssid: 'Mon;Réseau', mdp: 'a:b', securite: 'WPA' }), 'WIFI:T:WPA;S:Mon\\;Réseau;P:a\\:b;;');
  assert.ok(texteVcard({ nom: 'Martin', prenom: 'Léa', email: 'lea@exemple.fr' }).includes('FN:Léa Martin'));
  assert.ok(referenceRfValide('RF18 5390 0754 7034'));
  assert.ok(!referenceRfValide('RF19 5390 0754 7034'));
  const s = texteSepa({ nom: 'Ramira', iban: 'FR76 3000 6000 0112 3456 7890 189', montant: '12.5', reference: 'Facture 2026-001' });
  assert.equal(s, 'BCD\n002\n1\nSCT\n\nRamira\nFR7630006000011234567890189\nEUR12.50\n\n\nFacture 2026-001');
});

test('mots prononçables : tous différents', () => {
  const vus = new Set();
  for (let i = 0; i < 20000; i++) vus.add(mot(i));
  assert.equal(vus.size, 20000);
  assert.ok(NB_MOTS > 700000);
});
