// Créer une Factur-X : formulaire → XML EN 16931 → joint au PDF de la facture, avec les métadonnées Factur-X.
// Le PDF n'est pas converti en PDF/A-3 : la page le dit, et propose de contrôler le résultat.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT, monterOutilFichiers, el, puces, icone, nomSans } from '../commun/commun.js';
import { construireXml, calculerTotaux, joindre, versCentimes, versQuantite } from '../commun/facturx-creer.js';
import { sirenValide, siretValide, tvaFrValide, ibanValide, extraireXml, lireCii, controler } from '../commun/facture.js';

const textes = lireTextes();
const t = creerT(textes);
const langue = document.documentElement.lang || 'fr';
const euros = (c) => (c / 100).toLocaleString(langue, { style: 'currency', currency: 'EUR' });
const aujourdhui = new Date().toISOString().slice(0, 10);
const dans30 = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);

let n = 0;
function champ(conteneur, libelle, { valeur = '', type = 'text', requis = false, attrs = {}, large = false } = {}) {
  const id = `ro-fx${++n}`;
  const c = el('input', { id, type, class: 'ro-champ', ...attrs });
  c.value = valeur;
  conteneur.append(el('div', { class: `ro-champ-bloc${large ? ' ro-large' : ''}` }, el('label', { for: id, class: 'ro-etiquette', texte: libelle + (requis ? ' *' : '') }), c));
  return c;
}

function blocPartie(boite, titre, { client = false } = {}) {
  const f = el('fieldset', { class: 'ro-groupe-champs' }, el('legend', { class: 'ro-sous-titre', texte: titre }));
  const g = el('div', { class: 'ro-deux-colonnes' });
  f.append(g);
  boite.append(f);
  return {
    nom: champ(g, t('outil.nom'), { requis: true, large: true, attrs: { maxlength: '200', autocomplete: 'organization' } }),
    siren: champ(g, t(client ? 'outil.siren_client' : 'outil.siren'), { requis: !client, attrs: { inputmode: 'numeric', maxlength: '17' } }),
    tva: champ(g, t('outil.numero_tva'), { attrs: { maxlength: '20', placeholder: 'FR..' } }),
    adresse: champ(g, t('outil.adresse'), { requis: true, large: true, attrs: { maxlength: '200' } }),
    cp: champ(g, t('outil.cp'), { requis: true, attrs: { maxlength: '10' } }),
    ville: champ(g, t('outil.ville'), { requis: true, attrs: { maxlength: '100' } }),
    pays: champ(g, t('outil.pays'), { valeur: 'FR', requis: true, attrs: { maxlength: '2', size: '3' } }),
    email: champ(g, t('outil.email'), { type: 'email', attrs: { maxlength: '200' } }),
  };
}
const lirePartie = (p) => Object.fromEntries(Object.entries(p).map(([k, c]) => [k, c.value.trim()].map((x, i) => (i === 1 && k === 'siren' ? x.replace(/\s/g, '') : i === 1 && (k === 'tva' || k === 'pays') ? x.replace(/\s/g, '').toUpperCase() : x))));

