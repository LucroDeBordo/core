/** MPL-2.0 · FT-014 · RCF §§8 e 10. */
import type { UsageExpensesByScenario } from '../calculation-inputs';
import { newPlannerId } from '../calculation-file';
import type { OperationalScenario } from '../domain/scenario';
import type { Metric } from '../domain/planning-arithmetic';
import type { CostUsageQuantity } from '../domain/usage-cost';
import { formatAmount } from './format-amount';
import type { InputState } from './input-state';
import { monthlyUsageExpenseSubtotal } from './usage-expense-draft';
import { maxSimulationTextLength } from './simulation-input';
import { MAX_MAINTENANCE_DRAFT_LENGTH } from './maintenance-draft';

const limits = { maxInputLength: 128, maxDigits: 256 };
const units: Record<CostUsageQuantity['unit'], string> = { km: 'km', hour: 'hora', trip: 'viagem', 'working-day': 'dia trabalhado' };
type Rows = UsageExpensesByScenario[string];
type Row = Rows[number];

export function ScenarioUsageExpenses({ scenario, competence, monthly, state: [byScenario, setByScenario] }: {
  scenario: OperationalScenario; competence: string | null; monthly?: Metric; state: InputState<UsageExpensesByScenario>;
}) {
  const rows = byScenario[scenario.id] ?? [];
  const current = rows.filter(row => !row.archived);
  const archived = rows.filter(row => row.archived);
  const subtotal = monthly ?? monthlyUsageExpenseSubtotal(current, scenario.id, competence, limits);
  function update(transform: (previous: Rows) => Rows) {
    setByScenario(previous => ({ ...previous, [scenario.id]: transform(previous[scenario.id] ?? []) }));
  }
  function edit(id: string, change: Partial<Pick<Row, 'name' | 'enabled' | 'unit' | 'archived'>>) {
    update(previous => previous.map(row => row.id === id ? { ...row, ...change } : row));
  }
  function setValue(id: string, unit: Row['unit'], field: 'rate' | 'quantity', value: string) {
    update(previous => previous.map(row => {
      if (row.id !== id) return row;
      const values = row.valuesByUnit[unit] ?? { rate: '', quantity: '' };
      return { ...row, valuesByUnit: { ...row.valuesByUnit, [unit]: { ...values, [field]: value } } };
    }));
  }
  return <details className="usage-expenses" id={'usage-expenses-' + scenario.id} aria-label={'Despesas variáveis de ' + scenario.name}>
    <summary>Despesas variáveis por mês <span>{subtotal.status === 'ready' ? 'R$ ' + formatAmount(subtotal.value, 2) : subtotal.reason}</span></summary>
    <p>O subtotal de {scenario.name} usa a taxa de cada despesa ativa e a quantidade prevista para o mês.</p>
    {current.map(row => {
      const values = row.valuesByUnit[row.unit];
      return <fieldset key={row.id}>
        <legend>{row.name.trim() || 'Nova despesa variável'}</legend>
        <label>Nome da despesa<input type="text" value={row.name} maxLength={MAX_MAINTENANCE_DRAFT_LENGTH}
          onChange={event => edit(row.id, { name: event.currentTarget.value })} /></label>
        <label>Unidade de uso<select value={row.unit} onChange={event => edit(row.id, { unit: event.currentTarget.value as Row['unit'] })}>
          {Object.entries(units).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></label>
        <label>Taxa por {units[row.unit]} (R$)<input type="text" inputMode="decimal" value={values?.rate ?? ''} maxLength={maxSimulationTextLength}
          onChange={event => setValue(row.id, row.unit, 'rate', event.currentTarget.value)} /></label>
        <label>Quantidade no mês ({units[row.unit]})<input type="text" inputMode="decimal" value={values?.quantity ?? ''} maxLength={maxSimulationTextLength}
          onChange={event => setValue(row.id, row.unit, 'quantity', event.currentTarget.value)} /></label>
        <label><input type="checkbox" checked={row.enabled} onChange={event => edit(row.id, { enabled: event.currentTarget.checked })} /> Ativa</label>
        <button type="button" onClick={() => edit(row.id, { archived: true })}>Excluir</button>
      </fieldset>;
    })}
    <button type="button" onClick={() => {
      const id = newPlannerId();
      update(previous => [...previous, { id, name: '', unit: 'km', valuesByUnit: {}, enabled: true, archived: false }]);
    }}>Adicionar despesa variável</button>
    {archived.length > 0 && <details><summary>Despesas excluídas ({archived.length})</summary>
      <ul>{archived.map(row => <li key={row.id}>{row.name || 'Despesa sem nome'} <button type="button"
        onClick={() => edit(row.id, { archived: false })}>Restaurar</button></li>)}</ul>
    </details>}
  </details>;
}
