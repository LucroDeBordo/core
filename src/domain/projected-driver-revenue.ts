/** MPL-2.0 · RCF §§7 e 8. */
import type { ExactLimits } from './exact';
import type { NumericInput } from './model';
import { planningArithmetic, type Metric } from './planning-arithmetic';
import { NUMERIC_RULES } from './validation';

/** Receita projetada para as viagens executáveis e o repasse médio do mesmo contexto. */
export function projectDriverRevenue(trips: Metric, averageDriverPayout: NumericInput, limits: ExactLimits): Metric {
  const { read, arithmetic } = planningArithmetic(limits);
  const payout = read(averageDriverPayout, NUMERIC_RULES.nonNegative, 'Repasse médio projetado');
  return arithmetic('multiply', trips, payout);
}
