import { describe, it, expect } from 'vitest';
import { calculerMensualite, genererEcheancier, crdActuel } from './passifCalculations';

describe('calculerMensualite', () => {
  it('sans intérêts, la mensualité est le capital divisé par le nombre d\'échéances', () => {
    expect(calculerMensualite(100000, 0, 10)).toBe(10000);
  });

  it('suit la formule de l\'annuité constante', () => {
    // 1 000 € sur 12 mois à 12 % annuel (taux décimal 0,12) : 1000 × 0,01 / (1 − 1,01⁻¹²) ≈ 88,85
    expect(calculerMensualite(1000, 0.12, 12)).toBeCloseTo(88.85, 2);
  });
});

describe('genererEcheancier', () => {
  const base = { capitalInitial: 120000, tauxAnnuelPourcent: 3.5, nombreEcheances: 240, dateDebut: '2020-01-01' };

  it('produit une ligne par échéance', () => {
    expect(genererEcheancier({ ...base, mode: 'amortissable' })).toHaveLength(240);
  });

  it('rembourse exactement le capital et solde le CRD à zéro (amortissable)', () => {
    const lignes = genererEcheancier({ ...base, mode: 'amortissable' });
    const capitalRembourse = lignes.reduce((s, l) => s + l.capital, 0);
    expect(capitalRembourse).toBeCloseTo(120000, 1);
    expect(lignes[lignes.length - 1].crdApres).toBeCloseTo(0, 1);
  });

  it('in fine : intérêts seuls jusqu\'à la dernière échéance, puis capital remboursé', () => {
    const lignes = genererEcheancier({ ...base, nombreEcheances: 12, mode: 'in_fine' });
    const avantDerniere = lignes[lignes.length - 2];
    expect(avantDerniere.capital).toBe(0);
    expect(lignes[lignes.length - 1].capital).toBeCloseTo(120000, 1);
  });
});

describe('crdActuel', () => {
  it('vaut le capital initial si aucune échéance n\'est payée', () => {
    expect(crdActuel([], 50000)).toBe(50000);
  });

  it('reprend le CRD de la dernière échéance payée', () => {
    const lignes = [
      { numero: 1, date: '', interets: 0, capital: 0, mensualite: 0, crdApres: 49000, modifiee: false, payee: true },
      { numero: 2, date: '', interets: 0, capital: 0, mensualite: 0, crdApres: 48000, modifiee: false, payee: true },
      { numero: 3, date: '', interets: 0, capital: 0, mensualite: 0, crdApres: 47000, modifiee: false, payee: false },
    ];
    expect(crdActuel(lignes, 50000)).toBe(48000);
  });
});
