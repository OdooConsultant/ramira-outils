// Fabrique le fichier de données des échéances d'une année (src/commun/echeances-<année>.js) et la liste à relire
// (A_RELIRE_DATES_<année>.md), à partir des règles officielles écrites ci-dessous, avec leur source.
// Les dates sont écrites en clair dans le fichier de données : le porteur les relit une par une avant la mise en ligne.
// Usage : node scripts/generer-echeances.mjs 2027
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { writeFileSync } from 'node:fs';
import { reporter, nemeJourOuvreApres, ajouterJours, dernierJourDuMois } from '../src/commun/echeances.js';

const A = Number(process.argv[2] || 2027);
const VERIFIE = '11/12/2026';
const p2 = (n) => String(n).padStart(2, '0');
const d = (m, j, a = A) => `${a}-${p2(m)}-${p2(j)}`;
const de = (x) => (/^[aeiouyéèh]/i.test(x) ? `d’${x}` : `de ${x}`);
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

export const SOURCES = {
  calendrier: 'https://www.impots.gouv.fr/professionnel/calendrier-fiscal',
  tva: 'https://entreprendre.service-public.gouv.fr/vosdroits/F23566',
  is: 'https://entreprendre.service-public.gouv.fr/vosdroits/F23575',
  cfe: 'https://entreprendre.service-public.gouv.fr/vosdroits/F23547',
  vehicules: 'https://entreprendre.service-public.gouv.fr/vosdroits/F22203',
  micro: 'https://www.autoentrepreneur.urssaf.fr/',
  microSp: 'https://entreprendre.service-public.gouv.fr/vosdroits/F36232',
  factureElectronique: 'https://www.impots.gouv.fr/professionnel/questions/partir-de-quand-suis-je-concerne-par-la-reforme-de-la-facturation',
};

const liste = [];
// legal : date prévue par la règle ; reportable : la date glisse au jour ouvré suivant si elle tombe un week-end ou un jour férié.
function ajouter(e) {
  const r = e.reportable === false ? { date: e.legal, reporte: null } : reporter(e.legal);
  liste.push({ ...e, date: r.date, reporte: r.reporte ? r.reporte.raison : null });
}

// ---------- Micro-entrepreneur : déclaration et paiement du chiffre d'affaires à l'URSSAF
for (let m = 1; m <= 12; m++) {
  // Chiffre d'affaires du mois m−1, déclaré au plus tard le dernier jour du mois m.
  const periode = m === 1 ? `décembre ${A - 1}` : `${MOIS[m - 2]} ${A}`;
  ajouter({ id: `micro-mois-${p2(m)}`, legal: dernierJourDuMois(A, m), pour: { formes: ['micro'], micro: 'mensuel' },
    titre: `URSSAF : chiffre d’affaires ${de(periode)}`, detail: 'Déclarez et payez vos cotisations sur autoentrepreneur.urssaf.fr. Même à 0 €.',
    regle: 'Au plus tard le dernier jour du mois qui suit le mois déclaré.', source: SOURCES.micro });
}
for (const [m, j, periode] of [[1, 31, `octobre à décembre ${A - 1}`], [4, 30, `janvier à mars ${A}`], [7, 31, `avril à juin ${A}`], [10, 31, `juillet à septembre ${A}`]]) {
  ajouter({ id: `micro-trim-${p2(m)}`, legal: d(m, j), pour: { formes: ['micro'], micro: 'trimestriel' },
    titre: `URSSAF : chiffre d’affaires ${de(periode)}`, detail: 'Déclarez et payez vos cotisations sur autoentrepreneur.urssaf.fr. Même à 0 €.',
    regle: 'Au plus tard le dernier jour du mois qui suit le trimestre (31 janvier, 30 avril, 31 juillet, 31 octobre).', source: SOURCES.micro });
}

