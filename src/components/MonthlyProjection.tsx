/** MPL-2.0 · JeanCarloEM · github.com/LucroDeBordo/core · FT-012/014/016 · RCF §§8.2 e 10. */
import { SalaryEntry } from './FinancialPlan';
import type { CalculationInputs } from '../calculation-inputs';
import type { Metric } from '../domain/planning-arithmetic';
import { formatAmount } from './format-amount';
import type { InputState } from './input-state';
import { budgetGroupLabels, emptyMonthlyProjection, projectedKilometerCosts, projectMonth, type MonthlyProjectionDraft } from './monthly-projection';
import { MAX_MAINTENANCE_DRAFT_LENGTH } from './maintenance-draft';
import { maxSimulationTextLength } from './simulation-input';
import { ProjectionPeriods } from './ProjectionPeriods';
import { sourceNames, type MonthlySource } from './monthly-source-costs';
import { BudgetMaintenanceItems } from './BudgetMaintenanceItems';
import type { InitialProfileId } from '../domain/defaults';
import { ExtraordinaryExpenses, ExtraordinaryReport } from './ExtraordinaryExpenses';
import type { ExtraordinaryCategory, ExtraordinaryItem } from './extraordinary-costs';

type Props = {
  vehicle?: string;
  contextId: string; competence: string | null; fixed: Metric; usage: Metric; returns: Metric;
  state: InputState<CalculationInputs['projectionsByContext']>;
  monthlyLostDays?: string;
  sourceCosts: Record<MonthlySource, Metric>;
  maintenanceProfile: InitialProfileId;
};
const amounts = [
  ['revenue', 'Repasse mensal estimado após retenções da plataforma (R$)'],
  ['extraordinary', 'Outras despesas extraordinárias do mês, além das detalhadas abaixo (R$)'],
  ['fixedTaxes', 'Encargos fixos do mês ainda não cadastrados nas despesas (R$)'],
] as const;
const results = [
  ['revenue', 'Repasse mensal estimado'],
  ['extraordinary', 'Despesas extraordinárias do mês'],
  ['fixedTaxes', 'Encargos fixos adicionais'],
  ['operatingCost', 'Custo operacional projetado'],
  ['tithe', 'Dízimo (10% quando ativo)'], ['pledge','Oferta / pacto'],
  ['receiptTax', 'Imposto simulado sobre o repasse'],
  ['plannedTotalCost', 'Custo total projetado'],
  ['netProfit', 'Lucro líquido projetado'],
] as const;

