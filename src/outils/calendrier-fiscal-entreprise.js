// Calendrier des échéances fiscales et sociales selon le statut (micro, EI, société, TVA, salariés), en fichier .ics.
// Dates : src/commun/echeances-2027.js (règles et sources impots.gouv.fr, service-public, URSSAF). Vérifié le 11/12/2026.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, el, vider, puces, caseACocher, telecharger, mesure } from '../commun/commun.js';
import { monterOutilTexte } from '../commun/outil-texte.js';
import { carteResultat } from '../commun/outil-saisie.js';
import { imprimer, echapHtml } from '../commun/impression.js';
import { encadreSimulation, mentionPied, CONSEILS } from '../commun/simulation.js';
import * as DONNEES from '../commun/echeances-2027.js';
import { echeancesDe, fichierIcs, lienGoogleAgenda, joursRestants } from '../commun/echeances.js';

const t = creerT(lireTextes());
const racine = document.querySelector('[data-outil]');
const { corps, utilise } = monterOutilTexte(racine, 'calendrier-fiscal-entreprise');
const q = new URLSearchParams(location.search);
const depart = q.get('forme') || racine.dataset.forme || 'micro';

const forme = puces(corps, { titre: t('outil.forme'), nom: 'forme', valeur: ['micro', 'ei', 'societe'].includes(depart) ? depart : 'micro', choix: [
  { valeur: 'micro', libelle: t('outil.micro') }, { valeur: 'ei', libelle: t('outil.ei'), aide: t('outil.ei_aide') },
  { valeur: 'societe', libelle: t('outil.societe'), aide: t('outil.societe_aide') }] });
const blocMicro = el('div', { class: 'ro-reglages' });
corps.append(blocMicro);
const micro = puces(blocMicro, { titre: t('outil.micro_rythme'), nom: 'micro', valeur: 'trimestriel', choix: [
  { valeur: 'mensuel', libelle: t('outil.mensuel') }, { valeur: 'trimestriel', libelle: t('outil.trimestriel') }] });
const vl = caseACocher(blocMicro, { libelle: t('outil.versement_liberatoire') });
const tva = puces(corps, { titre: t('outil.tva'), nom: 'tva', valeur: depart === 'micro' ? 'franchise' : 'mensuel', choix: [
  { valeur: 'franchise', libelle: t('outil.tva_franchise'), aide: t('outil.tva_franchise_aide') },
  { valeur: 'mensuel', libelle: t('outil.tva_mensuel') },
  { valeur: 'trimestriel', libelle: t('outil.tva_trimestriel'), aide: t('outil.tva_trimestriel_aide') }] });
const ancienRsi = caseACocher(corps, { libelle: t('outil.ancien_rsi') });
const salaries = puces(corps, { titre: t('outil.salaries'), nom: 'salaries', valeur: q.get('salaries') || 'non', choix: [
  { valeur: 'non', libelle: t('outil.salaries_non') }, { valeur: 'moins50', libelle: t('outil.salaries_moins50') }, { valeur: 'plus50', libelle: t('outil.salaries_plus50') }] });
const blocSociete = el('div', { class: 'ro-reglages ro-deux-colonnes' });
corps.append(blocSociete);
const cloture = (() => {
  const id = 'ro-cloture';
  const s = el('select', { id, class: 'ro-champ' }, ...['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']
    .map((m, i) => el('option', { value: String(i + 1), selected: i === 11 ? true : null }, t('outil.cloture_mois', { mois: m }))));
  blocSociete.append(el('div', { class: 'ro-champ-bloc' }, el('label', { for: id, class: 'ro-etiquette', texte: t('outil.cloture') }), s));
  return s;
})();
const vehicules = caseACocher(blocSociete, { libelle: t('outil.vehicules') });
const cfe = caseACocher(corps, { libelle: t('outil.cfe_acompte') });
const zone = puces(corps, { titre: t('outil.zone'), nom: 'zone', valeur: 'metropole', choix: [
  { valeur: 'metropole', libelle: t('outil.zone_metropole') }, { valeur: 'alsace-moselle', libelle: t('outil.zone_alsace') }] });
const rappelsBloc = el('fieldset', { class: 'ro-reglages' }, el('legend', { class: 'ro-etiquette', texte: t('outil.rappels') }));
corps.append(rappelsBloc);
const rappels = [[15, false], [7, true], [1, true]].map(([j, coche]) => ({ j, c: caseACocher(rappelsBloc, { libelle: t('outil.rappel_jours', { n: j }), coche }) }));

const sortie = el('div', { 'aria-live': 'polite' });
corps.append(sortie, el('p', { class: 'ro-aide', texte: t('outil.note', { date: DONNEES.VERIFIE, annee: DONNEES.ANNEE }) }));

