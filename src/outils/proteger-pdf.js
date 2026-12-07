// Protéger un PDF par mot de passe : chiffrement AES-256 par qpdf (WebAssembly), dans le navigateur.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, monterOutilFichiers, champ, caseACocher, nomSans, erreurVisiteur } from '../commun/commun.js';
import { qpdf } from '../commun/qpdf.js';

const t = creerT(lireTextes());
monterOutilFichiers(document.querySelector('[data-outil]'), {
  cle: 'proteger-pdf', t, accepte: '.pdf,application/pdf',
  reglages(boite) {
    const m1 = champ(boite, { libelle: t('outil.mdp'), type: 'password', attrs: { autocomplete: 'new-password', maxlength: '127' } });
    const m2 = champ(boite, { libelle: t('outil.mdp2'), type: 'password', attrs: { autocomplete: 'new-password', maxlength: '127' } });
    const voir = caseACocher(boite, { libelle: t('outil.afficher') });
    voir.addEventListener('change', () => { m1.type = m2.type = voir.checked ? 'text' : 'password'; });
    const bloquer = caseACocher(boite, { libelle: t('outil.bloquer_modif'), coche: false });
    return () => {
      if (m1.value.length < 6) throw new Error(t('outil.mdp_court'));
      if (m1.value !== m2.value) throw new Error(t('outil.mdp_different'));
      return { mdp: m1.value, bloquer: bloquer.checked };
    };
  },
  async executer([f], o, progres) {
    progres(0.1);
    // Mot de passe propriétaire aléatoire : personne ne peut lever les restrictions sans lui.
    const proprio = o.bloquer ? [...crypto.getRandomValues(new Uint8Array(18))].map((b) => b.toString(16).padStart(2, '0')).join('') : o.mdp;
    const restrictions = o.bloquer ? ['--modify=none', '--extract=n'] : [];
    let octets;
    try {
      octets = await qpdf(await f.arrayBuffer(), ['--encrypt', o.mdp, proprio, '256', ...restrictions, '--', '{in}', '{out}']);
    } catch (e) {
      if (/password/i.test(e.sortie || '')) throw erreurVisiteur(t('outil.deja_protege'), t('outil.deja_protege_conseil'), 'mot_de_passe');
      throw e;
    }
    progres(1);
    return { resultats: [{ nom: `${nomSans(f.name)}-protege.pdf`, blob: new Blob([octets], { type: 'application/pdf' }) }] };
  },
});
