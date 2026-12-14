/** MPL-2.0 · RCF §§9 e 10 · FT-005.2b. */
import type { CalculationInputs } from '../calculation-inputs';
import { inputField, type InputState } from './input-state';
import { calculateGreenMargin, calculateOfferCard, type OfferCardInputs } from '../domain/offer-card';
import { classifyOfferGains } from '../domain/offer-gain-bands';
import { checkOfferProfitFloor, describeGreenMargin } from '../domain/offer-profit-floor';
import { checkLegCaps, legCaps, type LegCapKey, type LegCaps } from '../domain/offer-leg-caps';
import { screenOfferWithRatingBand } from '../domain/offer-screening';
import { offerContexts, offerPolicyFor } from './offer-context';
import { formatAmount } from './format-amount';
import { maxSimulationTextLength, parseSimulationInput } from './simulation-input';
import { emptyReturnDraft, type ReturnDraft } from './return-drafts';
import { monthlyReturnExpense, previewOfferReturn } from './return-projection';
import { OfferReport } from './OfferReport';

const groups = [
  { name: 'Valores da oferta', fields: [['driverPayout', 'Repasse anunciado ao motorista (R$)'], ['rotaProCostPerKm', 'Custo por km do veículo no aplicativo de destino (R$/km)']] },
  { name: 'Coleta até o embarque', fields: [['pickupKm', 'Distância da coleta (km)'], ['pickupMinutes', 'Tempo da coleta (min)']] },
  { name: 'Viagem com o passageiro', fields: [['tripKm', 'Distância da viagem (km)'], ['tripMinutes', 'Tempo da viagem (min)']] },
] as const;
const limits = { maxDigits: 256, maxInputLength: maxSimulationTextLength };

type Card = ReturnType<typeof calculateOfferCard>;
function show(metric: Card['profit'], currency: boolean, unit = '') {
  if (metric.status === 'unavailable') return metric.reason;
  return (currency ? 'R$ ' : '') + formatAmount(metric.value, 2) + unit;
}
const gainFields = [
  { key: 'payoutPerKm', label: 'Ganho por quilômetro', unit: 'R$/km' },
  { key: 'payoutPerHour', label: 'Ganho por hora', unit: 'R$/h' },
] as const;
const edges = [
  { key: 'badBelow', label: 'Ruim abaixo de' },
  { key: 'goodFrom', label: 'Bom a partir de' },
] as const;
function parseBounds(bounds: Readonly<{ badBelow: string; goodFrom: string }>) {
  return { badBelow: parseSimulationInput(bounds.badBelow), goodFrom: parseSimulationInput(bounds.goodFrom) };
}
const bandText = {
  red: 'Vermelho — abaixo do limite ruim.',
  yellow: 'Amarelo — política de aceite pendente.',
  green: 'Verde — atingiu o limite bom.',
} as const;

