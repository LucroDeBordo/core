/** MPL-2.0 · FT-014 · RCF §8. */
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import type { UsageExpensesByScenario } from '../calculation-inputs';
import { INITIAL_SCENARIOS } from '../domain/initial-scenarios';
import { ScenarioUsageExpenses } from './ScenarioUsageExpenses';

const scenario = INITIAL_SCENARIOS[0];
function render(rows: UsageExpensesByScenario[string]) {
  const update = vi.fn();
  const html = renderToStaticMarkup(<ScenarioUsageExpenses scenario={scenario} competence={null} state={[{ [scenario.id]: rows }, update]} />);
  expect(update).not.toHaveBeenCalled();
  return html;
}

it('permite iniciar uma despesa por uso no cenário sem rubricas anteriores', () => {
  const html = render([]);
  expect(html).toContain('Nenhuma despesa variável cadastrada.');
  expect(html).toMatch(/<button\b[^>]*>Adicionar despesa variável<\/button>/);
});

it('exibe controles com os dados da unidade selecionada e preserva o subtotal apurado', () => {
  const html = render([{ id: 'rubrica', name: 'Taxa por viagem', unit: 'trip', enabled: true, archived: false,
    valuesByUnit: { km: { rate: '0,90', quantity: '8' }, trip: { rate: '2,50', quantity: '3' } } }]);
  expect(html).toContain('R$ 7,50');
  for (const value of ['Taxa por viagem', '2,50', '3']) expect(html).toContain('value="' + value + '"');
  expect(html).toMatch(/<option\b(?=[^>]*value="trip")(?=[^>]*selected)[^>]*>/);
  expect(html).toMatch(/<input\b(?=[^>]*type="checkbox")(?=[^>]*checked)[^>]*>/);
  expect(html).not.toContain('value="0,90"');
});
