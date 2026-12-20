/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com>
 * github.com/LucroDeBordo/core · FT-038 · _RCF/premissas.md
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { estimar } from './premissas.ts'

const calcular = (valores, opcoes = {}) =>
  estimar({ base: 'mes', distancia: 'total', receita: 'total', ...opcoes, valores })

test('mês com dois totais, taxas dependem do denominador informado', () => {
  const r = calcular({ km: '1500', repasse: '3000' })
  assert.equal(r.pronto, true)
  assert.equal(r.porKm, '2')
  assert.equal(r.porViagem, undefined)
  assert.equal(r.kmHora, undefined)
  assert.equal(calcular({ km: '0', repasse: '0' }).porKm, undefined)
  assert.equal(calcular({ km: '0', repasse: '' }).pronto, false)
})
test('dia sem escala ainda identifica totais e médias da amostra', () => {
  const r = calcular({ inicio: '200', fim: '300', repasse: '250', viagens: '5', horas: '4' },
    { base: 'dia', distancia: 'odometro' })
  assert.deepEqual(r.faltam, ['dias'])
  assert.deepEqual([r.porViagem, r.kmViagem, r.porHora, r.kmHora], ['50', '20', '62,5', '25'])
  assert.equal(r.repasseMes, undefined)
})
test('período usa dias trabalhados e escala antes de arredondar', () => {
  const r = calcular({ km: '100', repasse: '250', observados: '3', dias: '21', viagens: '9' }, { base: 'periodo' })
  assert.deepEqual([r.kmMes, r.repasseMes, r.viagensMes], ['700', '1750', '63'])
})
test('médias diárias compartilham volume fracionário e ignoram campos inativos', () => {
  const r = calcular({ viagens: '4,5', kmViagem: '10', porViagem: '18', dias: '20', km: '999', preco: '-1' },
    { distancia: 'media', receita: 'media', base: 'dia' })
  assert.deepEqual(r.obrigatorios, ['viagens', 'kmViagem', 'porViagem', 'dias'])
  assert.deepEqual([r.kmMes, r.repasseMes, r.pronto], ['900', '1620', true])
})
test('combustível identifica km, sem fabricar repasses', () => {
  const valores = { valor: '45', preco: '4,50', rendimento: '8' }
  const r = calcular(valores, { distancia: 'gasto' })
  assert.deepEqual([r.litros, r.kmMes, r.repasseMes, r.pronto], ['10', '80', undefined, false])
  assert.equal(calcular({ ...valores, porKm: '2.25' }, { distancia: 'gasto', receita: 'tarifa' }).repasseMes, '180')
  assert.equal(calcular({ volume: '10', rendimento: '8', viagens: '6', porViagem: '30' },
    { distancia: 'litros', receita: 'media' }).repasseMes, '180')
})
test('horas conectadas, sem impor ritmo ou repasse', () => {
  const r = calcular({ horas: '4,5', porHora: '30', kmHora: '12', dias: '20' },
    { base: 'dia', distancia: 'ritmo', receita: 'ritmo' })
  assert.deepEqual([r.horasMes, r.kmMes, r.repasseMes], ['90', '1080', '2700'])
})
test('rejeita divisores, dias, medições e quantidades inconsistentes', () => {
  for (const [chave, valor] of Object.entries({ dias: '32', observados: '0', viagens: '1,2', horas: '25',
    km: '-1', repasse: '1e9' })) {
    const r = calcular({ km: '10', repasse: '0', dias: '20', observados: '1', [chave]: valor }, { base: 'periodo' })
    assert.ok(r.erros[chave])
    assert.equal(r.pronto, false)
  }
  assert.ok(calcular({ inicio: '25', fim: '20' }, { distancia: 'odometro' }).erros.fim)
  assert.ok(calcular({ preco: '0' }, { distancia: 'gasto' }).erros.preco)
})
test('todas as combinações pedem só operandos indispensáveis', () => {
  for (const base of ['dia','mes','periodo','lote'])
    for (const distancia of ['total','media','odometro','ritmo','litros','gasto'])
      for (const receita of ['total','media','ritmo','tarifa']) {
        const cfg = { base, distancia, receita }
        const { obrigatorios } = calcular({}, cfg)
        const valores = Object.fromEntries(obrigatorios.map(k => [k, k === 'fim' ? '2' : '1']))
        assert.equal(calcular(valores, cfg).pronto, true)
        for (const k of obrigatorios)
          assert.equal(calcular({ ...valores, [k]: '' }, cfg).pronto, false)
      }
})

test('amostra de três corridas sem inventar dias nem usar taxas arredondadas', () => {
  const r = calcular({ viagens: '3', km: '25', repasse: '55', previstas: '90' }, { base: 'lote' })
  assert.deepEqual([r.kmViagem, r.porViagem, r.kmMes, r.repasseMes], ['8,333333', '18,333333', '750', '1650'])
})

test('médias conhecidas não exigem contagem passada no lote', () => {
  const r = calcular({ kmViagem: '10', porViagem: '23', previstas: '70' },
    { base: 'lote', distancia: 'media', receita: 'media' })
  assert.deepEqual(r.obrigatorios, ['kmViagem','porViagem','previstas'])
  assert.deepEqual([r.kmMes,r.repasseMes], ['700','1610'])
})
