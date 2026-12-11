// Moteur des modèles de documents : un modèle = un fichier de données (champs + texte) dans src/modeles/.
// Ce fichier ne touche pas au DOM : il remplit le texte, applique les conditions et prépare des « blocs »
// que l'aperçu, le PDF (pdf-lettre.js) et le Word (docx.js) mettent en page. Testé sous node (tests/modeles.test.mjs).
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
//
// Format d'un modèle (exemples : src/modeles/modele-lettre-de-demission.js, modele-attestation-hebergement.js) :
// { slug, titre, nomFichier, source: { type: 'dila' | 'cdtn' | 'ramira', url, verifie }, relu: 'AAAA-MM-JJ',
//   regles: [{ texte, lien, libelle }], etapes: [{ titre, champs: [champ…] }], document: [bloc…] }
// Champ : { id, libelle, aide, type: 'texte' | 'zone' | 'date' | 'choix' | 'montant' | 'nombre' | 'email' | 'tel',
//           options: [[valeur, libellé]…], defaut, exemple, facultatif, si }
// Bloc : { zone: 'expediteur' | 'destinataire' | 'lieu-date' | 'mention' | 'objet' | 'titre' | 'p' | 'signature', texte, si }
//
// Dans un texte :
// - {champ} remplace par la valeur ; {champ|date} date en toutes lettres ; {champ|lettres} montant en lettres ;
//   {champ|euros} montant en euros ; {champ|maj} en capitales ; {champ|libelle} libellé de l'option choisie ;
// - {champ=valeur ? texte A | texte B} choisit un texte (sans accolades dedans) ; {champ ? A | B} si le champ est rempli ;
// - [[ morceau ]] disparaît si tous ses champs sont facultatifs et vides ;
// - une ligne dont tous les champs sont facultatifs et vides disparaît.
// Option d'un choix : [valeur, libellé à l'écran, texte dans le document (facultatif, sinon le libellé)].
// Condition « si » : « champ », « !champ », « champ=a », « champ=a,b », « champ!=a », reliées par « & ».

export const POINTILLES = '……………………';

/* ------------------------------------------------------------------ Champs */

export function tousLesChamps(modele) {
  return (modele.etapes || []).flatMap((e) => e.champs || []);
}

export function champ(modele, id) {
  return tousLesChamps(modele).find((c) => c.id === id);
}

const vide = (v) => v == null || String(v).trim() === '';

// Évalue une condition « si » sur les valeurs.
export function condition(si, valeurs) {
  if (!si) return true;
  return si.split('&').map((s) => s.trim()).filter(Boolean).every((c) => {
    let m = c.match(/^(!?)([\w-]+)$/);
    if (m) return m[1] ? vide(valeurs[m[2]]) : !vide(valeurs[m[2]]);
    m = c.match(/^([\w-]+)\s*(!=|=)\s*(.*)$/);
    if (!m) throw new Error(`Condition illisible : ${c}`);
    const dans = m[3].split(',').map((x) => x.trim()).includes(String(valeurs[m[1]] ?? ''));
    return m[2] === '=' ? dans : !dans;
  });
}

// Valeurs de départ : défauts du modèle, date du jour pour les dates « aujourdhui ».
export function valeursInitiales(modele, aujourdhui = new Date()) {
  const v = {};
  for (const c of tousLesChamps(modele)) {
    if (c.defaut === 'aujourdhui') v[c.id] = isoJour(aujourdhui);
    else if (c.defaut != null) v[c.id] = String(c.defaut);
    else if (c.type === 'choix' && c.options?.length && !c.facultatif) v[c.id] = String(c.options[0][0]);
    else v[c.id] = '';
  }
  return v;
}

export function champVisible(c, valeurs) {
  return condition(c.si, valeurs);
}

// Champs obligatoires visibles encore vides (pour l'alerte avant téléchargement).
export function manquants(modele, valeurs) {
  return tousLesChamps(modele).filter((c) => !c.facultatif && champVisible(c, valeurs) && vide(valeurs[c.id]));
}

/* ------------------------------------------------------------------ Formats */

