/** MPL-2.0 · FT-014/016 · Custos mensais vinculados aos cadastros operacionais. */
import type { CalculationInputs } from '../calculation-inputs';
import { projectHistoricalMaintenance } from '../domain/historical-maintenance-projection';
import { planningArithmetic, type Metric } from '../domain/planning-arithmetic';
import { NUMERIC_RULES } from '../domain/validation';
import { resolveOperationalEthanol } from './ethanol-preview';
import type { MonthlyProjectionDraft } from './monthly-projection';
import { parseSimulationInput } from './simulation-input';

export type OperatingInputs = { ethanol: CalculationInputs['fuel']['ethanol']; maintenance: CalculationInputs['maintenance']; veiculo?: CalculationInputs['veiculo'] };
export const sourceNames = { ethanol: 'Etanol operacional', maintenance: 'Provisão de manutenção' } as const;
export type MonthlySource = keyof typeof sourceNames;
const limits = { maxInputLength: 128, maxDigits: 256 };
const { arithmetic, read } = planningArithmetic(limits);
const zero = { status: 'ready', value: { numerator: '0', denominator: '1' } } as const;

export function monthlySourceCost(key: MonthlySource, scenarioId: string, draft: MonthlyProjectionDraft, inputs: OperatingInputs): Metric {
  const selected = draft.sources?.[key];
  if (!selected?.enabled) return zero;
  const distance = read(parseSimulationInput(draft.totalDistanceKm), NUMERIC_RULES.nonNegative, 'Distância total no mês');
  if (distance.status !== 'ready') return distance;
  let gross: Metric = zero;
  if (distance.value.numerator !== '0') {
    if (key === 'ethanol') {
      const fuel = resolveOperationalEthanol(inputs.ethanol);
      if (fuel.status !== 'resolved' || fuel.costPerKm.status !== 'ready') {
        return { status: 'unavailable', reason: 'Confira o preço e a eficiência no painel de etanol.' };
      }
      gross = arithmetic('multiply', distance, fuel.costPerKm);
    } else {
      const { adopted, profile, reason } = inputs.maintenance;
      const choices = Object.fromEntries(Object.entries(draft.sources?.maintenance?.items ?? {}).map(([id, item]) =>
        [id, item.rate === undefined ? { enabled: item.enabled } : { enabled: item.enabled, rate: parseSimulationInput(item.rate) }]));
      const projection = projectHistoricalMaintenance(scenarioId, profile,
        adopted ? { kind: 'adopt-historical-hypothesis', reason } : null, distance.value, limits, choices);
      gross = projection.status === 'projected' ? { status: 'ready', value: projection.plannedAmount } : projection;
    }
  }
  const counted = read(parseSimulationInput(selected.counted), NUMERIC_RULES.nonNegative, sourceNames[key] + ' já contabilizado no mês');
  const additional = arithmetic('subtract', gross, counted);
  if (additional.status === 'ready' && BigInt(additional.value.numerator) < 0n) {
    return { status: 'unavailable', reason: sourceNames[key] + ' já contabilizado supera a estimativa mensal. Confira os lançamentos.' };
  }
  return additional;
}
