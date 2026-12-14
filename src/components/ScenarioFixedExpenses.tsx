/** MPL-2.0 · FT-014 · RCF §§7, 8 e 10. */
import type { FixedExpensesByScenario } from '../calculation-inputs';
import { newPlannerId } from '../calculation-file';
import type { Metric } from '../domain/planning-arithmetic';
import type { OperationalScenario } from '../domain/scenario';
import type { InputState } from './input-state';
import { FixedExpenseFields } from './FixedExpenseFields';
import { monthlyFixedExpenseSubtotal } from './fixed-expenses';
import { formatAmount } from './format-amount';
import { licensingReference } from './licensing-reference';

const limits = { maxInputLength: 128, maxDigits: 256 };
type Rows = FixedExpensesByScenario[string];

export function ScenarioFixedExpenses({ scenario, monthly, competence, state: [byScenario, setByScenario] }: {
  scenario: OperationalScenario; monthly?: Metric; state: InputState<FixedExpensesByScenario>;
  competence?: string | null;
}) {
  const rows = byScenario[scenario.id] ?? [];
  const current = rows.filter(row => !row.archived);
  const archived = rows.filter(row => row.archived);
  const licensing = rows.find(row => row.referenceId === licensingReference.id);
  const inReferenceYear = competence?.slice(0, 4) === licensingReference.year;
  const subtotal = monthly ?? monthlyFixedExpenseSubtotal(current, scenario.calendarId, limits);
  function update(change: (previous: Rows) => Rows) {
    setByScenario(previous => ({ ...previous, [scenario.id]: change(previous[scenario.id] ?? []) }));
  }
  function archive(id: string, value: boolean) {
    update(previous => previous.map(row => row.id === id ? { ...row, archived: value } : row));
  }
  function includeLicensing() {
    if (!inReferenceYear) return;
    const id = newPlannerId();
    update(previous => previous.some(row => row.referenceId === licensingReference.id) ? previous : [...previous, {
      id, name: licensingReference.label, referenceId: licensingReference.id, amount: licensingReference.amount,
      period: licensingReference.period, enabled: true, archived: false,
    }]);
  }
  return <details className="fixed-expenses" id={'fixed-expenses-' + scenario.id} aria-label={'Despesas fixas de ' + scenario.name}>
    <summary>Despesas fixas por mês <span>{subtotal.status === 'ready' ? 'R$ ' + formatAmount(subtotal.value, 2) : subtotal.reason}</span></summary>
    <p>Cadastre as despesas recorrentes de {scenario.name}. O subtotal considera as despesas ativas e converte os valores para o mês orçamentário.</p>
    {licensing?.enabled && !licensing.archived && !inReferenceYear &&
      <p role="status">O licenciamento cadastrado partiu da referência de 2026. Confira se o valor se aplica ao orçamento selecionado.</p>}
    <details><summary>Referência de licenciamento anual em SP</summary>
      <p>Em {licensingReference.year}, a taxa foi de R$ {licensingReference.amount} por veículo registrado em São Paulo.
        Inclua a taxa se você arca com ela e ainda não a cadastrou. O orçamento distribui o valor anual pelos meses.</p>
      <a href={licensingReference.source} target="_blank" rel="noreferrer">Consultar a publicação do Governo de São Paulo</a>
      {licensing ? <p>{licensing.archived ? 'A despesa está na lista de excluídas e pode ser restaurada.'
        : 'Referência já incluída neste cenário. Você pode editar o valor ou a ativação no cadastro.'}</p>
        : inReferenceYear && <button type="button" onClick={includeLicensing}>Incluir licenciamento de SP no orçamento</button>}
      {!inReferenceYear && <p>A referência vale para 2026. Confira o exercício antes de usar um valor já cadastrado.</p>}
    </details>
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
