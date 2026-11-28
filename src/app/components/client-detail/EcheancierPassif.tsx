import { useMemo, useState } from 'react';
import { X, RotateCcw } from 'lucide-react';
import { genererEcheancier, crdActuel } from '../../utils/passifCalculations';
import type { PatrimoineItem } from './types';

interface EcheancierPassifProps {
  item: PatrimoineItem;
  onSave: (echeancesModifiees: Record<string, number>) => void;
  onClose: () => void;
}

const eur = (v: number) =>
  v.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';

const dateFr = (iso: string) => new Date(iso).toLocaleDateString('fr-FR');

export function EcheancierPassif({ item, onSave, onClose }: EcheancierPassifProps) {
  const mode = item.modeAmortissement ?? 'amortissable';
  const capitalInitial = item.capitalInitial ?? item.value ?? 0;
  const tauxAnnuelPourcent = item.tauxEmprunt ?? 0;
  const nombreEcheances = item.nombreEcheances ?? 0;
  const dateDebut = item.dateDebut ?? '';

  // Échéancier de référence (sans modifications) pour comparer les mensualités saisies
  const base = useMemo(
    () => genererEcheancier({ capitalInitial, tauxAnnuelPourcent, nombreEcheances, dateDebut, mode }),
    [capitalInitial, tauxAnnuelPourcent, nombreEcheances, dateDebut, mode]
  );

  const [overrides, setOverrides] = useState<Record<string, number>>({ ...(item.echeancesModifiees ?? {}) });
  const [draft, setDraft] = useState<Record<string, string>>({});

  const lignes = useMemo(
    () => genererEcheancier({ capitalInitial, tauxAnnuelPourcent, nombreEcheances, dateDebut, mode, echeancesModifiees: overrides }),
    [capitalInitial, tauxAnnuelPourcent, nombreEcheances, dateDebut, mode, overrides]
  );

  const totalInterets = lignes.reduce((s, l) => s + l.interets, 0);
  const totalPaye = lignes.reduce((s, l) => s + l.mensualite, 0);
  const crd = crdActuel(lignes, capitalInitial);
  const nbModifiees = Object.keys(overrides).length;

  const commitMensualite = (numero: number) => {
    const raw = draft[String(numero)];
    if (raw === undefined) return;
    const valeur = parseFloat(raw.replace(',', '.'));
    const key = String(numero);
    const next = { ...overrides };
    if (Number.isNaN(valeur) || Math.abs(valeur - (base[numero - 1]?.mensualite ?? 0)) < 0.005) {
      delete next[key];
    } else if (valeur >= 0) {
      next[key] = valeur;
    }
    setOverrides(next);
    setDraft(d => { const c = { ...d }; delete c[key]; return c; });
    onSave(next);
  };

  const reinitialiser = () => {
    setOverrides({});
    setDraft({});
    onSave({});
  };

  return (
    <div className="bg-white rounded-lg border-2 border-red-200 p-4 sm:p-6 space-y-4 min-w-0">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h4 className="text-lg font-semibold text-gray-900">Échéancier : {item.name}</h4>
          <p className="text-xs text-gray-600">
            {mode === 'in_fine'
              ? 'Remboursement in fine : intérêts seuls, capital remboursé à la dernière échéance.'
              : 'Remboursement amortissable : mensualités constantes. Vous pouvez modifier les mensualités à venir.'}
          </p>
        </div>
        <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-lg flex-shrink-0" aria-label="Fermer">
          <X className="w-5 h-5 text-gray-500" />
        </button>
      </div>

      {/* Synthèse */}
      <div className="grid grid-cols-2 gap-3 text-sm">
        <div className="bg-gray-50 rounded-lg p-3"><p className="text-xs text-gray-600">Capital emprunté</p><p className="font-semibold">{eur(capitalInitial)}</p></div>
        <div className="bg-gray-50 rounded-lg p-3"><p className="text-xs text-gray-600">Capital restant dû</p><p className="font-semibold">{eur(crd)}</p></div>
        <div className="bg-gray-50 rounded-lg p-3"><p className="text-xs text-gray-600">Total des intérêts</p><p className="font-semibold">{eur(totalInterets)}</p></div>
        <div className="bg-gray-50 rounded-lg p-3"><p className="text-xs text-gray-600">Coût total (capital + intérêts)</p><p className="font-semibold">{eur(totalPaye)}</p></div>
        <div className="bg-gray-50 rounded-lg p-3"><p className="text-xs text-gray-600">Dernière échéance</p><p className="font-semibold">{lignes.length ? dateFr(lignes[lignes.length - 1].date) : '—'}</p></div>
        <div className="bg-gray-50 rounded-lg p-3"><p className="text-xs text-gray-600">Mensualité de base</p><p className="font-semibold">{base[0] ? eur(base[0].mensualite) : '—'}</p></div>
      </div>

      {nbModifiees > 0 && (
        <div className="flex items-center justify-between bg-orange-50 border border-orange-200 rounded-lg p-3 text-sm text-orange-900">
          <span>{nbModifiees} mensualité(s) modifiée(s)</span>
          <button onClick={reinitialiser} className="flex items-center gap-1 px-2 py-1 border border-orange-300 rounded-lg hover:bg-orange-100">
            <RotateCcw className="w-4 h-4" /> Réinitialiser
          </button>
        </div>
      )}

      {/* Tableau */}
      <div className="overflow-auto max-h-96 border border-gray-200 rounded-lg">
        <table className="w-full text-xs sm:text-sm">
          <thead className="bg-gray-100 sticky top-0">
            <tr className="text-left text-gray-700">
              <th className="px-2 py-2">N°</th>
              <th className="px-2 py-2">Date</th>
              <th className="px-2 py-2 text-right">Intérêts</th>
              <th className="px-2 py-2 text-right">Capital</th>
              <th className="px-2 py-2 text-right">Mensualité</th>
              <th className="px-2 py-2 text-right">CRD après</th>
            </tr>
          </thead>
          <tbody>
            {lignes.map((l) => {
              const editable = mode === 'amortissable' && !l.payee;
              const key = String(l.numero);
              return (
                <tr key={l.numero} className={`border-t border-gray-100 ${l.payee ? 'text-gray-400' : ''} ${l.modifiee ? 'bg-orange-50' : ''}`}>
                  <td className="px-2 py-2">{l.numero}</td>
                  <td className="px-2 py-2 whitespace-nowrap">{dateFr(l.date)}</td>
                  <td className="px-2 py-2 text-right">{eur(l.interets)}</td>
                  <td className="px-2 py-2 text-right">{eur(l.capital)}</td>
                  <td className="px-2 py-2 text-right">
                    {editable ? (
                      <input
                        type="text"
                        inputMode="decimal"
                        value={draft[key] ?? String(l.mensualite)}
                        onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
                        onBlur={() => commitMensualite(l.numero)}
                        className="w-28 border border-gray-300 rounded px-2 py-2 text-base sm:text-sm text-right min-w-0"
                      />
                    ) : (
                      eur(l.mensualite)
                    )}
                  </td>
                  <td className="px-2 py-2 text-right">{eur(l.crdApres)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {lignes.some(l => l.modifiee && l.capital === 0) && (
        <p className="text-xs text-orange-700">
          Une mensualité modifiée inférieure aux intérêts ne rembourse aucun capital sur ce mois.
        </p>
      )}
      <p className="text-xs text-gray-500">Les échéances passées (en gris) ne sont pas modifiables. Taux d'emprunt : {tauxAnnuelPourcent} % annuel.</p>
    </div>
  );
}
