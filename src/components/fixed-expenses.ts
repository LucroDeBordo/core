/** MPL-2.0 · FT-014 · RCF §§7.2 e 8.1. */
import type { BudgetAmountContext } from '../domain/budget-amount';
import { INITIAL_CALENDARS, INITIAL_TIME_PARAMETERS } from '../domain/defaults';
import { resolveNumericParameter } from '../domain/numeric-parameter';
import type { ExactLimits } from '../domain/exact';
import type { BudgetPeriod } from '../domain/model';
import { planningArithmetic, type Metric } from '../domain/planning-arithmetic';
import { fixedExpenseAmount, type FixedExpenseDraft } from './fixed-expense-row';

export function monthlyFixedExpenseSubtotal(rows: readonly FixedExpenseDraft[], calendarId: string, limits: ExactLimits): Metric {
  const calendar = INITIAL_CALENDARS.find(entry => entry.id === calendarId);
  if (calendar?.kind !== 'budget') return { status: 'unavailable', reason: 'Calendário orçamentário indisponível.' };
  const days = resolveNumericParameter(calendar.daysPerMonthParameterId, 'day/month', INITIAL_TIME_PARAMETERS, limits);
  const months = resolveNumericParameter(calendar.monthsPerYearParameterId, 'month/year', INITIAL_TIME_PARAMETERS, limits);
  return fixedExpenseSubtotal(rows, 'month', {
    kind: 'budget', daysPerMonth: days.status === 'ready' ? days.value : null, monthsPerYear: months.status === 'ready' ? months.value : null,
  }, limits);
}

/** Subtotal dos itens cadastrados para o cenário selecionado pelo chamador. */
export function fixedExpenseSubtotal(
  rows: readonly FixedExpenseDraft[], target: BudgetPeriod, calendar: BudgetAmountContext, limits: ExactLimits,
): Metric {
  if (!rows.length) return { status: 'unavailable', reason: 'Nenhuma despesa fixa cadastrada.' };
  const ids = new Set<string>();
  const { arithmetic } = planningArithmetic(limits);
  let total: Metric = { status: 'ready', value: { numerator: '0', denominator: '1' } };
  for (const row of rows) {
    const id = row.id.trim();
    if (!id) return { status: 'unavailable', reason: 'Há uma despesa fixa sem identificação.' };
    if (ids.has(id)) return { status: 'unavailable', reason: 'Há duas despesas fixas com a mesma identificação.' };
    ids.add(id);
    const amount = fixedExpenseAmount(row, target, calendar, limits);
    if (amount.status === 'excluded') continue;
    if (amount.status === 'unavailable') return amount;
    total = arithmetic('add', total, amount);
    if (total.status === 'unavailable') return total;
  }
  return total;
}
