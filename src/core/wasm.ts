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
  ldb_entrada(n: number): number
  ldb_executar(): number
  ldb_saida(): number
  ldb_liberar(): void
}

/** Valida primeiro os símbolos e a versão. Um módulo divergente não deve produzir dados. */
function conferir(exports: WebAssembly.Exports): Abi {
  const funcoes = ['ldb_abi', 'ldb_entrada', 'ldb_executar', 'ldb_saida', 'ldb_liberar']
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
    grade = structuredClone(dados)
  }

  const leitor = new TextDecoder('utf-8', { fatal: true })
  const escritor = new TextEncoder()
  /** A memória pode crescer na reserva e na execução. Obter cada vista após a chamada Rust. */
  function invocar(nome: Operacao | 'maxCalculationFileBytes', args: unknown[]) {
      // Apenas parâmetros finais ausentes são omitidos no transporte.
      while (args.length && args.at(-1) === undefined) args.pop()
      const entrada = args.length === 1 ? args[0] : args
      const bytes = escritor.encode(JSON.stringify({ operacao: nome, entrada, grade, agora: Date.now() }))
      if (bytes.length > 8 * 1024 * 1024) throw Error('Entrada superior a 8 MiB.')
      let envelope
      try {
        const pos = abi.ldb_entrada(bytes.length)
        if (!pos) throw Error('Entrada WASM recusada.')
        new Uint8Array(abi.memory.buffer, pos, bytes.length).set(bytes)
        const tamanho = abi.ldb_executar()
        if (tamanho <= 0 || tamanho > 8 * 1024 * 1024) throw Error('Saída WASM inválida.')
        const dados = new Uint8Array(abi.memory.buffer, abi.ldb_saida(), tamanho)
        envelope = JSON.parse(leitor.decode(dados))
      } finally {
        abi.ldb_liberar()
      }
      if (typeof envelope?.erro === 'string') throw Error(envelope.erro)
      if (!Object.hasOwn(envelope, 'dados')) throw Error('Resposta WASM inválida.')
      // A ABI JSON não representa o protótipo nulo do mapa histórico de retornos.
      const mapa = nome === 'readCalculationFile' && envelope.dados?.inputs?.offer?.returnsByContext
      if (mapa && typeof mapa === 'object') Object.setPrototypeOf(mapa, null)
      return envelope.dados
  }
  function operacao<K extends Operacao>(nome: K): Motor[K] {
    return ((...args: Parameters<Motor[K]>) => invocar(nome, args)) as Motor[K]
  }
  const maxCalculationFileBytes: number = invocar('maxCalculationFileBytes', [])
  const implementacoes = Object.fromEntries(nativas.map(nome => [nome, operacao(nome)])) as Motor
  return { activate, maxCalculationFileBytes, ...implementacoes, motor: 'wasm' as const }
}
