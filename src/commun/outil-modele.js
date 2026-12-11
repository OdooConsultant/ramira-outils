// Écran commun des modèles de documents : on remplit à gauche, l'aperçu A4 se met à jour à droite,
// puis on télécharge en PDF ou en Word. Tout est fait dans le navigateur : rien n'est envoyé, rien n'est gardé.
// Les libellés de cet écran sont ici (les modèles n'existent qu'en français, règle du porteur du 11/12/2026).
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { el, vider, mesure, telecharger, icone } from './commun.js';
import { tousLesChamps, valeursInitiales, champVisible, manquants, rendre, texteBrut, nomDeFichier, aRelire, dateLongue, montantEnLettres, centimes } from './modeles.js';
import { documentWord } from './docx.js';

const L = {
  etape: 'Étape {n}',
  facultatif: 'facultatif',
  apercu: 'Aperçu du document',
  pdf: 'Télécharger en PDF',
  word: 'Télécharger en Word',
  copier: 'Copier le texte',
  copie: 'Texte copié',
  manque: 'À compléter : {liste}. Sinon, des pointillés seront imprimés à la place.',
  complet: 'Le document est complet. Relisez-le, puis téléchargez-le.',
  avertissement: 'Modèle donné à titre indicatif. Il n’engage pas Ramira et ne remplace pas un conseil juridique. Vérifiez qu’il correspond à votre situation.',
  a_savoir: 'À savoir',
  lire: 'Lire la règle officielle',
  source_dila: 'Source : service-public.gouv.fr (Direction de l’information légale et administrative), Licence Ouverte 2.0. Texte adapté par Ramira.',
  source_cdtn: 'Source : code.travail.gouv.fr (ministère du Travail), Licence Ouverte 2.0. Texte adapté par Ramira.',
  source_ramira: 'Texte écrit par Ramira à partir des règles officielles citées ci-dessus.',
  voir_source: 'Voir le modèle d’origine',
  relu: 'Modèle relu le {date}.',
  a_relire: 'Ce modèle n’a pas été relu depuis plus d’un an : vérifiez les règles sur le lien officiel avant de l’utiliser.',
  rien_envoye: 'Rien n’est envoyé : le document est fabriqué dans votre navigateur. Fermez la page et tout est effacé.',
  en_lettres: 'En lettres : {texte}',
  creation: 'Création du PDF…',
  erreur: 'Le fichier n’a pas pu être créé. Réessayez, ou utilisez « Copier le texte ».',
};
const tr = (cle, v = {}) => L[cle].replace(/\{(\w+)\}/g, (m, k) => (v[k] !== undefined ? String(v[k]) : m));

let n = 0;
const nouvelId = () => `ro-m${++n}`;

