/** MPL-2.0 · FT-012 e FT-014 · RCF §§8 e 10. */
import type { Metric } from '../domain/planning-arithmetic';
import { planningArithmetic } from '../domain/planning-arithmetic';
import { formatAmount } from './format-amount';
import { printReport } from './print-report';
import type { ReactNode } from 'react';
import { budgetGroupLabels, type BudgetGroup, type MonthlyProjectionDraft } from './monthly-projection';

const { arithmetic } = planningArithmetic({ maxInputLength: 128, maxDigits: 256 });

export type ContextReturn = Readonly<{ label: string; monthly: Metric }>;

type Props = Readonly<{
  guided?: boolean;
  scenarioName: string;
  competence: string | null;
  fixed: Metric;
  usage: Metric;
  linked?: Metric;
  excludedGroups?: MonthlyProjectionDraft['excludedGroups'];
  contextReturn?: ContextReturn;
  children?: ReactNode;
  onEdit: (group: 'fixed' | 'usage' | 'return') => void;
}>;

export function ScenarioExpenseOverview({ scenarioName, competence, fixed, usage, linked, excludedGroups, guided, contextReturn, onEdit, children }: Props) {
  const exclusions = (Object.keys(budgetGroupLabels) as BudgetGroup[]).filter(key => excludedGroups?.[key]);
  const groups = [
    { key: 'fixed', name: 'Despesas fixas', metric: fixed },
    { key: 'usage', name: 'Despesas variáveis por uso', metric: usage },
  ] as const;
  const subtotal = competence && contextReturn
    ? arithmetic('add', arithmetic('add', fixed, linked ? arithmetic('add', usage, linked) : usage), contextReturn.monthly)
    : null;
  return <div className={contextReturn ? 'budget-report' : undefined}><table className="expense-overview">
    <caption>Despesas cadastradas por mês · {scenarioName}
      <small>Competência {competence ? competence.slice(5) + '/' + competence.slice(0, 4) : 'não informada'}</small>
    </caption>
    <thead><tr><th scope="col">Grupo</th><th scope="col">Subtotal mensal</th><th scope="col">Painel</th></tr></thead>
    <tbody>{groups.map(({ key, name, metric }) => <tr key={key}>
      <th scope="row">{name}</th>
      <td>{metric.status === 'ready' ? 'R$ ' + formatAmount(metric.value, 2) : metric.reason}</td>
      <td><button type="button" aria-label={'Editar ' + name.toLowerCase() + ' de ' + scenarioName}
        onClick={() => onEdit(key)}>Editar</button></td>
    </tr>)}</tbody>
  </table>
    {contextReturn && <div className="expense-context">
      {exclusions.length > 0 && <p>Fora deste orçamento por sua escolha · {exclusions.map(key => budgetGroupLabels[key]).join(', ')}. {guided&&'Os custos essenciais do veículo continuam incluídos.'}</p>}
      <dl className="context-return-budget">
        <dt>Retorno sem passageiro · {contextReturn.label}</dt>
        <dd>{competence ? <>
          {competence.slice(5) + '/' + competence.slice(0, 4)} · {contextReturn.monthly.status === 'ready'
            ? 'R$ ' + formatAmount(contextReturn.monthly.value, 2) : contextReturn.monthly.reason}
        </> : 'Informe a competência do cálculo para incluir a estimativa no orçamento mensal.'}</dd>
        {subtotal && <>
          {linked && <><dt>{guided?'Energia e manutenção adicional':'Etanol e manutenção vinculados'} · parcela adicional no mês</dt>
            <dd>{linked.status === 'ready' ? 'R$ ' + formatAmount(linked.value, 2) : linked.reason}</dd></>}
          <dt>Subtotal mensal de despesas fixas, por uso e com retornos</dt>
          <dd data-context-expense-subtotal>{subtotal.status === 'ready'
            ? 'R$ ' + formatAmount(subtotal.value, 2) : subtotal.reason}</dd>
        </>}
      </dl>
      <button type="button" onClick={() => onEdit('return')}>Editar previsão de retornos</button>
      <button type="button" onClick={() => printReport('budget')}>Imprimir orçamento mensal</button>
    </div>}
    {children}
  </div>;
}
