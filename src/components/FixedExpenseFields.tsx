/**
 * @license MPL-2.0 — https://www.mozilla.org/MPL/2.0/
 * Origem: github.com/LucroDeBordo/core; FT-014.
 */

import type { BudgetPeriod } from '../domain/model';
import type { FixedExpenseDraft } from './fixed-expense-row';
import { FixedExpenseIncidence } from './FixedExpenseIncidence';
import { MAX_MAINTENANCE_DRAFT_LENGTH } from './maintenance-draft';
import { contractExpenses, contractExpenseSources } from './contract-expenses';

type Props = {
  row: FixedExpenseDraft;
  onEdit: (id: string, change: Partial<Omit<FixedExpenseDraft, 'id'>>) => void;
  onRemove: (id: string) => void;
};

export function FixedExpenseFields({ row, onEdit, onRemove }: Props) {
  const contract = contractExpenses.find(item => item.category === row.category);
  const handleChangeName = (event: React.ChangeEvent<HTMLInputElement>) => {
    onEdit(row.id, { name: event.target.value });
  };

  const handleChangePeriod = (event: React.ChangeEvent<HTMLSelectElement>) => {
    onEdit(row.id, { period: event.target.value as BudgetPeriod });
  };

  const handleChangeEnabled = (event: React.ChangeEvent<HTMLInputElement>) => {
    onEdit(row.id, { enabled: event.target.checked });
  };

  return (
    <fieldset>
      <legend>{row.name.trim() || 'Nova despesa fixa'}</legend>
      {contract && <p>{contract.name} · {contract.hint}{' '}
        {contract.category === 'insurance' && <a href={contractExpenseSources.insurance} target="_blank" rel="noreferrer">Entender o seguro de automóvel na SUSEP</a>}
        {contract.category === 'financing' && <a href={contractExpenseSources.financing} target="_blank" rel="noreferrer">Consultar orientações do Banco Central</a>}
      </p>}
      <div>
        <label>
          Nome da despesa
          <input
            type="text"
            value={row.name}
            maxLength={MAX_MAINTENANCE_DRAFT_LENGTH}
            onChange={handleChangeName}
            placeholder="Descrição da despesa"
          />
        </label>
      </div>
      <FixedExpenseIncidence row={row} onEdit={onEdit} />
      <div>
        <label>
          Periodicidade
          <select
            value={row.period}
            onChange={handleChangePeriod}
          >
            <option value="day">Dia</option>
            <option value="week">Semana</option>
            <option value="month">Mês</option>
            <option value="year">Ano</option>
          </select>
        </label>
      </div>
      <div>
        <label>
          <input
            type="checkbox"
            checked={row.enabled}
            onChange={handleChangeEnabled}
          />
          Ativa
        </label>
      </div>
      <div>
        <button type="button" onClick={() => onRemove(row.id)}>
          Excluir
        </button>
      </div>
    </fieldset>
  );
}
