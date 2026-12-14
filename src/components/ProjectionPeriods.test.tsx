/** MPL-2.0 · FT-012/014. */
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { INITIAL_EVALUATION_CONTEXTS } from '../domain/initial-scenarios';
import { ProjectionPeriods } from './ProjectionPeriods';

const contextId = INITIAL_EVALUATION_CONTEXTS.find(context => context.scheduleId === 'schedule-short')!.id;
const money = (numerator: string) => ({ numerator, denominator: '1' });
const value = { revenue: money('600'), plannedTotalCost: money('960'), netProfit: money('-360') };
function row(loss: string, key: string) {
  const html = renderToStaticMarkup(<ProjectionPeriods contextId={contextId} monthlyLostDays={loss} value={value} />);
  const content = html.split('data-period="' + key + '">')[1].split('</tr>')[0];
  return [...content.matchAll(/<td>([^<]+)<\/td>/gu)].map(match => match[1]);
}
it('preserva o prejuízo e a semana mesmo sem disponibilidade declarada', () => {
  expect(row('', 'perWeek')).toEqual(['140,00', '224,00', '-84,00']);
  expect(row('', 'perWorkingDay')).toEqual(Array(3).fill('Indisponível'));
  expect(row('0', 'perWorkingDay')).toEqual(['35,00', '56,00', '-21,00']);
  expect(row('0', 'perConnectedHour')).toEqual(['11,67', '18,67', '-7,00']);
  expect(row('18', 'perConnectedHour')).toEqual(Array(3).fill('Indisponível'));
});
