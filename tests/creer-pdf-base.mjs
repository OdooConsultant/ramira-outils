// Crée des PDF d'essai simples (données fictives) pour tester les outils.
import fs from 'node:fs';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
const dossier = new URL('./fichiers/', import.meta.url);
async function pdf(nom, pages, titre) {
  const d = await PDFDocument.create();
  const f = await d.embedFont(StandardFonts.Helvetica);
  for (let i = 1; i <= pages; i++) {
    const p = d.addPage([595, 842]);
    p.drawText(`${titre} - page ${i}/${pages}`, { x: 60, y: 760, size: 22, font: f, color: rgb(0.08, 0.33, 0.18) });
    p.drawText('Document d essai fictif pour les outils Ramira.', { x: 60, y: 720, size: 12, font: f });
  }
  fs.writeFileSync(new URL(nom, dossier), await d.save({ useObjectStreams: false }));
}
await pdf('essai-a.pdf', 3, 'Essai A');
await pdf('essai-b.pdf', 2, 'Essai B');
await pdf('facture-base.pdf', 1, 'Facture FA-2026-0042 (fictive)');
console.log('ok');
// PDF avec une grande photo (pour la compression).
{
  const d = await PDFDocument.create();
  const jpg = await d.embedJpg(fs.readFileSync(new URL('photo-gps.jpg', dossier)));
  const p = d.addPage([595, 842]);
  p.drawImage(jpg, { x: 20, y: 300, width: 555, height: 370 });
  fs.writeFileSync(new URL('pdf-avec-photo.pdf', dossier), await d.save());
}
