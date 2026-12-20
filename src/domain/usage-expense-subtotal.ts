/**
 * @license MPL-2.0 — https://www.mozilla.org/MPL/2.0/
 * Origem: github.com/LucroDeBordo/core; RCF§§7.2/8.1, FT-014.
 * Autoria: JeanCarloEM <jeancarlo@jeancarloem.com>.
 */
import type { CostItem, NumericParameter, BudgetPeriod } from './model';
import type { CostUsageQuantity } from './usage-cost';
import { resolveUsageCostAmount } from './usage-cost';
import { planningArithmetic, type Metric } from './planning-arithmetic';
import { inspectExactLimits, type ExactLimits } from './exact-budget';

type Entry = { readonly cost: CostItem; readonly quantity: CostUsageQuantity | null };

/** A coleção já está selecionada pelo chamador. O subtotal quantifica as saídas planejadas sem admiti-las no demonstrativo. */
export function usageExpenseSubtotal(
  entries: readonly Entry[],
  parameters: readonly NumericParameter[],
  contextId: string,
  period: BudgetPeriod,
  limits: ExactLimits,
): Metric {
  const policy = inspectExactLimits(limits);
  if (!policy.valid) return { status: 'unavailable', reason: policy.reason };
  if (!entries.length) return { status: 'unavailable', reason: 'Nenhuma despesa variável cadastrada.' };
  if (typeof contextId !== 'string' || !contextId.trim() || !['day', 'week', 'month', 'year'].includes(period)) {
    return { status: 'unavailable', reason: 'Informe o contexto e o período de apuração das despesas variáveis.' };
  }

  const seenIds = new Set<string>();
  const { arithmetic } = planningArithmetic(policy.limits);
  let total: Metric = { status: 'ready', value: { numerator: '0', denominator: '1' } };
  for (const { cost, quantity } of entries) {
    const id = typeof cost?.id === 'string' ? cost.id.trim() : '';
    if (!id) return { status: 'unavailable', reason: 'Há uma despesa variável sem identificação.' };
    if (seenIds.has(id)) return { status: 'unavailable', reason: 'Despesa variável repetida: ' + id + '.' };
    seenIds.add(id);
    if (cost.enabled && (cost.nature !== 'usage-variable' || cost.recognition !== 'planned-outflow')) {
      return { status: 'unavailable', reason: cost.name + ' não é uma saída planejada de custo variável.' };
    }
    const amount = resolveUsageCostAmount(cost, parameters, { contextId, period, quantity }, policy.limits);
    if (amount.status === 'excluded') continue;
    if (amount.status === 'unavailable') return { status: 'unavailable', reason: cost.name + ' — ' + amount.reason };
    total = arithmetic('add', total, amount);
    if (total.status === 'unavailable') return total;
  }
  return total;
}
