/** MPL-2.0 · FT-012/014 · RCF §10. */
import type { ParcelaVeiculo } from '../ui/veiculo'
import type { FixedExpensesByScenario, UsageExpensesByScenario } from '../calculation-inputs';
import type { OperationalScenario } from '../domain/scenario';
import { formatAmount } from './format-amount';
import { monthlyFixedExpenseSubtotal } from './fixed-expenses';
import { monthlyUsageExpenseSubtotal, usageUnitNames } from './usage-expense-draft';
import { pirassunungaToll } from './usage-expense-references';
import { licensingReference, ipvaReference } from './fixed-expense-references';

const periods = { day: 'dia', week: 'semana', month: 'mês', year: 'ano' } as const;
const limits = { maxInputLength: 128, maxDigits: 256 };
type Props = {
  parcelasVeiculo?: readonly ParcelaVeiculo[];
  scenario: OperationalScenario; competence: string | null;
  fixedRows: FixedExpensesByScenario[string]; usageRows: UsageExpensesByScenario[string];
};

function enteredMoney(text: string | undefined, missing: string) {
  if (!text?.trim()) return missing;
  const value = text.trim();
  if (!/^\d+(?:,\d+)?$/u.test(value)) return 'Valor inválido';
  const [integer, fraction = ''] = value.split(',');
  return 'R$ ' + BigInt(integer).toLocaleString('pt-BR') + ',' + fraction.padEnd(2, '0');
}

export function BudgetExpenseBreakdown({ scenario, competence, fixedRows, usageRows, parcelasVeiculo=[] }: Props) {
  const fixed = fixedRows.filter(row => row.enabled && !row.archived).map(row => {
    const percentage = row.percentage;
    const base = percentage?.enabled
      ? (percentage.rate ? percentage.rate + '%' : 'Taxa pendente') + ' de ' + (percentage.baseName || 'base a identificar') +
        ' (' + enteredMoney(percentage.baseAmount, 'valor pendente') + ')'
      : enteredMoney(row.amount, 'Valor pendente');
    const reference = row.referenceId === ipvaReference.id ? 'IPVA paulista de 2026'
      : row.referenceId === licensingReference.id ? 'Licenciamento paulista de 2026' : '';
    return { id: row.id, name: row.name.trim() || 'Despesa fixa sem nome', basis: base + ' por ' + periods[row.period],
      reference, monthly: monthlyFixedExpenseSubtotal([row], scenario.calendarId, limits) };
  });
  const usage = usageRows.filter(row => row.enabled && !row.archived).map(row => {
    const value = row.valuesByUnit[row.unit];
    const unit = usageUnitNames[row.unit];
    const basis = enteredMoney(value?.rate, 'Taxa pendente') + ' por ' + unit +
      ' · Quantidade no mês (' + unit + '): ' + (value?.quantity || 'pendente');
    return { id: row.id, name: row.name.trim() || 'Despesa de uso sem nome', basis,
      reference: row.referenceId === pirassunungaToll.id ? 'ARTESP · Pirassununga, SP-330 · tarifa de julho de 2026'
        : row.category === 'trip-cleaning' ? 'Guia Loqal de Pirassununga para a estimativa inicial. O cálculo usa a taxa e a unidade cadastradas.' : '',
      monthly: monthlyUsageExpenseSubtotal([row], scenario.id, competence, limits) };
  });
  const essenciais=parcelasVeiculo.map(({id,name,basis,monthly})=>({
    id:'veiculo:'+id,name,basis,monthly,reference:''
  }));
  const rows = [...essenciais, ...fixed, ...usage];
  if (!rows.length) return null;
  return <table className="budget-expense-breakdown">
    <caption>Composição das despesas fixas e por uso{essenciais.length>0&&<small>Edite as parcelas do veículo em Custos.</small>}</caption>
    <thead><tr><th scope="col">Despesa e cálculo cadastrado</th><th scope="col">Valor mensal</th></tr></thead>
    <tbody>{rows.map(row => <tr key={row.id}>
      <th scope="row">{row.name}<small>{row.basis}</small>{row.reference && <small>Referência de origem · {row.reference}</small>}</th>
      <td>{row.monthly.status === 'ready' ? 'R$ ' + formatAmount(row.monthly.value, 2) : row.monthly.reason}</td>
    </tr>)}</tbody>
  </table>;
}
