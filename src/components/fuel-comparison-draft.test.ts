/** MPL-2.0 · RCF §§6.1 e 10 · FT-004.3b. */
import { expect, it } from 'vitest';
import { compareFuelDrafts, emptyFuelPair } from './fuel-comparison-draft';

it('inicia sem rendimento ou preço por ciclo e requer as duas simulações', () => {
  expect(compareFuelDrafts('urban', emptyFuelPair)).toMatchObject({ status: 'unavailable' });
  expect(compareFuelDrafts('urban', { ...emptyFuelPair, ethanol: { price: '3,40', efficiency: '6,8' } }))
    .toMatchObject({ status: 'unavailable', reason: expect.stringContaining('gasolina'), costs: {
      ethanol: { status: 'ready', value: { numerator: '1', denominator: '2' } }, gasoline: { status: 'unavailable' },
    } });
  expect(compareFuelDrafts('highway', { ...emptyFuelPair, gasoline: { price: '6,35', efficiency: '14,5' } }))
    .toMatchObject({ status: 'unavailable', costs: { gasoline: { status: 'ready', value: { numerator: '127', denominator: '290' } } } });
});

it('compara as entradas em pt-BR e conserva a ordem exata', () => {
  const ethanol = { price: '4', efficiency: '8' };
  for (const [price, expected] of [['5,0001', 'ethanol'], ['5', 'equal'], ['4,9999', 'gasoline']]) {
    expect(compareFuelDrafts('highway', { ethanol, gasoline: { price, efficiency: '10' } }))
      .toMatchObject({ status: 'compared', cycle: 'highway', lowerCost: expected });
  }
  expect(compareFuelDrafts('mixed', { ethanol, gasoline: { price: '1.000', efficiency: '0' } }).status).toBe('unavailable');
});
