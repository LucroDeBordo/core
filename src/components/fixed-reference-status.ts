/** MPL-2.0 · FT-014/016 · RCF §8.1. */
import type { FixedExpensesByScenario } from '../calculation-inputs';
import { ipvaReference, licensingReference } from './fixed-expense-references';
import { monthlyFixedExpenseSubtotal } from './fixed-expenses';
import { formatAmount } from './format-amount';

const limits = { maxInputLength: 128, maxDigits: 256 };

/** Estado do lançamento no orçamento. A incidência legal depende do veículo e do exercício. */
export function fixedReferenceStatus(category: string, rows: FixedExpensesByScenario[string],
  calendarId: string, competence: string | null) {
  const reference = category === 'licensing' ? licensingReference : category === 'ipva' ? ipvaReference : null;
  if (!reference) return null;
  const row = rows.find(item => item.referenceId === reference.id);
  if (!row) return 'Referência ainda não adotada neste cenário.';
  if (row.archived) return 'Lançamento excluído do orçamento. Pode ser restaurado.';
  if (!row.enabled) return 'Lançamento desativado neste cenário.';
  const result = monthlyFixedExpenseSubtotal([row], calendarId, limits);
  const value = result.status === 'ready' ? 'Valor mensal cadastrado · R$ ' + formatAmount(result.value, 2) : result.reason;
  return competence?.slice(0, 4) === reference.year ? value : value + ' · Confira o exercício da referência de ' + reference.year + '.';
}
