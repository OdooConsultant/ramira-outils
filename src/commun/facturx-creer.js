// Créer une Factur-X : calcul des totaux en centimes, XML CII au profil EN 16931, métadonnées XMP Factur-X.
// Structure reprise du générateur de Truelle (FactureXml.php, Ramira) : mêmes catégories de TVA (S, E, AE) et mêmes motifs.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only

export const REGIMES = {
  normal: null,
  franchise: { categorie: 'E', motif: 'TVA non applicable, art. 293 B du CGI', code: 'VATEX-FR-FRANCHISE' },
  autoliquidation: { categorie: 'AE', motif: 'Autoliquidation', code: 'VATEX-EU-AE' },
};

// Montant tapé (« 1 234,5 ») → centimes, ou null.
export function versCentimes(v) {
  const s = String(v ?? '').replace(/[\s  €]/g, '').replace(',', '.');
  if (!/^-?\d+(\.\d{0,2})?$/.test(s)) return null;
  return Math.round(Number(s) * 100);
}
export function versQuantite(v) {
  const s = String(v ?? '').replace(/[\s  ]/g, '').replace(',', '.');
  if (!/^\d+(\.\d{1,4})?$/.test(s)) return null;
  return Number(s);
}
const deci = (c) => (c / 100).toFixed(2);

// lignes : [{ nom, quantite (nombre), prix (centimes), taux (en %, ex. 20 ou 5.5) }]
export function calculerTotaux(lignes, regime = 'normal', acompte = 0) {
  const r = REGIMES[regime];
  const detail = lignes.map((l) => ({ ...l, montant: Math.round(l.quantite * l.prix), categorie: r ? r.categorie : 'S', taux: r ? 0 : l.taux }));
  const groupes = new Map();
  for (const l of detail) {
    const k = `${l.categorie}|${l.taux}`;
    const g = groupes.get(k) || { categorie: l.categorie, taux: l.taux, base: 0 };
    g.base += l.montant;
    groupes.set(k, g);
  }
  const ventilation = [...groupes.values()].map((g) => ({ ...g, tva: Math.round((g.base * g.taux) / 100), motif: r?.motif, code: r?.code }));
  const ht = detail.reduce((s, l) => s + l.montant, 0);
  const tva = ventilation.reduce((s, v) => s + v.tva, 0);
  return { lignes: detail, ventilation, ht, tva, ttc: ht + tva, acompte, du: ht + tva - acompte };
}

const echap = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const d102 = (iso) => iso.replace(/-/g, '');
const balise = (nom, v, attrs = '') => (v == null || v === '' ? '' : `<${nom}${attrs}>${echap(v)}</${nom}>`);

function partie(nomBalise, p) {
  const adresse = `<ram:PostalTradeAddress>${balise('ram:PostcodeCode', p.cp)}${balise('ram:LineOne', p.adresse)}${balise('ram:CityName', p.ville)}${balise('ram:CountryID', p.pays || 'FR')}</ram:PostalTradeAddress>`;
  const legal = p.siren ? `<ram:SpecifiedLegalOrganization><ram:ID schemeID="0002">${echap(p.siren)}</ram:ID></ram:SpecifiedLegalOrganization>` : '';
  const mail = p.email ? `<ram:URIUniversalCommunication><ram:URIID schemeID="EM">${echap(p.email)}</ram:URIID></ram:URIUniversalCommunication>` : '';
  const fiscal = [p.tva ? `<ram:SpecifiedTaxRegistration><ram:ID schemeID="VA">${echap(p.tva)}</ram:ID></ram:SpecifiedTaxRegistration>` : '',
    p.fiscal ? `<ram:SpecifiedTaxRegistration><ram:ID schemeID="FC">${echap(p.fiscal)}</ram:ID></ram:SpecifiedTaxRegistration>` : ''].join('');
  return `<${nomBalise}>${balise('ram:Name', p.nom)}${legal}${adresse}${mail}${fiscal}</${nomBalise}>`;
}

