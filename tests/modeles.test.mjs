// Tests du moteur des modèles de documents (src/commun/modeles.js, docx.js, pdf-lettre.js) et de chaque modèle de src/modeles/.
// Lancer : npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { unzipSync, strFromU8 } from 'fflate';
import { DOMParser } from '@xmldom/xmldom';
import * as pdfLib from 'pdf-lib';
import {
  entierEnLettres, montantEnLettres, dateLongue, centimes, euros, condition, remplirLigne, rendre, texteBrut,
  valeursInitiales, manquants, controlerModele, tousLesChamps, aRelire, nomDeFichier, POINTILLES,
} from '../src/commun/modeles.js';
import { documentWord } from '../src/commun/docx.js';
import { documentPdf, couperLignes, nettoyerWinAnsi } from '../src/commun/pdf-lettre.js';

const fichiers = readdirSync(new URL('../src/modeles/', import.meta.url)).filter((f) => /^modele-[a-z0-9-]+\.js$/.test(f));
const modeles = await Promise.all(fichiers.map(async (f) => ({ fichier: f, m: (await import(`../src/modeles/${f}`)).default })));

/* ------------------------------------------------------------------ Montant en lettres */

test('nombres en lettres : cas connus', () => {
  const cas = {
    0: 'zéro', 1: 'un', 16: 'seize', 17: 'dix-sept', 21: 'vingt et un', 22: 'vingt-deux', 30: 'trente', 61: 'soixante et un',
    70: 'soixante-dix', 71: 'soixante et onze', 72: 'soixante-douze', 77: 'soixante-dix-sept', 80: 'quatre-vingts', 81: 'quatre-vingt-un',
    90: 'quatre-vingt-dix', 91: 'quatre-vingt-onze', 99: 'quatre-vingt-dix-neuf', 100: 'cent', 101: 'cent un', 180: 'cent quatre-vingts',
    200: 'deux cents', 201: 'deux cent un', 280: 'deux cent quatre-vingts', 1000: 'mille', 1001: 'mille un', 1100: 'mille cent',
    2000: 'deux mille', 2080: 'deux mille quatre-vingts', 80000: 'quatre-vingt mille', 200000: 'deux cent mille', 300200: 'trois cent mille deux cents',
    1000000: 'un million', 2000000: 'deux millions', 80000000: 'quatre-vingts millions', 200000000: 'deux cents millions',
    1234567: 'un million deux cent trente-quatre mille cinq cent soixante-sept',
    999999999: 'neuf cent quatre-vingt-dix-neuf millions neuf cent quatre-vingt-dix-neuf mille neuf cent quatre-vingt-dix-neuf',
  };
  for (const [n, attendu] of Object.entries(cas)) assert.equal(entierEnLettres(Number(n)), attendu, `n = ${n}`);
  assert.throws(() => entierEnLettres(1e9));
});

test('nombres en lettres : de 0 à 999 999 999, jamais de trou ni de double espace', () => {
  for (let n = 0; n < 2000; n++) {
    const s = entierEnLettres(n);
    assert.match(s, /^[a-zéè -]+$/, `n = ${n}`);
    assert.doesNotMatch(s, / {2}|^ | $|--/, `n = ${n}`);
  }
  for (let n = 0; n <= 999999999; n += 7919 * 13) assert.doesNotMatch(entierEnLettres(n), / {2}|undefined/, `n = ${n}`);
});

test('montant en euros en lettres', () => {
  assert.equal(montantEnLettres('1'), 'un euro');
  assert.equal(montantEnLettres('0,50'), 'zéro euro et cinquante centimes');
  assert.equal(montantEnLettres('1 234,56'), 'mille deux cent trente-quatre euros et cinquante-six centimes');
  assert.equal(montantEnLettres('2500'), 'deux mille cinq cents euros');
  assert.equal(montantEnLettres('1000000'), 'un million d’euros');
  assert.equal(montantEnLettres('3 000 000,01'), 'trois millions d’euros et un centime');
  assert.equal(montantEnLettres('999 999 999,99'), 'neuf cent quatre-vingt-dix-neuf millions neuf cent quatre-vingt-dix-neuf mille neuf cent quatre-vingt-dix-neuf euros et quatre-vingt-dix-neuf centimes');
  assert.equal(montantEnLettres('abc'), '');
  assert.equal(centimes('12,5'), 1250);
  assert.equal(centimes('12.555'), null);
  assert.equal(euros('1234,5'), '1 234,50 €');
});

