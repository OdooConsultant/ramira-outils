// Lettres de relance d'une facture impayée (1re relance, 2e relance) et mise en demeure de payer, en PDF ou en Word.
// Pénalités calculées par src/commun/penalites.js (même calcul que l'outil penalites-de-retard). QR code de paiement SEPA (EPC).
// Sources : https://entreprendre.service-public.gouv.fr/vosdroits/F23211 et Code civil art. 1344-1. Vérifié le 11/12/2026.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, el, vider, puces, telecharger, mesure } from '../commun/commun.js';
import { monterOutilTexte, champTexte, zoneTexte, boutonCopier } from '../commun/outil-texte.js';
import { carteResultat } from '../commun/outil-saisie.js';
import { imprimer, echapHtml } from '../commun/impression.js';
import { ibanValide } from '../commun/facture.js';
import { texteSepa } from '../commun/donnees-qr.js';
import { matrice } from '../commun/qr.js';
import { construireLettre, enTexte, fichiersDocx, enteteFactures, ligneFacture, centimes, dateFr, euros, SOURCES, VERIFIE } from '../commun/lettres-relance.js';
import { MINIMUM } from '../commun/penalites.js';
import { encadreSimulation, mentionPied, CONSEILS } from '../commun/simulation.js';

const textes = lireTextes();
const t = creerT(textes);
const racine = document.querySelector('[data-outil]');
const { corps, utilise } = monterOutilTexte(racine, 'lettre-relance-facture-impayee');
const q = new URLSearchParams(location.search);
const aujourdhui = new Date().toISOString().slice(0, 10);
const niveauDepart = q.get('niveau') || racine.dataset.niveau || 'relance1';

const niveau = puces(corps, { titre: t('outil.niveau'), nom: 'niveau', valeur: ['relance1', 'relance2', 'demeure'].includes(niveauDepart) ? niveauDepart : 'relance1', choix: [
  { valeur: 'relance1', libelle: t('outil.relance1'), aide: t('outil.relance1_aide') },
  { valeur: 'relance2', libelle: t('outil.relance2'), aide: t('outil.relance2_aide') },
  { valeur: 'demeure', libelle: t('outil.demeure'), aide: t('outil.demeure_aide') }] });
const debiteur = puces(corps, { titre: t('outil.debiteur'), nom: 'debiteur', valeur: q.get('client') === 'particulier' ? 'particulier' : 'pro', choix: [
  { valeur: 'pro', libelle: t('outil.debiteur_pro'), aide: t('outil.debiteur_pro_aide') },
  { valeur: 'particulier', libelle: t('outil.debiteur_particulier'), aide: t('outil.debiteur_particulier_aide') }] });

// Vous / votre client
const parties = el('div', { class: 'ro-reglages ro-deux-colonnes' });
corps.append(parties);
const colA = el('fieldset', { class: 'ro-reglages' }, el('legend', { class: 'ro-etiquette', texte: t('outil.vous') }));
const colB = el('fieldset', { class: 'ro-reglages' }, el('legend', { class: 'ro-etiquette', texte: t('outil.client') }));
parties.append(colA, colB);
const memo = (() => { try { return JSON.parse(localStorage.getItem('ramira-lettre-creancier') || '{}'); } catch { return {}; } })();
const cNom = champTexte(colA, { libelle: t('outil.nom'), valeur: memo.nom || '', attrs: { autocomplete: 'organization', maxlength: '120' } });
const cAdresse = zoneTexte(colA, { libelle: t('outil.adresse'), lignes: 3, valeur: memo.adresse || '', attrs: { maxlength: '300' } });
const cSiret = champTexte(colA, { libelle: t('outil.siret'), valeur: memo.siret || '', attrs: { inputmode: 'numeric', maxlength: '17' } });
colA.append(el('button', { type: 'button', class: 'ro-lien', onclick: () => {
  try { localStorage.removeItem('ramira-lettre-creancier'); } catch { /* rien */ }
  [cNom, cAdresse, cSiret, ville, iban, bic].forEach((x) => { x.value = ''; });
  maj();
} }, t('outil.oublier')));
const dNom = champTexte(colB, { libelle: t('outil.nom_client'), attrs: { maxlength: '120' } });
const dAdresse = zoneTexte(colB, { libelle: t('outil.adresse'), lignes: 3, attrs: { maxlength: '300' } });