/** Mantém editor, tela e impressão na mesma seleção de contexto e competência. */
export function MonthlyProjection({ contextId, competence, fixed, usage, returns, sourceCosts, vehicle, maintenanceProfile, monthlyLostDays = '', state: [monthly, setMonthly] }: Props) {
  const draft = monthly[contextId] ?? emptyMonthlyProjection;
  const items = (competence && draft.extraordinaryByMonth?.[competence]) || {};
  const result = projectMonth(contextId, competence, draft, fixed, usage, returns);
  const kilometers = projectedKilometerCosts(competence, draft, fixed, usage, returns, result);
  const enabledSources = (['ethanol', 'maintenance'] as const).filter(key => key==='ethanol'&&vehicle||draft.sources?.[key]?.enabled);
  function edit(change: Partial<MonthlyProjectionDraft>) {
    setMonthly(previous=>{
      const next={...(previous[contextId]??emptyMonthlyProjection),...change}
      if('revenue' in change||'totalDistanceKm' in change)delete next.week
      return {...previous,[contextId]:next}
    });
  }
  function editSource(key: MonthlySource, change: { enabled?: boolean; counted?: string }) {
    setMonthly(previous => {
      const current = previous[contextId] ?? emptyMonthlyProjection;
      const source = current.sources?.[key] ?? { enabled: false, counted: '' };
      return { ...previous, [contextId]: { ...current, sources: {
        ...current.sources, [key]: { ...source, ...change },
      } } };
    });
  }
  function editExtraordinary(key: ExtraordinaryCategory, change: Partial<ExtraordinaryItem>) {
    if (!competence) return;
    setMonthly(previous => {
      const current = previous[contextId] ?? emptyMonthlyProjection;
      const months = current.extraordinaryByMonth ?? {};
      const items = months[competence] ?? {};
      const item = items[key] ?? { enabled: false, amount: '', covered: '', basis: '' };
      return { ...previous, [contextId]: { ...current, extraordinaryByMonth: {
        ...months, [competence]: { ...items, [key]: { ...item, ...change } },
      } } };
    });
  }
  return <section className="monthly-projection" aria-labelledby="monthly-projection-title">
    <h3 id="monthly-projection-title">Projeção financeira mensal</h3>
    <details>
      <summary>Editar premissas da projeção</summary>
      <fieldset>
        <legend>Grupos de despesa a incluir no orçamento</legend>
        <p>Desmarque um grupo para retirá-lo apenas deste orçamento. Os valores cadastrados ficam disponíveis para reativação.
          Etanol e manutenção têm controles próprios abaixo.</p>
        {(Object.keys(budgetGroupLabels) as (keyof typeof budgetGroupLabels)[]).map(key => (
            <label key={key}>
              <input
                type="checkbox"
                data-budget-group={key}
                checked={!draft.excludedGroups?.[key]}
                onChange={e => {
                  const excluded = !e.currentTarget.checked;
                  setMonthly(previous => {
                    const current = previous[contextId] ?? emptyMonthlyProjection;
                    return {
                      ...previous,
                      [contextId]: {
                        ...current,
                        excludedGroups: { ...current.excludedGroups, [key]: excluded }
                      }
                    };
                  });
                }}
              />
              {budgetGroupLabels[key]}
            </label>
          ))}
      </fieldset>
      <p>Use as estimativas deste mês e deste contexto. Inclua cada despesa uma única vez. Informe zero quando decidir que um item não terá valor na simulação.</p>
      {draft.week&&<p>A edição direta de repasse ou distância desvincula a semana. Para ajustar os dias, use Jornadas.</p>}
      <label>Como estimou o repasse mensal?
        <input value={draft.assumption} maxLength={MAX_MAINTENANCE_DRAFT_LENGTH} onChange={e => edit({ assumption: e.currentTarget.value })} />
      </label>
      {amounts.map(([key, label]) => <div key={key}><label>{label}
        <input id={'projection-' + key} inputMode="decimal" maxLength={maxSimulationTextLength} value={draft[key]}
          disabled={key !== 'revenue' && draft.excludedGroups?.[key]}
          onChange={e => edit({ [key]: e.currentTarget.value })} />
        {key !== 'revenue' && draft.excludedGroups?.[key] && <small>{budgetGroupLabels[key]} fora deste orçamento. O valor digitado foi preservado.</small>}
      </label>
      {(key==='revenue'||!draft.excludedGroups?.[key])&&<SalaryEntry label={label} apply={v=>edit({[key]:v})}
        tip={key==='revenue'?'Confira o repasse após retenções. Use a base fiscal adequada no painel de provisões.':'Evite repetir despesas, encargos e coberturas ao reservar dinheiro.'}/>}
      </div>)}
      <ExtraordinaryExpenses month={competence} items={items}
        disabled={Boolean(draft.excludedGroups?.extraordinary)} onEdit={editExtraordinary} />
      <label>Distância total projetada no mês (km)
        <input id="projection-total-km" inputMode="decimal" maxLength={maxSimulationTextLength}
          value={draft.totalDistanceKm} aria-describedby="projection-distance-hint"
          onChange={e => edit({ totalDistanceKm: e.currentTarget.value })} />
      </label>
      <small id="projection-distance-hint">Some coleta, viagem com passageiro, retorno e demais deslocamentos do contexto. Este campo permite calcular os custos por quilômetro.</small>
      {(['ethanol', 'maintenance'] as const).map(key => {
        if(vehicle&&key==='ethanol')return <p key={key}>Energia e custos essenciais de {vehicle} incluídos. Ajuste em Veículo. As exclusões de fixos e variáveis valem somente para os itens opcionais.</p>;
        const source = draft.sources?.[key];
        if(vehicle&&key==='maintenance'&&!source?.enabled)return <p key={key}>Cadastre cada manutenção adicional em Despesas variáveis. A provisão histórica inclui serviços já contemplados no veículo.</p>;
        const metric = sourceCosts[key];
        return <fieldset key={key}>
          <legend>{sourceNames[key]}</legend>
          <label><input id={'budget-source-' + key} type="checkbox" checked={source?.enabled ?? false}
            onChange={e => editSource(key, { enabled: e.currentTarget.checked })} /> Incluir na projeção deste contexto</label>
          {source?.enabled && <>
            <p>{key === 'ethanol' ? 'O cálculo aplica o preço e o consumo de etanol à distância total projetada no mês.'
              : 'O cálculo aplica o perfil histórico de manutenção adotado à distância total projetada no mês.'}{' '}
              <a href={key === 'ethanol' ? '#ethanol-title' : '#maintenance-title'}>Editar {sourceNames[key].toLowerCase()}</a></p>
            {key === 'maintenance' && <BudgetMaintenanceItems profile={maintenanceProfile} items={draft.sources?.maintenance?.items ?? {}}
              onChange={items => edit({ sources: { ...draft.sources, maintenance: { ...source, items } } })} />}
            <label>Valor desta rubrica já incluído em outras despesas do mês (R$)
              <input id={'budget-counted-' + key} inputMode="decimal" maxLength={maxSimulationTextLength}
                value={source.counted} onChange={e => editSource(key, { counted: e.currentTarget.value })} />
            </label>
            <small>Considere também o que já entrou no retorno sem passageiro. Informe zero se esta for a única inclusão.</small>
            <p>Parcela adicional no orçamento · {metric.status === 'ready' ? 'R$ ' + formatAmount(metric.value, 2) : metric.reason}</p>
          </>}
        </fieldset>;
      })}
      <label><input type="checkbox" checked={draft.titheEnabled} onChange={e => edit({ titheEnabled: e.currentTarget.checked })} /> Incluir dízimo de 10% sobre o repasse líquido</label>
      <small>Oferta / pacto · {draft.pledge ? draft.pledge.mode==='percent'?draft.pledge.value+'% do repasse':'R$ '+draft.pledge.value+' por mês':'desligada'}. Configure em Dízimo e outros ajustes.</small>
      <label>Imposto sobre o repasse para esta simulação
        <select value={draft.taxMode} onChange={e => {
          const value = e.currentTarget.value;
          if (value === '' || value === 'on' || value === 'off') edit({ taxMode: value });
        }}>
          <option value="">Selecione</option><option value="off">Desativado</option><option value="on">Aplicar alíquota</option>
        </select>
      </label>
      {draft.taxMode === 'on' && <label>Alíquota simulada (%)
        <input id="projection-tax-percent" inputMode="decimal" maxLength={maxSimulationTextLength} value={draft.taxPercent}
          onChange={e => edit({ taxPercent: e.currentTarget.value })} />
      </label>}
    </details>
    {!draft.excludedGroups?.extraordinary && <ExtraordinaryReport items={items} other={draft.extraordinary} />}
    {enabledSources.length > 0 && <table>
        <caption id="monthly-projection-sources-title">Parcelas mensais por fonte
          <small>Valor a acrescentar depois de descontar as despesas já lançadas.</small>
        </caption>
        <thead>
          <tr>
            <th scope="col">Rubrica</th>
            <th scope="col">Parcela mensal</th>
          </tr>
        </thead>
        <tbody>
          {enabledSources.map(key => {
            const metric = sourceCosts[key];
            return (
              <tr key={key}>
                <th scope="row">{vehicle&&key==='ethanol'?'Energia e combustível':sourceNames[key]}</th>
                <td>{metric.status === 'ready' ? 'R$ ' + formatAmount(metric.value, 2) : metric.reason}</td>
              </tr>
            );
          })}
        </tbody>
      </table>}
    <p>Estimativa com as despesas cadastradas. Rubricas pendentes podem alterar o lucro. O imposto simulado serve apenas ao planejamento.</p>
    {result.status === 'ready' ? <>
      <p>Premissa de receita · {draft.assumption}</p>
      <dl className="projection-results">
        {results.map(([key, label]) => <div key={key}><dt>{label}</dt><dd>R$ {formatAmount(result.value[key], 2)}</dd></div>)}
        <div><dt>Margem sobre o repasse estimado</dt><dd>{result.value.margin.status === 'ready'
          ? formatAmount({ numerator: (BigInt(result.value.margin.value.numerator) * 100n).toString(),
            denominator: result.value.margin.value.denominator }, 2) + '%' : result.value.margin.reason}</dd></div>
        <div><dt>Meta mensal de lucro</dt><dd data-monthly-goal>{result.goal.status === 'ready'
          ? 'R$ ' + formatAmount(result.goal.value, 2) : result.goal.reason}</dd></div>
        <div><dt>Diferença entre o lucro projetado e a meta</dt><dd data-monthly-gap>{result.gap.status === 'ready'
          ? 'R$ ' + formatAmount(result.gap.value, 2) : result.gap.reason}</dd></div>
      </dl>
      {result.gap.status === 'ready' && <p>{BigInt(result.gap.value.numerator) > 0n
        ? 'O lucro projetado supera a meta pelo valor da diferença.'
        : result.gap.value.numerator === '0' ? 'O lucro projetado corresponde exatamente à meta.'
        : 'A diferença negativa indica quanto ainda falta para alcançar a meta.'}</p>}
      <ProjectionPeriods week={draft.week} contextId={contextId} monthlyLostDays={monthlyLostDays} value={result.value} />
    </> : <p role="status">{result.reason}</p>}
    <h4>Custos, repasse e lucro por quilômetro projetado</h4>
    {kilometers.status === 'ready' ? <>
      <p>Distância total no mês · {formatAmount(kilometers.distance, 2)} km</p>
      <dl className="projection-results">
        <div><dt>Custo de uso por km, com retorno</dt>
          <dd data-km-variable>{kilometers.variable.status === 'ready'
            ? 'R$ ' + formatAmount(kilometers.variable.value, 3) + '/km' : kilometers.variable.reason}</dd></div>
        <div><dt>Custo operacional por km, com fixos rateados</dt>
          <dd data-km-operating>{kilometers.operating.status === 'ready'
            ? 'R$ ' + formatAmount(kilometers.operating.value, 3) + '/km' : kilometers.operating.reason}</dd></div>
        <div><dt>Custo total planejado por km, com encargos e dízimo selecionados</dt>
          <dd data-km-planned>{kilometers.planned.status === 'ready'
            ? 'R$ ' + formatAmount(kilometers.planned.value, 3) + '/km' : kilometers.planned.reason}</dd></div>
        <div><dt>Repasse projetado por km total</dt>
          <dd data-km-revenue>{kilometers.revenue.status === 'ready'
            ? 'R$ ' + formatAmount(kilometers.revenue.value, 3) + '/km' : kilometers.revenue.reason}</dd></div>
        <div><dt>Lucro líquido projetado por km total</dt>
          <dd data-km-net>{kilometers.net.status === 'ready'
            ? 'R$ ' + formatAmount(kilometers.net.value, 3) + '/km' : kilometers.net.reason}</dd></div>
      </dl>
    </> : <p>{kilometers.reason}</p>}
  </section>;
}
