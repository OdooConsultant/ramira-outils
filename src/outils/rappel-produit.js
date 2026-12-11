// Rappels de produits : recherche dans le jeu officiel RappelConso (DGCCRF) par mot, marque, catégorie ou code-barres,
// et derniers rappels publiés. API Opendatasoft de data.economie.gouv.fr, sans clé, Licence Ouverte 2.0.
// Ce qui part, et seulement au clic : les mots ou le code-barres tapés, et la catégorie choisie. Vers l'API de l'État.
// Un code-barres à la clé fausse ne part pas : l'outil le dit tout de suite. Le lot, facultatif, ne part jamais :
// il est comparé sur l'appareil aux lots publiés. Verdicts et mots alignés sur l'appli Rappels produits (11/12/2026).
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, el, vider, puces, mesure } from '../commun/commun.js';
import { monterOutilSaisie, carteResultat } from '../commun/outil-saisie.js';
import { lireJson, blocSource, LICENCE_OUVERTE, dateLisible, ErreurApi } from '../commun/donnees-publiques.js';
import { CATEGORIES, PAR_PAGE, APPLI_RAPPELS, gtinValide, normaliserGtin, nettoyerMots, filtresMots, filtresGtin, filtreCategorie, combiner, urlRappels, lireReponse, verdictCode, procedureTerminee } from '../commun/rappels.js';

const textes = lireTextes();
const t = creerT(textes);
const langue = textes.langue || 'fr';
const CLE = 'rappel-produit';
const { corps, utilise } = monterOutilSaisie(document.querySelector('[data-outil]'), { cle: CLE, t });

const mode = puces(corps, { titre: t('outil.mode'), nom: 'mode', valeur: 'mots', choix: [{ valeur: 'mots', libelle: t('outil.par_mots') }, { valeur: 'code', libelle: t('outil.par_code') }] });
const id = 'ro-rappel';
const champ = el('input', { id, class: 'ro-champ ro-champ-grand', autocomplete: 'off', spellcheck: 'false', maxlength: '80', enterkeyhint: 'search' });
const libelleChamp = el('label', { for: id, class: 'ro-etiquette' });
const idLot = 'ro-rappel-lot';
const lot = el('input', { id: idLot, class: 'ro-champ', autocomplete: 'off', spellcheck: 'false', maxlength: '60', placeholder: t('outil.lot_exemple') });
const blocLot = el('div', { class: 'ro-champ-bloc' }, el('label', { for: idLot, class: 'ro-etiquette', texte: t('outil.label_lot') }), lot,
  el('p', { class: 'ro-aide', texte: t('outil.lot_aide') }));
const idCat = 'ro-rappel-categorie';
const categorie = el('select', { id: idCat, class: 'ro-champ' }, el('option', { value: '' }, t('outil.toutes')),
  CATEGORIES.map((c, i) => el('option', { value: c }, t(`outil.c${i}`))));
const bouton = el('button', { type: 'submit', class: 'ro-bouton' }, t('outil.chercher'));
const derniers = el('button', { type: 'button', class: 'ro-bouton2' }, t('outil.derniers'));
const formulaire = el('form', { class: 'ro-reglages', role: 'search' }, libelleChamp, champ, blocLot,
  el('div', { class: 'ro-champ-bloc' }, el('label', { for: idCat, class: 'ro-etiquette', texte: t('outil.categorie') }), categorie),
  el('div', { class: 'ro-ligne-boutons' }, bouton, derniers), el('p', { class: 'ro-aide', texte: t('outil.envoi') }));
const verif = el('div', { 'aria-live': 'polite' });
const sortie = el('div', { 'aria-live': 'polite', class: 'ro-reglages' });
corps.append(formulaire, verif, sortie,
  blocSource(t, { jeux: [{ nom: 'RappelConso V2 (DGCCRF)', url: 'https://www.data.gouv.fr/datasets/rappelconso-v2-rappels-de-produits' }],
    api: { nom: 'data.economie.gouv.fr', url: 'https://data.economie.gouv.fr/explore/dataset/rappelconso-v2-gtin-espaces/' }, licence: LICENCE_OUVERTE }));

function majMode() {
  const code = mode.lire() === 'code';
  libelleChamp.textContent = t(code ? 'outil.label_code' : 'outil.label_mots');
  champ.placeholder = code ? '3 760 190 831 057' : t('outil.exemple');
  champ.inputMode = code ? 'numeric' : 'text';
  blocLot.hidden = !code;
  vider(verif);
}
mode.groupe.addEventListener('change', () => { majMode(); champ.focus(); });
majMode();