monterOutilFichiers(document.querySelector('[data-outil]'), {
  cle: 'creer-factur-x', t, accepte: '.pdf,application/pdf',
  reglages(boite, [f]) {
    boite.classList.add('ro-formulaire');
    const avert = el('div', { class: 'ro-verdict ro-verdict-info', role: 'note' }, icone('alerte', 24), el('div', {}, el('p', { class: 'ro-verdict-titre', texte: t('outil.pdfa_titre') }), el('p', { texte: t('outil.pdfa_texte') })));
    boite.append(avert);
    const type = puces(boite, { titre: t('outil.type'), nom: 'type', valeur: '380', choix: [{ valeur: '380', libelle: t('outil.facture') }, { valeur: '381', libelle: t('outil.avoir') }] });
    const doc = el('div', { class: 'ro-deux-colonnes' });
    boite.append(doc);
    const numero = champ(doc, t('outil.numero'), { requis: true, attrs: { maxlength: '60' } });
    const date = champ(doc, t('outil.date'), { type: 'date', valeur: aujourdhui, requis: true });
    const echeance = champ(doc, t('outil.echeance'), { type: 'date', valeur: dans30 });
    const origine = champ(doc, t('outil.origine'), { attrs: { maxlength: '60' } });
    const majType = () => { origine.closest('.ro-champ-bloc').hidden = type.lire() !== '381'; };
    type.groupe.addEventListener('change', majType); majType();
    const vendeur = blocPartie(boite, t('outil.vendeur'));
    const iban = champ(vendeur.email.closest('.ro-deux-colonnes'), t('outil.iban'), { attrs: { maxlength: '42' }, large: true });
    const acheteur = blocPartie(boite, t('outil.acheteur'), { client: true });
    const regime = puces(boite, { titre: t('outil.regime'), nom: 'regime', valeur: 'normal', choix: [
      { valeur: 'normal', libelle: t('outil.regime_normal') }, { valeur: 'franchise', libelle: t('outil.regime_franchise'), aide: t('outil.regime_franchise_aide') },
      { valeur: 'autoliquidation', libelle: t('outil.regime_autoliquidation'), aide: t('outil.regime_autoliquidation_aide') }] });

    // Lignes de la facture
    const tableau = el('div', { class: 'ro-lignes-facture' });
    const ajouterLigne = el('button', { type: 'button', class: 'ro-bouton2 petit' }, `+ ${t('outil.ajouter_ligne')}`);
    boite.append(el('p', { class: 'ro-sous-titre', texte: t('outil.lignes') }), tableau, ajouterLigne);
    const ligne = () => {
      const l = el('div', { class: 'ro-ligne-facture' });
      const nom = el('input', { class: 'ro-champ', 'aria-label': t('outil.designation'), placeholder: t('outil.designation'), maxlength: '200' });
      const qte = el('input', { class: 'ro-champ', 'aria-label': t('outil.quantite'), placeholder: t('outil.quantite'), inputmode: 'decimal', value: '1' });
      const prix = el('input', { class: 'ro-champ', 'aria-label': t('outil.prix'), placeholder: t('outil.prix'), inputmode: 'decimal' });
      const taux = el('select', { class: 'ro-champ', 'aria-label': t('outil.taux') }, ...['20', '10', '5.5', '2.1'].map((x) => el('option', { value: x, texte: `${x.replace('.', ',')} %` })));
      const total = el('output', { class: 'ro-ligne-total' });
      [nom, qte, prix, taux].forEach((x) => x.addEventListener('input', recalculer));
      l.append(nom, qte, prix, taux, total, el('button', { type: 'button', class: 'ro-icone', 'aria-label': t('outil.retirer_ligne'), onclick: () => { if (tableau.children.length > 1) { l.remove(); recalculer(); } } }, icone('croix', 18)));
      tableau.append(l);
    };
    ajouterLigne.addEventListener('click', () => { ligne(); recalculer(); });
    const plus = el('div', { class: 'ro-deux-colonnes' });
    boite.append(plus);
    const acompte = champ(plus, t('outil.acompte'), { attrs: { inputmode: 'decimal', placeholder: '0,00' } });
    const conditions = champ(plus, t('outil.conditions'), { valeur: t('outil.conditions_defaut'), attrs: { maxlength: '300' }, large: true });
    const note = champ(plus, t('outil.note_facture'), { valeur: t('outil.note_defaut'), attrs: { maxlength: '500' }, large: true });
    const totaux = el('div', { class: 'ro-totaux-fx', 'aria-live': 'polite' });
    boite.append(totaux);

    const lireLignes = () => [...tableau.children].map((l) => {
      const [nom, qte, prix, taux] = l.querySelectorAll('input, select');
      return { el: l, nom: nom.value.trim(), quantite: versQuantite(qte.value), prix: versCentimes(prix.value), taux: Number(taux.value) };
    });
    function recalculer() {
      const reg = regime.lire();
      tableau.querySelectorAll('select').forEach((s) => { s.disabled = reg !== 'normal'; });
      const lignes = lireLignes();
      const ok = lignes.filter((l) => l.quantite != null && l.prix != null);
      ok.forEach((l) => { l.el.querySelector('output').textContent = euros(Math.round(l.quantite * l.prix)); });
      lignes.filter((l) => !ok.includes(l)).forEach((l) => { l.el.querySelector('output').textContent = '—'; });
      const tot = calculerTotaux(ok, reg, versCentimes(acompte.value) || 0);
      totaux.replaceChildren(
        el('p', {}, el('span', { texte: t('outil.total_ht') }), el('strong', { texte: euros(tot.ht) })),
        ...tot.ventilation.map((v) => el('p', {}, el('span', { texte: reg === 'normal' ? t('outil.total_tva', { taux: String(v.taux).replace('.', ',') }) : v.motif }), el('strong', { texte: euros(v.tva) }))),
        el('p', {}, el('span', { texte: t('outil.total_ttc') }), el('strong', { texte: euros(tot.ttc) })),
        tot.acompte ? el('p', {}, el('span', { texte: t('outil.net_a_payer') }), el('strong', { texte: euros(tot.du) })) : null);
    }
    regime.groupe.addEventListener('change', recalculer);
    acompte.addEventListener('input', recalculer);
    ligne();
    recalculer();

    // Le PDF a-t-il déjà un XML ? On prévient tout de suite.
    f.arrayBuffer().then((b) => extraireXml(new Uint8Array(b))).then((r) => { if (r.xml) avert.after(el('p', { class: 'ro-erreur-locale', texte: t('outil.deja_facturx') })); }).catch(() => {});

    return () => {
      const v = lirePartie(vendeur), a = lirePartie(acheteur);
      const reg = regime.lire();
      const err = (cle, vars) => { throw new Error(t(`outil.${cle}`, vars)); };
      if (!numero.value.trim()) err('err_numero');
      if (!date.value) err('err_date');
      if (!v.nom || !v.adresse || !v.cp || !v.ville) err('err_vendeur');
      if (!a.nom || !a.adresse || !a.cp || !a.ville) err('err_acheteur');
      if (!/^[A-Z]{2}$/.test(v.pays) || !/^[A-Z]{2}$/.test(a.pays)) err('err_pays');
      if (!(sirenValide(v.siren) || siretValide(v.siren))) err('err_siren_vendeur');
      if (a.siren && !(sirenValide(a.siren) || siretValide(a.siren))) err('err_siren_client');
      for (const [p, cle] of [[v, 'err_tva_vendeur'], [a, 'err_tva_client']]) if (p.tva && tvaFrValide(p.tva) === false) err(cle);
      if (reg === 'normal' && !v.tva) err('err_tva_requise');
      if (reg === 'autoliquidation' && (!v.tva || !a.tva)) err('err_autoliquidation');
      const ib = iban.value.replace(/\s/g, '').toUpperCase();
      if (ib && !ibanValide(ib)) err('err_iban');
      const lignes = lireLignes().filter((l) => l.nom || l.prix != null);
      if (!lignes.length) err('err_lignes');
      lignes.forEach((l, i) => { if (!l.nom || l.quantite == null || !(l.quantite > 0) || l.prix == null || l.prix < 0) err('err_ligne', { n: i + 1 }); });
      if (echeance.value && echeance.value < date.value) err('err_echeance');
      if (type.lire() === '381' && !origine.value.trim()) err('err_origine');
      const ac = versCentimes(acompte.value) || 0;
      return {
        type: type.lire(), numero: numero.value.trim(), date: date.value, echeance: echeance.value, origine: type.lire() === '381' ? origine.value.trim() : '',
        vendeur: { ...v, siren: v.siren.slice(0, 9) }, acheteur: { ...a, siren: a.siren.slice(0, 9) }, regime: reg, iban: ib,
        lignes: lignes.map(({ nom, quantite, prix, taux }) => ({ nom, quantite, prix, taux })), acompte: ac,
        conditions: conditions.value.trim(), notes: [note.value.trim(), reg === 'franchise' ? 'TVA non applicable, art. 293 B du CGI' : ''],
      };
    };
  },
  async executer([f], o, progres) {
    const xml = construireXml(o);
    progres(0.3);
    // Contrôle du XML produit avec le même moteur que « Vérifier une Factur-X ».
    const r = controler(lireCii(new DOMParser().parseFromString(xml, 'text/xml')), {});
    const erreurs = r.controles.filter((c) => c.statut === 'erreur');
    progres(0.5);
    const pdf = await joindre(await f.arrayBuffer(), xml, { titre: `${o.type === '381' ? 'Avoir' : 'Facture'} ${o.numero}` });
    progres(0.95);
    const verifier = textes.liens?.['verifier-factur-x'];
    return {
      titre: t('outil.pret'),
      rendu(c) {
        c.append(el('p', { texte: erreurs.length ? t('outil.controle_ko', { n: erreurs.length, regles: erreurs.map((x) => x.regle || x.id).join(', ') }) : t('outil.controle_ok') }),
          el('p', { class: 'ro-aide', texte: t('outil.rappel_pdfa') }));
        if (verifier) c.append(el('p', {}, el('a', { href: verifier, class: 'ro-lien' }, t('outil.verifier'))));
      },
      resultats: [
        { nom: `${nomSans(f.name)}-factur-x.pdf`, blob: new Blob([pdf], { type: 'application/pdf' }) },
        { nom: 'factur-x.xml', blob: new Blob([xml], { type: 'text/xml' }) },
      ],
    };
  },
});