// ---------- TVA au réel normal : déclaration et paiement entre le 15 et le 24 du mois suivant (date exacte dans l'espace professionnel)
for (let m = 1; m <= 12; m++) {
  const periode = m === 1 ? `décembre ${A - 1}` : `${MOIS[m - 2]} ${A}`;
  ajouter({ id: `tva-mois-${p2(m)}`, legal: d(m, 15), pour: { tva: ['mensuel'] },
    titre: `TVA : déclaration ${de(periode)}`, detail: 'Entre le 15 et le 24 du mois. Votre jour exact est dans votre espace professionnel sur impots.gouv.fr. On vous prévient dès le 15.',
    regle: 'Entre le 15 et le 24 du mois qui suit, à la date fixée pour votre entreprise.', source: SOURCES.tva });
}
for (const [m, periode] of [[1, `octobre à décembre ${A - 1}`], [4, `janvier à mars ${A}`], [7, `avril à juin ${A}`], [10, `juillet à septembre ${A}`]]) {
  ajouter({ id: `tva-trim-${p2(m)}`, legal: d(m, 15), pour: { tva: ['trimestriel'] },
    titre: `TVA : déclaration ${de(periode)}`, detail: 'Déclaration trimestrielle (moins de 4 000 € de TVA par an). Entre le 15 et le 24 du mois. Votre jour exact est dans votre espace professionnel.',
    regle: 'Réel normal, TVA annuelle de moins de 4 000 € : déclaration chaque trimestre, entre le 15 et le 24 du mois qui suit.', source: SOURCES.tva });
}
// Fin du régime simplifié au 1er janvier 2027 : la dernière CA12 (année 2026) se dépose en mai 2027.
const ca12 = nemeJourOuvreApres(d(5, 1), 2);
ajouter({ id: 'tva-ca12', legal: ca12, reportable: false, pour: { ancienRsi: true },
  titre: `TVA : dernière déclaration annuelle CA12 (année ${A - 1})`, detail: `Le régime simplifié de TVA disparaît le 1er janvier ${A}. Cette CA12 solde l’année ${A - 1}.`,
  regle: 'Au plus tard le 2e jour ouvré suivant le 1er mai (exercice clos le 31 décembre).', source: SOURCES.tva });

// ---------- Impôt sur les sociétés (exercice clos le 31 décembre)
for (const [m, n] of [[3, 1], [6, 2], [9, 3], [12, 4]]) {
  ajouter({ id: `is-acompte-${n}`, legal: d(m, 15), pour: { formes: ['societe'] },
    titre: `Impôt sur les sociétés : acompte n° ${n}`, detail: 'Relevé n° 2571, payé en ligne. Pas d’acompte si l’IS de l’an dernier est sous 3 000 € ou la 1re année.',
    regle: 'Acomptes à date fixe : 15 mars, 15 juin, 15 septembre et 15 décembre.', source: SOURCES.is });
}
ajouter({ id: 'is-solde', legal: d(5, 15), pour: { formes: ['societe'], cloture: 12 },
  titre: `Impôt sur les sociétés : solde de l’année ${A - 1}`, detail: 'Relevé n° 2572, payé en ligne.',
  regle: 'Le 15 du 4e mois qui suit la clôture : le 15 mai pour un exercice clos le 31 décembre.', source: SOURCES.is });
const liasse = ajouterJours(nemeJourOuvreApres(d(5, 1), 2), 15);
ajouter({ id: 'is-liasse', legal: liasse, reportable: false, pour: { formes: ['societe'], cloture: 12 },
  titre: `Déclaration de résultat de l’année ${A - 1} (n° 2065 et annexes)`, detail: 'Date avec les 15 jours de plus donnés à ceux qui déclarent en ligne.',
  regle: 'Au plus tard le 2e jour ouvré suivant le 1er mai, plus 15 jours calendaires pour la télédéclaration.', source: SOURCES.is });
ajouter({ id: 'ei-liasse', legal: liasse, reportable: false, pour: { formes: ['ei'] },
  titre: `Déclaration de résultat de l’année ${A - 1} (n° 2031 ou 2035)`, detail: 'Bénéfices industriels et commerciaux : 2031. Bénéfices non commerciaux : 2035. Date avec les 15 jours de plus pour la déclaration en ligne.',
  regle: 'Même date que la déclaration de résultat des sociétés : 2e jour ouvré suivant le 1er mai, plus 15 jours calendaires.', source: SOURCES.calendrier });

