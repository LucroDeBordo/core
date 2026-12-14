/** MPL-2.0 · FT-014 · RCF §§8 e 10. */
import type { UsageExpensesByScenario } from '../calculation-inputs';
import type { OperationalScenario } from '../domain/scenario';
import type { CostUsageQuantity } from '../domain/usage-cost';
import { formatAmount } from './format-amount';
import type { InputState } from './input-state';
import { monthlyUsageExpenseSubtotal } from './usage-expense-draft';

const limits = { maxInputLength: 128, maxDigits: 256 };
const units: Record<CostUsageQuantity['unit'], string> = { km: 'km', hour: 'hora', trip: 'viagem', 'working-day': 'dia trabalhado' };

export function ScenarioUsageExpenses({ scenario, competence, state: [byScenario] }: {
  scenario: OperationalScenario; competence: string | null; state: InputState<UsageExpensesByScenario>;
}) {
  const current = (byScenario[scenario.id] ?? []).filter(row => !row.archived);
  const subtotal = monthlyUsageExpenseSubtotal(current, scenario.id, competence, limits);
  return <details className="usage-expenses" aria-label={'Despesas variáveis de ' + scenario.name}>
    <summary>Despesas variáveis por mês <span>{subtotal.status === 'ready' ? 'R$ ' + formatAmount(subtotal.value, 2) : subtotal.reason}</span></summary>
    <p>O subtotal de {scenario.name} usa a taxa de cada despesa ativa e a quantidade prevista para o mês.</p>
    {current.length > 0 && <ul>{current.map(row => {
      const values = row.valuesByUnit[row.unit];
      return <li key={row.id}><strong>{row.name || 'Despesa sem nome'}</strong> · {row.enabled ? 'Ativa' : 'Desativada'}
        <div>Taxa por {units[row.unit]}: {values?.rate ? 'R$ ' + values.rate : 'Não informada'}</div>
        <div>Quantidade no mês ({units[row.unit]}): {values?.quantity || 'Não informada'}</div>
      </li>;
    })}</ul>}
  </details>;
}
