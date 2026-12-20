/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com>
 * github.com/LucroDeBordo/core · FT-040 · _RCF/jornadas.md
 */
import { Decimal } from 'decimal.js'

const D = Decimal.clone({ precision: 64, rounding: Decimal.ROUND_HALF_UP })
type Registro = { dias?: string, horas: string, km: string, repasse: string }
type Opcoes = { registros: Registro[], dias: string, duracoes: number[], extrapolar: boolean, limite?: number }

function ler(texto: string, nome: string, minimo = false) {
  if (!/^\d{1,32}([,.]\d{1,6})?$/.test(texto)) throw Error('Confira ' + nome + '. Use números sem separador de milhar.')
  const valor = new D(texto.replace(',', '.'))
  if (minimo && valor.isZero()) throw Error('Informe ' + nome + ' acima de zero.')
  return valor
}
const br = (n: Decimal) => n.toDecimalPlaces(6).toFixed().replace('.', ',')

/** Sem dias de amostra, horas representam exposição total, sem duração diária conhecida. */
export function compararTurnos({ registros, dias, duracoes, extrapolar, limite = 31 }: Opcoes) {
  if (!registros.length) throw Error('Inclua pelo menos uma medição.')
  const d = ler(dias, 'dias previstos', true)
  if (!d.isInteger() || d.gt(limite)) throw Error('Informe dias inteiros até ' + limite + ' no mês escolhido.')
  const grupos = registros.map((r, i) => {
    const sufixo = ' no grupo ' + (i+1)
    const dias = r.dias === undefined ? undefined : ler(r.dias, 'dias' + sufixo, true)
    const horas = ler(r.horas, 'horas conectadas' + sufixo, true)
    if (dias && (!dias.isInteger() || horas.gt(24))) throw Error('Use dias inteiros e até 24 h por dia' + sufixo + '.')
    return { duracao: dias && horas, tempo: horas.times(dias ?? 1), km: ler(r.km, 'km' + sufixo),
      repasse: ler(r.repasse, 'repasse' + sufixo) }
  })
  return duracoes.map(h => {
    if (!Number.isFinite(h) || h <= 0 || h > 24 || h === 3) throw Error('Revise a jornada de destino.')
    const iguais = grupos.filter(g => g.duracao?.eq(h))
    if (!iguais.length && !extrapolar) return null
    const fontes = iguais.length ? iguais : grupos
    const somar = (k: 'km'|'repasse'|'tempo') => fontes.reduce((s,g) => s.plus(g[k]),new D(0))
    const tempo = somar('tempo'), km = somar('km'), repasse = somar('repasse')
    const projetar = (total: Decimal) => br(total.times(h).times(d).div(tempo))
    const metodo = iguais.length ? 'Mesma duração' : 'Ritmo constante'
    const memoria = metodo + ' · ' + br(km) + ' km e R$ ' + br(repasse) + ' em ' + br(tempo) +
      ' h · fator = ' + br(d) + ' dias × ' + br(new D(h)) + ' h/d ÷ ' + br(tempo) + ' h'
    return { metodo, memoria, revenue: projetar(repasse), totalDistanceKm: projetar(km),
      kmHora: br(km.div(tempo)), repasseHora: br(repasse.div(tempo)) }
  })
}
