// Impression en PDF par le navigateur : la page est préparée dans un cadre caché, puis la fenêtre d'impression s'ouvre
// (choix « Enregistrer au format PDF »). Toutes les écritures et polices de l'appareil sont gérées par le navigateur.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only

export function imprimer(html, { titre = 'document', langue = 'fr', dir = 'ltr' } = {}) {
  const ancien = document.getElementById('ro-cadre-impression');
  if (ancien) ancien.remove();
  const cadre = document.createElement('iframe');
  cadre.id = 'ro-cadre-impression';
  cadre.setAttribute('aria-hidden', 'true');
  cadre.style.cssText = 'position:fixed;width:0;height:0;border:0;inset-inline-start:-9999px;';
  document.body.append(cadre);
  const d = cadre.contentDocument;
  d.open();
  d.write(`<!doctype html><html lang="${langue}" dir="${dir}"><head><meta charset="utf-8"><title>${titre.replace(/</g, '&lt;')}</title></head><body>${html}</body></html>`);
  d.close();
  return new Promise((ok) => {
    const lancer = () => { cadre.contentWindow.focus(); cadre.contentWindow.print(); ok(); };
    const imgs = [...d.images].filter((i) => !i.complete);
    if (!imgs.length) setTimeout(lancer, 50);
    else Promise.all(imgs.map((i) => new Promise((r) => { i.onload = r; i.onerror = r; }))).then(() => setTimeout(lancer, 50));
  });
}

export const echapHtml = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