// Factures
const blocFactures = el('fieldset', { class: 'ro-reglages' }, el('legend', { class: 'ro-etiquette', texte: t('outil.factures') }));
const listeFactures = el('div');
blocFactures.append(listeFactures, el('button', { type: 'button', class: 'ro-lien', onclick: () => { ajouterFacture(); maj(); } }, `+ ${t('outil.ajouter_facture')}`));
corps.append(blocFactures);
const factures = [];
function ajouterFacture(v = {}) {
  const ligne = el('div', { class: 'ro-deux-colonnes', style: 'border-top:1px solid var(--ro-bord);padding-top:8px' });
  const f = {
    numero: champTexte(ligne, { libelle: t('outil.numero'), valeur: v.numero || '', attrs: { maxlength: '40' } }),
    montant: champTexte(ligne, { libelle: t('outil.montant'), valeur: v.montant || '', placeholder: '1 200,00', attrs: { inputmode: 'decimal' } }),
    date: champTexte(ligne, { libelle: t('outil.date_facture'), type: 'date', valeur: v.date || '' }),
    echeance: champTexte(ligne, { libelle: t('outil.echeance'), type: 'date', valeur: v.echeance || '' }),
    ligne,
  };
  const retirer = el('button', { type: 'button', class: 'ro-lien', onclick: () => { if (factures.length > 1) { factures.splice(factures.indexOf(f), 1); ligne.remove(); maj(); } } }, t('outil.retirer_facture'));
  ligne.append(retirer);
  [f.numero, f.montant, f.date, f.echeance].forEach((x) => x.addEventListener('input', plusTard));
  factures.push(f);
  listeFactures.append(ligne);
}

// Lettre
const blocLettre = el('div', { class: 'ro-reglages ro-deux-colonnes' });
corps.append(blocLettre);
const ville = champTexte(blocLettre, { libelle: t('outil.ville'), valeur: memo.ville || '', attrs: { maxlength: '60' } });
const dateLettre = champTexte(blocLettre, { libelle: t('outil.date_lettre'), type: 'date', valeur: aujourdhui });
const premiere = champTexte(blocLettre, { libelle: t('outil.date_premiere'), type: 'date', aide: t('outil.date_premiere_aide') });
const delai = puces(corps, { titre: t('outil.delai'), nom: 'delai', valeur: '8', choix: [{ valeur: '8', libelle: t('outil.jours', { n: 8 }) }, { valeur: '15', libelle: t('outil.jours', { n: 15 }) }] });
const blocTaux = el('div', { class: 'ro-reglages' });
corps.append(blocTaux);
const taux = puces(blocTaux, { titre: t('outil.taux'), nom: 'taux', valeur: 'legal', choix: [
  { valeur: 'legal', libelle: t('outil.taux_legal') }, { valeur: 'minimum', libelle: t('outil.taux_minimum', { taux: MINIMUM.taux.toLocaleString('fr-FR') }) }, { valeur: 'libre', libelle: t('outil.taux_libre') }] });
const tauxLibre = champTexte(blocTaux, { libelle: t('outil.taux_cgv'), placeholder: '10', attrs: { inputmode: 'decimal' } });
const blocPaiement = el('fieldset', { class: 'ro-reglages ro-deux-colonnes' }, el('legend', { class: 'ro-etiquette', texte: t('outil.paiement') }));
corps.append(blocPaiement);
const iban = champTexte(blocPaiement, { libelle: 'IBAN', valeur: memo.iban || '', attrs: { maxlength: '42', autocapitalize: 'characters', spellcheck: 'false' } });
const bic = champTexte(blocPaiement, { libelle: t('outil.bic'), valeur: memo.bic || '', attrs: { maxlength: '11', autocapitalize: 'characters' } });
const signature = el('input', { type: 'file', accept: 'image/png,image/jpeg', class: 'ro-champ' });
corps.append(el('div', { class: 'ro-champ-bloc' }, el('label', { class: 'ro-etiquette', texte: t('outil.signature') }), signature, el('p', { class: 'ro-aide', texte: t('outil.signature_aide') })));
let imageSignature = null;
signature.addEventListener('change', async () => {
  const f = signature.files?.[0];
  imageSignature = f ? { octets: new Uint8Array(await f.arrayBuffer()), png: f.type === 'image/png', url: URL.createObjectURL(f) } : null;
  maj();
});

