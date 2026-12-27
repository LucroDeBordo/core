/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com> · github.com/LucroDeBordo/core · FT-084 · _RCF/distribuicao.md
 * Instancia o módulo entregue pelo consumidor, sem escolher origem de rede nem consultar dados do motorista.
 */
import type * as api from './operacoes'
/** Operações puras com ABI Rust e argumentos na mesma ordem que a referência. */
const nativas = [
  'projetar', 'projectMonth', 'projectedKilometerCosts', 'budgetGroupAmount', 'exibir',
  'previaPacto', 'porDistancia', 'precificar', 'calculateFinancialProjection',
  'calculateOperatingCost', 'estimar', 'compararTurnos', 'contarSemana', 'escalarSemana',
  'calculateGreenMargin', 'calculateOfferCard', 'calculateOfferReturn', 'calculateReturnLeg',
  'monthlyReturnExpense', 'monthlyDraftReturnExpense', 'monthlyFixedExpenseSubtotal', 'monthlyUsageExpenseSubtotal',
  'configurarCarro', 'reservaMensal', 'previaEnergia', 'custoEssencial',
  'readCalculationFile', 'writeCalculationFile',
  'catalogo', 'createCalculationInputs', 'defaults', 'referenciasMensais', 'diagnostico'
] as const satisfies readonly (keyof typeof api)[]
type Operacao = typeof nativas[number]
type Motor = Pick<typeof api, Operacao>

/** Todo acesso ao buffer é síncrono e termina na mesma chamada. */
type Abi = {
  memory: WebAssembly.Memory
  ldb_abi(): number
  ldb_documento(n: number): number
  ldb_entrada(n: number): number
  ldb_executar(): number
  ldb_saida(): number
  ldb_liberar(): void
}

/** Valida primeiro os símbolos e a versão. Um módulo divergente não deve produzir dados. */
function conferir(exports: WebAssembly.Exports): Abi {
  const funcoes = ['ldb_abi', 'ldb_documento', 'ldb_entrada', 'ldb_executar', 'ldb_saida', 'ldb_liberar']
  if (!(exports.memory instanceof WebAssembly.Memory) || funcoes.some(k => typeof exports[k] !== 'function'))
    throw Error('Interface WASM incompleta.')
  const abi = exports as unknown as Abi
  if (abi.ldb_abi() !== 1) throw Error('Versão WASM incompatível.')
  return abi
}

/**
 * Recebe bytes já verificados ou módulo compilado da mesma distribuição.
 * Uma falha nunca ativa o cálculo TypeScript. O segundo argumento permanece por compatibilidade.
 */
