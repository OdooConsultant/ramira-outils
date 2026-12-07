// qpdf (Apache-2.0) compilé en WebAssembly (@neslinesli93/qpdf-wasm, ISC) : chiffrer ou retirer un mot de passe.
// Servi tel quel dans lib/qpdf.js + lib/qpdf.wasm, chargé seulement au clic. Tout reste dans le navigateur.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only

const racineOutils = () => import.meta.url.replace(/(partage\/)?[^/]*$/, '');
let promesse = null;

function chargerScript() {
  if (window.Module && typeof window.Module === 'function') return Promise.resolve(window.Module);
  if (!promesse) {
    promesse = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = new URL('lib/qpdf.js', racineOutils()).href;
      s.onload = () => (typeof window.Module === 'function' ? resolve(window.Module) : reject(new Error('qpdf')));
      s.onerror = () => { promesse = null; reject(new Error('qpdf')); };
      document.head.append(s);
    });
  }
  return promesse;
}

// Lance qpdf avec des arguments ; entrée /in.pdf, sortie /out.pdf. Une nouvelle instance à chaque fois (mémoire propre).
export async function qpdf(octets, args) {
  const fabrique = await chargerScript();
  const wasm = new URL('lib/qpdf.wasm', racineOutils()).href;
  const messages = [];
  // Cette version de qpdf écrit ses messages dans la console (liée à la création) : on l'écoute pendant tout l'appel.
  const [log, err] = [console.log, console.error];
  console.log = (...m) => messages.push(m.join(' '));
  console.error = (...m) => messages.push(m.join(' '));
  try {
  const q = await fabrique({ locateFile: () => wasm, print: (m) => messages.push(m), printErr: (m) => messages.push(m), noExitRuntime: true });
  q.FS.writeFile('/in.pdf', new Uint8Array(octets));
  let code;
  try {
    code = q.callMain([...args.map((a) => a.replace('{in}', '/in.pdf').replace('{out}', '/out.pdf'))]);
  } catch (e) {
    code = typeof e?.status === 'number' ? e.status : 2;
  }
  // qpdf : 0 = bon, 3 = bon avec avertissements, 2 = erreur.
  if (code !== 0 && code !== 3) {
    const erreur = new Error(messages.join('\n') || 'qpdf');
    erreur.sortie = messages.join('\n');
    if (/invalid password/i.test(erreur.sortie)) erreur.code = 'mot_de_passe_faux';
    throw erreur;
  }
  return q.FS.readFile('/out.pdf');
  } finally {
    console.log = log; console.error = err;
  }
}
