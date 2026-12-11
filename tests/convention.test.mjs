// « Ma convention collective en clair » : cas vérifiés à la main sur les textes officiels
// (articles relus sur code.travail.gouv.fr le 11/12/2026, service-public.gouv.fr F3053 et F19030).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import {
  anciennete, texteAnciennete, indemniteLegaleLicenciement, preavisLicenciementLegal, congesAcquis, indemniteConges,
  heuresSup, indemniteJournaliere, maintienLegal, delaiPrevenance, calendrierRupture, prorata, texteDuree, finDuree,
  date, iso, suivre, feuilles, feuilleSure, conventionPlus, lettreDemission, salaireReference, SMIC, IJSS,
} from '../src/commun/convention.js';
import { calculerIndemnite, salairesMensuels } from '../src/commun/convention-moteur.js';

test('ancienneté de date à date', () => {
  assert.deepEqual(anciennete('2016-01-01', '2026-01-01').totalMois, 120);
  const a = anciennete('2020-03-15', '2026-02-10'); // 15/01/2026 → 10/02/2026 = 26 jours
  assert.deepEqual([a.ans, a.mois, a.jours], [5, 10, 26]);
  assert.equal(texteAnciennete(a), '5 ans, 10 mois et 26 jours');
  assert.equal(anciennete('2026-02-10', '2026-01-01'), null);
});

test('préavis de licenciement de la loi (L. 1234-1)', () => {
  assert.equal(preavisLicenciementLegal(5), null);
  assert.equal(preavisLicenciementLegal(6).valeur, 1);
  assert.equal(preavisLicenciementLegal(23).valeur, 1);
  assert.equal(preavisLicenciementLegal(24).valeur, 2);
});

test('indemnité légale de licenciement (L. 1234-9, R. 1234-1, R. 1234-2, R. 1234-4)', () => {
  assert.equal(indemniteLegaleLicenciement(7, 3000), 0); // moins de 8 mois
  assert.equal(indemniteLegaleLicenciement(120, 3000), 7500); // 10 × 3000 / 4
  assert.equal(indemniteLegaleLicenciement(150, 2500), 8333.33); // 10 × 2500/4 + 2,5 × 2500/3
  assert.equal(indemniteLegaleLicenciement(18, 2000), 750); // 1,5 × 2000 / 4
  assert.equal(salaireReference(2400, 2700), 2700);
});

test('le moteur officiel donne le même montant légal que le calcul à la main', () => {
  for (const [entree, sortie, m12, attendu] of [['2016-01-01', '2026-01-01', 3000, 7500], ['2014-07-01', '2026-07-01', 2500, 6250 + 2 * 2500 / 3], ['2024-07-01', '2026-01-01', 2000, 750]]) {
    const r = calculerIndemnite({ type: 'licenciement', entree, sortie, notification: sortie, m12 });
    assert.equal(r.type, 'resultat');
    assert.ok(Math.abs(r.montant - attendu) < 0.01, `${entree} → ${r.montant} au lieu de ${attendu}`);
  }
});

test('moteur : inaptitude d’origine professionnelle = indemnité doublée (L. 1226-14)', () => {
  const r = calculerIndemnite({ type: 'licenciement', entree: '2016-01-01', sortie: '2026-01-01', m12: 3000, inaptitudePro: true });
  assert.equal(r.montant, 15000);
});

test('moteur : Syntec, cadre, 10 ans, 3 000 € → 1/3 de mois par an = 10 000 € (la convention donne plus)', () => {
  const base = { type: 'licenciement', idcc: '1486', entree: '2016-01-01', sortie: '2026-01-01', m12: 3000 };
  const q = calculerIndemnite(base);
  assert.equal(q.type, 'questions');
  const cat = q.questions[0];
  const cadre = cat.choix.find((c) => /cadres/i.test(c.libelle));
  const r = calculerIndemnite({ ...base, reponses: { [cat.nom]: cadre.valeur } });
  assert.equal(r.type, 'resultat');
  assert.equal(r.montant, 10000);
  assert.equal(r.choisi, 'AGREEMENT');
  assert.ok(r.references.length > 0);
});

test('moteur : rupture conventionnelle au moins égale à l’indemnité légale (L. 1237-13)', () => {
  const r = calculerIndemnite({ type: 'rupture', entree: '2016-01-01', sortie: '2026-01-01', m12: 3000 });
  assert.equal(r.montant, 7500);
});

