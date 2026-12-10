// Outils « données publiques » : appels aux API ouvertes de l'État (data.gouv.fr), sans clé et sans serveur à nous.
// Ce qui part : seulement la recherche tapée (ou l'année et la zone pour les jours fériés), vers l'API de l'État.
// Ni cookie, ni identifiant, ni page d'origine (referrerPolicy « no-referrer »).
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { el } from './commun.js';

export class ErreurApi extends Error {
  constructor(code, statut = 0) { super(code); this.code = code; this.statut = statut; }
}

// GET JSON avec délai. Codes d'erreur : 'delai', 'reseau', 'trop' (429), 'reponse' (autre statut), 'format'.
// Un 404 renvoie null (année hors de la période couverte, par exemple).
export async function lireJson(url, { delai = 8000, signal } = {}) {
  const ctrl = new AbortController();
  let parDelai = false;
  const minuteur = setTimeout(() => { parDelai = true; ctrl.abort(); }, delai);
  const relais = () => ctrl.abort();
  signal?.addEventListener('abort', relais, { once: true });
  try {
    const r = await fetch(url, { signal: ctrl.signal, headers: { Accept: 'application/json' }, credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'default' });
    if (r.status === 404) return null;
    if (r.status === 429) throw new ErreurApi('trop', 429);
    if (!r.ok) throw new ErreurApi('reponse', r.status);
    try { return await r.json(); } catch { throw new ErreurApi('format', r.status); }
  } catch (e) {
    if (e instanceof ErreurApi) throw e;
    if (signal?.aborted) throw new ErreurApi('annule');
    throw new ErreurApi(parDelai ? 'delai' : 'reseau');
  } finally {
    clearTimeout(minuteur);
    signal?.removeEventListener('abort', relais);
  }
}

// Paramètres d'adresse encodés en %20 (et non « + ») : l'API Opendatasoft lit mieux les filtres ainsi.
export function requete(base, params) {
  const p = Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '');
  return p.length ? `${base}?${p.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`).join('&')}` : base;
}

// Attendre que la personne ait fini de taper.
export function apresPause(fn, ms = 350) {
  let id;
  return (...a) => { clearTimeout(id); id = setTimeout(() => fn(...a), ms); };
}

// Ligne « Source et licence » affichée dans l'outil (exigée pour une réutilisation déclarée sur data.gouv.fr).
// jeux : [{ nom, url }] ; licence : { nom, url }.
export function blocSource(t, { jeux, licence, api }) {
  const p = el('p', { class: 'ro-aide ro-source' });
  p.append(`${t('outil.source')} `);
  jeux.forEach((j, i) => {
    if (i) p.append(', ');
    p.append(el('a', { href: j.url, target: '_blank', rel: 'noopener' }, j.nom));
  });
  if (api) p.append(` (${t('outil.via')} `, el('a', { href: api.url, target: '_blank', rel: 'noopener' }, api.nom), ')');
  p.append(`. ${t('outil.licence')} `, el('a', { href: licence.url, target: '_blank', rel: 'noopener' }, licence.nom), '.');
  return p;
}

export const LICENCE_OUVERTE = { nom: 'Licence Ouverte 2.0 (Etalab)', url: 'https://www.etalab.gouv.fr/licence-ouverte-open-licence/' };

// Date ISO (AAAA-MM-JJ ou date-heure) en date lisible dans la langue de la page.
export function dateLisible(iso, langue = 'fr') {
  if (!iso) return '';
  const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(iso) ? `${iso}T12:00:00Z` : iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleDateString(langue === 'fr' ? 'fr-FR' : langue, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' });
}
