// Prépare les données de « Ma convention collective en clair » (vague 1), sans réseau.
// Entrées :
//  - les règles des simulateurs du Code du travail numérique : @socialgouv/modeles-social (Apache-2.0),
//    lues avec leur propre moteur (publicodes) : durées de préavis par convention, avec l'article de chaque chiffre ;
//  - les réponses du Code du travail numérique déjà récupérées (donnees/conventions/cdtn, Licence Ouverte 2.0).
// Sorties (commitées, lues par le build et par ramira-site) :
//  - donnees/conventions/generees/<idcc>.json : une convention ;
//  - donnees/conventions/generees/loi.json : les réponses générales (Code du travail) ;
//  - donnees/conventions/generees/modeles-indemnites.json : règles des indemnités pour la vague 1 seulement (moteur du navigateur).
// Usage : node scripts/conventions/preparer.mjs
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { CONVENTIONS, QUESTIONS_CDTN } from './liste.mjs';
import { nettoyerHtml, lienOfficiel } from './nettoyer-html.mjs';

const require = createRequire(import.meta.url);
const LIB = '../../node_modules/@socialgouv/modeles-social/lib/';
const ms = require(LIB + 'index.js');
const P = require(LIB + 'publicodes/index.js');
const VERSION_MODELES = JSON.parse(readFileSync('node_modules/@socialgouv/modeles-social/package.json', 'utf8')).version;
const SORTIE = 'donnees/conventions/generees';
mkdirSync(SORTIE, { recursive: true });

// Le moteur écrit des avertissements d'unités (sans effet sur les résultats) : on les tait pendant le calcul.
const taire = (f) => { const w = console.warn, e = console.error; console.warn = () => {}; console.error = () => {}; try { return f(); } finally { console.warn = w; console.error = e; } };

const UNITES = { mois: 'mois', semaine: 'semaine', jour: 'jour', jours: 'jour', semaines: 'semaine', 'jour ouvré': 'jour ouvré', 'jours ouvrés': 'jour ouvré' };
function unite(u) {
  const n = u?.numerators?.[0];
  return UNITES[n] ?? n ?? '';
}
const references = (refs) => {
  const vus = new Set();
  return (refs || []).map((r) => ({ titre: String(r.article || r.titre || '').trim(), url: lienOfficiel(r.url) }))
    .filter((r) => r.titre && r.url && !vus.has(r.url) && vus.add(r.url));
};

// Parcourt toutes les réponses possibles aux questions du simulateur : un arbre de questions, des résultats aux feuilles.
// Chaque feuille garde le résultat légal, le résultat de la convention et les articles cités par le moteur officiel.
function arbre(Cls, modeles, idcc, situation = {}, profondeur = 0) {
  if (profondeur > 8) throw new Error(`Arbre trop profond (${idcc})`);
  const r = taire(() => new Cls(modeles, idcc).calculate({ 'contrat salarié . convention collective': `'IDCC${String(idcc).padStart(4, '0')}'`, ...situation }));
  if (r.type === 'missing-args') {
    const m = r.missingArgs[0].rawNode;
    const cd = m.cdtn || {};
    const choix = cd.type === 'liste' ? Object.entries(cd.valeurs) : cd.type === 'oui-non' ? [['Oui', 'oui'], ['Non', 'non']] : null;
    if (!choix) throw new Error(`Question de type inconnu (${idcc}) : ${m.nom} ${cd.type}`);
    return {
      question: m.question || m.titre, titre: m.titre || '', aide: (m.description || '').replace(/<[^>]+>/g, ''),
      choix: choix.map(([libelle, valeur]) => ({ libelle, suite: arbre(Cls, modeles, idcc, { ...situation, [m.nom]: valeur }, profondeur + 1) })),
    };
  }
  if (r.type !== 'result') return { type: r.type };
  const d = r.detail || {};
  const valeur = (x) => (x && typeof x.value === 'number' ? { valeur: x.value, unite: unite(x.unit) } : null);
  return {
    resultat: { ...valeur(r.result) },
    legal: valeur(d.legalResult), convention: valeur(d.agreementResult),
    choisi: d.chosenResult || '', // AGREEMENT : la convention donne plus ; LEGAL ; SAME ; HAS_NO_LEGAL…
    references: references(r.references),
    notes: (r.notifications || []).map((n) => String(n.description || '').trim()).filter(Boolean),
  };
}

