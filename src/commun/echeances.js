// Calendrier des échéances fiscales et sociales : tri des dates selon le profil de l'entreprise, fichier .ics, lien Google Agenda.
// Les dates sont dans src/commun/echeances-<année>.js (sources citées, relues par le porteur). Sans DOM, testable sous node.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { feriesLocaux, jourOuvreSuivant, cleDate, plus } from './jours-feries.js';

// Report des échéances au jour ouvré suivant, avec les jours fériés de src/commun/jours-feries.js (calcul local, sans appel réseau).
const NOMS_FERIES = {
  jour_an: 'Jour de l’an', lundi_paques: 'Lundi de Pâques', fete_travail: 'Fête du travail', victoire: 'Victoire 1945',
  ascension: 'Ascension', lundi_pentecote: 'Lundi de Pentecôte', fete_nationale: 'Fête nationale', assomption: 'Assomption',
  toussaint: 'Toussaint', armistice: 'Armistice 1918', noel: 'Noël', vendredi_saint: 'Vendredi saint', saint_etienne: 'Saint-Étienne',
};
const enDate = (iso) => new Date(`${iso}T00:00:00Z`);
const cacheFeries = new Map();
const feriesDe = (zone) => (a) => {
  const k = `${zone}:${a}`;
  if (!cacheFeries.has(k)) cacheFeries.set(k, feriesLocaux(a, zone));
  return cacheFeries.get(k);
};

// Premier jour ouvré à partir de la date (samedi, dimanche, jour férié : on avance). Renvoie la date et la raison du report.
export function reporter(dateIso, zone = 'metropole') {
  const d = enDate(dateIso);
  const date = cleDate(jourOuvreSuivant(d, feriesDe(zone)));
  if (date === dateIso) return { date, reporte: null };
  const f = feriesDe(zone)(d.getUTCFullYear()).get(dateIso);
  const raison = f ? (NOMS_FERIES[f.cle] ?? f.nom) : (d.getUTCDay() === 6 ? 'samedi' : 'dimanche');
  return { date, reporte: { depuis: dateIso, raison } };
}

// n-ième jour ouvré après une date (exclue). Sert à la règle « 2e jour ouvré suivant le 1er mai ».
export function nemeJourOuvreApres(dateIso, n, zone = 'metropole') {
  let d = enDate(dateIso);
  for (let i = 0; i < n; i++) d = jourOuvreSuivant(plus(d, 1), feriesDe(zone));
  return cleDate(d);
}

export const ajouterJours = (dateIso, n) => cleDate(plus(enDate(dateIso), n));
export const dernierJourDuMois = (a, m) => cleDate(new Date(Date.UTC(a, m, 0)));

const SOURCE_IS = 'https://entreprendre.service-public.gouv.fr/vosdroits/F23575';

// profil = { forme: 'micro'|'ei'|'societe', micro: 'mensuel'|'trimestriel', tva: 'franchise'|'mensuel'|'trimestriel', ancienRsi,
//            salaries: 'non'|'moins50'|'plus50', cloture (mois 1 à 12), vehicules, cfeAcompte, zone: 'metropole'|'alsace-moselle' }
export function concerne(e, p) {
  const q = e.pour || {};
  if (q.formes && !q.formes.includes(p.forme)) return false;
  if (q.micro && q.micro !== p.micro) return false;
  if (q.tva && !q.tva.includes(p.tva)) return false;
  if (q.ancienRsi === true && !p.ancienRsi) return false;
  if (q.ancienRsi === false && p.ancienRsi) return false;
  if (q.salaries && q.salaries !== p.salaries) return false;
  if (q.vehicules && !p.vehicules) return false;
  if (q.cfeAcompte && !p.cfeAcompte) return false;
  if (q.cloture && q.cloture !== (p.cloture || 12)) return false;
  return true;
}

// Société dont l'exercice ne finit pas en décembre : solde de l'IS le 15 du 4e mois après la clôture,
// déclaration de résultat dans les 3 mois de la clôture (+ 15 jours en ligne). Dates calculées par la règle, signalées comme telles.
export function echeancesCloture(annee, mois) {
  const l = [];
  for (const a of [annee - 1, annee]) {
    const cloture = dernierJourDuMois(a, mois);
    const m4 = mois + 4, aSolde = a + Math.floor((m4 - 1) / 12), mSolde = ((m4 - 1) % 12) + 1;
    const solde = `${aSolde}-${String(mSolde).padStart(2, '0')}-15`;
    const m3 = mois + 3, a3 = a + Math.floor((m3 - 1) / 12), mm3 = ((m3 - 1) % 12) + 1;
    const liasse = ajouterJours(dernierJourDuMois(a3, mm3), 15);
    const fr = new Date(`${cloture}T00:00:00Z`).toLocaleDateString('fr-FR', { timeZone: 'UTC' });
    l.push({ id: `is-solde-${cloture}`, legal: solde, pour: { formes: ['societe'] }, calcule: true, source: SOURCE_IS,
      titre: `Impôt sur les sociétés : solde de l’exercice clos le ${fr}`, detail: 'Relevé n° 2572, payé en ligne.',
      regle: 'Le 15 du 4e mois qui suit la clôture de l’exercice.' });
    l.push({ id: `is-liasse-${cloture}`, legal: liasse, reportable: false, pour: { formes: ['societe'] }, calcule: true, source: SOURCE_IS,
      titre: `Déclaration de résultat de l’exercice clos le ${fr} (n° 2065)`, detail: 'Date avec les 15 jours de plus pour la déclaration en ligne.',
      regle: 'Dans les 3 mois de la clôture, plus 15 jours calendaires pour la télédéclaration.' });
  }
  return l.filter((e) => e.legal.startsWith(String(annee)));
}

