/** MPL-2.0 · FT-060/062 · _RCF/premissas.md · Criação guiada */
import {erroIndividual,erroOpcionais} from './despesas'
import {planningArithmetic,type Metric} from '../domain/planning-arithmetic'
import {NUMERIC_RULES} from '../domain/validation'
import {parseSimulationInput,maxSimulationTextLength} from '../components/simulation-input'
import type {MonthlyProjectionDraft} from '../components/monthly-projection'
import {formatAmount} from '../components/format-amount'
import type {FixedExpenseDraft} from '../components/fixed-expense-row'
import {monthlyFixedExpenseSubtotal} from '../components/fixed-expenses'
import {INITIAL_VEHICLES,INITIAL_PROFILE_REFERENCES,MAINTENANCE_RATE_REFERENCES,type InitialProfileId} from '../domain/defaults'
import {ipvaReference,licensingReference} from '../components/fixed-expense-references'

export type Veiculo=Record<string,string>
export const limites={maxInputLength:maxSimulationTextLength,maxDigits:256}
const {arithmetic,read}=planningArithmetic(limites)
const valor=(v:string)=>read(parseSimulationInput(v),NUMERIC_RULES.nonNegative,'Valor')
const vezes=(a:Metric,b:Metric)=>arithmetic('multiply',a,b)
const dividir=(a:Metric,b:Metric)=>arithmetic('divide',a,b)
const somar=(a:Metric,b:Metric)=>arithmetic('add',a,b)
const zero=valor('0')
const desgaste={pneus:'Pneus',oleo:'Óleo do motor e filtro de óleo',manutencao:'Serviço de manutenção'}

