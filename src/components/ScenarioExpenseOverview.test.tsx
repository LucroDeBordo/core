/** MPL-2.0 · JeanCarloEM · github.com/LucroDeBordo/core · FT-012/014/016 · RCF §§8 e 10. */
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { ScenarioExpenseOverview } from './ScenarioExpenseOverview';
import { PlanningDashboard } from './PlanningDashboard';
import { createCalculationInputs } from '../calculation-inputs';
import { offerContexts } from './offer-context';
import { emptyReturnDraft } from './return-drafts';
import type { Metric } from '../domain/planning-arithmetic';
import { emptyMonthlyProjection } from './monthly-projection';
import { ExtraordinaryReport } from './ExtraordinaryExpenses';

it('concilia as extraordinárias no relatório fora do formulário apenas no mês e no contexto ativos', () => {
  const inputs = createCalculationInputs();
  const context = offerContexts[0];
  inputs.offer.contextId = context.id;
  const repair = { enabled: true, basis: 'Cotação da oficina', amount: '120', covered: '70' };
  const draft = { ...emptyMonthlyProjection, extraordinary: '3,45', revenue: '1000', assumption: 'Estimativa',
    taxMode: 'off', titheEnabled: false, excludedGroups: { fixed: true, usage: true, returns: true, fixedTaxes: true },
    extraordinaryByMonth: { '2026-12': { 'specific-repairs': repair,
      occurrences: { ...repair, enabled: false, basis: 'Item inativo' } } } } as const;
  /** Isola a saída impressa das entradas editáveis do mesmo painel. */
  function report(competence: string | null, excluded = false) {
    const item = { ...draft, excludedGroups: { ...draft.excludedGroups, extraordinary: excluded } };
    const html = renderToStaticMarkup(<PlanningDashboard selection={[context.scenarioId, vi.fn()]}
      expenses={[{}, vi.fn()]} usageExpenses={[{}, vi.fn()]} projections={[{ [context.id]: item }, vi.fn()]}
      offer={inputs.offer} operating={{ ethanol: inputs.fuel.ethanol, maintenance: inputs.maintenance }}
      competence={competence} onSelectOfferContext={vi.fn()} />);
    return html.split('id="monthly-projection-title"')[1].split('</section>')[0].split('</details>').at(-1)!;
  }
  const output = report('2026-12');
  expect(output).toContain('Cotação da oficina');
  expect(output).toContain('Previsto · R$ 120,00');
  expect(output).toContain('Já coberto · R$ 70,00');
  expect(output).toContain('<td>R$ 50,00</td>');
  expect(output).toContain('<td>R$ 3,45</td>');
  expect(output).toContain('<td>R$ 53,45</td>');
  expect(output).toContain('<dt>Lucro líquido projetado</dt><dd>R$ 946,55</dd>');
  expect(output).not.toMatch(/Item inativo|<input/);
  for (const html of [report(null), report('2027-01'), report('2026-12', true)]) {
    expect(html).not.toContain('Cotação da oficina');
  }
});

it('explica a cobertura excessiva sem perder itens válidos e soma antes de arredondar', () => {
  const entry = { enabled: true, basis: 'Estimativa', amount: '0,004', covered: '0' };
  const items = { 'specific-repairs': entry, occurrences: entry };
  expect(renderToStaticMarkup(<ExtraordinaryReport items={items} other="0" />)).toContain('<td>R$ 0,01</td>');
  const html = renderToStaticMarkup(<ExtraordinaryReport items={{ ...items,
    occurrences: { ...entry, covered: '1' } }} other="2" />);
  expect(html).toContain('supera o valor previsto');
  expect(html).toContain('<td>R$ 0,00</td>');
  expect(html).toContain('<td>R$ 2,00</td>');
  expect(renderToStaticMarkup(<ExtraordinaryReport items={{}} other="10" />)).toBe('');
});

