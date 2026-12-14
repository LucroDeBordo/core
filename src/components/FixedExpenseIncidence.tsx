/** MPL-2.0 · FT-014 · RCF §§7.2 e 8.1. */
import type { FixedExpenseDraft } from './fixed-expense-row';
import { maxSimulationTextLength } from './simulation-input';

type Props = Readonly<{
  row: FixedExpenseDraft;
  onEdit: (id: string, change: Partial<Omit<FixedExpenseDraft, 'id'>>) => void;
}>;

export function FixedExpenseIncidence({ row, onEdit }: Props) {
  const percentage = row.percentage;
  if (percentage?.enabled) {
    return <div>
      <strong>Percentual por período</strong>
      <dl>
        <dt>Base de incidência</dt><dd>{percentage.baseName.trim() || 'Não informada'}</dd>
        <dt>Valor da base (R$)</dt><dd>{percentage.baseAmount || 'Não informado'}</dd>
        <dt>Taxa por período (%)</dt><dd>{percentage.rate || 'Não informada'}</dd>
      </dl>
    </div>;
  }
  return <div>
    <label>Valor por período (R$)
      <input type="text" inputMode="decimal" maxLength={maxSimulationTextLength} value={row.amount}
        onChange={event => onEdit(row.id, { amount: event.currentTarget.value })} placeholder="0,00" />
    </label>
  </div>;
}
