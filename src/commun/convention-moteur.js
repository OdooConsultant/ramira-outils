// Indemnité de licenciement et indemnité de rupture conventionnelle : le moteur officiel du Code du travail numérique
// (@socialgouv/modeles-social, Apache-2.0, ministère du Travail), avec ses règles réduites aux conventions de la vague 1
// (donnees/conventions/generees/modeles-indemnites.json, fait par scripts/conventions/preparer.mjs).
// Chargé à la demande (gros fichier) : seulement quand la personne lance un calcul d'indemnité.
// Le calcul tourne dans le navigateur. Rien n'est envoyé.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import * as ModIL from '../../node_modules/@socialgouv/modeles-social/lib/publicodes/IndemniteLicenciementPublicodes.js';
import * as ModRC from '../../node_modules/@socialgouv/modeles-social/lib/publicodes/RuptureConventionnellePublicodes.js';
import MODELES from '../../donnees/conventions/generees/modeles-indemnites.json' with { type: 'json' };

// Modules CommonJS : la classe est l'export « default » du module.
const classe = (m) => m.default?.default ?? m.default ?? m;
const IndemniteLicenciementPublicodes = classe(ModIL);
const RuptureConventionnellePublicodes = classe(ModRC);

export const VERSION_MODELES = MODELES.version;
const R = 'contrat salarié . indemnité de licenciement . ';
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

// 2026-03-15 → 15/03/2026 (format attendu par le moteur).
export const dateMoteur = (iso) => { const [a, m, j] = iso.split('-'); return `${j}/${m}/${a}`; };
export const idccMoteur = (idcc) => `'IDCC${String(idcc).padStart(4, '0')}'`;

// 12 salaires mensuels qui redonnent exactement les deux moyennes tapées : 12 derniers mois (m12) et 3 derniers mois (m3).
// 9 mois à a, puis 3 mois à m3, avec 9a + 3·m3 = 12·m12. Sans m3, les 12 mois valent m12.
export function salairesMensuels(dateSortieIso, m12, m3) {
  const b = m3 && m3 > 0 ? m3 : m12;
  const a = (12 * m12 - 3 * b) / 9;
  if (!(a >= 0)) return null;
  const fin = new Date(`${dateSortieIso}T12:00:00`);
  const liste = [];
  for (let i = 1; i <= 12; i++) {
    const d = new Date(fin.getFullYear(), fin.getMonth() - i, 15);
    liste.push({ month: `${MOIS[d.getMonth()]} ${d.getFullYear()}`, value: Math.round((i <= 3 ? b : a) * 100) / 100 });
  }
  return liste;
}

// Les avertissements d'unités du moteur n'ont pas d'effet sur le résultat : on les tait.
function sansBruit(f) {
  const w = console.warn, e = console.error;
  console.warn = () => {}; console.error = () => {};
  try { return f(); } finally { console.warn = w; console.error = e; }
}

const question = (m) => {
  const n = m.rawNode, cd = n.cdtn || {};
  const choix = cd.type === 'liste' ? Object.entries(cd.valeurs).map(([libelle, valeur]) => ({ libelle, valeur }))
    : cd.type === 'oui-non' ? [{ libelle: 'Oui', valeur: 'oui' }, { libelle: 'Non', valeur: 'non' }] : null;
  return { nom: n.nom, question: n.question || n.titre || n.nom, aide: String(n.description || '').replace(/<[^>]+>/g, ''), type: cd.type, choix };
};

/**
 * @param {object} p
 * @param {'licenciement'|'rupture'} p.type
 * @param {string} [p.idcc] convention (une des conventions de la vague 1), vide = la loi seule
 * @param {string} p.entree date d'entrée AAAA-MM-JJ
 * @param {string} p.sortie date de fin du contrat (fin du préavis) AAAA-MM-JJ
 * @param {string} [p.notification] date de la lettre de licenciement AAAA-MM-JJ
 * @param {number} p.m12 salaire brut mensuel moyen des 12 derniers mois
 * @param {number} [p.m3] salaire brut mensuel moyen des 3 derniers mois
 * @param {boolean} [p.inaptitudePro] inaptitude après un accident du travail ou une maladie professionnelle
 * @param {Record<string,string>} [p.reponses] réponses aux questions propres à la convention
 */
export function calculerIndemnite(p) {
  const salaires = salairesMensuels(p.sortie, p.m12, p.m3);
  if (!salaires) return { type: 'erreur', message: 'Les deux salaires moyens ne vont pas ensemble.' };
  const regles = p.type === 'rupture' ? MODELES.rupture : MODELES.licenciement;
  const idcc = p.idcc && regles[String(p.idcc)] ? String(p.idcc) : undefined;
  const Classe = p.type === 'rupture' ? RuptureConventionnellePublicodes : IndemniteLicenciementPublicodes;
  const args = {
    [`${R}date d'entrée`]: dateMoteur(p.entree),
    [`${R}date de sortie`]: dateMoteur(p.sortie),
    [`${R}date de notification`]: dateMoteur(p.notification || p.sortie),
    [`${R}inaptitude suite à un accident ou maladie professionnelle`]: p.type === 'licenciement' && p.inaptitudePro ? 'oui' : 'non',
    [`${R}arrêt de travail`]: 'non',
    absencePeriods: '[]',
    salaryPeriods: JSON.stringify(salaires),
    ...(idcc ? { 'contrat salarié . convention collective': idccMoteur(idcc) } : {}),
    ...(p.reponses || {}),
  };
  let r;
  try { r = sansBruit(() => new Classe(regles, idcc).calculate(args)); } catch (e) { return { type: 'erreur', message: String(e?.message || e) }; }
  if (r.type === 'missing-args') return { type: 'questions', questions: r.missingArgs.slice(0, 1).map(question) };
  if (r.type === 'ineligibility') return { type: 'ineligible', message: String(r.ineligibility || '').replace(/<[^>]+>/g, '') };
  if (r.type !== 'result') return { type: 'erreur', message: 'Calcul impossible.' };
  const d = r.detail || {};
  const v = (x) => (x && typeof x.value === 'number' ? x.value : null);
  return {
    type: 'resultat',
    montant: v(r.result),
    legal: v(d.legalResult),
    convention: v(d.agreementResult),
    choisi: d.chosenResult || 'LEGAL', // AGREEMENT : la convention donne plus que la loi
    formule: r.formula ? { texte: r.formula.formula, details: r.formula.explanations || [] } : null,
    references: (r.references || []).map((x) => ({ titre: x.article, url: x.url })),
    notes: (r.notifications || []).map((n) => String(n.description || '')).filter(Boolean),
  };
}