it('distingue cadastro vazio de exclusão explícita e mantém as fontes independentes no mesmo orçamento', () => {
  const inputs = createCalculationInputs();
  const context = offerContexts[0];
  inputs.offer.contextId = context.id;
  inputs.projectionsByContext[context.id] = { ...emptyMonthlyProjection, revenue: '1000', assumption: 'Teste',
    totalDistanceKm: '100', titheEnabled: false, taxMode: 'off', sources: { ethanol: { enabled: true, counted: '0' } } };
  const operating = { ethanol: { ...inputs.fuel.ethanol, price: '3,40', efficiency: '6,8' }, maintenance: inputs.maintenance };
  const render = () => renderToStaticMarkup(<PlanningDashboard selection={[context.scenarioId, vi.fn()]}
    expenses={[{}, vi.fn()]} usageExpenses={[{}, vi.fn()]} projections={[inputs.projectionsByContext, vi.fn()]} offer={inputs.offer}
    operating={operating} competence="2026-12" onSelectOfferContext={vi.fn()} />);
  expect(render()).toMatch(/data-context-expense-subtotal="true">Nenhuma despesa fixa cadastrada/);
  inputs.projectionsByContext[context.id] = { ...inputs.projectionsByContext[context.id],
    excludedGroups: { fixed: true, usage: true, returns: true, extraordinary: true, fixedTaxes: true } };
  const html = render();
  expect(html).toMatch(/data-context-expense-subtotal="true">R\$ 50,00/);
  expect(html).toContain('<dt>Lucro líquido projetado</dt><dd>R$ 950,00</dd>');
  expect(html).toContain('Fora deste orçamento por sua escolha');
});

it('soma os três grupos antes de arredondar e conserva o motivo de uma pendência', () => {
  const third: Metric = { status: 'ready', value: { numerator: '1', denominator: '3' } };
  function subtotal(monthly: Metric, competence: string | null) {
    const html = renderToStaticMarkup(<ScenarioExpenseOverview scenarioName="Operação de teste"
      competence={competence} fixed={third} usage={third}
      contextReturn={{ label: 'Jornada curta', monthly }} onEdit={vi.fn()} />);
    return html.match(/<dd data-context-expense-subtotal="true">([^<]+)<\/dd>/u)?.[1];
  }
  expect(subtotal(third, '2026-12')).toBe('R$ 1,00');
  expect(subtotal({ status: 'unavailable', reason: 'Informe a quantidade.' }, '2026-12')).toBe('Informe a quantidade.');
  expect(subtotal(third, null)).toBeUndefined();
});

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

it('atribui o retorno somente ao cenário do contexto ativo e ao mês do documento', () => {
  const inputs = createCalculationInputs();
  const context = offerContexts[0];
  const other = offerContexts.find(option => option.scenarioId !== context.scenarioId)!;
  inputs.offer.returnsByContext[context.id] = {
    ...emptyReturnDraft, distanceKm: '2', variableCostPerKm: '2,50', alreadyCountedCost: '1', monthlyEquivalentReturns: '3,5',
  };
  function budget(scenario: string, contextId: string, competence: string | null) {
    const html = renderToStaticMarkup(<PlanningDashboard selection={[scenario, vi.fn()]}
      expenses={[{}, vi.fn()]} usageExpenses={[{}, vi.fn()]} projections={[{}, vi.fn()]} offer={{ ...inputs.offer, contextId }}
      operating={{ ethanol: inputs.fuel.ethanol, maintenance: inputs.maintenance }}
      competence={competence} onSelectOfferContext={vi.fn()} />);
    return html.match(/<dl class="context-return-budget">([\s\S]*?)<\/dl>/gu) ?? [];
  }
  expect(budget('', context.id, '2026-12')).toHaveLength(1);
  expect(budget(context.scenarioId, context.id, '2026-12')[0]).toContain('12/2026 · R$ 14,00');
  expect(budget(context.scenarioId, context.id, null)[0]).toContain('Informe a competência');
  expect(budget(other.scenarioId, context.id, '2026-12')).toEqual([]);
  expect(budget('', '', '2026-12')).toEqual([]);
  expect(budget(other.scenarioId, other.id, '2026-12')[0]).toContain('Informe a previsão de retornos deste contexto.');
});
