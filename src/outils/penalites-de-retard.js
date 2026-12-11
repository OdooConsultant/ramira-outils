// Pénalités de retard entre professionnels (article L441-10 du Code de commerce) et indemnité forfaitaire de 40 €.
// Taux par défaut : taux de refinancement de la BCE au 1er janvier ou au 1er juillet, majoré de 10 points, semestre par semestre.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, el, vider, puces, caseACocher } from '../commun/commun.js';
import { monterOutilTexte, champTexte, boutonCopier } from '../commun/outil-texte.js';
import { carteResultat } from '../commun/outil-saisie.js';
import { VERIFIE, MINIMUM, tauxLegal, calculer, UTC, plus, semestre } from '../commun/penalites.js';
import { encadreSimulation, CONSEILS } from '../commun/simulation.js';

const textes = lireTextes();
const t = creerT(textes);
const { corps, utilise } = monterOutilTexte(document.querySelector('[data-outil]'), 'penalites-de-retard');

// Le calcul est dans ../commun/penalites.js (partagé avec les lettres de relance).
export { VERIFIE, BCE, MINIMUM, tauxLegal, calculer } from '../commun/penalites.js';

const euros = (c) => (c / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
const pct = (x) => `${x.toLocaleString('fr-FR', { maximumFractionDigits: 3 })} %`;
const date = (d) => d.toLocaleDateString('fr-FR', { timeZone: 'UTC' });

const champs = el('div', { class: 'ro-reglages ro-deux-colonnes' });
corps.append(champs);
const montant = champTexte(champs, { libelle: t('outil.montant'), placeholder: '2 400,00', attrs: { inputmode: 'decimal', autocomplete: 'off' } });
const echeance = champTexte(champs, { libelle: t('outil.echeance'), type: 'date' });
const paiement = champTexte(champs, { libelle: t('outil.paiement'), type: 'date', valeur: new Date().toISOString().slice(0, 10), aide: t('outil.paiement_aide') });
const choix = puces(corps, { titre: t('outil.taux'), nom: 'taux', valeur: 'legal', choix: [
  { valeur: 'legal', libelle: t('outil.taux_legal'), aide: t('outil.taux_legal_aide', { taux: pct(tauxLegal(semestre(new Date())).taux) }) },
  { valeur: 'minimum', libelle: t('outil.taux_minimum'), aide: t('outil.taux_minimum_aide', { taux: pct(MINIMUM.taux) }) },
  { valeur: 'libre', libelle: t('outil.taux_libre'), aide: t('outil.taux_libre_aide') }] });
const libreBloc = el('div', { class: 'ro-reglages' });
corps.append(libreBloc);
const libre = champTexte(libreBloc, { libelle: t('outil.taux_cgv'), placeholder: '10', attrs: { inputmode: 'decimal' } });
const indemnite = caseACocher(corps, { libelle: t('outil.indemnite'), coche: true });
const sortie = el('div', { 'aria-live': 'polite' });
corps.append(sortie, el('p', { class: 'ro-aide', texte: t('outil.note', { date: VERIFIE }) }));

function maj() {
  libreBloc.hidden = choix.lire() !== 'libre';
  vider(sortie);
  const v = montant.value.replace(/[\s  €]/g, '').replace(',', '.');
  const e = UTC(echeance.value), p = UTC(paiement.value);
  if (!v || !e || !p) return;
  if (!/^\d+(\.\d{0,2})?$/.test(v)) { sortie.append(carteResultat('ko', t('outil.montant_faux'))); return; }
  const tl = Number(libre.value.replace(',', '.'));
  if (choix.lire() === 'libre' && !(tl > 0 && tl < 100)) { sortie.append(carteResultat('info', t('outil.taux_manquant'))); return; }
  utilise();
  const c = Math.round(Number(v) * 100);
  const r = calculer(c, e, p, choix.lire(), tl);
  if (!r.jours) { sortie.append(carteResultat('ok', t('outil.pas_de_retard'))); return; }
  const forfait = indemnite.checked ? 4000 : 0;
  const lignes = [t('outil.base', { montant: euros(c) }), t('outil.retard', { n: r.jours, debut: date(plus(e, 1)), fin: date(p) })];
  for (const x of r.tranches) lignes.push(t('outil.tranche', { debut: date(x.debut), fin: date(x.fin), n: x.jours, taux: pct(x.taux), montant: euros(Math.round(x.montant)) }) + (x.connu ? '' : ` ${t('outil.taux_estime')}`));
  lignes.push(t('outil.total_penalites', { montant: euros(r.penalites) }));
  if (forfait) lignes.push(t('outil.forfait'));
  const total = r.penalites + forfait;
  const texte = [t('outil.titre_total', { montant: euros(total) }), ...lignes.filter((x) => typeof x === 'string')].join('\n');
  sortie.append(carteResultat('info', t('outil.titre_total', { montant: euros(total) }), lignes), encadreSimulation(CONSEILS.penalites));
  if (choix.lire() === 'libre' && tl < MINIMUM.taux) sortie.append(carteResultat('ko', t('outil.sous_minimum', { taux: pct(MINIMUM.taux) })));
  if (r.tranches.some((x) => !x.connu)) sortie.append(el('p', { class: 'ro-aide', texte: t('outil.taux_estime_aide') }));
  sortie.append(el('div', { class: 'ro-ligne-boutons' }, boutonCopier(t, () => texte)));
  // Lien vers les lettres de relance (seulement quand cet outil est en ligne), avec le montant et l'échéance déjà remplis.
  const lettre = textes.liens?.['lettre-relance-facture-impayee'];
  if (lettre) sortie.append(el('p', {}, el('a', { class: 'ro-lien', 'data-autre-outil': 'lettre-relance-facture-impayee', href: `${lettre}?${new URLSearchParams({ niveau: 'relance2', client: 'pro', montant: v, echeance: echeance.value })}` }, t('outil.vers_lettre'))));
}
[montant, echeance, paiement, libre].forEach((x) => x.addEventListener('input', maj));
indemnite.addEventListener('change', maj);
choix.groupe.addEventListener('change', maj);
maj();
