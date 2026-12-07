// QR code de paiement SEPA (EPC069-12, « GiroCode ») : l'appli bancaire remplit le virement.
// Copyright (C) 2026 Ramira · SPDX-License-Identifier: AGPL-3.0-only
import { lireTextes, creerT } from '../commun/commun.js';
import { monterOutilQr, champQr } from '../commun/outil-qr.js';
import { texteSepa, referenceRfValide } from '../commun/donnees-qr.js';
import { ibanValide } from '../commun/facture.js';

const t = creerT(lireTextes());
monterOutilQr(document.querySelector('[data-outil]'), {
  cle: 'qr-code-paiement-sepa', t, nomFichier: 'qr-paiement-sepa', note: t('outil.note'),
  construire(c, maj) {
    const nom = champQr(c, maj, { libelle: t('outil.beneficiaire'), attrs: { maxlength: '70' } });
    const iban = champQr(c, maj, { libelle: 'IBAN', attrs: { maxlength: '42', autocapitalize: 'characters', spellcheck: 'false' } });
    const bic = champQr(c, maj, { libelle: t('outil.bic'), attrs: { maxlength: '11', autocapitalize: 'characters' } });
    const montant = champQr(c, maj, { libelle: t('outil.montant'), attrs: { inputmode: 'decimal', placeholder: '120,00' } });
    const ref = champQr(c, maj, { libelle: t('outil.reference'), attrs: { maxlength: '140' }, aide: t('outil.reference_aide') });
    return () => {
      const ib = iban.value.replace(/\s/g, '').toUpperCase();
      if (!nom.value.trim() || !ib) return { texte: '' };
      if (!ibanValide(ib)) return { texte: '', erreur: t('outil.iban_faux') };
      const m = montant.value.trim().replace(/\s/g, '').replace(',', '.');
      if (m && (!/^\d+(\.\d{1,2})?$/.test(m) || Number(m) < 0.01 || Number(m) > 999999999.99)) return { texte: '', erreur: t('outil.montant_faux') };
      const r = ref.value.trim();
      if (/^RF/i.test(r) && !referenceRfValide(r)) return { texte: '', erreur: t('outil.rf_faux') };
      if (bic.value.trim() && !/^[A-Z]{4}[A-Z]{2}[A-Z0-9]{2}([A-Z0-9]{3})?$/i.test(bic.value.trim())) return { texte: '', erreur: t('outil.bic_faux') };
      return { texte: texteSepa({ nom: nom.value.trim(), iban: ib, bic: bic.value, montant: m, reference: r }) };
    };
  },
});
