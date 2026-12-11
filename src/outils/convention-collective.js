// « Ma convention collective en clair » (vague 1, 11/12/2026, maquette validée par le porteur) : la situation, 2 ou 3
// questions, puis une réponse visuelle (gros chiffre, frise, badge vert quand la convention donne plus que la loi,
// exemple, lecture à voix haute, lettre prête, lien officiel). Français seulement.
// Données : règles des simulateurs du Code du travail numérique (@socialgouv/modeles-social, Apache-2.0) et réponses
// du ministère du Travail (code.travail.gouv.fr, Licence Ouverte 2.0), préparées à la construction (scripts/conventions).
// Ce qui part sur Internet : seulement le nom ou le SIRET tapé, vers l'API Recherche d'entreprises de l'État, au clic.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, el, vider, mesure } from '../commun/commun.js';
import { encadreSimulation } from '../commun/simulation.js';
import { lireJson } from '../commun/donnees-publiques.js';
import { analyserSaisie, urlRecherche } from '../commun/entreprise.js';
import { imprimer, echapHtml } from '../commun/impression.js';
import {
  article, SMIC, IJSS, date, iso, dateLongue, plusMois, finDuree, texteDuree, anciennete, texteAnciennete,
  preavisLicenciementLegal, congesAcquis, indemniteConges, prorata, heuresSup, indemniteJournaliere, maintienLegal,
  ESSAI_LEGAL, delaiPrevenance, calendrierRupture, suivre, conventionPlus, lettreDemission, lettreDemandeRupture, lettreFinEssai, plusJours,
} from '../commun/convention.js';

const CONSEIL = 'avocat, inspection du travail, URSSAF';
const textes = lireTextes();
const liens = textes.liens || {};
const racine = document.querySelector('[data-outil="convention-collective"]') || document.querySelector('[data-outil]');
const BASE = racine.dataset.base || '/outils/js/conventions/';

// Les 10 conventions de la vague 1 (nom court, slug de page). Les données complètes se chargent à la demande.
const listePage = document.getElementById('conventions-liste')?.textContent;
const CONVENTIONS = listePage ? JSON.parse(listePage) : await fetch(`${BASE}liste.json`).then((r) => r.json()).catch(() => []);
const embarquee = document.getElementById('convention-donnees');

export const SITUATIONS = [
  { cle: 'demission', ico: '🚪', nom: 'Je démissionne' },
  { cle: 'rupture', ico: '🤝', nom: 'Rupture conventionnelle' },
  { cle: 'licenciement', ico: '📩', nom: 'On veut me licencier' },
  { cle: 'anciennete', ico: '📅', nom: 'Mon ancienneté' },
  { cle: 'conges', ico: '🏖️', nom: 'Mes congés' },
  { cle: 'prorata', ico: '🧮', nom: 'Salaire d’un mois incomplet' },
  { cle: 'heures-sup', ico: '⏰', nom: 'Mes heures sup' },
  { cle: 'salaire-minimum', ico: '💶', nom: 'Mon salaire minimum' },
  { cle: 'maladie', ico: '🤒', nom: 'Je suis en arrêt maladie' },
  { cle: 'essai', ico: '🧪', nom: 'Ma période d’essai' },
  { cle: 'retrait', ico: '⚠️', nom: 'Droit de retrait' },
  { cle: 'micro', ico: '🧾', nom: 'Je suis micro-entrepreneur' },
];

const etat = {
  situation: SITUATIONS.some((s) => s.cle === racine.dataset.situation) ? racine.dataset.situation : 'demission',
  idcc: racine.dataset.idcc || '',
  convention: null, // données chargées
  entreprise: null, // { nom, ville }
};
const pageIdcc = racine.dataset.idcc || '';
const cache = new Map();
const euros = (v) => Number(v).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
const aujourdhui = () => new Date().toISOString().slice(0, 10);
const lien = (href, texte) => el('a', { href, rel: 'noopener', target: '_blank', texte });
// Element.append(null) écrirait « null » : on retire les blocs absents.
const ajoute = (zone, ...x) => zone.append(...x.flat().filter(Boolean));
// « Convention 66 » : pas de « la convention Convention 66 ».
const sansConvention = (n) => String(n).replace(/^Convention /, '');
const mot = (texte, explication) => el('span', { class: 'cc-mot', title: explication, tabindex: '0', texte });

async function chargerConvention(idcc) {
  if (!idcc) return null;
  if (cache.has(idcc)) return cache.get(idcc);
  let d = null;
  if (embarquee && embarquee.dataset.idcc === idcc) d = JSON.parse(embarquee.textContent);
  else { try { const r = await fetch(`${BASE}${idcc}.json`); if (r.ok) d = await r.json(); } catch { d = null; } }
  cache.set(idcc, d);
  return d;
}

/* ------------------------------------------------------------------ Montage */

vider(racine);
racine.classList.add('ro-outil', 'cc');
mesure('outil_vu', { outil: 'convention-collective', langue: 'fr' });
let compte = false;
const utilise = () => { if (!compte) { compte = true; mesure('outil_lance', { outil: 'convention-collective', situation: etat.situation }); } };

const etapes = el('div', { class: 'cc-etapes', 'aria-hidden': 'true' }, el('span'), el('span'), el('span'));
const blocSituations = el('section', { class: 'cc-carte' }, el('h2', { texte: '1. Que se passe-t-il pour vous ?' }));
const grille = el('div', { class: 'cc-grille', role: 'group', 'aria-label': 'Votre situation' });
for (const s of SITUATIONS) {
  const b = el('button', { type: 'button', class: 'cc-situation', 'data-cle': s.cle, 'aria-pressed': String(s.cle === etat.situation) }, el('span', { class: 'cc-ico', 'aria-hidden': 'true', texte: s.ico }), s.nom);
  b.addEventListener('click', () => { etat.situation = s.cle; grille.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.cle === s.cle))); dessiner(); });
  grille.append(b);
}
blocSituations.append(grille);

// 2. L'entreprise : nom ou SIRET (API de l'État), ou choix direct de la convention.
const blocEntreprise = el('section', { class: 'cc-carte' }, el('h2', { texte: '2. Votre entreprise' }));
const champEntreprise = el('input', { id: 'cc-entreprise', class: 'ro-champ', autocomplete: 'off', placeholder: 'Nom de l’entreprise ou numéro SIRET', maxlength: '120', enterkeyhint: 'search' });
const boutonChercher = el('button', { type: 'submit', class: 'ro-bouton2' }, 'Trouver ma convention');
const formEntreprise = el('form', { class: 'cc-recherche', role: 'search' }, el('label', { for: 'cc-entreprise', class: 'ro-etiquette', texte: 'Nom ou SIRET de votre employeur' }), el('div', { class: 'cc-ligne' }, champEntreprise, boutonChercher));
const choixConvention = el('select', { id: 'cc-choix', class: 'ro-champ' },
  el('option', { value: '', texte: 'Je ne sais pas, ou une autre convention : la loi seule' }),
  ...CONVENTIONS.map((c) => el('option', { value: c.idcc, texte: `${c.nom} (IDCC ${c.idcc})` })));
