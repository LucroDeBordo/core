/** MPL-2.0 · FT-014 · RCF §§8 e 10. */
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { ScenarioExpenseOverview } from './ScenarioExpenseOverview';

it('apresenta o subtotal apurado quando outro grupo depende de dados', () => {
  const onEdit = vi.fn();
  const html = renderToStaticMarkup(<ScenarioExpenseOverview scenarioName="Operação de teste" competence="2026-12"
    fixed={{ status: 'ready', value: { numerator: '35', denominator: '4' } }}
    usage={{ status: 'unavailable', reason: 'Informe o número de viagens.' }} onEdit={onEdit} />);
  expect(html).toContain('Operação de teste');
  expect(html).toContain('12/2026');
  expect(html).toContain('R$ 8,75');
  expect(html).toContain('Informe o número de viagens.');
  expect(html).not.toContain('R$ 0,00');
  expect(html.match(/<th scope="row">/gu)).toHaveLength(2);
  expect(html.match(/<button\b/gu)).toHaveLength(2);
  expect(onEdit).not.toHaveBeenCalled();
});
