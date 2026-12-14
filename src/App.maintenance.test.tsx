/** MPL-2.0 · RCF §§6.2 e 10 · FT-003.51. */
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import App from './App';

afterEach(() => vi.unstubAllGlobals());

function maintenanceSection(html: string) {
  const section = html.match(/<section\b[^>]*aria-labelledby="maintenance-title"[^>]*>[\s\S]*?<\/section>/u);
  expect(section).not.toBeNull();
  return section![0];
}

it('apresenta seis metas nominais no cenário equilibrado', () => {
  const html = renderToStaticMarkup(<App />);
  expect(html).toContain('Equilibrado · Metas mensais de lucro');
  expect(html).toContain('Comparar todos os cenários');
  expect(html.match(/<td\b[^>]*data-context=/gu)).toHaveLength(6);
  expect(html.match(/R\$\u00a0243,15/gu)).toHaveLength(3);
  expect(html.match(/R\$\u00a01\.621,00/gu)).toHaveLength(3);
});

it('permite informar o mês do cálculo e inicia sem uma competência presumida', () => {
  const html = renderToStaticMarkup(<App />);
  expect(html).toMatch(/<label for="calculation-competence">Mês de referência do cálculo<\/label>/u);
  expect(html).toMatch(/<input id="calculation-competence" type="month"[^>]*value=""/u);
});

it('oferece a simulação de manutenção a partir da tela inicial com adoção desmarcada', () => {
  const html = renderToStaticMarkup(<App />);
  expect(html).toContain('Planejamento financeiro');
  expect(html).toMatch(/<nav\b[^>]*role="toolbar"[^>]*>.*?<button\b[^>]*><span\b[^>]*aria-hidden="true".*?<\/span>Exportar cálculo \(\.json\)<\/button>.*?<\/nav>/u);
  expect(html).toMatch(/Importar cálculo \(\.json\).*?<input\b[^>]*type="file"[^>]*accept="\.json,application\/json"/u);
  expect(html).not.toContain('Confirmar importação');
  expect(html).not.toContain('Desfazer importação');
  const checkbox = html.match(/<input\b[^>]*\btype="checkbox"[^>]*>/iu);
  expect(checkbox).not.toBeNull();
  expect(checkbox?.[0]).not.toMatch(/\bchecked\b/iu);
  expect(maintenanceSection(html)).not.toMatch(/R\$\s*\d/u);
});

it('reconstrói a prévia pelo rascunho existente sem gravar na montagem', () => {
  const getItem = vi.fn(() => '{"schemaVersion":1,"profile":"balanced","adopted":true,"reason":"Revisão","kilometers":"100"}');
  const setItem = vi.fn();
  vi.stubGlobal('window', { localStorage: { getItem, setItem } });
  const html = renderToStaticMarkup(<App />);
  expect(getItem).toHaveBeenCalledWith('jcem.pro-uber:maintenance-preview');
  expect(html).toContain('Revisão');
  expect(html).toContain('R$ 29,50');
  expect(setItem).not.toHaveBeenCalled();
});

it('mantém o editor disponível e a versão desconhecida intacta', () => {
  const setItem = vi.fn();
  vi.stubGlobal('window', { localStorage: { getItem: () => '{"schemaVersion":2}', setItem } });
  const html = renderToStaticMarkup(<App />);
  expect(html).toContain('Simular a hipótese histórica');
  expect(html).toContain('incompatível');
  expect(maintenanceSection(html)).not.toMatch(/R\$\s*\d/u);
  expect(setItem).not.toHaveBeenCalled();
});
