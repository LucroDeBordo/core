/** MPL-2.0 · FT-014/016 · RCF §8.1. */
import { extraordinaryCategories, extraordinaryItemCost, extraordinaryLabels, type ExtraordinaryCategory, type ExtraordinaryItem,
  type ExtraordinaryItems } from './extraordinary-costs';
import { formatAmount } from './format-amount';
import { MAX_MAINTENANCE_DRAFT_LENGTH } from './maintenance-draft';
import { maxSimulationTextLength } from './simulation-input';

export function ExtraordinaryExpenses({ month, items, disabled, onEdit }: {
  month: string | null; items: ExtraordinaryItems; disabled: boolean;
  onEdit: (category: ExtraordinaryCategory, change: Partial<ExtraordinaryItem>) => void;
}) {
  return <details><summary>Detalhar despesas extraordinárias do mês</summary>
    {!month ? <p>Informe o mês de referência para vincular o gasto à competência correta.</p> : <>
      <p>Estime apenas os gastos de {month.slice(5)}/{month.slice(0, 4)}. Use a cotação, nota ou guia do seu caso.
        Para mais de um gasto na mesma categoria, some os valores e identifique os itens na descrição.
        Se detalhou todos os gastos, informe zero no campo de outras despesas extraordinárias.</p>
      {extraordinaryCategories.map(key => {
        const item = items[key];
        const metric = item?.enabled ? extraordinaryItemCost(key, item) : null;
        return <fieldset key={key} disabled={disabled}><legend>{extraordinaryLabels[key]}</legend>
          <label><input type="checkbox" id={'event-include-' + key} checked={item?.enabled ?? false}
            onChange={e => onEdit(key, { enabled: e.currentTarget.checked })} /> Incluir neste mês</label>
          {item?.enabled && <>
            <label>Descrição do gasto e origem da estimativa
              <input id={'event-basis-' + key} value={item.basis} maxLength={MAX_MAINTENANCE_DRAFT_LENGTH}
                onChange={e => onEdit(key, { basis: e.currentTarget.value })} /></label>
            <label>Valor total previsto no mês (R$)
              <input id={'event-amount-' + key} value={item.amount} inputMode="decimal" maxLength={maxSimulationTextLength}
                onChange={e => onEdit(key, { amount: e.currentTarget.value })} /></label>
            <label>Parte já coberta por provisão, reembolso ou outro lançamento (R$)
              <input id={'event-covered-' + key} value={item.covered} inputMode="decimal" maxLength={maxSimulationTextLength}
                onChange={e => onEdit(key, { covered: e.currentTarget.value })} /></label>
            <small>Informe zero se todo o valor ficar a seu cargo neste orçamento.</small>
            <p>{metric?.status === 'ready' ? 'Parcela adicional no mês · R$ ' + formatAmount(metric.value, 2) : metric?.reason}</p>
          </>}
        </fieldset>;
      })}
    </>}
  </details>;
}
