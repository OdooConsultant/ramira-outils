// Met à jour les règles de calcul de l'URSSAF (src/commun/regles-urssaf.js) depuis le dépôt officiel betagouv/mon-entreprise (MIT).
// Pourquoi pas le paquet npm « modele-social » : sa dernière version (11.1.0, juillet 2026) est en retard sur le simulateur officiel
// (Smic du 1er décembre 2026, correction de la réduction générale). Le dépôt, lui, suit le simulateur en ligne.
//
// Usage :
//   git clone --depth 1 --filter=blob:none --sparse https://github.com/betagouv/mon-entreprise.git <dossier>
//   (cd <dossier> && git sparse-checkout set modele-social)
//   node scripts/maj-regles-urssaf.mjs <dossier>
// Puis : node scripts/controle-taux.mjs (écart avec l'API officielle), npm test, et mise à jour de VERIFIE dans src/commun/salaire.js.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { createRequire } from 'node:module';
// Le paquet déclare un fichier .js qui n'existe pas pour « import » : on passe par sa version CommonJS.
const { getModelFromSource } = createRequire(import.meta.url)('@publicodes/tools/compilation');

const depot = process.argv[2];
if (!depot) { console.error('Usage : node scripts/maj-regles-urssaf.mjs <clone de betagouv/mon-entreprise>'); process.exit(1); }
const regles = getModelFromSource([path.resolve(depot, 'modele-social/règles')], { verbose: false });
const git = (...a) => execFileSync('git', ['-C', depot, ...a], { encoding: 'utf8' }).trim();
const commit = git('log', '-1', '--format=%H');
const date = git('log', '-1', '--format=%cs');
const version = JSON.parse(execFileSync('git', ['-C', depot, 'show', 'HEAD:modele-social/package.json'], { encoding: 'utf8' })).version;
writeFileSync('src/commun/regles-urssaf.js', `// Règles publicodes du système social français, compilées depuis le dépôt officiel de l'URSSAF.
// Source : https://github.com/betagouv/mon-entreprise/tree/${commit}/modele-social (licence MIT, Copyright (c) 2018-2021 beta.gouv.fr).
// Version du modèle : ${version} + modifications non publiées sur npm, commit du ${date}. Fichier généré par scripts/maj-regles-urssaf.mjs : ne pas modifier à la main.
export const SOURCE_REGLES = { commit: '${commit}', date: '${date}', version: '${version}' };
export default /*@__PURE__*/ JSON.parse(${JSON.stringify(JSON.stringify(regles))});
`);
console.log(`src/commun/regles-urssaf.js : ${Object.keys(regles).length} règles, commit ${commit.slice(0, 7)} du ${date}.`);
