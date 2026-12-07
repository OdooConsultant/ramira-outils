// Contenus normalisés pour QR codes : Wi-Fi (format WIFI:), vCard 3.0, virement SEPA (EPC069-12 version 002).
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only

const echWifi = (s) => s.replace(/([\;,:"])/g, '\\$1');
export function texteWifi({ ssid, mdp, securite = 'WPA', cache = false }) {
  const t = securite === 'nopass' ? 'nopass' : securite;
  return `WIFI:T:${t};S:${echWifi(ssid)};${t === 'nopass' ? '' : `P:${echWifi(mdp)};`}${cache ? 'H:true;' : ''};`;
}

const echV = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
export function texteVcard(c) {
  const l = ['BEGIN:VCARD', 'VERSION:3.0', `N:${echV(c.nom)};${echV(c.prenom)};;;`, `FN:${echV([c.prenom, c.nom].filter(Boolean).join(' ') || c.societe)}`];
  if (c.societe) l.push(`ORG:${echV(c.societe)}`);
  if (c.fonction) l.push(`TITLE:${echV(c.fonction)}`);
  if (c.mobile) l.push(`TEL;TYPE=CELL:${c.mobile}`);
  if (c.tel) l.push(`TEL;TYPE=WORK,VOICE:${c.tel}`);
  if (c.email) l.push(`EMAIL;TYPE=INTERNET:${c.email}`);
  if (c.site) l.push(`URL:${c.site}`);
  if (c.adresse || c.ville || c.cp) l.push(`ADR;TYPE=WORK:;;${echV(c.adresse)};${echV(c.ville)};;${echV(c.cp)};${echV(c.pays)}`);
  l.push('END:VCARD');
  return l.join('\r\n');
}

// Référence structurée RF (ISO 11649) : contrôle de la clé.
export function referenceRfValide(ref) {
  const r = ref.replace(/\s/g, '').toUpperCase();
  if (!/^RF\d{2}[A-Z0-9]{1,21}$/.test(r)) return false;
  const re = r.slice(4) + r.slice(0, 4);
  const num = [...re].map((c) => (/\d/.test(c) ? c : String(c.charCodeAt(0) - 55))).join('');
  let reste = 0;
  for (const c of num) reste = (reste * 10 + Number(c)) % 97;
  return reste === 1;
}

// EPC QR (« GiroCode ») version 002, jeu de caractères 1 (UTF-8). Montant en EUR avec 2 décimales.
export function texteSepa({ nom, iban, bic = '', montant = '', reference = '', texte = '' }) {
  const ib = iban.replace(/\s/g, '').toUpperCase();
  const m = montant ? `EUR${Number(montant).toFixed(2)}` : '';
  const ref = reference && referenceRfValide(reference) ? reference.replace(/\s/g, '').toUpperCase() : '';
  const info = ref ? '' : (texte || reference || '').slice(0, 140);
  return ['BCD', '002', '1', 'SCT', bic.replace(/\s/g, '').toUpperCase(), nom.slice(0, 70), ib, m, '', ref, info].join('\n').replace(/\n+$/, '');
}
