/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com>
 * github.com/LucroDeBordo/core · FT-038 · _RCF/premissas.md
 */
import { Decimal } from 'decimal.js'

const D = Decimal.clone({ precision: 64, rounding: Decimal.ROUND_HALF_UP })
const distancias = {
  total: ['km'], odometro: ['inicio', 'fim'], media: ['viagens', 'kmViagem'],
  ritmo: ['horas', 'kmHora'], litros: ['volume', 'rendimento'],
  gasto: ['valor', 'preco', 'rendimento']
} as const
const repasses = {
  total: ['repasse'], media: ['viagens', 'porViagem'], ritmo: ['horas', 'porHora'], tarifa: ['porKm']
} as const
const escalas = { lote: ['viagens', 'previstas'], mes: [], dia: ['dias'], periodo: ['observados', 'dias'] } as const
type Campo = (typeof distancias)[keyof typeof distancias][number] |
  (typeof repasses)[keyof typeof repasses][number] | 'observados' | 'dias' | 'previstas'
type Fonte = {
  base: keyof typeof escalas
  distancia: keyof typeof distancias
  receita: keyof typeof repasses
  hipotese?: boolean
  valores: Partial<Record<Campo, string>>
}

/** A mesma lista determina os inputs visíveis e os dados usados na projeção. */
export function estimar({ base, distancia, receita, valores, hipotese }: Fonte) {
  // Com taxas por corrida, o tamanho da amostra se cancela na projeção.
  const unitario = base === 'lote' && distancia === 'media' && ['media', 'tarifa'].includes(receita)
  const obrigatorios = [...new Set<Campo>([...distancias[distancia], ...repasses[receita], ...escalas[base]])]
    .filter(k => !unitario || k !== 'viagens')
  const opcionais = (['viagens', 'horas'] as const).filter(k => !unitario && !obrigatorios.includes(k))
  const numeros: Partial<Record<Campo, Decimal>> = {}
  const erros: Partial<Record<Campo, string>> = {}
  const faltam: Campo[] = []
  for (const k of [...obrigatorios, ...opcionais]) {
    const bruto = valores[k]?.trim()
    if (!bruto) {
      if (obrigatorios.includes(k)) faltam.push(k)
      continue
    }
    if (!/^\d{1,12}([,.]\d{1,6})?$/.test(bruto)) {
      erros[k] = 'Use até 12 dígitos e 6 casas decimais, sem separador de milhar.'
      continue
    }
    const v = new D(bruto.replace(',', '.'))
    if (['observados', 'dias', 'previstas', 'preco', 'rendimento', 'horas', 'viagens'].includes(k) && v.isZero())
      erros[k] = 'Informe um valor maior que zero.'
    else if ((k === 'observados' || k === 'dias' || k === 'previstas' || (k === 'viagens' && base !== 'dia' && !hipotese)) && !v.isInteger())
      erros[k] = 'Informe uma quantidade inteira.'
    else if (k === 'dias' && v.gt(31)) erros[k] = 'O mês tem no máximo 31 dias.'
    else numeros[k] = v
  }
  const n = numeros
  if (unitario) n.viagens = new D(1)
  if (n.inicio && n.fim?.lt(n.inicio)) {
    erros.fim = 'A leitura final precisa ser igual ou superior à inicial.'
    delete n.fim
  }
  const limite = base === 'dia' ? 1 : base === 'mes' ? 31 : n.observados
  if (limite && n.horas?.gt(new D(limite).times(24))) {
    erros.horas = 'As horas excedem a duração da base.'
    delete n.horas
  }

  const produto = (a?: Decimal, b?: Decimal) => a && b && a.times(b)
  const razao = (a?: Decimal, b?: Decimal) => a && b?.gt(0) ? a.div(b) : undefined
  const litros = distancia === 'gasto' ? razao(n.valor, n.preco) : n.volume
  const km = ({
    total: n.km, odometro: n.inicio && n.fim?.minus(n.inicio), media: produto(n.viagens, n.kmViagem),
    ritmo: produto(n.horas, n.kmHora), litros: produto(litros, n.rendimento), gasto: produto(litros, n.rendimento)
  })[distancia]
  const repasse = ({
    total: n.repasse, media: produto(n.viagens, n.porViagem), ritmo: produto(n.horas, n.porHora),
    tarifa: produto(km, n.porKm)
  })[receita]
  const mensal = (v?: Decimal) => base === 'lote' ? razao(produto(v, n.previstas), n.viagens) :
    base === 'mes' ? v : base === 'dia' ?
    produto(v, n.dias) : razao(produto(v, n.dias), n.observados)
  const texto = (v?: Decimal) => v?.toDecimalPlaces(6).toFixed().replace('.', ',')
  if (base === 'lote' && mensal(n.horas)?.gt(31 * 24)) erros.previstas = 'O volume excede as horas disponíveis no mês.'
  const kmMes = texto(mensal(km)), repasseMes = texto(mensal(repasse))
  return {
    obrigatorios, opcionais, erros, faltam, unitario,
    pronto: !Object.keys(erros).length && !faltam.length && kmMes !== undefined && repasseMes !== undefined,
    km: texto(km), repasse: texto(repasse), kmMes, repasseMes, litros: texto(litros),
    kmDia: texto(razao(km, n.observados)), repasseDia: texto(razao(repasse, n.observados)),
    viagensDia: texto(razao(n.viagens, n.observados)),
    porKm: texto(razao(repasse, km)), porViagem: texto(razao(repasse, n.viagens)),
    kmViagem: texto(razao(km, n.viagens)), porHora: texto(razao(repasse, n.horas)),
    kmHora: texto(razao(km, n.horas)), viagensMes: texto(mensal(n.viagens)),
    horasMes: texto(mensal(n.horas))
  }
}
