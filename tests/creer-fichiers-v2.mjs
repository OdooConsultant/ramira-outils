// Fichiers d'essai de la vague 2 : PDF protégé (mot de passe « essai-2026 ») et image d'un QR code.
// Usage : node tests/creer-fichiers-v2.mjs
import { createRequire } from 'node:module';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { matrice } from '../src/commun/qr.js';
const require = createRequire(import.meta.url);
const Module = require('@neslinesli93/qpdf-wasm');

const q = await Module({ locateFile: () => new URL('../node_modules/@neslinesli93/qpdf-wasm/dist/qpdf.wasm', import.meta.url).pathname.replace(/^\/(\w:)/, '$1') });
q.FS.writeFile('/in.pdf', fs.readFileSync('tests/fichiers/essai-a.pdf'));
q.callMain(['--encrypt', 'essai-2026', 'essai-2026', '256', '--', '/in.pdf', '/out.pdf']);
fs.writeFileSync('tests/fichiers/protege-essai-2026.pdf', q.FS.readFile('/out.pdf'));

// PNG d'un QR (lien de démonstration), 8 px par module, marge 4 modules, sur fond gris clair pour faire « photo ».
const m = matrice('https://www.exemple.fr/menu?table=12', 'M');
const n = m.n, e = 8, marge = 4 * e, cote = n * e + 2 * marge + 40;
const lignes = [];
for (let y = 0; y < cote; y++) {
  const l = Buffer.alloc(1 + cote * 3, 0xee);
  l[0] = 0;
  for (let x = 0; x < cote; x++) {
    const mx = Math.floor((x - marge - 20) / e), my = Math.floor((y - marge - 20) / e);
    const dedans = mx >= 0 && my >= 0 && mx < n && my < n;
    const zoneQr = x >= 20 && y >= 20 && x < cote - 20 && y < cote - 20;
    const v = dedans && m.sombre(my, mx) ? 0x10 : zoneQr ? 0xff : 0xdd;
    l[1 + x * 3] = l[2 + x * 3] = l[3 + x * 3] = v;
  }
  lignes.push(l);
}
const crc = (b) => { let c, t = []; for (let k = 0; k < 256; k++) { c = k; for (let j = 0; j < 8; j++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[k] = c >>> 0; } let r = 0xffffffff; for (const x of b) r = t[(r ^ x) & 0xff] ^ (r >>> 8); return (r ^ 0xffffffff) >>> 0; };
const bloc = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(cote, 0); ihdr.writeUInt32BE(cote, 4); ihdr[8] = 8; ihdr[9] = 2;
fs.writeFileSync('tests/fichiers/qr-essai.png', Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), bloc('IHDR', ihdr), bloc('IDAT', zlib.deflateSync(Buffer.concat(lignes))), bloc('IEND', Buffer.alloc(0))]));
console.log('protege-essai-2026.pdf et qr-essai.png écrits');
