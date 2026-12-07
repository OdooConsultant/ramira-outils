// Empreinte d'un fichier (SHA-256, SHA-384, SHA-512, SHA-1) calculée par le navigateur (Web Crypto). Comparaison avec une empreinte attendue.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, monterOutilFichiers, el, puces, taille } from '../commun/commun.js';
import { boutonCopier } from '../commun/outil-texte.js';
import { carteResultat } from '../commun/outil-saisie.js';

const t = creerT(lireTextes());
const langue = document.documentElement.lang || 'fr';
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');

monterOutilFichiers(document.querySelector('[data-outil]'), {
  cle: 'empreinte-fichier', t, accepte: '', multiple: true,
  reglages(boite) {
    const algo = puces(boite, { titre: t('outil.algo'), nom: 'algo', valeur: 'SHA-256', choix: [{ valeur: 'SHA-256', libelle: 'SHA-256', aide: t('outil.conseille') }, { valeur: 'SHA-384', libelle: 'SHA-384' }, { valeur: 'SHA-512', libelle: 'SHA-512' }, { valeur: 'SHA-1', libelle: 'SHA-1', aide: t('outil.ancien') }] });
    const id = 'ro-emp-a';
    const attendu = el('input', { id, class: 'ro-champ', spellcheck: 'false', autocomplete: 'off', placeholder: 'e3b0c44298fc1c149afbf4c8996fb924…' });
    boite.append(el('div', { class: 'ro-champ-bloc' }, el('label', { for: id, class: 'ro-etiquette', texte: t('outil.attendu') }), attendu, el('p', { class: 'ro-aide', texte: t('outil.attendu_aide') })));
    return () => ({ algo: algo.lire(), attendu: attendu.value.trim().toLowerCase().replace(/^sha-?\d+[:=\s]+/i, '').replace(/\s/g, '') });
  },
  async executer(fichiers, o, progres) {
    const res = [];
    for (const [i, f] of fichiers.entries()) {
      if (f.size > 2 * 1024 ** 3) throw new Error(t('outil.trop_gros'));
      res.push({ f, h: hex(await crypto.subtle.digest(o.algo, await f.arrayBuffer())) });
      progres((i + 1) / fichiers.length);
    }
    return {
      titre: t('outil.pret'),
      rendu(c) {
        for (const { f, h } of res) {
          c.append(el('div', { class: 'ro-copie' }, el('span', { class: 'ro-etiquette', texte: `${f.name} · ${taille(f.size, langue)} · ${o.algo}` }), el('code', { class: 'ro-code', texte: h }), boutonCopier(t, () => h, 'ro-bouton2 petit')));
          if (o.attendu) c.append(o.attendu === h ? carteResultat('ok', t('outil.identique')) : carteResultat('ko', t('outil.different'), [t('outil.different_aide')]));
        }
      },
    };
  },
});
