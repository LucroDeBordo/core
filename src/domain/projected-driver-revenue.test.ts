/** MPL-2.0 · RCF §§7 e 8. */
import { expect, it } from 'vitest';
import { projectDriverRevenue } from './projected-driver-revenue';
import type { Metric } from './planning-arithmetic';

const limits = { maxInputLength: 128, maxDigits: 256 };
const trips = (numerator: string, denominator = '1'): Metric => ({ status: 'ready', value: { numerator, denominator } });
const payout = { status: 'provided' as const, value: '12.50' };

it('multiplica 9/5 viagens por R$ 12,50 sem arredondar a quantidade', () => {
  expect(projectDriverRevenue(trips('9', '5'), payout, limits)).toEqual(trips('45', '2'));
});
it('conserva zero explícito nas viagens e no repasse', () => {
  expect(projectDriverRevenue(trips('0'), payout, limits)).toEqual(trips('0'));
  expect(projectDriverRevenue(trips('3'), { status: 'confirmed-zero', value: '0' }, limits)).toEqual(trips('0'));
});
it('mantém repasse ausente ou negativo indisponível', () => {
  expect(projectDriverRevenue(trips('3'), { status: 'not-provided', reason: 'Sem média.' }, limits))
    .toMatchObject({ status: 'unavailable', reason: expect.stringContaining('Sem média.') });
  expect(projectDriverRevenue(trips('3'), { status: 'provided', value: '-5' }, limits).status).toBe('unavailable');
});
it('preserva o motivo da quantidade de viagens indisponível', () => {
  const pending: Metric = { status: 'unavailable', reason: 'Sem demanda medida.' };
  expect(projectDriverRevenue(pending, payout, limits)).toEqual(pending);
});
