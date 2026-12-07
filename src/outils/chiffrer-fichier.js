// Chiffrer ou déchiffrer un fichier avec un mot de passe : AES-256-GCM, clé dérivée par PBKDF2-SHA-256 (600 000 tours), Web Crypto du navigateur.
// Format du fichier : « RAMIRA-AES1 » (11 octets) + sel (16) + IV (12) + données chiffrées [longueur du nom (2) + nom UTF-8 + contenu].
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, monterOutilFichiers, el, nomSans, erreurVisiteur } from '../commun/commun.js';

const t = creerT(lireTextes());
const MAGIE = new TextEncoder().encode('RAMIRA-AES1');
export const TOURS = 600000;

async function cle(mdp, sel) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(mdp), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: sel, iterations: TOURS, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
export const estChiffre = (o) => o.length > 39 && MAGIE.every((b, i) => o[i] === b);

export async function chiffrer(octets, nom, mdp) {
  const sel = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const n = new TextEncoder().encode(nom).slice(0, 1000);
  const clair = new Uint8Array(2 + n.length + octets.length);
  new DataView(clair.buffer).setUint16(0, n.length); clair.set(n, 2); clair.set(octets, 2 + n.length);
  const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await cle(mdp, sel), clair));
  const sortie = new Uint8Array(MAGIE.length + 28 + c.length);
  sortie.set(MAGIE); sortie.set(sel, 11); sortie.set(iv, 27); sortie.set(c, 39);
  return sortie;
}
export async function dechiffrer(octets, mdp) {
  const sel = octets.slice(11, 27), iv = octets.slice(27, 39);
  const clair = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, await cle(mdp, sel), octets.subarray(39)));
  const ln = new DataView(clair.buffer).getUint16(0);
  return { nom: new TextDecoder().decode(clair.subarray(2, 2 + ln)), octets: clair.subarray(2 + ln) };
}

monterOutilFichiers(document.querySelector('[data-outil]'), {
  cle: 'chiffrer-fichier', t, accepte: '',
  reglages(boite, [f]) {
    const mode = el('p', { class: 'ro-aide', texte: t('zone.lecture_pages') });
    boite.append(mode);
    const champ = (id, libelle) => { const c = el('input', { id, type: 'password', class: 'ro-champ', autocomplete: 'new-password', spellcheck: 'false' }); boite.append(el('div', { class: 'ro-champ-bloc' }, el('label', { for: id, class: 'ro-etiquette', texte: libelle }), c)); return c; };
    const mdp = champ('ro-chf-1', t('outil.mdp'));
    const confirm = champ('ro-chf-2', t('outil.confirmer'));
    let dechiffrement = false;
    f.slice(0, 11).arrayBuffer().then((b) => {
      dechiffrement = MAGIE.every((x, i) => new Uint8Array(b)[i] === x);
      mode.textContent = t(dechiffrement ? 'outil.mode_dechiffrer' : 'outil.mode_chiffrer');
      confirm.closest('.ro-champ-bloc').hidden = dechiffrement;
      if (!dechiffrement) boite.append(el('p', { class: 'ro-aide', texte: t('outil.avertissement') }));
    });
    return () => {
      if (!mdp.value) throw new Error(t('outil.mdp_vide'));
      if (!dechiffrement && mdp.value.length < 8) throw new Error(t('outil.mdp_court'));
      if (!dechiffrement && mdp.value !== confirm.value) throw new Error(t('outil.mdp_different'));
      return { mdp: mdp.value };
    };
  },
  async executer([f], o, progres) {
    const octets = new Uint8Array(await f.arrayBuffer());
    progres(0.2);
    if (estChiffre(octets)) {
      let r;
      try { r = await dechiffrer(octets, o.mdp); } catch { throw erreurVisiteur(t('outil.mdp_faux'), t('outil.mdp_faux_conseil'), 'mot_de_passe_faux'); }
      return { titre: t('outil.dechiffre'), resultats: [{ nom: r.nom || nomSans(f.name), blob: new Blob([r.octets]) }] };
    }
    const c = await chiffrer(octets, f.name, o.mdp);
    return { titre: t('outil.chiffre'), resultats: [{ nom: `${f.name}.chiffre`, blob: new Blob([c], { type: 'application/octet-stream' }), note: t('outil.note_chiffre') }] };
  },
});
