/** MPL-2.0 · FT-016 · RCF §§8 e 9. */
import { expect, it } from 'vitest';
import { emptyReturnDraft } from './return-drafts';
import { monthlyReturnExpense, previewOfferReturn } from './return-projection';

const limits = { maxInputLength: 128, maxDigits: 256 };
const ready = (n: string, d = '1') => ({ status: 'ready', value: { numerator: n, denominator: d } }) as const;
const card = { distanceKm: ready('100'), durationMinutes: ready('120') };
const draft = { ...emptyReturnDraft, distanceKm: '2', durationMinutes: '30', variableCostPerKm: '2,5', alreadyCountedCost: '1' };

it('projeta apenas o retorno declarado e desconta o valor já apropriado por ocorrência', () => {
  const trip = previewOfferReturn(card, draft, limits);
  expect(trip.totalDistanceKm).toMatchObject(ready('102'));
  expect(trip.additionalCost).toMatchObject(ready('4'));
  expect(monthlyReturnExpense(trip.additionalCost, '3,5', limits)).toMatchObject(ready('14'));
});

it('usa a política por tempo do cartão antes de projetar o mês', () => {
  const trip = previewOfferReturn(card, { ...draft, basis: 'time', timeRatePerHour: '12', maximumCost: '5,5' }, limits);
  expect(trip.additionalCost).toMatchObject(ready('9', '2'));
  expect(monthlyReturnExpense(trip.additionalCost, '2', limits)).toMatchObject(ready('9'));
});

it('preserva pendências e distingue a ausência de quantidade da hipótese explícita de zero retornos', () => {
  const missing = { status: 'unavailable', reason: 'Informe o custo do retorno.' } as const;
  expect(monthlyReturnExpense(missing, '0', limits)).toMatchObject(ready('0'));
  expect(monthlyReturnExpense(missing, '1', limits)).toMatchObject(missing);
  for (const quantity of ['', '-1', 'x']) {
    expect(monthlyReturnExpense(ready('4'), quantity, limits).status).toBe('unavailable');
  }
});