/** Mesmos domínios do painel mensal. Sem teto de preço, taxa fiscal ou consumo presumido. */
export const regrasCarro={
  depreciacaoPadrao:'5',
  kmForaValido:(v:string)=>typeof v==='string'&&v.length<=maxSimulationTextLength&&
    /^\d+(,\d{1,6})?$/.test(v)&&Number(v.replace(',','.'))<100,
  taxaAnual:(v:string)=>typeof v==='string'&&v.length<=maxSimulationTextLength&&/^\d+(,\d{1,6})?$/.test(v)&&Number(v.replace(',','.'))<=100,
  prestacao:(linhas:readonly (FixedExpenseDraft & {archived?:boolean})[])=>linhas.some(r=>r.enabled&&!r.archived&&
    (r.category==='financing'||r.name.trim().toLowerCase()==='financiamento')),
  referencia:INITIAL_VEHICLES[0].name,
  perfis:INITIAL_PROFILE_REFERENCES,
  licenciamento:licensingReference,
  custosSP:{
    ano:ipvaReference.year,taxa:ipvaReference.rate,fonte:ipvaReference.rateSource,
    seguro:'https://www.vivaxcorretora.com/quanto-custa-seguro-motorista-aplicativo',
    faixa:['2800','8000'],
    calcular(base:string):string{
      if(!regrasCarro.positivo(base))return ''
      const ipva=dividir(vezes(valor(base),valor(ipvaReference.rate)),valor('100'))
      return ipva.status==='ready'?formatAmount(ipva.value,2).replaceAll('.',''):''
    },
  },
  categoriasAtendidas:['fuel','insurance','ipva','licensing','oil-service','tires-alignment'],
  referenciaKm:(id:string,perfil:InitialProfileId)=>{
    if(!INITIAL_PROFILE_REFERENCES.some(p=>p.id===perfil))return undefined
    const item=id==='pneus'?'tires-alignment':id==='oleo'?'oil-service':null
    return MAINTENANCE_RATE_REFERENCES.find(r=>r.id===item)?.rates[perfil]?.replace('.',',')
  },
  tipos:{combustao:'Combustão ou flex',eletrico:'Elétrico',hibrido:'Híbrido sem recarga',plugin:'Híbrido com recarga externa'},
  fontes:{etanol:'Etanol',gasolina:'Gasolina',diesel:'Diesel',mistura:'Mistura medida',gnv:'Gás natural',energia:'Eletricidade'},
  desgaste,fixos:{seguro:'Seguro',ipva:'IPVA',licenca:'Licenciamento'},
  unidades:{energia:'kWh',gnv:'m³'},
  positivo:(v:string)=>typeof v==='string'&&v.length<=maxSimulationTextLength&&/^\d+(,\d{1,6})?$/.test(v)&&
    read(parseSimulationInput(v),NUMERIC_RULES.positive,'Valor').status==='ready',
  aplicaveis:(tipo:string)=>Object.entries(desgaste).filter(([k])=>k!=='oleo'||tipo!=='eletrico'),
  parcial:(v:string)=>regrasCarro.positivo(v)&&Number(v.replace(',','.'))<100
}
const texto=(v:unknown):v is string=>typeof v==='string'&&!!v.trim()&&v.length<=32768
/** Só materializa campos aplicáveis. O rascunho pode guardar temporariamente outros modos. */
export function configurarCarro(c:Veiculo,mes:string):Veiculo|null{
  const {tipos,fontes,positivo,aplicaveis,fixos}=regrasCarro
  if(!texto(c.tipo)||!Object.hasOwn(tipos,c.tipo)||!texto(c.modelo)||!positivo(c.fipe)||!/^\d{4}-(0[1-9]|1[0-2])$/.test(mes))return null
  const v:Veiculo={mes,tipo:c.tipo,modelo:c.modelo,fipe:c.fipe}
  // Ausência do bloco preserva os arquivos anteriores à FT-071.
  if(c.reserva!==undefined){
    if(!['sim','nao'].includes(c.reserva))return null
    v.reserva=c.reserva
    if(c.origemDep!==undefined||c.reserva==='sim'){
      if(!['historico','manual','padrao'].includes(c.origemDep)||!regrasCarro.taxaAnual(c.depreciacao))return null
      if(c.fipeAnterior){
        if(!positivo(c.fipeAnterior)||c.origemDep==='padrao')return null
        v.fipeAnterior=c.fipeAnterior
      }else if(c.origemDep==='historico')return null
      if(c.origemDep!=='manual'&&c.depreciacao!==hipoteseAnual(c))return null
      v.origemDep=c.origemDep
      v.depreciacao=c.depreciacao
    }
  }
  if(c.consulta){
    if(!texto(c.consulta)||!texto(c.codigo)||!/^\d{6}-\d$/.test(c.codigo)||!c.consulta.startsWith('Parallelum · '+c.codigo+' · '))return null
    v.consulta=c.consulta
    v.codigo=c.codigo
  }
  if(c.exemplo==='sim')v.exemplo='sim'
  if(c.tipo!=='eletrico'){
    if(!texto(c.fonte)||!Object.hasOwn(fontes,c.fonte)||c.fonte==='energia'||!positivo(c.preco)||!positivo(c.rendimento))return null
    Object.assign(v,{fonte:c.fonte,preco:c.preco,rendimento:c.rendimento})
    if(texto(c.medicao))v.medicao=c.medicao
  }
  if(c.tipo==='eletrico'||c.tipo==='plugin'){
    if(!positivo(c.tarifaKwh)||!positivo(c.autonomia))return null
    v.tarifaKwh=c.tarifaKwh
    v.autonomia=c.autonomia
    if(c.tipo==='plugin'){
      if(!regrasCarro.parcial(c.parcela))return null
      v.parcela=c.parcela
    }
  }
  // Arquivos anteriores mantêm o montante original até a identificação pelo usuário.
  // FT-082 · no rascunho o preço pode ser recuperado ao voltar. Só persistir o que incide.
  const semServico=['incluso','nenhum'].includes(c.coberturaServico)
  if(semServico)v.coberturaServico=c.coberturaServico
  if(!semServico&&c.manutencaoNome!==undefined){
    if(!texto(c.manutencaoNome)||erroIndividual(c.manutencaoNome,c.tipo))return null
    v.manutencaoNome=c.manutencaoNome.trim()
  }
  for(const [id] of aplicaveis(c.tipo)){
    if(id==='manutencao'&&semServico)continue
    const base=c[id+'Base']
    if(!['km','ciclo'].includes(base)||!positivo(c[id]))return null
    v[id+'Base']=base
    v[id]=c[id]
    const perfil=c[id+'Perfil'] as InitialProfileId
    if(perfil&&base==='km'&&regrasCarro.referenciaKm(id,perfil)===c[id])v[id+'Perfil']=perfil
    if(base==='ciclo'){
      if(!positivo(c[id+'Km']))return null
      v[id+'Km']=c[id+'Km']
    }
  }
  for(const id of Object.keys(fixos)){
    const periodo=c[id+'Periodo'],key=periodo==='na'?id+'Motivo':id
    if(!['month','year','na'].includes(periodo)||!(periodo==='na'?texto(c[key]):positivo(c[key])))return null
    v[id+'Periodo']=periodo
    v[key]=c[key]
  }
  if(c.ipvaSP){
    const origem=c.ipvaSP
    if(!['venal','fipe'].includes(origem)||!mes.startsWith(ipvaReference.year+'-')||
      v.ipvaPeriodo!=='year'||v.ipva!==regrasCarro.custosSP.calcular(origem==='venal'?c.venal:v.fipe))return null
    v.ipvaSP=origem
    if(origem==='venal')v.venal=c.venal
  }
  if(c.licencaSP==='sim'&&mes.startsWith(licensingReference.year+'-')&&v.licencaPeriodo==='year'&&
    v.licenca===licensingReference.amount)v.licencaSP='sim'
  return v
}
export function carroValido(raw:unknown,mes:string|null):raw is Veiculo{
  if(typeof mes!=='string'||!raw||typeof raw!=='object'||Array.isArray(raw)||Object.values(raw).some(v=>typeof v!=='string'))return false
  const c=raw as Veiculo,v=configurarCarro(c,mes)
  return !!v&&Object.keys(v).length===Object.keys(c).length&&Object.entries(v).every(([k,x])=>Object.hasOwn(c,k)&&x===c[k])
}
/** FT-071 · O histórico é calculado como razão exata. As seis casas só identificam a sugestão visível. */
function perda(c:Veiculo):Metric{
  const anterior=valor(c.fipeAnterior)
  const queda=arithmetic('subtract',anterior,valor(c.fipe))
  if(queda.status==='ready'&&queda.value.numerator.startsWith('-'))return zero
  return dividir(queda,anterior)
}
export function hipoteseAnual(c:Veiculo){
  if(c.origemDep==='manual')return c.depreciacao
  if(!c.fipeAnterior)return regrasCarro.depreciacaoPadrao
  if(!regrasCarro.positivo(c.fipeAnterior))return ''
  const taxa=vezes(perda(c),valor('100'))
  return taxa.status==='ready'?formatAmount(taxa.value,6).replace(/,?0+$/,''):''
}
export function reservaMensal(c:Veiculo):Metric{
  if(c.reserva!=='sim')return zero
  const taxa=c.origemDep==='historico'?perda(c):dividir(valor(c.depreciacao),valor('100'))
  return dividir(vezes(valor(c.fipe),taxa),valor('12'))
}
function tarifa(c:Veiculo):Metric{
  const combustivel=()=>dividir(valor(c.preco),valor(c.rendimento))
  const recarga=()=>dividir(valor(c.tarifaKwh),valor(c.autonomia))
  if(c.tipo==='eletrico')return recarga()
  if(c.tipo!=='plugin')return combustivel()
  const fracao=dividir(valor(c.parcela),valor('100'))
  return somar(vezes(combustivel(),arithmetic('subtract',valor('1'),fracao)),vezes(recarga(),fracao))
}
export function previaEnergia(c:Veiculo,km:string){
  const {positivo,parcial}=regrasCarro
  if(!c.tipo||c.tipo!=='eletrico'&&(!c.fonte||!positivo(c.preco)||!positivo(c.rendimento))||
    c.tipo==='plugin'&&!parcial(c.parcela)||['plugin','eletrico'].includes(c.tipo)&&(!positivo(c.tarifaKwh)||!positivo(c.autonomia)))return null
  const taxa=tarifa(c),mes=vezes(taxa,valor(km))
  return taxa.status==='ready'&&mes.status==='ready'?'R$ '+formatAmount(taxa.value,2)+'/km · R$ '+formatAmount(mes.value,2)+' no mês':null
}
export function custoEssencial(c:Veiculo,id:string,km:string,calendarId:string){
  const periodo=c[id+'Periodo']
  if(periodo==='na')return zero
  if(periodo==='year'||periodo==='month')return monthlyFixedExpenseSubtotal(
    [{id,name:id,period:periodo,amount:c[id],enabled:true}],calendarId,limites)
  const montante=valor(c[id])
  return vezes(valor(km),c[id+'Base']==='ciclo'?dividir(montante,valor(c[id+'Km'])):montante)
}
export type ParcelaVeiculo={id:string,name:string,basis:string,monthly:Metric,grupo:'fixo'|'uso'}