champ.addEventListener('input', () => {
  vider(verif);
  if (mode.lire() !== 'code') return;
  const c = normaliserGtin(champ.value);
  if (!c) return;
  if (!/^\d+$/.test(c)) verif.append(carteResultat('ko', t('outil.code_chiffres')));
  else if (![8, 12, 13, 14].includes(c.length)) { if (c.length > 14) verif.append(carteResultat('ko', t('outil.code_longueur', { n: c.length }))); }
  else verif.append(gtinValide(c) ? carteResultat('ok', t('outil.code_ok')) : carteResultat('ko', t('outil.code_ko'), [t('outil.pas_envoye')]));
});

const phraseDe = (x) => (x ? x[0].toUpperCase() + x.slice(1) : '');
const ligne = (libelle, valeur) => (valeur ? el('p', {}, el('span', { class: 'ro-regle', texte: `${libelle} : ` }), valeur) : null);

function carteRappel(r) {
  const termine = procedureTerminee(r);
  const carte = el('article', { class: 'ro-facture' },
    el('div', { class: 'ro-facture-tete' },
      el('div', {}, el('p', { class: 'ro-facture-type', texte: [r.categorie, r.sousCategorie].filter(Boolean).join(' · ') }),
        el('h2', { class: 'ro-facture-num', texte: r.titre })),
      el('div', { class: 'ro-badges' }, el('span', { class: `ro-badge ${termine ? '' : 'ro-orange'}`, texte: termine ? t('outil.termine', { date: dateLisible(r.finProcedure, langue) }) : t('outil.en_cours') }))),
    el('div', {},
      ligne(t('outil.marque'), r.marque),
      ligne(t('outil.publie'), dateLisible(r.publie, langue)),
      ligne(t('outil.references'), r.references.join(', ')),
      ligne(t('outil.motif'), r.motif),
      ligne(t('outil.risques'), r.risques.join(' ')),
      ligne(t('outil.que_faire'), r.conduites.join('. ') + (r.conduites.length ? '.' : '')),
      ligne(t('outil.zone'), r.zone),
      ligne(t('outil.distributeurs'), r.distributeurs)));
  if (r.identifiants.length) {
    const corpsT = el('tbody');
    for (const i of r.identifiants.slice(0, 40)) {
      corpsT.append(el('tr', {}, el('td', { texte: i.gtin || i.brut || '—' }), el('td', { texte: i.lot || '—' }), el('td', { texte: i.date ? `${i.typeDate ? `${phraseDe(i.typeDate)} : ` : ''}${i.dateFin ? t('outil.du_au', { debut: dateLisible(i.date, langue), fin: dateLisible(i.dateFin, langue) }) : dateLisible(i.date, langue)}` : '—' })));
    }
    carte.append(el('details', { class: 'ro-plus', open: r.identifiants.length <= 4 },
      el('summary', { texte: t('outil.identifiants', { n: r.identifiants.length }) }),
      el('div', { class: 'ro-table-defile' }, el('table', { class: 'ro-table' },
        el('thead', {}, el('tr', {}, el('th', { texte: t('outil.code_barres') }), el('th', { texte: t('outil.lot') }), el('th', { texte: t('outil.date_limite') }))), corpsT))));
  }
  if (r.lien) carte.append(el('div', { class: 'ro-ligne-boutons' }, el('a', { class: 'ro-bouton2 petit', href: r.lien, target: '_blank', rel: 'noopener' }, t('outil.voir_fiche', { fiche: r.fiche }))));
  return carte;
}

// Essaie chaque filtre jusqu'à une réponse ; un filtre refusé (erreur 400) passe au suivant, comme dans l'appli.
async function premierQuiMarche(filtres, cat, decalage, signal, limite = PAR_PAGE) {
  let derniere;
  for (const f of filtres) {
    try { return await lireJson(urlRappels({ where: combiner(f, filtreCategorie(cat)), decalage, limite }), { signal }); } catch (e) {
      if (e.statut !== 400) throw e;
      derniere = e;
    }
  }
  throw derniere ?? new ErreurApi('reponse');
}

