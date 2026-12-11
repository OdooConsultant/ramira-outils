// Crédit et leasing professionnel : cas chiffrés connus.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mensualite, calculerCredit, loyerLeasing, calculerLeasing, comparer, tauxEffectif, enCsv } from '../src/commun/credit.js';

const proche = (a, b, e = 0.01) => assert.ok(Math.abs(a - b) <= e, `${a} au lieu de ${b}`);

test('20 000 € à 5 % sur 60 mois = 377,42 € par mois', () => {
  proche(mensualite(20000, 0.05 / 12, 60), 377.42, 0.005);
  const r = calculerCredit({ montant: 20000, tauxAnnuel: 5, duree: 60 });
  assert.equal(r.mensualite, 377.42);
  assert.equal(r.lignes.length, 60);
  assert.equal(r.lignes[59].restant, 0);
  proche(r.interets, 377.42 * 60 - 20000, 0.5); // 2 645,48 € environ (arrondis mensuels)
  proche(r.lignes[0].interets, 83.33);
  proche(r.lignes[0].capital, 294.09);
});

test('taux zéro : capital divisé par la durée, aucun intérêt', () => {
  const r = calculerCredit({ montant: 12000, tauxAnnuel: 0, duree: 24 });
  assert.equal(r.mensualite, 500);
  assert.equal(r.interets, 0);
  assert.equal(r.teg, 0);
});

test('apport et frais : capital financé réduit, TEG au-dessus du taux nominal', () => {
  const sans = calculerCredit({ montant: 30000, apport: 5000, tauxAnnuel: 4, duree: 48 });
  assert.equal(sans.finance, 25000);
  proche(sans.teg, 4, 0.002); // sans frais ni assurance, le TEG = le taux nominal
  const avec = calculerCredit({ montant: 30000, apport: 5000, tauxAnnuel: 4, duree: 48, frais: 500 });
  assert.ok(avec.teg > 4.5, `TEG ${avec.teg}`);
  assert.equal(avec.coutTotal, avec.interets + 500);
});

test('assurance en % du capital et en euros', () => {
  const a = calculerCredit({ montant: 24000, tauxAnnuel: 3, duree: 36, assurance: { mode: 'pct', valeur: 0.36 } });
  assert.equal(a.assuranceMensuelle, 7.2);
  assert.equal(a.assurance, 259.2);
  const b = calculerCredit({ montant: 24000, tauxAnnuel: 3, duree: 36, assurance: { mode: 'euros', valeur: 10 } });
  assert.equal(b.assurance, 360);
  assert.ok(b.teg > 3);
});

test('différé de 6 mois : intérêts seuls, puis amortissement sur le reste', () => {
  const r = calculerCredit({ montant: 20000, tauxAnnuel: 6, duree: 60, differe: 6 });
  for (let k = 0; k < 6; k++) { assert.equal(r.lignes[k].capital, 0); assert.equal(r.lignes[k].interets, 100); }
  assert.equal(r.lignes[5].restant, 20000);
  proche(r.mensualite, mensualite(20000, 0.005, 54));
  assert.equal(r.lignes[59].restant, 0);
  proche(r.teg, 6, 0.002);
});

test('leasing sans valeur résiduelle, loyer en fin de mois = mensualité de crédit', () => {
  proche(loyerLeasing(20000, 0, 0, 0.05 / 12, 60), 377.42, 0.005);
  const r = calculerLeasing({ prix: 20000, duree: 60, tauxAnnuel: 5 });
  assert.equal(r.loyer, 377.42);
  proche(r.lignes[59].restant, 0, 0.02);
});

test('leasing avec premier loyer majoré et valeur résiduelle', () => {
  const t = 0.06 / 12;
  const r = calculerLeasing({ prix: 30000, premierLoyer: 3000, valeurResiduelle: 6000, duree: 48, tauxAnnuel: 6 });
  proche(r.loyer, ((27000 - 6000 * (1 + t) ** -48) * t) / (1 - (1 + t) ** -48));
  proche(r.lignes[47].restant, 6000, 0.05); // l'encours final = l'option d'achat
  assert.equal(r.totalAvecOption, Math.round((3000 + r.loyer * 48 + 6000) * 100) / 100);
});

test('leasing : loyer payé en début de mois = loyer de fin divisé par (1 + t)', () => {
  const t = 0.05 / 12;
  proche(loyerLeasing(20000, 0, 2000, t, 36, true), loyerLeasing(20000, 0, 2000, t, 36, false) / (1 + t), 1e-9);
  const r = calculerLeasing({ prix: 20000, valeurResiduelle: 2000, duree: 36, tauxAnnuel: 5, debut: true });
  proche(r.lignes[35].restant, 2000, 0.05);
});

test('comparaison crédit / leasing', () => {
  const c = calculerCredit({ montant: 20000, tauxAnnuel: 5, duree: 60 });
  const l = calculerLeasing({ prix: 20000, duree: 60, tauxAnnuel: 5, valeurResiduelle: 1000 });
  const k = comparer(c, l);
  assert.equal(k.credit.proprietaire, true);
  assert.ok(k.leasing.decaisseAvecOption > 20000);
});

test('TEG : recherche à 0,001 % près', () => {
  const m = mensualite(10000, 0.07 / 12, 36);
  assert.equal(tauxEffectif(10000, Array(36).fill(m)), 7);
});

test('CSV : point-virgule et virgule décimale', () => {
  assert.equal(enCsv(['Mois', 'Montant'], [[1, 377.42]]), '"Mois";"Montant"\r\n1,00;377,42\r\n');
});
