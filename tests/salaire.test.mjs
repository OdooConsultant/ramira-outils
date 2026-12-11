// Salaire brut, net et coût employeur : nos 10 cas comparés aux valeurs relevées sur l'API officielle de l'URSSAF.
// Relevé : tests/salaire-attendu.json (node scripts/controle-taux.mjs --ecrire). Aucun appel réseau ici.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chargerMoteur, calculerSalaire, situation, horsPeriode } from '../src/commun/salaire.js';
import { CAS_SALAIRE } from './salaire-cas.mjs';

const attendu = JSON.parse(readFileSync(new URL('./salaire-attendu.json', import.meta.url), 'utf8')).cas;
const e = await chargerMoteur();

for (const cas of CAS_SALAIRE) {
  test(`salaire : ${cas.nom} = simulateur officiel`, () => {
    const r = calculerSalaire(e, cas.p);
    const a = attendu[cas.nom];
    assert.ok(a, 'valeur officielle relevée');
    for (const k of ['brut', 'netAvantImpot', 'netApresImpot', 'cout']) assert.ok(Math.abs(r[k] - a[k]) <= 0.01, `${k} : ${r[k]} au lieu de ${a[k]}`);
  });
}

test('salaire : le détail des lignes tombe juste', () => {
  for (const cas of CAS_SALAIRE) {
    const r = calculerSalaire(e, cas.p);
    const somme = (l) => Math.round(l.reduce((s, x) => s + x.montant, 0) * 100) / 100;
    assert.ok(Math.abs(somme(r.salarie) - r.cotisationsSalarie) < 0.011, cas.nom);
    assert.ok(Math.abs(somme(r.employeur) - r.cotisationsEmployeur) < 0.011, cas.nom);
    assert.ok(Math.abs(r.brutTotal + r.cotisationsEmployeur - r.cout) < 0.02, `${cas.nom} : brut + cotisations patronales = coût`);
  }
});

test('salaire : CDD → indemnité de fin de contrat, cadre → APEC', () => {
  const cdd = calculerSalaire(e, CAS_SALAIRE.find((c) => c.p.contrat === 'CDD').p);
  assert.ok(cdd.indemnitesCdd > 0);
  const cadre = calculerSalaire(e, CAS_SALAIRE.find((c) => c.nom === '3500 brut cadre').p);
  assert.ok(cadre.salarie.some((l) => /APEC/.test(l.libelle)));
});

test('salaire : situation sans taux d’impôt = taux neutre ; avec taux = taux personnalisé', () => {
  assert.equal(situation({ montant: 2000, entree: 'brut' })['impôt . méthode de calcul'], "'taux neutre'");
  const s = situation({ montant: 2000, entree: 'brut', tauxImpot: 4.2 });
  assert.equal(s['impôt . taux personnalisé'], '4.2 %');
  const r = calculerSalaire(e, { montant: 2000, entree: 'brut', tauxImpot: 10, effectif: 'moins-11', contrat: 'CDI' });
  assert.ok(Math.abs(r.netApresImpot - (r.netAvantImpot - r.impot)) < 0.02);
});

test('salaire : alerte quand les règles ne couvrent plus la date', () => {
  assert.equal(horsPeriode(new Date('2026-12-11')), false);
  assert.equal(horsPeriode(new Date('2027-01-02')), true);
});