test('moteur : les salaires redonnent les deux moyennes', () => {
  const s = salairesMensuels('2026-01-01', 2500, 2800).map((x) => x.value);
  assert.equal(s.length, 12);
  assert.ok(Math.abs(s.reduce((a, b) => a + b) / 12 - 2500) < 0.01);
  assert.ok(Math.abs((s[0] + s[1] + s[2]) / 3 - 2800) < 0.01);
  assert.equal(salairesMensuels('2026-01-01', 1000, 5000), null);
});

test('congés acquis (L. 3141-3, L. 3141-5-1, L. 3141-7)', () => {
  assert.equal(congesAcquis(12).jours, 30);
  assert.equal(congesAcquis(5).jours, 13); // 12,5 arrondi au jour supérieur
  assert.equal(congesAcquis(6, 6).jours, 27); // 15 + 12
  assert.equal(congesAcquis(0, 12).jours, 24); // maladie : 24 jours au plus
});

test('indemnité de congés : la plus haute des deux méthodes (L. 3141-24)', () => {
  const r = indemniteConges({ brutPeriode: 30000, joursAcquis: 30, joursPris: 30, salaireMensuel: 2500 });
  assert.equal(r.dixieme, 3000);
  assert.equal(r.maintien, 2884.62);
  assert.equal(r.retenue, 3000);
});

test('heures supplémentaires (L. 3121-36)', () => {
  const r = heuresSup(15, 45); // 8 h à +25 %, 2 h à +50 %
  assert.equal(r.total, 195);
  assert.equal(r.gainMajoration, 45);
  assert.equal(heuresSup(15, 35).heures, 0);
});

test('indemnités journalières : exemple de service-public.gouv.fr (2 000 € → 65,75 € → 32,87 €)', () => {
  const r = indemniteJournaliere(2000);
  assert.equal(r.base, 65.75);
  assert.equal(r.ij, 32.87);
  assert.equal(IJSS.plafondMensuel, Math.round(SMIC.mensuel35h * 1.4 * 100) / 100); // 1,4 Smic
  assert.equal(indemniteJournaliere(5000).plafonne, true);
});

test('maintien de salaire légal (tableau du Code du travail numérique)', () => {
  assert.equal(maintienLegal(0), null);
  assert.equal(maintienLegal(3).jours90, 30);
  assert.equal(maintienLegal(6).jours90, 40);
  assert.equal(maintienLegal(31).jours90, 90);
});

test('délai de prévenance de la période d’essai (L. 1221-25, L. 1221-26)', () => {
  assert.equal(delaiPrevenance('employeur', 5).texte, '24 heures');
  assert.equal(delaiPrevenance('employeur', 20).texte, '48 heures');
  assert.equal(delaiPrevenance('employeur', 40).texte, '2 semaines');
  assert.equal(delaiPrevenance('employeur', 100).texte, '1 mois');
  assert.equal(delaiPrevenance('salarie', 5).texte, '24 heures');
  assert.equal(delaiPrevenance('salarie', 30).texte, '48 heures');
});

test('rupture conventionnelle : calendrier (F19030)', () => {
  // Signature lundi 2 mars 2026 : rétractation jusqu'au mardi 17 mars. Demande reçue le 18.
  // 15 jours ouvrables à partir du 19 : samedi 4 avril, reporté au lundi 6 avril, qui est le lundi de Pâques : mardi 7 avril.
  const c = calendrierRupture('2026-03-02');
  assert.equal(iso(c.finRetractation), '2026-03-17');
  assert.equal(iso(c.finInstruction), '2026-04-07');
  assert.equal(iso(c.departPossible), '2026-04-08');
  // Signature vendredi 6 mars : le 15e jour est le samedi 21 mars, reporté au lundi 23 mars.
  assert.equal(iso(calendrierRupture('2026-03-06').finRetractation), '2026-03-23');
});

