// Vérifier une Factur-X : XML joint trouvé, profil lu, contrôles EN 16931 principaux expliqués.
// Ne dit jamais « conforme » : « aucune erreur trouvée sur N contrôles ».
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, monterOutilFichiers, el, icone, telecharger, erreurVisiteur } from '../commun/commun.js';
import { extraireXml, lireXml, lireCii, lireUbl, controler } from '../commun/facture.js';

const t = creerT(lireTextes());
const langue = document.documentElement.lang || 'fr';

export async function lireFichier(f) {
  const octets = new Uint8Array(await f.arrayBuffer());
  const estPdf = octets[0] === 0x25 && octets[1] === 0x50 && octets[2] === 0x44 && octets[3] === 0x46;
  if (!estPdf) return { xml: new TextDecoder().decode(octets), nom: null, xmp: undefined, pdf: false };
  const r = await extraireXml(octets);
  return { ...r, pdf: true };
}

monterOutilFichiers(document.querySelector('[data-outil]'), {
  cle: 'verifier-factur-x', t, accepte: '.pdf,.xml,application/pdf,text/xml,application/xml',
  async executer([f], _o, progres) {
    const lu = await lireFichier(f);
    progres(0.5);
    if (!lu.xml) throw erreurVisiteur(t('outil.pas_de_xml'), t('outil.pas_de_xml_conseil'), 'format');
    const doc = lireXml(lu.xml);
    if (!doc) throw erreurVisiteur(t('outil.xml_illisible'), null, 'format');
    const facture = lireCii(doc);
    if (!facture) throw erreurVisiteur(t(lireUbl(doc) ? 'outil.pas_cii' : 'outil.pas_cii'), null, 'format');
    const r = controler(facture, lu.pdf ? { nomPiece: lu.nom, xmp: lu.xmp || null } : {});
    progres(1);
    const argent = (c) => (c == null ? '—' : new Intl.NumberFormat(langue, { style: 'currency', currency: /^[A-Z]{3}$/.test(facture.devise || '') ? facture.devise : 'EUR' }).format(c / 100));
    const texte = (x) => {
      const v = { ...x.vars };
      for (const k of ['calc', 'annonce', 'base']) if (typeof v[k] === 'number') v[k] = argent(v[k]);
      return t(`outil.c.${x.id}.${x.statut === 'ok' ? 'ok' : 'ko'}`, v);
    };
    const erreurs = r.controles.filter((x) => x.statut === 'erreur');
    const avert = r.controles.filter((x) => x.statut === 'avert');
    const ok = r.controles.filter((x) => x.statut === 'ok');
    return {
      titre: erreurs.length ? t('outil.erreurs', { n: erreurs.length }) : t('outil.aucune_erreur', { n: r.controles.length }),
      resultats: [],
      rendu(c) {
        c.append(el('div', { class: 'ro-badges' },
          el('span', { class: 'ro-badge', texte: r.profil ? t('outil.profil', { profil: r.profil }) : t('outil.profil_inconnu') }),
          erreurs.length ? el('span', { class: 'ro-badge ro-rouge', texte: t('outil.erreurs', { n: erreurs.length }) }) : null,
          avert.length ? el('span', { class: 'ro-badge ro-orange', texte: t('outil.avertissements', { n: avert.length }) }) : null,
          el('span', { class: 'ro-badge ro-vert', texte: t('outil.ok', { n: ok.length }) })));
        const ligne = (x) => el('li', { class: `ro-ctl ro-${x.statut}` },
          icone(x.statut === 'ok' ? 'ok' : x.statut === 'erreur' ? 'erreur' : 'alerte', 18),
          el('span', {}, texte(x), x.regle && x.statut !== 'ok' ? el('span', { class: 'ro-regle', texte: ` · ${t('outil.regle', { regle: x.regle })}` }) : null));
        c.append(el('ul', { class: 'ro-ctls' }, [...erreurs, ...avert].map(ligne)));
        const details = el('details', { class: 'ro-plus', open: erreurs.length + avert.length === 0 ? true : null }, el('summary', { texte: t('outil.ok', { n: ok.length }) }), el('ul', { class: 'ro-ctls' }, ok.map(ligne)));
        c.append(details);
        c.append(el('p', { class: 'ro-aide', texte: t('outil.pas_validation') }));
        const xml = el('details', { class: 'ro-plus' }, el('summary', { texte: t('outil.voir_xml') }), el('pre', { class: 'ro-xml', texte: lu.xml.slice(0, 200000) }));
        c.append(xml, el('div', { class: 'ro-ligne-boutons' }, el('button', { type: 'button', class: 'ro-bouton2', onclick: () => telecharger(new Blob([lu.xml], { type: 'application/xml' }), lu.nom || 'factur-x.xml') }, icone('telecharger', 18), t('outil.telecharger_xml'))));
      },
    };
  },
});
