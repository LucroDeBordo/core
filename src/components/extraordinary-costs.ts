/** MPL-2.0 · RCF §§6.2 e 8.1 · Despesas previstas na competência escolhida. */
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

export function extraordinaryItemCost(key: ExtraordinaryCategory, item: ExtraordinaryItem): Metric {
  const name = extraordinaryLabels[key];
  if (!item.basis.trim()) return { status: 'unavailable', reason: name + ' — descreva o orçamento, comprovante ou hipótese do valor.' };
  const gross = read(parseSimulationInput(item.amount), NUMERIC_RULES.nonNegative, name + ' — valor previsto');
  const covered = read(parseSimulationInput(item.covered), NUMERIC_RULES.nonNegative, name + ' — valor já coberto');
  const net = arithmetic('subtract', gross, covered);
  if (net.status === 'ready' && BigInt(net.value.numerator) < 0n) {
    return { status: 'unavailable', reason: name + ' — a parte já coberta supera o valor previsto.' };
  }
  return net;
}

export function monthlyExtraordinaryCost(other: string, items: ExtraordinaryItems | undefined): Metric {
  let result = read(parseSimulationInput(other), NUMERIC_RULES.nonNegative, 'Despesas extraordinárias');
  for (const key of extraordinaryCategories) {
    const item = items?.[key];
    if (item?.enabled) result = arithmetic('add', result, extraordinaryItemCost(key, item));
  }
  return result;
}
