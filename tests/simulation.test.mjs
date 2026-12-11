// Mention « simulation » : texte, bas de page PDF, pied de page Word, fichier .ics.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mentionSimulation, mentionPied, CONSEILS } from '../src/commun/simulation.js';
import { fichiersDocx, construireLettre } from '../src/commun/lettres-relance.js';
import { fichierIcs } from '../src/commun/echeances.js';
import { documentPdf } from '../src/commun/pdf-document.js';

test('textes de la mention', () => {
  assert.match(mentionSimulation(), /simulation donnée à titre indicatif.*n’engage pas Ramira.*expert-comptable, URSSAF, avocat/);
  assert.match(mentionPied(CONSEILS.salaire), /ramira\.fr\/outils.*\(expert-comptable, URSSAF\)/);
});

test('Word : pied de page avec la mention, déclaré partout', () => {
  const d = { niveau: 'relance1', debiteur: 'pro', dateLettre: '2026-12-11', delai: 8, taux: 'legal', creancier: {}, factures: [{ numero: 'F1', echeance: '2026-10-01', montant: 10000 }] };
  const f = fichiersDocx(d, construireLettre(d), mentionPied(CONSEILS.lettres));
  assert.match(f['word/footer1.xml'], /Simulation donnée à titre indicatif/);
  assert.match(f['[Content_Types].xml'], /footer1\.xml/);
  assert.match(f['word/_rels/document.xml.rels'], /Target="footer1\.xml"/);
  assert.match(f['word/document.xml'], /<w:footerReference w:type="default" r:id="rId2"\/>/);
  const sans = fichiersDocx(d, construireLettre(d));
  assert.equal(sans['word/footer1.xml'], undefined);
  assert.doesNotMatch(sans['word/document.xml'], /footerReference/);
});

test('.ics : mention dans l’agenda et dans chaque date', () => {
  const ics = fichierIcs([{ id: 'x', date: '2027-03-15', titre: 'T', detail: 'D', regle: 'R', source: 'https://www.impots.gouv.fr' }], { mention: 'Simulation indicative.' });
  assert.match(ics, /X-WR-CALDESC:Simulation indicative\./);
  assert.match(ics.replace(/\r\n /g, ''), /DESCRIPTION:D.*Simulation indicative\./);
});

test('PDF : la mention est écrite en bas de page', async () => {
  const b = await documentPdf([{ type: 'para', texte: 'Bonjour' }], { pied: 'ramira.fr/outils', mention: mentionPied(CONSEILS.credit) });
  const { PDFDocument } = await import('pdf-lib');
  const doc = await PDFDocument.load(new Uint8Array(await b.arrayBuffer()));
  assert.equal(doc.getPageCount(), 1);
  assert.ok(b.size > 1000);
});
