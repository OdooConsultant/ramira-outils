# Notices

Ramira outils — Copyright (C) 2026 Ramira (EI Consultant Web), Aiffres, France. Licensed under the GNU Affero General Public License v3.0 only.

## Code reused

- **BentoPDF** — https://github.com/alam00000/bentopdf — AGPL-3.0. Adapted files are in `src/bentopdf/`, each with its origin, copyright and a list of changes.

## Libraries bundled in the build

| Library | Licence | Source |
| --- | --- | --- |
| pdf-lib | MIT | https://github.com/Hopding/pdf-lib |
| fflate | MIT | https://github.com/101arrowz/fflate |
| exifr | MIT | https://github.com/MikeKovarik/exifr |
| qrcode-generator | MIT | https://github.com/kazuhikoarase/qrcode-generator |
| heic2any | MIT | https://github.com/alexcorvi/heic2any |
| libheif (inside heic2any) | LGPL-3.0 | https://github.com/strukturag/libheif |
| PDF.js (pdfjs-dist) | Apache-2.0 | https://github.com/mozilla/pdf.js |
| jsQR | Apache-2.0 | https://github.com/cozmo/jsQR |
| jsdiff (diff) | BSD-3-Clause | https://github.com/kpdecker/jsdiff |
| marked | MIT | https://github.com/markedjs/marked |
| turndown | MIT | https://github.com/mixmark-io/turndown |
| jsonrepair | ISC | https://github.com/josdejong/jsonrepair |
| mammoth.js | BSD-2-Clause | https://github.com/mwilliamson/mammoth.js |
| Papa Parse | MIT | https://github.com/mholt/PapaParse |
| qpdf (WebAssembly build by @neslinesli93/qpdf-wasm, ISC) | Apache-2.0 | https://github.com/qpdf/qpdf |
| publicodes | MIT | https://github.com/publicodes/publicodes |
| @socialgouv/modeles-social 4.257.0 (rules and engine of the Code du travail numérique simulators, French Ministry of Labour) | Apache-2.0 | https://github.com/SocialGouv/code-du-travail-numerique (packages/code-du-travail-modeles) |
| publicodes 1.0.0-beta.60 (engine used by modeles-social) | MIT | https://github.com/publicodes/publicodes |
| date-fns (used by modeles-social) | MIT | https://github.com/date-fns/date-fns |
| URSSAF rules « modele-social » (beta.gouv.fr, compiled into `src/commun/regles-urssaf.js`) | MIT | https://github.com/betagouv/mon-entreprise |

heic2any (with libheif) is shipped as a separate, unmodified file (`dist/lib/heic2any.min.js`), so it can be replaced by another build, as the LGPL allows. Its licence is copied in `dist/lib/`.

The PDF.js worker (`dist/lib/pdf.worker.min.mjs`) and qpdf (`dist/lib/qpdf.js`, `dist/lib/qpdf.wasm`) are also shipped as separate, unmodified files, with their notices in `dist/lib/`.

The barcode encoder (`src/commun/codebarres.js`) is written for this project from the public GS1 and ISO/IEC 15417 specifications.

The URSSAF rules are compiled from the official repository by `scripts/maj-regles-urssaf.mjs` (source commit written in the file header).

## Data

« Ma convention collective en clair » (`src/outils/convention-collective.js`, data in `donnees/conventions/`):
- notice periods and severance pay rules come from @socialgouv/modeles-social (Apache-2.0), read with its own engine by `scripts/conventions/preparer.mjs`; each figure keeps the article reference given by the Ministry;
- the per-agreement answers are taken from code.travail.gouv.fr (French Ministry of Labour). The site states: « Sauf mention explicite de propriété intellectuelle détenue par des tiers, les contenus de ce site sont proposés sous licence etalab-2.0 » (Licence Ouverte 2.0, read on 11/12/2026). Source, update date and link are shown next to each answer. Fetched by `scripts/conventions/recuperer-cdtn.mjs`.

Test-only dependencies (not shipped): esbuild (MIT), @xmldom/xmldom (MIT), @publicodes/tools (MIT).