// f : { type ('380'|'381'), numero, date, echeance, origine?, vendeur, acheteur, regime, lignes, conditions, iban, acompte, notes[] }
export function construireXml(f) {
  const tot = calculerTotaux(f.lignes, f.regime, f.acompte || 0);
  const vendeur = { ...f.vendeur };
  // Franchise en base sans numéro de TVA : l'identifiant fiscal du vendeur (BT-32) est son SIREN.
  if (f.regime === 'franchise' && !vendeur.tva && vendeur.siren) vendeur.fiscal = vendeur.siren;
  const lignes = tot.lignes.map((l, i) => `<ram:IncludedSupplyChainTradeLineItem>`
    + `<ram:AssociatedDocumentLineDocument><ram:LineID>${i + 1}</ram:LineID></ram:AssociatedDocumentLineDocument>`
    + `<ram:SpecifiedTradeProduct>${balise('ram:Name', l.nom)}</ram:SpecifiedTradeProduct>`
    + `<ram:SpecifiedLineTradeAgreement><ram:NetPriceProductTradePrice><ram:ChargeAmount>${deci(l.prix)}</ram:ChargeAmount></ram:NetPriceProductTradePrice></ram:SpecifiedLineTradeAgreement>`
    + `<ram:SpecifiedLineTradeDelivery><ram:BilledQuantity unitCode="${echap(l.unite || 'C62')}">${l.quantite.toFixed(4).replace(/0{1,2}$/, '')}</ram:BilledQuantity></ram:SpecifiedLineTradeDelivery>`
    + `<ram:SpecifiedLineTradeSettlement><ram:ApplicableTradeTax><ram:TypeCode>VAT</ram:TypeCode><ram:CategoryCode>${l.categorie}</ram:CategoryCode><ram:RateApplicablePercent>${l.taux.toFixed(2)}</ram:RateApplicablePercent></ram:ApplicableTradeTax>`
    + `<ram:SpecifiedTradeSettlementLineMonetarySummation><ram:LineTotalAmount>${deci(l.montant)}</ram:LineTotalAmount></ram:SpecifiedTradeSettlementLineMonetarySummation></ram:SpecifiedLineTradeSettlement>`
    + `</ram:IncludedSupplyChainTradeLineItem>`).join('');
  const ventilation = tot.ventilation.map((v) => `<ram:ApplicableTradeTax><ram:CalculatedAmount>${deci(v.tva)}</ram:CalculatedAmount><ram:TypeCode>VAT</ram:TypeCode>${balise('ram:ExemptionReason', v.motif)}`
    + `<ram:BasisAmount>${deci(v.base)}</ram:BasisAmount><ram:CategoryCode>${v.categorie}</ram:CategoryCode>${balise('ram:ExemptionReasonCode', v.code)}<ram:RateApplicablePercent>${v.taux.toFixed(2)}</ram:RateApplicablePercent></ram:ApplicableTradeTax>`).join('');
  const paiement = f.iban ? `<ram:SpecifiedTradeSettlementPaymentMeans><ram:TypeCode>58</ram:TypeCode><ram:PayeePartyCreditorFinancialAccount><ram:IBANID>${echap(f.iban.replace(/\s/g, '').toUpperCase())}</ram:IBANID></ram:PayeePartyCreditorFinancialAccount></ram:SpecifiedTradeSettlementPaymentMeans>` : '';
  const termes = f.conditions || f.echeance ? `<ram:SpecifiedTradePaymentTerms>${balise('ram:Description', f.conditions)}${f.echeance ? `<ram:DueDateDateTime><udt:DateTimeString format="102">${d102(f.echeance)}</udt:DateTimeString></ram:DueDateDateTime>` : ''}</ram:SpecifiedTradePaymentTerms>` : '';
  const origine = f.origine ? `<ram:InvoiceReferencedDocument><ram:IssuerAssignedID>${echap(f.origine)}</ram:IssuerAssignedID></ram:InvoiceReferencedDocument>` : '';
  const notes = (f.notes || []).filter(Boolean).map((n) => `<ram:IncludedNote><ram:Content>${echap(n)}</ram:Content></ram:IncludedNote>`).join('');
  return `<?xml version="1.0" encoding="UTF-8"?>
<rsm:CrossIndustryInvoice xmlns:rsm="urn:un:unece:uncefact:data:standard:CrossIndustryInvoice:100" xmlns:qdt="urn:un:unece:uncefact:data:standard:QualifiedDataType:100" xmlns:ram="urn:un:unece:uncefact:data:standard:ReusableAggregateBusinessInformationEntity:100" xmlns:xs="http://www.w3.org/2001/XMLSchema" xmlns:udt="urn:un:unece:uncefact:data:standard:UnqualifiedDataType:100">
<rsm:ExchangedDocumentContext><ram:GuidelineSpecifiedDocumentContextParameter><ram:ID>urn:cen.eu:en16931:2017</ram:ID></ram:GuidelineSpecifiedDocumentContextParameter></rsm:ExchangedDocumentContext>
<rsm:ExchangedDocument><ram:ID>${echap(f.numero)}</ram:ID><ram:TypeCode>${f.type || '380'}</ram:TypeCode><ram:IssueDateTime><udt:DateTimeString format="102">${d102(f.date)}</udt:DateTimeString></ram:IssueDateTime>${notes}</rsm:ExchangedDocument>
<rsm:SupplyChainTradeTransaction>${lignes}
<ram:ApplicableHeaderTradeAgreement>${partie('ram:SellerTradeParty', vendeur)}${partie('ram:BuyerTradeParty', f.acheteur)}</ram:ApplicableHeaderTradeAgreement>
<ram:ApplicableHeaderTradeDelivery><ram:ActualDeliverySupplyChainEvent><ram:OccurrenceDateTime><udt:DateTimeString format="102">${d102(f.livraison || f.date)}</udt:DateTimeString></ram:OccurrenceDateTime></ram:ActualDeliverySupplyChainEvent></ram:ApplicableHeaderTradeDelivery>
<ram:ApplicableHeaderTradeSettlement>${balise('ram:PaymentReference', f.numero)}<ram:InvoiceCurrencyCode>EUR</ram:InvoiceCurrencyCode>${paiement}${ventilation}${termes}
<ram:SpecifiedTradeSettlementHeaderMonetarySummation><ram:LineTotalAmount>${deci(tot.ht)}</ram:LineTotalAmount><ram:ChargeTotalAmount>0.00</ram:ChargeTotalAmount><ram:AllowanceTotalAmount>0.00</ram:AllowanceTotalAmount><ram:TaxBasisTotalAmount>${deci(tot.ht)}</ram:TaxBasisTotalAmount><ram:TaxTotalAmount currencyID="EUR">${deci(tot.tva)}</ram:TaxTotalAmount><ram:GrandTotalAmount>${deci(tot.ttc)}</ram:GrandTotalAmount><ram:TotalPrepaidAmount>${deci(tot.acompte)}</ram:TotalPrepaidAmount><ram:DuePayableAmount>${deci(tot.du)}</ram:DuePayableAmount></ram:SpecifiedTradeSettlementHeaderMonetarySummation>${origine}
</ram:ApplicableHeaderTradeSettlement>
</rsm:SupplyChainTradeTransaction>
</rsm:CrossIndustryInvoice>
`;
}

