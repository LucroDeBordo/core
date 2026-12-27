/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com> · github.com/LucroDeBordo/core · FT-084 · _RCF/distribuicao.md
 * Instancia o módulo entregue pelo consumidor, sem escolher origem de rede nem consultar dados do motorista.
 */
import { estimar } from '../ui/premissas'
import { compararTurnos } from '../ui/jornadas'
import { contarSemana, escalarSemana } from '../ui/semana'

const referencia = { estimar, compararTurnos, contarSemana, escalarSemana }
type Operacao = keyof typeof referencia
type Motor = typeof referencia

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
 * A opção estrita impede que uma prova de paridade seja aprovada por fallback.
 */
export async function iniciarWasm(fonte: ArrayBuffer | WebAssembly.Module, estrito = false) {
  let abi: Abi
  try {
    const modulo = fonte instanceof WebAssembly.Module ? fonte : await WebAssembly.compile(fonte)
    abi = conferir((await WebAssembly.instantiate(modulo)).exports)
  } catch (erro) {
    if (estrito) throw erro
    return { ...referencia, motor: 'js' as const, motivo: String(erro) }
  }

  const leitor = new TextDecoder('utf-8', { fatal: true })
  const escritor = new TextEncoder()
  /** A memória pode crescer na reserva e na execução. Obter cada vista após a chamada Rust. */
  function operacao<K extends Operacao>(nome: K): Motor[K] {
    return ((entrada: Parameters<Motor[K]>[0]) => {
      const bytes = escritor.encode(JSON.stringify({ operacao: nome, entrada }))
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
      return envelope.dados
    }) as Motor[K]
  }
  return {
    motor: 'wasm' as const,
    estimar: operacao('estimar'),
    compararTurnos: operacao('compararTurnos'),
    contarSemana: operacao('contarSemana'),
    escalarSemana: operacao('escalarSemana')
  }
}
