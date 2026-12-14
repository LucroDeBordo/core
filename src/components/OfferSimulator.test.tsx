/** MPL-2.0 · RCF §§9 e 10 · FT-005.2b. */
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import App from '../App';
import { createCalculationInputs } from '../calculation-inputs';
import { INITIAL_EVALUATION_CONTEXTS } from '../domain/initial-scenarios';
import { OfferSimulator } from './OfferSimulator';
import { emptyReturnDraft } from './return-drafts';

it('liga a ferramenta manual à página inicial com critérios e entradas pendentes', () => {
  const html = renderToStaticMarkup(<App />);
  expect(html).toContain('href="#simulador-oferta"');
  const section = html.match(/<section class="offer-simulator"[\s\S]*?<\/section>/u)?.[0] ?? '';
  expect(section).toContain('Simulador de oferta');
  const contextOptions = section.match(/<select id="offer-context"[\s\S]*?<\/select>/u)?.[0] ?? '';
  expect(contextOptions.match(/<option\b/gu)).toHaveLength(19);
  expect(contextOptions).toContain('Simulação avulsa');
  expect(html.match(/aria-label="Simular oferta ·/gu)).toHaveLength(6);
  expect(section).toContain('Repasse anunciado ao motorista');
  expect(section).toContain('Custo por km do veículo no aplicativo de destino');
  expect(html.replace(/<[^>]+>/gu, ' ')).not.toMatch(/rota pro/iu);
  expect(section.match(/<input\b/gu)).toHaveLength(30);
  expect(section).toContain('id="offer-return-monthlyEquivalentReturns"');
  expect(section).toContain('id="offer-return-alreadyCountedCost"');
  expect(section).toContain('id="offer-return-basis"');
  expect(section).toContain('id="offer-return-minimumCost"');
  expect(section).toContain('id="offer-return-maximumCost"');
  for (const key of ['distanceKm', 'durationMinutes', 'variableCostPerKm']) expect(section).toContain('id="offer-return-' + key + '"');
  expect(section).toContain('Gasto variável adicional do retorno');
  for (const key of ['pickupKm', 'pickupMinutes', 'tripKm', 'tripMinutes']) {
    expect(section).toContain('id="offer-max-' + key + '"');
    expect(section).toContain('id="offer-no-max-' + key + '"');
  }
  expect(section).toContain('Teto de distância da coleta');
  expect(section).not.toContain('Verde — aceitar');
  expect(section).toContain('id="offer-rating-badBelow"');
  expect(section).toContain('id="offer-rating-goodFrom"');
  expect(section).toContain('Faixa de nota pendente');
  expect(section).toContain('id="offer-profitFloor" inputMode="decimal" value=""');
  expect(section).toContain('Piso pendente');
  expect(section).toContain('Margem na fronteira verde por km');
  expect(section).not.toContain('Referência calculada (aprox.)');
  for (const metric of ['payoutPerKm', 'payoutPerHour']) {
    for (const edge of ['badBelow', 'goodFrom']) {
      expect(section).toContain('id="offer-' + metric + '-' + edge + '" inputMode="decimal" value=""');
    }
  }
  expect(section).toContain('Faixas de ganho da oferta');
  expect(section).toMatch(/id="offer-territory"[^>]*disabled/u);
  expect(section).toContain('Verificação pendente.');
  expect(section).toContain('Confira manualmente o território');
  expect(section).not.toContain('Recusar na simulação.');
  expect(section).not.toMatch(/R\$\s*-?\d/u);
});

it('mostra a projeção mensal do contexto ativo com a dedução aplicada por retorno', () => {
  const { offer } = createCalculationInputs();
  const [first, second] = INITIAL_EVALUATION_CONTEXTS;
  offer.returnsByContext[first.id] = {
    ...emptyReturnDraft, distanceKm: '2', durationMinutes: '30', variableCostPerKm: '2,50',
    alreadyCountedCost: '1', monthlyEquivalentReturns: '3,5',
  };
  offer.returnsByContext[second.id] = { ...emptyReturnDraft, monthlyEquivalentReturns: '0' };
  function monthlyValue(contextId: string) {
    const html = renderToStaticMarkup(<OfferSimulator state={[{ ...offer, contextId }, () => {}]} />);
    return html.match(/<dd id="offer-return-monthly-expense">([^<]+)<\/dd>/u)?.[1];
  }
  expect(monthlyValue(first.id)).toBe('R$ 14,00');
  expect(monthlyValue(second.id)).toBe('R$ 0,00');
  expect(monthlyValue('')).toContain('Quantidade mensal');
});
