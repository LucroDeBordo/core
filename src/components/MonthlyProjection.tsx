/** MPL-2.0 · FT-012/014/016 · RCF §§8.2 e 10. */
import type { CalculationInputs } from '../calculation-inputs';
import type { Metric } from '../domain/planning-arithmetic';
import { formatAmount } from './format-amount';
import type { InputState } from './input-state';
import { emptyMonthlyProjection, projectMonth, type MonthlyProjectionDraft } from './monthly-projection';
import { MAX_MAINTENANCE_DRAFT_LENGTH } from './maintenance-draft';
import { maxSimulationTextLength } from './simulation-input';

type Props = {
  contextId: string; competence: string | null; fixed: Metric; usage: Metric; returns: Metric;
  state: InputState<CalculationInputs['projectionsByContext']>;
};
const amounts = [
  ['revenue', 'Repasse mensal estimado após retenções da plataforma (R$)'],
  ['extraordinary', 'Despesas extraordinárias previstas só para este mês (R$)'],
  ['fixedTaxes', 'Encargos fixos do mês ainda não cadastrados nas despesas (R$)'],
] as const;
const results = [
  ['revenue', 'Repasse mensal estimado'],
  ['extraordinary', 'Despesas extraordinárias do mês'],
  ['fixedTaxes', 'Encargos fixos adicionais'],
  ['operatingCost', 'Custo operacional projetado'],
  ['tithe', 'Dízimo sobre o repasse'],
  ['receiptTax', 'Imposto simulado sobre o repasse'],
  ['plannedTotalCost', 'Custo total projetado'],
  ['netProfit', 'Lucro líquido projetado'],
] as const;

export function MonthlyProjection({ contextId, competence, fixed, usage, returns, state: [monthly, setMonthly] }: Props) {
  const draft = monthly[contextId] ?? emptyMonthlyProjection;
  const result = projectMonth(contextId, competence, draft, fixed, usage, returns);
  function edit(change: Partial<MonthlyProjectionDraft>) {
    setMonthly(previous => ({ ...previous, [contextId]: { ...(previous[contextId] ?? emptyMonthlyProjection), ...change } }));
  }
  return <section className="monthly-projection" aria-labelledby="monthly-projection-title">
    <h3 id="monthly-projection-title">Projeção financeira mensal</h3>
    <details>
      <summary>Editar premissas da projeção</summary>
      <p>Use as estimativas deste mês e deste contexto. Inclua cada despesa uma única vez. Informe zero quando decidir que um item não terá valor na simulação.</p>
      <label>Como estimou o repasse mensal?
        <input value={draft.assumption} maxLength={MAX_MAINTENANCE_DRAFT_LENGTH} onChange={e => edit({ assumption: e.currentTarget.value })} />
      </label>
      {amounts.map(([key, label]) => <label key={key}>{label}
        <input id={'projection-' + key} inputMode="decimal" maxLength={maxSimulationTextLength} value={draft[key]}
          onChange={e => edit({ [key]: e.currentTarget.value })} />
      </label>)}
      <label><input type="checkbox" checked={draft.titheEnabled} onChange={e => edit({ titheEnabled: e.currentTarget.checked })} /> Incluir dízimo de 10% sobre o repasse</label>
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
    <p>Estimativa com as despesas cadastradas. Rubricas pendentes podem alterar o lucro. O imposto simulado serve apenas ao planejamento.</p>
    {result.status === 'ready' ? <>
      <p>Premissa de receita · {draft.assumption}</p>
      <dl className="projection-results">
        {results.map(([key, label]) => <div key={key}><dt>{label}</dt><dd>R$ {formatAmount(result.value[key], 2)}</dd></div>)}
        <div><dt>Margem sobre o repasse estimado</dt><dd>{result.value.margin.status === 'ready'
          ? formatAmount({ numerator: (BigInt(result.value.margin.value.numerator) * 100n).toString(),
            denominator: result.value.margin.value.denominator }, 2) + '%' : result.value.margin.reason}</dd></div>
      </dl>
    </> : <p role="status">{result.reason}</p>}
  </section>;
}