// Liste triée des échéances d'un profil, entre deux dates (AAAA-MM-JJ, incluses).
export function echeancesDe(donnees, p, depuis, jusqua) {
  const zone = p.zone || 'metropole';
  let base = donnees.ECHEANCES.filter((e) => concerne(e, p));
  if (p.forme === 'societe' && (p.cloture || 12) !== 12) base = base.concat(echeancesCloture(donnees.ANNEE, p.cloture));
  return base.map((e) => {
    if (e.reportable === false) return { ...e, date: e.date || e.legal, reporte: null };
    const r = reporter(e.legal, zone);
    return { ...e, date: r.date, reporte: r.reporte ? r.reporte.raison : null };
  }).filter((e) => e.date >= depuis && e.date <= jusqua).sort((a, b) => a.date.localeCompare(b.date) || a.titre.localeCompare(b.titre));
}

export const joursRestants = (dateIso, aujourdhui) => Math.round((Date.parse(`${dateIso}T00:00:00Z`) - Date.parse(`${aujourdhui}T00:00:00Z`)) / 86400000);

/* ------------------------------------------------------------------ Fichier .ics (RFC 5545) */

const echapIcs = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

// Plie une ligne à 75 octets (UTF-8), sans couper un caractère : suite = CRLF + espace.
export function plier(ligne) {
  const enc = new TextEncoder();
  const morceaux = [];
  let courant = '', octets = 0;
  for (const c of ligne) {
    const n = enc.encode(c).length;
    const max = morceaux.length ? 74 : 75; // l'espace de tête compte dans les lignes suivantes
    if (octets + n > max) { morceaux.push(courant); courant = ''; octets = 0; }
    courant += c; octets += n;
  }
  morceaux.push(courant);
  return morceaux.join('\r\n ');
}

const compact = (iso) => iso.replace(/-/g, '');
const horodatage = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');

// rappels : nombres de jours avant (ex. [15, 7, 1]) ; l'alarme sonne à 9 h le jour dit.
// mention : texte ajouté à chaque événement et à la description de l'agenda (mention « simulation »).
export function fichierIcs(echeances, { rappels = [], cle = 'profil', maintenant = new Date(), mention = '' } = {}) {
  const l = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Ramira//Echeances fiscales et sociales//FR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'X-WR-CALNAME:Échéances de l’entreprise', 'X-WR-TIMEZONE:Europe/Paris'];
  if (mention) l.push(`X-WR-CALDESC:${echapIcs(mention)}`);
  for (const e of echeances) {
    l.push('BEGIN:VEVENT', `UID:${cle}-${e.id}-${compact(e.date)}@ramira.fr`, `DTSTAMP:${horodatage(maintenant)}`,
      `DTSTART;VALUE=DATE:${compact(e.date)}`, `DTEND;VALUE=DATE:${compact(ajouterJours(e.date, 1))}`,
      `SUMMARY:${echapIcs(e.titre)}`, `DESCRIPTION:${echapIcs(`${e.detail}\nRègle : ${e.regle}\nSource : ${e.source}${e.reporte ? `\nDate reportée (${e.reporte}).` : ''}${mention ? `\n\n${mention}` : ''}`)}`,
      `URL:${e.source}`, 'TRANSP:TRANSPARENT');
    for (const j of rappels) {
      l.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${echapIcs(`Dans ${j} jour${j > 1 ? 's' : ''} : ${e.titre}`)}`, `TRIGGER:-PT${j * 24 - 9}H`, 'END:VALARM');
    }
    l.push('END:VEVENT');
  }
  l.push('END:VCALENDAR');
  return l.map(plier).join('\r\n') + '\r\n';
}

export function lienGoogleAgenda(e) {
  const q = new URLSearchParams({ action: 'TEMPLATE', text: e.titre, dates: `${compact(e.date)}/${compact(ajouterJours(e.date, 1))}`, details: `${e.detail}\n${e.source}` });
  return `https://calendar.google.com/calendar/render?${q}`;
}
