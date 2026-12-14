/** MPL-2.0 · FT-014 · RCF §§7, 8 e 10. */
import type { FixedExpensesByScenario } from '../calculation-inputs';
import { newPlannerId } from '../calculation-file';
import type { Metric } from '../domain/planning-arithmetic';
import type { OperationalScenario } from '../domain/scenario';
import type { InputState } from './input-state';
import { FixedExpenseFields } from './FixedExpenseFields';
import { monthlyFixedExpenseSubtotal } from './fixed-expenses';
import { formatAmount } from './format-amount';

const limits = { maxInputLength: 128, maxDigits: 256 };
type Rows = FixedExpensesByScenario[string];

export function ScenarioFixedExpenses({ scenario, monthly, state: [byScenario, setByScenario] }: {
  scenario: OperationalScenario; monthly?: Metric; state: InputState<FixedExpensesByScenario>;
}) {
  const rows = byScenario[scenario.id] ?? [];
  const current = rows.filter(row => !row.archived);
  const archived = rows.filter(row => row.archived);
  const subtotal = monthly ?? monthlyFixedExpenseSubtotal(current, scenario.calendarId, limits);
  function update(change: (previous: Rows) => Rows) {
    setByScenario(previous => ({ ...previous, [scenario.id]: change(previous[scenario.id] ?? []) }));
  }
  function archive(id: string, value: boolean) {
    update(previous => previous.map(row => row.id === id ? { ...row, archived: value } : row));
  }
  return <details className="fixed-expenses" id={'fixed-expenses-' + scenario.id} aria-label={'Despesas fixas de ' + scenario.name}>
    <summary>Despesas fixas por mês <span>{subtotal.status === 'ready' ? 'R$ ' + formatAmount(subtotal.value, 2) : subtotal.reason}</span></summary>
    <p>Cadastre as despesas recorrentes de {scenario.name}. O subtotal considera as despesas ativas e converte os valores para o mês orçamentário.</p>
    {current.map(row => <FixedExpenseFields key={row.id} row={row}
      onEdit={(id, change) => update(previous => previous.map(item => item.id === id ? { ...item, ...change } : item))}
      onRemove={id => archive(id, true)} />)}
    <button type="button" onClick={() => {
      const id = newPlannerId();
      update(previous => [...previous, { id, name: '', amount: '', period: 'month', enabled: true, archived: false }]);
    }}>Adicionar despesa fixa</button>
    {archived.length > 0 && <details><summary>Despesas excluídas ({archived.length})</summary>
      <ul>{archived.map(row => <li key={row.id}>{row.name || 'Despesa sem nome'} <button type="button"
        onClick={() => archive(row.id, false)}>Restaurar</button></li>)}</ul>
    </details>}
  </details>;
}
