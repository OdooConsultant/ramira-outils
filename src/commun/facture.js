// Factures électroniques : extraction du XML d'une Factur-X, lecture CII et UBL, contrôles EN 16931 principaux.
// Logique de lecture portée de Truelle (LectureFacturX.php, Ramira) : chemins XPath CII, montants en centimes.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only

export const NS = {
  rsm: 'urn:un:unece:uncefact:data:standard:CrossIndustryInvoice:100',
  ram: 'urn:un:unece:uncefact:data:standard:ReusableAggregateBusinessInformationEntity:100',
  udt: 'urn:un:unece:uncefact:data:standard:UnqualifiedDataType:100',
  ubl: 'urn:oasis:names:specification:ubl:schema:xsd:Invoice-2',
  ublcn: 'urn:oasis:names:specification:ubl:schema:xsd:CreditNote-2',
  cac: 'urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2',
  cbc: 'urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2',
};

const NOMS_XML = ['factur-x.xml', 'zugferd-invoice.xml', 'xrechnung.xml', 'zugferd_invoice.xml', 'order-x.xml'];

/* ------------------------------------------------------------------ Extraction depuis le PDF (pdf-lib) */

export async function extraireXml(octets) {
  const lib = await import('pdf-lib');
  const { PDFDocument, PDFName, PDFDict, PDFArray, PDFString, PDFHexString, PDFRawStream, decodePDFRawStream } = lib;
  const doc = await PDFDocument.load(octets, { updateMetadata: false, ignoreEncryption: true });
  const cat = doc.catalog;
  const pieces = [];
  const texte = (v) => (v instanceof PDFString || v instanceof PDFHexString ? v.decodeText() : v instanceof PDFName ? v.decodeText() : null);
  const lireSpec = (spec) => {
    if (!(spec instanceof PDFDict)) return;
    const nom = texte(spec.lookup(PDFName.of('UF'))) || texte(spec.lookup(PDFName.of('F'))) || '';
    const ef = spec.lookup(PDFName.of('EF'));
    if (!(ef instanceof PDFDict)) return;
    const flux = ef.lookup(PDFName.of('F')) || ef.lookup(PDFName.of('UF'));
    if (!(flux instanceof PDFRawStream)) return;
    if (pieces.some((p) => p.flux === flux)) return;
    pieces.push({ nom, flux, relation: texte(spec.lookup(PDFName.of('AFRelationship'))) });
  };
  // 1. Arbre des noms /Names /EmbeddedFiles
  const parcourir = (noeud, profondeur = 0) => {
    if (!(noeud instanceof PDFDict) || profondeur > 10) return;
    const noms = noeud.lookup(PDFName.of('Names'));
    if (noms instanceof PDFArray) for (let i = 1; i < noms.size(); i += 2) lireSpec(noms.lookup(i));
    const enfants = noeud.lookup(PDFName.of('Kids'));
    if (enfants instanceof PDFArray) for (let i = 0; i < enfants.size(); i++) parcourir(enfants.lookup(i), profondeur + 1);
  };
  const names = cat.lookup(PDFName.of('Names'));
  if (names instanceof PDFDict) parcourir(names.lookup(PDFName.of('EmbeddedFiles')));
  // 2. Tableau /AF du catalogue (PDF/A-3)
  const af = cat.lookup(PDFName.of('AF'));
  if (af instanceof PDFArray) for (let i = 0; i < af.size(); i++) lireSpec(af.lookup(i));
  // XMP
  let xmp = null;
  const meta = cat.lookup(PDFName.of('Metadata'));
  if (meta instanceof PDFRawStream) {
    try { xmp = new TextDecoder().decode(meta.dict.get(PDFName.of('Filter')) ? decodePDFRawStream(meta).decode() : meta.contents); } catch { /* rien */ }
  }
  const choisie = pieces.find((p) => NOMS_XML.includes(p.nom.toLowerCase())) || pieces.find((p) => /\.xml$/i.test(p.nom));
  // Toutes les pièces jointes, décodées à la demande (outil « Extraire le XML »).
  const fichiers = pieces.map((p) => ({ nom: p.nom || 'piece-jointe', relation: p.relation, octets: () => (p.flux.dict.get(PDFName.of('Filter')) ? decodePDFRawStream(p.flux).decode() : p.flux.contents) }));
  if (!choisie) return { xml: null, nom: null, xmp, pieces: pieces.map((p) => p.nom), fichiers };
  const brut = choisie.flux.dict.get(PDFName.of('Filter')) ? decodePDFRawStream(choisie.flux).decode() : choisie.flux.contents;
  return { xml: new TextDecoder('utf-8').decode(brut), nom: choisie.nom, xmp, relation: choisie.relation, pieces: pieces.map((p) => p.nom), fichiers };
}