const sortie = el('div', { 'aria-live': 'polite' });
corps.append(sortie, el('p', { class: 'ro-aide', texte: t('outil.note', { date: VERIFIE }) }));

// Arrivée depuis « Pénalités de retard » : montant, échéance et numéro dans l'adresse.
ajouterFacture({ numero: q.get('numero') || '', montant: q.get('montant') || '', echeance: q.get('echeance') || '', date: q.get('date') || '' });

function donnees() {
  return {
    niveau: niveau.lire(), debiteur: debiteur.lire(), dateLettre: dateLettre.value, delai: Number(delai.lire()), ville: ville.value,
    taux: taux.lire(), tauxLibre: Number(tauxLibre.value.replace(',', '.')) || 0, datePremiereRelance: premiere.value,
    creancier: { nom: cNom.value, adresse: cAdresse.value, siret: cSiret.value.replace(/\s/g, '') },
    debiteurNom: dNom.value, debiteurAdresse: dAdresse.value,
    factures: factures.map((f) => ({ numero: f.numero.value, date: f.date.value, echeance: f.echeance.value, montant: centimes(f.montant.value) })),
    iban: iban.value.replace(/\s/g, '').toUpperCase().replace(/(.{4})(?=.)/g, '$1 '), bic: bic.value.trim().toUpperCase(),
  };
}

const ibanOk = (d) => d.iban && ibanValide(d.iban);
const qrSepa = (d, l) => (ibanOk(d) && d.creancier.nom.trim() ? matrice(texteSepa({ nom: d.creancier.nom.trim(), iban: d.iban, bic: d.bic, montant: (l.montants.total / 100).toFixed(2), texte: `Factures ${d.factures.map((f) => f.numero).filter(Boolean).join(' ')}`.slice(0, 140) }), 'M') : null);

function htmlLettre(d, l) {
  const pro = d.debiteur === 'pro';
  const e = echapHtml, br = (s) => e(s).replace(/\n/g, '<br>');
  const parts = [`<div style="display:flex;justify-content:space-between;gap:24px;margin-bottom:24px"><div>${br(d.creancier.nom || '…')}<br>${br(d.creancier.adresse || '…')}${d.creancier.siret ? `<br>SIRET ${e(d.creancier.siret)}` : ''}</div>`,
    `<div style="text-align:right">${br(d.debiteurNom || '…')}<br>${br(d.debiteurAdresse || '…')}</div></div>`,
    `<p style="text-align:right">${e(d.ville || '…')}, le ${e(dateFr(d.dateLettre))}</p>`];
  if (l.mention) parts.push(`<p><b>${e(l.mention)}</b></p>`);
  parts.push(`<p><b>Objet : ${e(l.objet)}</b></p>`);
  for (const b of l.blocs) {
    if (b.type === 'para') parts.push(`<p>${e(b.texte)}</p>`);
    else if (b.type === 'liste') parts.push(`<p>${e(b.titre)}</p><ul>${b.lignes.map((x) => `<li>${e(x)}</li>`).join('')}</ul>`);
    else parts.push(`<table style="border-collapse:collapse;width:100%;margin:8px 0;font-size:.92em"><tr>${enteteFactures(pro).map((h) => `<th style="text-align:left;border-bottom:1px solid #999;padding:4px">${e(h)}</th>`).join('')}</tr>${l.montants.lignes.map((x) => `<tr>${ligneFacture(x, pro, l.montants.reclame).map((c) => `<td style="border-bottom:1px solid #ddd;padding:4px">${e(c)}</td>`).join('')}</tr>`).join('')}</table>`);
  }
  if (ibanOk(d)) parts.push(`<p>Paiement par virement : IBAN ${e(d.iban)}${d.bic ? `, BIC ${e(d.bic)}` : ''}.</p>`);
  parts.push(`<div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:16px"><div>${qrHtml(d, l)}</div><div style="text-align:right">${imageSignature ? `<img src="${imageSignature.url}" alt="" style="max-width:160px;max-height:80px;display:block;margin-left:auto">` : ''}${e(d.creancier.nom || '…')}</div></div>`);
  return parts.join('');
}
function qrHtml(d, l) {
  const m = qrSepa(d, l);
  if (!m) return '';
  let r = '';
  for (let y = 0; y < m.n; y++) for (let x = 0; x < m.n; x++) if (m.sombre(y, x)) r += `M${x + 4} ${y + 4}h1v1h-1z`;
  return `<svg viewBox="0 0 ${m.n + 8} ${m.n + 8}" width="96" height="96" role="img" aria-label="QR code de paiement"><rect width="100%" height="100%" fill="#fff"/><path d="${r}" fill="#000"/></svg><div style="font-size:.75em;color:#555">${echapHtml(t('outil.qr_legende'))}</div>`;
}

