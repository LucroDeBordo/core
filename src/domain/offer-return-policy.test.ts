/** MPL-2.0 · RCF §8 · Issue #3. */
import { expect, it } from 'vitest';
import { calculateOfferReturn, type ReturnInputs } from './offer-card';
import type { NumericInput } from './model';
const value = (text: string): NumericInput => ({ status: 'provided', value: text });
const missing: NumericInput = { status: 'not-provided', reason: 'Sem taxa.' };
const ready = (amount: string) => ({ status: 'ready' as const, value: { numerator: amount, denominator: '1' } });
const card = { distanceKm: ready('150'), durationMinutes: ready('120') };
const base: ReturnInputs = { distanceKm: value('2'), durationMinutes: value('30'), variableCostPerKm: value('1.5') };
function run(change: Partial<ReturnInputs> = {}) {
  return calculateOfferReturn(card, { ...base, ...change }, { maxDigits: 64, maxInputLength: 64 });
}
it('usa só o trecho vazio mesmo após uma viagem longa e mantém os totais', () => {
  expect(run()).toMatchObject({ additionalCost: ready('3'), totalDistanceKm: ready('152'), totalMinutes: ready('150') });
  expect(run({ policy: { timeRatePerHour: value('12') } }).additionalCost).toEqual(ready('6'));
  expect(run({ policy: { timeRatePerHour: missing } }).additionalCost.status).toBe('unavailable');
});
it('limita a previsão da modalidade selecionada sem alterar a distância percorrida', () => {
  expect(run({ policy: { minimumCost: value('4') } }).additionalCost).toEqual({ ...ready('4'), inputStatus: 'provided' });
  expect(run({ policy: { timeRatePerHour: value('12'), maximumCost: value('5') } }).additionalCost).toEqual({ ...ready('5'), inputStatus: 'provided' });
  expect(run({ policy: { maximumCost: value('0') } }).additionalCost).toEqual({ ...ready('0'), inputStatus: 'provided' });
});
it('ignora o piso para retorno inexistente e preserva os erros de limites e de quantidade', () => {
  const none = { distanceKm: value('0'), durationMinutes: value('0') };
  expect(run({ ...none, variableCostPerKm: missing, policy: { minimumCost: value('2') } }).additionalCost).toEqual({ ...ready('0'), inputStatus: 'provided' });
  for (const policy of [{ minimumCost: value('-1') }, { minimumCost: value('9'), maximumCost: value('4') }]) {
    expect(run({ ...none, policy }).additionalCost.status).toBe('unavailable');
  }
  expect(run({ distanceKm: missing, policy: { minimumCost: value('2') } }).additionalCost.status).toBe('unavailable');
  expect(run({ durationMinutes: value('0'), policy: { timeRatePerHour: value('12') } }).additionalCost.status).toBe('unavailable');
});
