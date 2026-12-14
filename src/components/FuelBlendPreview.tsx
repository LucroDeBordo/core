/** MPL-2.0 · RCF §§6.1 e 10 · FT-004.4b. */
import type { InputState } from './input-state';
import type { ComparisonCycle, FuelPairDraft, compareFuelDrafts } from './fuel-comparison-draft';
import { initialBlendDraft, editBlendDraft, previewBlend, type BlendDraft } from './fuel-blend-draft';
import { formatAmount } from './format-amount';

const fields = [{ id: 'percent', label: 'Etanol na composição (% do volume)' },
  { id: 'efficiency', label: 'Eficiência assumida para a composição (km/L)' },
  { id: 'volume', label: 'Volume utilizável da composição (L)' }] as const;
type Props = Readonly<{ cycle: ComparisonCycle | ''; pair: FuelPairDraft; pure: ReturnType<typeof compareFuelDrafts> | null;
  blends: InputState<Partial<Record<ComparisonCycle, BlendDraft>>> }>;

export function FuelBlendPreview({ cycle, pair, pure, blends: [byCycle, setByCycle] }: Props) {
  if (!cycle) return null;
  const draft = byCycle[cycle] ?? initialBlendDraft;
  const result = previewBlend(cycle, pair, draft, pure);
  return (
    <details className="blend-preview">
      <summary>Simular mistura de etanol e gasolina</summary>
      <p>Os preços por litro são os informados acima para este ciclo. Ao alterar a proporção, informe a eficiência da nova composição.</p>
      <div className="comparison-fields">
        {fields.map(field => <label key={field.id}>{field.label}
          <input id={'blend-' + field.id} inputMode="decimal" value={draft[field.id]} onChange={event => {
            const value = event.currentTarget.value;
            setByCycle(previous => ({ ...previous, [cycle]: editBlendDraft(previous[cycle] ?? initialBlendDraft, field.id, value) }));
          }} />
        </label>)}
      </div>
      <div role="status" aria-atomic="true">
        {result.status === 'unavailable' ? <p>{result.reason}</p> : <>
          <dl>
            <dt>Preço estimado por litro da composição</dt><dd>{result.pricePerLitre.status === 'ready'
              ? 'R$ ' + formatAmount(result.pricePerLitre.value, 3) + '/L' : result.pricePerLitre.reason}</dd>
            <dt>Custo estimado por quilômetro</dt><dd>{result.costPerKm.status === 'ready'
              ? 'R$ ' + formatAmount(result.costPerKm.value, 3) + '/km' : result.costPerKm.reason}</dd>
            <dt>Autonomia estimada</dt><dd>{result.rangeKm.status === 'ready'
              ? formatAmount(result.rangeKm.value, 2) + ' km' : result.rangeKm.reason}</dd>
          </dl>
          {result.composition === 'ethanol' && <p>Esta composição corresponde a etanol puro.</p>}
          {result.composition === 'gasoline' && <p>Esta composição corresponde a gasolina pura.</p>}
          {result.ranking && <p>{result.ranking}</p>}
        </>}
      </div>
    </details>
  );
}