const aujourdhui = () => new Date().toISOString().slice(0, 10);
const dans12Mois = (d) => `${Number(d.slice(0, 4)) + 1}${d.slice(4)}`;
const dateLongue = (d) => new Date(`${d}T00:00:00Z`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

function profil() {
  return { forme: forme.lire(), micro: micro.lire(), vl: vl.checked, tva: tva.lire(), ancienRsi: ancienRsi.checked, salaries: salaries.lire(),
    cloture: Number(cloture.value), vehicules: vehicules.checked && forme.lire() === 'societe', cfeAcompte: cfe.checked, zone: zone.lire() };
}

let liste = [];
function maj() {
  const p = profil();
  blocMicro.hidden = p.forme !== 'micro';
  blocSociete.hidden = p.forme !== 'societe';
  vider(sortie);
  const auj = aujourdhui();
  const depuis = auj < `${DONNEES.ANNEE}-01-01` ? `${DONNEES.ANNEE}-01-01` : auj;
  liste = echeancesDe(DONNEES, p, depuis, dans12Mois(auj));
  if (auj > `${DONNEES.ANNEE}-12-31`) { sortie.append(carteResultat('ko', t('outil.annee_passee', { annee: DONNEES.ANNEE }))); return; }
  if (!DONNEES.RELU_PAR_LE_PORTEUR) sortie.append(carteResultat('info', t('outil.a_relire')));
  if (auj < `${DONNEES.ANNEE}-01-01`) sortie.append(el('p', { class: 'ro-aide' }, t('outil.avant_annee', { annee: DONNEES.ANNEE }), ' ',
    el('a', { href: 'https://www.impots.gouv.fr/professionnel/calendrier-fiscal', rel: 'noopener', target: '_blank', texte: t('outil.calendrier_officiel') })));
  if (p.forme === 'micro' && p.vl) sortie.append(el('p', { class: 'ro-aide', texte: t('outil.vl_note') }));
  if (p.forme === 'ei' || p.forme === 'micro') sortie.append(el('p', { class: 'ro-aide', texte: t('outil.revenus_note') }));
  if (!liste.length) { sortie.append(carteResultat('info', t('outil.aucune'))); return; }
  utilise();
  const tb = el('tbody');
  for (const e of liste) {
    const n = joursRestants(e.date, auj);
    tb.append(el('tr', {},
      el('td', { style: 'white-space:nowrap' }, el('strong', { texte: dateLongue(e.date) }), el('br'), el('span', { class: n <= 7 ? 'ro-rouge' : 'ro-aide', texte: n === 0 ? t('outil.aujourdhui') : t('outil.dans_jours', { n }) }),
        e.reporte ? el('span', { class: 'ro-aide', texte: ` · ${t('outil.reporte', { raison: e.reporte })}` }) : null, e.calcule ? el('span', { class: 'ro-aide', texte: ` · ${t('outil.calcule')}` }) : null),
      el('td', {}, el('strong', { texte: e.titre }), el('br'), el('span', { class: 'ro-aide', texte: e.detail }), el('br'),
        el('a', { href: e.source, rel: 'noopener', target: '_blank', class: 'ro-lien', texte: t('outil.source') }), ' · ',
        el('a', { href: lienGoogleAgenda(e), rel: 'noopener', target: '_blank', class: 'ro-lien', texte: t('outil.google') }))));
  }
  sortie.append(carteResultat('ok', t('outil.titre_liste', { n: liste.length })), encadreSimulation(CONSEILS.calendrier),
    el('div', { class: 'ro-ligne-boutons' },
      el('button', { type: 'button', class: 'ro-bouton', onclick: () => {
        const ics = fichierIcs(liste, { rappels: rappels.filter((r) => r.c.checked).map((r) => r.j), cle: `${p.forme}-${p.tva}-${p.salaries}`, mention: mentionPied(CONSEILS.calendrier) });
        telecharger(new Blob([ics], { type: 'text/calendar;charset=utf-8' }), `echeances-${p.forme}-${DONNEES.ANNEE}.ics`);
        mesure('outil_telecharge', { outil: 'calendrier-fiscal-entreprise' });
      } }, t('outil.ics')),
      el('button', { type: 'button', class: 'ro-bouton2', onclick: () => imprimer(`<h1>${echapHtml(t('outil.titre_impression'))}</h1><table style="border-collapse:collapse;font:13px system-ui">${liste.map((e) => `<tr><td style="padding:6px;border-bottom:1px solid #ccc;white-space:nowrap;vertical-align:top"><b>${echapHtml(dateLongue(e.date))}</b></td><td style="padding:6px;border-bottom:1px solid #ccc"><b>${echapHtml(e.titre)}</b><br>${echapHtml(e.detail)}<br><small>${echapHtml(e.source)}</small></td></tr>`).join('')}</table><p style="font:12px system-ui">${echapHtml(t('outil.mention'))}</p><p style="font:11px system-ui;color:#555">${echapHtml(mentionPied(CONSEILS.calendrier))}</p>`, { titre: t('outil.titre_impression') }) }, t('outil.imprimer'))),
    el('div', { class: 'ro-tableau-cadre' }, el('table', { class: 'ro-tableau' }, el('thead', {}, el('tr', {}, el('th', { texte: t('outil.col_date') }), el('th', { texte: t('outil.col_quoi') }))), tb)),
    el('p', { class: 'ro-aide', texte: t('outil.mention') }));
}

[forme, micro, tva, salaries, zone].forEach((x) => x.groupe.addEventListener('change', maj));
[vl, ancienRsi, vehicules, cfe, cloture, ...rappels.map((r) => r.c)].forEach((x) => x.addEventListener('change', maj));
maj();