export function isoJour(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

// « 2026-12-01 » → « 1er décembre 2026 ».
export function dateLongue(iso) {
  const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return String(iso || '');
  const j = Number(m[3]);
  return `${j === 1 ? '1er' : j} ${MOIS[Number(m[2]) - 1]} ${m[1]}`;
}

// « 1 234,5 » ou « 1234.50 » → nombre de centimes (ou null).
export function centimes(texte) {
  const s = String(texte ?? '').replace(/[\s  €]/g, '').replace(',', '.');
  if (!/^\d+(\.\d{0,2})?$/.test(s)) return null;
  return Math.round(Number(s) * 100);
}

export function euros(texte) {
  const c = centimes(texte);
  if (c == null) return String(texte ?? '');
  return (c / 100).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(/ /g, ' ') + ' €';
}

/* ------------------------------------------------------------------ Montant en lettres
 * Règles d'avant 1990 (les plus courantes dans les actes) : traits d'union entre dizaines et unités sous cent,
 * « et » pour 21, 31… 71, « quatre-vingts » et « deux cents » prennent un s s'ils finissent le nombre,
 * « mille » ne prend jamais de s, « million » et « milliard » oui. Écrit par Ramira, testé de 0 à 999 999 999,99. */

const UNITES = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf'];
const DIZAINES = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante', 'soixante', 'quatre-vingt', 'quatre-vingt'];

function moinsDeCent(n, fin) {
  if (n < 20) return UNITES[n];
  const d = Math.floor(n / 10), u = n % 10;
  if (d === 7 || d === 9) {
    const reste = 10 + u;
    const lien = d === 7 && u === 1 ? ' et ' : '-';
    return DIZAINES[d] + lien + UNITES[reste];
  }
  if (u === 0) return DIZAINES[d] + (d === 8 && fin ? 's' : '');
  if (u === 1 && d !== 8) return `${DIZAINES[d]} et un`;
  return `${DIZAINES[d]}-${UNITES[u]}`;
}

function moinsDeMille(n, fin) {
  const c = Math.floor(n / 100), r = n % 100;
  let s = '';
  if (c === 1) s = 'cent';
  else if (c > 1) s = `${UNITES[c]} cent${r === 0 && fin ? 's' : ''}`;
  if (r) s += (s ? ' ' : '') + moinsDeCent(r, fin);
  return s;
}

// Entier de 0 à 999 999 999 en lettres.
export function entierEnLettres(n) {
  n = Math.floor(Math.abs(Number(n)));
  if (!Number.isFinite(n) || n > 999999999) throw new Error('Nombre trop grand');
  if (n === 0) return 'zéro';
  const millions = Math.floor(n / 1e6), milliers = Math.floor((n % 1e6) / 1000), reste = n % 1000;
  const morceaux = [];
  if (millions) morceaux.push(`${millions === 1 ? 'un' : moinsDeMille(millions, true)} million${millions > 1 ? 's' : ''}`);
  if (milliers) morceaux.push(milliers === 1 ? 'mille' : `${moinsDeMille(milliers, false)} mille`);
  if (reste) morceaux.push(moinsDeMille(reste, true));
  return morceaux.join(' ');
}

// « 1234,56 » → « mille deux cent trente-quatre euros et cinquante-six centimes ».
export function montantEnLettres(texte) {
  const c = centimes(texte);
  if (c == null) return '';
  const e = Math.floor(c / 100), ct = c % 100;
  const de = e >= 1e6 && e % 1e6 === 0 ? ' d’euros' : e > 1 ? ' euros' : ' euro';
  let s = `${entierEnLettres(e)}${de}`;
  if (ct) s += ` et ${entierEnLettres(ct)} centime${ct > 1 ? 's' : ''}`;
  return s;
}

/* ------------------------------------------------------------------ Remplissage */

// Une valeur prête à écrire, ou null si le champ est vide.
function valeurTexte(modele, id, filtre, valeurs) {
  const v = valeurs[id];
  if (vide(v)) return null;
  const c = champ(modele, id);
  // Un champ caché par sa condition garde sa valeur à l'écran, mais n'entre pas dans le document.
  if (c && !champVisible(c, valeurs)) return null;
  switch (filtre) {
    case 'date': return dateLongue(v);
    case 'lettres': return montantEnLettres(v) || String(v);
    case 'euros': return euros(v);
    case 'maj': return String(v).toUpperCase();
    case 'min': return String(v).toLowerCase();
    case 'libelle': return c?.options?.find((o) => String(o[0]) === String(v))?.[1] ?? String(v);
    default: break;
  }
  if (c?.type === 'date') return dateLongue(v);
  if (c?.type === 'montant') return euros(v);
  if (c?.type === 'choix') {
    // Option [valeur, libellé à l'écran, texte dans le document (facultatif)].
    const o = c.options?.find((x) => String(x[0]) === String(v));
    return o ? String(o[2] ?? o[1]) : String(v);
  }
  return String(v).trim();
}

const RE_CHOIX = /\{([\w-]+)\s*(?:(!=|=)\s*([\w,-]*))?\s*\?\s*([^|{}]*)\|([^{}]*)\}/g;
const RE_CHAMP = /\{([\w-]+)(?:\|(\w+))?\}/g;

// Remplit une ligne. Renvoie des morceaux { t } (texte) ou { manque: libellé } ; null si la ligne doit disparaître.
const RE_FACULTATIF = /\[\[(.*?)\]\]/g;

// Un champ absent du texte final : facultatif et vide, ou caché par sa condition.
function absent(modele, id, valeurs) {
  const c = champ(modele, id);
  return !c || !champVisible(c, valeurs) || (vide(valeurs[id]) && c.facultatif);
}

export function remplirLigne(modele, ligne, valeurs) {
  // [[ … ]] : morceau de phrase qui disparaît si tous ses champs sont absents.
  ligne = ligne.replace(RE_FACULTATIF, (m, dedans) => {
    const ids = [...dedans.matchAll(/\{([\w-]+)/g)].map((x) => x[1]);
    return ids.length && ids.every((id) => absent(modele, id, valeurs)) ? '' : dedans;
  });
  const avecChoix = ligne.replace(RE_CHOIX, (m, id, op, val, a, b) => {
    const ok = op ? condition(`${id}${op}${val}`, valeurs) : !vide(valeurs[id]);
    return (ok ? a : b).trim();
  });
  const morceaux = [];
  let dernier = 0, nbChamps = 0, nbFacultatifsVides = 0, nbRemplis = 0;
  for (const m of avecChoix.matchAll(RE_CHAMP)) {
    if (m.index > dernier) morceaux.push({ t: avecChoix.slice(dernier, m.index) });
    dernier = m.index + m[0].length;
    nbChamps++;
    const c = champ(modele, m[1]);
    if (!c) throw new Error(`Champ inconnu dans le texte : ${m[1]}`);
    const v = valeurTexte(modele, m[1], m[2], valeurs);
    if (v != null) { morceaux.push({ t: v }); nbRemplis++; } else if (c.facultatif || !champVisible(c, valeurs)) nbFacultatifsVides++;
    else morceaux.push({ manque: c.libelle });
  }
  if (dernier < avecChoix.length) morceaux.push({ t: avecChoix.slice(dernier) });
  if (nbChamps && nbFacultatifsVides === nbChamps) return null;
  // Espaces doubles laissés par un champ facultatif vide.
  const propres = [];
  for (const x of morceaux) {
    if (x.t != null) {
      const prec = propres[propres.length - 1];
      let t = x.t;
      if (prec?.t != null) { prec.t += t; continue; }
      propres.push({ t });
    } else propres.push(x);
  }
  for (const x of propres) if (x.t != null) x.t = x.t.replace(/ {2,}/g, ' ').replace(/ ([,.])/g, '$1');
  if (propres[0]?.t != null) propres[0].t = propres[0].t.replace(/^ +/, '');
  const fin = propres[propres.length - 1];
  if (fin?.t != null) fin.t = fin.t.replace(/ +$/, '');
  if (!propres.some((x) => x.manque || (x.t && x.t.trim()))) return null;
  return propres;
}

// Blocs prêts à mettre en page : [{ zone, lignes: [[morceau…]…] }].
export function rendre(modele, valeurs) {
  const blocs = [];
  for (const b of modele.document || []) {
    if (!condition(b.si, valeurs)) continue;
    const lignes = String(b.texte).split('\n').map((l) => remplirLigne(modele, l, valeurs)).filter(Boolean);
    if (lignes.length) blocs.push({ zone: b.zone || 'p', lignes });
  }
  return blocs;
}

// Texte d'une ligne pour la sortie finale : un champ oublié devient des pointillés.
export const texteLigne = (ligne, manque = () => POINTILLES) => ligne.map((x) => (x.manque ? manque(x.manque) : x.t)).join('');

// Texte brut (copier, e-mail).
export function texteBrut(blocs) {
  return blocs.map((b) => {
    const l = b.lignes.map((x) => texteLigne(x));
    if (b.zone === 'objet') l[0] = `Objet : ${l[0]}`;
    return l.join('\n');
  }).join('\n\n');
}

// Nom de fichier sûr, avec la date (ex. lettre-de-demission-2026-12-11).
export function nomDeFichier(modele, ext, aujourdhui = new Date()) {
  const base = String(modele.nomFichier || modele.slug).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `${base}-${isoJour(aujourdhui)}.${ext}`;
}

// Relecture de plus de 12 mois : la page affiche « à relire ».
export function aRelire(relu, aujourdhui = new Date()) {
  const m = String(relu || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return true;
  const d = new Date(Number(m[1]) + 1, Number(m[2]) - 1, Number(m[3]));
  return aujourdhui > d;
}

// Contrôle d'un modèle (tests) : champs uniques, champs du texte connus, conditions lisibles, sources présentes.
export function controlerModele(modele) {
  const erreurs = [];
  const ids = tousLesChamps(modele).map((c) => c.id);
  const doublons = ids.filter((x, i) => ids.indexOf(x) !== i);
  if (doublons.length) erreurs.push(`champs en double : ${doublons.join(', ')}`);
  for (const k of ['slug', 'titre', 'nomFichier', 'relu']) if (!modele[k]) erreurs.push(`« ${k} » manque`);
  if (!/^modele-[a-z0-9-]+$/.test(modele.slug || '')) erreurs.push(`slug « ${modele.slug} » : modele-…`);
  if (!modele.source || !['dila', 'cdtn', 'ramira'].includes(modele.source.type)) erreurs.push('source.type : dila, cdtn ou ramira');
  if (modele.source?.type !== 'ramira' && !/^https:\/\/(www\.)?(service-public\.gouv\.fr|entreprendre\.service-public\.gouv\.fr|code\.travail\.gouv\.fr)\//.test(modele.source?.url || '')) erreurs.push('source.url officielle manquante');
  if (!modele.regles?.length || modele.regles.some((r) => !r.texte || !/^https:\/\//.test(r.lien || ''))) erreurs.push('regles : au moins une règle avec son lien officiel');
  for (const c of tousLesChamps(modele)) {
    if (!c.id || !c.libelle) erreurs.push(`champ sans id ou libellé : ${JSON.stringify(c)}`);
    if (!c.aide) erreurs.push(`champ « ${c.id} » sans aide d'une ligne`);
    if (c.type === 'choix' && !c.options?.length) erreurs.push(`champ « ${c.id} » sans options`);
    try { condition(c.si, {}); } catch (e) { erreurs.push(e.message); }
  }
  const texte = (modele.document || []).map((b) => `${b.texte}`).join('\n');
  for (const m of texte.matchAll(/\{([\w-]+)/g)) if (!ids.includes(m[1])) erreurs.push(`texte : champ inconnu {${m[1]}}`);
  for (const b of modele.document || []) { try { condition(b.si, {}); } catch (e) { erreurs.push(e.message); } }
  for (const m of texte.matchAll(/\{[^}]*$/gm)) erreurs.push(`accolade non fermée : ${m[0]}`);
  return erreurs;
}
