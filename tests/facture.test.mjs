// Essais du vérificateur Factur-X sur des fichiers fictifs (node --test tests/).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DOMParser } from '@xmldom/xmldom';
import { lireCii, controler } from '../src/commun/facture.js';
const lire = (n) => new DOMParser().parseFromString(fs.readFileSync(new URL(`./fichiers/${n}`, import.meta.url), 'utf8'), 'text/xml');
test('Factur-X correcte : aucune erreur', () => {
  const f = lireCii(lire('facturx-correcte.xml'));
  assert.equal(f.numero, 'FA-2026-0042');
  const r = controler(f, { nomPiece: 'factur-x.xml', xmp: { profil: 'EN 16931' } });
  const erreurs = r.controles.filter((c) => c.statut === 'erreur');
  assert.deepEqual(erreurs.map((c) => c.id), []);
});
test('Total TTC faux : erreur détectée', () => {
  const r = controler(lireCii(lire('facturx-total-faux.xml')), { nomPiece: 'factur-x.xml' });
  assert.ok(r.controles.some((c) => c.statut === 'erreur' && /ttc|net_a_payer/.test(c.id)));
});
test('XMP : le niveau « EN 16931 » (avec espace) est bien lu', () => {
  const f = lireCii(lire('facturx-correcte.xml'));
  const r = controler(f, { nomPiece: 'factur-x.xml', xmp: '<fx:ConformanceLevel>EN 16931</fx:ConformanceLevel>' });
  assert.equal(r.controles.find((c) => c.id === 'xmp').statut, 'ok');
});
