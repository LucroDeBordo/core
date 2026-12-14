/** MPL-2.0 · FT-014 · RCF §§8 e 10. */
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import type { FixedExpenseDraft } from './fixed-expense-row';
import { FixedExpenseFields } from './FixedExpenseFields';

function render(row: FixedExpenseDraft) {
  const onEdit = vi.fn();
  const onRemove = vi.fn();
  const html = renderToStaticMarkup(<FixedExpenseFields row={row} onEdit={onEdit} onRemove={onRemove} />);
  expect(onEdit).not.toHaveBeenCalled();
  expect(onRemove).not.toHaveBeenCalled();
  return html;
}

it('exibe os dados cadastrados, a incidência selecionada e as quatro periodicidades', () => {
  const html = render({ id: 'seguro', name: 'Seguro do veículo', amount: '120,50', period: 'year', enabled: true });
  expect(html).toContain('<fieldset');
  expect(html).toContain('Seguro do veículo');
  expect(html).toContain('value="120,50"');
  for (const period of ['day', 'week', 'month', 'year']) expect(html).toContain('value="' + period + '"');
  expect(html).toMatch(/<option\b(?=[^>]*value="year")(?=[^>]*selected)[^>]*>/);
  expect(html).toMatch(/<input\b(?=[^>]*type="checkbox")(?=[^>]*checked)[^>]*>/);
  expect(html).toMatch(/<button\b/);
});

it('preserva valor em branco e ativação desligada ao renderizar uma despesa incompleta', () => {
  const html = render({ id: 'taxa', name: '', amount: '', period: 'week', enabled: false });
  expect(html).toMatch(/<option\b(?=[^>]*value="week")(?=[^>]*selected)[^>]*>/);
  expect(html).not.toMatch(/<input\b(?=[^>]*type="checkbox")(?=[^>]*checked)[^>]*>/);
  expect(html).toContain('value=""');
});

it('preserva a entrada monetária durante a digitação, antes da conversão pelo domínio', () => {
  for (const amount of ['1', '1000', '0,', '001,50', '1234567890123456789']) {
    expect(render({ id: 'taxa', name: 'Taxa', amount, period: 'month', enabled: true })).toContain('value="' + amount + '"');
  }
});
