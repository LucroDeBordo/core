/** MPL-2.0 · RCF §6.1 · Ensaios de consumo do PBE Veicular de 2019. */
export const fuelEfficiencyReference = {
  vehicle: 'Toyota Yaris Sedã XL 1.5 16V CVT',
  year: 2019,
  source: 'https://www.gov.br/inmetro/pt-br/assuntos/regulamentacao/avaliacao-da-conformidade/programa-brasileiro-de-etiquetagem/tabelas-de-eficiencia-energetica/veiculos-automotivos-pbe-veicular/veiculos-leves-2019#page=5',
  byCycle: {
    urban: { ethanol: '9,0', gasoline: '13,0' },
    highway: { ethanol: '10,6', gasoline: '14,5' },
  },
} as const;
