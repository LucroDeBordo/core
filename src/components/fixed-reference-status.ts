/** MPL-2.0 · FT-014/016 · RCF §8.1. */
import type { FixedExpensesByScenario } from '../calculation-inputs';
import { ipvaReference, licensingReference } from './fixed-expense-references';
import { monthlyFixedExpenseSubtotal } from './fixed-expenses';
import { formatAmount } from './format-amount';
import { contractExpenses } from './contract-expenses';

const limits = { maxInputLength: 128, maxDigits: 256 };

/** Estado do lançamento no orçamento. A incidência legal depende do veículo e do exercício. */
export function fixedReferenceStatus(category: string, rows: FixedExpensesByScenario[string],
  calendarId: string, competence: string | null) {
  const reference = category === 'licensing' ? licensingReference : category === 'ipva' ? ipvaReference : null;
  const contract = contractExpenses.find(item => item.category === category);
  if (!reference && !contract) return null;
  const row = reference ? rows.find(item => item.referenceId === reference.id) : rows.find(item => item.category === category);
  if (!row) return contract ? contract.hint : 'Referência ainda não adotada neste cenário.';
  if (row.archived) return 'Lançamento excluído do orçamento. Pode ser restaurado.';
  if (!row.enabled) return 'Lançamento desativado neste cenário.';
  const result = monthlyFixedExpenseSubtotal([row], calendarId, limits);
  const value = result.status === 'ready' ? 'Valor mensal cadastrado · R$ ' + formatAmount(result.value, 2) : result.reason;
  return !reference || competence?.slice(0, 4) === reference.year ? value : value + ' · Confira o exercício da referência de ' + reference.year + '.';
}
