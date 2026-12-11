// Fiche d'une entreprise par SIRET, SIREN ou nom : API Recherche d'entreprises de l'État (base Sirene de l'Insee, RNE),
// sans clé. La clé de Luhn d'un SIRET ou d'un SIREN est vérifiée sur l'appareil AVANT tout appel : un numéro faux ne part pas.
// Ce qui part, et seulement au clic sur « Chercher » : le numéro ou le nom tapé, et le filtre choisi. Vers l'API de l'État.
// Champs alignés sur la fiche de Truelle : NAF rév. 2 et NAF 2025, tranche d'effectif, numéro de TVA, état actif. Vérifié le 11/12/2026.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, el, vider, caseACocher, mesure } from '../commun/commun.js';
import { monterOutilSaisie, carteResultat } from '../commun/outil-saisie.js';
import { CONVENTIONS as CONVENTIONS_DETAILLEES } from '../../scripts/conventions/liste.mjs';
import { lireJson, blocSource, LICENCE_OUVERTE, dateLisible } from '../commun/donnees-publiques.js';
import { analyserSaisie, analyserLieu, urlRecherche, lireReponse, groupes, siretLisible, lienAnnuaire, blocCoordonnees, naf2025EnVigueur } from '../commun/entreprise.js';

const textes = lireTextes();
const t = creerT(textes);
const langue = textes.langue || 'fr';
const liens = textes.liens || {};
const CLE = 'recherche-entreprise-siret';
const { corps, utilise } = monterOutilSaisie(document.querySelector('[data-outil]'), { cle: CLE, t });

const id = 'ro-entreprise';
const champ = el('input', { id, class: 'ro-champ ro-champ-grand', autocomplete: 'off', spellcheck: 'false', placeholder: t('outil.exemple'), maxlength: '120', enterkeyhint: 'search' });
const idLieu = 'ro-entreprise-lieu';
const lieu = el('input', { id: idLieu, class: 'ro-champ', autocomplete: 'off', inputmode: 'numeric', placeholder: '79000', maxlength: '5' });
const bouton = el('button', { type: 'submit', class: 'ro-bouton' }, t('outil.chercher'));
const formulaire = el('form', { class: 'ro-reglages', role: 'search' },
  el('label', { for: id, class: 'ro-etiquette', texte: t('outil.label') }), champ,
  el('div', { class: 'ro-champ-bloc' }, el('label', { for: idLieu, class: 'ro-etiquette', texte: t('outil.lieu') }), lieu));
const actives = caseACocher(formulaire, { libelle: t('outil.actives') });
formulaire.append(el('div', { class: 'ro-ligne-boutons' }, bouton), el('p', { class: 'ro-aide', texte: t('outil.envoi') }));
const verif = el('div', { 'aria-live': 'polite' });
const sortie = el('div', { 'aria-live': 'polite', class: 'ro-reglages' });
corps.append(formulaire, verif, sortie,
  blocSource(t, { jeux: [{ nom: t('outil.jeu'), url: 'https://www.data.gouv.fr/datasets/base-sirene-des-entreprises-et-de-leurs-etablissements-siren-siret' }],
    api: { nom: t('outil.api'), url: 'https://www.data.gouv.fr/dataservices/api-recherche-dentreprises' }, licence: LICENCE_OUVERTE }));

// Contrôle local, en tapant : rien ne part.
function controleLocal() {
  vider(verif);
  const a = analyserSaisie(champ.value);
  if (!a) return a;
  if (a.type === 'siren' || a.type === 'siret') {
    verif.append(carteResultat(a.cleOk ? 'ok' : 'ko', t(`outil.${a.type}_${a.cleOk ? 'ok' : 'ko'}`), a.cleOk ? [] : [t('outil.pas_envoye')]));
  } else if (a.type === 'longueur') {
    verif.append(carteResultat('ko', t('outil.longueur', { n: a.n })));
  }
  return a;
}
champ.addEventListener('input', controleLocal);

const ligne = (libelle, valeur) => (valeur ? el('p', {}, el('span', { class: 'ro-regle', texte: `${libelle} : ` }), valeur) : null);

// Bouton qui copie un texte, avec son propre libellé (« Copier pour une facture »).
function boutonCopie(libelle, donner) {
  const b = el('button', { type: 'button', class: 'ro-bouton2 petit' }, libelle);
  b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(donner()); b.textContent = t('zone.copie'); setTimeout(() => { b.textContent = libelle; }, 1500); } catch { /* presse-papiers refusé */ }
  });
  return b;
}

const nafLisible = (code, libelle) => (code ? `${code}${libelle ? ` · ${libelle}` : ''}` : '');

