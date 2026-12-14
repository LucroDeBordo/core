/** MPL-2.0 · FT-014 · RCF §§7.2 e 8.1. */
import { expect, it } from 'vitest';
import type { BudgetAmountContext } from '../domain/budget-amount';
import type { BudgetPeriod } from '../domain/model';
import type { FixedExpenseDraft } from './fixed-expense-row';
import { fixedExpenseSubtotal } from './fixed-expenses';

const calendar: BudgetAmountContext = { kind: 'budget', daysPerMonth: { numerator: '30', denominator: '1' }, monthsPerYear: { numerator: '12', denominator: '1' } };
const limits = { maxInputLength: 128, maxDigits: 96 };
function row(id: string, amount: string, period: BudgetPeriod, enabled = true): FixedExpenseDraft {
  return Object.freeze({ id, name: id, amount, period, enabled });
}
function subtotal(rows: FixedExpenseDraft[], context = calendar) {
  return fixedExpenseSubtotal(Object.freeze(rows), 'month', context, limits);
}

it('soma apenas as quantias cadastradas e ativas no período escolhido', () => {
  // Mensal: 120/12 + (3,50/7 × 30) + 2,75 = 27,75.
  expect(subtotal([row('seguro', '120', 'year'), row('licença', '3,50', 'week'), row('assinatura', '2,75', 'month'), row('inativo', '', 'day', false)])).toMatchObject({
    status: 'ready', value: { numerator: '111', denominator: '4' },
  });
});

it('distingue ausência de cadastro, inatividade e zero informado', () => {
  expect(subtotal([]).status).toBe('unavailable');
  for (const entry of [row('isento', '0', 'month'), row('suspenso', '', 'year', false)]) {
    expect(subtotal([entry], { kind: 'budget' })).toMatchObject({ status: 'ready', value: { numerator: '0', denominator: '1' } });
  }
});

it('recusa dupla contagem, identidade vazia e apuração incompleta com motivo', () => {
  const item = row('seguro', '120', 'year');
  for (const result of [
    subtotal([item, item]), subtotal([row(' ', '1', 'month')]),
    subtotal([item], { kind: 'budget' }), subtotal([item, row('taxa', '', 'month')]),
    subtotal([row('taxa', '-1', 'month')]),
  ]) {
    expect(result).toMatchObject({ status: 'unavailable', reason: expect.stringMatching(/\S/) });
  }
});
