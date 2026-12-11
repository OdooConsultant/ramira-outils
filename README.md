# Ramira outils

Free file tools that run entirely in the browser: no upload, no account, no ads.
They power the free tools pages of [ramira.fr](https://ramira.fr/en/tools/) (French: [ramira.fr/outils](https://ramira.fr/outils/)).

Outils gratuits qui tournent entièrement dans le navigateur : aucun envoi de fichier, aucun compte, aucune publicité.

## Tools

| Tool | What it does |
| --- | --- |
| `verifier-factur-x` | Finds the XML inside a Factur-X / ZUGFeRD PDF, reads its profile and runs EN 16931 checks (totals, VAT, SIREN, IBAN…). Not a replacement for the official Schematron. |
| `lire-facture-xml` | Shows a CII or UBL e-invoice as a readable invoice, ready to print. |
| `salaire-brut-net` | Gross to net salary and employer cost, with the official URSSAF rules (publicodes). French only. |
| `simulateur-credit-professionnel` | Business loan or leasing payment, comparison, amortization table in PDF or CSV. French only. |
| `calendrier-fiscal-entreprise` | Tax and social deadlines by legal status, with official sources, as an .ics file. French only. |
| `lettre-relance-facture-impayee` | Payment reminders and formal notice, with late fees, in PDF or Word. French only. |
| `fusionner-pdf` | Merges several PDFs in the chosen order. |
| `diviser-pdf` | Extracts pages, splits every page, or every N pages. |
| `compresser-pdf` | Re-encodes the images of a PDF (JPEG and 8-bit RGB/Gray). Keeps the original when no gain. |
| `images-en-pdf` | JPG, PNG, WebP or HEIC images into one PDF. |
| `heic-en-jpg` | iPhone HEIC photos to JPG. |
| `retirer-gps-photo` | Removes the GPS position of a JPEG without re-compressing it. |
| `compresser-image` | Compresses and resizes images. |
| `generateur-qr-code` | QR codes in PNG or SVG. The code holds your text directly: it never expires. |

## Build

```sh
npm install
npm run build   # dist/ : one ES module per tool, shared chunks in dist/partage/, styles in dist/outils.css
npm test        # node --test on fictitious test files (tests/fichiers/)
```

Each page provides `<div data-outil="slug">` and the strings in `<script type="application/json" id="outil-textes">`, then loads `dist/<slug>.js`.
Heavy libraries (pdf-lib, heic2any) load only when a file is chosen.

## Licence

AGPL-3.0-only. See [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md).

The PDF tools reuse code from [BentoPDF](https://github.com/alam00000/bentopdf) (AGPL-3.0). Files taken from BentoPDF keep their copyright notice and list their changes at the top (`src/bentopdf/`).
