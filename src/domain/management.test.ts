/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com>
 * github.com/LucroDeBordo/core · FT-020 · _RCF/gestao.md
 */
import { expect, it } from 'vitest'
import Decimal from 'decimal.js'
import { combined,currentMonth,evaluate,irpf,minimum, type Plan } from './management'

const basic:Plan={revenue:'9000',costs:'4500',commitments:'500',month:'2026-12',regime:'none',social:'none'}
const plan=(fields:Plan)=>evaluate({...basic,...fields})
const pf:Plan={regime:'pf',deduction:'simple',income:'6000',irCovered:'0',mode:'full'}

it('distingue renda, base e limite da redução em 2026',()=>{
  expect(plan({...pf,income:'5000'}).ir.toString()).toBe('0')
  expect(plan(pf).ir.toFixed(2)).toBe('394.54')
  expect(plan({...pf,income:'7350,01'}).ir.toFixed(2)).toBe('945.54')
  expect(irpf(new Decimal('2428.8'),new Decimal(0)).rate).toBe(0)
  expect(irpf(new Decimal('2826.66'),new Decimal(0)).rate).toBe(15)
  expect(irpf(new Decimal('4664.68'),new Decimal(0)).rate).toBe(22.5)
  expect(irpf(new Decimal('7350.01'),new Decimal(0)).reduction.isZero()).toBe(true)
})
it('aplica o híbrido somente ao restante e preserva a exposição',()=>{
  const custom={regime:'manual',manual:'1200',irCovered:'200',direct:'50',buffer:'50'}
  const hybrid=plan({...custom,mode:'hybrid'})
  expect(hybrid.total.toNumber()).toBe(750)
  expect(hybrid.exposure.toNumber()).toBe(250)
  expect(plan({...custom,mode:'skip'}).exposure.toNumber()).toBe(1000)
  expect(plan({...custom,mode:'full'}).free.eq(hybrid.free.minus(hybrid.exposure))).toBe(true)
  expect(()=>plan({...custom,mode:'hybrid',buffer:'101'})).toThrow()
})
it('não recomenda consumir o caixa comprometido nem repetir proteções',()=>{
  const f={fund:'yes',essential:'4000',duration:'6',deadline:'4',saved:'4000',lifeOn:'yes',life:'100'}
  expect(plan(f).suggested.toNumber()).toBe(3900)
  expect(plan({...f,revenue:'100'}).suggested.toNumber()).toBe(0)
  expect(plan({...f,saved:'25000'}).gap.toNumber()).toBe(0)
  expect(()=>plan({...f,riskOn:'yes',risk:'100'})).toThrow(/risco/)
  expect(()=>plan({...f,deadline:'0'})).toThrow()
  expect(()=>plan({...f,costs:''})).toThrow()
})
it('separa DAS, IRPJ e bases previdenciárias',()=>{
  const mei={regime:'mei',incidence:'both',taxCovered:'1'}
  expect(plan(mei).total.toNumber()).toBe(86.05)
  expect(plan({...mei,regime:'cargo'}).total.toNumber()).toBe(199.52)
  expect(()=>plan({...mei,social:'simple'})).toThrow(/DAS/)
  expect(plan({regime:'sn',base:'1000',effective:'6',taxCovered:'10'}).total.toNumber()).toBe(50)
  expect(plan({regime:'presumed',base:'90000',span:'3',mode:'full',irCovered:'0'}).total.toNumber()).toBe(5500)
  expect(plan({social:'simple',socialCovered:'0'}).total.toNumber()).toBe(178.31)
  expect(plan({social:'normal',socialBase:'8475,55',socialCovered:'0'}).total.toNumber()).toBe(1695.11)
  expect(()=>plan({social:'normal',socialBase:'8475,56'})).toThrow()
  expect(()=>plan({...pf,month:'2027-01'})).toThrow()
})
it('combina parcelas e verifica competência brasileira e falhas da API',async()=>{
  expect(combined('100','50','1621','custo').toNumber()).toBe(910.5)
  expect(()=>combined('','50',undefined,'custo')).toThrow()
  const now=new Date('2027-01-01T01:00Z')
  expect(currentMonth(now)).toBe('2026-12')
  const row={data:'01/12/2026',valor:'1621.00'}
  expect((await minimum(now,async()=>Response.json([row]))).amount).toBe(row.valor)
  for(const v of [[],[row,row],[{...row,valor:'-1'}],[{...row,data:'01/11/2026'}],null])
    await expect(minimum(now,async()=>Response.json(v))).rejects.toThrow()
  await expect(minimum(now,async()=>{throw Error('rede')})).rejects.toThrow()
})