test('mois incomplet : deux méthodes', () => {
  const r = prorata(2000, '2026-03-16', '2026-03-31'); // mars 2026 : 31 jours, 22 jours ouvrés, aucun jour férié
  assert.deepEqual([r.calendaires.jours, r.calendaires.sur, r.calendaires.montant], [16, 31, 1032.26]);
  assert.deepEqual([r.ouvres.jours, r.ouvres.sur, r.ouvres.montant], [12, 22, 1090.91]);
  assert.equal(prorata(2000, '2026-03-16', '2026-04-02'), null);
});

test('durées et dates de fin', () => {
  assert.equal(texteDuree({ valeur: 2, unite: 'semaine' }), '2 semaines');
  assert.equal(texteDuree({ valeur: 15, unite: 'jours calendaires' }), '15 jours calendaires');
  assert.equal(texteDuree({ valeur: 1, unite: 'mois' }), '1 mois');
  assert.equal(iso(finDuree(date('2026-01-31'), { valeur: 1, unite: 'mois' })), '2026-02-28');
  assert.equal(iso(finDuree(date('2026-01-10'), { valeur: 2, unite: 'semaine' })), '2026-01-24');
});

test('lettre de démission : aucune mention « simulation »', () => {
  const l = lettreDemission({ dateLettre: '2026-01-10', preavis: '1 mois', fin: date('2026-02-10'), convention: 'Syntec' });
  assert.match(l, /10 février 2026/);
  assert.doesNotMatch(l, /simulation|Ramira/i);
});

// Données préparées : jamais de chiffre de convention sans article.
const dossier = 'donnees/conventions/generees';
const conventions = readdirSync(dossier).filter((f) => /^\d+\.json$/.test(f)).map((f) => JSON.parse(readFileSync(`${dossier}/${f}`, 'utf8')));

test('données : 10 conventions, chacune avec son texte officiel', () => {
  assert.equal(conventions.length, 10);
  for (const c of conventions) assert.match(c.texteOfficiel, /^https:\/\/www\.legifrance\.gouv\.fr\/conv_coll\/id\/KALICONT\d{12}$/);
});

test('données : chaque durée de la convention a son article', () => {
  for (const c of conventions) for (const cle of ['preavisDemission', 'preavisLicenciement']) {
    for (const f of feuilles(c[cle])) {
      if (conventionPlus(f)) assert.ok(f.references.length > 0, `${c.idcc} ${cle} ${f.chemin.join(' > ')}`);
      if (f.choisi === 'AGREEMENT') assert.ok(feuilleSure(f));
      for (const r of f.references) assert.match(r.url, /^https:\/\/(www\.)?legifrance\.gouv\.fr\//);
    }
  }
});

test('données : préavis de démission relus à la main sur les réponses du ministère', () => {
  const c = Object.fromEntries(conventions.map((x) => [x.idcc, x]));
  const duree = (idcc, ...choix) => {
    const s = suivre(c[idcc].preavisDemission, choix.map(String).map((t, i, l) => {
      let n = c[idcc].preavisDemission; for (const x of l.slice(0, i)) n = n.choix.find((k) => k.libelle === x).suite;
      return n.choix.findIndex((k) => k.libelle === t);
    }));
    return texteDuree(s.noeud.resultat);
  };
  assert.equal(duree('573', 'Cadres'), '3 mois'); // article 35
  assert.equal(duree('3248', 'A ou B'), '2 semaines'); // article 74.2.1
  assert.equal(duree('3248', 'F, G, H ou I'), '3 mois');
  assert.equal(duree('1486', 'Ingénieurs, Cadres'), '3 mois'); // article 4.2
  assert.equal(duree('1501', 'Employés', '6 mois à 2 ans'), '15 jours'); // article 12
  assert.equal(duree('1090', 'Ouvriers, Employés', '1 et 2'), '2 semaines'); // article 2.12
});

test('listeIdcc : conventions déclarées, sans zéros ni « 9999 »', async () => {
  const { listeIdcc, lireEntreprise } = await import('../src/commun/entreprise.js');
  assert.deepEqual(listeIdcc(['1486', '0573', '9999', '1486']), ['1486', '573']);
  assert.deepEqual(listeIdcc(undefined), []);
  const e = lireEntreprise({ siren: '123456789', siege: { siret: '12345678900012', liste_idcc: ['1979'] }, complements: { liste_idcc: ['1979', '1501'] } });
  assert.deepEqual(e.conventions, ['1979', '1501']);
  assert.deepEqual(e.siege.conventions, ['1979']);
});
