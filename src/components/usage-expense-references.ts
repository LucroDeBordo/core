/** MPL-2.0 · FT-014/016 · RCF §8.1. */
import { INITIAL_UNVERIFIED_COST_REQUIREMENTS } from '../domain/cost-requirements';

const usageDefaults = {
  parking: { unit: 'hour', rate: '', hint: 'Informe a tarifa da placa ou do comprovante e as horas pagas durante o trabalho.' },
  'trip-cleaning': { unit: 'event', rate: '37,50', hint: 'Hipótese de R$ 37,50 por lavagem externa simples, ponto médio do intervalo indicativo de R$ 25 a R$ 50 do guia consultado em dezembro de 2026. Ajuste à cotação local e conte apenas lavagens adicionais.' },
  'event-tax': { unit: 'event', rate: '', hint: 'Use o encargo efetivamente devido por ocorrência e informe quantas ocorrências prevê. Confira a incidência no seu documento fiscal.' },
  'time-day-costs': { unit: 'working-day', rate: '', hint: 'Informe o custo por dia trabalhado ou mude a unidade para hora se essa for a base da cobrança.' },
  'additional-usage': { unit: 'km', rate: '', hint: 'Identifique a despesa ainda não coberta e escolha a mesma unidade usada no comprovante do valor.' },
} as const;
export type UsageCategory = keyof typeof usageDefaults;
export const usageCategories = Object.keys(usageDefaults) as UsageCategory[];
export const usagePresets = usageCategories.map(category => ({
  category, name: INITIAL_UNVERIFIED_COST_REQUIREMENTS.find(item => item.category === category)!.name, ...usageDefaults[category],
}));
export const cleaningGuide = 'https://loqal.com.br/servicos/lava-rapido/sp/pirassununga';

export const pirassunungaToll = {
  id: 'sp330-pirassununga-passeio-2026-07',
  label: 'Pedágio de Pirassununga · Anhanguera, km 215',
  unit: 'passage', rate: '11,80', fromMonth: '2026-07',
  source: 'https://do-api-publication-pdf.doe.sp.gov.br/v1/editions/aaa2e3f8-d4f3-4c2d-a681-cb59638d200b#page=58',
} as const;