/* ------------------------------------------------------------------ Outils XML */

export function lireXml(texte) {
  const doc = new DOMParser().parseFromString(texte.replace(/^﻿/, ''), 'application/xml');
  if (doc.getElementsByTagName('parsererror').length) return null;
  return doc;
}

function enfants(n, ns, nom) { return n ? [...n.children].filter((e) => e.localName === nom && (!ns || e.namespaceURI === ns)) : []; }
function chemin(n, ns, ...noms) {
  let cour = [n];
  // L'espace de noms n'est contrôlé qu'au premier pas : un chemin CII passe de rsm: à ram: puis udt:.
  noms.forEach((nom, i) => { cour = cour.flatMap((x) => enfants(x, i === 0 ? ns : null, nom)); });
  return cour;
}
const premier = (n, ns, ...noms) => chemin(n, ns, ...noms)[0] || null;
const val = (n, ns, ...noms) => { const x = premier(n, ns, ...noms); const v = x ? x.textContent.trim() : ''; return v || null; };

export function centimes(v) {
  if (v == null || !/^-?\d+(\.\d+)?$/.test(String(v).trim())) return null;
  return Math.round(parseFloat(v) * 100);
}

export function date102(v) {
  if (!v || !/^\d{8}$/.test(v)) return null;
  const a = +v.slice(0, 4), m = +v.slice(4, 6), j = +v.slice(6, 8);
  const d = new Date(Date.UTC(a, m - 1, j));
  return d.getUTCFullYear() === a && d.getUTCMonth() === m - 1 && d.getUTCDate() === j ? `${v.slice(0, 4)}-${v.slice(4, 6)}-${v.slice(6, 8)}` : null;
}

/* ------------------------------------------------------------------ Identifiants */

export function luhn(chiffres) {
  if (!/^\d+$/.test(chiffres)) return false;
  let s = 0;
  for (let i = 0; i < chiffres.length; i++) {
    let c = +chiffres[chiffres.length - 1 - i];
    if (i % 2 === 1) { c *= 2; if (c > 9) c -= 9; }
    s += c;
  }
  return s % 10 === 0;
}
export const sirenValide = (s) => /^\d{9}$/.test(s) && luhn(s);
export function siretValide(s) {
  if (!/^\d{14}$/.test(s)) return false;
  // La Poste : ses établissements suivent la somme des chiffres multiple de 5, sauf le siège (00048) qui suit Luhn.
  if (s.startsWith('356000000') && s !== '35600000000048') return [...s].reduce((a, c) => a + +c, 0) % 5 === 0;
  return luhn(s);
}
export function tvaFrValide(v) {
  const m = /^FR([0-9A-Z]{2})(\d{9})$/.exec(v.replace(/\s/g, '').toUpperCase());
  if (!m) return null; // pas un numéro français : non contrôlé
  if (!/^\d{2}$/.test(m[1])) return true; // ancienne clé alphanumérique : non contrôlée
  return +m[1] === (12 + 3 * (+m[2] % 97)) % 97;
}
// Numéro de TVA intracommunautaire français calculé à partir du SIREN : clé = (12 + 3 × (SIREN mod 97)) mod 97.
export const cleTva = (siren) => String((12 + 3 * (Number(siren) % 97)) % 97).padStart(2, '0');
export const numeroTvaFr = (siren) => (sirenValide(String(siren)) ? `FR${cleTva(siren)}${siren}` : '');
export function ibanValide(iban) {
  const s = iban.replace(/\s/g, '').toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(s)) return false;
  const r = (s.slice(4) + s.slice(0, 4)).replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
  let reste = 0;
  for (const c of r) reste = (reste * 10 + +c) % 97;
  return reste === 1;
}

/* ------------------------------------------------------------------ Profils */

export function profilDe(id) {
  if (!id) return null;
  const s = id.toLowerCase();
  if (s.includes('xrechnung')) return 'XRECHNUNG';
  if (s.includes('extended')) return 'EXTENDED';
  if (s.includes('basicwl')) return 'BASIC WL';
  if (s.includes('minimum')) return 'MINIMUM';
  if (s.includes(':basic')) return 'BASIC';
  if (s.startsWith('urn:cen.eu:en16931:2017')) return 'EN 16931';
  return null;
}

