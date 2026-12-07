// Extraire le XML d'une Factur-X (et les autres pièces jointes du PDF). Lecture avec pdf-lib, rien n'est envoyé.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, monterOutilFichiers, el, nomSans, erreurVisiteur } from '../commun/commun.js';
import { extraireXml, lireXml, profilDe } from '../commun/facture.js';

const t = creerT(lireTextes());
monterOutilFichiers(document.querySelector('[data-outil]'), {
  cle: 'extraire-xml-factur-x', t, accepte: '.pdf,application/pdf', nomZip: 'pieces-jointes',
  async executer([f], _o, progres) {
    const r = await extraireXml(new Uint8Array(await f.arrayBuffer()));
    progres(0.7);
    if (!r.fichiers.length) throw erreurVisiteur(t('outil.aucune_piece'), t('outil.aucune_piece_conseil'), 'format');
    const resultats = r.fichiers.map((p) => {
      const octets = p.octets();
      const xml = /\.xml$/i.test(p.nom);
      return { nom: p.nom, blob: new Blob([octets], { type: xml ? 'application/xml' : 'application/octet-stream' }), note: p.relation ? t('outil.relation', { r: p.relation }) : '' };
    });
    // La pièce Factur-X d'abord.
    if (r.nom) resultats.sort((a, b) => (a.nom === r.nom ? -1 : b.nom === r.nom ? 1 : 0));
    let profil = null;
    if (r.xml) {
      try {
        const doc = lireXml(r.xml);
        const id = doc.getElementsByTagNameNS('*', 'GuidelineSpecifiedDocumentContextParameter')[0]?.getElementsByTagNameNS('*', 'ID')[0]?.textContent
          || doc.getElementsByTagNameNS('*', 'CustomizationID')[0]?.textContent || '';
        profil = id ? profilDe(id.trim()) : null;
      } catch { /* XML illisible : on le donne quand même */ }
    }
    return {
      titre: r.xml ? t('outil.trouve', { nom: r.nom }) : t('outil.pas_facturx'),
      rendu(c) {
        if (profil) c.append(el('p', { texte: t('outil.profil', { profil }) }));
        c.append(el('p', { class: 'ro-aide', texte: t('outil.pieces', { n: resultats.length }) }));
        if (r.xml) c.append(el('p', {}, el('a', { href: adresseVerifier(), class: 'ro-lien' }, t('outil.verifier'))));
      },
      resultats,
    };
  },
});

// Adresse de « Vérifier une Factur-X » dans la langue de la page.
function adresseVerifier() {
  const seg = location.pathname.split('/')[1];
  return seg === 'outils' ? '/outils/verifier-factur-x/' : `/${seg}/tools/factur-x-validator/`;
}
