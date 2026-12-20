/** MPL-2.0 · RCF §6.1 · FT-014. */
import type { CostItem, NumericParameter, Provenance } from '../domain/model';
import type { CostUsageQuantity } from '../domain/usage-cost';
import { usageRateUnits } from '../domain/usage-cost';
import { planningArithmetic, type Metric } from '../domain/planning-arithmetic';
import { parseSimulationInput } from './simulation-input';
import { NUMERIC_RULES } from '../domain/validation';
import type { ExactLimits } from '../domain/exact-budget';
import { usageExpenseSubtotal } from '../domain/usage-expense-subtotal';
import type { pirassunungaToll, UsageCategory } from './usage-expense-references';

export const usageUnitNames: Record<CostUsageQuantity['unit'], string> = {
  km: 'km', hour: 'hora', trip: 'viagem', 'working-day': 'dia trabalhado', passage: 'passagem', event: 'ocorrência',
};

export type UsageExpenseDraft = {
  byDistance?: true;
  readonly id: string;
  readonly name: string;
  readonly enabled: boolean;
  readonly referenceId?: typeof pirassunungaToll.id;
  readonly category?: UsageCategory;
  readonly unit: CostUsageQuantity['unit'];
  readonly valuesByUnit: Partial<Record<CostUsageQuantity['unit'], { rate: string; quantity: string }>>;
};

export function monthlyUsageExpenseSubtotal(
  rows: readonly UsageExpenseDraft[],
  scenarioId: string,
  competence: string | null,
  limits: ExactLimits
): Metric {
  const provenance: Provenance = {
    kind: 'reported-personal', source: 'Cadastro manual de despesa variável', date: null,
    competence, scope: { kind: 'scenario', scenarioId }, reliability: 'reported',
  };
  const entries: { cost: CostItem; quantity: CostUsageQuantity | null }[] = [];
  const parameters: NumericParameter[] = [];
  const { read } = planningArithmetic(limits);
  for (const row of rows) {
    const { id, enabled, unit } = row;
    const name = row.name.trim() || 'Despesa variável';
    const values = row.valuesByUnit[unit];
    const amountParameterId = 'usage-rate:' + id;
    const cost: CostItem = {
      id, name, enabled, category: row.category ?? 'usage', nature: 'usage-variable', basis: { kind: 'usage', unit },
      amountParameterId, provenance, validity: { start: null, end: null }, recognition: 'planned-outflow',
      eventId: null, reconcilesReserveId: null, allocationRuleId: null,
    };
    let quantity: CostUsageQuantity | null = null;
    if (enabled) {
      const amount = read(parseSimulationInput(values?.quantity ?? ''), NUMERIC_RULES.nonNegative, 'Quantidade de ' + name);
      if (amount.status !== 'ready') return amount;
      quantity = { contextId: scenarioId, period: 'month', unit, value: amount.value };
      parameters.push({
        id: amountParameterId, name: 'Taxa de ' + name, category: row.category ?? 'usage', unit: usageRateUnits[unit],
        input: parseSimulationInput(values?.rate ?? ''), provenance, required: true, constraints: NUMERIC_RULES.nonNegative, dependencies: [],
      });
    }
    entries.push({ cost, quantity });
  }
  return usageExpenseSubtotal(entries, parameters, scenarioId, 'month', limits);
}
