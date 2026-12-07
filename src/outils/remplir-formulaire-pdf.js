// Remplir un formulaire PDF (champs AcroForm) avec pdf-lib : texte, cases, listes, boutons radio. Option : figer les champs.
// Les formulaires XFA (anciens formulaires Adobe dynamiques) ne sont pas pris en charge : l'outil le dit.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, monterOutilFichiers, el, caseACocher, nomSans, erreurVisiteur } from '../commun/commun.js';

const t = creerT(lireTextes());
let n = 0;

async function ouvrir(f) {
  const lib = await import('pdf-lib');
  const doc = await lib.PDFDocument.load(await f.arrayBuffer(), { updateMetadata: false });
  const form = doc.getForm();
  const xfa = form.acroForm.dict.has(lib.PDFName.of('XFA'));
  return { lib, doc, form, champs: form.getFields(), xfa };
}

monterOutilFichiers(document.querySelector('[data-outil]'), {
  cle: 'remplir-formulaire-pdf', t, accepte: '.pdf,application/pdf',
  reglages(boite, [f]) {
    const zone = el('div', { class: 'ro-formulaire' }, el('p', { class: 'ro-aide', texte: t('zone.lecture_pages') }));
    boite.append(zone);
    const figer = caseACocher(boite, { libelle: t('outil.figer') });
    const valeurs = new Map();
    let total = 0;
    ouvrir(f).then(({ lib, champs, xfa }) => {
      zone.replaceChildren();
      total = champs.length;
      if (xfa) zone.append(el('p', { class: 'ro-erreur-locale', texte: t('outil.xfa') }));
      if (!champs.length) { zone.append(el('p', { class: 'ro-erreur-locale', texte: t('outil.aucun_champ') })); return; }
      zone.append(el('p', { class: 'ro-etiquette', texte: t('outil.champs', { n: champs.length }) }));
      for (const c of champs) {
        const nom = c.getName();
        const id = `ro-ff${++n}`;
        const libelle = nom.split('.').pop().replace(/[_\[\]0-9]+$/g, '').replace(/[_]+/g, ' ') || nom;
        let saisie = null;
        if (c instanceof lib.PDFTextField) {
          const multi = c.isMultiline();
          saisie = el(multi ? 'textarea' : 'input', { id, class: `ro-champ${multi ? ' ro-texte' : ''}`, ...(multi ? { rows: '3' } : {}), ...(c.getMaxLength() ? { maxlength: String(c.getMaxLength()) } : {}) });
          saisie.value = c.getText() || '';
          valeurs.set(nom, () => ({ type: 'texte', v: saisie.value }));
        } else if (c instanceof lib.PDFCheckBox) {
          saisie = el('input', { id, type: 'checkbox', class: 'ro-case' });
          saisie.checked = c.isChecked();
          valeurs.set(nom, () => ({ type: 'case', v: saisie.checked }));
        } else if (c instanceof lib.PDFDropdown || c instanceof lib.PDFOptionList) {
          saisie = el('select', { id, class: 'ro-champ' }, el('option', { value: '', texte: '—' }), ...c.getOptions().map((o) => el('option', { value: o, texte: o })));
          saisie.value = c.getSelected()[0] || '';
          valeurs.set(nom, () => ({ type: 'liste', v: saisie.value }));
        } else if (c instanceof lib.PDFRadioGroup) {
          saisie = el('select', { id, class: 'ro-champ' }, el('option', { value: '', texte: '—' }), ...c.getOptions().map((o) => el('option', { value: o, texte: o })));
          saisie.value = c.getSelected() || '';
          valeurs.set(nom, () => ({ type: 'radio', v: saisie.value }));
        } else continue;
        if (c.isReadOnly()) saisie.disabled = true;
        const bloc = c instanceof lib.PDFCheckBox
          ? el('div', { class: 'ro-case-bloc' }, saisie, el('label', { for: id, texte: libelle, title: nom }))
          : el('div', { class: 'ro-champ-bloc' }, el('label', { for: id, class: 'ro-etiquette', texte: libelle, title: nom }), saisie);
        zone.append(bloc);
      }
    }).catch(() => { zone.replaceChildren(el('p', { class: 'ro-erreur-locale', texte: t('outil.illisible') })); });
    return () => {
      if (!valeurs.size) throw new Error(t(total ? 'outil.attendre' : 'outil.aucun_champ'));
      return { figer: figer.checked, valeurs: Object.fromEntries([...valeurs].map(([k, f2]) => [k, f2()])) };
    };
  },
  async executer([f], o, progres) {
    const { lib, doc, form } = await ouvrir(f);
    progres(0.3);
    for (const [nom, { type, v }] of Object.entries(o.valeurs)) {
      try {
        if (type === 'texte') form.getTextField(nom).setText(v || undefined);
        else if (type === 'case') (v ? form.getCheckBox(nom).check() : form.getCheckBox(nom).uncheck());
        else if (type === 'liste') { const c = form.getField(nom); if (v) c.select(v); else c.clear(); }
        else if (type === 'radio') { const c = form.getRadioGroup(nom); if (v) c.select(v); else c.clear(); }
      } catch (e) {
        if (/WinAnsi|cannot encode/i.test(e.message)) throw erreurVisiteur(t('outil.caracteres', { champ: nom.split('.').pop() }), t('outil.caracteres_conseil'), 'caracteres');
        throw e;
      }
    }
    progres(0.6);
    try {
      if (o.figer) form.flatten(); else form.updateFieldAppearances(await doc.embedFont(lib.StandardFonts.Helvetica));
    } catch (e) {
      if (/WinAnsi|cannot encode/i.test(e.message)) throw erreurVisiteur(t('outil.caracteres', { champ: '' }), t('outil.caracteres_conseil'), 'caracteres');
      throw e;
    }
    const octets = await doc.save();
    return { resultats: [{ nom: `${nomSans(f.name)}-rempli.pdf`, blob: new Blob([octets], { type: 'application/pdf' }), note: o.figer ? t('outil.note_fige') : t('outil.note_modifiable') }] };
  },
});