export async function iniciarWasm(fonte: ArrayBuffer | WebAssembly.Module, estrito = true, sha256?: string) {
  void estrito
  if (sha256 !== undefined) {
    if (fonte instanceof WebAssembly.Module || !/^[a-f0-9]{64}$/i.test(sha256))
      throw Error('Informe os bytes e o SHA-256 do módulo.')
    const copia = new Uint8Array(fonte).slice().buffer
    fonte = copia
    const soma = new Uint8Array(await crypto.subtle.digest('SHA-256', copia))
    const hex = Array.from(soma, b => b.toString(16).padStart(2, '0')).join('')
    if (hex !== sha256.toLowerCase()) throw Error('Integridade WASM divergente.')
  }
  const modulo = fonte instanceof WebAssembly.Module ? fonte : await WebAssembly.compile(fonte)
  if (WebAssembly.Module.imports(modulo).length) throw Error('O motor WASM exige importações externas.')
  const abi = conferir((await WebAssembly.instantiate(modulo)).exports)
  let grade: Parameters<typeof api.activate>[0] | undefined
  /** Mantém apenas os dados brutos da instância, sem calcular referências ou valores. */
  function activate(dados: Parameters<typeof api.activate>[0]) {
    const copia = structuredClone(dados)
    const novas = invocar('catalogosGrade', [copia])
    for (const [k, lista] of Object.entries(tabelas)) lista.splice(0, lista.length, ...novas[k])
    grade = copia
  }

  const leitor = new TextDecoder('utf-8', { fatal: true })
  const escritor = new TextEncoder()
  /** A memória pode crescer na reserva e na execução. Obter cada vista após a chamada Rust. */
  function invocar(nome: string, args: unknown[], posicional = false) {
      if (nome === 'currentMonth' && args[0] === undefined) args[0] = new Date()
      // Apenas parâmetros finais ausentes são omitidos no transporte.
      while (args.length && args.at(-1) === undefined) args.pop()
      const entrada = !posicional && args.length === 1 ? args[0] : args
      const bytes = escritor.encode(JSON.stringify({ operacao: nome, entrada, grade, agora: nome === 'readCalculationFile' || nome === 'writeCalculationFile' ? Date.now() : undefined }))
      const documento = ['readCalculationFile','writeCalculationFile','calculation_file.readCalculationFile','calculation_file.writeCalculationFile'].includes(nome)
      const maximo = (documento ? 56 : 8) * 1024 * 1024
      if (bytes.length > maximo) throw Error('Entrada superior a 8 MiB.')
      let envelope
      try {
        const pos = documento ? abi.ldb_documento(bytes.length) : abi.ldb_entrada(bytes.length)
        if (!pos) throw Error('Entrada WASM recusada.')
        new Uint8Array(abi.memory.buffer, pos, bytes.length).set(bytes)
        const tamanho = abi.ldb_executar()
        if (tamanho <= 0 || tamanho > maximo) throw Error('Saída WASM inválida.')
        const dados = new Uint8Array(abi.memory.buffer, abi.ldb_saida(), tamanho)
        envelope = JSON.parse(leitor.decode(dados))
      } finally {
        abi.ldb_liberar()
      }
      if (typeof envelope?.erro === 'string') throw Error(envelope.erro)
      if (!Object.hasOwn(envelope, 'dados')) throw Error('Resposta WASM inválida.')
      // A ponte só reproduz no objeto original as mutações já decididas pelo Rust.
      if (nome === 'restaurar') {
        const [previa, extras] = args as [Parameters<typeof api.modulos.ui_pacto.restaurar>[0],
          { weeks: Record<string, unknown>, pledges: Record<string, unknown> }]
        for (const [campo, id, indice] of envelope.dados.alteracoes) {
          if (campo === 'byDistance') Object.assign(previa.usageExpensesByScenario[id][indice], { byDistance: true })
          else if (campo === 'week') Object.assign(previa.projectionsByContext[id], { week: extras.weeks[id] })
          else if (campo === 'pledge') Object.assign(previa.projectionsByContext[id], { pledge: extras.pledges[id] })
          else throw Error('Resposta WASM inválida.')
        }
        return envelope.dados.resultado
      }
      // A serialização JSON não representa propriedades com valor undefined nem objetos congelados.
      if (nome === 'separar' && envelope.dados && !Object.hasOwn(envelope.dados, 'extras')) envelope.dados.extras = undefined
      if ((nome === 'inspectPlannerFileHeader' || nome === 'createPlannerFileHeader') && envelope.dados?.header) {
        Object.freeze(envelope.dados.header)
      }
      if (nome === 'resolveOperationalEthanol' || nome === 'resolveScheduleForContext' || nome === 'calculateBudgetFinancialRates' || nome === 'calculateFinancialProjection' || nome === 'calculateOperatingCost') {
        const congelar = (obj: unknown) => {
          if (!obj || typeof obj !== 'object') return
          for (const filho of Object.values(obj)) congelar(filho)
          Object.freeze(obj)
        }
        congelar(envelope.dados)
      }
      if (nome === 'matchParameterScope') {
        if (envelope.dados.scope) Object.freeze(envelope.dados.scope)
        Object.freeze(envelope.dados)
      }
      if (nome === 'inspectReturnDrafts' && envelope.dados?.drafts) Object.setPrototypeOf(envelope.dados.drafts, null)
      // A ABI JSON não representa o protótipo nulo do mapa histórico de retornos.
      const mapa = (nome === 'readCalculationFile' || nome === 'calculation_file.readCalculationFile') && envelope.dados?.inputs?.offer?.returnsByContext
      if (mapa && typeof mapa === 'object') Object.setPrototypeOf(mapa, null)
      return envelope.dados
  }
  function operacao<K extends Operacao>(nome: K): Motor[K] {
    return ((...args: Parameters<Motor[K]>) => invocar(nome, args, nome === 'calculateFinancialProjection' || nome === 'calculateOperatingCost')) as Motor[K]
  }
  const maxCalculationFileBytes: number = invocar('maxCalculationFileBytes', [])
  const implementacoes = Object.fromEntries(nativas.map(nome => [nome, operacao(nome)])) as Motor
  // A origem dos dados estáticos também é o Rust. A ponte só agrupa os nomes da API.
  type Grupos = typeof api.modulos
  const principal = { activate, maxCalculationFileBytes, ...implementacoes }
  const catalogos = invocar('catalogosEstaticos', []) as Record<string, Record<string, unknown>>
  const tabelas = invocar('catalogosGrade', [implementacoes.defaults()]) as Record<string, unknown[]>
  catalogos.ui_catalogo = { ...catalogos.ui_catalogo, ...tabelas }
  for (const chave of ['components_plan_snapshot', 'core_modelo']) {
    catalogos[chave].contextos = tabelas.INITIAL_EVALUATION_CONTEXTS
  }
  function grupo<G extends keyof Grupos, A extends keyof typeof principal & keyof Grupos[G] & string,
    B extends keyof Grupos[G] & string, C extends keyof Grupos[G] & string>(
    chave: G, diretos: A[], adicionais: B[], dados: C[]
  ): Pick<Grupos[G], A | B | C> {
    return Object.fromEntries([
      ...diretos.map(k => [k, principal[k]]),
      ...adicionais.map(k => {
        const arquivo = chave === 'calculation_file' && (k === 'readCalculationFile' || k === 'writeCalculationFile')
        if (k === 'newCalculationDocument' || k === 'newPlannerId') {
          return [k, () => invocar(k, [Array.from(crypto.getRandomValues(new Uint8Array(16)))])]
        }
        return [k, (...args: unknown[]) => invocar(arquivo ? chave + '.' + k : k, args)]
      }),
      ...dados.map(k => {
        if (!Object.hasOwn(catalogos[chave] ?? {}, k)) throw Error('Catálogo WASM incompleto.')
        return [k, catalogos[chave][k]]
      })
    ]) as Pick<Grupos[G], A | B | C>
  }
  // Contrato de dados da ABI. Nenhuma função do consumidor entra no módulo.
  const dados = (nome: string) => (...args: unknown[]): unknown => invocar(nome, args, true)
  const regrasCarro = dados('regrasCarro')
  const offerPolicyFor = dados('offerPolicyFor')
  const modulos = {
    core_limites: { decimalRelatorio: dados('decimalRelatorio'), exact: dados('exact'), read: dados('read'), thresholds: dados('thresholds') },
    domain_planning_arithmetic: { planningArithmetic: dados('planningArithmetic') },
    components_fixed_reference_status: grupo('components_fixed_reference_status', [], ['fixedReferenceStatus'], []),
    domain_offer_profit_floor: grupo('domain_offer_profit_floor', [], ['checkOfferProfitFloor','describeGreenMargin'], []),
    domain_offer_screening: grupo('domain_offer_screening', [], ['screenOffer','screenOfferWithRatingBand'], []),
    domain_offer_gain_bands: grupo('domain_offer_gain_bands', [], ['classifyOfferGains'], []),
    domain_projected_driver_revenue: grupo('domain_projected_driver_revenue', [], ['projectDriverRevenue'], []),
    domain_monthly_profit_goal: grupo('domain_monthly_profit_goal', [], ['resolveMonthlyProfitGoal'], []),
    domain_budget_financial_rates: grupo('domain_budget_financial_rates', [], ['calculateBudgetFinancialRates'], []),
    domain_scope_match: grupo('domain_scope_match', [], ['matchParameterScope'], []),
    components_offer_context: { ...grupo('components_offer_context', [], [], ['offerContexts']), offerPolicyFor },
    domain_initial_scenarios: grupo('domain_initial_scenarios', [], [], ['INITIAL_COST_REQUIREMENTS','INITIAL_EVALUATION_CONTEXTS','INITIAL_MAINTENANCE_COST_ITEMS','INITIAL_MAINTENANCE_PARAMETERS','INITIAL_MAINTENANCE_REQUIREMENTS','INITIAL_SCENARIOS']),
    calculation_file: grupo('calculation_file', ['maxCalculationFileBytes'], ['newPlannerId','newCalculationDocument','readCalculationFile','writeCalculationFile'], []),
    calculation_inputs: grupo('calculation_inputs', ['createCalculationInputs'], [], []),
    components_contract_expenses: grupo('components_contract_expenses', [], [], ['contractExpenseCategories','contractExpenseSources','contractExpenses']),
    components_ethanol_preview: grupo('components_ethanol_preview', [], ['previewEthanol','resolveOperationalEthanol'], ['ethanolFields','ethanolReference','ethanolVehicleName']),
    components_extraordinary_costs: grupo('components_extraordinary_costs', [], ['extraordinaryBreakdown','extraordinaryItemCost','monthlyExtraordinaryCost'], ['extraordinaryCategories','extraordinaryLabels']),
    components_fixed_expense_references: grupo('components_fixed_expense_references', [], [], ['ipvaReference','licensingReference']),
    components_fixed_expenses: grupo('components_fixed_expenses', ['monthlyFixedExpenseSubtotal'], ['fixedExpenseSubtotal'], []),
    components_format_amount: grupo('components_format_amount', [], ['formatAmount'], []),
    components_fuel_blend_draft: grupo('components_fuel_blend_draft', [], ['editBlendDraft','previewBlend'], ['initialBlendDraft']),
    components_fuel_comparison_draft: grupo('components_fuel_comparison_draft', [], ['compareFuelDrafts'], ['emptyFuelPair']),
    components_fuel_efficiency_reference: grupo('components_fuel_efficiency_reference', [], [], ['fuelEfficiencyReference']),
    components_fuel_price_reference: grupo('components_fuel_price_reference', [], [], ['fuelPriceReference']),
    components_maintenance_preview: grupo('components_maintenance_preview', [], ['maintenancePreview'], []),
    components_maintenance_draft: grupo('components_maintenance_draft', [], ['createMaintenanceDraftRecord','decodeMaintenanceDraft','encodeMaintenanceDraft','inspectMaintenanceDraft'], ['MAX_MAINTENANCE_DRAFT_LENGTH']),
    components_monthly_projection: grupo('components_monthly_projection', ['budgetGroupAmount','projectMonth','projectedKilometerCosts'], [], ['budgetGroupLabels','emptyMonthlyProjection']),
    components_monthly_source_costs: grupo('components_monthly_source_costs', [], ['monthlySourceCost'], ['sourceNames']),
    components_offer_flow_draft: grupo('components_offer_flow_draft', [], ['previewOfferFlow'], ['emptyFlowDraft']),
    components_plan_snapshot: grupo('components_plan_snapshot', ['exibir','precificar','projetar'], [], ['cenarios','limites','contextos']),
    components_return_drafts: grupo('components_return_drafts', [], ['inspectReturnDrafts'], ['emptyReturnDraft']),
    components_return_projection: grupo('components_return_projection', ['monthlyDraftReturnExpense','monthlyReturnExpense'], ['previewOfferReturn'], []),
    components_scheduled_flow: grupo('components_scheduled_flow', [], ['previewScheduledFlow','resolveScheduleForContext'], []),
    components_simulation_input: grupo('components_simulation_input', [], ['parseSimulationInput'], ['maxSimulationTextLength']),
    components_usage_expense_draft: grupo('components_usage_expense_draft', ['monthlyUsageExpenseSubtotal'], [], ['usageUnitNames']),
    components_usage_expense_references: grupo('components_usage_expense_references', [], [], ['cleaningGuide','pirassunungaToll','usageCategories','usagePresets']),
    core_modelo: { ...grupo('core_modelo', ['activate','compararTurnos','configurarCarro','contarSemana','custoEssencial','defaults','escalarSemana','estimar','exibir','maxCalculationFileBytes','porDistancia','previaEnergia','previaPacto','projetar','readCalculationFile','reservaMensal','writeCalculationFile'], ['extraordinaryItemCost','erroIndividual','correspondeAoModelo','normalizarCusto','hipoteseAnual','pactoValido','mensal','previaRetorno','label','newPlannerId','newCalculationDocument'], ['comuns','diasPadrao','gIds','hIds','ordemSemana','servicos','cenarios','emptyMonthlyProjection','emptyReturnDraft','extraordinaryLabels','usageUnitNames','contextos']), regrasCarro },
    domain_defaults: grupo('domain_defaults', [], [], ['INITIAL_CALENDARS','INITIAL_FINANCIAL_OBJECTIVES','INITIAL_FINANCIAL_PARAMETERS','INITIAL_FUEL_CONFIGURATIONS','INITIAL_PROFILE_REFERENCES','INITIAL_TIME_PARAMETERS','INITIAL_VEHICLES','INITIAL_VEHICLE_PARAMETERS','INITIAL_WORK_SCHEDULES','MAINTENANCE_RATE_REFERENCES','MAINTENANCE_REFERENCE_METADATA','DEFAULT_WORKDAYS']),
    domain_management: { ...grupo('domain_management', [], ['currentMonth','interpretarMinimo'], ['sources']), combined: dados('combined'), evaluate: dados('evaluate'), irpf: dados('irpf'), money: dados('money'), numberOf: dados('numberOf') },
    domain_offer_card: grupo('domain_offer_card', ['calculateGreenMargin','calculateOfferCard','calculateOfferReturn','calculateReturnLeg'], [], []),
    domain_planner_file_header: { ...grupo('domain_planner_file_header', [], ['createPlannerFileHeader','inspectPlannerFileHeader'], []), fileDateFields: dados('fileDateFields') },
    domain_offer_leg_caps: grupo('domain_offer_leg_caps', [], ['checkLegCaps'], ['legCaps']),
    ui_arquivo: grupo('ui_arquivo', ['maxCalculationFileBytes','readCalculationFile','writeCalculationFile'], ['newPlannerId','newCalculationDocument'], []),
    ui_catalogo: { ...grupo('ui_catalogo', ['activate','defaults'], ['slots','label'], ['DEFAULT_WORKDAYS','INITIAL_CALENDARS','INITIAL_COST_REQUIREMENTS','INITIAL_FUEL_CONFIGURATIONS','INITIAL_MAINTENANCE_COST_ITEMS','INITIAL_MAINTENANCE_PARAMETERS','INITIAL_MAINTENANCE_REQUIREMENTS','INITIAL_PROFILE_REFERENCES','INITIAL_SCENARIOS','INITIAL_VEHICLES','INITIAL_VEHICLE_PARAMETERS','MAINTENANCE_RATE_REFERENCES','MAINTENANCE_REFERENCE_METADATA','gIds','hIds','INITIAL_EVALUATION_CONTEXTS','INITIAL_FINANCIAL_OBJECTIVES','INITIAL_FINANCIAL_PARAMETERS','INITIAL_TIME_PARAMETERS','INITIAL_WORK_SCHEDULES','offerContexts']), offerPolicyFor },
    ui_despesas: grupo('ui_despesas', [], ['erroIndividual','correspondeAoModelo','normalizarCusto','erroOpcionais'], ['comuns','servicos']),
    ui_jornadas: grupo('ui_jornadas', ['compararTurnos'], [], []),
    ui_pacto: { ...grupo('ui_pacto', ['contarSemana','porDistancia','previaPacto'], ['valido','separar','restaurar'], ['comSemana','versao']), subtotal: dados('subtotal'), aplicarPacto: dados('aplicarPacto') },
    ui_premissas: grupo('ui_premissas', ['estimar'], [], []),
    ui_semana: grupo('ui_semana', ['contarSemana','escalarSemana'], ['semanaValida'], ['diasPadrao','ordemSemana']),
    ui_veiculo: { ...grupo('ui_veiculo', ['configurarCarro','custoEssencial','previaEnergia','reservaMensal'], ['hipoteseAnual','carroValido','incluirVeiculo'], ['limites']), regrasCarro },
  }
  return { ...principal, modulos, motor: 'wasm' as const }
}
