/** MPL-2.0 · RCF §§5, 6.1 e 10 · FT-004.2. */
import type { InputState } from './input-state';
import { ethanolFields, ethanolReference, ethanolVehicleName, previewEthanol, type EthanolDraft } from './ethanol-preview';

export function EthanolPreview({ state: [draft, setDraft] }: { state: InputState<EthanolDraft> }) {
  const result = previewEthanol(draft);
  const changed = ethanolFields.some(({ key }) => draft[key] !== ethanolReference[key]);
  return (
    <section className="ethanol-preview" aria-labelledby="ethanol-title">
      <h2 id="ethanol-title" tabIndex={-1}>Simular etanol</h2>
      <p>{ethanolVehicleName}. A eficiência operacional informada é de {ethanolReference.efficiency} km/L. Alterações valem para a simulação desta aba.</p>
      <div className="ethanol-fields">
        {ethanolFields.map(({ key, label }) => (
          <label key={key}>{label}
            <input id={'ethanol-' + key} inputMode="decimal" value={draft[key]}
              onChange={event => setDraft({ ...draft, [key]: event.currentTarget.value })} />
          </label>
        ))}
      </div>
      <button type="button" disabled={!changed} onClick={() => setDraft(ethanolReference)}>Restaurar referências do etanol</button>
      <div role="status" aria-atomic="true">
        {result.status === 'unavailable' ? result.reason : <dl>
          <dt>Custo estimado de combustível por quilômetro</dt><dd>{result.cost}</dd>
          <dt>Autonomia estimada com o volume utilizável</dt><dd>{result.range}</dd>
        </dl>}
      </div>
    </section>
  );
}
