// Contrôle des taux (janvier et juillet) : compare notre calcul de salaire (règles modele-social dans le paquet)
// à l'API officielle de l'URSSAF. Rien n'est changé tout seul : on lit l'écart, on met à jour à la main, on relance les tests.
// Usage : node scripts/controle-taux.mjs            → tableau des écarts
//         node scripts/controle-taux.mjs --ecrire   → réécrit tests/salaire-attendu.json avec les valeurs de l'API
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { writeFileSync } from 'node:fs';
import { chargerMoteur, calculerSalaire, situation } from '../src/commun/salaire.js';
import { CAS_SALAIRE } from '../tests/salaire-cas.mjs';

const API = 'https://mon-entreprise.urssaf.fr/api/v1/evaluate';
const SORTIES = {
  netAvantImpot: 'salarié . rémunération . net . à payer avant impôt',
  netApresImpot: 'salarié . rémunération . net . payé après impôt',
  cout: 'salarié . coût total employeur',
  brut: 'salarié . contrat . salaire brut',
};

const e = await chargerMoteur();
const attendu = {};
let ecarts = 0;
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
async function demander(cas) {
  // L'API limite le nombre d'appels : une pause entre deux cas, et on réessaie après un refus « Too Many Requests ».
  for (let essai = 0; essai < 5; essai++) {
    await pause(essai ? 15000 : 3000);
    const r = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ situation: situation(cas.p), expressions: Object.values(SORTIES).map((x) => ({ valeur: x, unité: '€/mois' })) }) });
    if (r.status !== 429) return r.json();
  }
  return { erreur: 'trop de refus' };
}
for (const cas of CAS_SALAIRE) {
  const j = await demander(cas);
  if (!j.evaluate) { console.error(cas.nom, JSON.stringify(j).slice(0, 300)); process.exitCode = 1; continue; }
  const api = Object.fromEntries(Object.keys(SORTIES).map((k, i) => [k, Math.round(j.evaluate[i].nodeValue * 100) / 100]));
  const local = calculerSalaire(e, cas.p);
  attendu[cas.nom] = api;
  const diff = Object.keys(api).filter((k) => Math.abs(api[k] - local[k]) > 0.01);
  if (diff.length) ecarts++;
  console.log(`${diff.length ? 'ÉCART' : 'ok   '}  ${cas.nom.padEnd(34)} API net ${api.netAvantImpot} coût ${api.cout} | local net ${local.netAvantImpot} coût ${local.cout}`);
}
if (process.argv.includes('--ecrire')) {
  writeFileSync('tests/salaire-attendu.json', JSON.stringify({ releve: new Date().toISOString().slice(0, 10), source: API, cas: attendu }, null, 2) + '\n');
  console.log('tests/salaire-attendu.json réécrit.');
}
console.log(ecarts ? `${ecarts} cas en écart : mettre à jour modele-social, relancer les tests.` : 'Aucun écart.');