const TYPES = { 380: 'Facture', 381: 'Avoir', 384: 'Facture rectificative', 386: 'Facture d’acompte', 389: 'Autofacture', 751: 'Information de facture', 261: 'Autoavoir', 262: 'Avoir global', 383: 'Note de débit', 393: 'Facture d’affacturage', 396: 'Avoir d’affacturage', 875: 'Facture partielle', 876: 'Facture partielle de travaux', 877: 'Facture de solde' };

/* ------------------------------------------------------------------ Lecture CII */

export function lireCii(doc) {
  const r = doc.documentElement;
  if (r.localName !== 'CrossIndustryInvoice') return null;
  const { rsm, ram, udt } = NS;
  const tx = premier(r, rsm, 'SupplyChainTradeTransaction');
  const acc = premier(tx, ram, 'ApplicableHeaderTradeAgreement');
  const reg = premier(tx, ram, 'ApplicableHeaderTradeSettlement');
  const som = premier(reg, ram, 'SpecifiedTradeSettlementHeaderMonetarySummation');
  const partie = (p) => p && {
    nom: val(p, ram, 'Name'),
    siren: val(p, ram, 'SpecifiedLegalOrganization', 'ID'),
    tva: enfants(p, ram, 'SpecifiedTaxRegistration').map((x) => val(x, ram, 'ID')).find((v) => v && /^[A-Z]{2}/.test(v)) || null,
    adresse: [val(p, ram, 'PostalTradeAddress', 'LineOne'), val(p, ram, 'PostalTradeAddress', 'LineTwo'), [val(p, ram, 'PostalTradeAddress', 'PostcodeCode'), val(p, ram, 'PostalTradeAddress', 'CityName')].filter(Boolean).join(' ')].filter(Boolean).join(', '),
    pays: val(p, ram, 'PostalTradeAddress', 'CountryID'),
    email: val(p, ram, 'URIUniversalCommunication', 'URIID'),
  };
  const lignes = chemin(tx, ram, 'IncludedSupplyChainTradeLineItem').map((l) => ({
    id: val(l, ram, 'AssociatedDocumentLineDocument', 'LineID'),
    nom: val(l, ram, 'SpecifiedTradeProduct', 'Name'),
    quantite: val(l, ram, 'SpecifiedLineTradeDelivery', 'BilledQuantity'),
    unite: premier(l, ram, 'SpecifiedLineTradeDelivery', 'BilledQuantity')?.getAttribute('unitCode') || null,
    prix: val(l, ram, 'SpecifiedLineTradeAgreement', 'NetPriceProductTradePrice', 'ChargeAmount'),
    taux: val(l, ram, 'SpecifiedLineTradeSettlement', 'ApplicableTradeTax', 'RateApplicablePercent'),
    montant: val(l, ram, 'SpecifiedLineTradeSettlement', 'SpecifiedTradeSettlementLineMonetarySummation', 'LineTotalAmount'),
  }));
  const ventilation = enfants(reg, ram, 'ApplicableTradeTax').map((x) => ({
    categorie: val(x, ram, 'CategoryCode'), taux: val(x, ram, 'RateApplicablePercent'), base: val(x, ram, 'BasisAmount'), montant: val(x, ram, 'CalculatedAmount'), motif: val(x, ram, 'ExemptionReason'),
  }));
  const remises = enfants(reg, ram, 'SpecifiedTradeAllowanceCharge').map((x) => ({ frais: val(x, ram, 'ChargeIndicator', 'Indicator') === 'true', montant: val(x, ram, 'ActualAmount') }));
  const totalTva = enfants(som, ram, 'TaxTotalAmount').map((x) => ({ montant: x.textContent.trim(), devise: x.getAttribute('currencyID') }));
  const devise = val(reg, ram, 'InvoiceCurrencyCode');
  return {
    format: 'CII', profilId: val(r, rsm, 'ExchangedDocumentContext', 'GuidelineSpecifiedDocumentContextParameter', 'ID'),
    numero: val(r, rsm, 'ExchangedDocument', 'ID'), type: val(r, rsm, 'ExchangedDocument', 'TypeCode'),
    dateBrute: val(r, rsm, 'ExchangedDocument', 'IssueDateTime', 'DateTimeString'),
    echeanceBrute: val(reg, ram, 'SpecifiedTradePaymentTerms', 'DueDateDateTime', 'DateTimeString'),
    conditions: val(reg, ram, 'SpecifiedTradePaymentTerms', 'Description'),
    devise, vendeur: partie(premier(acc, ram, 'SellerTradeParty')), acheteur: partie(premier(acc, ram, 'BuyerTradeParty')),
    lignes, ventilation, remises,
    totaux: {
      lignes: val(som, ram, 'LineTotalAmount'), remises: val(som, ram, 'AllowanceTotalAmount'), frais: val(som, ram, 'ChargeTotalAmount'),
      ht: val(som, ram, 'TaxBasisTotalAmount'), tva: (totalTva.find((x) => !x.devise || x.devise === devise) || totalTva[0] || {}).montant || null,
      ttc: val(som, ram, 'GrandTotalAmount'), acompte: val(som, ram, 'TotalPrepaidAmount'), arrondi: val(som, ram, 'RoundingAmount'), du: val(som, ram, 'DuePayableAmount'),
    },
    iban: val(reg, ram, 'SpecifiedTradeSettlementPaymentMeans', 'PayeePartyCreditorFinancialAccount', 'IBANID'),
    notes: chemin(r, rsm, 'ExchangedDocument').flatMap((d) => enfants(d, ram, 'IncludedNote')).map((n) => val(n, ram, 'Content')).filter(Boolean),
    udt,
  };
}

