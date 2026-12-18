/** MPL-2.0 · FT-012/014/016. */
import { expect, it } from 'vitest';
import { INITIAL_EVALUATION_CONTEXTS } from '../domain/initial-scenarios';
import { emptyMonthlyProjection, projectedKilometerCosts, projectMonth } from './monthly-projection';

const context = INITIAL_EVALUATION_CONTEXTS[0].id;
const metric = (numerator: string, denominator = '1') => ({ status: 'ready', value: { numerator, denominator } }) as const;
const draft = { ...emptyMonthlyProjection, revenue: '1000', assumption: '20 dias', extraordinary: '30',
  fixedTaxes: '10', taxMode: 'on', taxPercent: '5' } as const;
const parts = [metric('21', '2'), metric('0'), metric('14')] as const;

it('distingue cobertura integral de cobertura ausente', () => {
  const repair = { enabled: true, basis: 'Oficina', amount: '120', covered: '120' };
  const items = { 'specific-repairs': repair };
  const withRepair = { ...draft, extraordinaryByMonth: { '2026-12': items } };
  expect(projectMonth(context, '2026-12', withRepair, ...parts))
    .toMatchObject({ status: 'ready', value: { extraordinary: metric('30').value } });
  const missing = { ...draft, extraordinaryByMonth: {
    '2026-12': { 'specific-repairs': { ...repair, covered: '' } },
  } };
  expect(projectMonth(context, '2026-12', missing, ...parts))
    .toMatchObject({ status: 'unavailable', reason: expect.stringContaining('valor já coberto') });
});

it('deduz a cobertura do reparo apenas no mês e contexto escolhidos', () => {
  const repair = { enabled: true, amount: '120', covered: '70', basis: 'Orçamento da oficina' };
  const withRepair = { ...draft, extraordinaryByMonth: { '2026-12': { 'specific-repairs': repair } } };
  expect(projectMonth(context, '2026-12', withRepair, ...parts)).toMatchObject({ value: { extraordinary: metric('80').value } });
  expect(projectMonth(context, '2027-01', withRepair, ...parts)).toMatchObject({ value: { extraordinary: metric('30').value } });
  expect(projectMonth(context, '2026-12', { ...withRepair, excludedGroups: { extraordinary: true } }, ...parts))
    .toMatchObject({ value: { extraordinary: metric('0').value } });
  for (const change of [{ basis: '' }, { amount: '' }, { covered: '121' }]) {
    const modified = { ...draft, extraordinaryByMonth: { '2026-12': { 'specific-repairs': { ...repair, ...change } } } };
    expect(projectMonth(context, '2026-12', modified, ...parts).status).toBe('unavailable');
  }
});

it('preserva custos por km independentes de receita e suspende a divisão sem distância positiva', () => {
  function rates(totalDistanceKm: string, revenue = '1000') {
    const inputs = { ...draft, totalDistanceKm, revenue };
    return projectedKilometerCosts('2026-12', inputs, ...parts, projectMonth(context, '2026-12', inputs, ...parts));
  }
  expect(rates('100')).toMatchObject({ variable: metric('7','50'), operating: metric('129','200'), planned: metric('429','200'),
    revenue: metric('10'), net: metric('1571', '200') });
  expect(rates('100', '0')).toMatchObject({ revenue: metric('0'), net: metric('-129', '200') });
  const partial = { ...draft, totalDistanceKm: '100', extraordinary: '' };
  expect(projectedKilometerCosts('2026-12', partial, ...parts, projectMonth(context, '2026-12', partial, ...parts)))
    .toMatchObject({ revenue: metric('10'), net: { status: 'unavailable' } });
  expect(rates('100', '')).toMatchObject({ variable: metric('7','50'), operating: metric('129','200'), planned: { status: 'unavailable' } });
  for (const text of ['', '0', '-1']) expect(rates(text).status).toBe('unavailable');
});

it('deduz retorno, encargos e dízimo uma vez e usa a meta do contexto e da competência', () => {
  const projected = projectMonth(context, '2026-12', draft, ...parts);
  expect(projected).toMatchObject({ status: 'ready', value: { operatingCost: metric('129', '2').value,
    plannedTotalCost: metric('429', '2').value, netProfit: metric('1571', '2').value },
    goal: metric('4863', '20'), gap: metric('10847', '20') });
  expect(projectMonth(context, '2027-01', draft, ...parts)).toMatchObject({
    status: 'ready', gap: { status: 'unavailable' }, value: { netProfit: metric('1571', '2').value },
  });
});

it('preserva pendências, o zero informado e a alíquota inativa', () => {
  for (const change of [{ revenue: '' }, { fixedTaxes: '' }, { taxPercent: '100,1' }, { extraordinary: '' }]) {
    expect(projectMonth(context, '2026-12', { ...draft, ...change }, ...parts).status).toBe('unavailable');
  }
  expect(projectMonth(context, '2026-12', { ...draft, taxMode: 'off', taxPercent: '5', titheEnabled: false }, ...parts))
    .toMatchObject({ status: 'ready', value: { netProfit: metric('1871', '2').value } });
  expect(projectMonth(context, '2026-12', { ...draft, revenue: '0' }, ...parts))
    .toMatchObject({ status: 'ready', value: { netProfit: metric('-129', '2').value, margin: { status: 'unavailable' } } });
});
