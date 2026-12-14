/** MPL-2.0 · RCF §8.1 · Despesas recorrentes cuja referência é pessoal. */
import { INITIAL_UNVERIFIED_COST_REQUIREMENTS } from '../domain/cost-requirements';

const guidance = {
  financing: 'Consulte a parcela e o período no contrato vigente. Inclua os encargos já embutidos apenas uma vez.',
  insurance: 'Consulte o prêmio na apólice ou na cotação que contempla transporte por aplicativo. Informe o valor do período escolhido.',
  'rotapro-subscription': 'Use o preço e o período da sua assinatura ativa, conforme o comprovante de cobrança.',
  'incremental-phone': 'Informe somente o gasto adicional com telefonia para trabalhar, considerando a fatura do seu plano.',
  'recurring-cleaning': 'Use o valor do serviço recorrente contratado. Lavagens cobradas por corrida entram nas despesas variáveis.',
} as const;
export type ContractExpenseCategory = keyof typeof guidance;
export const contractExpenseCategories = Object.keys(guidance) as ContractExpenseCategory[];

export const contractExpenses = contractExpenseCategories.map(category => ({
  category, name: INITIAL_UNVERIFIED_COST_REQUIREMENTS.find(row => row.category === category)!.name,
  hint: guidance[category],
}));
export const contractExpenseSources = {
  insurance: 'https://www.gov.br/susep/pt-br/copy_of_planos-e-produtos/seguros/seguro-de-automoveis/',
  financing: 'https://www.bcb.gov.br/meubc/faqs/s/emprestimos-e-financiamentos',
} as const;
