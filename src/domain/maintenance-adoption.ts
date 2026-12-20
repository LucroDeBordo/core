/**
 * @license MPL-2.0 — https://www.mozilla.org/MPL/2.0/
 * Origem: github.com/LucroDeBordo/core; RCF§§4/6.2, FT-003.38b.1c.
 * Autoria Git: JeanCarloEM <jeancarlo@jeancarloem.com>.
 */
import { safeParse } from 'valibot';
import type { NumericInput, NumericParameter, CostItem, Provenance } from './model';
import type { CostRequirement } from './cost-requirement';
import { MAINTENANCE_RATE_REFERENCES, type InitialProfileId } from './defaults';
import { createInitialMaintenanceCatalog, type InitialMaintenanceCatalog } from './maintenance';
import { HISTORICAL_MAINTENANCE_ADOPTION_SCHEMA, type HistoricalMaintenanceAdoption } from './maintenance-adoption-schema';

export type MaintenanceChoices = Readonly<Record<string, { readonly enabled: boolean; readonly rate?: NumericInput }>>;

/**
 * Compõe substituições pelas mesmas IDs após declaração explícita; nunca concatena ou altera os seeds.
 * Taxas continuam hipóteses condicionais de provisão, sem vigência, custo real ou cobertura comprovados.
 * @throws Error em pt-BR para declaração, ID, perfil ou vínculo inválido; nenhuma alteração parcial de estado.
 */
export function createAdoptedMaintenanceCatalog(scenarioId: string, profileId: InitialProfileId,
  adoption: HistoricalMaintenanceAdoption, choices: MaintenanceChoices = {}): InitialMaintenanceCatalog {
  const parsed = safeParse(HISTORICAL_MAINTENANCE_ADOPTION_SCHEMA, adoption);
  if (!parsed.success) throw new Error('Adoção inválida: informe declaração explícita e fundamento não vazio.');
  const base = createInitialMaintenanceCatalog(scenarioId, profileId);
  for (const category of Object.keys(choices)) {
    if (!base.items.some(item => item.category === category)) throw new Error('Rubrica de manutenção desconhecida: ' + category);
    if (typeof choices[category]?.enabled !== 'boolean') throw new Error('Informe se a rubrica de manutenção está incluída.');
  }
  const provenance: Provenance = Object.freeze({
    kind: 'estimate', reliability: 'conditional', date: null, competence: null,
    source: 'RCF.md §6.2 | perfil=' + profileId + ' | Hipótese histórica expressamente adotada: ' + parsed.output.reason,
    scope: Object.freeze({kind:'scenario' as const,scenarioId}),
  });
  const parameters = Object.freeze(base.parameters.map((parameter): NumericParameter => {
    const reference = MAINTENANCE_RATE_REFERENCES.find(row => row.id === parameter.category);
    if (!reference) throw new Error('Rubrica de manutenção sem referência histórica: ' + parameter.category);
    const rate = choices[parameter.category]?.rate;
    if (rate !== undefined) {
      const origin: Provenance = Object.freeze({ ...provenance, kind: 'reported-personal', reliability: 'reported',
        source: 'Taxa por km informada no orçamento · ' + parameter.name });
      return Object.freeze({ ...parameter, input: Object.freeze({ ...rate }), provenance: origin });
    }
    return Object.freeze({...parameter,input:Object.freeze({status:'provided' as const,value:reference.rates[profileId]}),provenance});
  }));
  const items = Object.freeze(base.items.map((item): CostItem => Object.freeze({
    ...item, enabled: choices[item.category]?.enabled ?? true, provenance,
  })));
  const requirements = Object.freeze(base.requirements.map((requirement): CostRequirement => {
    const item = items.find(candidate => candidate.category === requirement.category);
    if (!item) throw new Error('Requisito de manutenção sem item correspondente: ' + requirement.category);
    if (!item.enabled) return Object.freeze({ id: requirement.id, name: requirement.name, category: requirement.category,
      status: 'unverified' as const, reason: 'Provisão excluída por escolha neste orçamento. Incidência a verificar.',
      provenance: Object.freeze({ ...provenance, kind: 'current-decision', source: 'Exclusão explícita no orçamento' } as const),
    });
    return Object.freeze({...requirement,status:'applicable' as const,reason:parsed.output.reason,costItemIds:Object.freeze([item.id] as const),provenance});
  }));
  return Object.freeze({parameters,items,requirements});
}
