/** MPL-2.0 · RCF §9.1 · FT-005.1. */
import type { ExactLimits } from './exact';
import { compareExactRationals } from './exact-compare';
import type { NumericInput } from './model';
import { planningArithmetic, type Metric } from './planning-arithmetic';
import { NUMERIC_RULES } from './validation';

export type OfferCardInputs = Readonly<{
  driverPayout: NumericInput;
  pickupKm: NumericInput;
  tripKm: NumericInput;
  pickupMinutes: NumericInput;
  tripMinutes: NumericInput;
  rotaProCostPerKm: NumericInput;
}>;
const minutesPerHour: Metric = { status: 'ready', value: { numerator: '60', denominator: '1' } };
const percent: Metric = { status: 'ready', value: { numerator: '100', denominator: '1' } };

/** Indicadores da oferta informada. A classificação e o orçamento mensal são calculados separadamente. */
export function calculateOfferCard(inputs: OfferCardInputs, limits: ExactLimits) {
  const { read, arithmetic } = planningArithmetic(limits);
  function total(pickup: NumericInput, trip: NumericInput, unit: string): Metric {
    const sum = arithmetic('add', read(pickup, NUMERIC_RULES.nonNegative, 'Coleta (' + unit + ')'),
      read(trip, NUMERIC_RULES.nonNegative, 'Viagem (' + unit + ')'));
    if (sum.status === 'ready' && sum.value.numerator === '0') {
      return { status: 'unavailable', reason: 'O total de coleta e viagem (' + unit + ') precisa ser positivo.' };
    }
    return sum;
  }

  const payout = read(inputs.driverPayout, NUMERIC_RULES.positive, 'Repasse anunciado ao motorista');
  const distanceKm = total(inputs.pickupKm, inputs.tripKm, 'km');
  const durationMinutes = total(inputs.pickupMinutes, inputs.tripMinutes, 'min');
  const costPerKm = read(inputs.rotaProCostPerKm, NUMERIC_RULES.nonNegative, 'Custo por quilômetro do veículo no aplicativo de destino');
  const profit = arithmetic('subtract', payout, arithmetic('multiply', costPerKm, distanceKm));
  return { kind: 'offer-simulation', distanceKm, durationMinutes,
    payoutPerKm: arithmetic('divide', payout, distanceKm),
    payoutPerHour: arithmetic('multiply', arithmetic('divide', payout, durationMinutes), minutesPerHour),
    profit, profitPercent: arithmetic('multiply', arithmetic('divide', profit, payout), percent) } as const;
}

/** Referência econômica do limiar bom por km, usando o custo cadastrado no veículo. */
export function calculateGreenMargin(goodFrom: NumericInput, vehicleCost: NumericInput, limits: ExactLimits): Metric {
  const { read, arithmetic } = planningArithmetic(limits);
  const revenue = read(goodFrom, NUMERIC_RULES.positive, 'Limite bom de ganho por km');
  const cost = read(vehicleCost, NUMERIC_RULES.nonNegative, 'Custo por km do veículo');
  const one: Metric = { status: 'ready', value: { numerator: '1', denominator: '1' } };
  return arithmetic('multiply', percent, arithmetic('subtract', one, arithmetic('divide', cost, revenue)));
}

export type ReturnPolicy = Readonly<{
  timeRatePerHour?: NumericInput;
  minimumCost?: NumericInput;
  maximumCost?: NumericInput;
  alreadyCountedCost?: NumericInput;
}>;
export type ReturnInputs = Readonly<{ distanceKm: NumericInput; durationMinutes: NumericInput; variableCostPerKm: NumericInput; policy?: ReturnPolicy }>;

function estimateReturnCost(quantity: Metric, rate: Metric, policy: ReturnPolicy, limits: ExactLimits): Metric {
  const { read, arithmetic } = planningArithmetic(limits);
  const bound = (input: NumericInput | undefined, label: string) =>
    input === undefined ? undefined : read(input, NUMERIC_RULES.nonNegative, label);
  const minimum = bound(policy.minimumCost, 'Piso do retorno');
  const maximum = bound(policy.maximumCost, 'Teto do retorno');
  if (minimum?.status === 'unavailable') return minimum;
  if (maximum?.status === 'unavailable') return maximum;
  if (minimum && maximum) {
    const order = compareExactRationals(minimum.value, maximum.value, limits);
    if (order.status !== 'ready') return order;
    if (order.order > 0) return { status: 'unavailable', reason: 'O piso do retorno ultrapassa o teto.' };
  }
  if (quantity.status === 'ready' && quantity.value.numerator === '0') return quantity;
  const cost = arithmetic('multiply', quantity, rate);
  if (cost.status !== 'ready') return cost;
  if (minimum) {
    const order = compareExactRationals(cost.value, minimum.value, limits);
    if (order.status !== 'ready') return order;
    if (order.order < 0) return minimum;
  }
  if (maximum) {
    const order = compareExactRationals(cost.value, maximum.value, limits);
    if (order.status !== 'ready') return order;
    if (order.order > 0) return maximum;
  }
  return cost;
}

/** Estimativa do trecho vazio, independente do cartão da viagem com passageiro. */
export function calculateReturnLeg(inputs: ReturnInputs, limits: ExactLimits) {
  const { read, arithmetic } = planningArithmetic(limits);
  const distance = read(inputs.distanceKm, NUMERIC_RULES.nonNegative, 'Distância do retorno (km)');
  const duration = read(inputs.durationMinutes, NUMERIC_RULES.nonNegative, 'Tempo do retorno (min)');
  const zeroDistance = distance.status === 'ready' && distance.value.numerator === '0';
  let minutes = duration;
  if (duration.status === 'ready' && duration.value.numerator === '0' && !zeroDistance) {
    minutes = { status: 'unavailable', reason: 'Para um retorno de zero minutos, confirme distância zero.' };
  }
  const policy = inputs.policy ?? {};
  const hourly = policy.timeRatePerHour !== undefined;
  const quantity = hourly ? arithmetic('divide', minutes, minutesPerHour) : distance;
  const rate = read(policy.timeRatePerHour ?? inputs.variableCostPerKm, NUMERIC_RULES.nonNegative,
    hourly ? 'Custo do tempo de retorno (R$/h)' : 'Custo variável do retorno (R$/km)');
  const estimatedCost = estimateReturnCost(quantity, rate, policy, limits);
  let additionalCost = estimatedCost;
  if (policy.alreadyCountedCost !== undefined) {
    const counted = read(policy.alreadyCountedCost, NUMERIC_RULES.nonNegative, 'Valor já contabilizado para este retorno');
    const difference = arithmetic('subtract', estimatedCost, counted);
    additionalCost = difference.status === 'ready' && difference.value.numerator.startsWith('-')
      ? { status: 'ready', value: { numerator: '0', denominator: '1' } }
      : difference;
  }
  return { distance, minutes, additionalCost };
}

export function calculateOfferReturn(card: Pick<ReturnType<typeof calculateOfferCard>, 'distanceKm' | 'durationMinutes'>,
  inputs: ReturnInputs, limits: ExactLimits) {
  const leg = calculateReturnLeg(inputs, limits);
  const { arithmetic } = planningArithmetic(limits);
  return {
    totalDistanceKm: arithmetic('add', card.distanceKm, leg.distance),
    totalMinutes: arithmetic('add', card.durationMinutes, leg.minutes),
    additionalCost: leg.additionalCost,
  };
}
