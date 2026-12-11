// Les 10 cas fixes du calcul de salaire (spec S2). Valeurs attendues : tests/salaire-attendu.json, relevées sur l'API officielle.
const base = { entree: 'brut', cadre: false, tempsPartiel: false, heures: 35, contrat: 'CDI', effectif: 'moins-11', tauxImpot: null };
export const CAS_SALAIRE = [
  { nom: 'SMIC temps plein', p: { ...base, montant: 1897.35 } },
  { nom: '2000 brut non-cadre', p: { ...base, montant: 2000 } },
  { nom: '2500 brut non-cadre', p: { ...base, montant: 2500 } },
  { nom: '3500 brut cadre', p: { ...base, montant: 3500, cadre: true } },
  { nom: '5000 brut cadre', p: { ...base, montant: 5000, cadre: true } },
  { nom: '2500 brut non-cadre effectif 50+', p: { ...base, montant: 2500, effectif: '50-plus' } },
  { nom: 'temps partiel 24 h 1300 brut', p: { ...base, montant: 1300, tempsPartiel: true, heures: 24 } },
  { nom: 'CDD 6 mois 2200 brut', p: { ...base, montant: 2200, contrat: 'CDD', dureeCdd: 6 } },
  { nom: 'net 2000 vers brut', p: { ...base, entree: 'net', montant: 2000 } },
  { nom: 'coût 4000 cadre taux 7,5 %', p: { ...base, entree: 'cout', montant: 4000, cadre: true, effectif: '11-49', tauxImpot: 7.5 } },
];
