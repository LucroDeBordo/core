/** MPL-2.0 · FT-047 · _RCF/jornadas.md */
import {Decimal} from 'decimal.js'
const D=Decimal.clone({precision:64,rounding:Decimal.ROUND_HALF_UP})
// Armazenamento ISO. A ordem de exibição começa no domingo.
export const ordemSemana=Object.freeze([7,1,2,3,4,5,6])
export {DEFAULT_WORKDAYS as diasPadrao} from '../domain/defaults'
type Escala={month:string,days:number[],loss:number}
type Base={count:number,km:string,revenue:string}
export type Semana=Escala&{basis:Base}
const br=(v:Decimal)=>v.toDecimalPlaces(6).toFixed().replace('.',',')
const quantidade=(n:unknown,max:number)=>typeof n==='number'&&Number.isInteger(n)&&n>0&&n<=max
const dinheiro=(v:unknown)=>typeof v==='string'&&/^\d{1,32}(,\d{1,6})?$/.test(v)
export function contarSemana({month,days,loss}:Escala){
  if(typeof month!=='string'||!/^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(month))throw Error('Escolha o mês de trabalho.')
  if(!Array.isArray(days)||days.length<1||days.length>7||days.some((d,i)=>!quantidade(d,7)||(i&&days[i-1]>=d)))
    throw Error('Marque pelo menos um dia da semana.')
  const [ano,mes]=month.split('-').map(Number)
  const limite=new Date(Date.UTC(ano,mes,0)).getUTCDate()
  const inicio=new Date(Date.UTC(ano,mes-1,1)).getUTCDay()
  let previstos=0
  for(let i=0;i<limite;i++)if(days.includes((inicio+i)%7||7))previstos++
  if(!Number.isInteger(loss)||loss<0||loss>previstos)throw Error('Informe de 0 a '+previstos+' folgas extras.')
  return {previstos,efetivos:previstos-loss,limite}
}

/** A base permanece estável nas edições. Não reescalar o último valor já arredondado. */
export function escalarSemana(week:Semana){
  const {efetivos}=contarSemana(week)
  if(!efetivos)throw Error('Nenhum dia de trabalho no mês. Revise as folgas para projetar a produção.')
  const b=week.basis
  if(!b||!quantidade(b.count,31)||!dinheiro(b.km)||!dinheiro(b.revenue))throw Error('Confira os dias e os totais de origem.')
  const escalar=(s:string)=>br(new D(s.replace(',','.')).times(efetivos).div(b.count))
  return {totalDistanceKm:escalar(b.km),revenue:escalar(b.revenue)}
}
export function semanaValida(w:Semana,d:{totalDistanceKm:string,revenue:string}){
  try{
    if(Object.keys(w).length!==4||Object.keys(w.basis).length!==3||!dinheiro(d.totalDistanceKm)||!dinheiro(d.revenue))return false
    const t=escalarSemana(w)
    return (['totalDistanceKm','revenue'] as const).every(k=>new D(t[k].replace(',','.')).eq(d[k].replace(',','.')))
  }catch{return false}
}