let enCours = null;
let suite = null; // { filtres, cat, decalage, code } pour « Voir plus »
async function chercher(demande) {
  enCours?.abort();
  enCours = new AbortController();
  if (!demande.decalage) vider(sortie);
  sortie.querySelector('.ro-plus-resultats')?.remove();
  const attente = el('p', { class: 'ro-aide', texte: t('outil.recherche_en_cours') });
  sortie.append(attente);
  bouton.disabled = true; derniers.disabled = true;
  utilise();
  try {
    const json = await premierQuiMarche(demande.filtres, demande.cat, demande.decalage, enCours.signal, demande.code ? 50 : PAR_PAGE);
    const r = lireReponse(json);
    attente.remove();
    // Toute réponse est datée : c'est l'état de RappelConso au moment de l'appel, pas une garantie pour la suite.
    const date = t('outil.reponse_du', { date: dateLisible(new Date().toISOString(), langue) });
    let rappels = r.rappels;
    if (demande.code) {
      // Un code-barres : la réponse est refiltrée ici (fiches qui citent vraiment ce code), puis le lot décide.
      const v = verdictCode(r.rappels, demande.code, demande.lot);
      rappels = v.rappels;
      const lotTexte = demande.lot ? ` ${t('outil.lot_tape', { lot: demande.lot })}` : '';
      if (v.verdict === 'aucun_rappel') {
        sortie.append(carteResultat('ok', t('outil.aucun_code', { date: dateLisible(new Date().toISOString(), langue) }), [t('outil.aucun_code_limite')]));
        mesure('outil_resultat', { outil: CLE, verdict: 'aucun_rappel' });
        afficherAppli();
        return;
      }
      if (v.verdict === 'lot_rappele') {
        sortie.append(carteResultat('ko', t(v.tousLesLots ? 'outil.tous_lots_rappeles' : 'outil.lot_rappele'), [date + lotTexte, t('outil.lot_rappele_conseil')]));
      } else {
        sortie.append(carteResultat('info', t('outil.lot_a_verifier', { n: rappels.length }), [date + lotTexte, t(v.lotTape ? 'outil.lot_different' : 'outil.lot_manquant')]));
      }
      mesure('outil_resultat', { outil: CLE, verdict: v.verdict });
    } else if (!demande.decalage) {
      if (!rappels.length) {
        sortie.append(carteResultat('info', t('outil.aucun_mot'), [date, t('outil.aucun_mot_conseil')]));
        return;
      }
      sortie.append(el('p', { class: 'ro-etiquette', texte: t(demande.recents ? 'outil.recents' : 'outil.total', { n: r.total }) }), el('p', { class: 'ro-aide', texte: date }));
    }
    rappels.forEach((x) => sortie.append(carteRappel(x)));
    const prochain = (demande.decalage || 0) + PAR_PAGE;
    if (!demande.code && prochain < Math.min(r.total, 200)) {
      suite = { ...demande, decalage: prochain };
      sortie.append(el('div', { class: 'ro-ligne-boutons ro-plus-resultats' }, el('button', { type: 'button', class: 'ro-bouton2', onclick: () => chercher(suite) }, t('outil.voir_plus'))));
    }
  } catch (err) {
    attente.remove();
    if (err.code === 'annule') return;
    mesure('outil_erreur', { outil: CLE, code: `api_${err.code || 'reseau'}` });
    // Jamais « aucun rappel » sans réponse de la source : rien n'est conclu.
    sortie.append(carteResultat('ko', t(err.code === 'trop' ? 'outil.erreur_trop' : 'outil.erreur_api'), [t('outil.rien_conclu'), t('outil.erreur_conseil')]));
  } finally {
    bouton.disabled = false; derniers.disabled = false;
  }
}

formulaire.addEventListener('submit', (e) => {
  e.preventDefault();
  vider(sortie);
  const cat = categorie.value;
  if (mode.lire() === 'code') {
    const c = normaliserGtin(champ.value);
    if (!gtinValide(c)) { if (!verif.firstChild) sortie.append(carteResultat('ko', t('outil.code_ko'), [t('outil.pas_envoye')])); champ.focus(); return; }
    chercher({ filtres: filtresGtin(c), cat, code: c, lot: lot.value.trim().slice(0, 60) });
    return;
  }
  const m = nettoyerMots(champ.value);
  if (m.replace(/[^\p{L}\p{N}]/gu, '').length < 3) {
    if (cat) { chercher({ filtres: [''], cat, recents: true }); return; }
    sortie.append(carteResultat('info', t('outil.trop_court'))); champ.focus(); return;
  }
  chercher({ filtres: filtresMots(m), cat });
});
derniers.addEventListener('click', () => chercher({ filtres: [''], cat: categorie.value, recents: true }));

// Encadré vers l'appli Rappels produits : seulement quand ses liens de store existent (rien avant sa publication).
const boiteAppli = el('div');
corps.append(boiteAppli);
function afficherAppli() {
  if (boiteAppli.firstChild || !(APPLI_RAPPELS.android || APPLI_RAPPELS.ios)) return;
  const liensStores = el('div', { class: 'ro-ligne-boutons' });
  if (APPLI_RAPPELS.android) liensStores.append(el('a', { class: 'ro-bouton2 petit', href: APPLI_RAPPELS.android, target: '_blank', rel: 'noopener' }, 'Google Play'));
  if (APPLI_RAPPELS.ios) liensStores.append(el('a', { class: 'ro-bouton2 petit', href: APPLI_RAPPELS.ios, target: '_blank', rel: 'noopener' }, 'App Store'));
  boiteAppli.append(el('div', { class: 'ro-reglages' }, el('p', { class: 'ro-etiquette', texte: t('outil.appli_titre') }),
    el('p', { class: 'ro-aide', texte: t('outil.appli_texte') }), liensStores));
}
afficherAppli();