test('dates en toutes lettres', () => {
  assert.equal(dateLongue('2026-12-01'), '1er décembre 2026');
  assert.equal(dateLongue('2027-02-14'), '14 février 2027');
  assert.equal(dateLongue(''), '');
});

/* ------------------------------------------------------------------ Conditions et remplissage */

const essai = {
  slug: 'modele-essai', titre: 'Essai', nomFichier: 'essai', relu: '2026-12-11', source: { type: 'ramira' },
  regles: [{ texte: 'Règle', lien: 'https://www.service-public.gouv.fr/' }],
  etapes: [{ titre: 'A', champs: [
    { id: 'nom', libelle: 'Nom', aide: 'x' },
    { id: 'complement', libelle: 'Complément', aide: 'x', facultatif: true },
    { id: 'genre', libelle: 'Genre', aide: 'x', type: 'choix', options: [['f', 'Féminin'], ['m', 'Masculin']] },
    { id: 'civ', libelle: 'Civilité', aide: 'x', type: 'choix', options: [['inconnu', 'Je ne sais pas', 'Madame, Monsieur'], ['madame', 'Madame']] },
    { id: 'choix', libelle: 'Choix', aide: 'x', type: 'choix', options: [['a', 'A'], ['b', 'B']] },
    { id: 'seulB', libelle: 'Seulement B', aide: 'x', si: 'choix=b' },
    { id: 'quand', libelle: 'Quand', aide: 'x', type: 'date', facultatif: true },
  ] }],
  document: [
    { zone: 'expediteur', texte: '{nom}\n{complement}' },
    { zone: 'p', texte: 'Je suis {genre=f ? née | né}, {civ}.' },
    { zone: 'p', texte: 'Départ prévu.[[ Le {quand}.]]' },
    { zone: 'p', si: 'choix=b', texte: 'B : {seulB}' },
  ],
};

test('conditions « si »', () => {
  assert.equal(condition('', {}), true);
  assert.equal(condition('a', { a: 'x' }), true);
  assert.equal(condition('!a', { a: '' }), true);
  assert.equal(condition('a=x,y', { a: 'y' }), true);
  assert.equal(condition('a!=x', { a: 'x' }), false);
  assert.equal(condition('a=x & b', { a: 'x', b: '' }), false);
  assert.throws(() => condition('a > 3', {}));
});

test('remplissage : ligne facultative supprimée, morceau [[ ]], choix et libellé', () => {
  const v = { ...valeursInitiales(essai), nom: 'Camille' };
  const blocs = rendre(essai, v);
  assert.equal(blocs[0].lignes.length, 1, 'le complément vide disparaît');
  assert.equal(texteBrut(blocs), 'Camille\n\nJe suis née, Madame, Monsieur.\n\nDépart prévu.');
  v.genre = 'm'; v.quand = '2027-01-05'; v.civ = 'madame';
  assert.equal(texteBrut(rendre(essai, v)), 'Camille\n\nJe suis né, Madame.\n\nDépart prévu. Le 5 janvier 2027.');
});

test('champ obligatoire vide : repère dans l’aperçu, pointillés dans le document, liste des manques', () => {
  const v = valeursInitiales(essai);
  const l = remplirLigne(essai, 'Nom : {nom}.', v);
  assert.deepEqual(l, [{ t: 'Nom : ' }, { manque: 'Nom' }, { t: '.' }]);
  assert.match(texteBrut(rendre(essai, v)), new RegExp(POINTILLES));
  assert.deepEqual(manquants(essai, v).map((c) => c.id), ['nom']);
  v.choix = 'b';
  assert.deepEqual(manquants(essai, v).map((c) => c.id), ['nom', 'seulB'], 'un champ visible par condition devient obligatoire');
});

test('champ caché par sa condition : sa valeur n’entre pas dans le document', () => {
  const v = { ...valeursInitiales(essai), nom: 'Camille', choix: 'b', seulB: 'gardé' };
  assert.match(texteBrut(rendre(essai, v)), /B : gardé/);
  const m = { ...essai, document: [...essai.document, { zone: 'p', texte: 'Fin[[ ({seulB})]].' }] };
  v.choix = 'a';
  assert.doesNotMatch(texteBrut(rendre(m, v)), /gardé/);
  assert.match(texteBrut(rendre(m, v)), /Fin\.$/);
});