// ---------- Cotisation foncière des entreprises (CFE)
ajouter({ id: 'cfe-acompte', legal: d(6, 15), pour: { cfeAcompte: true },
  titre: 'CFE : acompte de 50 %', detail: `Seulement si votre CFE ${A - 1} a atteint 3 000 €. Avis dans votre espace professionnel.`,
  regle: 'Acompte de la moitié de la CFE de l’année précédente si elle a atteint 3 000 €, payable avant la mi-juin.', source: SOURCES.cfe });
ajouter({ id: 'cfe-solde', legal: d(12, 15), pour: {},
  titre: 'CFE : paiement du solde', detail: 'Avis à lire dans votre espace professionnel. Pas de CFE l’année de la création.',
  regle: 'Au plus tard le 15 décembre ; reporté au 1er jour ouvrable suivant si besoin.', source: SOURCES.cfe });

// ---------- DSN : le 5 (50 salariés et plus) ou le 15 (moins de 50) du mois suivant la paie
for (const [jour, cle, qui] of [[5, 'plus50', '50 salariés et plus'], [15, 'moins50', 'moins de 50 salariés']]) {
  for (let m = 1; m <= 12; m++) {
    const periode = m === 1 ? `décembre ${A - 1}` : `${MOIS[m - 2]} ${A}`;
    ajouter({ id: `dsn-${cle}-${p2(m)}`, legal: d(m, jour), pour: { salaries: cle },
      titre: `DSN : paie ${de(periode)}`, detail: `Déclaration sociale nominative et paiement des cotisations (${qui}).`,
      regle: `Le ${jour} du mois qui suit la paie (${qui}), reporté au jour ouvré suivant.`, source: SOURCES.calendrier });
  }
}

// ---------- Taxes annuelles sur les véhicules de tourisme des sociétés (année précédente)
ajouter({ id: 'vehicules-janvier', legal: d(1, 15), pour: { formes: ['societe'], vehicules: true, ancienRsi: false },
  titre: `Taxes sur les véhicules de tourisme (année ${A - 1})`, detail: 'Annexe n° 3310-A, avec la déclaration de TVA déposée en janvier (entre le 15 et le 24, jour exact dans votre espace professionnel).',
  regle: 'Réel normal ou non redevable de la TVA : annexe 3310-A déposée en ligne au cours du mois de janvier.', source: SOURCES.vehicules });
ajouter({ id: 'vehicules-mai', legal: ca12, reportable: false, pour: { formes: ['societe'], vehicules: true, ancienRsi: true },
  titre: `Taxes sur les véhicules de tourisme (année ${A - 1})`, detail: 'Formulaire n° 3517, avec la dernière CA12.',
  regle: 'Régime simplifié : avec la déclaration annuelle CA12, début mai.', source: SOURCES.vehicules });

// ---------- Facture électronique
ajouter({ id: 'facture-electronique', legal: d(9, 1), reportable: false, pour: {},
  titre: 'Facture électronique : vos factures partent au format électronique', detail: 'PME, TPE et micro-entreprises : émission des factures électroniques et transmission des données (e-reporting) par une plateforme agréée.',
  regle: 'Obligation d’émettre pour les PME et les micro-entreprises au 1er septembre 2027.', source: SOURCES.factureElectronique });

liste.sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));

