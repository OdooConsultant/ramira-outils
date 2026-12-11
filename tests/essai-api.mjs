// Essai réel des 4 API (réseau nécessaire, hors « npm test ») : node tests/essai-api.mjs
// Mêmes adresses que les outils ; vérifie la réponse, la forme lue et l'en-tête CORS pour l'origine https://ramira.fr.
import * as E from '../src/commun/entreprise.js';
import * as R from '../src/commun/rappels.js';
import * as C from '../src/commun/communes.js';
import * as F from '../src/commun/jours-feries.js';
const appel = async (url) => {
  const r = await fetch(url, { headers: { Origin: 'https://ramira.fr', Accept: 'application/json' } });
  return { statut: r.status, cors: r.headers.get('access-control-allow-origin'), json: r.status === 200 ? await r.json() : null };
};
const essais = [
  ['entreprise SIREN', E.urlRecherche({ q: '934806480' }), (j) => E.lireReponse(j).entreprises[0]?.libelleActivite],
  ['entreprise TVA + NAF 2025 + effectif', E.urlRecherche({ q: '552032534' }), (j) => { const e = E.lireReponse(j).entreprises[0]; return `${e.tva} (${e.tvaOrigine}), ${e.activite2025} ${e.libelleActivite2025}, ${e.libelleTranche}`; }],
  ['entreprise nom + lieu', E.urlRecherche({ q: 'boulangerie', actives: true, lieu: E.analyserLieu('79000') }), (j) => `${E.lireReponse(j).total} résultats`],
  ['rappels code-barres', R.urlRappels({ where: R.filtresGtin('3527480143494')[0], limite: 50 }), (j) => R.lireReponse(j).rappels.filter((x) => R.couvreGtin(x, '3527480143494')).length + ' fiche(s)'],
  ['rappels code + lot (fiche 2026-11-0062)', R.urlRappels({ where: R.filtresGtin('3760190831057')[0], limite: 50 }), (j) => R.verdictCode(R.lireReponse(j).rappels, '3760190831057', '446079').verdict],
  ['rappels mots + catégorie', R.urlRappels({ where: R.combiner(R.filtresMots('fromage')[0], R.filtreCategorie('alimentation')) }), (j) => `${R.lireReponse(j).total} rappels`],
  ['rappels derniers', R.urlRappels({}), (j) => R.lireReponse(j).rappels[0]?.publie],
  ['communes CP', C.urlCommunes(C.analyserSaisie('79230')), (j) => C.lireCommunes(j).map((c) => c.nom).join(', ')],
  ['communes nom', C.urlCommunes(C.analyserSaisie('Niort')), (j) => C.lireCommunes(j, { type: 'nom' })[0]?.codesPostaux.join(',')],
  ['communes département', C.urlCommunes(C.analyserSaisie('2A')), (j) => `${j.length} communes`],
  ['fériés Alsace 2027', F.urlFeries('alsace-moselle', 2027), (j) => `${F.lireFeriesApi(j, 2027)?.size} jours`],
];
let ko = 0;
for (const [nom, url, lire] of essais) {
  const r = await appel(url);
  const ok = r.statut === 200 && r.cors && (r.cors === '*' || r.cors === 'https://ramira.fr');
  if (!ok) ko++;
  console.log(`${ok ? 'OK ' : 'KO '} ${nom} : ${r.statut}, CORS ${r.cors} → ${r.json ? lire(r.json) : ''}`);
}
const hors = await appel(F.urlFeries('metropole', 2060));
console.log(`${hors.statut === 404 ? 'OK ' : 'KO '} fériés 2060 hors période : ${hors.statut} (repli sur le calcul local)`);
process.exit(ko ? 1 : 0);
