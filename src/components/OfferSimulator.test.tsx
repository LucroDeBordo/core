/** MPL-2.0 · RCF §§9 e 10 · FT-005.2b. */
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import App from '../App';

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
  expect(section.match(/<input\b/gu)).toHaveLength(29);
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