const js = `// Échéances fiscales et sociales de ${A}. Fichier de données fabriqué par scripts/generer-echeances.mjs (règles + sources) le ${VERIFIE}.
// Chaque date est à relire par le porteur sur la source citée avant la mise en ligne : voir A_RELIRE_DATES_${A}.md.
// legal = date de la règle ; date = date retenue (après report d'un week-end ou d'un jour férié en métropole) ; reporte = raison du report.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
export const ANNEE = ${A};
export const VERIFIE = '${VERIFIE}';
export const RELU_PAR_LE_PORTEUR = false; // passe à true quand toutes les lignes d'A_RELIRE_DATES_${A}.md sont cochées
export const ECHEANCES = ${JSON.stringify(liste, null, 1).replace(/\n\s*/g, ' ').replace(/\}, \{/g, '},\n  {').replace(/^\[ /, '[\n  ').replace(/ \]$/, ',\n]')};
`;
writeFileSync(`src/commun/echeances-${A}.js`, js);

const jourSemaine = (x) => new Date(`${x}T00:00:00Z`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const qui = (p) => [p.formes?.join(', '), p.micro && `micro ${p.micro}`, p.tva && `TVA ${p.tva.join(', ')}`, p.salaries && `salariés ${p.salaries}`,
  p.vehicules && 'véhicules de tourisme', p.cfeAcompte && 'CFE ≥ 3 000 €', p.ancienRsi === true && 'ex-régime simplifié', p.ancienRsi === false && 'pas ex-régime simplifié', p.cloture && 'clôture au 31/12'].filter(Boolean).join(' · ') || 'tous';
const md = [`# Dates ${A} à relire avant la mise en ligne`, '',
  `Outil : calendrier-fiscal-entreprise. Fichier de données : \`src/commun/echeances-${A}.js\` (fabriqué par \`node scripts/generer-echeances.mjs ${A}\`).`,
  `Les dates viennent des règles officielles citées. Le calendrier fiscal ${A} d'impots.gouv.fr n'était pas encore publié le ${VERIFIE} : il montrait seulement décembre ${A - 1}.`,
  'Relisez chaque ligne sur la source. Cochez-la quand elle est juste. Si une date est fausse, notez la bonne date à côté : Claude corrige la règle et refait le fichier.',
  `Quand tout est coché, passez \`RELU_PAR_LE_PORTEUR\` à \`true\` dans le fichier de données.`, '',
  '## Points à trancher en premier', '',
  `1. **Report au jour ouvré suivant** : appliqué à toutes les dates de paiement (URSSAF des micro, TVA, IS, CFE, DSN). Le site impots.gouv le fait (DSN du 5 décembre 2026 affichée le 7). Pour l'URSSAF des micro, le report est supposé : à vérifier sur autoentrepreneur.urssaf.fr (le site refuse les robots).`,
  `2. **Fin du régime simplifié de TVA au 1er janvier ${A}** (service-public F23566, vérifié le 6 novembre 2026) : plus d'acomptes de juillet et décembre en ${A}. Les anciens du régime simplifié passent au réel normal (mensuel, ou trimestriel sous 4 000 € de TVA par an) et déposent une dernière CA12 en mai ${A}.`,
  `3. **TVA au réel normal** : la date exacte est entre le 15 et le 24, propre à chaque entreprise. L'outil met l'alerte le 15 (reporté si besoin) et le dit.`,
  `4. **CFE, acompte** : la page service-public donne « du 26 mai au 16 juin » pour ${A - 1}. L'outil met le 15 juin ${A}. À relire.`,
  `5. **Déclaration de revenus des micro et des EI (2042-C-PRO)** : non mise dans l'outil, la date dépend du département et sort au printemps.`, '',
  '## Liste des dates', '', '| ✓ | Date retenue | Date de la règle | Échéance | Pour qui | Règle | Source |', '| --- | --- | --- | --- | --- | --- | --- |',
  ...liste.map((e) => `| ☐ | ${jourSemaine(e.date)} | ${e.legal}${e.reporte ? ` (reportée : ${e.reporte})` : ''} | ${e.titre} | ${qui(e.pour)} | ${e.regle} | ${e.source} |`),
  '', `${liste.length} dates.`, ''].join('\n');
writeFileSync(`A_RELIRE_DATES_${A}.md`, md);
console.log(`${liste.length} échéances écrites dans src/commun/echeances-${A}.js et A_RELIRE_DATES_${A}.md`);
