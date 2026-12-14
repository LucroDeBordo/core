/** MPL-2.0 · FT-014 · RCF §§7.2 e 8.1. */
import { convertBudgetCalendarAmount, type BudgetAmountContext } from '../domain/budget-amount';
import type { ExactLimits } from '../domain/exact';
import type { BudgetPeriod } from '../domain/model';
import { planningArithmetic, type Metric } from '../domain/planning-arithmetic';
import { NUMERIC_RULES } from '../domain/validation';
import { parseSimulationInput } from './simulation-input';

export type FixedExpenseDraft = Readonly<{
  id: string;
  name: string;
  amount: string;
  period: BudgetPeriod;
  enabled: boolean;
}>;

/** Quantifica uma despesa monetária informada, na convenção escolhida para o cenário. */
export function fixedExpenseAmount(
  row: FixedExpenseDraft, target: BudgetPeriod, calendar: BudgetAmountContext, limits: ExactLimits,
): Metric | { readonly status: 'excluded' } {
  if (!row.enabled) return { status: 'excluded' };
  const label = row.name.trim() || 'Despesa fixa';
  const amount = planningArithmetic(limits).read(parseSimulationInput(row.amount), NUMERIC_RULES.nonNegative, label);
  if (amount.status !== 'ready') return amount;
  const converted = convertBudgetCalendarAmount(amount.value, row.period, target, calendar, limits);
  if (converted.status !== 'ready') return { status: 'unavailable', reason: label + ' — ' + converted.reason };
  return { status: 'ready', value: converted.value };
}
