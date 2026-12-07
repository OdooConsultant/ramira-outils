// Fichiers d'essai de la vague 3 : formulaire PDF, CSV en Windows-1252, ZIP.
import fs from 'node:fs';
import { PDFDocument } from 'pdf-lib';
import { zipSync, strToU8 } from 'fflate';

const doc = await PDFDocument.create();
const p = doc.addPage([595, 842]);
const f = doc.getForm();
const nom = f.createTextField('identite.nom'); nom.addToPage(p, { x: 50, y: 750, width: 300, height: 24 });
const ville = f.createTextField('identite.ville'); ville.addToPage(p, { x: 50, y: 700, width: 300, height: 24 });
const ok = f.createCheckBox('accord'); ok.addToPage(p, { x: 50, y: 650, width: 18, height: 18 });
const choix = f.createDropdown('statut'); choix.addOptions(['Salarié', 'Indépendant', 'Retraité']); choix.addToPage(p, { x: 50, y: 600, width: 200, height: 24 });
fs.writeFileSync(new URL('./fichiers/formulaire-essai.pdf', import.meta.url), await doc.save());

// « Café;Prix\nCrème brûlée;4,50\nCode;007 » en Windows-1252 (é = 0xE9, è = 0xE8, û = 0xFB).
const texte = 'Produit;Prix;Code\r\nCafé;2,50;007\r\nCrème brûlée;4,50;79000\r\n';
const octets = Uint8Array.from([...texte].map((c) => ({ 'é': 0xe9, 'è': 0xe8, 'û': 0xfb })[c] ?? c.charCodeAt(0)));
fs.writeFileSync(new URL('./fichiers/essai-1252.csv', import.meta.url), octets);

fs.writeFileSync(new URL('./fichiers/essai.zip', import.meta.url), zipSync({ 'a.txt': strToU8('bonjour'), 'dossier/b.txt': strToU8('deux') }));
console.log('ok');
