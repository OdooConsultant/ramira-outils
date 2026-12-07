// CSV en Excel : séparateur et encodage détectés (UTF-8 ou Windows-1252), sortie .xlsx, ou CSV prêt pour Excel (UTF-8 avec BOM, point-virgule).
// Lecture du CSV : Papa Parse (MIT). Écriture .xlsx : ../commun/xlsx.js.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, monterOutilFichiers, el, puces, nomSans } from '../commun/commun.js';
import { classeur } from '../commun/xlsx.js';

const t = creerT(lireTextes());

export function decoder(octets) {
  if (octets[0] === 0xef && octets[1] === 0xbb && octets[2] === 0xbf) return { texte: new TextDecoder('utf-8').decode(octets.subarray(3)), encodage: 'UTF-8' };
  if (octets[0] === 0xff && octets[1] === 0xfe) return { texte: new TextDecoder('utf-16le').decode(octets.subarray(2)), encodage: 'UTF-16' };
  try { return { texte: new TextDecoder('utf-8', { fatal: true }).decode(octets), encodage: 'UTF-8' }; } catch { return { texte: new TextDecoder('windows-1252').decode(octets), encodage: 'Windows-1252' }; }
}

async function analyser(f) {
  const { default: Papa } = await import('papaparse');
  const { texte, encodage } = decoder(new Uint8Array(await f.arrayBuffer()));
  const r = Papa.parse(texte, { skipEmptyLines: 'greedy', delimitersToGuess: [';', ',', '\t', '|'] });
  return { lignes: r.data, separateur: r.meta.delimiter, encodage };
}

monterOutilFichiers(document.querySelector('[data-outil]'), {
  cle: 'csv-en-excel', t, accepte: '.csv,.txt,text/csv,text/plain',
  reglages(boite, [f]) {
    const sortie = puces(boite, { titre: t('outil.sortie'), nom: 'sortie', valeur: 'xlsx', choix: [{ valeur: 'xlsx', libelle: t('outil.xlsx'), aide: t('outil.xlsx_aide') }, { valeur: 'csv', libelle: t('outil.csv_excel'), aide: t('outil.csv_excel_aide') }] });
    const decimal = puces(boite, { titre: t('outil.decimal'), nom: 'decimal', valeur: ',', choix: [{ valeur: ',', libelle: t('outil.virgule'), aide: '1 234,56' }, { valeur: '.', libelle: t('outil.point'), aide: '1,234.56' }] });
    const entete = el('input', { type: 'checkbox', id: 'ro-csv-e', class: 'ro-case' });
    entete.checked = true;
    boite.append(el('div', { class: 'ro-case-bloc' }, entete, el('label', { for: 'ro-csv-e', texte: t('outil.entete') })));
    const apercu = el('div', { class: 'ro-tableau-cadre' });
    const info = el('p', { class: 'ro-aide' });
    boite.append(el('p', { class: 'ro-etiquette', texte: t('outil.apercu') }), info, apercu);
    analyser(f).then(({ lignes, separateur, encodage }) => {
      info.textContent = t('outil.detecte', { n: lignes.length, sep: { ';': t('outil.sep_pv'), ',': t('outil.sep_virgule'), '\t': t('outil.sep_tab'), '|': '|' }[separateur] || separateur, enc: encodage });
      const tb = el('tbody');
      lignes.slice(0, 6).forEach((l, i) => tb.append(el('tr', {}, ...l.slice(0, 8).map((v) => el(i === 0 ? 'th' : 'td', { texte: String(v).slice(0, 40) })))));
      apercu.replaceChildren(el('table', { class: 'ro-tableau' }, tb));
    }).catch(() => { info.textContent = t('outil.illisible'); });
    return () => ({ sortie: sortie.lire(), decimal: decimal.lire(), entete: entete.checked });
  },
  async executer([f], o, progres) {
    const { lignes, encodage } = await analyser(f);
    progres(0.5);
    if (!lignes.length) throw new Error(t('outil.vide'));
    if (o.sortie === 'xlsx') {
      const octets = classeur(lignes, { nomFeuille: nomSans(f.name), decimal: o.decimal, entete: o.entete });
      return { resultats: [{ nom: `${nomSans(f.name)}.xlsx`, blob: new Blob([octets], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), note: t('outil.note_xlsx', { n: lignes.length, enc: encodage }) }] };
    }
    const { default: Papa } = await import('papaparse');
    const csv = '﻿' + Papa.unparse(lignes, { delimiter: ';', newline: '\r\n' });
    return { resultats: [{ nom: `${nomSans(f.name)}-excel.csv`, blob: new Blob([csv], { type: 'text/csv;charset=utf-8' }), note: t('outil.note_csv') }] };
  },
});
