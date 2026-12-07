// Créer ou ouvrir un ZIP (fflate, MIT). Un seul fichier .zip déposé : on l'ouvre. Sinon : on regroupe les fichiers dans un ZIP.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, monterOutilFichiers, el, champ, puces, erreurVisiteur } from '../commun/commun.js';

const t = creerT(lireTextes());
const estZip = (f) => /\.zip$/i.test(f.name) || /zip/.test(f.type);
const TYPES = { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', txt: 'text/plain', csv: 'text/csv', json: 'application/json', xml: 'text/xml', html: 'text/html' };

monterOutilFichiers(document.querySelector('[data-outil]'), {
  cle: 'zip', t, accepte: '', multiple: true, nomZip: 'contenu',
  reglages(boite, fichiers) {
    const ouvrir = fichiers.length === 1 && estZip(fichiers[0]);
    boite.append(el('p', { class: 'ro-aide', texte: t(ouvrir ? 'outil.mode_ouvrir' : 'outil.mode_creer') }));
    if (ouvrir) return () => ({ ouvrir: true });
    const nom = champ(boite, { libelle: t('outil.nom'), valeur: 'archive', attrs: { maxlength: '80' } });
    const niveau = puces(boite, { titre: t('outil.compression'), nom: 'niveau', valeur: 6, choix: [{ valeur: 0, libelle: t('outil.aucune'), aide: t('outil.aucune_aide') }, { valeur: 6, libelle: t('outil.normale') }, { valeur: 9, libelle: t('outil.maximale') }] });
    return () => ({ ouvrir: false, nom: (nom.value.trim() || 'archive').replace(/[\\/:*?"<>|]+/g, '-').replace(/\.zip$/i, ''), niveau: niveau.lire() });
  },
  async executer(fichiers, o, progres) {
    const { zip, unzip } = await import('fflate');
    if (o.ouvrir) {
      const octets = new Uint8Array(await fichiers[0].arrayBuffer());
      progres(0.3);
      const contenu = await new Promise((ok, ko) => unzip(octets, (e, r) => (e ? ko(e) : ok(r))))
        .catch((e) => { throw /encrypt|password/i.test(String(e?.message)) ? erreurVisiteur(t('outil.chiffre'), t('outil.chiffre_conseil'), 'chiffre') : erreurVisiteur(t('outil.illisible'), t('outil.illisible_conseil'), 'lecture'); });
      const resultats = Object.entries(contenu).filter(([n]) => !n.endsWith('/') && !/(^|\/)(__MACOSX\/|\.DS_Store$)/.test(n))
        .map(([n, b]) => ({ nom: n, blob: new Blob([b], { type: TYPES[n.split('.').pop().toLowerCase()] || 'application/octet-stream' }) }));
      if (!resultats.length) throw erreurVisiteur(t('outil.zip_vide'), '', 'vide');
      return { titre: t('outil.ouvert', { n: resultats.length }), resultats };
    }
    const vus = new Map();
    const entrees = {};
    for (const f of fichiers) {
      let n = f.name;
      // Deux fichiers du même nom : le second devient « nom (2).ext ».
      if (vus.has(n)) { const k = vus.get(n) + 1; vus.set(n, k); n = n.replace(/(\.[^.]*)?$/, ` (${k})$1`); } else vus.set(n, 1);
      entrees[n] = [new Uint8Array(await f.arrayBuffer()), { level: o.niveau, mtime: new Date(f.lastModified || Date.now()) }];
    }
    progres(0.3);
    const octets = await new Promise((ok, ko) => zip(entrees, (e, r) => (e ? ko(e) : ok(r))));
    const avant = fichiers.reduce((s, f) => s + f.size, 0);
    return { resultats: [{ nom: `${o.nom}.zip`, blob: new Blob([octets], { type: 'application/zip' }), avant, apres: octets.length }] };
  },
});
