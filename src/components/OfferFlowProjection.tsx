import type { Semana } from '../ui/semana'
import * as P from '../ui/pacto'
/** MPL-2.0 · JeanCarloEM · github.com/LucroDeBordo/core · RCF §§7, 8 e 10 · FT-004.7b. */
import type { Metric } from '../domain/planning-arithmetic';
import { projectDriverRevenue } from '../domain/projected-driver-revenue';
import { maxSimulationTextLength, parseSimulationInput } from './simulation-input';
import type { InputState } from './input-state';
import { previewScheduledFlow } from './scheduled-flow';
import { formatAmount } from './format-amount';
import { offerContexts } from './offer-context';
import { emptyFlowDraft, previewOfferFlow, type FlowDraft } from './offer-flow-draft';

const demandFields = [
  ['offers', 'Ofertas recebidas por hora'], ['rating', 'Ofertas com nota elegível (%)'],
  ['zone', 'Dentro da zona entre as elegíveis por nota (%)'], ['green', 'Verdes entre as elegíveis por nota e zona (%)'],
] as const;
const cycleFields = [
  ['occupancy', 'Ocupação do tempo conectado (%)'], ['pickup', 'Coleta (min)'], ['trip', 'Viagem (min)'],
  ['reposition', 'Reposicionamento (min)'], ['other', 'Demais tempos do ciclo (min)'],
] as const;
const periods = [['day', 'Dia trabalhado'], ['week', 'Semana orçamentária'], ['month', 'Mês orçamentário'], ['year', 'Ano orçamentário']] as const;
const outputs = [
  ['offersPerHour', 'Ofertas recebidas por hora'], ['afterRatingPerHour', 'Ofertas por hora após verificar a nota'],
  ['afterZonePerHour', 'Ofertas por hora após verificar nota e zona'], ['greenPerHour', 'Ofertas verdes por hora'],
  ['cycleMinutes', 'Duração média do ciclo (min)'], ['capacityPerHour', 'Capacidade física (viagens/h)'],
  ['executablePerHour', 'Viagens executáveis por hora sob as premissas'],
] as const;

