// QR code carte de visite (vCard 3.0) : le téléphone propose d'ajouter le contact.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT } from '../commun/commun.js';
import { monterOutilQr, champQr } from '../commun/outil-qr.js';
import { texteVcard } from '../commun/donnees-qr.js';

const t = creerT(lireTextes());
monterOutilQr(document.querySelector('[data-outil]'), {
  cle: 'qr-code-carte-de-visite', t, nomFichier: 'qr-carte-de-visite', note: t('outil.note'),
  construire(c, maj) {
    const f = {};
    const ajout = (k, attrs = {}, type = 'text') => { f[k] = champQr(c, maj, { libelle: t(`outil.${k}`), type, attrs }); };
    ajout('prenom'); ajout('nom'); ajout('societe'); ajout('fonction');
    ajout('mobile', { inputmode: 'tel' }, 'tel'); ajout('tel', { inputmode: 'tel' }, 'tel'); ajout('email', {}, 'email'); ajout('site', { placeholder: 'https://' }, 'url');
    ajout('adresse'); ajout('cp', { inputmode: 'numeric' }); ajout('ville'); ajout('pays');
    return () => {
      const v = Object.fromEntries(Object.entries(f).map(([k, i]) => [k, i.value.trim()]));
      if (!v.nom && !v.prenom && !v.societe) return { texte: '' };
      return { texte: texteVcard(v) };
    };
  },
});