/** Exclusões do orçamento atuam só nas linhas opcionais. Fontes legadas permanecem no caminho anterior. */
export function incluirVeiculo(c:Veiculo|undefined,mes:string|null,d:MonthlyProjectionDraft,calendarId:string,
  fixo:Metric,variavel:Metric,combustivel:Metric,linhas:readonly FixedExpenseDraft[],uso:readonly {name:string,enabled:boolean}[]=[]){
  const parcelasVeiculo:ParcelaVeiculo[]=[]
  if(!c)return {fixo,variavel,combustivel,parcelasVeiculo}
  if(!carroValido(c,mes)||d.sources?.ethanol?.enabled){
    const erro={status:'unavailable',reason:'Confira o veículo, a competência e as fontes de energia.'} as const
    return {fixo:erro,variavel:erro,combustivel:erro,parcelasVeiculo}
  }
  const motivo=erroOpcionais(c,[...d.excludedGroups?.fixed?[]:linhas,...d.excludedGroups?.usage?[]:uso])
  if(motivo){
    const erro={status:'unavailable',reason:motivo} as const
    return {fixo:erro,variavel:erro,combustivel,parcelasVeiculo}
  }
  // A rubrica exibida guarda a mesma parcela racional que integra o subtotal.
  function incluir(grupo:ParcelaVeiculo['grupo'],id:string,name:string,basis:string,monthly:Metric){
    parcelasVeiculo.push({id,name,basis,monthly,grupo})
    if(grupo==='fixo')fixo=somar(fixo,monthly)
    else variavel=somar(variavel,monthly)
  }
  if(c.reserva==='sim'&&(d.excludedGroups?.fixed||!regrasCarro.prestacao(linhas)))
    incluir('fixo','depreciacao','Depreciação',c.depreciacao+'% da FIPE ao ano',reservaMensal(c))
  for(const [id,name] of Object.entries(regrasCarro.fixos)){
    const periodo=c[id+'Periodo']
    if(periodo==='na')continue
    const referencia=id==='ipva'&&c.ipvaSP?(c.ipvaSP==='venal'?' · Base venal':' · Estimativa FIPE'):
      id==='licenca'&&c.licencaSP?' · SP':''
    incluir('fixo',id,name,(periodo==='year'?'Anual':'Mensal')+referencia,custoEssencial(c,id,d.totalDistanceKm,calendarId))
  }
  for(const [id,name] of regrasCarro.aplicaveis(c.tipo)){
    if(id==='manutencao'&&c.coberturaServico)continue
    const base=c[id+'Base']==='ciclo'?'A cada '+c[id+'Km']+' km':'Por km rodado'
    const rotulo=id==='manutencao'?c.manutencaoNome||'Reserva de manutenção · detalhar':
      c[id+'Perfil']?name+' · revisar referência agrupada':name
    incluir('uso',id,rotulo,base,custoEssencial(c,id,d.totalDistanceKm,calendarId))
  }
  return {fixo,variavel,combustivel:vezes(tarifa(c),valor(d.totalDistanceKm)),parcelasVeiculo}
}
