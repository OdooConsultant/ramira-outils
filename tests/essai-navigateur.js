// Aide aux essais dans un vrai navigateur (servie à part, jamais publiée) : donne des fichiers à l'outil de la page,
// clique, récupère les téléchargements et compte les pages des PDF produits.
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
window.__dl = [];
const orig = HTMLAnchorElement.prototype.click;
HTMLAnchorElement.prototype.click = function () { if (this.download) window.__dl.push({ nom: this.download, href: this.href }); else orig.call(this); };
async function inflate(u8) {
  const ds = new DecompressionStream('deflate'); const w = ds.writable.getWriter(); w.write(u8).catch(() => {}); w.close().catch(() => {});
  const r = ds.readable.getReader(); let out = ''; const dec = new TextDecoder('latin1');
  try { for (;;) { const { value, done } = await r.read(); if (done) break; out += dec.decode(value); } } catch { /* fin */ }
  return out;
}
export async function pagesPdf(bl) {
  const o = new Uint8Array(await bl.arrayBuffer()); const s = new TextDecoder('latin1').decode(o); let txt = s;
  const re = /stream\r?\n/g; let m;
  while ((m = re.exec(s))) { const d = m.index + m[0].length; const f = s.indexOf('endstream', d); if (f < 0) break; txt += await inflate(o.slice(d, f)); }
  return (txt.match(/\/Type\s*\/Page(?![sa-zA-Z])/g) || []).length;
}
export async function donner(noms) {
  const dt = new DataTransfer();
  for (const n of noms) { if (n instanceof File) { dt.items.add(n); continue; } const b = await fetch('/_essais/' + n).then((r) => r.blob()); dt.items.add(new File([b], n, { type: b.type || (n.endsWith('.heic') ? 'image/heic' : '') })); }
  const i = document.querySelector('.ro-app input[type=file]'); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true }));
  await pause(900);
}
export async function essai(noms, re, { attente = 3000, avant } = {}) {
  window.__dl = [];
  if (noms) await donner(noms);
  if (avant) await avant();
  const bs = [...document.querySelectorAll('.ro-app button')];
  const b = bs.find((x) => re.test(x.textContent));
  if (!b) return 'BOUTON ? ' + bs.map((x) => x.textContent.trim()).join(' | ');
  b.click(); await pause(attente);
  const texte = document.querySelector('.ro-app').innerText.slice(0, 700);
  const dl = [...document.querySelectorAll('.ro-app .ro-bouton')].find((x) => /Télécharger|Download/.test(x.textContent));
  if (dl) { dl.click(); await pause(1500); }
  const res = [];
  for (const d of window.__dl) {
    const bl = await fetch(d.href).then((r) => r.blob());
    res.push({ nom: d.nom, taille: bl.size, type: bl.type, pages: d.nom.endsWith('.pdf') ? await pagesPdf(bl) : undefined });
  }
  return JSON.stringify(res) + '\n' + texte;
}
export const reglages = () => document.querySelector('.ro-app').innerText.slice(0, 900);
Object.assign(window, { essai, donner, pagesPdf, pause, reglages });
