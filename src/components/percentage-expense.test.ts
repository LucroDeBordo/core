/** MPL-2.0 · FT-014 · RCF §§7.2 e 8.1. */
import { describe, expect, it } from 'vitest';
import { fixedExpenseAmount } from './fixed-expense-row';

const limits = { maxInputLength: 128, maxDigits: 96 };
const calendar = { kind: 'budget', monthsPerYear: { numerator: '12', denominator: '1' } } as const;
const percentage = { enabled: true, baseName: 'Valor do contrato', baseAmount: '8400', rate: '1,25' };
const row = { id: 'contrato', name: 'Encargo anual', enabled: true, amount: '999', period: 'year', percentage } as const;

describe('Parcela percentual de uma despesa recorrente', () => {
  it('apura R$ 105 anuais e R$ 8,75 mensais sobre a base indicada', () => {
    expect(fixedExpenseAmount(row, 'year', calendar, limits)).toEqual({ status: 'ready', value: { numerator: '105', denominator: '1' } });
    expect(fixedExpenseAmount(row, 'month', calendar, limits)).toEqual({ status: 'ready', value: { numerator: '35', denominator: '4' } });
  });

  it('expõe pendências da base e da taxa sem recorrer ao valor monetário alternativo', () => {
    for (const change of [{ baseName: ' ' }, { baseAmount: '' }, { baseAmount: '-1' }, { rate: '' }, { rate: '-1' }]) {
      const input = { ...row, percentage: { ...percentage, ...change } };
      expect(fixedExpenseAmount(input, 'year', calendar, limits)).toMatchObject({
        status: 'unavailable', reason: expect.stringContaining(row.name),
      });
    }
  });

  it('distingue zero informado, modo monetário e exclusão da rubrica', () => {
    for (const change of [{ baseAmount: '0' }, { rate: '0' }]) {
      const input = { ...row, percentage: { ...percentage, ...change } };
      expect(fixedExpenseAmount(input, 'year', calendar, limits)).toMatchObject({ status: 'ready', value: { numerator: '0', denominator: '1' } });
    }
    const monetary = { ...row, percentage: { ...percentage, enabled: false, baseAmount: '' } };
    expect(fixedExpenseAmount(monetary, 'year', calendar, limits)).toMatchObject({ status: 'ready', value: { numerator: '999', denominator: '1' } });
    const excluded = { ...row, enabled: false, percentage: { ...percentage, baseAmount: '' } };
    expect(fixedExpenseAmount(excluded, 'year', calendar, limits)).toEqual({ status: 'excluded' });
  });
});
