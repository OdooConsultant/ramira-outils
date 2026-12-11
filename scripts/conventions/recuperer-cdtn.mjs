// Récupère les réponses du Code du travail numérique (code.travail.gouv.fr) pour les conventions de la vague 1.
// Contenus publics du ministère du Travail, sous licence etalab-2.0 (Licence Ouverte 2.0), mention lue le 11/12/2026
// en bas de chaque page : « Sauf mention explicite de propriété intellectuelle détenue par des tiers, les contenus de ce
// site sont proposés sous licence etalab-2.0 ». On garde la source, la date de mise à jour et les références (articles).
// Usage : node scripts/conventions/recuperer-cdtn.mjs  (réseau). Sortie : donnees/conventions/cdtn/*.json (commités).
// Le build n'appelle jamais le réseau : il lit ces fichiers.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { CONVENTIONS, QUESTIONS_CDTN } from './liste.mjs';

const SORTIE = 'donnees/conventions/cdtn';
const force = process.argv.includes('--force');

// Le site est fait avec Next.js : la réponse est dans la charge « RSC » de la page (morceaux texte « id:T<longueur>, »).
export function lireRsc(html) {
  let full = '';
  for (const part of html.split('self.__next_f.push(').slice(1)) {
    const fin = part.indexOf(')</script>');
    try { const a = JSON.parse(part.slice(0, fin)); if (typeof a[1] === 'string') full += a[1]; } catch { /* morceau non JSON */ }
  }
  const octets = Buffer.from(full, 'utf8');
  const morceaux = {};
  const re = /(?:^|\n)([0-9a-z]+):T([0-9a-f]+),/g;
  let m;
  while ((m = re.exec(full))) {
    const debut = Buffer.byteLength(full.slice(0, m.index + m[0].length), 'utf8');
    morceaux[m[1]] = octets.subarray(debut, debut + parseInt(m[2], 16)).toString('utf8');
  }
  return { full, morceaux };
}

// Objet JSON équilibré qui commence à la position i (accolade ouvrante).
function objetA(texte, i) {
  let prof = 0, chaine = false, echap = false;
  for (let j = i; j < texte.length; j++) {
    const c = texte[j];
    if (chaine) { if (echap) echap = false; else if (c === '\\') echap = true; else if (c === '"') chaine = false; continue; }
    if (c === '"') chaine = true;
    else if (c === '{') prof++;
    else if (c === '}') { prof--; if (prof === 0) return texte.slice(i, j + 1); }
  }
  return null;
}

export function lireContribution(html) {
  const { full, morceaux } = lireRsc(html);
  const i = full.indexOf('{"contribution":');
  if (i < 0) return null;
  const brut = objetA(full, i);
  if (!brut) return null;
  const c = JSON.parse(brut).contribution;
  const contenu = typeof c.content === 'string' && c.content.startsWith('$') ? morceaux[c.content.slice(1)] ?? '' : c.content ?? '';
  return {
    date: c.date ?? '', idcc: c.idcc ?? '', type: c.type ?? '', html: contenu,
    references: (c.references ?? []).map((r) => ({ titre: r.title, url: r.url })),
    // Réponse de type « cdtn » : la page renvoie vers une autre fiche (pas de texte propre à la convention).
    titre: c.title ?? '', convention: c.ccnShortTitle ?? '',
    // Message du ministère affiché au-dessus de la réponse (ex. convention non étendue : la loi s'applique).
    message: c.messageBlock ?? '',
    generique: Boolean(c.isGeneric), sansCodeDuTravail: Boolean(c.isNoCDT), ficheSP: Boolean(c.isFicheSP),
  };
}

async function lire(url, essai = 1) {
  let r;
  try { r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; ramira-outils)', accept: 'text/html' } }); } catch (e) {
    if (essai >= 4) throw e;
    await attendre(1500 * essai);
    return lire(url, essai + 1);
  }
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  try { return await r.text(); } catch (e) { if (essai >= 4) throw e; await attendre(1500 * essai); return lire(url, essai + 1); }
}

const attendre = (ms) => new Promise((ok) => setTimeout(ok, ms));
if (process.argv[1]?.replace(/\\/g, '/').endsWith('recuperer-cdtn.mjs')) await principal();

async function principal() {
mkdirSync(SORTIE, { recursive: true });
let n = 0, manquants = [];
for (const q of QUESTIONS_CDTN) {
  const cibles = [{ idcc: null, slug: q.slug }, ...CONVENTIONS.map((c) => ({ idcc: c.idcc, slug: `${c.idcc}-${q.slugs?.[c.idcc] ?? q.slug}` }))];
  for (const { idcc, slug } of cibles) {
    const fichier = `${SORTIE}/${idcc ?? 'loi'}--${q.cle}.json`;
    if (!force && existsSync(fichier)) continue;
    const url = `https://code.travail.gouv.fr/contribution/${slug}`;
    const html = await lire(url);
    await attendre(400);
    if (!html) { manquants.push(url); writeFileSync(fichier, JSON.stringify({ absent: true, url }, null, 1)); continue; }
    const c = lireContribution(html);
    if (!c) { manquants.push(url + ' (pas de réponse lisible)'); writeFileSync(fichier, JSON.stringify({ absent: true, url }, null, 1)); continue; }
    writeFileSync(fichier, JSON.stringify({ url, recupere: new Date().toISOString().slice(0, 10), ...c }, null, 1));
    n++;
  }
}
console.log(`${n} réponses enregistrées dans ${SORTIE}`);
if (manquants.length) console.log('Absentes :\n' + manquants.join('\n'));
}
