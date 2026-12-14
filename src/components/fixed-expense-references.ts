/** MPL-2.0 · FT-016 · RCF §8.1. */
export const licensingReference = {
  id: 'sp-licenciamento-2026',
  label: 'Licenciamento anual de veículo em SP',
  year: '2026',
  amount: '174,08',
  period: 'year',
  source: 'https://www.bibliotecajuridica.sp.gov.br/licenciamento-2026-ja-esta-disponivel-em-sp-pagamento-antecipado-evita-pendencias/',
} as const;

export const ipvaReference = {
  id: 'sp-ipva-yaris-xl-sedan-2019-2026',
  label: 'IPVA do Yaris Sedan XL 2019 em SP',
  year: '2026',
  period: 'year',
  vehicleId: 'vehicle-yaris-2019',
  vehicleCode: '1118980',
  baseAmount: '70658',
  rate: '4',
  assessmentSource: 'https://legislacao.fazenda.sp.gov.br/Paginas/Resolu%C3%A7%C3%A3o-SFP-40-de-2025.aspx',
  rateSource: 'https://legislacao.fazenda.sp.gov.br/Paginas/lei13296.aspx',
} as const;

export type FixedExpenseReferenceId = typeof licensingReference.id | typeof ipvaReference.id;
