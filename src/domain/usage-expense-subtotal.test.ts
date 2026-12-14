/** MPL-2.0 · FT-014 · RCF §8.1. */
import { expect, it } from 'vitest';
import type { CostItem, NumericParameter } from './model';
import type { CostUsageQuantity } from './usage-cost';
import { usageExpenseSubtotal } from './usage-expense-subtotal';
import { NUMERIC_RULES } from './validation';

const limits = { maxInputLength: 128, maxDigits: 96 };
const provenance = { kind: 'illustrative-hypothesis', source: 'Teste de unidades', date: null, competence: null, scope: { kind: 'global' }, reliability: 'conditional' } as const;
function entry(id: string, unit: CostUsageQuantity['unit'], quantity: string) {
  const cost: CostItem = { id, name: id, category: 'teste', enabled: true, nature: 'usage-variable', basis: { kind: 'usage', unit },
    amountParameterId: id + '-taxa', provenance, validity: { start: null, end: null }, recognition: 'planned-outflow',
    eventId: null, reconcilesReserveId: null, allocationRuleId: null };
  return { cost, quantity: { contextId: 'cenario', period: 'month', unit, value: { numerator: quantity, denominator: '1' } } as const };
}
function rate(id: string, unit: string, value: string): NumericParameter {
  return { id: id + '-taxa', name: id, unit, category: 'teste', input: { status: 'provided', value }, provenance,
    required: true, constraints: NUMERIC_RULES.nonNegative, dependencies: [] };
}
const km = entry('distância', 'km', '10');
const hours = entry('horas', 'hour', '3');
const rates = [rate(km.cost.id, 'BRL/km', '0.25'), rate(hours.cost.id, 'BRL/h', '2')];

it('soma saídas planejadas do mesmo período após converter cada taxa e quantidade para reais', () => {
  const result = usageExpenseSubtotal([km, hours], rates, 'cenario', 'month', limits);
  expect(result).toMatchObject({ status: 'ready', value: { numerator: '17', denominator: '2' } });
  const inactive = { cost: { ...km.cost, enabled: false }, quantity: null };
  expect(usageExpenseSubtotal([inactive], [], 'cenario', 'month', limits)).toMatchObject({ status: 'ready', value: { numerator: '0', denominator: '1' } });
});

it('preserva lacunas e identifica uso duplicado, unidade divergente e mistura de reconhecimento', () => {
  for (const rows of [[], [km, km], [{ ...km, quantity: null }], [{ ...km, quantity: hours.quantity }],
    [{ ...km, cost: { ...km.cost, recognition: 'planned-reserve' as const } }]]) {
    expect(usageExpenseSubtotal(rows, rates, 'cenario', 'month', limits)).toMatchObject({ status: 'unavailable', reason: expect.stringMatching(/\S/) });
  }
  expect(usageExpenseSubtotal([km], rates, 'outro', 'month', limits).status).toBe('unavailable');
  expect(usageExpenseSubtotal([hours], rates, 'cenario', 'week', limits).status).toBe('unavailable');
});

it('preserva zero explícito, exige a taxa ativa e verifica a identidade de itens inativos', () => {
  expect(usageExpenseSubtotal([entry('distância', 'km', '0')], rates, 'cenario', 'month', limits)).toMatchObject({
    status: 'ready', value: { numerator: '0', denominator: '1' },
  });
  for (const invalidRates of [[], [rate(km.cost.id, 'BRL/h', '1')], [rate(km.cost.id, 'BRL/km', '-1')]]) {
    expect(usageExpenseSubtotal([km], invalidRates, 'cenario', 'month', limits).status).toBe('unavailable');
  }
  const inactive = { cost: { ...km.cost, enabled: false }, quantity: null };
  for (const entries of [[inactive, km], [{ ...inactive, cost: { ...inactive.cost, id: '  ' } }]]) {
    expect(usageExpenseSubtotal(entries, [], 'cenario', 'month', limits).status).toBe('unavailable');
  }
});