// Conventions de l'établissement cherché, sinon du siège, sinon de l'entreprise.
const idccs = (e) => (e.cherche?.conventions?.length ? e.cherche.conventions : e.siege?.conventions?.length ? e.siege.conventions : e.conventions || []);

function carteEntreprise(e) {
  const etat = e.actif
    ? el('span', { class: 'ro-badge ro-vert', texte: t('outil.active') })
    : el('span', { class: 'ro-badge ro-rouge', texte: e.fermeture ? t('outil.fermee_le', { date: dateLisible(e.fermeture, langue) }) : t('outil.fermee') });
  // Avant 2027, le code officiel est la NAF rév. 2 ; la NAF 2025 suit. Après la bascule, l'ordre s'inverse.
  const rev2 = ligne(t('outil.activite'), nafLisible(e.activite, e.libelleActivite));
  const n25 = ligne(t('outil.activite_2025'), nafLisible(e.activite2025, e.libelleActivite2025));
  const effectif = e.libelleTranche ? `${e.libelleTranche}${e.anneeTranche ? ` (${t('outil.effectif_annee', { annee: e.anneeTranche })})` : ''}` : '';
  const tva = e.tva ? `${e.tva} · ${t(e.tvaOrigine === 'api' ? 'outil.tva_publie' : 'outil.tva_calcule')}` : '';
  const c = e.cherche;
  const carte = el('article', { class: 'ro-facture' },
    el('div', { class: 'ro-facture-tete' },
      el('div', {}, el('p', { class: 'ro-facture-type', texte: e.entrepreneurIndividuel ? t('outil.ei') : (e.categorie || t('outil.entreprise')) }),
        el('h2', { class: 'ro-facture-num', texte: e.nom || e.siren })),
      el('div', { class: 'ro-badges' }, etat)),
    c ? el('p', { class: 'ro-aide' }, el('strong', { texte: `${t('outil.etab_cherche')} ${siretLisible(c.siret)}` }), ` · ${c.adresse || t('outil.non_diffusible')} · `,
      el('span', { class: `ro-badge ${c.actif ? 'ro-vert' : 'ro-rouge'}`, texte: c.actif ? t('outil.ouvert') : (c.fermeture ? t('outil.ferme_le', { date: dateLisible(c.fermeture, langue) }) : t('outil.ferme')) })) : null,
    el('div', {},
      ligne(t('outil.siren'), groupes(e.siren)),
      ligne(t('outil.siege'), e.siege?.siret ? siretLisible(e.siege.siret) : ''),
      ligne(t('outil.adresse'), e.siege?.adresse || (e.diffusionPartielle ? t('outil.non_diffusible') : '')),
      ...(naf2025EnVigueur() ? [n25, rev2] : [rev2, n25]),
      ligne(t('outil.effectif'), effectif),
      ligne(t('outil.tva'), tva),
      ligne(t('outil.creation'), dateLisible(e.creation, langue)),
      ligne(t('outil.etablissements'), e.nbEtablissements ? t('outil.nb_etab', { n: e.nbEtablissements, ouverts: e.nbOuverts }) : ''),
      ligne(t('outil.convention'), idccs(e).map((i) => `IDCC ${i}`).join(', '))));
  // Lien vers « Ma convention collective en clair » (page de la convention si elle est détaillée, sinon l'accueil).
  if (liens['convention-collective'] && idccs(e).length) {
    const i = idccs(e)[0];
    const page = CONVENTIONS_DETAILLEES.find((x) => x.idcc === i);
    carte.append(el('p', { class: 'ro-aide' }, el('a', { href: page ? `/convention-collective/${page.slug}/` : '/convention-collective/' }, t(page ? 'outil.convention_voir' : 'outil.convention_outil', { nom: page?.nom ?? '' }))));
  }
  if (siretDemande && !c && e.siren === siretDemande.slice(0, 9)) carte.append(el('p', { class: 'ro-aide', texte: t('outil.etab_absent', { siret: siretLisible(siretDemande) }) }));
  if (e.tvaOrigine === 'calcul') carte.append(el('p', { class: 'ro-aide', texte: t('outil.tva_calcule_aide') }));
  if (e.diffusionPartielle) carte.append(el('p', { class: 'ro-aide', texte: t('outil.diffusion_partielle') }));
  if (e.etablissements.length) {
    const corpsT = el('tbody');
    for (const x of e.etablissements) {
      corpsT.append(el('tr', {}, el('td', {}, siretLisible(x.siret), x.siege ? ` (${t('outil.siege_court')})` : ''), el('td', { texte: x.adresse }),
        el('td', { texte: x.actif ? t('outil.ouvert') : (x.fermeture ? t('outil.ferme_le', { date: dateLisible(x.fermeture, langue) }) : t('outil.ferme')) })));
    }
    carte.append(el('details', { class: 'ro-plus', open: e.etablissements.length <= 3 },
      el('summary', { texte: t('outil.etab_trouves', { n: e.etablissements.length }) }),
      el('div', { class: 'ro-table-defile' }, el('table', { class: 'ro-table' },
        el('thead', {}, el('tr', {}, el('th', { texte: 'SIRET' }), el('th', { texte: t('outil.adresse') }), el('th', { texte: t('outil.etat') }))), corpsT))));
  }
  const actions = el('div', { class: 'ro-ligne-boutons' },
    boutonCopie(t('outil.copier_facture'), () => blocCoordonnees(e, { libelleSiret: 'SIRET', libelleTva: t('outil.tva_court') })),
    el('a', { class: 'ro-bouton2 petit', href: lienAnnuaire(e.siren), target: '_blank', rel: 'noopener' }, t('outil.voir_annuaire')));
  if (liens['numero-tva-intracommunautaire']) actions.append(el('a', { class: 'ro-lien', href: `${liens['numero-tva-intracommunautaire']}#siren=${e.siren}` }, t('outil.voir_tva')));
  carte.append(actions);
  return carte;
}

