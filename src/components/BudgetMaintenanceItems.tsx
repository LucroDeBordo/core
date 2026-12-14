/** MPL-2.0 · RCF §6.2 · Escolhas de manutenção por contexto do orçamento. */
import { INITIAL_PROFILE_REFERENCES, MAINTENANCE_RATE_REFERENCES, type InitialProfileId } from '../domain/defaults';
import type { BudgetMaintenanceItems as Items } from './monthly-projection';
import { maxSimulationTextLength } from './simulation-input';

export function BudgetMaintenanceItems({ profile, items, onChange }: {
  profile: InitialProfileId; items: Items; onChange: (items: Items) => void;
}) {
  return <details>
    <summary>Escolher despesas e taxas de manutenção</summary>
    <p>As taxas iniciais vêm do perfil {INITIAL_PROFILE_REFERENCES.find(entry => entry.id === profile)?.name}.
      São estimativas por quilômetro. Desmarque o que já está coberto ou ajuste a taxa com base nos seus gastos.</p>
    {MAINTENANCE_RATE_REFERENCES.map(row => {
      const item = items[row.id] ?? { enabled: true };
      const reference = row.rates[profile].replace('.', ',');
      return <fieldset key={row.id}>
        <legend>{row.name}</legend>
        <label><input id={'maintenance-include-' + row.id} type="checkbox" checked={item.enabled}
          onChange={e => onChange({ ...items, [row.id]: { ...item, enabled: e.currentTarget.checked } })} /> Incluir esta despesa</label>
        <label>Taxa por quilômetro (R$/km)
          <input id={'maintenance-rate-' + row.id} inputMode="decimal" disabled={!item.enabled}
            maxLength={maxSimulationTextLength} value={item.rate ?? reference}
            onChange={e => onChange({ ...items, [row.id]: { ...item, rate: e.currentTarget.value } })} />
        </label>
        {item.rate === undefined ? <small>Taxa do perfil histórico.</small> : <>
          <small>Taxa informada neste contexto. Referência do perfil · R$ {reference}/km.</small>
          <button type="button" onClick={() => onChange({ ...items, [row.id]: { enabled: item.enabled } })}>Restaurar taxa do perfil</button>
        </>}
      </fieldset>;
    })}
  </details>;
}
