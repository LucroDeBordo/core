/** MPL-2.0 · RCF §9.1 · FT-005.1. */
import type { ExactLimits } from './exact';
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

export type ReturnInputs = Readonly<{ distanceKm: NumericInput; durationMinutes: NumericInput; variableCostPerKm: NumericInput }>;

/** Projeção dos três trechos e do gasto variável adicional depois do desembarque. */
export function calculateOfferReturn(card: Pick<ReturnType<typeof calculateOfferCard>, 'distanceKm' | 'durationMinutes'>,
  inputs: ReturnInputs, limits: ExactLimits) {
  const { read, arithmetic } = planningArithmetic(limits);
  const distance = read(inputs.distanceKm, NUMERIC_RULES.nonNegative, 'Distância do retorno (km)');
  const duration = read(inputs.durationMinutes, NUMERIC_RULES.nonNegative, 'Tempo do retorno (min)');
  const rate = read(inputs.variableCostPerKm, NUMERIC_RULES.nonNegative, 'Custo variável do retorno (R$/km)');
  const zeroDistance = distance.status === 'ready' && distance.value.numerator === '0';
  let minutes = duration;
  if (duration.status === 'ready' && duration.value.numerator === '0' && !zeroDistance) {
    minutes = { status: 'unavailable', reason: 'Para um retorno de zero minutos, confirme distância zero.' };
  }
  const additionalCost = zeroDistance ? distance : arithmetic('multiply', distance, rate);
  return {
    totalDistanceKm: arithmetic('add', card.distanceKm, distance),
    totalMinutes: arithmetic('add', card.durationMinutes, minutes),
    additionalCost,
  };
}
