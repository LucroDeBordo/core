/** MPL-2.0 · FT-062 · _RCF/premissas.md */
import {describe,expect,it} from 'vitest'
import {newCalculationDocument,readCalculationFile,writeCalculationFile} from './arquivo'
import {defaults} from './catalogo'
import {regrasCarro,hipoteseAnual,reservaMensal,carroValido,configurarCarro,previaEnergia,type Veiculo} from './veiculo'
import {emptyMonthlyProjection,projectMonth,projectedKilometerCosts} from '../components/monthly-projection'
import {cenarios,contextos,projetar,precificar,exibir} from '../components/plan-snapshot'

const mes='2026-12'
const carro:Veiculo={tipo:'combustao',modelo:'Teste',mes,fipe:'60000',fonte:'gasolina',preco:'6',rendimento:'12',
  pneusBase:'ciclo',pneus:'2000',pneusKm:'40000',oleoBase:'km',oleo:'0,03',manutencaoBase:'km',manutencao:'0,1',
  seguroPeriodo:'month',seguro:'180',ipvaPeriodo:'na',ipvaMotivo:'Isenção informada',licencaPeriodo:'year',licenca:'120'}
function preparar(){
  const doc=newCalculationDocument(),id=contextos[0].id
  const perfil=cenarios.findIndex(c=>c.id===contextos[0].scenarioId)
  doc.competence=mes
  doc.inputs.veiculo=carro
  doc.inputs.projectionsByContext[id]={...emptyMonthlyProjection,assumption:'Teste',totalDistanceKm:'1200',revenue:'4600',
    extraordinary:'0',fixedTaxes:'0',taxMode:'off',excludedGroups:{fixed:true,usage:true,returns:true}}
  return {doc,id,perfil}
}
describe('Referências de viabilidade · FT-074',()=>{
  const valor=(n:number)=>({status:'ready' as const,value:{numerator:String(n),denominator:'1'}})
  function calcular(fora?:string,meta=450,km='1000',horas=100,imposto='0'){
    const {doc,id}=preparar()
    const d={...doc.inputs.projectionsByContext[id],revenue:'1000',totalDistanceKm:km,taxMode:'on' as const,taxPercent:imposto}
    const p=projectMonth(id,mes,d,valor(500),valor(400),valor(0))
    if(p.status!=='ready')throw Error(p.reason)
    const custos=projectedKilometerCosts(mes,d,valor(500),valor(400),valor(0),p)
    return precificar(custos,valor(500),{...p,goal:valor(meta)},valor(horas),fora)
  }
  it('aplica os cinco pisos e conserva a fronteira exata entre 1,87 e 1,88',()=>{
    const r=calcular('20')
    expect(r).toMatchObject({adicional:'500,00',precos:{fixos:'0,50',equilibrio:'1,00',meta:'1,50',
      semaforo:{custo:'0,90',amarelo:'1,25',verde:'1,88'}},
      hora:{equilibrio:'10,00',receber:'15,00',lucro:'4,50',projetado:'0,00'}})
    expect(187*800*9).toBeLessThan(1350*1000)
    expect(188*800*9).toBeGreaterThanOrEqual(1350*1000)
    expect(calcular().precos?.semaforo).toMatchObject({fora:undefined,verde:'1,50'})
    expect(calcular('0').precos?.semaforo).toMatchObject({fora:'0',verde:'1,50'})
    expect(calcular('20',450,'1000',0).hora).toBeNull()
    expect(calcular('20',450,'0').precos).toBeNull()
    expect(calcular('100').precos?.semaforo).toBeNull()
    expect(calcular('0',1,'1000000').precos?.semaforo).toMatchObject({iguais:true,verde:null})
    expect(calcular('0',450,'1000',100,'90')).toMatchObject({inviavel:true,adicional:null,hora:{receber:null}})
  })
  it('preserva base fiscal, rejeita adulteração e só aceita cobertura da oferta válida',()=>{
    const {doc}=preparar()
    const c=configurarCarro({...carro,ipvaPeriodo:'year',ipvaSP:'venal',venal:'70658',ipva:'2826,32'},mes)!
    expect(carroValido(c,mes)).toBe(true)
    expect(regrasCarro.custosSP.calcular('7500,125')).toBe('300,01')
    expect(carroValido({...c,venal:'70659'},mes)).toBe(false)
    expect(carroValido({...c,ipvaSP:'fipe'},mes)).toBe(false)
    expect(configurarCarro(c,'2027-01')).toBeNull()
    const grid={...defaults(),kmFora:'20'}
    const meta={calculationId:doc.calculationId,competence:mes,exportedAt:new Date().toISOString()}
    const salvo=writeCalculationFile({...doc.inputs,grid,veiculo:c},meta)
    if(salvo.status!=='ready')throw Error(salvo.reason)
    expect(readCalculationFile(salvo.text)).toMatchObject({status:'preview',inputs:{veiculo:c,grid}})
    for(const kmFora of ['100','-1','',null,10,'NaN','0.4']){
      expect(readCalculationFile(JSON.stringify({...JSON.parse(salvo.text),grid:{...grid,kmFora}})).status).toBe('unavailable')
    }
  })
})
describe('Condições da criação guiada',()=>{
  it.each(['incluso','nenhum'])('não cobra nem persiste preço residual no modo %s',coberturaServico=>{
    const {doc,id,perfil}=preparar()
    const v=configurarCarro({...carro,manutencaoNome:'Alinhamento',coberturaServico},mes)!
    expect(v.coberturaServico).toBe(coberturaServico)
    expect(Object.keys(v).filter(k=>k.startsWith('manutencao'))).toEqual([])
    expect(carroValido(v,mes)).toBe(true)
    doc.inputs.veiculo=v
    const resultado=projetar(doc,perfil,id)
    if(resultado.status!=='ready')throw Error(resultado.reason)
    expect(resultado.parcelasVeiculo.map(p=>p.id)).not.toContain('manutencao')
    expect(resultado.parcelasVeiculo.find(p=>p.id==='pneus')?.monthly).toMatchObject({value:{numerator:'60',denominator:'1'}})
    const salvo=writeCalculationFile({...doc.inputs,grid:defaults()},{calculationId:doc.calculationId,competence:mes,exportedAt:'2026-12-01T00:00:00.000Z'})
    if(salvo.status!=='ready')throw Error(salvo.reason)
    expect(readCalculationFile(salvo.text)).toMatchObject({status:'preview',inputs:{veiculo:v}})
    for(const alteracao of [{manutencao:'0,1'},{manutencaoKm:'40000'},{manutencaoNome:'Pastilhas'},{coberturaServico:'incerto'}]){
      const adulterado={...JSON.parse(salvo.text),veiculo:{...v,...alteracao}}
      expect(readCalculationFile(JSON.stringify(adulterado)).status).toBe('unavailable')
    }
    expect(doc.inputs.veiculo).toEqual(v)
  })
  it('preserva o custo antigo e exige identificação individual em revisões',()=>{
    const {doc,id,perfil}=preparar()
    const parcelas=()=>{
      const d=projetar(doc,perfil,id)
      if(d.status!=='ready')throw Error(d.reason)
      return d.parcelasVeiculo.map(r=>[r.name,exibir(r.monthly)])
    }
    expect(parcelas()).toContainEqual(['Reserva de manutenção · detalhar','120,00'])
    doc.inputs.veiculo={...carro,manutencaoNome:'Pastilhas de freio'}
    expect(parcelas()).toContainEqual(['Pastilhas de freio','120,00'])
    expect(parcelas()).toContainEqual(['Óleo do motor e filtro de óleo','36,00'])
    expect(parcelas()).toContainEqual(['Pneus','60,00'])
    for(const nome of ['','Manutenção','Reserva de manutenção','Pneus','Pneus + alinhamento','Óleo e filtro','Filtro de óleo','Alinhamento e balanceamento'])
      expect(carroValido({...carro,manutencaoNome:nome},mes),nome).toBe(false)
  })
  it.each(['preco','rendimento','fipe','pneus','pneusKm','oleo','manutencao','seguro','licenca'])('bloqueia %s ausente, inválido ou zerado',id=>{
    for(const valor of ['',undefined,null,0,'0','0,00','-1','NaN','1e5','1.2',{},false]){
      expect(carroValido({...carro,[id]:valor},mes)).toBe(false)
    }
  })
  it('exige justificativa e não infere a obrigação fiscal da FIPE',()=>{
    expect(carroValido({...carro,ipvaMotivo:' '},mes)).toBe(false)
    expect(carroValido({...carro,ipvaPeriodo:'year'},mes)).toBe(false)
    expect(carroValido({...carro,ipva:'0'},mes)).toBe(false)
    expect(carroValido(carro,'2027-01')).toBe(false)
  })
  it('troca de propulsão elimina parâmetros incompatíveis, mas mantém óleo no híbrido',()=>{
    const troca={...carro,tipo:'eletrico',tarifaKwh:'1',autonomia:'5'}
    const eletrico=configurarCarro(troca,mes)!
    expect(carroValido(troca,mes)).toBe(false)
    expect(carroValido(eletrico,mes)).toBe(true)
    for(const k of ['fonte','preco','rendimento','oleo','oleoBase'])expect(eletrico).not.toHaveProperty(k)
    expect(previaEnergia(eletrico,'1200')).toContain('240,00')
    expect(configurarCarro({...eletrico,tipo:'hibrido'},mes)).toBeNull()
    const plugin={...troca,tipo:'plugin',parcela:'40'}
    expect(previaEnergia(plugin,'1200')).toContain('456,00')
    for(const parcela of ['','0','100','101'])expect(configurarCarro({...plugin,parcela},mes)).toBeNull()
  })
  it('não exclui o veículo com os opcionais nem multiplica os fixos por distância',()=>{
    const {doc,id,perfil}=preparar()
    expect(projetar(doc,perfil,id)).toMatchObject({status:'ready',lucro:'3.134,00'})
    const d=doc.inputs.projectionsByContext[id]
    doc.inputs.projectionsByContext[id]={...d,totalDistanceKm:'0'}
    expect(projetar(doc,perfil,id)).toMatchObject({status:'ready',lucro:'3.950,00'})
    doc.inputs.projectionsByContext[id]={...d,sources:{ethanol:{enabled:true,counted:'0'}}}
    expect(projetar(doc,perfil,id).status).toBe('unavailable')
  })
  it('aplica a razão exata antes de formatar e respeita o caminho anterior',()=>{
    const {doc,id,perfil}=preparar()
    doc.inputs.veiculo={...carro,preco:'1',rendimento:'3'}
    expect(projetar(doc,perfil,id)).toMatchObject({lucro:'3.334,00'})
    delete doc.inputs.veiculo
    expect(projetar(doc,perfil,id)).toMatchObject({lucro:'4.140,00'})
  })
  it('abre as parcelas de cada grupo sem lançar isenção nem repetir depreciação com financiamento',()=>{
    const {doc,id,perfil}=preparar()
    const cfg=doc.inputs.projectionsByContext[id]
    doc.inputs.veiculo={...carro,reserva:'sim',origemDep:'padrao',depreciacao:'5'}
    doc.inputs.fixedExpensesByScenario[cenarios[perfil].id]=[
      {id:'parcela',name:'Financiamento',amount:'200',period:'month',enabled:true,archived:false}]
    function compor(fixed:boolean){
      doc.inputs.projectionsByContext[id]={...cfg,excludedGroups:{...cfg.excludedGroups,fixed}}
      const d=projetar(doc,perfil,id)
      if(d.status!=='ready')throw Error(d.reason)
      return {fixos:exibir(d.fixo),uso:d.parcelas[2],
        itens:Object.fromEntries(d.parcelasVeiculo.map(r=>[r.id,exibir(r.monthly)]))}
    }
    const itens={pneus:'60,00',oleo:'36,00',manutencao:'120,00',licenca:'10,00',seguro:'180,00'}
    expect(compor(false)).toEqual({fixos:'390,00',uso:'216,00',itens})
    expect(compor(true)).toEqual({fixos:'440,00',uso:'216,00',itens:{...itens,depreciacao:'250,00'}})
  })
  it('considera uma única reserva mensal e mantém a ausência dos arquivos legados',()=>{
    const {doc,id,perfil}=preparar()
    const proposta={...carro,reserva:'sim',origemDep:'padrao',depreciacao:'5'}
    expect(hipoteseAnual(carro)).toBe('5')
    expect(reservaMensal(proposta)).toMatchObject({status:'ready',value:{numerator:'250',denominator:'1'}})
    doc.inputs.veiculo=proposta
    expect(projetar(doc,perfil,id)).toMatchObject({lucro:'2.884,00'})
    const cfg=doc.inputs.projectionsByContext[id]
    doc.inputs.projectionsByContext[id]={...cfg,excludedGroups:{...cfg.excludedGroups,fixed:false}}
    doc.inputs.fixedExpensesByScenario[cenarios[perfil].id]=[{id:'parcela',name:'Prestação',category:'financing',amount:'100',period:'month',enabled:true,archived:false}]
    expect(projetar(doc,perfil,id)).toMatchObject({lucro:'3.034,00'})
  })
  it('usa a perda histórica exata mesmo com dízima e não transforma valorização em crédito',()=>{
    const c={...carro,reserva:'sim',origemDep:'historico',fipeAnterior:'70000',depreciacao:'14,285714'}
    expect(hipoteseAnual(c)).toBe(c.depreciacao)
    expect(carroValido(c,mes)).toBe(true)
    expect(reservaMensal(c)).toMatchObject({status:'ready',value:{numerator:'5000',denominator:'7'}})
    expect(hipoteseAnual({...c,fipeAnterior:'50000'})).toBe('0')
    expect(carroValido({...c,fipeAnterior:'0'},mes)).toBe(false)
    expect(carroValido({...c,depreciacao:'14,29'},mes)).toBe(false)
    for(const taxa of ['','-1','100,01','NaN','0.1','1,0000001']){
      expect(carroValido({...c,origemDep:'manual',depreciacao:taxa},mes)).toBe(false)
    }
  })
  it('faz ida e volta sem perda e rejeita substituição, ausência e duplicação de fontes',()=>{
    const {doc,id}=preparar()
    const metadata={calculationId:doc.calculationId,competence:mes,exportedAt:new Date().toISOString()}
    const gravar=()=>writeCalculationFile({...doc.inputs,grid:defaults()},metadata)
    const salvo=gravar()
    if(salvo.status!=='ready')throw Error(salvo.reason)
    const raw=JSON.parse(salvo.text)
    expect(raw.document.header.schemaVersion).toBe(16)
    expect(readCalculationFile(salvo.text)).toMatchObject({status:'preview',inputs:{veiculo:carro}})
    for(const veiculo of [null,undefined,{...carro,oleo:undefined},{...carro,fipe:'0'},{...carro,extra:1}]){
      expect(readCalculationFile(JSON.stringify({...raw,veiculo})).status).toBe('unavailable')
    }
    const d=doc.inputs.projectionsByContext[id]
    doc.inputs.projectionsByContext[id]={...d,sources:{ethanol:{enabled:true,counted:'0'}}}
    expect(gravar().status).toBe('unavailable')
  })
})
