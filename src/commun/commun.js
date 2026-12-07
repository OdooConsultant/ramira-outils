// Ramira outils — briques communes : textes, zone de fichiers, états, téléchargement, mesure.
// Copyright (C) 2026 Mohamed RAHMOUNI (Ramira, « Consultant Web »)
// SPDX-License-Identifier: AGPL-3.0-only
//
// Tout se passe dans le navigateur. Aucune fonction de ce fichier n'envoie de fichier sur le réseau.

/* ------------------------------------------------------------------ Textes */

export function lireTextes() {
  const bloc = document.getElementById('outil-textes');
  return bloc ? JSON.parse(bloc.textContent || '{}') : { langue: 'fr', zone: {}, outil: {} };
}

export function creerT(dico) {
  const regles = new Intl.PluralRules(dico.langue || 'fr');
  return function t(cle, vars = {}) {
    let v = cle.split('.').reduce((o, k) => (o == null ? undefined : o[k]), dico);
    if (v && typeof v === 'object') {
      const n = Number(vars.n ?? 0);
      v = regles.select(n) === 'one' ? v.un : v.plusieurs;
    }
    if (typeof v !== 'string') return cle;
    return v.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? String(vars[k]) : m));
  };
}

/* ------------------------------------------------------------------ DOM */

export function el(tag, attrs = {}, ...enfants) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === false || v == null) continue;
    if (k === 'class') n.className = v;
    else if (k === 'texte') n.textContent = v;
    else if (k.startsWith('on') && typeof v === 'function') n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v === true ? '' : String(v));
  }
  for (const e of enfants.flat()) if (e != null && e !== false) n.append(e instanceof Node ? e : String(e));
  return n;
}

export function vider(n) { while (n.firstChild) n.firstChild.remove(); }

const ICONES = {
  depot: 'M12 16V4M7 9l5-5 5 5M4 20h16',
  fichier: 'M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zM14 3v6h6',
  croix: 'M6 6l12 12M18 6 6 18',
  haut: 'm18 15-6-6-6 6',
  bas: 'm6 9 6 6 6-6',
  ok: 'M20 6 9 17l-5-5',
  alerte: 'M12 3 2 21h20zM12 10v5M12 18h.01',
  erreur: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM15 9l-6 6M9 9l6 6',
  telecharger: 'M12 4v12M7 11l5 5 5-5M4 20h16',
};
export function icone(nom, taille = 20) {
  const ns = 'http://www.w3.org/2000/svg';
  const s = document.createElementNS(ns, 'svg');
  s.setAttribute('width', taille); s.setAttribute('height', taille); s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '2');
  s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round'); s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(ns, 'path'); p.setAttribute('d', ICONES[nom] || ''); s.append(p);
  return s;
}

/* ------------------------------------------------------------------ Formats */

export function taille(octets, langue = 'fr') {
  const unites = [['byte', 1], ['kilobyte', 1024], ['megabyte', 1024 * 1024], ['gigabyte', 1024 ** 3]];
  let [u, d] = unites[0];
  for (const [nu, nd] of unites) if (octets >= nd) { u = nu; d = nd; }
  try {
    return new Intl.NumberFormat(langue, { style: 'unit', unit: u, unitDisplay: 'short', maximumFractionDigits: d > 1024 ? 1 : 0 }).format(octets / d);
  } catch { return `${Math.round(octets / 1024)} KB`; }
}

export function nomSans(nom) { return nom.replace(/\.[^.]+$/, ''); }

export function classeTaille(octets) {
  const mo = octets / 1048576;
  return mo < 1 ? 'moins_1mo' : mo < 10 ? '1_10mo' : mo < 50 ? '10_50mo' : 'plus_50mo';
}

/* ------------------------------------------------------------------ Mesure (seulement après accord) */

export function mesure(nom, params = {}) {
  try { if (typeof window.ramiraMesure === 'function') window.ramiraMesure(nom, params); } catch { /* rien */ }
}

/* ------------------------------------------------------------------ Téléchargement */

