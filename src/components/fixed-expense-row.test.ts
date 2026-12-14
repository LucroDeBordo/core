/** MPL-2.0 · FT-014 · RCF §§7.2 e 8.1. */
import { describe, expect, it } from 'vitest';
import { fixedExpenseAmount, type FixedExpenseDraft } from './fixed-expense-row';

const limits = { maxInputLength: 128, maxDigits: 96 };
const weekly: FixedExpenseDraft = Object.freeze({ id: 'taxa', name: 'Taxa semanal', amount: '3,50', period: 'week', enabled: true });

describe('Valor periódico de uma despesa fixa cadastrada', () => {
  it('converte a taxa semanal de R$ 3,50 para R$ 15 no mês de 30 dias', () => {
    const month = { kind: 'budget', daysPerMonth: { numerator: '30', denominator: '1' } } as const;
    expect(fixedExpenseAmount(weekly, 'month', month, limits)).toEqual({ status: 'ready', value: { numerator: '15', denominator: '1' } });
  });
  it('identifica a rubrica com dependência ou quantia ausente e distingue zero de exclusão', () => {
    const calendar = { kind: 'budget' } as const;
    for (const [amount, target] of [['3,50', 'month'], ['', 'week'], ['-1', 'week']] as const) {
      expect(fixedExpenseAmount({ ...weekly, amount }, target, calendar, limits)).toEqual({
        status: 'unavailable', reason: expect.stringContaining('Taxa semanal'),
      });
    }
    expect(fixedExpenseAmount({ ...weekly, amount: '0' }, 'week', calendar, limits)).toEqual({
      status: 'ready', value: { numerator: '0', denominator: '1' },
    });
    expect(fixedExpenseAmount({ ...weekly, enabled: false, amount: '' }, 'month', calendar, limits)).toEqual({ status: 'excluded' });
  });
});
