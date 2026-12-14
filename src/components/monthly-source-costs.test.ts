/** MPL-2.0 · FT-014/016. */
import { expect, it } from 'vitest';
import { createCalculationInputs } from '../calculation-inputs';
import { emptyMonthlyProjection } from './monthly-projection';
import { monthlySourceCost, type MonthlySource } from './monthly-source-costs';

it('apura apenas a parcela adicional sobre os km do orçamento e mantém as pendências independentes', () => {
  const inputs = createCalculationInputs();
  const operating = { ethanol: { ...inputs.fuel.ethanol, price: '3,40' },
    maintenance: { ...inputs.maintenance, adopted: true, profile: 'balanced' as const, reason: 'Planejamento', kilometers: '800' } };
  const cost = (key: MonthlySource, counted: string, totalDistanceKm = '100', enabled = true) =>
    monthlySourceCost(key, inputs.dashboardScenarioId, { ...emptyMonthlyProjection, totalDistanceKm,
      sources: { [key]: { enabled, counted } } }, operating);
  const ready = (n: string, d = '1') => ({ status: 'ready', value: { numerator: n, denominator: d } });
  expect(cost('ethanol', '10')).toEqual(ready('40'));
  expect(cost('maintenance', '5')).toEqual(ready('49', '2'));
  expect(cost('ethanol', '50')).toEqual(ready('0'));
  expect(cost('ethanol', '51').status).toBe('unavailable');
  expect(cost('ethanol', '').status).toBe('unavailable');
  expect(cost('ethanol', '0', '').status).toBe('unavailable');
  operating.ethanol.price = '';
  expect(cost('ethanol', '0').status).toBe('unavailable');
  expect(cost('ethanol', '0', '0')).toEqual(ready('0'));
  expect(cost('ethanol', '', '', false)).toEqual(ready('0'));
});

it('aplica a escolha individual antes de deduzir a manutenção já lançada', () => {
  const inputs = createCalculationInputs();
  const operating = { ethanol: inputs.fuel.ethanol,
    maintenance: { ...inputs.maintenance, profile: 'balanced' as const, adopted: true, reason: 'Revisões do veículo' } };
  const cost = (item: { enabled: boolean; rate?: string }) => monthlySourceCost('maintenance', inputs.dashboardScenarioId,
    { ...emptyMonthlyProjection, totalDistanceKm: '100', sources: { maintenance: {
      enabled: true, counted: '5', items: { 'oil-service': item },
    } } }, operating);
  expect(cost({ enabled: true, rate: '0,105' })).toEqual({ status: 'ready', value: { numerator: '51', denominator: '2' } });
  for (const item of [{ enabled: true, rate: '0' }, { enabled: false, rate: '' }]) {
    expect(cost(item)).toEqual({ status: 'ready', value: { numerator: '15', denominator: '1' } });
  }
  expect(cost({ enabled: true, rate: '' }).status).toBe('unavailable');
});
