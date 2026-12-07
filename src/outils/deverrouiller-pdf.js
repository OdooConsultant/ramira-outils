// Déverrouiller un PDF dont vous connaissez le mot de passe : qpdf --decrypt (WebAssembly), dans le navigateur.
// Il ne devine pas de mot de passe : sans le bon, rien ne s'ouvre.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, monterOutilFichiers, champ, caseACocher, nomSans, erreurVisiteur } from '../commun/commun.js';
import { qpdf } from '../commun/qpdf.js';

const t = creerT(lireTextes());
monterOutilFichiers(document.querySelector('[data-outil]'), {
  cle: 'deverrouiller-pdf', t, accepte: '.pdf,application/pdf',
  reglages(boite) {
    const m = champ(boite, { libelle: t('outil.mdp'), type: 'password', attrs: { autocomplete: 'off', maxlength: '127' } });
    const voir = caseACocher(boite, { libelle: t('outil.afficher') });
    voir.addEventListener('change', () => { m.type = voir.checked ? 'text' : 'password'; });
    return () => ({ mdp: m.value });
  },
  async executer([f], o, progres) {
    progres(0.1);
    let octets;
    try {
      octets = await qpdf(await f.arrayBuffer(), [`--password=${o.mdp}`, '--decrypt', '{in}', '{out}']);
    } catch (e) {
      if (e.code === 'mot_de_passe_faux') throw erreurVisiteur(t('outil.mdp_faux'), t('outil.mdp_faux_conseil'), 'mot_de_passe');
      throw e;
    }
    progres(1);
    return { resultats: [{ nom: `${nomSans(f.name)}-deverrouille.pdf`, blob: new Blob([octets], { type: 'application/pdf' }) }] };
  },
});