/* ------------------------------------------------------------------ Lecture UBL (affichage seulement) */

export function lireUbl(doc) {
  const r = doc.documentElement;
  if (r.localName !== 'Invoice' && r.localName !== 'CreditNote') return null;
  const { cac, cbc } = NS;
  const avoir = r.localName === 'CreditNote';
  const partie = (p) => p && {
    nom: val(p, cac, 'PartyLegalEntity', 'RegistrationName') || val(p, cac, 'PartyName', 'Name'),
    siren: val(p, cac, 'PartyLegalEntity', 'CompanyID'),
    tva: val(p, cac, 'PartyTaxScheme', 'CompanyID'),
    adresse: [val(p, cac, 'PostalAddress', 'StreetName'), [val(p, cac, 'PostalAddress', 'PostalZone'), val(p, cac, 'PostalAddress', 'CityName')].filter(Boolean).join(' ')].filter(Boolean).join(', '),
    pays: val(p, cac, 'PostalAddress', 'Country', 'IdentificationCode'),
    email: val(p, cbc, 'EndpointID'),
  };
  const ligneNom = avoir ? 'CreditNoteLine' : 'InvoiceLine';
  const lignes = enfants(r, cac, ligneNom).map((l) => ({
    id: val(l, cbc, 'ID'), nom: val(l, cac, 'Item', 'Name'),
    quantite: val(l, cbc, avoir ? 'CreditedQuantity' : 'InvoicedQuantity'),
    unite: premier(l, cbc, avoir ? 'CreditedQuantity' : 'InvoicedQuantity')?.getAttribute('unitCode') || null,
    prix: val(l, cac, 'Price', 'PriceAmount'), taux: val(l, cac, 'Item', 'ClassifiedTaxCategory', 'Percent'), montant: val(l, cbc, 'LineExtensionAmount'),
  }));
  const tt = premier(r, cac, 'TaxTotal');
  const som = premier(r, cac, 'LegalMonetaryTotal');
  return {
    format: 'UBL', profilId: val(r, cbc, 'CustomizationID'), numero: val(r, cbc, 'ID'),
    type: val(r, cbc, avoir ? 'CreditNoteTypeCode' : 'InvoiceTypeCode') || (avoir ? '381' : '380'),
    dateIso: val(r, cbc, 'IssueDate'), echeanceIso: val(r, cbc, 'DueDate'), conditions: val(r, cac, 'PaymentTerms', 'Note'),
    devise: val(r, cbc, 'DocumentCurrencyCode'),
    vendeur: partie(premier(r, cac, 'AccountingSupplierParty', 'Party')), acheteur: partie(premier(r, cac, 'AccountingCustomerParty', 'Party')),
    lignes,
    ventilation: enfants(tt, cac, 'TaxSubtotal').map((x) => ({ categorie: val(x, cac, 'TaxCategory', 'ID'), taux: val(x, cac, 'TaxCategory', 'Percent'), base: val(x, cbc, 'TaxableAmount'), montant: val(x, cbc, 'TaxAmount') })),
    totaux: { lignes: val(som, cbc, 'LineExtensionAmount'), ht: val(som, cbc, 'TaxExclusiveAmount'), tva: val(tt, cbc, 'TaxAmount'), ttc: val(som, cbc, 'TaxInclusiveAmount'), acompte: val(som, cbc, 'PrepaidAmount'), du: val(som, cbc, 'PayableAmount') },
    iban: val(r, cac, 'PaymentMeans', 'PayeeFinancialAccount', 'ID'),
    notes: enfants(r, cbc, 'Note').map((n) => n.textContent.trim()).filter(Boolean),
  };
}

