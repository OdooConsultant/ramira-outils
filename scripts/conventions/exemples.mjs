// Exemples chiffrés d'indemnité de licenciement par convention, pour les pages de ramira-site (vague 1).
// Cas fixe : entrée le 4 janvier 2016, fin du contrat le 5 janvier 2026 (10 ans), 2 500 € brut par mois.
// Le calcul passe par le moteur officiel (convention-moteur.js) ; on parcourt toutes les réponses possibles aux questions.
// Sortie : donnees/conventions/generees/exemples.json. Usage : node scripts/conventions/exemples.mjs
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { writeFileSync } from 'node:fs';
import { CONVENTIONS } from './liste.mjs';
import { calculerIndemnite } from '../../src/commun/convention-moteur.js';

export const CAS = { entree: '2016-01-04', sortie: '2026-01-05', notification: '2025-11-05', m12: 2500, m3: 2500 };
const taire = (f) => { const w = console.warn, e = console.error; console.warn = () => {}; console.error = () => {}; try { return f(); } finally { console.warn = w; console.error = e; } };

function parcourir(idcc, reponses = {}, chemin = [], n = 0) {
  if (n > 6) return [];
  const r = taire(() => calculerIndemnite({ type: 'licenciement', idcc, ...CAS, reponses }));
  if (r.type === 'questions') {
    const q = r.questions[0];
    const texte = q.question.replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
    // Seule saisie libre rencontrée : l'âge (métallurgie, cadres). Exemple à 45 ans, dit dans le chemin.
    if (!q.choix) return /âge/i.test(texte) ? parcourir(idcc, { ...reponses, [q.nom]: '45' }, [...chemin, { question: texte, reponse: '45 ans' }], n + 1) : [{ chemin, saisie: texte }];
    return q.choix.flatMap((c) => parcourir(idcc, { ...reponses, [q.nom]: c.valeur }, [...chemin, { question: texte, reponse: c.libelle }], n + 1));
  }
  if (r.type !== 'resultat') return [{ chemin, type: r.type }];
  return [{ chemin, montant: r.montant, legal: r.legal, choisi: r.choisi, references: r.references }];
}

const sortie = { cas: CAS };
for (const c of CONVENTIONS) {
  const { readFileSync } = await import('node:fs');
  const d = JSON.parse(readFileSync(`donnees/conventions/generees/${c.idcc}.json`, 'utf8'));
  if (d.indemniteLicenciement) sortie[c.idcc] = parcourir(c.idcc);
}
sortie.loi = parcourir('');
writeFileSync('donnees/conventions/generees/exemples.json', JSON.stringify(sortie, null, 1));
for (const [k, v] of Object.entries(sortie)) if (k !== 'cas') console.log(k, v.map((x) => `${x.chemin.map((y) => y.reponse).join(' > ') || '-'}: ${x.montant ?? x.saisie ?? x.type} (${x.choisi ?? ''})`).join(' | '));
