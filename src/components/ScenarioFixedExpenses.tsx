import { correspondeAoModelo } from '../ui/despesas';
/** MPL-2.0 · FT-014 · RCF §§7, 8 e 10. */
import type { FixedExpensesByScenario } from '../calculation-inputs';
import { newPlannerId } from '../calculation-file';
import type { Metric } from '../domain/planning-arithmetic';
import type { OperationalScenario } from '../domain/scenario';
import type { InputState } from './input-state';
import { FixedExpenseFields } from './FixedExpenseFields';
import { monthlyFixedExpenseSubtotal } from './fixed-expenses';
import { formatAmount } from './format-amount';
import { ipvaReference, licensingReference, type FixedExpenseReferenceId } from './fixed-expense-references';
import { contractExpenses } from './contract-expenses';

const limits = { maxInputLength: 128, maxDigits: 256 };
type Rows = FixedExpensesByScenario[string];

export function ScenarioFixedExpenses({ scenario, monthly, competence, guided, state: [byScenario, setByScenario] }: {
  guided?: boolean;
  scenario: OperationalScenario; monthly?: Metric; state: InputState<FixedExpensesByScenario>;
  competence?: string | null;
}) {
  const rows = byScenario[scenario.id] ?? [];
  const current = rows.filter(row => !row.archived);
  const archived = rows.filter(row => row.archived);
  const licensing = rows.find(row => row.referenceId === licensingReference.id);
  const ipva = rows.find(row => row.referenceId === ipvaReference.id);
  const inReferenceYear = competence?.slice(0, 4) === licensingReference.year;
  const ipvaApplies = competence?.slice(0, 4) === ipvaReference.year && scenario.vehicleId === ipvaReference.vehicleId;
  const subtotal = monthly ?? monthlyFixedExpenseSubtotal(current, scenario.calendarId, limits);
  function update(change: (previous: Rows) => Rows) {
    setByScenario(previous => ({ ...previous, [scenario.id]: change(previous[scenario.id] ?? []) }));
  }
  function archive(id: string, value: boolean) {
    update(previous => previous.map(row => row.id === id ? { ...row, archived: value } : row));
  }
  function includeReference(referenceId: FixedExpenseReferenceId) {
    const isIpva = referenceId === ipvaReference.id;
    if (isIpva ? !ipvaApplies : !inReferenceYear) return;
    const id = newPlannerId();
    const reference = isIpva ? ipvaReference : licensingReference;
    const row = { id, referenceId, name: reference.label, period: reference.period, enabled: true, archived: false,
      ...(isIpva ? { amount: '', percentage: { enabled: true, baseName: 'Valor venal do Yaris em SP para 2026',
        baseAmount: ipvaReference.baseAmount, rate: ipvaReference.rate } } : { amount: licensingReference.amount }) };
    update(previous => previous.some(item => item.referenceId === referenceId) ? previous : [...previous, row]);
  }
  return <details className="fixed-expenses" id={'fixed-expenses-' + scenario.id} aria-label={'Despesas fixas de ' + scenario.name}>
    <summary>Despesas fixas por mês <span>{subtotal.status === 'ready' ? 'R$ ' + formatAmount(subtotal.value, 2) : subtotal.reason}</span></summary>
    <p>Cadastre as despesas recorrentes de {scenario.name}. O subtotal considera as despesas ativas e converte os valores para o mês orçamentário.</p>
    {licensing?.enabled && !licensing.archived && !inReferenceYear &&
      <p role="status">O licenciamento cadastrado partiu da referência de 2026. Confira se o valor se aplica ao orçamento selecionado.</p>}
    {guided?<p>Confira seguro, licenciamento e IPVA em Custos essenciais do veículo. Lance aqui só despesas adicionais.</p>:<details><summary>Referência de licenciamento anual em SP</summary>
      <p>Em {licensingReference.year}, a taxa foi de R$ {licensingReference.amount} por veículo registrado em São Paulo.
        Inclua a taxa se você arca com ela e ainda não a cadastrou. O orçamento distribui o valor anual pelos meses.</p>
      <a href={licensingReference.source} target="_blank" rel="noreferrer">Consultar a publicação do Governo de São Paulo</a>
      {licensing ? <p>{licensing.archived ? 'A despesa está na lista de excluídas e pode ser restaurada.'
        : 'Referência já incluída neste cenário. Você pode editar o valor ou a ativação no cadastro.'}</p>
        : inReferenceYear && <button type="button" onClick={() => includeReference(licensingReference.id)}>Incluir licenciamento de SP no orçamento</button>}
      {!inReferenceYear && <p>A referência vale para 2026. Confira o exercício antes de usar um valor já cadastrado.</p>}
    </details>}
    {ipva?.enabled && !ipva.archived && !ipvaApplies &&
      <p role="status">O IPVA cadastrado usa uma referência paulista de 2026 para o Yaris. Confira o veículo e o exercício.</p>}
    {!guided&&scenario.vehicleId === ipvaReference.vehicleId && <details><summary>Referência de IPVA do Yaris em SP</summary>
      <p>Para o Yaris Sedan XL 1.5 automático fabricado em 2019, código {ipvaReference.vehicleCode}, a base de 2026
        é R$ {Number(ipvaReference.baseAmount).toLocaleString('pt-BR')},00. A simulação aplica a alíquota geral de {ipvaReference.rate}% ao ano.</p>
      <p>Confira o código do veículo, a UF de registro e se há isenção ou alíquota especial. Inclua esta despesa apenas
        se você arca com ela e ainda não a cadastrou. Você pode editar a base, a alíquota ou informar o valor anual conhecido.</p>
      <p><a href={ipvaReference.assessmentSource} target="_blank" rel="noreferrer">Consultar a tabela paulista de 2026</a>
        {' · '}<a href={ipvaReference.rateSource} target="_blank" rel="noreferrer">Conferir a alíquota no artigo 9º</a></p>
      {ipva ? <p>{ipva.archived ? 'O IPVA está na lista de excluídas e pode ser restaurado.'
        : 'O IPVA já foi incluído neste cenário. Revise os valores no cadastro.'}</p>
        : ipvaApplies ? <button type="button" onClick={() => includeReference(ipvaReference.id)}>Incluir IPVA de SP no orçamento</button>
        : <p>Selecione um mês de 2026 para usar esta referência.</p>}
    </details>}
    <details className="contract-expenses">
      <summary>Incluir despesas de contratos e serviços recorrentes</summary>
      <p>Escolha as despesas que você paga neste cenário. Em cada lançamento, informe o valor e o período que constam na sua cobrança. Se aluga o veículo, cadastre o aluguel como despesa fixa e confira as coberturas do contrato.</p>
      <ul>{contractExpenses.filter(item=>!guided||item.category!=='insurance').map(item => {
        const existing = rows.find(row => correspondeAoModelo(row,item.category));
        return <li key={item.category}>
          <button type="button" data-contract-category={item.category} disabled={Boolean(existing)} onClick={() => {
            const id = newPlannerId();
            update(previous => previous.some(row => correspondeAoModelo(row,item.category)) ? previous : [...previous, {
              id, category: item.category, name: item.name, amount: '', period: 'month', enabled: true, archived: false,
            }]);
          }}>Incluir {item.name.toLocaleLowerCase('pt-BR')}</button>
          {existing && <small>{existing.archived ? 'Use Restaurar nas despesas excluídas.' :
            existing.enabled ? 'Já incluída neste cenário.' : 'Já cadastrada e desativada.'}</small>}
        </li>;
      })}</ul>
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