/** Projeta somente viagens executáveis do contexto. Não altera a decisão da oferta ou a receita mensal informada. */
export function OfferFlowProjection({ week, contextId, state: [drafts, setDrafts] }: Readonly<{ week?: Semana; contextId: string; state: InputState<Record<string, FlowDraft>> }>) {
  const draft = drafts[contextId] ?? emptyFlowDraft;
  const result = previewOfferFlow(draft);
  const scheduled = previewScheduledFlow(contextId, result.executablePerHour, draft.monthlyLostDays,week);
  const payout = parseSimulationInput(draft.averageDriverPayout);
  /** Aplica o repasse às viagens exatas de cada período antes de formatar centavos. */
  function revenue(trips: Metric) {
    const amount = projectDriverRevenue(trips, payout, { maxInputLength: maxSimulationTextLength, maxDigits: 256 });
    return amount.status === 'ready' ? 'R$ ' + formatAmount(amount.value, 2) : amount.reason;
  }
  function edit(change: Partial<FlowDraft>) {
    setDrafts(previous => ({ ...previous, [contextId]: { ...(previous[contextId] ?? emptyFlowDraft), ...change } }));
  }
  function field([key, label]: typeof demandFields[number] | typeof cycleFields[number]) {
    let description: string = label;
    if (key === 'zone' && draft.zoneBasis === 'marginal') description = 'Dentro da zona entre todas as ofertas recebidas (%)';
    if (key === 'green' && draft.greenBasis === 'marginal') description = 'Verdes entre todas as ofertas recebidas (%)';
    return <label key={key}>{description}
      <input id={'flow-' + key} inputMode="decimal" value={draft[key]} onChange={event => edit({ [key]: event.currentTarget.value })} />
    </label>;
  }
  return <section className="offer-flow" aria-labelledby="flow-title">
    <h2 id="flow-title" tabIndex={-1}>Demanda e capacidade por hora</h2>
    <p>Contexto da projeção: {offerContexts.find(context => context.id === contextId)?.label ?? 'Simulação avulsa'}. <a href="#offer-context">Alterar contexto</a></p>
    <details>
      <summary>Editar premissas e consultar projeção</summary>
      <p>Informe as médias da operação para este contexto. A projeção usa apenas ofertas verdes. A política de aceite de amarelos está pendente.</p>
      <div className="offer-fields">
        <fieldset><legend>Demanda</legend>{demandFields.map(field)}
          {(['zone', 'green'] as const).map(stage => {
            const basis = stage === 'zone' ? 'zoneBasis' : 'greenBasis';
            const assumption = stage === 'zone' ? 'zoneAssumption' : 'greenAssumption';
            const name = stage === 'zone' ? 'zona' : 'verdes';
            return <div key={stage}>
              <label>Base da taxa de {name}
                <select id={'flow-' + basis} value={draft[basis]} onChange={event => {
                  const value = event.currentTarget.value;
                  if (value === 'conditional' || value === 'marginal') edit({ [basis]: value });
                }}>
                  <option value="conditional">Ofertas aprovadas na etapa anterior</option>
                  <option value="marginal">Todas as ofertas recebidas</option>
                </select>
              </label>
              {draft[basis] === 'marginal' && <label>Hipótese para aplicar a taxa de {name} às ofertas da etapa anterior
                <input id={'flow-' + assumption} value={draft[assumption]} onChange={event => edit({ [assumption]: event.currentTarget.value })} />
              </label>}
            </div>;
          })}
        </fieldset>
        <fieldset><legend>Ocupação e ciclo médio</legend>
          <p>Informe zero para etapas sem duração. Exclua dos minutos a espera já descontada na ocupação.</p>
          {cycleFields.map(field)}
        </fieldset>
      </div>
      <label>Repasse médio por viagem executável (R$, opcional)
        <input id="flow-averageDriverPayout" inputMode="decimal" maxLength={maxSimulationTextLength}
          aria-describedby="flow-payout-help" value={draft.averageDriverPayout}
          onChange={event => edit({ averageDriverPayout: event.currentTarget.value })} />
      </label>
      <p id="flow-payout-help">Informe quanto espera receber por viagem após as retenções da plataforma.
        A projeção multiplica essa média pelas viagens executáveis, antes das despesas.
        Ela não representa crédito recebido nem lucro e não altera a oferta ou o orçamento mensal.</p>
      <h3>Projeção sob as premissas informadas</h3>
      <dl aria-live="polite">{outputs.map(([key, label]) => {
        const metric = result[key];
        return <div key={key}><dt>{label}</dt><dd id={'flow-result-' + key}>
          {metric.status === 'ready' ? formatAmount(metric.value, 2) : metric.reason}
        </dd></div>;
      })}
        <div><dt>Receita projetada por hora conectada</dt>
          <dd id="flow-revenue-hour">{revenue(result.executablePerHour)}</dd></div>
      </dl>
      {result.assumptions.length > 0 && <ul aria-label="Hipóteses sobre as taxas marginais">
        {result.assumptions.map(reason => <li key={reason}>{reason}</li>)}
      </ul>}
      <h3>Projeção por jornada e período</h3>
      {scheduled ? <>
        {week?<p>Semana de trabalho · {week.days.length} dias por semana, {P.contarSemana(week).efetivos} dias em {week.month}. Folgas já descontadas no mês. Ajuste em Jornadas.</p>:<><label>Dias de trabalho perdidos por mês (hipótese)
          <input id="flow-monthlyLostDays" inputMode="decimal" value={draft.monthlyLostDays}
            onChange={event => edit({ monthlyLostDays: event.currentTarget.value })} />
        </label>
        <p>As horas semanais, mensais e anuais são equivalentes do calendário orçamentário.</p></>}
        <p>{week?"Semana típica sem folgas extras. Ano equivalente a 12 meses iguais. ":""}As viagens fracionárias representam médias projetadas.</p>
        <dl aria-live="polite">{periods.map(([key, label]) => {
          const { hours, trips } = scheduled[key];
          return <div key={key}><dt>{label}</dt>
            <dd id={'flow-hours-' + key}>Horas conectadas: {hours.status === 'ready' ? formatAmount(hours.value, 2) : hours.reason}</dd>
            <dd id={'flow-trips-' + key}>Viagens executáveis: {trips.status === 'ready' ? formatAmount(trips.value, 2) : trips.reason}</dd>
            <dd id={'flow-revenue-' + key}>Receita projetada · {revenue(trips)}</dd>
          </div>;
        })}</dl>
      </> : <p><a href="#offer-context">Selecione um contexto com jornada</a> para projetar os períodos.</p>}
    </details>
  </section>;
}
