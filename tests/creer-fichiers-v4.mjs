// Fichiers d'essai de la vague 4 : son WAV de 3 s, export WhatsApp (iPhone et Android), document .docx minimal.
import fs from 'node:fs';
import { zipSync, strToU8 } from 'fflate';
const dir = new URL('./fichiers/', import.meta.url);

const taux = 22050, n = taux * 3, b = Buffer.alloc(44 + n * 2);
b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
b.writeUInt32LE(taux, 24); b.writeUInt32LE(taux * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.sin((2 * Math.PI * 440 * i) / taux) * 8000), 44 + i * 2);
fs.writeFileSync(new URL('son-3s.wav', dir), b);

fs.writeFileSync(new URL('whatsapp-iphone.txt', dir), '[05/12/2026 09:14:02] Léa: Bonjour, le devis est prêt ?\n[05/12/2026 09:20:45] Marc: Oui, je l’envoie ce soir.\nAvec les plans.\n[06/12/2026 18:02:11] Léa: Merci !\n');
fs.writeFileSync(new URL('whatsapp-android.txt', dir), '05/12/2026, 09:14 - Les messages sont chiffrés de bout en bout.\n05/12/2026, 09:15 - Léa: Bonjour\n05/12/2026, 09:16 - Marc: Salut, ça va ?\n');

const x = (s) => strToU8(s);
fs.writeFileSync(new URL('essai.docx', dir), zipSync({
  '[Content_Types].xml': x('<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'),
  '_rels/.rels': x('<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'),
  'word/document.xml': x('<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:rPr><w:b/></w:rPr><w:t>Devis n° 42</w:t></w:r></w:p><w:p><w:r><w:t>Pose de deux fenêtres, fournitures comprises.</w:t></w:r></w:p></w:body></w:document>'),
}));
console.log('ok');
