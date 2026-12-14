/** MPL-2.0 · FT-014 · RCF §8.1. */
import { expect, it } from 'vitest';
import { monthlyUsageExpenseSubtotal, type UsageExpenseDraft } from './usage-expense-draft';

const limits = { maxInputLength: 128, maxDigits: 96 };
const distance: UsageExpenseDraft = {
  id: 'distancia', name: 'Custo por distância', enabled: true, unit: 'km',
  valuesByUnit: { km: { rate: '2,50', quantity: '1,2' }, hour: { rate: '4', quantity: '0,5' } },
};
const trips: UsageExpenseDraft = {
  id: 'viagens', name: 'Custo por viagem', enabled: true, unit: 'trip', valuesByUnit: { trip: { rate: '2,10', quantity: '3' } },
};
const run = (rows: readonly UsageExpenseDraft[]) => monthlyUsageExpenseSubtotal(rows, 'scenario-balanced', '2026-12', limits);

it('soma valores mensais do formulário em pt-BR e conserva os valores de cada unidade', () => {
  const before = JSON.stringify([distance, trips]);
  expect(run([distance, trips])).toMatchObject({ status: 'ready', value: { numerator: '93', denominator: '10' } });
  expect(run([{ ...distance, unit: 'hour' }])).toMatchObject({ status: 'ready', value: { numerator: '2', denominator: '1' } });
  expect(monthlyUsageExpenseSubtotal([distance, trips], 'scenario-balanced', null, limits)).toEqual(run([distance, trips]));
  expect(JSON.stringify([distance, trips])).toBe(before);
});

it('exige taxa e quantidade da unidade selecionada e preserva zero e desativação', () => {
  for (const valuesByUnit of [{}, { km: { rate: '2,50', quantity: '' } }, { km: { rate: '', quantity: '1' } }, { km: { rate: '-1', quantity: '1' } }]) {
    expect(run([{ ...distance, valuesByUnit }])).toMatchObject({ status: 'unavailable', reason: expect.stringMatching(/\S/) });
  }
  expect(run([{ ...distance, unit: 'working-day' }]).status).toBe('unavailable');
  expect(run([{ ...distance, enabled: false, valuesByUnit: {} }])).toMatchObject({ status: 'ready', value: { numerator: '0', denominator: '1' } });
  expect(run([{ ...distance, valuesByUnit: { km: { rate: '7,55', quantity: '0' } } }])).toMatchObject({ status: 'ready', value: { numerator: '0', denominator: '1' } });
  expect(run([distance, distance]).status).toBe('unavailable');
});