choixConvention.value = etat.idcc;
const resultatsEntreprise = el('div', { 'aria-live': 'polite' });
const carteConvention = el('div', { 'aria-live': 'polite' });
blocEntreprise.append(formEntreprise, el('p', { class: 'ro-aide', texte: 'Seul ce que vous tapez part, au clic, vers l’API Recherche d’entreprises de l’État (base Sirene). Rien d’autre ne quitte votre appareil.' }), resultatsEntreprise,
  el('div', { class: 'ro-champ-bloc' }, el('label', { for: 'cc-choix', class: 'ro-etiquette', texte: 'Ou choisissez la convention' }), choixConvention), carteConvention);

const blocQuestions = el('section', { class: 'cc-carte' }, el('h2', { texte: '3. Quelques questions' }));
const zoneQuestions = el('div', { class: 'cc-questions' });
blocQuestions.append(zoneQuestions);
const zoneResultat = el('div', { class: 'cc-resultat-zone', 'aria-live': 'polite' });
racine.append(etapes, blocSituations, blocEntreprise, blocQuestions, zoneResultat);

choixConvention.addEventListener('change', async () => { etat.idcc = choixConvention.value; await majConvention(); dessiner(); });
formEntreprise.addEventListener('submit', async (e) => {
  e.preventDefault();
  vider(resultatsEntreprise);
  const a = analyserSaisie(champEntreprise.value);
  if (!a || a.type === 'court' || a.type === 'longueur') { resultatsEntreprise.append(el('p', { class: 'ro-aide', texte: 'Tapez au moins 3 lettres, un SIREN (9 chiffres) ou un SIRET (14 chiffres).' })); return; }
  if ((a.type === 'siret' || a.type === 'siren') && !a.cleOk) { resultatsEntreprise.append(el('p', { class: 'ro-aide', texte: 'Ce numéro n’est pas valide (clé de contrôle). Il n’a pas été envoyé.' })); return; }
  boutonChercher.disabled = true;
  try {
    const json = await lireJson(urlRecherche({ q: a.valeur, actives: true }));
    afficherEntreprises(Array.isArray(json?.results) ? json.results.slice(0, 5) : [], a.type === 'siret' ? a.valeur : '');
  } catch {
    resultatsEntreprise.append(el('p', { class: 'ro-aide', texte: 'L’API de l’État ne répond pas. Choisissez la convention dans la liste ci-dessous.' }));
  } finally { boutonChercher.disabled = false; }
});

// Conventions d'une entreprise : liste_idcc de l'établissement cherché, sinon du siège, sinon de l'entreprise.
export function conventionsDe(r, siret = '') {
  const etab = [r.siege, ...(r.matching_etablissements || [])].find((e) => e?.siret === siret) || r.siege;
  const l = etab?.liste_idcc?.length ? etab.liste_idcc : r.complements?.liste_idcc || [];
  return [...new Set(l.map((x) => String(Number(x))).filter((x) => x && x !== 'NaN' && x !== '9999'))];
}

function afficherEntreprises(liste, siret) {
  vider(resultatsEntreprise);
  if (!liste.length) { resultatsEntreprise.append(el('p', { class: 'ro-aide', texte: 'Aucune entreprise trouvée. Vérifiez le nom, ou choisissez la convention dans la liste.' })); return; }
  const ul = el('ul', { class: 'cc-entreprises' });
  for (const r of liste) {
    const idccs = conventionsDe(r, siret);
    const connues = idccs.filter((i) => CONVENTIONS.some((c) => c.idcc === i));
    const ville = r.siege?.libelle_commune || '';
    const b = el('button', { type: 'button', class: 'cc-entreprise' }, el('span', { class: 'cc-ico', 'aria-hidden': 'true', texte: '🏢' }),
      el('span', {}, el('strong', { texte: r.nom_complet || r.nom_raison_sociale || '' }), ville ? ` · ${ville}` : '', el('br'),
        el('small', { texte: idccs.length ? `Convention déclarée : IDCC ${idccs.join(', ')}` : 'Aucune convention déclarée par l’employeur' })));
    b.addEventListener('click', async () => {
      utilise();
      etat.entreprise = { nom: r.nom_complet || '', ville, idccs };
      etat.idcc = connues[0] || '';
      choixConvention.value = etat.idcc;
      vider(resultatsEntreprise);
      await majConvention();
      dessiner();
    });
    ul.append(el('li', {}, b));
  }
  resultatsEntreprise.append(ul);
}

async function majConvention() {
  vider(carteConvention);
  etat.convention = await chargerConvention(etat.idcc);
  const c = etat.convention;
  const e = etat.entreprise;
  if (c) {
    carteConvention.append(el('div', { class: 'cc-entreprise-carte' }, el('span', { class: 'cc-ico', 'aria-hidden': 'true', texte: '🏢' }),
      el('div', {}, e ? el('strong', { texte: `${e.nom}${e.ville ? ` · ${e.ville}` : ''}` }) : null, e ? el('br') : null,
        el('small', {}, 'Convention : ', el('b', { texte: c.nom }), ` (${c.secteur}) · n° ${c.idcc} · `, lien(c.texteOfficiel, 'texte officiel')))));
  } else if (e?.idccs?.length) {
    carteConvention.append(el('p', { class: 'ro-aide' }, `Convention déclarée : IDCC ${e.idccs.join(', ')}. Elle n’est pas encore détaillée ici : les réponses ci-dessous suivent la loi. `,
      lien(`https://code.travail.gouv.fr/convention-collective/${e.idccs[0]}`, 'Voir cette convention sur le Code du travail numérique')));
  } else {
    carteConvention.append(el('p', { class: 'ro-aide', texte: 'Sans convention choisie, les réponses suivent la loi (Code du travail). Votre convention peut donner plus.' }));
  }
}

/* ------------------------------------------------------------------ Briques d'affichage */