export function telecharger(blob, nom) {
  // Appli mobile « Outils Ramira » (WebView) : un lien blob ne s'y télécharge pas, le fichier passe à l'appli,
  // qui l'enregistre sur le téléphone puis ouvre la feuille de partage. Rien ne quitte l'appareil.
  const pont = window.flutter_inappwebview;
  if (pont?.callHandler) {
    const lecteur = new FileReader();
    lecteur.onload = () => pont.callHandler('telecharger', nom, blob.type || 'application/octet-stream', String(lecteur.result).split(',')[1] || '');
    lecteur.readAsDataURL(blob);
    return;
  }
  const url = URL.createObjectURL(blob);
  const a = el('a', { href: url, download: nom });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

export async function zipper(fichiers) {
  const { zipSync } = await import('fflate');
  const entree = {};
  const vus = new Map();
  for (const f of fichiers) {
    let nom = f.nom;
    const n = vus.get(nom) || 0;
    vus.set(nom, n + 1);
    if (n) nom = nom.replace(/(\.[^.]+)?$/, `-${n + 1}$1`);
    entree[nom] = [new Uint8Array(await f.blob.arrayBuffer()), { level: 0 }];
  }
  return new Blob([zipSync(entree)], { type: 'application/zip' });
}

/* ------------------------------------------------------------------ Laisser respirer la page */

export const souffle = () => new Promise((r) => setTimeout(r, 0));

export function lireImage(blob) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('image')); };
    img.src = url;
  });
}

export function canvasVersBlob(canvas, type, qualite) {
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('canvas'))), type, qualite));
}

/* ------------------------------------------------------------------ Outil à fichiers
 * Les 5 états de la maquette : vide, déposé (liste + réglages), traitement, prêt, erreur.
 * cfg = { cle, t, accepte, multiple, reordonnable, min, reglages(conteneur, fichiers) -> () => options,
 *         executer(fichiers, options, progres) -> { resultats:[{nom, blob, avant?, apres?, note?}], rendu?(conteneur) } }
 */