async function pdfLettre(d, l) {
  const { documentPdf } = await import('../commun/pdf-document.js');
  const pro = d.debiteur === 'pro';
  const blocs = [
    { type: 'deux-colonnes', gauche: `${d.creancier.nom || '…'}\n${d.creancier.adresse || '…'}${d.creancier.siret ? `\nSIRET ${d.creancier.siret}` : ''}`, droite: `${d.debiteurNom || '…'}\n${d.debiteurAdresse || '…'}` },
    { type: 'para', texte: `${d.ville || '…'}, le ${dateFr(d.dateLettre)}`, droite: true },
  ];
  if (l.mention) blocs.push({ type: 'para', texte: l.mention, gras: true });
  blocs.push({ type: 'para', texte: `Objet : ${l.objet}`, gras: true, apres: 12 });
  for (const b of l.blocs) {
    if (b.type === 'para') blocs.push({ type: 'para', texte: b.texte });
    else if (b.type === 'liste') blocs.push({ type: 'para', texte: b.titre, apres: 2 }, ...b.lignes.map((x) => ({ type: 'para', texte: `– ${x}`, apres: 2 })), { type: 'espace', h: 6 });
    else blocs.push({ type: 'tableau', entete: enteteFactures(pro), lignes: l.montants.lignes.map((x) => ligneFacture(x, pro, l.montants.reclame)), largeurs: pro ? [110, 85, 85, 101.28, 101.28] : [140, 110, 110, 122.28] });
  }
  if (ibanOk(d)) blocs.push({ type: 'para', texte: `Paiement par virement : IBAN ${d.iban}${d.bic ? `, BIC ${d.bic}` : ''}.` });
  const m = qrSepa(d, l);
  if (m) blocs.push({ type: 'qr', matrice: m, cote: 90, legende: t('outil.qr_legende') });
  if (imageSignature) blocs.push({ type: 'image', octets: imageSignature.octets, png: imageSignature.png, largeur: 140, droite: true });
  blocs.push({ type: 'para', texte: d.creancier.nom || '…', droite: true });
  return documentPdf(blocs, { titre: l.objet, auteur: d.creancier.nom || 'Ramira outils', mention: mentionPied(CONSEILS.lettres) });
}