function lireCdtn(id, cle) {
  const f = `donnees/conventions/cdtn/${id}--${cle}.json`;
  if (!existsSync(f)) return null;
  const d = JSON.parse(readFileSync(f, 'utf8'));
  if (d.absent) return null;
  const refs = (d.references || []).map((r) => ({ titre: r.titre, url: lienOfficiel(r.url) })).filter((r) => r.titre && r.url);
  const propres = refs.filter((r) => /KALIARTI/.test(r.url));
  return {
    url: d.url, maj: d.date, recupere: d.recupere,
    // « content » : réponse propre à la convention ; « cdt » : le ministère applique le Code du travail (convention non étendue…).
    propre: d.type === 'content' && !d.generique,
    html: nettoyerHtml(d.html), message: nettoyerHtml(d.message), references: refs, articlesConvention: propres.length,
  };
}

const ccnSupportees = JSON.parse(readFileSync('node_modules/@socialgouv/modeles-social/lib/modeles/common/utils/ccn-supported.json', 'utf8'));
const supporte = (idcc, cle) => ccnSupportees.some((c) => String(c.idcc) === idcc && c[cle] === 'fullySupported');

const resume = [];
for (const c of CONVENTIONS) {
  const cdtn = {};
  for (const q of QUESTIONS_CDTN) { const x = lireCdtn(c.idcc, q.cle); if (x) cdtn[q.cle] = x; }
  const conteneur = c.kali ?? (existsSync(`donnees/conventions/cdtn/${c.idcc}--preavis-demission.json`) ? (readFileSync(`donnees/conventions/cdtn/${c.idcc}--preavis-demission.json`, 'utf8').match(/KALICONT\d{12}/) || [])[0] : undefined);
  if (!conteneur) throw new Error(`Texte officiel introuvable pour ${c.idcc}`);
  const donnees = {
    ...c,
    texteOfficiel: `https://www.legifrance.gouv.fr/conv_coll/id/${conteneur}`,
    sources: { modelesSocial: VERSION_MODELES, cdtnRecupere: Object.values(cdtn)[0]?.recupere ?? null },
    preavisDemission: supporte(c.idcc, 'preavisDemission') ? arbre(P.PreavisDemissionPublicodes, ms.preavisDemissionModeles, c.idcc) : null,
    preavisLicenciement: supporte(c.idcc, 'preavisLicenciement') ? arbre(P.PreavisLicenciementPublicodes, ms.preavisLicenciementModeles, c.idcc) : null,
    indemniteLicenciement: supporte(c.idcc, 'indemniteLicenciement'),
    ruptureConventionnelle: supporte(c.idcc, 'ruptureConventionnelle'),
    cdtn,
  };
  writeFileSync(`${SORTIE}/${c.idcc}.json`, JSON.stringify(donnees));
  resume.push(`${c.idcc} ${c.nom} : préavis ${donnees.preavisDemission ? 'oui' : 'non'}, réponses ${Object.keys(cdtn).length}, texte ${donnees.texteOfficiel}`);
}

// Réponses générales (la loi), pour les pages « situation ».
const loi = {};
for (const q of QUESTIONS_CDTN) { const x = lireCdtn('loi', q.cle); if (x) loi[q.cle] = x; }
writeFileSync(`${SORTIE}/loi.json`, JSON.stringify(loi));

// Règles des indemnités réduites aux conventions de la vague 1 (le moteur tourne dans le navigateur, chargé à la demande).
const garder = (m) => Object.fromEntries(Object.entries(m).filter(([k]) => k === 'base' || CONVENTIONS.some((c) => c.idcc === k)));
writeFileSync(`${SORTIE}/modeles-indemnites.json`, JSON.stringify({
  version: VERSION_MODELES, licenciement: garder(ms.indemniteLicenciementModeles), rupture: garder(ms.ruptureConventionnelleModeles),
}));
console.log(resume.join('\n'));
