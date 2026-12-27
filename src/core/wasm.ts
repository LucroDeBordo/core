/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com> · github.com/LucroDeBordo/core · FT-084 · _RCF/distribuicao.md
 * Instancia o módulo entregue pelo consumidor, sem escolher origem de rede nem consultar dados do motorista.
 */
import * as api from './operacoes'
/** Operações puras com ABI Rust e argumentos na mesma ordem que a referência. */
const nativas = [
  'projectMonth', 'projectedKilometerCosts', 'budgetGroupAmount', 'exibir',
  'previaPacto', 'porDistancia', 'precificar', 'calculateFinancialProjection',
  'calculateOperatingCost', 'estimar', 'compararTurnos', 'contarSemana', 'escalarSemana'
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
 * Na indisponibilidade técnica, informa a causa e oferece a função JS equivalente.
 * O SHA-256 opcional exige os bytes originais e manifesto obtido por canal confiável.
 * A opção estrita impede que uma prova de paridade seja aprovada por fallback.
 */
export async function iniciarWasm(fonte: ArrayBuffer | WebAssembly.Module, estrito = false, sha256?: string) {
  let abi: Abi
  try {
    if (sha256 !== undefined) {
      if (fonte instanceof WebAssembly.Module || !/^[a-f0-9]{64}$/i.test(sha256))
        throw Error('Informe os bytes e o SHA-256 do módulo.')
      // Cópia privada para que a verificação e a compilação observem os mesmos bytes.
      const copia = new Uint8Array(fonte).slice().buffer
      fonte = copia
      const soma = new Uint8Array(await crypto.subtle.digest('SHA-256', copia))
      const hex = Array.from(soma, b => b.toString(16).padStart(2, '0')).join('')
      if (hex !== sha256.toLowerCase()) throw Error('Integridade WASM divergente.')
    }
    const modulo = fonte instanceof WebAssembly.Module ? fonte : await WebAssembly.compile(fonte)
    abi = conferir((await WebAssembly.instantiate(modulo)).exports)
  } catch (erro) {
    if (estrito) throw erro
    return { ...api, motor: 'js' as const, motivo: String(erro) }
  }

  const leitor = new TextDecoder('utf-8', { fatal: true })
  const escritor = new TextEncoder()
  /** A memória pode crescer na reserva e na execução. Obter cada vista após a chamada Rust. */
  function operacao<K extends Operacao>(nome: K): Motor[K] {
    return ((...args: Parameters<Motor[K]>) => {
      // Um parâmetro opcional explicitamente undefined não pode virar null no JSON.
      const entrada = args.length === 1 ? args[0] :
        nome === 'precificar' && args.length === 5 && args[4] === undefined ? args.slice(0, 4) : args
      const referencias = nome === 'projectMonth' ? api.referenciasMensais(String(args[0])) : undefined
      const bytes = escritor.encode(JSON.stringify({ operacao: nome, entrada, referencias }))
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
      if (envelope?.erro === 'Fora do orçamento nativo.' && !estrito) {
        const executar = api[nome] as (...params: Parameters<Motor[K]>) => unknown
        return executar(...args)
      }
      if (typeof envelope?.erro === 'string') throw Error(envelope.erro)
      if (!Object.hasOwn(envelope, 'dados')) throw Error('Resposta WASM inválida.')
      return envelope.dados
    }) as Motor[K]
  }
  const implementacoes = Object.fromEntries(nativas.map(nome => [nome, operacao(nome)])) as Motor
  return { ...api, ...implementacoes, motor: 'wasm' as const }
}