export function monterModele(modele, racine = document.querySelector('[data-outil]')) {
  vider(racine);
  racine.classList.add('ro-outil');
  mesure('outil_vu', { outil: modele.slug, langue: 'fr' });
  let utilise = false;
  const valeurs = valeursInitiales(modele);
  const blocsChamps = new Map();

  /* ---------------- Formulaire (à gauche) */
  const formulaire = el('form', { class: 'ro-modele-form', novalidate: true, onsubmit: (e) => e.preventDefault() });
  if (modele.regles?.length) {
    formulaire.append(el('div', { class: 'ro-modele-regles' },
      el('p', { class: 'ro-etiquette', texte: L.a_savoir }),
      el('ul', {}, modele.regles.map((r) => el('li', {}, el('span', { texte: `${r.texte} ` }), el('a', { href: r.lien, target: '_blank', rel: 'noopener', texte: r.libelle || L.lire }))))));
  }
  modele.etapes.forEach((etape, i) => {
    const fs = el('fieldset', { class: 'ro-modele-etape' }, el('legend', {}, el('span', { class: 'ro-modele-num', 'aria-hidden': 'true', texte: String(i + 1) }), etape.titre));
    for (const c of etape.champs) {
      const bloc = champSaisie(c);
      blocsChamps.set(c.id, bloc);
      fs.append(bloc);
    }
    formulaire.append(fs);
  });

  function champSaisie(c) {
    const id = nouvelId();
    const aideId = `${id}-aide`;
    const etiquette = el('label', { for: id, class: 'ro-modele-label' }, c.libelle, c.facultatif ? el('span', { class: 'ro-modele-facultatif', texte: ` (${L.facultatif})` }) : null);
    const aide = el('p', { class: 'ro-aide', id: aideId, texte: c.aide || '' });
    let saisie;
    const commun = { id, 'aria-describedby': aideId, class: 'ro-champ', name: c.id };
    if (c.type === 'choix' && c.options.length <= 4) {
      // Boutons radio en ligne : un clic, pas de liste déroulante.
      saisie = el('div', { class: 'ro-modele-choix', role: 'radiogroup', 'aria-labelledby': `${id}-l`, 'aria-describedby': aideId },
        c.options.map(([v, lib]) => {
          const r = el('input', { type: 'radio', name: `${id}-r`, value: v, class: 'ro-modele-radio' });
          r.checked = String(valeurs[c.id]) === String(v);
          r.addEventListener('change', () => { if (r.checked) changer(c.id, v); });
          return el('label', { class: 'ro-modele-option' }, r, el('span', { texte: lib }));
        }));
      return el('div', { class: 'ro-modele-champ', 'data-champ': c.id },
        el('p', { class: 'ro-modele-label', id: `${id}-l` }, c.libelle, c.facultatif ? el('span', { class: 'ro-modele-facultatif', texte: ` (${L.facultatif})` }) : null), saisie, aide);
    }
    if (c.type === 'choix') {
      saisie = el('select', commun, c.facultatif ? el('option', { value: '', texte: '—' }) : null, c.options.map(([v, lib]) => el('option', { value: v, texte: lib })));
      saisie.value = valeurs[c.id];
    } else if (c.type === 'zone') {
      saisie = el('textarea', { ...commun, rows: '4', placeholder: c.exemple || '' });
      saisie.value = valeurs[c.id];
    } else {
      const type = c.type === 'date' ? 'date' : c.type === 'email' ? 'email' : c.type === 'tel' ? 'tel' : 'text';
      saisie = el('input', { ...commun, type, placeholder: c.exemple || '', inputmode: c.type === 'montant' ? 'decimal' : c.type === 'nombre' ? 'numeric' : null, autocomplete: 'off' });
      saisie.value = valeurs[c.id];
    }
    saisie.addEventListener('input', () => changer(c.id, saisie.value));
    saisie.addEventListener('change', () => changer(c.id, saisie.value));
    const bloc = el('div', { class: 'ro-modele-champ', 'data-champ': c.id }, etiquette, saisie, aide);
    if (c.type === 'montant') {
      const lettres = el('p', { class: 'ro-aide ro-modele-lettres', 'aria-live': 'polite' });
      bloc.append(lettres);
      bloc.majLettres = () => { lettres.textContent = centimes(valeurs[c.id]) != null ? tr('en_lettres', { texte: montantEnLettres(valeurs[c.id]) }) : ''; };
    }
    return bloc;
  }

  /* ---------------- Aperçu et boutons (à droite) */
  const feuille = el('div', { class: 'ro-feuille', role: 'document', 'aria-label': L.apercu });
  const etat = el('p', { class: 'ro-modele-etat', role: 'status' });
  const avertissement = el('div', { class: 'ro-modele-avertissement', role: 'note' }, icone('alerte', 20), el('p', { texte: L.avertissement }));
  const erreur = el('p', { class: 'ro-erreur-locale', role: 'alert' });
  const boutonPdf = el('button', { type: 'button', class: 'ro-bouton ro-modele-gros', onclick: () => telechargerPdf() }, icone('telecharger', 22), L.pdf);
  const boutonWord = el('button', { type: 'button', class: 'ro-bouton2 ro-modele-gros', onclick: () => telechargerWord() }, icone('fichier', 22), L.word);
  const boutonCopier = el('button', { type: 'button', class: 'ro-lien', onclick: () => copier() }, L.copier);
  const source = modele.source || {};
  const piedSource = el('div', { class: 'ro-modele-source' },
    el('p', {}, L[`source_${source.type}`] || '', ' ', source.url ? el('a', { href: source.url, target: '_blank', rel: 'noopener', texte: L.voir_source }) : null),
    el('p', { texte: aRelire(modele.relu) ? L.a_relire : tr('relu', { date: dateLongue(modele.relu) }) }),
    el('p', { texte: L.rien_envoye }));
  const droite = el('div', { class: 'ro-modele-droite' },
    el('p', { class: 'ro-etiquette', texte: L.apercu }), feuille, etat, avertissement,
    el('div', { class: 'ro-modele-boutons' }, boutonPdf, boutonWord), boutonCopier, erreur, piedSource);

  racine.append(el('div', { class: 'ro-modele' }, formulaire, droite));

  function changer(id, v) {
    valeurs[id] = v;
    if (!utilise) { utilise = true; mesure('outil_lance', { outil: modele.slug }); }
    maj();
  }

  function maj() {
    for (const c of tousLesChamps(modele)) {
      const b = blocsChamps.get(c.id);
      b.hidden = !champVisible(c, valeurs);
      b.majLettres?.();
    }
    const blocs = rendre(modele, valeurs);
    vider(feuille);
    for (const b of blocs) {
      const d = el('div', { class: `ro-bloc ro-bloc-${b.zone}` });
      b.lignes.forEach((l, i) => {
        const ligne = el('span', { class: 'ro-bloc-ligne' });
        if (b.zone === 'objet' && i === 0) ligne.append(el('strong', { texte: 'Objet : ' }));
        for (const x of l) ligne.append(x.manque ? el('mark', { class: 'ro-manque', texte: `[${x.manque}]` }) : x.t);
        d.append(ligne);
      });
      feuille.append(d);
    }
    const m = manquants(modele, valeurs);
    etat.className = `ro-modele-etat ${m.length ? 'ro-modele-etat-manque' : 'ro-modele-etat-ok'}`;
    // Manques rangés par étape (deux étapes ont souvent un « Nom » ou une « Adresse »).
    const parEtape = modele.etapes.map((e, i) => ({ i, noms: e.champs.filter((c) => m.includes(c)).map((c) => c.libelle) })).filter((x) => x.noms.length);
    etat.textContent = m.length ? tr('manque', { liste: parEtape.map((x) => `${tr('etape', { n: x.i + 1 })} (${x.noms.join(', ')})`).join(' ; ') }) : L.complet;
    return blocs;
  }

  async function telechargerPdf() {
    erreur.textContent = '';
    boutonPdf.disabled = true;
    try {
      const [{ documentPdf }, lib] = await Promise.all([import('./pdf-lettre.js'), import('pdf-lib')]);
      const octets = await documentPdf(rendre(modele, valeurs), lib, { titre: modele.titre });
      telecharger(new Blob([octets], { type: 'application/pdf' }), nomDeFichier(modele, 'pdf'));
      mesure('outil_telecharge', { outil: modele.slug, format: 'pdf' });
    } catch (e) { console.error(e); erreur.textContent = L.erreur; } finally { boutonPdf.disabled = false; }
  }

  function telechargerWord() {
    erreur.textContent = '';
    try {
      const octets = documentWord(rendre(modele, valeurs), { titre: modele.titre });
      telecharger(new Blob([octets], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }), nomDeFichier(modele, 'docx'));
      mesure('outil_telecharge', { outil: modele.slug, format: 'docx' });
    } catch (e) { console.error(e); erreur.textContent = L.erreur; }
  }

  async function copier() {
    try {
      await navigator.clipboard.writeText(texteBrut(rendre(modele, valeurs)));
      boutonCopier.textContent = L.copie;
      setTimeout(() => { boutonCopier.textContent = L.copier; }, 1500);
    } catch { /* presse-papiers refusé */ }
  }

  maj();
  return { valeurs, maj };
}