async function docx(d, l) {
  const { zipSync, strToU8 } = await import('fflate');
  const f = fichiersDocx(d, l, mentionPied(CONSEILS.lettres));
  return new Blob([zipSync(Object.fromEntries(Object.entries(f).map(([k, v]) => [k, strToU8(v)])), { level: 6 })], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}

const nomFichier = (d) => `${d.niveau === 'demeure' ? 'mise-en-demeure' : d.niveau === 'relance2' ? 'deuxieme-relance' : 'relance'}-${(d.factures[0]?.numero || 'facture').replace(/[^\w-]+/g, '-')}`;

function maj() {
  blocTaux.hidden = debiteur.lire() !== 'pro' || niveau.lire() === 'relance1';
  tauxLibre.closest('.ro-champ-bloc').hidden = taux.lire() !== 'libre';
  premiere.closest('.ro-champ-bloc').hidden = niveau.lire() !== 'relance2';
  vider(sortie);
  const d = donnees();
  if (!d.factures.some((f) => f.montant)) { sortie.append(carteResultat('info', t('outil.commencer'))); return; }
  utilise();
  try { localStorage.setItem('ramira-lettre-creancier', JSON.stringify({ nom: cNom.value, adresse: cAdresse.value, siret: cSiret.value, ville: ville.value, iban: iban.value, bic: bic.value })); } catch { /* stockage refusé */ }
  const l = construireLettre(d);
  const avert = [];
  if (l.manquants.length) avert.push(t('outil.manquants', { n: l.manquants.length }));
  if (d.iban.trim() && !ibanOk(d)) avert.push(t('outil.iban_faux'));
  if (d.debiteur === 'pro' && d.taux === 'libre' && !(d.tauxLibre > 0)) avert.push(t('outil.taux_manquant'));
  if (avert.length) sortie.append(carteResultat('ko', t('outil.a_completer'), avert));
  const m = l.montants;
  const lignes = [t('outil.r_principal', { montant: euros(m.principal) })];
  if (d.debiteur === 'pro') lignes.push(t('outil.r_penalites', { montant: euros(m.penalites) }), t('outil.r_indemnites', { montant: euros(m.indemnites) }));
  if (!m.reclame && d.debiteur === 'pro') lignes.push(t('outil.r_non_reclame'));
  if (d.debiteur === 'particulier') lignes.push(t('outil.r_particulier'));
  sortie.append(carteResultat('info', t('outil.r_total', { montant: euros(m.total), date: dateFr(m.dateLimite) }), lignes), encadreSimulation(CONSEILS.lettres));
  const apercu = el('div', { class: 'ro-lettre', style: 'background:#fff;border:1px solid var(--ro-bord);border-radius:8px;padding:clamp(16px,5vw,48px);font:15px/1.5 Georgia,serif;max-width:794px;margin:12px auto;box-shadow:0 1px 6px rgba(0,0,0,.08)' });
  apercu.innerHTML = htmlLettre(d, l); // tout le texte saisi passe par echapHtml
  const bPdf = el('button', { type: 'button', class: 'ro-bouton', onclick: async () => {
    bPdf.disabled = true;
    try { telecharger(await pdfLettre(donnees(), construireLettre(donnees())), `${nomFichier(d)}.pdf`); mesure('outil_telecharge', { outil: 'lettre-relance-facture-impayee', format: 'pdf' }); } finally { bPdf.disabled = false; }
  } }, t('outil.pdf'));
  const bWord = el('button', { type: 'button', class: 'ro-bouton2', onclick: async () => {
    telecharger(await docx(donnees(), construireLettre(donnees())), `${nomFichier(d)}.docx`); mesure('outil_telecharge', { outil: 'lettre-relance-facture-impayee', format: 'docx' });
  } }, t('outil.word'));
  sortie.append(el('div', { class: 'ro-ligne-boutons' }, bPdf, bWord, boutonCopier(t, () => enTexte(donnees(), construireLettre(donnees()))),
    el('button', { type: 'button', class: 'ro-bouton2', onclick: () => imprimer(`<div style="font:14px/1.5 Georgia,serif;max-width:700px;margin:auto">${htmlLettre(donnees(), construireLettre(donnees()))}<p style="font:10px system-ui;color:#555;margin-top:32px">${echapHtml(mentionPied(CONSEILS.lettres))}</p></div>`, { titre: l.objet }) }, t('outil.imprimer'))), apercu);
  if (d.niveau === 'demeure') {
    sortie.append(carteResultat('info', t('outil.suites_titre'), [t('outil.suites_recommande'), t('outil.suites_injonction'),
      el('p', {}, el('a', { href: SOURCES.injonction, rel: 'noopener', target: '_blank', texte: t('outil.suites_lien') }))]));
  }
  sortie.append(el('p', { class: 'ro-aide' }, t('outil.mention'), ' ', el('a', { href: SOURCES.penalites, rel: 'noopener', target: '_blank', texte: t('outil.source') })));
  const penal = textes.liens?.['penalites-de-retard'];
  if (penal && d.debiteur === 'pro') sortie.append(el('p', {}, el('a', { href: penal, class: 'ro-lien', 'data-autre-outil': 'penalites-de-retard' }, t('outil.voir_penalites'))));
}

let minuteur = 0;
function plusTard() { clearTimeout(minuteur); minuteur = setTimeout(maj, 250); }
[cNom, cAdresse, cSiret, dNom, dAdresse, ville, dateLettre, premiere, tauxLibre, iban, bic].forEach((x) => x.addEventListener('input', plusTard));
[niveau, debiteur, delai, taux].forEach((x) => x.groupe.addEventListener('change', maj));
maj();
