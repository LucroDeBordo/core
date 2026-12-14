/** MPL-2.0 · FT-014 · RCF §§7.2 e 8.1. */
import { convertBudgetCalendarAmount, type BudgetAmountContext } from '../domain/budget-amount';
import type { ExactLimits } from '../domain/exact';
import type { BudgetPeriod } from '../domain/model';
import { planningArithmetic, type Metric } from '../domain/planning-arithmetic';
import { NUMERIC_RULES } from '../domain/validation';
import { parseSimulationInput } from './simulation-input';
import type { FixedExpenseReferenceId } from './fixed-expense-references';
import type { ContractExpenseCategory } from './contract-expenses';

export type FixedExpenseDraft = Readonly<{
  id: string;
  name: string;
  amount: string;
  period: BudgetPeriod;
  enabled: boolean;
  referenceId?: FixedExpenseReferenceId;
  category?: ContractExpenseCategory;
  percentage?: Readonly<{ enabled: boolean; baseName: string; baseAmount: string; rate: string }>;
}>;

function amountPerPeriod(row: FixedExpenseDraft, label: string, limits: ExactLimits): Metric {
  const { read, arithmetic } = planningArithmetic(limits);
  const percentage = row.percentage;
  if (!percentage?.enabled) return read(parseSimulationInput(row.amount), NUMERIC_RULES.nonNegative, label);
  if (!percentage.baseName.trim()) return { status: 'unavailable', reason: label + ' — Informe sobre qual base o percentual incide.' };
  const base = read(parseSimulationInput(percentage.baseAmount), NUMERIC_RULES.nonNegative, label + ' — Valor da base');
  const rate = read(parseSimulationInput(percentage.rate), NUMERIC_RULES.nonNegative, label + ' — Percentual por período');
  const hundred: Metric = { status: 'ready', value: { numerator: '100', denominator: '1' } };
  return arithmetic('multiply', base, arithmetic('divide', rate, hundred));
}

/** Quantifica a incidência da rubrica e converte o valor para a convenção do cenário. */
export function fixedExpenseAmount(
  row: FixedExpenseDraft, target: BudgetPeriod, calendar: BudgetAmountContext, limits: ExactLimits,
): Metric | { readonly status: 'excluded' } {
  if (!row.enabled) return { status: 'excluded' };
  const label = row.name.trim() || 'Despesa fixa';
  const amount = amountPerPeriod(row, label, limits);
  if (amount.status !== 'ready') return amount;
  const converted = convertBudgetCalendarAmount(amount.value, row.period, target, calendar, limits);
  if (converted.status !== 'ready') return { status: 'unavailable', reason: label + ' — ' + converted.reason };
  return { status: 'ready', value: converted.value };
}
