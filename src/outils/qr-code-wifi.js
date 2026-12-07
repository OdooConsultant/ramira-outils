// QR code Wi-Fi (format WIFI: lu par iPhone et Android). Le mot de passe ne quitte pas la page.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, puces, caseACocher } from '../commun/commun.js';
import { monterOutilQr, champQr } from '../commun/outil-qr.js';
import { texteWifi } from '../commun/donnees-qr.js';

const t = creerT(lireTextes());
monterOutilQr(document.querySelector('[data-outil]'), {
  cle: 'qr-code-wifi', t, nomFichier: 'qr-wifi', note: t('outil.note'),
  construire(c, maj) {
    const ssid = champQr(c, maj, { libelle: t('outil.reseau'), attrs: { maxlength: '32', placeholder: t('outil.reseau_placeholder') } });
    const mdp = champQr(c, maj, { libelle: t('outil.mot_de_passe'), type: 'password', attrs: { maxlength: '63' } });
    const voir = caseACocher(c, { libelle: t('outil.afficher') });
    voir.addEventListener('change', () => { mdp.type = voir.checked ? 'text' : 'password'; });
    const secu = puces(c, { titre: t('outil.securite'), nom: 'secu', valeur: 'WPA', choix: [
      { valeur: 'WPA', libelle: 'WPA / WPA2 / WPA3' }, { valeur: 'WEP', libelle: 'WEP' }, { valeur: 'nopass', libelle: t('outil.ouvert') }] });
    secu.groupe.addEventListener('change', () => { mdp.parentElement.hidden = voir.parentElement.hidden = secu.lire() === 'nopass'; maj(); });
    const cache = caseACocher(c, { libelle: t('outil.cache') });
    cache.addEventListener('change', maj);
    return () => {
      if (!ssid.value) return { texte: '' };
      if (secu.lire() !== 'nopass' && !mdp.value) return { texte: '', erreur: t('outil.mdp_vide') };
      return { texte: texteWifi({ ssid: ssid.value, mdp: mdp.value, securite: secu.lire(), cache: cache.checked }) };
    };
  },
});
