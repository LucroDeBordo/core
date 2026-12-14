/** MPL-2.0 · FT-012 e FT-014 · RCF §§8 e 10. */
import type { Metric } from '../domain/planning-arithmetic';
import { formatAmount } from './format-amount';

type Props = Readonly<{
  scenarioName: string;
  competence: string | null;
  fixed: Metric;
  usage: Metric;
  onEdit: (group: 'fixed' | 'usage') => void;
}>;

export function ScenarioExpenseOverview({ scenarioName, competence, fixed, usage, onEdit }: Props) {
  const groups = [
    { key: 'fixed', name: 'Despesas fixas', metric: fixed },
    { key: 'usage', name: 'Despesas variáveis por uso', metric: usage },
  ] as const;
  return <table className="expense-overview">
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
  </table>;
}
