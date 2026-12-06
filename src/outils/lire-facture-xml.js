// Lire une facture électronique XML (Factur-X / CII, UBL) comme une facture ordinaire.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, monterOutilFichiers, el, erreurVisiteur } from '../commun/commun.js';
import { extraireXml, lireXml, lireCii, lireUbl, date102 } from '../commun/facture.js';

const t = creerT(lireTextes());
const langue = document.documentElement.lang || 'fr';

monterOutilFichiers(document.querySelector('[data-outil]'), {
  cle: 'lire-facture-xml', t, accepte: '.xml,.pdf,text/xml,application/xml,application/pdf',
  async executer([f], _o, progres) {
    const octets = new Uint8Array(await f.arrayBuffer());
    let xml;
    if (octets[0] === 0x25 && octets[1] === 0x50) {
      const r = await extraireXml(octets);
      if (!r.xml) throw erreurVisiteur(t('outil.pas_facture'), null, 'format');
      xml = r.xml;
    } else xml = new TextDecoder().decode(octets);
    progres(0.5);
    const doc = lireXml(xml);
    const fa = doc && (lireCii(doc) || lireUbl(doc));
    if (!fa) throw erreurVisiteur(t('outil.pas_facture'), null, 'format');
    const devise = /^[A-Z]{3}$/.test(fa.devise || '') ? fa.devise : 'EUR';
    const argent = (v) => (v == null || v === '' || isNaN(parseFloat(v)) ? '' : new Intl.NumberFormat(langue, { style: 'currency', currency: devise, maximumFractionDigits: 4 }).format(parseFloat(v)));
    const nombre = (v) => (v == null || v === '' || isNaN(parseFloat(v)) ? (v ?? '') : new Intl.NumberFormat(langue, { maximumFractionDigits: 4 }).format(parseFloat(v)));
    const jour = (iso) => (iso ? new Date(iso + 'T12:00:00Z').toLocaleDateString(langue) : '');
    const date = fa.dateIso || date102(fa.dateBrute);
    const echeance = fa.echeanceIso || date102(fa.echeanceBrute);
    const avoir = ['381', '261', '262', '396'].includes(String(fa.type));
    progres(1);
    return {
      titre: `${t(avoir ? 'outil.avoir' : 'outil.facture')} ${fa.numero || ''}`,
      resultats: [],
      rendu(c) {
        const partie = (titre, p) => el('div', { class: 'ro-partie' }, el('p', { class: 'ro-etiquette', texte: titre }),
          el('strong', { texte: p?.nom || '—' }), p?.adresse ? el('div', { texte: p.adresse + (p.pays ? ` (${p.pays})` : '') }) : null,
          p?.siren ? el('div', { texte: `${t('outil.siren')} : ${p.siren}` }) : null, p?.tva ? el('div', { texte: `${t('outil.tva')} : ${p.tva}` }) : null, p?.email ? el('div', { texte: p.email }) : null);
        const facture = el('article', { class: 'ro-facture' },
          el('header', { class: 'ro-facture-tete' },
            el('div', {}, el('p', { class: 'ro-facture-type', texte: t(avoir ? 'outil.avoir' : 'outil.facture') }), el('p', { class: 'ro-facture-num', texte: fa.numero || '' })),
            el('dl', {}, el('dt', { texte: t('outil.date') }), el('dd', { texte: jour(date) }), echeance ? el('dt', { texte: t('outil.echeance') }) : null, echeance ? el('dd', { texte: jour(echeance) }) : null)),
          el('div', { class: 'ro-parties' }, partie(t('outil.vendeur'), fa.vendeur), partie(t('outil.acheteur'), fa.acheteur)),
          el('div', { class: 'ro-table-defile' }, el('table', { class: 'ro-table' },
            el('thead', {}, el('tr', {}, ['designation', 'quantite', 'prix_unitaire', 'taux_tva', 'montant_ht'].map((k) => el('th', { scope: 'col', texte: t(`outil.${k}`) })))),
            el('tbody', {}, fa.lignes.map((l) => el('tr', {}, el('td', { texte: l.nom || '' }), el('td', { texte: `${nombre(l.quantite)} ${l.unite && l.unite !== 'C62' && l.unite !== 'H87' ? l.unite : ''}`.trim() }), el('td', { texte: argent(l.prix) }), el('td', { texte: l.taux != null ? `${nombre(l.taux)} %` : '' }), el('td', { texte: argent(l.montant) })))))),
          el('dl', { class: 'ro-totaux' },
            el('dt', { texte: t('outil.total_ht') }), el('dd', { texte: argent(fa.totaux.ht) }),
            ...fa.ventilation.flatMap((v) => [el('dt', { texte: `${t('outil.taux_tva')} ${nombre(v.taux)} %` }), el('dd', { texte: argent(v.montant) })]),
            el('dt', { texte: t('outil.total_tva') }), el('dd', { texte: argent(fa.totaux.tva) }),
            el('dt', { texte: t('outil.total_ttc') }), el('dd', { texte: argent(fa.totaux.ttc) }),
            el('dt', { class: 'ro-fort', texte: t('outil.a_payer') }), el('dd', { class: 'ro-fort', texte: argent(fa.totaux.du ?? fa.totaux.ttc) })),
          fa.iban || fa.conditions ? el('p', {}, el('strong', { texte: `${t('outil.paiement')} : ` }), [fa.conditions, fa.iban ? `${t('outil.iban')} ${fa.iban}` : null].filter(Boolean).join(' · ')) : null,
          fa.notes?.length ? el('p', { class: 'ro-aide' }, el('strong', { texte: `${t('outil.notes')} : ` }), fa.notes.join(' — ')) : null,
          el('p', { class: 'ro-aide', texte: t('outil.format', { format: `${fa.format}${fa.profilId ? ' · ' + fa.profilId : ''}` }) }));
        c.append(facture, el('div', { class: 'ro-ligne-boutons' }, el('button', { type: 'button', class: 'ro-bouton2', onclick: () => {
          const w = window.open('', '_blank', 'noopener=no');
          if (!w) { window.print(); return; }
          w.document.write(`<!doctype html><meta charset="utf-8"><title>${fa.numero || 'facture'}</title><style>body{font-family:system-ui,sans-serif;margin:24px;color:#111}table{width:100%;border-collapse:collapse}th,td{border-bottom:1px solid #ddd;padding:6px;text-align:left}dl{display:grid;grid-template-columns:auto auto;justify-content:end;gap:4px 16px}dd{margin:0;text-align:right}</style>`);
          w.document.body.append(w.document.importNode(facture, true)); w.document.close(); w.focus(); w.print();
        } }, t('outil.imprimer'))));
      },
    };
  },
});
