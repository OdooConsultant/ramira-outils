// Crédit et leasing professionnel : mensualité, loyer, tableau d'amortissement, taux effectif global, coût total.
// Mathématiques financières classiques, écrites pour ce projet. Montants en euros (nombres), arrondis au centime à l'affichage.
// Taux d'usure : Banque de France, https://webstat.banque-france.fr/fr/themes/taux-et-cours/taux-de-usure/ (vérifié le 11/12/2026).
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only

export const VERIFIE = '11/12/2026';

const c2 = (x) => Math.round(x * 100) / 100;

// Mensualité constante d'un prêt de capital C, au taux mensuel t, sur n mois.
export function mensualite(C, t, n) {
  if (n <= 0) return 0;
  if (t === 0) return C / n;
  return (C * t) / (1 - (1 + t) ** -n);
}

// Crédit : p = { montant, apport, tauxAnnuel (%), duree (mois, différé compris), differe (mois, intérêts seuls),
//               assurance: { mode: 'pct'|'euros', valeur }, frais (frais de dossier, €) }
export function calculerCredit(p) {
  const C = Math.max(0, (p.montant || 0) - (p.apport || 0));
  const t = (p.tauxAnnuel || 0) / 100 / 12;
  const n = Math.max(1, Math.round(p.duree || 0));
  const d = Math.min(Math.max(0, Math.round(p.differe || 0)), Math.min(12, n - 1));
  const assurance = p.assurance?.mode === 'euros' ? (p.assurance.valeur || 0) : (C * (p.assurance?.valeur || 0)) / 100 / 12;
  const m = mensualite(C, t, n - d);
  const lignes = [];
  let restant = C;
  for (let k = 1; k <= n; k++) {
    const interets = restant * t;
    const echeance = k <= d ? interets : m;
    let capital = echeance - interets;
    if (k === n) capital = restant; // dernier mois : solde exact, sans reste d'arrondi
    restant = Math.max(0, restant - capital);
    lignes.push({ mois: k, echeance: c2(capital + interets), interets: c2(interets), capital: c2(capital), assurance: c2(assurance), total: c2(capital + interets + assurance), restant: c2(restant), differe: k <= d });
  }
  const interets = lignes.reduce((s, l) => s + l.interets, 0);
  const totalAssurance = assurance * n;
  const frais = p.frais || 0;
  // Flux vus de l'emprunteur : il reçoit C − frais, puis paie chaque mois échéance + assurance.
  const teg = tauxEffectif(C - frais, lignes.map((l) => l.echeance + l.assurance));
  return {
    finance: c2(C), mensualite: c2(m), mensualiteAvecAssurance: c2(m + assurance), assuranceMensuelle: c2(assurance),
    echeanceDiffere: d ? c2(C * t + assurance) : null, differe: d, duree: n,
    interets: c2(interets), assurance: c2(totalAssurance), frais: c2(frais),
    coutTotal: c2(interets + totalAssurance + frais),
    totalDecaisse: c2((p.apport || 0) + frais + lignes.reduce((s, l) => s + l.total, 0)),
    teg, lignes,
  };
}

// Leasing (crédit-bail, LOA, LLD) : p = { prix, premierLoyer, duree (nombre de loyers), tauxAnnuel (%), valeurResiduelle, debut (loyer payé en début de mois) }
export function loyerLeasing(P, L0, VR, t, n, debut = false) {
  if (n <= 0) return 0;
  const base = P - L0 - VR * (1 + t) ** -n;
  const loyer = t === 0 ? base / n : (base * t) / (1 - (1 + t) ** -n);
  return debut ? loyer / (1 + t) : loyer;
}

export function calculerLeasing(p) {
  const P = p.prix || 0, L0 = p.premierLoyer || 0, VR = p.valeurResiduelle || 0;
  const t = (p.tauxAnnuel || 0) / 100 / 12;
  const n = Math.max(1, Math.round(p.duree || 0));
  const loyer = loyerLeasing(P, L0, VR, t, n, !!p.debut);
  const lignes = [];
  let encours = P - L0;
  for (let k = 1; k <= n; k++) {
    // Loyer en début de mois : il réduit l'encours avant que les intérêts du mois courent.
    const avant = p.debut ? encours - loyer : encours;
    const interets = avant * t;
    encours = avant + interets - (p.debut ? 0 : loyer);
    lignes.push({ mois: k, loyer: c2(loyer), interets: c2(interets), capital: c2(loyer - interets), restant: c2(Math.max(0, encours)) });
  }
  const loyers = L0 + c2(loyer) * n; // ce qui est vraiment payé : des loyers arrondis au centime
  return {
    loyer: c2(loyer), premierLoyer: c2(L0), duree: n, valeurResiduelle: c2(VR),
    totalLoyers: c2(loyers), totalAvecOption: c2(loyers + VR), cout: c2(loyers + VR - P), lignes,
  };
}

// Comparaison sur la même durée : ce qui sort de la trésorerie, et qui possède le bien à la fin.
export function comparer(credit, leasing) {
  return {
    credit: { decaisse: credit.totalDecaisse, proprietaire: true },
    leasing: { decaisse: leasing.totalLoyers, decaisseAvecOption: leasing.totalAvecOption, proprietaire: false },
    ecart: c2(leasing.totalAvecOption - credit.totalDecaisse),
  };
}

// Taux effectif global annuel (méthode proportionnelle des prêts professionnels : taux mensuel × 12), en %, à 0,001 % près.
// Trouve le taux mensuel i tel que : somme des flux actualisés = montant reçu. Recherche par dichotomie.
export function tauxEffectif(recu, flux) {
  if (recu <= 0 || !flux.length) return null;
  const va = (i) => flux.reduce((s, f, k) => s + f / (1 + i) ** (k + 1), 0);
  let bas = -0.99, haut = 1;
  if (va(0) <= recu) {
    // Remboursé ≤ reçu : taux nul ou négatif. On cherche quand même, entre −99 % et 0.
    haut = 0;
  } else bas = 0;
  for (let k = 0; k < 200; k++) {
    const mil = (bas + haut) / 2;
    if (va(mil) > recu) bas = mil; else haut = mil;
    if (haut - bas < 1e-10) break;
  }
  return Math.round(((bas + haut) / 2) * 12 * 100 * 1000) / 1000 || 0; // « || 0 » : jamais « −0 »
}

// Taux d'usure (Banque de France, chaque trimestre). Pour les prêts aux entreprises, le plafond ne vise que les découverts en compte.
// Aucun chiffre écrit ici : la page de la Banque de France refuse les robots, on ne recopie pas un taux non relu. L'écran donne le lien.
export const USURE = { source: 'https://webstat.banque-france.fr/fr/themes/taux-et-cours/taux-de-usure/' };

// Tableau en CSV (séparateur point-virgule, virgule décimale : s'ouvre tel quel dans Excel en français).
export function enCsv(entete, lignes) {
  const f = (v) => (typeof v === 'number' ? v.toFixed(2).replace('.', ',') : `"${String(v).replace(/"/g, '""')}"`);
  return [entete.map((x) => f(String(x))).join(';'), ...lignes.map((l) => l.map(f).join(';'))].join('\r\n') + '\r\n';
}
