// Construit les outils : un module par outil (ESM, découpé), bibliothèques chargées à la demande.
// Sortie : dist/ (copiée ensuite dans le site par ramira-site/scripts/importer-outils.mjs).
import { build } from 'esbuild';
import { readdirSync, mkdirSync, copyFileSync, rmSync, writeFileSync, readFileSync } from 'node:fs';

rmSync('dist', { recursive: true, force: true });
mkdirSync('dist/lib', { recursive: true });
const outils = readdirSync('src/outils').filter((f) => f.endsWith('.js')).map((f) => `src/outils/${f}`);
await build({
  entryPoints: outils, outdir: 'dist', bundle: true, splitting: true, format: 'esm', minify: true,
  target: ['es2022'], chunkNames: 'partage/[name]-[hash]', legalComments: 'linked', logLevel: 'info',
});
copyFileSync('src/outils.css', 'dist/outils.css');
// heic2any (MIT) contient libheif (LGPL-3.0) : servi tel quel, dans un fichier à part, avec sa licence.
copyFileSync('node_modules/heic2any/dist/heic2any.min.js', 'dist/lib/heic2any.min.js');
copyFileSync('node_modules/heic2any/LICENSE.md', 'dist/lib/heic2any.LICENSE.txt');
writeFileSync('dist/lib/libheif.NOTICE.txt', 'heic2any.min.js embarque libheif (https://github.com/strukturag/libheif), LGPL-3.0. Fichier servi tel quel, non modifié. Source de heic2any : https://github.com/alexcorvi/heic2any (MIT).' + String.fromCharCode(10));
// pdf.js (Apache-2.0) : le « worker » est un fichier à part, chargé par pdfjs.js.
copyFileSync('node_modules/pdfjs-dist/build/pdf.worker.min.mjs', 'dist/lib/pdf.worker.min.mjs');
copyFileSync('node_modules/pdfjs-dist/LICENSE', 'dist/lib/pdfjs.LICENSE.txt');
// qpdf (Apache-2.0) compilé en WebAssembly par @neslinesli93/qpdf-wasm (ISC) : servi tel quel.
copyFileSync('node_modules/@neslinesli93/qpdf-wasm/dist/qpdf.js', 'dist/lib/qpdf.js');
copyFileSync('node_modules/@neslinesli93/qpdf-wasm/dist/qpdf.wasm', 'dist/lib/qpdf.wasm');
writeFileSync('dist/lib/qpdf.NOTICE.txt', 'qpdf.js et qpdf.wasm : qpdf (https://github.com/qpdf/qpdf, Apache-2.0) compilé en WebAssembly par @neslinesli93/qpdf-wasm (https://github.com/neslinesli93/qpdf-wasm, ISC). Fichiers servis tels quels.' + String.fromCharCode(10));
writeFileSync('dist/LICENSE.txt', readFileSync('LICENSE'));
// « Ma convention collective en clair » : une fiche JSON par convention (préparée par scripts/conventions/preparer.mjs),
// lue par l'outil quand la personne change de convention, et par ramira-site pour ses pages.
mkdirSync('dist/conventions', { recursive: true });
for (const f of readdirSync('donnees/conventions/generees').filter((x) => /^(\d+|loi|exemples)\.json$/.test(x))) copyFileSync(`donnees/conventions/generees/${f}`, `dist/conventions/${f}`);
const { CONVENTIONS } = await import('./conventions/liste.mjs');
writeFileSync('dist/conventions/liste.json', JSON.stringify(CONVENTIONS.map(({ idcc, slug, nom, secteur }) => ({ idcc, slug, nom, secteur }))));
writeFileSync('dist/conventions/LISEZMOI.txt', 'Données : règles des simulateurs du Code du travail numérique (@socialgouv/modeles-social, Apache-2.0) et réponses du ministère du Travail (code.travail.gouv.fr, Licence Ouverte 2.0 / etalab-2.0). Préparées par ramira-outils/scripts/conventions.' + String.fromCharCode(10));
writeFileSync('dist/version.json', JSON.stringify({ construit: new Date().toISOString(), outils: outils.length }, null, 2));
