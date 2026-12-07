// Lire un texte à voix haute avec les voix installées sur l'appareil (Web Speech API). Rien n'est envoyé par l'outil.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, el, curseur } from '../commun/commun.js';
import { monterOutilTexte, zoneTexte } from '../commun/outil-texte.js';

const t = creerT(lireTextes());
const langue = document.documentElement.lang || 'fr';
const { corps, utilise } = monterOutilTexte(document.querySelector('[data-outil]'), 'lire-texte-a-voix-haute');
const texte = zoneTexte(corps, { libelle: t('outil.texte'), lignes: 8, placeholder: t('outil.placeholder') });
const idv = 'ro-voix';
const voix = el('select', { id: idv, class: 'ro-champ' });
corps.append(el('div', { class: 'ro-champ-bloc' }, el('label', { for: idv, class: 'ro-etiquette', texte: t('outil.voix') }), voix));
const vitesse = curseur(corps, { libelle: t('outil.vitesse'), min: 0.5, max: 2, pas: 0.1, valeur: 1, format: (v) => `× ${Number(v).toLocaleString(langue)}` });
const hauteur = curseur(corps, { libelle: t('outil.hauteur'), min: 0.5, max: 1.5, pas: 0.1, valeur: 1, format: (v) => Number(v).toLocaleString(langue) });
const lire = el('button', { type: 'button', class: 'ro-bouton' }, t('outil.lire'));
const pauseB = el('button', { type: 'button', class: 'ro-bouton2' }, t('outil.pause'));
const stop = el('button', { type: 'button', class: 'ro-bouton2' }, t('outil.arreter'));
const etat = el('p', { class: 'ro-aide', 'aria-live': 'polite' });
corps.append(el('div', { class: 'ro-ligne-boutons' }, lire, pauseB, stop), etat, el('p', { class: 'ro-aide', texte: t('outil.note') }));

const synth = window.speechSynthesis;
let liste = [];
function remplir() {
  if (!synth) return;
  liste = synth.getVoices();
  const base = langue.split('-')[0].toLowerCase();
  const tri = [...liste].sort((a, b) => (b.lang.toLowerCase().startsWith(base) - a.lang.toLowerCase().startsWith(base)) || (b.localService - a.localService) || a.name.localeCompare(b.name));
  voix.replaceChildren(...tri.map((v) => el('option', { value: v.name, texte: `${v.name} (${v.lang})${v.localService ? '' : ` · ${t('outil.en_ligne')}`}` })));
  if (!liste.length) etat.textContent = t('outil.aucune_voix');
  else if (!tri[0].lang.toLowerCase().startsWith(base)) etat.textContent = t('outil.pas_de_voix_langue');
  else etat.textContent = '';
}
if (!synth) { etat.textContent = t('outil.non_pris_en_charge'); lire.disabled = true; } else { remplir(); synth.addEventListener?.('voiceschanged', remplir); }

lire.addEventListener('click', () => {
  if (!synth || !texte.value.trim()) return;
  utilise();
  synth.cancel();
  // Les longs textes sont lus par phrases : certains navigateurs coupent une lecture de plus de 15 secondes environ.
  const morceaux = texte.value.match(/[^.!?。！？\n]+[.!?。！？]*\s*|\n+/g) || [texte.value];
  const v = liste.find((x) => x.name === voix.value);
  for (const m of morceaux.filter((x) => x.trim())) {
    const u = new SpeechSynthesisUtterance(m);
    if (v) { u.voice = v; u.lang = v.lang; } else u.lang = langue;
    u.rate = Number(vitesse.value); u.pitch = Number(hauteur.value);
    synth.speak(u);
  }
});
pauseB.addEventListener('click', () => { if (!synth) return; if (synth.paused) { synth.resume(); pauseB.textContent = t('outil.pause'); } else { synth.pause(); pauseB.textContent = t('outil.reprendre'); } });
stop.addEventListener('click', () => { synth?.cancel(); pauseB.textContent = t('outil.pause'); });
