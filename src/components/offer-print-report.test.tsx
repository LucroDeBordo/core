/** MPL-2.0 · RCF §10 · FT-012. */
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { createCalculationInputs } from '../calculation-inputs';
import { OfferSimulator } from './OfferSimulator';
import { offerContexts } from './offer-context';

it('reúne a oferta selecionada, competência, resultados e decisão em um único relatório imprimível', () => {
  const offer = createCalculationInputs().offer;
  offer.contextId = offerContexts[0].id;
  offer.card = { driverPayout: '30', rotaProCostPerKm: '1', pickupKm: '2', tripKm: '8', pickupMinutes: '5', tripMinutes: '25' };
  offer.destination = 'Destino conferido';
  offer.territoriesByContext[offer.contextId] = 'outside';
  const props = { competence: '2026-12' };
  const html = renderToStaticMarkup(<OfferSimulator {...props} state={[offer, () => {}]} />);
  const report = html.match(/<article\b[^>]*class="offer-report"[^>]*>[\s\S]*?<\/article>/u)?.[0] ?? '';
  expect(report).toContain(offerContexts[0].label);
  expect(report).toMatch(/12\/2026|2026-12|dezembro de 2026/iu);
  expect(report).toContain('R$ 60,00/h');
  expect(report).toContain('Recusar na simulação.');
  expect(report).toMatch(/<li>[^<]*(território|área|destino)/iu);
  expect(report).not.toMatch(/<(input|select|fieldset)\b/u);
  expect(html.match(/class="offer-results"/gu)).toHaveLength(1);
  expect(html.match(/Recusar na simulação\./gu)).toHaveLength(1);
  expect(html).toMatch(/<button\b[^>]*>[\s\S]*?Imprimir (?:relatório da )?oferta/iu);
});
