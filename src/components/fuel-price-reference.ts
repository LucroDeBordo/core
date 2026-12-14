/** MPL-2.0 · FT-016 · Levantamento de preços de revenda da ANP. */
export const fuelPriceReference = {
  municipality: 'Pirassununga/SP',
  period: '6 a 12 de dezembro de 2026',
  stationsPerProduct: 7,
  pricePerLitre: { ethanol: '4,09', gasoline: '6,35' },
  source: 'https://www.gov.br/anp/pt-br/assuntos/precos-e-defesa-da-concorrencia/precos/precos-revenda-e-de-distribuicao-combustiveis/shlp/semanal/semanal-municipios-2026.xlsx/view',
} as const;