// Métadonnées XMP : PDF/A-3 (déclaré, non garanti) et extension Factur-X 1.0, niveau EN 16931.
export function xmpFacturx({ titre = 'Facture', date = new Date().toISOString() } = {}) {
  const d = date.replace(/\.\d+Z$/, 'Z');
  return `<?xpacket begin="﻿" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/">
<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
<rdf:Description rdf:about="" xmlns:pdfaid="http://www.aiim.org/pdfa/ns/id/"><pdfaid:part>3</pdfaid:part><pdfaid:conformance>B</pdfaid:conformance></rdf:Description>
<rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title><rdf:Alt><rdf:li xml:lang="x-default">${echap(titre)}</rdf:li></rdf:Alt></dc:title></rdf:Description>
<rdf:Description rdf:about="" xmlns:xmp="http://ns.adobe.com/xap/1.0/"><xmp:CreateDate>${d}</xmp:CreateDate><xmp:ModifyDate>${d}</xmp:ModifyDate><xmp:CreatorTool>Ramira outils</xmp:CreatorTool></rdf:Description>
<rdf:Description rdf:about="" xmlns:pdf="http://ns.adobe.com/pdf/1.3/"><pdf:Producer>Ramira outils (pdf-lib)</pdf:Producer></rdf:Description>
<rdf:Description rdf:about="" xmlns:fx="urn:factur-x:pdfa:CrossIndustryDocument:invoice:1p0#"><fx:DocumentType>INVOICE</fx:DocumentType><fx:DocumentFileName>factur-x.xml</fx:DocumentFileName><fx:Version>1.0</fx:Version><fx:ConformanceLevel>EN 16931</fx:ConformanceLevel></rdf:Description>
<rdf:Description rdf:about="" xmlns:pdfaExtension="http://www.aiim.org/pdfa/ns/extension/" xmlns:pdfaSchema="http://www.aiim.org/pdfa/ns/schema#" xmlns:pdfaProperty="http://www.aiim.org/pdfa/ns/property#">
<pdfaExtension:schemas><rdf:Bag><rdf:li rdf:parseType="Resource">
<pdfaSchema:schema>Factur-X PDFA Extension Schema</pdfaSchema:schema><pdfaSchema:namespaceURI>urn:factur-x:pdfa:CrossIndustryDocument:invoice:1p0#</pdfaSchema:namespaceURI><pdfaSchema:prefix>fx</pdfaSchema:prefix>
<pdfaSchema:property><rdf:Seq>
<rdf:li rdf:parseType="Resource"><pdfaProperty:name>DocumentFileName</pdfaProperty:name><pdfaProperty:valueType>Text</pdfaProperty:valueType><pdfaProperty:category>external</pdfaProperty:category><pdfaProperty:description>The name of the embedded XML document</pdfaProperty:description></rdf:li>
<rdf:li rdf:parseType="Resource"><pdfaProperty:name>DocumentType</pdfaProperty:name><pdfaProperty:valueType>Text</pdfaProperty:valueType><pdfaProperty:category>external</pdfaProperty:category><pdfaProperty:description>The type of the hybrid document in capital letters, e.g. INVOICE or ORDER</pdfaProperty:description></rdf:li>
<rdf:li rdf:parseType="Resource"><pdfaProperty:name>Version</pdfaProperty:name><pdfaProperty:valueType>Text</pdfaProperty:valueType><pdfaProperty:category>external</pdfaProperty:category><pdfaProperty:description>The actual version of the standard applying to the embedded XML document</pdfaProperty:description></rdf:li>
<rdf:li rdf:parseType="Resource"><pdfaProperty:name>ConformanceLevel</pdfaProperty:name><pdfaProperty:valueType>Text</pdfaProperty:valueType><pdfaProperty:category>external</pdfaProperty:category><pdfaProperty:description>The conformance level of the embedded XML document</pdfaProperty:description></rdf:li>
</rdf:Seq></pdfaSchema:property>
</rdf:li></rdf:Bag></pdfaExtension:schemas>
</rdf:Description>
</rdf:RDF>
</x:xmpmeta>
<?xpacket end="w"?>`;
}

// Joint le XML au PDF (pdf-lib) : pièce « factur-x.xml », relation Alternative, XMP Factur-X.
export async function joindre(octetsPdf, xml, { titre } = {}) {
  const { PDFDocument, PDFName, AFRelationship } = await import('pdf-lib');
  const doc = await PDFDocument.load(octetsPdf, { updateMetadata: false });
  const maintenant = new Date();
  await doc.attach(new TextEncoder().encode(xml), 'factur-x.xml', {
    mimeType: 'text/xml', description: 'Factur-X invoice (EN 16931)', creationDate: maintenant, modificationDate: maintenant, afRelationship: AFRelationship.Alternative,
  });
  doc.setTitle(titre || 'Facture'); doc.setProducer('Ramira outils (pdf-lib)'); doc.setModificationDate(maintenant);
  const flux = doc.context.stream(new TextEncoder().encode(xmpFacturx({ titre, date: maintenant.toISOString() })), { Type: 'Metadata', Subtype: 'XML' });
  doc.catalog.set(PDFName.of('Metadata'), doc.context.register(flux));
  return doc.save({ useObjectStreams: false });
}