/* ------------------------------------------------------------------ Contrôles EN 16931 (CII)
 * Chaque contrôle : { id, statut: 'ok' | 'erreur' | 'avert', regle, vars }.
 * On ne dit jamais « conforme » : on compte les contrôles faits.
 */
export function controler(f, contexte = {}) {
  const c = [];
  const ajoute = (id, statut, regle, vars = {}) => c.push({ id, statut, regle, vars });
  const ecart = (a, b) => a != null && b != null && Math.abs(a - b) > 1; // tolérance : 1 centime
  const profil = profilDe(f.profilId);
  const complet = profil && !['MINIMUM', 'BASIC WL'].includes(profil);

  if (contexte.nomPiece) {
    ajoute('xml_trouve', 'ok', null, { nom: contexte.nomPiece });
    if (!['factur-x.xml', 'zugferd-invoice.xml', 'xrechnung.xml'].includes(contexte.nomPiece.toLowerCase())) ajoute('nom_piece', 'avert', null, { v: contexte.nomPiece });
  }
  ajoute('xml_lisible', 'ok', null);
  ajoute('profil', profil ? 'ok' : 'erreur', 'BR-01', { profil: profil || '', v: f.profilId || '—' });
  if (profil && !complet) ajoute('profil_reforme', 'avert', null, { profil });
  if (contexte.xmp !== undefined && profil && profil !== 'XRECHNUNG') {
    const niveau = contexte.xmp ? (/ConformanceLevel[^>]*>\s*([^<]+?)\s*<|ConformanceLevel="([^"]+)"/i.exec(contexte.xmp) || []).slice(1).find(Boolean) : null;
    const attendu = profil.replace(' ', '').replace('EN16931', 'EN 16931');
    const ok = niveau && niveau.toUpperCase().replace(/\s/g, '') === attendu.toUpperCase().replace(/\s/g, '');
    ajoute('xmp', ok ? 'ok' : 'avert', null, { v: niveau || '—', profil });
  }
  ajoute('numero', f.numero ? 'ok' : 'erreur', 'BR-02', { v: f.numero || '' });
  const date = date102(f.dateBrute);
  ajoute('date', date ? 'ok' : 'erreur', 'BR-03', { v: date || f.dateBrute || '' });
  ajoute('type', f.type && TYPES[f.type] ? 'ok' : 'erreur', 'BR-04', { v: f.type || '—', libelle: TYPES[f.type] || '' });
  ajoute('devise', f.devise && /^[A-Z]{3}$/.test(f.devise) ? 'ok' : 'erreur', 'BR-05', { v: f.devise || '—' });
  ajoute('vendeur_nom', f.vendeur?.nom ? 'ok' : 'erreur', 'BR-06', { v: f.vendeur?.nom || '' });
  ajoute('acheteur_nom', f.acheteur?.nom ? 'ok' : 'erreur', 'BR-07', { v: f.acheteur?.nom || '' });
  if (complet) {
    ajoute('vendeur_pays', f.vendeur?.pays ? 'ok' : 'erreur', 'BR-09', { v: f.vendeur?.pays || '' });
    ajoute('acheteur_pays', f.acheteur?.pays ? 'ok' : 'erreur', 'BR-11', { v: f.acheteur?.pays || '' });
  }
  const francais = (p) => !p?.pays || p.pays === 'FR';
  // SIREN, TVA
  const sv = f.vendeur?.siren;
  if (sv && /^\d{9}$/.test(sv)) ajoute('vendeur_siren', sirenValide(sv) ? 'ok' : 'erreur', null, { v: sv });
  else if (sv && /^\d{14}$/.test(sv)) ajoute('vendeur_siren', siretValide(sv) ? 'ok' : 'erreur', null, { v: sv });
  else if (francais(f.vendeur)) ajoute('vendeur_siren_absent', 'avert', 'BT-30', {});
  if (f.vendeur?.tva) { const r = tvaFrValide(f.vendeur.tva); if (r !== null) ajoute('vendeur_tva', r ? 'ok' : 'erreur', null, { v: f.vendeur.tva }); }
  const sa = f.acheteur?.siren;
  if (sa && /^\d{9}$/.test(sa)) ajoute('acheteur_siren', sirenValide(sa) ? 'ok' : 'erreur', null, { v: sa });
  else if (sa && /^\d{14}$/.test(sa)) ajoute('acheteur_siren', siretValide(sa) ? 'ok' : 'erreur', null, { v: sa });
  else if (francais(f.acheteur)) ajoute('acheteur_siren_absent', 'avert', 'BT-47', {});
  if (f.acheteur?.tva) { const r = tvaFrValide(f.acheteur.tva); if (r !== null) ajoute('acheteur_tva', r ? 'ok' : 'erreur', null, { v: f.acheteur.tva }); }
  if (complet && !f.acheteur?.email) ajoute('email_acheteur', 'avert', 'BT-49', {});

  const m = (x) => centimes(x);
  const T = f.totaux;
  if (complet) {
    ajoute('lignes', f.lignes.length ? 'ok' : 'erreur', 'BR-16', { n: f.lignes.length });
    const manques = [];
    f.lignes.forEach((l, i) => {
      const champs = [];
      if (!l.id) champs.push('BT-126'); if (!l.quantite) champs.push('BT-129'); if (!l.montant) champs.push('BT-131'); if (!l.prix) champs.push('BT-146'); if (!l.nom) champs.push('BT-153');
      if (champs.length) manques.push({ ligne: l.id || i + 1, champs: champs.join(', ') });
    });
    if (f.lignes.length) ajoute('lignes_champs', manques.length ? 'erreur' : 'ok', 'BR-21 à BR-26', manques[0] ? { ligne: manques[0].ligne, champs: manques[0].champs, n: manques.length } : {});
    if (f.lignes.length && T.lignes != null) {
      const s = f.lignes.reduce((a, l) => a + (m(l.montant) || 0), 0);
      ajoute('somme_lignes', ecart(s, m(T.lignes)) ? 'erreur' : 'ok', 'BR-CO-10', { calc: s, annonce: m(T.lignes) });
    }
    if (T.lignes != null && T.ht != null) {
      const calc = m(T.lignes) - (m(T.remises) || 0) + (m(T.frais) || 0);
      ajoute('base_ht', ecart(calc, m(T.ht)) ? 'erreur' : 'ok', 'BR-CO-13', { calc, annonce: m(T.ht) });
    }
  }
  ajoute('ventilation', f.ventilation.length ? 'ok' : 'erreur', 'BR-CO-18', { n: f.ventilation.length });
  if (f.ventilation.length && T.tva != null) {
    const s = f.ventilation.reduce((a, v) => a + (m(v.montant) || 0), 0);
    ajoute('tva_total', ecart(s, m(T.tva)) ? 'erreur' : 'ok', 'BR-CO-14', { calc: s, annonce: m(T.tva) });
  }
  const fausse = f.ventilation.find((v) => v.base != null && v.taux != null && v.montant != null && ecart(Math.round(m(v.base) * parseFloat(v.taux) / 100), m(v.montant)));
  if (f.ventilation.length) ajoute('tva_taux', fausse ? 'erreur' : 'ok', 'BR-S-09', fausse ? { taux: fausse.taux, base: m(fausse.base), calc: Math.round(m(fausse.base) * parseFloat(fausse.taux) / 100), annonce: m(fausse.montant) } : {});
  if (T.ht != null && T.ttc != null) {
    const calc = m(T.ht) + (m(T.tva) || 0);
    ajoute('ttc', ecart(calc, m(T.ttc)) ? 'erreur' : 'ok', 'BR-CO-15', { calc, annonce: m(T.ttc) });
  }
  if (T.ttc != null && T.du != null) {
    const calc = m(T.ttc) - (m(T.acompte) || 0) + (m(T.arrondi) || 0);
    ajoute('net_a_payer', ecart(calc, m(T.du)) ? 'erreur' : 'ok', 'BR-CO-16', { calc, annonce: m(T.du) });
  }
  const echeance = date102(f.echeanceBrute);
  if ((m(T.du) || 0) > 0) ajoute('echeance', echeance || f.conditions ? 'ok' : 'erreur', 'BR-CO-25', {});
  if (echeance && date && echeance < date) ajoute('echeance_ordre', 'avert', null, { e: echeance, d: date });
  if (f.iban) ajoute('iban', ibanValide(f.iban) ? 'ok' : 'erreur', null, { v: f.iban });
  return { profil, controles: c, date, echeance };
}
