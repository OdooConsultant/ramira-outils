// Lettres de relance d'une facture impayée et mise en demeure de payer : textes, montants, fichier Word (.docx).
// Pénalités : calcul de src/commun/penalites.js (le même que l'outil penalites-de-retard, rien n'est refait ici).
// Sources : https://entreprendre.service-public.gouv.fr/vosdroits/F23211 (délais et pénalités entre professionnels),
// Code civil art. 1344 et 1344-1 (mise en demeure, intérêts au taux légal), https://www.service-public.gouv.fr/particuliers/vosdroits/F1746
// (injonction de payer). Vérifié le 11/12/2026. Textes écrits pour ce projet, à relire par le porteur.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { calculer, INDEMNITE_FORFAITAIRE, UTC } from './penalites.js';

export const VERIFIE = '11/12/2026';
export const VIDE = '…';
export const SOURCES = {
  penalites: 'https://entreprendre.service-public.gouv.fr/vosdroits/F23211',
  injonction: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F1746',
};

export const euros = (c) => (c / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
export const dateFr = (iso) => (iso && UTC(iso) ? UTC(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : VIDE);
const plusJours = (iso, n) => new Date(UTC(iso).getTime() + n * 86400000).toISOString().slice(0, 10);

// Montant tapé (« 1 234,56 », « 1234.5 ») → centimes, ou null.
export function centimes(v) {
  const s = String(v ?? '').replace(/[\s  €]/g, '').replace(',', '.');
  return /^\d+(\.\d{1,2})?$/.test(s) ? Math.round(Number(s) * 100) : null;
}

// d = { niveau: 'relance1'|'relance2'|'demeure', debiteur: 'pro'|'particulier', dateLettre, delai (jours),
//       factures: [{ numero, date, echeance, montant (centimes) }], taux: 'legal'|'minimum'|'libre', tauxLibre }
export function calculerMontants(d) {
  const lettre = UTC(d.dateLettre);
  const lignes = d.factures.map((f) => {
    const ech = UTC(f.echeance);
    const r = d.debiteur === 'pro' && ech && lettre && f.montant ? calculer(f.montant, ech, lettre, d.taux || 'legal', d.tauxLibre) : { jours: 0, penalites: 0 };
    const jours = ech && lettre ? Math.max(0, Math.round((lettre - ech) / 86400000)) : 0;
    const indemnite = d.debiteur === 'pro' && jours > 0 ? INDEMNITE_FORFAITAIRE : 0; // 40 € par facture payée en retard
    return { ...f, jours, penalites: r.penalites, indemnite };
  });
  const principal = lignes.reduce((s, l) => s + (l.montant || 0), 0);
  const penalites = lignes.reduce((s, l) => s + l.penalites, 0);
  const indemnites = lignes.reduce((s, l) => s + l.indemnite, 0);
  // 1re relance : on rappelle les pénalités sans les réclamer. 2e relance et mise en demeure : on les réclame.
  const reclame = d.niveau !== 'relance1';
  return { lignes, principal, penalites, indemnites, total: principal + (reclame ? penalites + indemnites : 0), reclame,
    dateLimite: d.dateLettre && UTC(d.dateLettre) ? plusJours(d.dateLettre, d.delai || 8) : null,
    retardMax: Math.max(0, ...lignes.map((l) => l.jours)) };
}

const ou = (v) => (v && String(v).trim() ? String(v).trim() : VIDE);

// Renvoie { objet, mention, blocs: [{ type: 'para'|'factures'|'liste', ... }], manquants: [clés] }.
export function construireLettre(d) {
  const m = calculerMontants(d);
  const n = d.factures.length;
  const nums = d.factures.map((f) => ou(f.numero)).join(', ');
  const fac = n > 1 ? `les factures n° ${nums}` : `la facture n° ${nums}`;
  const pro = d.debiteur === 'pro';
  const p = [];
  const para = (texte) => p.push({ type: 'para', texte });
  para('Madame, Monsieur,');
  let objet, mention = null;
  if (d.niveau === 'relance1') {
    objet = `Rappel de paiement : ${n > 1 ? `factures n° ${nums}` : `facture n° ${nums}`}`;
    para(n > 1 ? 'Sauf erreur de ma part, les factures ci-dessous ne sont pas encore réglées.' : 'Sauf erreur de ma part, la facture ci-dessous n’est pas encore réglée.');
    p.push({ type: 'factures' });
    para(`Le montant restant dû est de ${euros(m.principal)}.`);
    para(`C’est peut-être un simple oubli. Pouvez-vous faire le paiement d’ici le ${dateFr(m.dateLimite)} ?`);
    para('Si vous avez déjà payé, merci de ne pas tenir compte de ce courrier.');
    if (pro) para('Pour rappel, entre professionnels, un retard de paiement entraîne des pénalités de retard et une indemnité forfaitaire de 40 € pour frais de recouvrement (article L441-10 du Code de commerce).');
    para('Je reste à votre disposition pour toute question.');
    para('Cordialement,');
  } else if (d.niveau === 'relance2') {
    objet = `Deuxième relance : ${n > 1 ? `factures n° ${nums} impayées` : `facture n° ${nums} impayée`}`;
    para(d.datePremiereRelance ? `Le ${dateFr(d.datePremiereRelance)}, je vous ai écrit au sujet de ${fac}.` : `Je vous ai déjà relancé au sujet de ${fac}.`);
    para(`À ce jour, ${n > 1 ? 'elles restent impayées' : 'elle reste impayée'}. Le retard atteint ${m.retardMax} jour${m.retardMax > 1 ? 's' : ''}.`);
    p.push({ type: 'factures' });
    if (pro) {
      para(`Les pénalités de retard courent depuis le lendemain de l’échéance. Au ${dateFr(d.dateLettre)}, elles s’élèvent à ${euros(m.penalites)}.`);
      para(`S’y ajoute l’indemnité forfaitaire pour frais de recouvrement : 40 € par facture, soit ${euros(m.indemnites)}.`);
    }
    para(`Je vous demande de régler ${euros(m.total)} au plus tard le ${dateFr(m.dateLimite)}.`);
    para('Sans paiement à cette date, j’engagerai les démarches de recouvrement.');
    para('Cordialement,');
  } else {
    objet = `Mise en demeure de payer : ${n > 1 ? `factures n° ${nums}` : `facture n° ${nums}`}`;
    mention = 'Lettre recommandée avec accusé de réception';
    para(`Malgré mes relances, ${fac} ${n > 1 ? 'restent impayées' : 'reste impayée'}.`);
    p.push({ type: 'factures' });
    para(`Par la présente, je vous mets en demeure de me payer la somme de ${euros(m.total)} au plus tard le ${dateFr(m.dateLimite)}.`);
    const detail = [`montant des factures : ${euros(m.principal)}`];
    if (pro) detail.push(`pénalités de retard arrêtées au ${dateFr(d.dateLettre)} : ${euros(m.penalites)}`, `indemnité forfaitaire pour frais de recouvrement : ${euros(m.indemnites)}`);
    p.push({ type: 'liste', titre: 'Cette somme comprend :', lignes: detail });
    if (pro) para('Les pénalités de retard continuent de courir jusqu’au paiement complet.');
    else para('Cette mise en demeure fait courir les intérêts au taux légal sur la somme due (article 1344-1 du Code civil).');
    para('Sans paiement à cette date, je saisirai la justice sans nouvel avis pour obtenir le paiement, par exemple par une requête en injonction de payer.');
    para('Veuillez recevoir, Madame, Monsieur, mes salutations distinguées.');
  }
  const manquants = [];
  if (!d.creancier?.nom?.trim()) manquants.push('creancier_nom');
  if (!d.creancier?.adresse?.trim()) manquants.push('creancier_adresse');
  if (!d.debiteurNom?.trim()) manquants.push('debiteur_nom');
  if (!d.debiteurAdresse?.trim()) manquants.push('debiteur_adresse');
  if (!d.ville?.trim()) manquants.push('ville');
  d.factures.forEach((f, i) => {
    if (!f.numero?.trim()) manquants.push(`facture_${i + 1}_numero`);
    if (!f.montant) manquants.push(`facture_${i + 1}_montant`);
    if (!UTC(f.echeance || '')) manquants.push(`facture_${i + 1}_echeance`);
  });
  return { objet, mention, blocs: p, montants: m, manquants };
}

// Ligne d'une facture, pour le tableau de la lettre.
export const enteteFactures = (pro) => (pro ? ['Facture', 'Date', 'Échéance', 'Montant TTC', 'Pénalités'] : ['Facture', 'Date', 'Échéance', 'Montant TTC']);
export function ligneFacture(l, pro, reclame) {
  const base = [ou(l.numero), dateFr(l.date), dateFr(l.echeance), l.montant ? euros(l.montant) : VIDE];
  return pro ? [...base, reclame ? euros(l.penalites) : '—'] : base;
}

// Texte brut de la lettre (pour un e-mail).
export function enTexte(d, lettre) {
  const L = [];
  const c = d.creancier || {};
  L.push(ou(c.nom), ...(ou(c.adresse).split('\n')), c.siret ? `SIRET ${c.siret}` : '', '', ou(d.debiteurNom), ...ou(d.debiteurAdresse).split('\n'), '', `${ou(d.ville)}, le ${dateFr(d.dateLettre)}`, '');
  if (lettre.mention) L.push(lettre.mention, '');
  L.push(`Objet : ${lettre.objet}`, '');
  const pro = d.debiteur === 'pro';
  for (const b of lettre.blocs) {
    if (b.type === 'para') L.push(b.texte, '');
    else if (b.type === 'liste') L.push(b.titre, ...b.lignes.map((x) => `- ${x}`), '');
    else if (b.type === 'factures') {
      for (const l of lettre.montants.lignes) { const x = ligneFacture(l, pro, lettre.montants.reclame); L.push(`- Facture n° ${x[0]} du ${x[1]}, échéance le ${x[2]} : ${x[3]}${pro && lettre.montants.reclame ? ` (pénalités : ${x[4]})` : ''}`); }
      L.push('');
    }
  }
  if (d.iban) L.push(`Paiement par virement : IBAN ${d.iban}${d.bic ? `, BIC ${d.bic}` : ''}.`, '');
  L.push(ou(c.nom));
  return L.filter((x, i, a) => !(x === '' && a[i - 1] === '')).join('\n').trim() + '\n';
}

/* ------------------------------------------------------------------ Word (.docx), fait à la main : WordprocessingML zippé */

const echapXml = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '');
const run = (texte, { gras = false } = {}) => `<w:r>${gras ? '<w:rPr><w:b/></w:rPr>' : ''}<w:t xml:space="preserve">${echapXml(texte)}</w:t></w:r>`;
const paragraphe = (texte, o = {}) => `<w:p><w:pPr>${o.droite ? '<w:jc w:val="right"/>' : ''}<w:spacing w:after="${o.apres ?? 160}"/></w:pPr>${String(texte).split('\n').map((l, i) => (i ? '<w:r><w:br/></w:r>' : '') + run(l, o)).join('')}</w:p>`;
function tableauDocx(entete, lignes) {
  const cell = (t, gras) => `<w:tc><w:tcPr><w:tcW w:w="0" w:type="auto"/></w:tcPr><w:p>${run(t, { gras })}</w:p></w:tc>`;
  const bord = '<w:tblBorders><w:top w:val="single" w:sz="4" w:color="999999"/><w:bottom w:val="single" w:sz="4" w:color="999999"/><w:insideH w:val="single" w:sz="4" w:color="999999"/></w:tblBorders>';
  return `<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/>${bord}</w:tblPr>${[entete, ...lignes].map((l, i) => `<w:tr>${l.map((c) => cell(c, i === 0)).join('')}</w:tr>`).join('')}</w:tbl><w:p/>`;
}

export function corpsDocx(d, lettre) {
  const c = d.creancier || {};
  const pro = d.debiteur === 'pro';
  const x = [paragraphe(`${ou(c.nom)}\n${ou(c.adresse)}${c.siret ? `\nSIRET ${c.siret}` : ''}`, { apres: 240 }),
    paragraphe(`${ou(d.debiteurNom)}\n${ou(d.debiteurAdresse)}`, { droite: true, apres: 240 }),
    paragraphe(`${ou(d.ville)}, le ${dateFr(d.dateLettre)}`, { droite: true, apres: 240 })];
  if (lettre.mention) x.push(paragraphe(lettre.mention, { gras: true }));
  x.push(paragraphe(`Objet : ${lettre.objet}`, { gras: true, apres: 240 }));
  for (const b of lettre.blocs) {
    if (b.type === 'para') x.push(paragraphe(b.texte));
    else if (b.type === 'liste') x.push(paragraphe(b.titre, { apres: 60 }), ...b.lignes.map((l) => paragraphe(`– ${l}`, { apres: 60 })), '<w:p/>');
    else if (b.type === 'factures') x.push(tableauDocx(enteteFactures(pro), lettre.montants.lignes.map((l) => ligneFacture(l, pro, lettre.montants.reclame))));
  }
  if (d.iban) x.push(paragraphe(`Paiement par virement : IBAN ${d.iban}${d.bic ? `, BIC ${d.bic}` : ''}.`));
  x.push(paragraphe(ou(c.nom), { droite: true }));
  return x.join('');
}

// mention : texte du pied de page (mention « simulation »), en petit et en gris.
export function fichiersDocx(d, lettre, mention = '') {
  const corps = corpsDocx(d, lettre);
  const pied = mention ? {
    'word/footer1.xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:p><w:r><w:rPr><w:color w:val="666666"/><w:sz w:val="14"/></w:rPr><w:t xml:space="preserve">${echapXml(mention)}</w:t></w:r></w:p></w:ftr>`,
  } : {};
  return {
    ...pied,
    '[Content_Types].xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>${mention ? '<Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>' : ''}</Types>`,
    '_rels/.rels': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    'word/_rels/document.xml.rels': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>${mention ? '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>' : ''}</Relationships>`,
    'word/styles.xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="22"/><w:lang w:val="fr-FR"/></w:rPr></w:rPrDefault></w:docDefaults></w:styles>',
    'word/document.xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><w:body>${corps}<w:sectPr>${mention ? '<w:footerReference w:type="default" r:id="rId2"/>' : ''}<w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1417" w:right="1417" w:bottom="1417" w:left="1417" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`,
  };
}
