/**
 * Calculs et contrôles de cohérence du patrimoine immobilier.
 * Fonctions pures : sans React, testables isolément.
 */
import type { PatrimoineItem } from '../components/client-detail/types';

// Clés de catégorie utilisées par l'onglet Patrimoine (liste et libellés).
export const CATEGORIE_IMMOBILIER: Record<string, string> = {
  'Résidence principale': 'residence_principale',
  'Résidence secondaire': 'residence_secondaire',
  'Location nue': 'locatif_nu',
  'Location meublée': 'locatif_meuble',
  SCPI: 'scpi',
  Terrain: 'terrain',
  Autres: 'autre',
};

export function categorieImmobilier(type?: string): string {
  if (!type) return 'autre';
  return CATEGORIE_IMMOBILIER[type] ?? 'autre';
}

/**
 * Totaux des loyers perçus.
 * - nus : loyers des biens loués nus, et des meublés au régime réel (règle existante)
 * - meubles : loyers des meublés au régime micro
 * La résidence principale louée n'a pas de loyerAnnuel (loyer payé = loyerPaye) :
 * elle n'entre donc dans aucun total de revenus.
 */
export function totauxLoyers(immobilier: PatrimoineItem[]): { nus: number; meubles: number } {
  let nus = 0;
  let meubles = 0;
  for (const bien of immobilier) {
    const loyer = bien.loyerAnnuel || 0;
    if (loyer <= 0) continue;
    const estMeuble = bien.type === 'Location meublée';
    if (estMeuble && bien.regimeLocation !== 'reel') {
      meubles += loyer;
    } else {
      nus += loyer;
    }
  }
  return { nus, meubles };
}

export type GraviteCoherence = 'bloquant' | 'avertissement';

export interface IncoherencePatrimoine {
  id: string;
  gravite: GraviteCoherence;
  bienNom: string;
  message: string;
}

/**
 * Contrôles de cohérence sur les biens immobiliers.
 * Ne modifie rien : retourne la liste des points à vérifier.
 */
export function detecterIncoherencesImmobilier(immobilier: PatrimoineItem[]): IncoherencePatrimoine[] {
  const out: IncoherencePatrimoine[] = [];
  const ajouter = (bien: PatrimoineItem, gravite: GraviteCoherence, message: string, code: string) =>
    out.push({ id: `${bien.id}-${code}`, gravite, bienNom: bien.name || 'Bien sans nom', message });

  for (const bien of immobilier) {
    const estRP = bien.type === 'Résidence principale';
    const estLoue = bien.modeOccupation === 'location';
    const estLocatif = bien.type === 'Location nue' || bien.type === 'Location meublée';

    if (estRP && estLoue) {
      if (!bien.loyerPaye || bien.loyerPaye <= 0) {
        ajouter(bien, 'avertissement', 'Résidence principale louée sans montant de loyer renseigné.', 'rp-loyer');
      }
      continue;
    }

    if (estLocatif && (!bien.loyerAnnuel || bien.loyerAnnuel <= 0)) {
      ajouter(bien, 'avertissement', 'Bien loué sans loyer annuel : les revenus locatifs seront sous-estimés.', 'loyer-absent');
    }

    if (bien.type === 'Location meublée' && bien.regimeLocation !== 'micro' && bien.regimeLocation !== 'reel') {
      ajouter(bien, 'avertissement', 'Location meublée sans régime fiscal micro ou réel.', 'regime-absent');
    }

    if (!bien.dateAcquisition) {
      ajouter(bien, 'avertissement', "Date d'acquisition manquante.", 'date-absente');
    }

    if (!bien.value || bien.value <= 0) {
      ajouter(bien, 'bloquant', 'Valeur actuelle nulle : le bien ne compte pas dans le patrimoine.', 'valeur-nulle');
    }

    if (estRP && bien.loyerAnnuel && bien.loyerAnnuel > 0) {
      ajouter(bien, 'bloquant', 'Loyer saisi sur une résidence principale non louée : vérifier le type du bien.', 'rp-loyer-recu');
    }
  }
  return out;
}

/**
 * Revenu foncier imposable à partir des loyers bruts des biens nus.
 * - micro-foncier : abattement forfaitaire de 30 % (applicable jusqu'à 15 000 € de loyers bruts)
 * - réel : les charges réelles ne sont pas connues ici, le montant saisi doit être net de charges
 *   (le loyer brut est renvoyé tel quel, à compléter dans le formulaire)
 */
export function calculerRevenuFoncier(loyersBruts: number, regime: 'micro' | 'reel' = 'micro'): number {
  if (regime === 'micro') return Math.round(loyersBruts * 0.7);
  return loyersBruts;
}