function boutons(titre, choix, valeur, quandChoix) {
  const g = el('fieldset', { class: 'cc-choix' }, el('legend', { class: 'cc-q', texte: titre }));
  const l = el('div', { class: 'cc-choix-ligne' });
  choix.forEach((c, i) => {
    const b = el('button', { type: 'button', 'aria-pressed': String(i === valeur) }, c);
    b.addEventListener('click', () => { l.querySelectorAll('button').forEach((x, j) => x.setAttribute('aria-pressed', String(j === i))); quandChoix(i); });
    l.append(b);
  });
  g.append(l);
  return g;
}
function champ(libelle, attrs = {}, valeur = '') {
  const id = `cc-${Math.random().toString(36).slice(2, 8)}`;
  const i = el('input', { id, class: 'ro-champ', ...attrs });
  i.value = valeur;
  return { bloc: el('div', { class: 'ro-champ-bloc' }, el('label', { for: id, class: 'cc-q', texte: libelle }), i), input: i };
}
const nombre = (i) => { const v = String(i.value).replace(/[\s  €]/g, '').replace(',', '.'); return v && /^\d+(\.\d+)?$/.test(v) ? Number(v) : null; };

function grosResultat({ sous, chiffre, legende, badge, badgeNeutre }) {
  return el('div', { class: 'cc-resultat' },
    sous ? el('div', { class: 'cc-sous' }, ...[].concat(sous)) : null,
    el('div', { class: 'cc-gros', texte: chiffre }),
    legende ? el('div', { class: 'cc-sous', texte: legende }) : null,
    badge ? el('div', { class: 'cc-badge' }, '✅ ', badge) : null,
    badgeNeutre ? el('div', { class: 'cc-badge cc-badge-neutre', texte: badgeNeutre }) : null);
}
function frise(points) {
  const f = el('div', { class: 'cc-frise' });
  points.forEach((p, i) => {
    if (i > 0) f.append(el('div', { class: 'cc-trait' }, p.trait ? el('span', { texte: p.trait }) : null));
    f.append(el('div', { class: `cc-point${i === points.length - 1 ? ' cc-fin' : ''}` }, el('div', { class: 'cc-rond' }), el('b', { texte: p.date }), el('small', { texte: p.texte })));
  });
  return f;
}
const infos = (liste) => el('div', { class: 'cc-infos' }, liste.map(([ico, texte]) => el('div', { class: 'cc-info' }, el('span', { class: 'cc-ico', 'aria-hidden': 'true', texte: ico }), el('div', {}, texte))));
const exemple = (...contenu) => el('div', { class: 'cc-exemple' }, ...contenu);
function sources(refs) {
  if (!refs?.length) return null;
  return el('div', { class: 'cc-sources' }, el('p', { class: 'ro-etiquette', texte: 'Textes officiels' }),
    el('ul', {}, refs.map((r) => el('li', {}, lien(r.url, r.titre)))));
}
const loi = (id, texte) => ({ titre: texte || `Article ${id.toUpperCase().replace(/^([LRD])/, '$1. ')} du Code du travail`, url: article(id) });

