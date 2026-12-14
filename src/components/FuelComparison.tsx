/** MPL-2.0 · RCF §§6.1 e 10 · FT-004.3b. */
import type { CalculationInputs } from '../calculation-inputs';
import { inputField, type InputState } from './input-state';
import { compareFuelDrafts, emptyFuelPair } from './fuel-comparison-draft';
import { formatAmount } from './format-amount';
import { FuelBlendPreview } from './FuelBlendPreview';
import { fuelPriceReference } from './fuel-price-reference';
import { fuelEfficiencyReference } from './fuel-efficiency-reference';

const cycles = { urban: 'Urbano', highway: 'Rodoviário', mixed: 'Misto' } as const;
const fuels = [{ id: 'ethanol', name: 'Etanol' }, { id: 'gasoline', name: 'Gasolina' }] as const;
const fields = [{ id: 'price', name: 'Preço (R$/L)' }, { id: 'efficiency', name: 'Eficiência (km/L)' }] as const;
const outcomes = { ethanol: 'Etanol tem o menor custo por quilômetro.', gasoline: 'Gasolina tem o menor custo por quilômetro.',
  equal: 'Os dois combustíveis têm o mesmo custo por quilômetro.' } as const;

export function FuelComparison({ state }: { state: InputState<CalculationInputs['fuel']> }) {
  const [cycle, setCycle] = inputField(state, 'cycle');
  const [trials, setTrials] = inputField(state, 'trialsByCycle');
  const draft = (cycle && trials[cycle]) || emptyFuelPair;
  const result = cycle ? compareFuelDrafts(cycle, draft) : null;
  const efficiencyReference = cycle === 'urban' || cycle === 'highway' ? fuelEfficiencyReference.byCycle[cycle] : null;
  return (
    <section className="fuel-comparison" aria-labelledby="fuel-comparison-title">
      <h2 id="fuel-comparison-title" tabIndex={-1}>Comparar etanol e gasolina no Yaris</h2>
      <label>Ciclo de condução
        <select value={cycle} onChange={event => {
          const value = event.currentTarget.value;
          if (value === '' || value === 'urban' || value === 'highway' || value === 'mixed') setCycle(value);
        }}>
          <option value="">Selecione o ciclo</option>
          {Object.entries(cycles).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
      </label>
      {cycle && <>
        <p>Informe o preço e a eficiência de cada combustível para o ciclo escolhido. As hipóteses ficam nesta aba.</p>
        <details>
          <summary>Referência de preços em {fuelPriceReference.municipality}</summary>
          <p>De {fuelPriceReference.period}, o etanol hidratado custou em média R$ {fuelPriceReference.pricePerLitre.ethanol}/L
            {' '}e a gasolina comum, R$ {fuelPriceReference.pricePerLitre.gasoline}/L.
            A ANP pesquisou {fuelPriceReference.stationsPerProduct} postos por combustível.
            Para estimar outro período ou simular o seu abastecimento, informe o preço correspondente.</p>
          <a href={fuelPriceReference.source} target="_blank" rel="noreferrer">Consultar a pesquisa da ANP em outra aba</a>
          <p><button type="button" disabled={draft.ethanol.price !== '' && draft.gasoline.price !== ''}
            onClick={() => setTrials(previous => {
              const pair = previous[cycle] ?? emptyFuelPair;
              const prices = fuelPriceReference.pricePerLitre;
              return { ...previous, [cycle]: {
                ethanol: { ...pair.ethanol, price: pair.ethanol.price || prices.ethanol },
                gasoline: { ...pair.gasoline, price: pair.gasoline.price || prices.gasoline },
              } };
            })}>Preencher preços em branco</button></p>
        </details>
        {efficiencyReference && <details>
          <summary>Consumo no ensaio do Inmetro · {cycles[cycle]}</summary>
          <p>{fuelEfficiencyReference.vehicle}, tabela de {fuelEfficiencyReference.year}. No ciclo selecionado,
            o ensaio registrou {efficiencyReference.ethanol} km/L com etanol e {efficiencyReference.gasoline} km/L com gasolina.
            O consumo medido por você pode variar conforme o percurso e as condições de uso.</p>
          <a href={fuelEfficiencyReference.source} target="_blank" rel="noreferrer">Consultar a tabela do Inmetro</a>
          <p><button type="button" disabled={draft.ethanol.efficiency !== '' && draft.gasoline.efficiency !== ''}
            onClick={() => setTrials(previous => {
              const pair = previous[cycle] ?? emptyFuelPair;
              const efficiencies = efficiencyReference ?? { ethanol: '', gasoline: '' };
              return { ...previous, [cycle]: {
                ethanol: { ...pair.ethanol, efficiency: pair.ethanol.efficiency === '' ? efficiencies.ethanol : pair.ethanol.efficiency },
                gasoline: { ...pair.gasoline, efficiency: pair.gasoline.efficiency === '' ? efficiencies.gasoline : pair.gasoline.efficiency },
              } };
            })}>Preencher eficiências em branco</button></p>
        </details>}
        <div className="comparison-fields">
          {fuels.map(fuel => <fieldset key={fuel.id}>
            <legend>{fuel.name}</legend>
            {fields.map(field => <label key={field.id}>{field.name}
              <input id={'compare-' + fuel.id + '-' + field.id} inputMode="decimal" value={draft[fuel.id][field.id]}
                onChange={event => {
                  const value = event.currentTarget.value;
                  setTrials(previous => {
                    const pair = previous[cycle] ?? emptyFuelPair;
                    return { ...previous, [cycle]: { ...pair, [fuel.id]: { ...pair[fuel.id], [field.id]: value } } };
                  });
                }} />
            </label>)}
          </fieldset>)}
        </div>
        <div role="status" aria-atomic="true">
          {result && <dl>{fuels.map(fuel => {
            const cost = result.costs[fuel.id];
            return <div key={fuel.id}><dt>{fuel.name}</dt><dd>{cost?.status === 'ready'
              ? 'R$ ' + formatAmount(cost.value, 3) + '/km'
              : 'Confira o preço e a eficiência ' + (fuel.id === 'ethanol' ? 'do etanol.' : 'da gasolina.')}</dd></div>;
          })}</dl>}
          {result?.status === 'compared' && <p>{outcomes[result.lowerCost]} A comparação usa os valores antes do arredondamento.</p>}
          {result?.status === 'unavailable' && result.costs.ethanol?.status === 'ready' &&
            result.costs.gasoline?.status === 'ready' && <p>{result.reason}</p>}
        </div>
      </>}
      <FuelBlendPreview cycle={cycle} pair={draft} pure={result} blends={inputField(state, 'blendsByCycle')} />
    </section>
  );
}