let siretDemande = ''; // SIRET tapé, pour signaler un établissement absent de la réponse
let derniere = null; // dernière recherche envoyée, pour « Voir plus »
let enCours = null;
async function chercher(page = 1) {
  const a = controleLocal();
  if (page === 1) vider(sortie);
  if (!a) { champ.focus(); return; }
  if (a.type === 'court') { sortie.append(carteResultat('ko', t('outil.trop_court'))); return; }
  if (a.type === 'longueur') return;
  if ((a.type === 'siren' || a.type === 'siret') && !a.cleOk) return; // numéro faux : il ne part pas
  const l = analyserLieu(lieu.value);
  if (l.invalide) { sortie.append(carteResultat('ko', t('outil.lieu_invalide'))); return; }
  utilise();
  enCours?.abort();
  enCours = new AbortController();
  const attente = el('p', { class: 'ro-aide', texte: t('outil.recherche_en_cours') });
  sortie.querySelector('.ro-plus-resultats')?.remove();
  sortie.append(attente);
  bouton.disabled = true;
  try {
    const json = await lireJson(urlRecherche({ q: a.valeur, page, actives: actives.checked, lieu: l }), { signal: enCours.signal });
    siretDemande = a.type === 'siret' ? a.valeur : '';
    const r = lireReponse(json, siretDemande);
    const quand = new Date().toISOString();
    attente.remove();
    if (page === 1) {
      if (!r.total) { sortie.append(carteResultat('info', t(a.type === 'nom' ? 'outil.aucun_nom' : 'outil.aucun_numero'), [t('outil.aucun_conseil')])); return; }
      sortie.append(el('p', { class: 'ro-etiquette', texte: t('outil.total', { n: r.total }) }),
        el('p', { class: 'ro-aide', texte: t('outil.reponse_du', { date: dateLisible(quand, langue) }) }));
    }
    r.entreprises.forEach((e) => sortie.append(carteEntreprise(e)));
    derniere = { page: r.page, pages: r.pages };
    if (r.page < Math.min(r.pages, 10)) {
      sortie.append(el('div', { class: 'ro-ligne-boutons ro-plus-resultats' }, el('button', { type: 'button', class: 'ro-bouton2', onclick: () => chercher(derniere.page + 1) }, t('outil.voir_plus'))));
    }
  } catch (err) {
    attente.remove();
    if (err.code === 'annule') return;
    mesure('outil_erreur', { outil: CLE, code: `api_${err.code || 'reseau'}` });
    sortie.append(carteResultat('ko', t(err.code === 'trop' ? 'outil.erreur_trop' : 'outil.erreur_api'), [t('outil.erreur_conseil')]));
  } finally {
    bouton.disabled = false;
  }
}
formulaire.addEventListener('submit', (e) => { e.preventDefault(); chercher(1); });

// Lien venu d'un autre outil (« Voir la fiche de l'entreprise ») : #siren=… ou #siret=… dans l'adresse.
// Le fragment (#) ne part jamais vers ramira.fr : seule l'API de l'État reçoit le numéro, comme après un clic.
const m = /^#(siren|siret)=(\d{9}|\d{14})$/.exec(location.hash);
if (m) { champ.value = m[2]; chercher(1); }