// Lecture à voix haute, lettre prête, lien officiel (maquette).
function actions({ lecture, lettre, nomLettre, officiel, modele }) {
  const zone = el('div', { class: 'cc-lettre', hidden: true });
  const l = el('div', { class: 'cc-actions' });
  if (lettre) {
    const b = el('button', { type: 'button', class: 'ro-bouton' }, `✉️ ${nomLettre}`);
    b.addEventListener('click', () => {
      utilise();
      vider(zone);
      const texte = lettre();
      const pre = el('pre', { class: 'cc-lettre-texte', texte });
      const copier = el('button', { type: 'button', class: 'ro-bouton2 petit' }, 'Copier la lettre');
      copier.addEventListener('click', async () => { try { await navigator.clipboard.writeText(texte); copier.textContent = 'Copiée'; setTimeout(() => { copier.textContent = 'Copier la lettre'; }, 1500); } catch { /* refusé */ } });
      const imp = el('button', { type: 'button', class: 'ro-bouton2 petit' }, 'Imprimer');
      imp.addEventListener('click', () => imprimer(`<pre style="font:15px/1.6 Georgia,serif;white-space:pre-wrap">${echapHtml(texte)}</pre>`, { titre: nomLettre }));
      zone.append(el('p', { class: 'ro-aide', texte: 'Complétez les passages entre crochets. La lettre ne contient aucune mention de Ramira.' }), pre, el('div', { class: 'ro-ligne-boutons' }, copier, imp));
      if (modele && liens[modele]) zone.append(el('p', { class: 'ro-aide' }, 'Besoin d’un modèle complet en PDF ou Word ? ', el('a', { href: liens[modele], texte: 'Ouvrir le modèle de lettre' })));
      zone.hidden = false;
      zone.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
    l.append(b);
  }
  if (lecture && 'speechSynthesis' in window) {
    const b = el('button', { type: 'button', class: 'ro-bouton2' }, '🔊 Lire à voix haute');
    b.addEventListener('click', () => { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(lecture()); u.lang = 'fr-FR'; speechSynthesis.speak(u); });
    l.append(b);
  }
  if (officiel) l.append(el('a', { class: 'ro-bouton2', href: officiel.url, rel: 'noopener', target: '_blank' }, `📘 ${officiel.texte}`));
  return el('section', { class: 'cc-carte cc-centre' }, l, zone);
}

// Réponse du ministère du Travail pour la convention choisie (si elle n'est pas déjà dans la page).
function reponseMinistere(cle) {
  const c = etat.convention;
  const r = c?.cdtn?.[cle];
  if (!r || (c.idcc === pageIdcc && document.querySelector(`[data-cdtn="${cle}"]`))) return null;
  const corps = el('div', { class: 'cc-officiel' });
  corps.innerHTML = r.html; // HTML nettoyé à la construction (scripts/conventions/nettoyer-html.mjs)
  const msg = el('div', { class: 'cc-note' });
  msg.innerHTML = r.message || '';
  return el('details', { class: 'cc-carte cc-details' }, el('summary', {}, `Ce que prévoit la convention ${sansConvention(c.nom)} (réponse du ministère du Travail)`),
    r.message ? msg : null, corps, sources(r.references.filter((x) => /legifrance/.test(x.url))),
    el('p', { class: 'ro-aide' }, 'Source : ', lien(r.url, 'Code du travail numérique'), `, ministère du Travail, mis à jour le ${r.maj}. Licence Ouverte 2.0.`));
}

/* ------------------------------------------------------------------ Situations */

let reponsesArbre = [];
function questionsArbre(arbre, apres) {
  const zone = el('div');
  const tracer = () => {
    vider(zone);
    let n = arbre;
    for (let k = 0; n?.choix; k++) {
      const noeud = n;
      zone.append(boutons(noeud.question, noeud.choix.map((c) => c.libelle), reponsesArbre[k], (i) => { reponsesArbre = [...reponsesArbre.slice(0, k), i]; tracer(); apres(); }));
      if (reponsesArbre[k] == null) break;
      n = noeud.choix[reponsesArbre[k]]?.suite;
    }
  };
  tracer();
  return zone;
}

function situationDemission(q, r) {
  const c = etat.convention;
  const dateLettre = champ('Quand donnez-vous votre lettre ?', { type: 'date' }, aujourdhui());
  const arbre = c?.preavisDemission;
  const dessinerResultat = () => {
    vider(r);
    const s = arbre ? suivre(arbre, reponsesArbre) : null;
    const debut = date(dateLettre.input.value || aujourdhui());
    if (arbre && !s.fini) { ajoute(r, el('p', { class: 'ro-aide cc-attente', texte: 'Répondez aux questions pour voir votre préavis.' })); return; }
    if (!arbre || !s.noeud.resultat || !(s.noeud.resultat.valeur > 0)) {
      ajoute(r, el('section', { class: 'cc-carte' }, grosResultat({ sous: ['Votre ', mot('préavis', 'Le temps que vous continuez à travailler entre votre lettre et votre départ.')], chiffre: 'Pas de durée dans la loi', legende: 'La loi ne fixe pas de durée de préavis de démission. Elle renvoie à la convention collective, puis aux usages de la profession (article L. 1237-1).' })),
        reponseMinistere('preavis-demission'), sources([loi('l1237-1')]), encadreSimulation(CONSEIL),
        actions({ lettre: () => lettreDemission({ ...coordonnees(), dateLettre: iso(debut) }), nomLettre: 'Préparer ma lettre de démission', modele: 'modele-lettre-de-demission', officiel: c ? { url: c.texteOfficiel, texte: 'Voir le texte de la convention' } : { url: article('l1237-1'), texte: 'Voir l’article L. 1237-1' } }));
      return;
    }
    utilise();
    const f = s.noeud, duree = texteDuree(f.resultat), fin = finDuree(debut, f.resultat);
    ajoute(r, el('section', { class: 'cc-carte' },
      grosResultat({ sous: ['Votre ', mot('préavis', 'Le temps que vous continuez à travailler entre votre lettre et votre départ.')], chiffre: duree, legende: 'C’est le temps entre votre lettre et la fin de votre contrat.', badge: conventionPlus(f) ? 'La loi ne fixe pas de durée : c’est votre convention qui décide.' : null }),
      frise([{ date: dateLongue(debut), texte: 'Vous donnez la lettre' }, { date: dateLongue(fin), texte: 'Fin du préavis', trait: `${duree} de travail normal` }]),
      el('p', { class: 'ro-aide cc-centre', texte: 'Calcul : date de la lettre + durée du préavis. Le préavis part du jour où l’employeur reçoit la lettre (remise en main propre ou première présentation du recommandé).' }),
      f.notes.length ? el('p', { class: 'ro-aide cc-centre', texte: f.notes.join(' ') }) : null),
    el('section', { class: 'cc-carte' }, el('h3', { texte: 'Bon à savoir' }), infos([
      ['🤝', 'Vous voulez partir plus tôt ? Demandez-le par écrit. Si l’employeur accepte, vous partez à la date convenue.'],
      ['💶', 'Pendant le préavis, vous êtes payé normalement.'],
      ['🏖️', 'Les congés non pris vous sont payés à la fin (article L. 3141-28).'],
      ['📄', 'À votre départ : certificat de travail, reçu pour solde de tout compte et attestation France Travail.']])),
    el('section', { class: 'cc-carte' }, el('h3', { texte: 'Un exemple' }), exemple(el('b', { texte: 'Sarah' }), ` relève de la convention ${sansConvention(c.nom)}. Elle donne sa lettre le `, el('b', { texte: dateLongue(debut) }), `. Avec un préavis de ${duree}, son contrat se termine le `, el('b', { texte: dateLongue(fin) }), ', sauf si son employeur accepte qu’elle parte plus tôt.')),
    sources(f.references), encadreSimulation(CONSEIL),
    actions({
      lecture: () => `Votre préavis est de ${duree}. Vous donnez votre lettre le ${dateLongue(debut)}. Votre contrat se termine le ${dateLongue(fin)}. Si votre employeur est d'accord, vous pouvez partir plus tôt.`,
      lettre: () => lettreDemission({ ...coordonnees(), dateLettre: iso(debut), preavis: duree, fin, convention: c.nom }), nomLettre: 'Préparer ma lettre de démission', modele: 'modele-lettre-de-demission',
      officiel: { url: f.references[0]?.url || c.texteOfficiel, texte: 'Voir le texte officiel' } }));
  };
  if (arbre) ajoute(q, questionsArbre(arbre, dessinerResultat));
  ajoute(q, dateLettre.bloc);
  dateLettre.input.addEventListener('change', dessinerResultat);
  dessinerResultat();
}

const coordonnees = () => ({ entreprise: etat.entreprise?.nom || '', ville: etat.entreprise?.ville || '' });

// Indemnité (licenciement ou rupture) : le moteur officiel, chargé à la demande.
function blocIndemnite(type, q, r, avant = () => []) {
  const entree = champ('Date d’entrée dans l’entreprise', { type: 'date' });
  const sortie = champ(type === 'rupture' ? 'Date de départ prévue' : 'Date de fin du contrat (fin du préavis)', { type: 'date' });
  const m12 = champ('Salaire brut mensuel moyen des 12 derniers mois (€)', { inputmode: 'decimal', placeholder: '2 500' });
  const m3 = champ('Salaire brut mensuel moyen des 3 derniers mois, s’il est plus élevé (facultatif)', { inputmode: 'decimal', placeholder: '' });
  const inaptitude = el('input', { type: 'checkbox', id: 'cc-inapt', class: 'ro-case' });
  const zoneSpecifique = el('div');
  const reponses = {};
  ajoute(q, el('div', { class: 'cc-deux' }, entree.bloc, sortie.bloc), el('div', { class: 'cc-deux' }, m12.bloc, m3.bloc));
  if (type === 'licenciement') ajoute(q, el('div', { class: 'ro-case-bloc' }, inaptitude, el('label', { for: 'cc-inapt', texte: 'Licenciement pour inaptitude après un accident du travail ou une maladie professionnelle' })));
  ajoute(q, zoneSpecifique, el('p', { class: 'ro-aide', texte: 'Les absences longues (maladie, congé sans solde…) peuvent réduire l’ancienneté. Elles ne sont pas prises en compte ici.' }));
  let moteur = null, minuteur = 0;
  const calculer = async () => {
    vider(r);
    const p = { type, idcc: etat.convention?.[type === 'rupture' ? 'ruptureConventionnelle' : 'indemniteLicenciement'] ? etat.idcc : '', entree: entree.input.value, sortie: sortie.input.value, m12: nombre(m12.input), m3: nombre(m3.input), inaptitudePro: inaptitude.checked, reponses };
    ajoute(r, ...avant().filter(Boolean));
    if (!p.entree || !p.sortie || !p.m12) { ajoute(r, el('p', { class: 'ro-aide cc-attente', texte: 'Indiquez les deux dates et votre salaire pour voir l’indemnité.' })); return; }
    const a = anciennete(p.entree, p.sortie);
    if (!a) { ajoute(r, el('p', { class: 'ro-aide cc-attente', texte: 'La date de fin doit être après la date d’entrée.' })); return; }
    if (!moteur) {
      ajoute(r, el('p', { class: 'ro-aide', texte: 'Chargement des règles officielles…' }));
      try { moteur = await import('../commun/convention-moteur.js'); } catch { vider(r); ajoute(r, el('p', { class: 'ro-aide', texte: 'Les règles n’ont pas pu être chargées. Réessayez.' })); return; }
      vider(r); ajoute(r, ...avant().filter(Boolean));
    }
    const res = moteur.calculerIndemnite(p);
    if (res.type === 'questions') {
      vider(zoneSpecifique);
      for (const x of res.questions) {
        if (!x.choix) continue;
        zoneSpecifique.append(boutons(x.question, x.choix.map((c) => c.libelle), -1, (i) => { reponses[x.nom] = x.choix[i].valeur; calculer(); }));
      }
      ajoute(r, el('p', { class: 'ro-aide cc-attente', texte: 'Votre convention pose une question de plus : répondez-y au-dessus.' }));
      return;
    }
    utilise();
    if (res.type === 'ineligible' || (res.type === 'resultat' && !(res.montant > 0))) {
      ajoute(r, el('section', { class: 'cc-carte' }, grosResultat({ chiffre: 'Pas d’indemnité calculée', legende: res.message || 'Avec ces dates, le calcul officiel ne donne pas d’indemnité (il faut au moins 8 mois d’ancienneté, article L. 1234-9).' })), reponseMinistere(type === 'rupture' ? 'rupture-conventionnelle' : 'preavis-licenciement'), encadreSimulation(CONSEIL));
      return;
    }
    if (res.type !== 'resultat') { ajoute(r, el('p', { class: 'ro-aide', texte: 'Calcul impossible avec ces informations.' })); return; }
    const plus = res.choisi === 'AGREEMENT';
    ajoute(r, el('section', { class: 'cc-carte' },
      grosResultat({ sous: type === 'rupture' ? ['Indemnité de rupture conventionnelle ', el('b', { texte: 'minimum' })] : ['Votre ', mot('indemnité de licenciement', 'Somme versée par l’employeur au départ, si vous avez au moins 8 mois d’ancienneté et sans faute grave.'), ' minimum'],
        chiffre: euros(res.montant), legende: `Pour ${texteAnciennete(a)} d’ancienneté. Montant brut, avant d’éventuelles cotisations.`,
        badge: plus ? `La convention ${sansConvention(etat.convention.nom)} donne plus que la loi (${euros(res.legal)} avec la loi seule).` : null,
        badgeNeutre: !plus && res.convention != null ? 'Ici, la convention ne donne pas plus que la loi : c’est le montant légal.' : null }),
      res.formule ? el('p', { class: 'ro-aide cc-centre' }, 'Formule : ', el('b', { texte: res.formule.texte.replace(/\*/g, '×') }), ` (${res.formule.details.join(' ; ')})`) : null,
      res.notes.length ? el('div', { class: 'cc-note' }, res.notes.map((n) => el('p', { texte: n.replace(/<[^>]+>/g, '') }))) : null),
    type === 'rupture' ? el('p', { class: 'ro-aide', texte: 'C’est un plancher : vous pouvez négocier plus. L’indemnité de rupture conventionnelle ne peut pas être inférieure à l’indemnité légale de licenciement (article L. 1237-13).' }) : null,
    sources(res.references), encadreSimulation(CONSEIL),
    el('p', { class: 'ro-aide' }, 'Calcul fait avec les règles officielles du simulateur du ministère du Travail (code.travail.gouv.fr). Pour un cas avec des absences, des primes ou un temps partiel : ', lien(type === 'rupture' ? 'https://code.travail.gouv.fr/outils/indemnite-rupture-conventionnelle' : 'https://code.travail.gouv.fr/outils/indemnite-licenciement', 'le simulateur officiel'), '.'));
  };
  const plusTard = () => { clearTimeout(minuteur); minuteur = setTimeout(calculer, 300); };
  [entree, sortie, m12, m3].forEach((x) => x.input.addEventListener('input', plusTard));
  [entree, sortie].forEach((x) => x.input.addEventListener('change', calculer));
  inaptitude.addEventListener('change', calculer);
  calculer();
}

function situationLicenciement(q, r) {
  const c = etat.convention;
  const arbre = c?.preavisLicenciement;
  const rPreavis = el('div');
  const avant = () => {
    vider(rPreavis);
    if (!arbre) return [rPreavis];
    const s = suivre(arbre, reponsesArbre);
    if (s.fini && s.noeud.resultat) {
      const f = s.noeud;
      ajoute(rPreavis, el('section', { class: 'cc-carte' }, grosResultat({ sous: 'Votre préavis de licenciement', chiffre: f.resultat.valeur > 0 ? texteDuree(f.resultat) : 'Pas de préavis prévu', badge: conventionPlus(f) ? `La convention ${sansConvention(c.nom)} donne plus que la loi${f.legal?.valeur ? ` (${texteDuree(f.legal)} avec la loi)` : ''}.` : null }), sources(f.references.length ? f.references : [loi('l1234-1')])));
    }
    return [rPreavis];
  };
  if (arbre) ajoute(q, el('p', { class: 'cc-q', texte: 'Pour le préavis' }), questionsArbre(arbre, () => recalculer()));
  else ajoute(q, el('p', { class: 'ro-aide', texte: 'Préavis de la loi (article L. 1234-1) : 1 mois entre 6 mois et 2 ans d’ancienneté, 2 mois à partir de 2 ans. Moins de 6 mois : la convention ou les usages décident.' }));
  ajoute(q, el('p', { class: 'cc-q', texte: 'Pour l’indemnité' }));
  let recalculer = () => {};
  const rIndem = el('div');
  ajoute(r, rIndem);
  blocIndemnite('licenciement', q, rIndem, () => {
    const l = avant();
    if (!arbre) {
      const e = q.querySelector('input[type=date]'), s = q.querySelectorAll('input[type=date]')[1];
      const a = e?.value && s?.value ? anciennete(e.value, s.value) : null;
      const p = a ? preavisLicenciementLegal(a.totalMois) : null;
      if (a) l.push(el('section', { class: 'cc-carte' }, grosResultat({ sous: 'Votre préavis de licenciement (loi)', chiffre: p ? texteDuree(p) : 'Selon la convention ou les usages', legende: p ? 'Article L. 1234-1 du Code du travail. Votre convention peut prévoir plus.' : 'Moins de 6 mois d’ancienneté : la loi ne fixe pas de durée.' }), sources([loi('l1234-1')])));
    }
    l.push(reponseMinistere('preavis-licenciement'));
    return l;
  });
  recalculer = () => q.querySelector('input[type=date]')?.dispatchEvent(new Event('change'));
}

function situationRupture(q, r) {
  const signature = champ('Date de signature prévue de la convention de rupture', { type: 'date' }, aujourdhui());
  const rDates = el('div'), rIndem = el('div');
  ajoute(r, rDates, rIndem);
  const dates = () => {
    vider(rDates);
    if (!signature.input.value) return;
    const k = calendrierRupture(signature.input.value);
    ajoute(rDates, el('section', { class: 'cc-carte' }, el('h3', { texte: 'Combien de temps pour partir ?' }),
      frise([{ date: dateLongue(k.signature), texte: 'Signature' }, { date: dateLongue(k.finRetractation), texte: 'Fin du délai de rétractation', trait: '15 jours calendaires' }, { date: dateLongue(k.finInstruction), texte: 'Réponse de l’administration', trait: '15 jours ouvrables' }, { date: dateLongue(k.departPossible), texte: 'Départ au plus tôt', trait: '' }]),
      el('p', { class: 'ro-aide cc-centre', texte: 'Calcul avec la demande envoyée en ligne le lendemain de la fin du délai de rétractation. Un délai qui finit un samedi, un dimanche ou un jour férié passe au jour ouvrable suivant.' }),
      sources([loi('l1237-13'), loi('l1237-14'), { titre: 'Rupture conventionnelle (service-public.gouv.fr)', url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F19030' }])));
  };
  ajoute(q, signature.bloc);
  signature.input.addEventListener('change', dates);
  dates();
  if (etat.idcc === '3239') {
    ajoute(rIndem, reponseMinistere('rupture-conventionnelle') || el('p', { class: 'ro-aide', texte: 'Pour les salariés du particulier employeur, voyez la réponse du ministère sur le Code du travail numérique.' }));
  } else blocIndemnite('rupture', q, rIndem, () => [reponseMinistere('rupture-conventionnelle')]);
  ajoute(r, actions({ lettre: () => lettreDemandeRupture({ ...coordonnees(), dateLettre: aujourdhui() }), nomLettre: 'Préparer ma demande d’entretien', modele: 'modele-lettre-rupture-conventionnelle', officiel: { url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F19030', texte: 'La rupture conventionnelle sur service-public.gouv.fr' } }));
}

function situationAnciennete(q, r) {
  const e = champ('Date d’entrée', { type: 'date' }), s = champ('Date de fin (ou aujourd’hui)', { type: 'date' }, aujourdhui());
  ajoute(q, el('div', { class: 'cc-deux' }, e.bloc, s.bloc));
  const calc = () => {
    vider(r);
    const a = e.input.value && s.input.value ? anciennete(e.input.value, s.input.value) : null;
    if (!a) { ajoute(r, el('p', { class: 'ro-aide cc-attente', texte: 'Indiquez vos deux dates.' })); return; }
    utilise();
    const p = preavisLicenciementLegal(a.totalMois);
    ajoute(r, el('section', { class: 'cc-carte' }, grosResultat({ sous: 'Votre ancienneté', chiffre: texteAnciennete(a), legende: `Soit ${a.totalMois} mois complets.` }),
      frise([{ date: dateLongue(e.input.value), texte: 'Entrée' }, { date: dateLongue(s.input.value), texte: 'Fin', trait: texteAnciennete(a) }])),
    el('section', { class: 'cc-carte' }, el('h3', { texte: 'Ce que cette ancienneté ouvre avec la loi' }), infos([
      ['📩', a.totalMois >= 8 ? 'Indemnité de licenciement possible : au moins 8 mois (article L. 1234-9).' : `Pas encore d’indemnité de licenciement : il faut 8 mois (il en manque ${8 - a.totalMois}).`],
      ['⏳', p ? `Préavis de licenciement de la loi : ${texteDuree(p)} (article L. 1234-1).` : 'Préavis de licenciement : la convention ou les usages décident sous 6 mois.'],
      ['🤒', a.ans >= 1 ? 'Maintien de salaire par l’employeur en arrêt maladie : vous avez l’année d’ancienneté demandée (article L. 1226-1).' : 'Maintien de salaire en arrêt maladie : il faut 1 an d’ancienneté (article L. 1226-1).']])),
    reponseMinistere('anciennete'), sources([loi('l1234-9'), loi('l1234-1'), loi('l1226-1')]), encadreSimulation(CONSEIL));
  };
  [e, s].forEach((x) => x.input.addEventListener('change', calc));
  calc();
}

function situationConges(q, r) {
  const mt = champ('Mois travaillés sur la période (du 1er juin au 31 mai en général)', { inputmode: 'decimal' }, '12');
  const mm = champ('Dont mois en arrêt maladie (non professionnel)', { inputmode: 'decimal' }, '0');
  const brut = champ('Salaire brut total de la période (€, facultatif)', { inputmode: 'decimal' });
  const mens = champ('Salaire brut mensuel actuel (€, facultatif)', { inputmode: 'decimal' });
  const pris = champ('Jours de congés à payer (facultatif)', { inputmode: 'decimal' });
  ajoute(q, el('div', { class: 'cc-deux' }, mt.bloc, mm.bloc), el('p', { class: 'cc-q', texte: 'Pour l’indemnité de congés payés' }), el('div', { class: 'cc-deux' }, brut.bloc, mens.bloc), pris.bloc);
  const calc = () => {
    vider(r);
    const t = nombre(mt.input) ?? 0, m = nombre(mm.input) ?? 0;
    const c = congesAcquis(t - m, m);
    utilise();
    ajoute(r, el('section', { class: 'cc-carte' }, grosResultat({ sous: ['Vos ', mot('jours ouvrables', 'Tous les jours de la semaine sauf le dimanche et les jours fériés chômés.'), ' de congés acquis'], chiffre: `${c.jours} jours`, legende: `Soit ${(c.jours / 6).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} semaines. 2,5 jours par mois travaillé, 30 au plus.${m ? ' Les mois d’arrêt maladie donnent 2 jours chacun.' : ''}` })));
    const b = nombre(brut.input), s = nombre(mens.input), p = nombre(pris.input);
    if (b && p) {
      const x = indemniteConges({ brutPeriode: b, joursAcquis: c.jours || 30, joursPris: p, salaireMensuel: s || 0 });
      ajoute(r, el('section', { class: 'cc-carte' }, grosResultat({ sous: 'Indemnité de congés payés', chiffre: euros(x.retenue), legende: `Le dixième : ${euros(x.dixieme)}${s ? ` · le maintien de salaire (estimé sur 26 jours ouvrables par mois) : ${euros(x.maintien)}` : ''}. La plus avantageuse s’applique.` })));
    }
    ajoute(r, reponseMinistere('conges-anciennete'), sources([loi('l3141-3'), loi('l3141-5-1'), loi('l3141-24'), loi('l3141-28')]), encadreSimulation(CONSEIL));
  };
  [mt, mm, brut, mens, pris].forEach((x) => x.input.addEventListener('input', calc));
  calc();
}

function situationProrata(q, r) {
  const s = champ('Salaire brut mensuel (€)', { inputmode: 'decimal', placeholder: '2 000' });
  const d = champ('Premier jour travaillé du mois', { type: 'date' }), f = champ('Dernier jour travaillé du mois', { type: 'date' });
  ajoute(q, s.bloc, el('div', { class: 'cc-deux' }, d.bloc, f.bloc));
  const calc = () => {
    vider(r);
    const sal = nombre(s.input);
    const x = sal && d.input.value && f.input.value ? prorata(sal, d.input.value, f.input.value) : null;
    if (!x) { ajoute(r, el('p', { class: 'ro-aide cc-attente', texte: 'Indiquez le salaire et deux dates du même mois.' })); return; }
    utilise();
    ajoute(r, el('section', { class: 'cc-carte' }, el('div', { class: 'cc-duo' },
      grosResultat({ sous: 'Méthode des jours calendaires', chiffre: euros(x.calendaires.montant), legende: `${x.calendaires.jours} jours sur ${x.calendaires.sur}` }),
      grosResultat({ sous: 'Méthode des jours ouvrés réels', chiffre: euros(x.ouvres.montant), legende: `${x.ouvres.jours} jours ouvrés sur ${x.ouvres.sur} (jours fériés retirés)` })),
    el('p', { class: 'ro-aide cc-centre', texte: 'La loi ne fixe pas une méthode unique. Votre convention ou votre entreprise peut en prévoir une : regardez votre bulletin de paie.' })), encadreSimulation(CONSEIL));
  };
  [s, d, f].forEach((x) => x.input.addEventListener('input', calc));
  calc();
}

function situationHeuresSup(q, r) {
  const t = champ('Votre salaire horaire brut (€)', { inputmode: 'decimal' }, String(SMIC.horaire).replace('.', ','));
  const h = champ('Heures faites dans la semaine', { inputmode: 'decimal' }, '40');
  ajoute(q, el('div', { class: 'cc-deux' }, t.bloc, h.bloc));
  const calc = () => {
    vider(r);
    const taux = nombre(t.input), heures = nombre(h.input);
    if (!taux || heures == null) return;
    const x = heuresSup(taux, heures);
    utilise();
    ajoute(r, el('section', { class: 'cc-carte' }, grosResultat({ sous: 'Vos heures supplémentaires de la semaine', chiffre: euros(x.total), legende: x.heures ? `${x.a25} h à +25 %${x.a50 ? ` et ${x.a50} h à +50 %` : ''}. La majoration seule rapporte ${euros(x.gainMajoration)}.` : 'Pas d’heure au-delà de 35 h : pas d’heure supplémentaire.' })),
      el('p', { class: 'ro-aide', texte: 'Ce sont les taux de la loi, quand aucun accord ne prévoit autre chose (article L. 3121-36). Un accord d’entreprise ou de branche peut fixer un autre taux, d’au moins 10 %.' }),
      reponseMinistere('heures-sup'), sources([loi('l3121-36'), loi('l3121-33'), loi('d3121-24', 'Article D. 3121-24 du Code du travail (contingent de 220 heures)')]), encadreSimulation(CONSEIL));
  };
  [t, h].forEach((x) => x.input.addEventListener('input', calc));
  calc();
}

function situationSalaireMinimum(q, r) {
  const h = champ('Heures par semaine (temps partiel : moins de 35)', { inputmode: 'decimal' }, '35');
  ajoute(q, h.bloc);
  const calc = () => {
    vider(r);
    const heures = nombre(h.input) || 35;
    const mensuel = Math.round(SMIC.horaire * heures * 52 / 12 * 100) / 100;
    ajoute(r, el('section', { class: 'cc-carte' }, grosResultat({ sous: 'Le Smic brut, pour vos heures', chiffre: euros(heures === 35 ? SMIC.mensuel35h : mensuel), legende: `${euros(SMIC.horaire)} de l’heure × ${heures} h par semaine. ${heures === 35 ? 'Montant officiel pour 35 heures.' : 'Calcul : heures × 52 semaines / 12 mois.'}`, badgeNeutre: etat.convention ? `Votre convention fixe des minimums selon votre poste. Le plus haut des deux s’applique.` : null })),
      reponseMinistere('salaire-minimum'), sources([{ titre: 'Quel est le salaire minimum ? (Code du travail numérique)', url: SMIC.source }, loi('l3231-2')]), encadreSimulation(CONSEIL));
  };
  h.input.addEventListener('input', calc);
  calc();
}

function situationMaladie(q, r) {
  const s = champ('Salaire brut mensuel (€)', { inputmode: 'decimal', placeholder: '2 000' });
  const a = champ('Années d’ancienneté', { inputmode: 'numeric' }, '3');
  ajoute(q, el('div', { class: 'cc-deux' }, s.bloc, a.bloc));
  const calc = () => {
    vider(r);
    const sal = nombre(s.input);
    const ans = nombre(a.input) ?? 0;
    const m = maintienLegal(ans);
    if (sal) {
      utilise();
      const x = indemniteJournaliere(sal);
      ajoute(r, el('section', { class: 'cc-carte' }, grosResultat({ sous: ['Votre ', mot('indemnité journalière', 'Somme versée par la Sécurité sociale pour chaque jour d’arrêt, après 3 jours de carence.'), ' de la Sécurité sociale'], chiffre: `${euros(x.ij)} par jour`, legende: `50 % de votre salaire journalier de base (${euros(x.base)} = 3 mois de salaire / 91,25).${x.plafonne ? ` Salaire retenu plafonné à ${euros(IJSS.plafondMensuel)} par mois (1,4 Smic).` : ''} Versée à partir du 4e jour d’arrêt.` })));
    }
    ajoute(r, el('section', { class: 'cc-carte' }, el('h3', { texte: 'Ce que l’employeur doit ajouter (loi)' }), m
      ? infos([['⏳', `Après ${m.carence} jours de carence, l’employeur complète jusqu’à 90 % de votre salaire brut pendant ${m.jours90} jours.`], ['📉', `Puis jusqu’à 66,66 % pendant ${m.jours66} jours.`], ['📄', 'Conditions : certificat envoyé sous 48 heures, soins en France ou dans l’Espace économique européen.']])
      : el('p', { texte: 'Il faut au moins 1 an d’ancienneté pour le complément de l’employeur prévu par la loi. Votre convention peut faire mieux.' })),
    reponseMinistere('maladie'), sources([{ titre: 'Indemnités journalières (service-public.gouv.fr)', url: IJSS.source }, loi('l1226-1'), loi('d1226-1'), loi('d1226-2')]), encadreSimulation(CONSEIL));
  };
  [s, a].forEach((x) => x.input.addEventListener('input', calc));
  calc();
}

function situationEssai(q, r) {
  let cat = 'ouvrier', qui = 'salarie';
  const cles = Object.keys(ESSAI_LEGAL);
  const j = champ('Jours de présence dans l’entreprise', { inputmode: 'numeric' }, '20');
  const d = champ('Date à laquelle vous prévenez', { type: 'date' }, aujourdhui());
  ajoute(q, boutons('Votre poste', cles.map((k) => ESSAI_LEGAL[k].libelle), 0, (i) => { cat = cles[i]; calc(); }),
    boutons('Qui met fin à l’essai ?', ['Moi, le salarié', 'L’employeur'], 0, (i) => { qui = i ? 'employeur' : 'salarie'; calc(); }), el('div', { class: 'cc-deux' }, j.bloc, d.bloc));
  function calc() {
    vider(r);
    const e = ESSAI_LEGAL[cat];
    const p = delaiPrevenance(qui, nombre(j.input) ?? 0);
    const debut = date(d.input.value || aujourdhui());
    const dernier = /heures/.test(p.texte) ? plusJours(debut, Number.parseInt(p.texte, 10) / 24) : /semaines/.test(p.texte) ? plusJours(debut, 14) : plusMois(debut, 1);
    utilise();
    ajoute(r, el('section', { class: 'cc-carte' }, el('div', { class: 'cc-duo' },
      grosResultat({ sous: 'Période d’essai maximale (loi)', chiffre: `${e.mois} mois`, legende: `${e.max} mois au plus si elle est renouvelée (un accord de branche étendu doit le prévoir).` }),
      grosResultat({ sous: ['Délai de ', mot('prévenance', 'Le temps à respecter entre l’annonce de la fin de l’essai et le départ.')], chiffre: p.texte, legende: qui === 'salarie' ? 'Quand c’est vous qui partez.' : 'Quand c’est l’employeur qui met fin à l’essai.' }))),
    reponseMinistere('periode-essai'), sources([loi('l1221-19'), loi('l1221-21'), loi(p.article.toLowerCase())]), encadreSimulation(CONSEIL),
    qui === 'salarie' ? actions({ lettre: () => lettreFinEssai({ ...coordonnees(), dateLettre: iso(debut), delai: p.texte, dernierJour: dernier }), nomLettre: 'Préparer ma lettre de fin d’essai', modele: 'modele-rupture-periode-essai-salarie' }) : null);
  }
  [j, d].forEach((x) => x.input.addEventListener('input', calc));
  calc();
}

function situationRetrait(q, r) {
  ajoute(q, el('p', { class: 'ro-aide', texte: 'Pas de calcul ici : une fiche claire.' }));
  ajoute(r, el('section', { class: 'cc-carte' }, el('h3', { texte: 'Le droit de retrait, en 4 points' }), infos([
    ['⚠️', 'Vous pouvez quitter votre poste si vous avez un motif raisonnable de penser qu’il présente un danger grave et imminent pour votre vie ou votre santé (article L. 4131-1).'],
    ['📣', 'Prévenez tout de suite votre employeur. Vous pouvez aussi alerter le comité social et économique (CSE).'],
    ['🛡️', 'Aucune sanction et aucune retenue de salaire ne sont possibles si votre motif était raisonnable (article L. 4131-3).'],
    ['🚫', 'L’employeur ne peut pas vous demander de reprendre tant que le danger persiste.']])),
  sources([loi('l4131-1'), loi('l4131-3')]));
}

function situationMicro(q, r) {
  ajoute(q, el('p', { class: 'ro-aide', texte: 'Un micro-entrepreneur n’a pas de convention collective pour lui-même : il n’est pas salarié.' }));
  const href = liens['cotisations-micro-entrepreneur'] || '/outils/cotisations-micro-entrepreneur/';
  ajoute(r, el('section', { class: 'cc-carte cc-centre' }, el('p', { texte: 'Vos cotisations, votre chiffre d’affaires et vos échéances ont leurs propres outils.' }),
    el('div', { class: 'cc-actions' }, el('a', { class: 'ro-bouton', href }, 'Calculer mes cotisations'),
      lien('https://entreprendre.service-public.gouv.fr/vosdroits/F23961', 'Devenir micro-entrepreneur (entreprendre.service-public.gouv.fr)'))));
}

const DESSINS = { demission: situationDemission, rupture: situationRupture, licenciement: situationLicenciement, anciennete: situationAnciennete, conges: situationConges, prorata: situationProrata, 'heures-sup': situationHeuresSup, 'salaire-minimum': situationSalaireMinimum, maladie: situationMaladie, essai: situationEssai, retrait: situationRetrait, micro: situationMicro };

function dessiner() {
  reponsesArbre = [];
  vider(zoneQuestions); vider(zoneResultat);
  const sansEntreprise = etat.situation === 'micro' || etat.situation === 'retrait' || etat.situation === 'prorata';
  blocEntreprise.hidden = sansEntreprise;
  blocQuestions.querySelector('h2').textContent = sansEntreprise ? '2. Quelques questions' : '3. Quelques questions';
  etapes.querySelectorAll('span').forEach((s, i) => s.classList.toggle('fait', i < (etat.idcc || sansEntreprise ? 3 : 2)));
  DESSINS[etat.situation](zoneQuestions, zoneResultat);
}

await majConvention();
dessiner();
