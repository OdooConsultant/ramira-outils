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

heic2any (with libheif) is shipped as a separate, unmodified file (`dist/lib/heic2any.min.js`), so it can be replaced by another build, as the LGPL allows. Its licence is copied in `dist/lib/`.

Test-only dependencies (not shipped): esbuild (MIT), @xmldom/xmldom (MIT), jsqr (Apache-2.0).
