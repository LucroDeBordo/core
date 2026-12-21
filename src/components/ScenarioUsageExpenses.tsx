import { correspondeAoModelo } from '../ui/despesas';
import * as P from '../ui/pacto'
/** MPL-2.0 · FT-014 · RCF §§8 e 10. */
import { SalaryEntry } from './FinancialPlan';
import type { UsageExpensesByScenario } from '../calculation-inputs';
import { newPlannerId } from '../calculation-file';
import type { OperationalScenario } from '../domain/scenario';
import type { Metric } from '../domain/planning-arithmetic';
import { formatAmount } from './format-amount';
import type { InputState } from './input-state';
import { monthlyUsageExpenseSubtotal, usageUnitNames as units } from './usage-expense-draft';
import { cleaningGuide, pirassunungaToll, usagePresets } from './usage-expense-references';
import { maxSimulationTextLength } from './simulation-input';
import { MAX_MAINTENANCE_DRAFT_LENGTH } from './maintenance-draft';

const limits = { maxInputLength: 128, maxDigits: 256 };
type Rows = UsageExpensesByScenario[string];
type Row = Rows[number];

export function ScenarioUsageExpenses({ distance, scenario, competence, monthly, state: [byScenario, setByScenario] }: {
  distance?: string; scenario: OperationalScenario; competence: string | null; monthly?: Metric; state: InputState<UsageExpensesByScenario>;
}) {
  const rows = byScenario[scenario.id] ?? [];
  const current = rows.filter(row => !row.archived);
  const archived = rows.filter(row => row.archived);
  const toll = rows.find(row => row.referenceId === pirassunungaToll.id);
  const subtotal = monthly ?? monthlyUsageExpenseSubtotal(current.map(row=>P.porDistancia(row,distance??'')), scenario.id, competence, limits);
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
    <details><summary>Pedágio de Pirassununga por passagem</summary>
      <p>A tarifa publicada para carro de passeio na Anhanguera, km 215, foi de R$ {pirassunungaToll.rate} por passagem a partir de julho de 2026.
        Confira a tarifa da sua competência e ajuste o valor para eventuais descontos.</p>
      <p>Conte as passagens pela praça que ficam a seu cargo no mês, inclusive na volta. Desconte reembolsos e valores já lançados em outras despesas.</p>
      <a href={pirassunungaToll.source} target="_blank" rel="noreferrer">Consultar a tabela da ARTESP no Diário Oficial de SP</a>
      {toll ? <p>{toll.archived ? 'O pedágio está nas despesas excluídas e pode ser restaurado.'
        : 'Pedágio cadastrado neste cenário. Ajuste a taxa, a quantidade ou a ativação no lançamento.'}</p>
        : competence && competence >= pirassunungaToll.fromMonth ? <button type="button" onClick={() => {
          const id = newPlannerId();
          update(previous => previous.some(row => row.referenceId === pirassunungaToll.id) ? previous : [...previous, {
            id, referenceId: pirassunungaToll.id, name: pirassunungaToll.label, unit: pirassunungaToll.unit,
            enabled: true, archived: false, valuesByUnit: { passage: { rate: pirassunungaToll.rate, quantity: '' } },
          }]);
        }}>Incluir pedágio de Pirassununga</button> : <p>Selecione uma competência a partir de julho de 2026 para usar esta referência.</p>}
    </details>
    <details className="contract-expenses"><summary>Incluir estacionamento, lavagem e outros custos de uso</summary>
      <p>Cadastre um serviço por linha. Óleo do motor e filtro de óleo compartilham a troca. Alinhamento só entra quando cobrado à parte dos pneus. Confira o preço e a quantidade mensal.</p>
      <ul>{usagePresets.map(item => {
        const existing = rows.find(row => correspondeAoModelo(row,item.category));
        return <li key={item.category}><button type="button" disabled={Boolean(existing)} data-usage-category={item.category}
          onClick={() => {
            const id = newPlannerId();
            update(previous => previous.some(row => correspondeAoModelo(row,item.category)) ? previous : [...previous, {
              id, name: item.name, category: item.category, enabled: true, archived: false, unit: item.unit,
              valuesByUnit: { [item.unit]: { rate: item.rate, quantity: '' } },
            }]);
          }}>Incluir {item.name.toLocaleLowerCase('pt-BR')}</button>
          {existing && <small>{existing.archived ? 'Use Restaurar nas despesas excluídas.' : 'Já cadastrada neste cenário.'}</small>}
        </li>;
      })}</ul>
    </details>
    {current.map(row => {
      const values = P.porDistancia(row,distance??'').valuesByUnit[row.unit];
      const preset = usagePresets.find(item => item.category === row.category);
      return <fieldset key={row.id}>
        <legend>{row.name.trim() || 'Nova despesa variável'}</legend>
        {preset && <p>{preset.hint}{preset.category === 'trip-cleaning' &&
          <> <a href={cleaningGuide} target="_blank" rel="noreferrer">Consultar o guia de preços de lavagem</a></>}</p>}
        <label>Nome da despesa<input type="text" value={row.name} maxLength={MAX_MAINTENANCE_DRAFT_LENGTH}
          onChange={event => edit(row.id, { name: event.currentTarget.value })} /></label>
        <label>Unidade de uso<select value={row.unit} disabled={!!row.byDistance||row.referenceId === pirassunungaToll.id} onChange={event => edit(row.id, { unit: event.currentTarget.value as Row['unit'] })}>
          {Object.entries(units).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></label>
        <label>Taxa por {units[row.unit]} (R$)<input type="text" inputMode="decimal" value={values?.rate ?? ''} maxLength={maxSimulationTextLength}
          onChange={event => setValue(row.id, row.unit, 'rate', event.currentTarget.value)} /></label>
        <SalaryEntry label="Tarifa" tip="Multiplique pelo uso do mês. Antes de excluir, veja se combustível ou manutenção já cobrem este item." apply={v=>setValue(row.id,row.unit,'rate',v)} />
        <label>{row.byDistance?"Km da jornada · edite o vínculo em Custos":"Quantidade no mês ("+units[row.unit]+")"}<input readOnly={!!row.byDistance} type="text" inputMode="decimal" value={values?.quantity ?? ''} maxLength={maxSimulationTextLength}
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
