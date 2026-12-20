/** MPL-2.0 · JeanCarloEM · github.com/LucroDeBordo/core · RCF §§6.2 e 8.1 · FT-012/016. */
import { planningArithmetic, type Metric } from '../domain/planning-arithmetic';
import { NUMERIC_RULES } from '../domain/validation';
import { parseSimulationInput } from './simulation-input';

export const extraordinaryLabels = {
  'initial-preparation': 'Preparação ou regularização inicial',
  'specific-repairs': 'Reparos específicos',
  occurrences: 'Outras ocorrências não recorrentes',
} as const;
export type ExtraordinaryCategory = keyof typeof extraordinaryLabels;
export const extraordinaryCategories = Object.keys(extraordinaryLabels) as ExtraordinaryCategory[];
export type ExtraordinaryItem = { enabled: boolean; amount: string; covered: string; basis: string };
export type ExtraordinaryItems = Partial<Record<ExtraordinaryCategory, ExtraordinaryItem>>;
const { arithmetic, read } = planningArithmetic({ maxInputLength: 128, maxDigits: 256 });

/** O relatório e o motor usam as mesmas entradas exatas, inclusive para cobertura inválida. */
export function extraordinaryBreakdown(key: ExtraordinaryCategory, item: ExtraordinaryItem) {
  const name = extraordinaryLabels[key];
  const gross = read(parseSimulationInput(item.amount), NUMERIC_RULES.nonNegative, name + ' — valor previsto');
  const covered = read(parseSimulationInput(item.covered), NUMERIC_RULES.nonNegative, name + ' — valor já coberto');
  let net: Metric = item.basis.trim() ? arithmetic('subtract', gross, covered)
    : { status: 'unavailable', reason: name + ' — descreva o orçamento, comprovante ou hipótese do valor.' };
  if (net.status === 'ready' && BigInt(net.value.numerator) < 0n) {
    net = { status: 'unavailable', reason: name + ' — a parte já coberta supera o valor previsto.' };
  }
  return { gross, covered, net };
}

/** Parcela a somar ao orçamento, sem repetir valores cobertos. */
export function extraordinaryItemCost(key: ExtraordinaryCategory, item: ExtraordinaryItem): Metric {
  return extraordinaryBreakdown(key, item).net;
}

/** Sem detalhamento, conserva a parcela única dos cálculos anteriores à v15. */
export function monthlyExtraordinaryCost(other: string, items: ExtraordinaryItems | undefined): Metric {
  let result = read(parseSimulationInput(other), NUMERIC_RULES.nonNegative, 'Despesas extraordinárias');
  for (const key of extraordinaryCategories) {
    const item = items?.[key];
    if (item?.enabled) result = arithmetic('add', result, extraordinaryItemCost(key, item));
  }
  return result;
}
