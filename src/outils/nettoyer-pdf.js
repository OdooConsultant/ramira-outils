// Retirer les métadonnées d'un PDF : dictionnaire Info (auteur, logiciel, dates…) et métadonnées XMP. Le contenu des pages ne change pas.
// Démarche reprise de BentoPDF (remove-metadata, AGPL-3.0) : on montre d'abord ce qui est trouvé, puis on retire.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, monterOutilFichiers, el, caseACocher, nomSans } from '../commun/commun.js';
import { listeControles } from '../commun/outil-texte.js';

const t = creerT(lireTextes());
const CHAMPS = ['Title', 'Author', 'Subject', 'Keywords', 'Creator', 'Producer', 'CreationDate', 'ModDate'];

async function lire(octets) {
  const { PDFDocument, PDFName, PDFDict, PDFString, PDFHexString } = await import('pdf-lib');
  const doc = await PDFDocument.load(octets, { updateMetadata: false });
  const info = doc.context.lookup(doc.context.trailerInfo.Info);
  const trouves = [];
  if (info instanceof PDFDict) {
    for (const [k, v] of info.entries()) {
      const nom = k.decodeText();
      const val = v instanceof PDFString || v instanceof PDFHexString ? v.decodeText() : String(v);
      const date = /^D:(\d{4})(\d{2})(\d{2})(\d{2})?(\d{2})?/.exec(val);
      if (val.trim()) trouves.push({ nom, val: date ? new Date(Date.UTC(+date[1], +date[2] - 1, +date[3], +(date[4] || 0), +(date[5] || 0))).toLocaleString(document.documentElement.lang || 'fr') : val });
    }
  }
  const xmp = doc.catalog.has(PDFName.of('Metadata'));
  return { doc, trouves, xmp, PDFName };
}

monterOutilFichiers(document.querySelector('[data-outil]'), {
  cle: 'nettoyer-pdf', t, accepte: '.pdf,application/pdf',
  reglages(boite, [f]) {
    const apercu = el('div');
    boite.append(el('p', { class: 'ro-etiquette', texte: t('outil.trouve') }), apercu);
    const titre = caseACocher(boite, { libelle: t('outil.garder_titre') });
    f.arrayBuffer().then((b) => lire(b)).then(({ trouves, xmp }) => {
      const c = trouves.map((x) => ({ statut: 'info', titre: t(`outil.c_${x.nom}`) === `outil.c_${x.nom}` ? x.nom : t(`outil.c_${x.nom}`), texte: x.val.slice(0, 160) }));
      if (xmp) c.push({ statut: 'info', titre: 'XMP', texte: t('outil.xmp') });
      if (!c.length) c.push({ statut: 'ok', texte: t('outil.rien') });
      listeControles(apercu, c);
    }).catch(() => { apercu.textContent = t('outil.illisible'); });
    return () => ({ garderTitre: titre.checked });
  },
  async executer([f], o, progres) {
    const { doc, trouves, xmp, PDFName } = await lire(await f.arrayBuffer());
    progres(0.4);
    const titre = o.garderTitre ? doc.getTitle() : undefined;
    delete doc.context.trailerInfo.Info;
    doc.catalog.delete(PDFName.of('Metadata'));
    // Une page peut aussi porter ses propres métadonnées XMP.
    for (const p of doc.getPages()) p.node.delete(PDFName.of('Metadata'));
    if (titre) doc.setTitle(titre);
    const octets = await doc.save({ useObjectStreams: true, updateFieldAppearances: false });
    progres(0.95);
    return {
      titre: t('outil.pret', { n: trouves.length + (xmp ? 1 : 0) }),
      resultats: [{ nom: `${nomSans(f.name)}-sans-metadonnees.pdf`, blob: new Blob([octets], { type: 'application/pdf' }), note: t('outil.note_resultat') }],
    };
  },
});
