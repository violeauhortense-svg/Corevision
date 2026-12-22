import { describe, it, expect } from 'vitest';
import {
  calculerRevenuFoncier,
  categorieImmobilier,
  totauxLoyers,
  detecterIncoherencesImmobilier,
} from './calculsPatrimoine';
import type { PatrimoineItem } from '../components/client-detail/types';

const bien = (partial: Partial<PatrimoineItem>): PatrimoineItem =>
  ({
    id: 'b1',
    name: 'Bien test',
    value: 300000,
    category: 'autre',
    dateAcquisition: '2015-06-01',
    ...partial,
  }) as PatrimoineItem;

describe('categorieImmobilier', () => {
  it('convertit chaque libellé du formulaire en clé de catégorie', () => {
    expect(categorieImmobilier('Location nue')).toBe('locatif_nu');
    expect(categorieImmobilier('Location meublée')).toBe('locatif_meuble');
    expect(categorieImmobilier('Résidence principale')).toBe('residence_principale');
    expect(categorieImmobilier('Autres')).toBe('autre');
  });

  it('retombe sur "autre" pour un libellé inconnu ou absent', () => {
    expect(categorieImmobilier('Libellé inconnu')).toBe('autre');
    expect(categorieImmobilier(undefined)).toBe('autre');
  });
});

describe('totauxLoyers', () => {
  it('une location meublée au régime micro va dans les meublés, pas dans les loyers nus', () => {
    const t = totauxLoyers([
      bien({ id: 'a', type: 'Location meublée', loyerAnnuel: 6000, regimeLocation: 'micro' }),
    ]);
    expect(t).toEqual({ nus: 0, meubles: 6000 });
  });

  it('une location nue va dans les loyers nus', () => {
    const t = totauxLoyers([bien({ id: 'a', type: 'Location nue', loyerAnnuel: 9000 })]);
    expect(t).toEqual({ nus: 9000, meubles: 0 });
  });

  it("le loyer payé d'une résidence principale louée n'est compté dans aucun total", () => {
    const t = totauxLoyers([
      bien({ id: 'rp', type: 'Résidence principale', modeOccupation: 'location', loyerPaye: 12000 }),
    ]);
    expect(t).toEqual({ nus: 0, meubles: 0 });
  });

  it('ignore les biens sans loyer et additionne plusieurs biens', () => {
    const t = totauxLoyers([
      bien({ id: 'a', type: 'Location nue', loyerAnnuel: 4000 }),
      bien({ id: 'b', type: 'Location nue', loyerAnnuel: 5000 }),
      bien({ id: 'c', type: 'Terrain' }),
    ]);
    expect(t.nus).toBe(9000);
  });
});

describe('detecterIncoherencesImmobilier', () => {
  it('ne signale rien pour un bien complet', () => {
    const r = detecterIncoherencesImmobilier([
      bien({ id: 'a', type: 'Location nue', loyerAnnuel: 9000 }),
    ]);
    expect(r).toEqual([]);
  });

  it('signale un bien loué sans loyer', () => {
    const r = detecterIncoherencesImmobilier([bien({ id: 'a', type: 'Location nue' })]);
    expect(r.map((i) => i.id)).toContain('a-loyer-absent');
  });

  it('signale une location meublée sans régime micro ou réel', () => {
    const r = detecterIncoherencesImmobilier([
      bien({ id: 'a', type: 'Location meublée', loyerAnnuel: 5000, regimeFiscal: 'lmnp' }),
    ]);
    expect(r.map((i) => i.id)).toContain('a-regime-absent');
  });

  it('ne signale pas le régime d\'une meublée au régime micro', () => {
    const r = detecterIncoherencesImmobilier([
      bien({ id: 'a', type: 'Location meublée', loyerAnnuel: 5000, regimeLocation: 'micro' }),
    ]);
    expect(r.map((i) => i.id)).not.toContain('a-regime-absent');
  });

  it('signale une résidence principale louée sans loyer payé', () => {
    const r = detecterIncoherencesImmobilier([
      bien({ id: 'rp', type: 'Résidence principale', modeOccupation: 'location' }),
    ]);
    expect(r.map((i) => i.id)).toEqual(['rp-rp-loyer']);
  });

  it('signale une valeur nulle comme bloquante', () => {
    const r = detecterIncoherencesImmobilier([
      bien({ id: 'a', type: 'Terrain', value: 0 }),
    ]);
    const v = r.find((i) => i.id === 'a-valeur-nulle');
    expect(v?.gravite).toBe('bloquant');
  });

  it('signale un loyer saisi sur une résidence principale acquise', () => {
    const r = detecterIncoherencesImmobilier([
      bien({ id: 'rp', type: 'Résidence principale', modeOccupation: 'acquis', loyerAnnuel: 3000 }),
    ]);
    expect(r.map((i) => i.id)).toContain('rp-rp-loyer-recu');
  });
});

describe('calculerRevenuFoncier', () => {
  it('micro-foncier : applique l\'abattement de 30 %', () => {
    expect(calculerRevenuFoncier(10000, 'micro')).toBe(7000);
  });

  it('réel : renvoie le montant saisi, sans abattement', () => {
    expect(calculerRevenuFoncier(10000, 'reel')).toBe(10000);
  });

  it('par défaut, le régime est le micro-foncier', () => {
    expect(calculerRevenuFoncier(15000)).toBe(10500);
  });
});