export function monterOutilFichiers(racine, cfg) {
  const { t } = cfg;
  const langue = document.documentElement.lang || 'fr';
  let fichiers = [];
  let annule = false;
  vider(racine);
  racine.classList.add('ro-outil');
  const scene = el('div', { class: 'ro-scene', 'aria-live': 'polite' });
  racine.append(scene);
  const entree = el('input', { type: 'file', accept: cfg.accepte || '', class: 'ro-cache', 'aria-hidden': 'true', tabindex: '-1' });
  if (cfg.multiple) entree.multiple = true;
  racine.append(entree);
  entree.addEventListener('change', () => { ajouter([...entree.files]); entree.value = ''; });
  mesure('outil_vu', { outil: cfg.cle, langue });

  function ajouter(liste) {
    if (!liste.length) return;
    fichiers = cfg.multiple ? fichiers.concat(liste) : [liste[0]];
    etatDepose();
  }

  function zoneDepot() {
    const z = el('div', { class: 'ro-depot' },
      el('span', { class: 'ro-depot-icone' }, icone('depot', 30)),
      el('p', { class: 'ro-depot-titre', texte: t('zone.glisser', { quoi: t('outil.quoi') }) }),
      el('button', { type: 'button', class: 'ro-bouton', onclick: () => entree.click() }, t('zone.choisir', { quoi: t('outil.choisir') })),
      el('p', { class: 'ro-aide', texte: t('outil.accepte') }));
    ['dragenter', 'dragover'].forEach((ev) => z.addEventListener(ev, (e) => { e.preventDefault(); z.classList.add('ro-survol'); }));
    ['dragleave', 'drop'].forEach((ev) => z.addEventListener(ev, (e) => { e.preventDefault(); z.classList.remove('ro-survol'); }));
    z.addEventListener('drop', (e) => ajouter([...(e.dataTransfer?.files || [])]));
    return z;
  }

  function etatVide() {
    fichiers = [];
    vider(scene);
    scene.append(zoneDepot());
  }

  function etatDepose() {
    vider(scene);
    const liste = el('ol', { class: 'ro-fichiers' });
    fichiers.forEach((f, i) => {
      const actions = el('span', { class: 'ro-actions' });
      if (cfg.reordonnable && fichiers.length > 1) {
        actions.append(
          el('button', { type: 'button', class: 'ro-icone', 'aria-label': `${t('zone.monter')} : ${f.name}`, disabled: i === 0 ? true : null, onclick: () => { [fichiers[i - 1], fichiers[i]] = [fichiers[i], fichiers[i - 1]]; etatDepose(); } }, icone('haut', 18)),
          el('button', { type: 'button', class: 'ro-icone', 'aria-label': `${t('zone.descendre')} : ${f.name}`, disabled: i === fichiers.length - 1 ? true : null, onclick: () => { [fichiers[i + 1], fichiers[i]] = [fichiers[i], fichiers[i + 1]]; etatDepose(); } }, icone('bas', 18)));
      }
      actions.append(el('button', { type: 'button', class: 'ro-icone', 'aria-label': `${t('zone.retirer')} : ${f.name}`, onclick: () => { fichiers.splice(i, 1); fichiers.length ? etatDepose() : etatVide(); } }, icone('croix', 18)));
      const ligne = el('li', { class: 'ro-fichier', draggable: cfg.reordonnable ? 'true' : null },
        el('span', { class: 'ro-pastille', texte: (f.name.split('.').pop() || '').slice(0, 4).toUpperCase() }),
        el('span', { class: 'ro-fichier-nom' }, el('strong', { texte: f.name }), el('span', { texte: `${taille(f.size, langue)} · ${t('zone.lu_local')}` })),
        actions);
      if (cfg.reordonnable) {
        ligne.addEventListener('dragstart', (e) => e.dataTransfer.setData('text/plain', String(i)));
        ligne.addEventListener('dragover', (e) => e.preventDefault());
        ligne.addEventListener('drop', (e) => {
          e.preventDefault(); e.stopPropagation();
          const de = Number(e.dataTransfer.getData('text/plain'));
          if (Number.isInteger(de) && de !== i) { const [x] = fichiers.splice(de, 1); fichiers.splice(i, 0, x); etatDepose(); }
        });
      }
      liste.append(ligne);
    });
    const tete = el('div', { class: 'ro-tete' }, el('p', { class: 'ro-etiquette', texte: t('zone.fichiers', { n: fichiers.length }) }));
    if (cfg.multiple) tete.append(el('button', { type: 'button', class: 'ro-lien', onclick: () => entree.click() }, `+ ${t('zone.ajouter')}`));
    scene.append(tete, liste);
    const boite = el('div', { class: 'ro-reglages' });
    const lireOptions = cfg.reglages ? cfg.reglages(boite, fichiers) || (() => ({})) : () => ({});
    if (boite.childNodes.length) scene.append(boite);
    const erreurLocale = el('p', { class: 'ro-erreur-locale', role: 'alert' });
    scene.append(erreurLocale);
    scene.append(el('div', { class: 'ro-ligne-boutons' },
      el('button', { type: 'button', class: 'ro-bouton', onclick: () => {
        const min = cfg.min || 1;
        if (fichiers.length < min) { erreurLocale.textContent = t(min > 1 ? 'zone.erreur_deux' : 'zone.erreur_vide'); return; }
        let options;
        try { options = lireOptions(); } catch (e) { erreurLocale.textContent = e.message; return; }
        lancer(options);
      } }, t('outil.bouton')),
      el('button', { type: 'button', class: 'ro-bouton2', onclick: etatVide }, t('zone.retirer_tout'))));
  }

  async function lancer(options) {
    annule = false;
    vider(scene);
    const titre = el('p', { class: 'ro-cours-titre', texte: t('zone.preparation') });
    const barre = el('div', { class: 'ro-barre-int' });
    scene.append(titre, el('div', { class: 'ro-barre', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100' }, barre),
      el('button', { type: 'button', class: 'ro-bouton2', onclick: () => { annule = true; etatDepose(); } }, t('zone.annuler')));
    const debut = performance.now();
    const total = fichiers.reduce((s, f) => s + f.size, 0);
    mesure('outil_lance', { outil: cfg.cle, nb_fichiers: fichiers.length, taille_classe: classeTaille(total) });
    const progres = (p) => {
      if (annule) throw new Error('annule');
      const pct = Math.max(0, Math.min(100, Math.round(p * 100)));
      titre.textContent = t('zone.traitement', { pct });
      barre.style.width = pct + '%';
    };
    try {
      progres(0);
      await souffle();
      const res = await cfg.executer(fichiers, options, progres);
      if (annule) return;
      const s = (performance.now() - debut) / 1000;
      mesure('outil_termine', { outil: cfg.cle, duree_classe: s < 2 ? 'moins_2s' : s < 10 ? '2_10s' : 'plus_10s' });
      etatPret(res);
    } catch (e) {
      if (annule || e?.message === 'annule') return;
      console.error(e);
      etatErreur(e);
    }
  }

  function etatPret(res) {
    vider(scene);
    scene.append(el('p', { class: 'ro-pret' }, icone('ok', 22), el('strong', { texte: res.titre || t('zone.pret') })));
    if (res.rendu) { const c = el('div', { class: 'ro-rendu' }); res.rendu(c); scene.append(c); }
    const resultats = res.resultats || [];
    if (resultats.length) {
      const liste = el('ul', { class: 'ro-resultats' });
      for (const r of resultats) {
        const info = r.avant != null ? `${taille(r.avant, langue)} → ${taille(r.apres ?? r.blob.size, langue)}` : taille(r.blob.size, langue);
        const gain = r.avant != null && r.apres != null && r.apres < r.avant ? t('zone.gain', { pct: Math.round((1 - r.apres / r.avant) * 100) }) : '';
        liste.append(el('li', { class: 'ro-resultat' },
          el('span', { class: 'ro-fichier-nom' }, el('strong', { texte: r.nom }), el('span', { texte: info }), r.note ? el('span', { class: 'ro-note', texte: r.note }) : null),
          gain ? el('span', { class: 'ro-gain', texte: gain }) : null,
          resultats.length === 1 ? null : el('button', { type: 'button', class: 'ro-bouton2 petit', onclick: () => { telecharger(r.blob, r.nom); mesure('outil_telecharge', { outil: cfg.cle }); } }, icone('telecharger', 18), t('zone.telecharger'))));
      }
      scene.append(liste);
    }
    const boutons = el('div', { class: 'ro-ligne-boutons' });
    if (resultats.length === 1) boutons.append(el('button', { type: 'button', class: 'ro-bouton', onclick: () => { telecharger(resultats[0].blob, resultats[0].nom); mesure('outil_telecharge', { outil: cfg.cle }); } }, icone('telecharger', 20), t('zone.telecharger')));
    if (resultats.length > 1) boutons.append(el('button', { type: 'button', class: 'ro-bouton', onclick: async () => { telecharger(await zipper(resultats), `${cfg.nomZip || cfg.cle}.zip`); mesure('outil_telecharge', { outil: cfg.cle }); } }, icone('telecharger', 20), t('zone.telecharger_tout')));
    boutons.append(el('button', { type: 'button', class: 'ro-bouton2', onclick: etatVide }, t('zone.recommencer')));
    scene.append(boutons);
  }

  function etatErreur(e) {
    const code = e?.code || (e?.name === 'EncryptedPDFError' || /encrypt/i.test(e?.message || '') ? 'mot_de_passe' : /memory|allocation|Array buffer/i.test(e?.message || '') ? 'memoire' : 'lecture');
    mesure('outil_erreur', { outil: cfg.cle, code });
    vider(scene);
    const msg = e?.messageVisiteur || t(`zone.erreur_${code}`);
    scene.append(el('div', { class: 'ro-erreur', role: 'alert' },
      icone('erreur', 24),
      el('div', {}, el('p', { class: 'ro-erreur-titre', texte: t('zone.erreur_titre') }), el('p', { texte: msg }), e?.conseil ? el('p', { class: 'ro-aide', texte: e.conseil }) : null)),
      el('div', { class: 'ro-ligne-boutons' }, el('button', { type: 'button', class: 'ro-bouton2', onclick: () => (fichiers.length ? etatDepose() : etatVide()) }, t('zone.reessayer')), el('button', { type: 'button', class: 'ro-bouton2', onclick: etatVide }, t('zone.recommencer'))));
  }

  etatVide();
  recevoirFichiersExternes(ajouter);
  return { ajouter };
}

// Appli installée (PWA) : fichiers ouverts avec « Ouvrir avec » (file_handlers) ou partagés depuis Android (share_target,
// gardés un instant dans le cache « ramira-partage » par le service worker). Rien ne quitte l'appareil.
export const CACHE_PARTAGE = 'ramira-partage';
async function recevoirFichiersExternes(ajouter) {
  if ('launchQueue' in window) {
    window.launchQueue.setConsumer(async (p) => { if (p.files?.length) ajouter(await Promise.all(p.files.map((h) => h.getFile()))); });
  }
  if (location.hash !== '#partage' || !('caches' in window)) return;
  try {
    const cache = await caches.open(CACHE_PARTAGE);
    const fichiers = [];
    for (const req of await cache.keys()) {
      const r = await cache.match(req);
      const nom = decodeURIComponent(r.headers.get('x-nom') || 'fichier');
      fichiers.push(new File([await r.blob()], nom, { type: r.headers.get('content-type') || '' }));
      await cache.delete(req);
    }
    history.replaceState(null, '', location.pathname);
    if (fichiers.length) ajouter(fichiers);
  } catch { /* pas de fichier partagé */ }
}

export function erreurVisiteur(message, conseil, code = 'lecture') {
  const e = new Error(message);
  e.messageVisiteur = message; e.conseil = conseil; e.code = code;
  return e;
}

/* ------------------------------------------------------------------ Réglages : puces de choix */

export function puces(conteneur, { titre, nom, choix, valeur }) {
  const groupe = el('fieldset', { class: 'ro-puces' }, el('legend', { class: 'ro-etiquette', texte: titre }));
  let courant = valeur;
  const boutons = choix.map((c) => {
    const b = el('button', { type: 'button', class: 'ro-puce', 'aria-pressed': String(c.valeur === courant), 'data-nom': nom },
      el('strong', { texte: c.libelle }), c.aide ? el('span', { texte: c.aide }) : null);
    b.addEventListener('click', () => { courant = c.valeur; boutons.forEach((x, i) => x.setAttribute('aria-pressed', String(choix[i].valeur === courant))); groupe.dispatchEvent(new Event('change')); });
    return b;
  });
  groupe.append(el('div', { class: 'ro-puces-ligne' }, boutons));
  conteneur.append(groupe);
  return { lire: () => courant, groupe };
}

export function champ(conteneur, { libelle, type = 'text', valeur = '', attrs = {} }) {
  const id = 'ro-' + Math.random().toString(36).slice(2, 8);
  const input = el('input', { id, type, value: valeur, class: 'ro-champ', ...attrs });
  conteneur.append(el('div', { class: 'ro-champ-bloc' }, el('label', { for: id, class: 'ro-etiquette', texte: libelle }), input));
  return input;
}

export function caseACocher(conteneur, { libelle, coche = false }) {
  const id = 'ro-' + Math.random().toString(36).slice(2, 8);
  const input = el('input', { id, type: 'checkbox', class: 'ro-case' });
  input.checked = coche;
  conteneur.append(el('div', { class: 'ro-case-bloc' }, input, el('label', { for: id, texte: libelle })));
  return input;
}

export function curseur(conteneur, { libelle, min, max, pas = 1, valeur, format = (v) => v }) {
  const id = 'ro-' + Math.random().toString(36).slice(2, 8);
  const sortie = el('output', { for: id, class: 'ro-sortie', texte: format(valeur) });
  const input = el('input', { id, type: 'range', min, max, step: pas, value: valeur, class: 'ro-curseur' });
  input.addEventListener('input', () => { sortie.textContent = format(Number(input.value)); });
  conteneur.append(el('div', { class: 'ro-champ-bloc' }, el('label', { for: id, class: 'ro-etiquette' }, libelle, ' ', sortie), input));
  return input;
}
