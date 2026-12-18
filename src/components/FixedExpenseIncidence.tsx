/** MPL-2.0 · FT-014 · RCF §§7.2 e 8.1. */
import { SalaryEntry } from './FinancialPlan';
import type { FixedExpenseDraft } from './fixed-expense-row';
import { maxSimulationTextLength } from './simulation-input';
import { MAX_MAINTENANCE_DRAFT_LENGTH } from './maintenance-draft';

type Props = Readonly<{
  row: FixedExpenseDraft;
  onEdit: (id: string, change: Partial<Omit<FixedExpenseDraft, 'id'>>) => void;
}>;

export function FixedExpenseIncidence({ row, onEdit }: Props) {
  const percentage = row.percentage ?? { enabled: false, baseName: '', baseAmount: '', rate: '' };
  function edit(change: Partial<typeof percentage>) {
    onEdit(row.id, { percentage: { ...percentage, ...change } });
  }
  return <div className="fixed-incidence">
    <label>Como calcular a despesa
      <select value={percentage.enabled ? 'percentage' : 'amount'}
        onChange={event => edit({ enabled: event.currentTarget.value === 'percentage' })}>
        <option value="amount">Valor monetário</option>
        <option value="percentage">Percentual</option>
      </select>
    </label>
    {percentage.enabled ? <>
      <p>Identifique o valor sobre o qual a taxa incide. Escolha a periodicidade em que a despesa é cobrada.</p>
      <label>Base de incidência
        <input type="text" value={percentage.baseName} maxLength={MAX_MAINTENANCE_DRAFT_LENGTH}
          onChange={event => edit({ baseName: event.currentTarget.value })} />
      </label>
      <label>Valor da base (R$)
        <input type="text" inputMode="decimal" value={percentage.baseAmount} maxLength={maxSimulationTextLength}
          onChange={event => edit({ baseAmount: event.currentTarget.value })} />
      </label>
      <label>Taxa por período (%)
        <input type="text" inputMode="decimal" value={percentage.rate} maxLength={maxSimulationTextLength}
          onChange={event => edit({ rate: event.currentTarget.value })} />
      </label>
    </> : <label>Valor por período (R$)
      <input type="text" inputMode="decimal" maxLength={maxSimulationTextLength} value={row.amount}
        onChange={event => onEdit(row.id, { amount: event.currentTarget.value })} placeholder="0,00" />
    </label>}
    <SalaryEntry label={percentage.enabled?'Base':'Valor por período'} tip="Considere só o compromisso ainda sem cobertura. Ao excluir, confira se o contrato segue ativo." apply={value=>percentage.enabled?edit({baseAmount:value}):onEdit(row.id,{amount:value})} />
  </div>;
}