export function OfferSimulator({ state, competence = null }: { state: InputState<CalculationInputs['offer']>; competence?: string | null }) {
  const [contextId, onSelectContext] = inputField(state, 'contextId');
  const [draft, setDraft] = inputField(state, 'card');
  const { policy, editPolicy } = offerPolicyFor(contextId, inputField(state, 'policiesByContext'));
  const { bounds, caps, disabledCaps, profitFloor, ratingBounds } = policy;
  const [returnsByContext, setReturnsByContext] = inputField(state, 'returnsByContext');
  const returnDraft = returnsByContext[contextId] ?? emptyReturnDraft;
  function editReturn<K extends keyof ReturnDraft>(key: K, value: ReturnDraft[K]) {
    setReturnsByContext(previous => ({
      ...previous,
      [contextId]: { ...(previous[contextId] ?? emptyReturnDraft), [key]: value },
    }));
  }
  const [rating, setRating] = inputField(state, 'rating');
  const [destination, setDestination] = inputField(state, 'destination');
  const [territories, setTerritories] = inputField(state, 'territoriesByContext');
  const territory = territories[contextId] ?? 'unchecked';
  const inputs: OfferCardInputs = {
    driverPayout: parseSimulationInput(draft.driverPayout), rotaProCostPerKm: parseSimulationInput(draft.rotaProCostPerKm),
    pickupKm: parseSimulationInput(draft.pickupKm), tripKm: parseSimulationInput(draft.tripKm),
    pickupMinutes: parseSimulationInput(draft.pickupMinutes), tripMinutes: parseSimulationInput(draft.tripMinutes),
  };
  const card = calculateOfferCard(inputs, limits);
  const reposition = previewOfferReturn(card, returnDraft, limits);
  const monthlyReturn = monthlyReturnExpense(reposition.additionalCost, returnDraft.monthlyEquivalentReturns, limits);
  const screening = screenOfferWithRatingBand(parseSimulationInput(rating), destination.trim() ? territory : 'unchecked', parseBounds(ratingBounds), limits);
  const gains = classifyOfferGains(card, {
    payoutPerKm: parseBounds(bounds.payoutPerKm), payoutPerHour: parseBounds(bounds.payoutPerHour),
  }, limits);
  const configuredFloor = parseSimulationInput(profitFloor);
  const floor = checkOfferProfitFloor(card.profitPercent, configuredFloor, limits);
  const greenMargin = calculateGreenMargin(parseSimulationInput(bounds.payoutPerKm.goodFrom), inputs.rotaProCostPerKm, limits);
  function capFor(key: LegCapKey): LegCaps[LegCapKey] {
    return disabledCaps[key] ? 'disabled' : parseSimulationInput(caps[key]);
  }
  const legs = checkLegCaps(inputs, {
    pickupKm: capFor('pickupKm'), pickupMinutes: capFor('pickupMinutes'),
    tripKm: capFor('tripKm'), tripMinutes: capFor('tripMinutes'),
  }, limits);
  const blockers = [...screening.blockers, ...legs.blockers];
  const pending = [...screening.pending, ...legs.pending];
  if (floor.status === 'reject') blockers.push(floor.reason);
  for (const { key, label } of gainFields) {
    if (gains[key].status === 'red') blockers.push(label + ' abaixo do limite ruim.');
  }
  let decision = 'Verificação pendente.';
  if (blockers.length) decision = 'Recusar na simulação.';
  else if (legs.pending.length === 0 && floor.status === 'met' && screening.status === 'continue-assessment' && gains.worst !== 'unavailable'
    && (gains.worst === 'yellow' || screening.band.status === 'yellow')) {
    decision = 'Atenção na simulação. A política para amarelos está pendente.';
  } else if (legs.pending.length === 0 && floor.status === 'met' && gains.worst === 'green' && screening.band.status === 'green' && screening.status === 'continue-assessment') {
    decision = 'Verde — aceitar na simulação com os limites informados.';
  }
  return (
    <section className="offer-simulator" aria-labelledby="simulador-oferta">
      <h2 id="simulador-oferta" tabIndex={-1}>Simulador de oferta</h2>
      <label htmlFor="offer-context">Contexto da simulação</label>
      <select id="offer-context" value={contextId} onChange={event => onSelectContext(event.currentTarget.value)}>
        <option value="">Simulação avulsa</option>
        {offerContexts.map(context => <option key={context.id} value={context.id}>{context.label}</option>)}
      </select>
      <p>Os limites informados ficam em cada contexto durante esta sessão. Alterne o contexto para comparar a mesma oferta.</p>
      <p>Transcreva o cartão manualmente. O lucro simulado usa o custo por quilômetro informado para o veículo ativo no aplicativo de destino.</p>
      <div className="offer-fields">
        {groups.map(group => <fieldset key={group.name}>
          <legend>{group.name}</legend>
          {group.fields.map(([key, label]) => <label key={key}>{label}
            <input id={'offer-' + key} inputMode="decimal" value={draft[key]} onChange={event => {
              const value = event.currentTarget.value;
              setDraft(previous => ({ ...previous, [key]: value }));
            }} />
          </label>)}
        </fieldset>)}
      </div>
      <OfferReport competence={competence} decision={decision} reasons={[...blockers, ...pending]}>
        <table className="offer-results" aria-live="polite">
          <caption>{offerContexts.find(c => c.id === contextId)?.label ?? 'Simulação avulsa'}</caption>
          <thead>
            <tr>
              <th scope="col">Métrica</th>
              <th scope="col">Valor</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Repasse por quilômetro</th>
              <td>{show(card.payoutPerKm, true, '/km')}</td>
            </tr>
            <tr>
              <th scope="row">Repasse por hora</th>
              <td>{show(card.payoutPerHour, true, '/h')}</td>
            </tr>
            <tr>
              <th scope="row">Lucro simulado da oferta</th>
              <td>{show(card.profit, true)}</td>
            </tr>
            <tr>
              <th scope="row">Percentual de lucro da oferta</th>
              <td>{show(card.profitPercent, false, '%')}</td>
            </tr>
          </tbody>
        </table>
      </OfferReport>
      <h3>Faixas de ganho da oferta</h3>
      <div className="offer-fields">
        {gainFields.map(({ key, label, unit }) => {
          const band = gains[key];
          return <fieldset key={key}>
            <legend>{label} ({unit})</legend>
            {edges.map(edge => <label key={edge.key}>{edge.label} ({unit})
              <input id={'offer-' + key + '-' + edge.key} inputMode="decimal" value={bounds[key][edge.key]}
                onChange={event => {
                  const value = event.currentTarget.value;
                  editPolicy(p => ({ ...p, bounds: { ...p.bounds, [key]: { ...p.bounds[key], [edge.key]: value } } }));
                }} />
            </label>)}
            <p aria-live="polite">{band.status === 'unavailable' ? 'Pendente — ' + band.reason : bandText[band.status]}</p>
          </fieldset>;
        })}
      </div>
      <h3>Tetos por trecho</h3>
      <p>Informe o máximo de cada trecho ou marque a opção sem teto. Zero limita o trecho a zero nesta simulação.</p>
      <div className="offer-fields">
        {legCaps.map(({ key, label, unit }) => <fieldset key={key}>
          <legend>{label}</legend>
          <label>Máximo ({unit})
            <input id={'offer-max-' + key} inputMode="decimal" value={caps[key]} disabled={disabledCaps[key]}
              onChange={event => {
                const value = event.currentTarget.value;
                editPolicy(p => ({ ...p, caps: { ...p.caps, [key]: value } }));
              }} />
          </label>
          <label><input id={'offer-no-max-' + key} type="checkbox" checked={disabledCaps[key]}
            onChange={event => {
              const checked = event.currentTarget.checked;
              editPolicy(p => ({ ...p, disabledCaps: { ...p.disabledCaps, [key]: checked } }));
            }} /> Sem teto para este trecho ({unit})</label>
        </fieldset>)}
      </div>
      <fieldset>
        <legend>Lucro mínimo da oferta</legend>
        <p>Margem na fronteira verde por km = 100 × (1 − custo por km do veículo / limite bom de ganho por km).</p>
        <div className="green-margin-reference" aria-live="polite">
          {greenMargin.status === 'ready' && <p>Referência calculada (aprox.) <strong>{formatAmount(greenMargin.value, 4)}%</strong></p>}
          <p>{describeGreenMargin(greenMargin, configuredFloor, limits)}</p>
        </div>
        <label>Piso de lucro configurado para o veículo (%)
          <input id="offer-profitFloor" inputMode="decimal" value={profitFloor}
            onChange={event => {
              const value = event.currentTarget.value;
              editPolicy(p => ({ ...p, profitFloor: value }));
            }} />
        </label>
        <p aria-live="polite">{floor.status === 'pending' ? 'Piso pendente — ' + floor.reason : floor.reason}</p>
      </fieldset>
      <fieldset>
        <legend>Conferência de nota e território</legend>
        <label>Nota do passageiro (mínimo 4,80)
          <input id="offer-rating" inputMode="decimal" value={rating} onChange={event => setRating(event.currentTarget.value)} />
        </label>
        {edges.map(edge => <label key={edge.key}>Nota — {edge.label}
          <input id={'offer-rating-' + edge.key} inputMode="decimal" value={ratingBounds[edge.key]}
            onChange={event => {
              const value = event.currentTarget.value;
              editPolicy(p => ({ ...p, ratingBounds: { ...p.ratingBounds, [edge.key]: value } }));
            }} />
        </label>)}
        <p>Use limites entre 4,80 e 5. Confira no aplicativo se a versão instalada permite a precisão informada.</p>
        <p aria-live="polite">{screening.band.status === 'unavailable' ? 'Faixa de nota pendente — ' + screening.band.reason : bandText[screening.band.status]}</p>
        <label>Região ou destino
          <input id="offer-destination" value={destination} onChange={event => {
            setDestination(event.currentTarget.value);
            setTerritories({});
          }} />
        </label>
        <label>Conferência manual do destino
          <select id="offer-territory" disabled={!destination.trim()} value={territory} onChange={event => {
            const value = event.currentTarget.value;
            if (value === 'unchecked' || value === 'inside' || value === 'outside') setTerritories(previous => ({ ...previous, [contextId]: value }));
          }}>
            <option value="unchecked">Ainda não conferido</option>
            <option value="inside">Dentro da área de operação</option>
            <option value="outside">Fora da área de operação</option>
          </select>
        </label>
      </fieldset>
      <details>
        <summary>Impacto do retorno sem passageiro</summary>
        <p>Estime o reposicionamento após o desembarque. O cartão e o semáforo usam a coleta e a viagem. Para simular a ausência de retorno, informe zero km e zero minutos.</p>
        <fieldset>
          <legend>Retorno previsto</legend>
          <label>Como estimar o gasto do trecho vazio
            <select id="offer-return-basis" value={returnDraft.basis} onChange={event => {
              const basis = event.currentTarget.value;
              if (basis === 'distance' || basis === 'time') editReturn('basis', basis);
            }}>
              <option value="distance">Pela distância percorrida</option>
              <option value="time">Pelo tempo de retorno</option>
            </select>
          </label>
          {([
            ['distanceKm', 'Distância do retorno (km)'],
            ['durationMinutes', 'Tempo do retorno (min)'],
            returnDraft.basis === 'time' ? ['timeRatePerHour', 'Custo de uma hora de retorno (R$/h)'] as const
              : ['variableCostPerKm', 'Custo operacional variável do retorno (R$/km)'] as const,
            ['minimumCost', 'Piso da estimativa (R$, opcional)'],
            ['maximumCost', 'Teto da estimativa (R$, opcional)'],
            ['alreadyCountedCost', 'Valor deste retorno já incluído no orçamento (R$, opcional)'],
          ] as const).map(([key, label]) => <label key={key}>{label}
            <input id={'offer-return-' + key} inputMode="decimal" value={returnDraft[key]} onChange={event => editReturn(key, event.currentTarget.value)} />
          </label>)}
        </fieldset>
        <p>Use a taxa do trecho sem passageiro. Deixe piso e teto vazios para usar o valor calculado.
          Depois de aplicar os limites, o simulador desconta o que você já contou para este mesmo trecho e período.
          Deixe o valor contabilizado em branco para ver a estimativa sem desconto.</p>
        <dl className="return-results" aria-live="polite">
          <dt>Distância de coleta, viagem e retorno</dt><dd>{show(reposition.totalDistanceKm, false, ' km')}</dd>
          <dt>Tempo de coleta, viagem e retorno</dt><dd>{show(reposition.totalMinutes, false, ' min')}</dd>
          <dt>Gasto variável adicional do retorno</dt><dd>{show(reposition.additionalCost, true)}</dd>
        </dl>
        <label htmlFor="offer-return-monthlyEquivalentReturns">Retornos semelhantes previstos por mês
          <input id="offer-return-monthlyEquivalentReturns" inputMode="decimal" maxLength={maxSimulationTextLength}
            aria-describedby="offer-return-monthly-hint" value={returnDraft.monthlyEquivalentReturns}
            onChange={event => editReturn('monthlyEquivalentReturns', event.currentTarget.value)} />
        </label>
        <small id="offer-return-monthly-hint">Informe quantos retornos como este você espera no mês. Uma média pode ter fração, como 2,5.</small>
        <dl aria-live="polite">
          <dt>Gasto adicional previsto com retornos no mês</dt>
          <dd id="offer-return-monthly-expense">{show(monthlyReturn, true)}</dd>
        </dl>
      </details>
    </section>
  );
}
