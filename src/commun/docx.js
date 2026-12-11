// Écriture d'un document Word (.docx) minimal à partir des blocs d'un modèle (modeles.js) : XML Office Open, zippé avec fflate (MIT).
// Page A4, marges de 2,5 cm, police Arial 11. Le destinataire, la date et la signature sont décalés à droite comme dans une lettre.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { zipSync, strToU8 } from 'fflate';
import { texteLigne } from './modeles.js';

const echap = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '');

// Retrait à gauche (en vingtièmes de point) des zones placées à droite : 8,5 cm.
const RETRAIT = 4820;

function run(texte, { gras = false } = {}) {
  return `<w:r>${gras ? '<w:rPr><w:b/></w:rPr>' : ''}<w:t xml:space="preserve">${echap(texte)}</w:t></w:r>`;
}

function paragraphe(bloc) {
  const z = bloc.zone;
  const droite = z === 'destinataire' || z === 'lieu-date' || z === 'signature';
  const pPr = [
    z === 'titre' ? '<w:jc w:val="center"/>' : z === 'p' ? '<w:jc w:val="both"/>' : '',
    droite ? `<w:ind w:left="${RETRAIT}"/>` : '',
    `<w:spacing w:before="${z === 'signature' ? 480 : z === 'titre' ? 240 : 0}" w:after="${z === 'titre' ? 360 : 220}" w:line="276" w:lineRule="auto"/>`,
  ].join('');
  const runs = bloc.lignes.map((l, i) => {
    const t = texteLigne(l);
    const br = i ? '<w:r><w:br/></w:r>' : '';
    if (z === 'objet' && i === 0) return br + run('Objet : ', { gras: true }) + run(t, { gras: true });
    if (z === 'titre') return br + run(t.toUpperCase(), { gras: true });
    return br + run(t);
  }).join('');
  return `<w:p><w:pPr>${pPr}</w:pPr>${runs}</w:p>`;
}

export function documentWord(blocs, { titre = 'Document' } = {}) {
  const corps = blocs.map(paragraphe).join('');
  const fichiers = {
    '[Content_Types].xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`,
    '_rels/.rels': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`,
    'word/_rels/document.xml.rels': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    'docProps/core.xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${echap(titre)}</dc:title><dc:language>fr-FR</dc:language></cp:coreProperties>`,
    'word/styles.xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial" w:eastAsia="Arial"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="fr-FR"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="220"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>`,
    'word/document.xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${corps}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1418" w:right="1418" w:bottom="1418" w:left="1418" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`,
  };
  return zipSync(Object.fromEntries(Object.entries(fichiers).map(([k, v]) => [k, strToU8(v)])), { level: 6 });
}
