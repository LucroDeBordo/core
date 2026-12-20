/** MPL-2.0 · RCF §7 · FT-004.6. */
import { expect, it } from 'vitest';
import { INITIAL_EVALUATION_CONTEXTS } from '../domain/initial-scenarios';
import { INITIAL_TIME_PARAMETERS } from '../domain/defaults';
import { previewScheduledFlow } from './scheduled-flow';
const ready = (numerator: string, denominator = '1') => ({ status: 'ready' as const, value: { numerator, denominator } });
const rate = ready('9','5');
const id = (schedule: string) => INITIAL_EVALUATION_CONTEXTS.find(item => item.scheduleId === schedule)!.id;

it('multiplica horas conectadas por 1,8 viagens/h no calendário 5 × 30/7 e em cada jornada', () => {
  const zero = previewScheduledFlow(id('schedule-short'), rate, '0');
  expect(zero).toMatchObject({ day: { hours: ready('3'), trips: ready('27','5') },
    week: { hours: ready('15'), trips: ready('27') },
    month: { hours: ready('450','7'), trips: ready('810','7') },
    year: { hours: ready('5400','7'), trips: ready('9720','7') } });
  expect(previewScheduledFlow(id('schedule-medium'), rate, '0')?.day.trips).toMatchObject(ready('54','5'));
  expect(previewScheduledFlow(id('schedule-long'), rate, '0')?.day.trips).toMatchObject(ready('72','5'));
});
it('usa a escala civil e deduz folgas uma única vez', () => {
  const week = {month:'2026-12',days:[1,2,3,4,5],loss:3,basis:{count:20,revenue:'4800',km:'2400'}};
  const result = previewScheduledFlow(id('schedule-medium'),rate,'3',week);
  expect(result?.month).toMatchObject({hours:ready('120'),trips:ready('216')});
  expect(result?.week.hours).toEqual(ready('30'));
});
it('conserva dependências independentes e os parâmetros iniciais', () => {
  const before = JSON.stringify(INITIAL_TIME_PARAMETERS);
  for (const loss of ['', '22', '-1', 'inválido']) {
    const result = previewScheduledFlow(id('schedule-short'), rate, loss);
    expect(result?.day.trips).toMatchObject(ready('27','5'));
    expect(result?.month.hours.status).toBe('unavailable');
  }
  expect(previewScheduledFlow(id('schedule-short'), rate, '2')?.month.trips).toMatchObject(ready('3672','35'));
  const missing = previewScheduledFlow(id('schedule-medium'), { status: 'unavailable', reason: 'Demanda pendente.' }, '0');
  expect(missing?.week.hours).toMatchObject(ready('30'));
  expect(missing?.week.trips).toEqual({ status: 'unavailable', reason: 'Demanda pendente.' });
  expect(previewScheduledFlow('', rate, '0')).toBeNull();
  expect(JSON.stringify(INITIAL_TIME_PARAMETERS)).toBe(before);
});
