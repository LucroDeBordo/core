/** MPL-2.0 · RCF §10 · FT-012. */
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { createCalculationInputs } from '../calculation-inputs';
import { offerContexts } from './offer-context';
import { OfferSimulator } from './OfferSimulator';

function renderTable(offer: ReturnType<typeof createCalculationInputs>['offer']) {
  const html = renderToStaticMarkup(<OfferSimulator state={[offer, () => {}]} />);
  const table = html.match(/<table\b[^>]*>[\s\S]*?<\/table>/u)?.[0] ?? '';
  expect(table).toContain('<caption');
  expect(table.match(/<th\b[^>]*scope="row"/gu)).toHaveLength(4);
  return table;
}

it('apresenta a mesma oferta no contexto selecionado e identifica os valores por unidade', () => {
  const offer = createCalculationInputs().offer;
  offer.contextId = offerContexts[0].id;
  offer.card = { driverPayout: '30', rotaProCostPerKm: '1', pickupKm: '2', tripKm: '8', pickupMinutes: '5', tripMinutes: '25' };
  const table = renderTable(offer);
  expect(table).toContain(offerContexts[0].label);
  for (const metric of ['R$ 3,00/km', 'R$ 60,00/h', 'R$ 20,00', '66,67%']) expect(table).toContain(metric);
});

it('mantém a identificação avulsa e explica as métricas indisponíveis sem exibir quantias fictícias', () => {
  const table = renderTable(createCalculationInputs().offer);
  expect(table).toContain('Simulação avulsa');
  expect(table).not.toMatch(/R\$\s*-?\d/u);
  const values = Array.from(table.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gu), match => match[1]);
  expect(values).toHaveLength(4);
  for (const value of values) expect(value.trim().length).toBeGreaterThan(5);
});