test('relecture de plus de 12 mois et nom de fichier', () => {
  assert.equal(aRelire('2026-12-11', new Date(2027, 11, 10)), false);
  assert.equal(aRelire('2026-12-11', new Date(2027, 11, 12)), true);
  assert.equal(nomDeFichier({ nomFichier: 'Lettre de démission' }, 'pdf', new Date(2026, 11, 11)), 'lettre-de-demission-2026-12-11.pdf');
});

test('PDF : caractères hors police remplacés, coupure des lignes', () => {
  assert.equal(nettoyerWinAnsi('1 234 € « œuvre » – ok ✓'), '1 234 € « œuvre » – ok ?');
  const lignes = couperLignes('un deux trois quatre cinq', 30, (s) => s.length * 3);
  assert.ok(lignes.every((l) => l.length * 3 <= 30));
  assert.equal(lignes.join(' '), 'un deux trois quatre cinq');
});

/* ------------------------------------------------------------------ Chaque modèle */

// Valeurs d'essai : l'exemple de chaque champ, une date fixe, la première option.
function valeursExemple(m) {
  const v = valeursInitiales(m, new Date(2026, 11, 11));
  for (const c of tousLesChamps(m)) {
    if (v[c.id]) continue;
    if (c.type === 'date') v[c.id] = '2026-12-11';
    else if (c.type === 'montant') v[c.id] = c.exemple || '1250,50';
    else if (c.type === 'nombre') v[c.id] = c.exemple || '3';
    else v[c.id] = c.exemple || `Exemple ${c.id}`;
  }
  return v;
}

// Toutes les combinaisons des choix (au plus 64), pour passer par chaque branche du texte.
function combinaisons(m) {
  const choix = tousLesChamps(m).filter((c) => c.type === 'choix');
  let liste = [valeursExemple(m)];
  for (const c of choix) {
    const suite = [];
    for (const v of liste) for (const [o] of c.options) suite.push({ ...v, [c.id]: String(o) });
    liste = suite.length > 64 ? suite.filter((_, i) => i % Math.ceil(suite.length / 64) === 0) : suite;
  }
  return liste;
}

test(`au moins un modèle trouvé (${fichiers.length})`, () => assert.ok(fichiers.length >= 1));

for (const { fichier, m } of modeles) {
  test(`${fichier} : fiche bien formée`, () => {
    assert.equal(`${m.slug}.js`, fichier, 'le nom du fichier est le slug');
    assert.deepEqual(controlerModele(m), []);
  });

  test(`${fichier} : texte complet dans chaque cas, sans accolade ni trou`, () => {
    for (const v of combinaisons(m)) {
      const blocs = rendre(m, v);
      const texte = texteBrut(blocs);
      assert.ok(blocs.length >= 3, 'au moins trois blocs');
      assert.doesNotMatch(texte, /[{}]|\[\[|\]\]|undefined|null|NaN/, texte);
      assert.doesNotMatch(texte, / {2}| ,|\( \)/, `espace en trop : ${texte}`);
      assert.equal(manquants(m, v).length, 0, `champ obligatoire sans exemple : ${manquants(m, v).map((c) => c.id)}`);
      assert.ok(!blocs.some((b) => b.lignes.some((l) => l.some((x) => x.manque))), 'aucun champ à compléter quand tout est rempli');
    }
  });

  test(`${fichier} : Word (.docx) valide`, () => {
    const octets = documentWord(rendre(m, valeursExemple(m)), { titre: m.titre });
    const zip = unzipSync(octets);
    for (const f of ['[Content_Types].xml', '_rels/.rels', 'word/document.xml', 'word/styles.xml']) assert.ok(zip[f], f);
    const erreurs = [];
    const xml = new DOMParser({ onError: (n, msg) => erreurs.push(msg) }).parseFromString(strFromU8(zip['word/document.xml']), 'text/xml');
    assert.deepEqual(erreurs, []);
    assert.ok(xml.getElementsByTagName('w:p').length >= 3);
  });

  test(`${fichier} : PDF valide, vide ou rempli`, async () => {
    for (const v of [valeursExemple(m), valeursInitiales(m)]) {
      const octets = await documentPdf(rendre(m, v), pdfLib, { titre: m.titre });
      const relu = await pdfLib.PDFDocument.load(octets);
      assert.ok(relu.getPageCount() >= 1 && relu.getPageCount() <= 3, `${relu.getPageCount()} pages`);
      assert.equal(relu.getTitle(), nettoyerWinAnsi(m.titre));
    }
  });
}
