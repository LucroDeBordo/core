/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com>
 * github.com/jcempro/uber · FT-022 · _RCF/cenarios.md · demonstração isolada
 */
import {minimum as consultar,currentMonth,sources,type Reference} from '../../src/domain/management'
export * from '../../src/domain/management'
const key='estudo-ft022:sgs-1619'
let memory:Reference|undefined, pending:Promise<Reference>|undefined

/** Cache renovável. Datas futuras ou de outra competência não são evidência atual. */
function valid(r:Reference|undefined,now:Date){
  if(!r||typeof r.checked!=='string'||typeof r.amount!=='string'||r.month!==currentMonth(now))return false
  const t=Date.parse(r.checked), age=now.getTime()-t
  return /^[1-9]\d{0,7}(\.\d{1,2})?$/.test(r.amount)&&age>=0&&age<30*86400000&&
    new Date(t).toISOString()===r.checked&&currentMonth(new Date(t))===r.month
}
/** A página e os conversores compartilham uma consulta, inclusive sem acesso ao armazenamento. */
export async function minimum(){
  const now=new Date()
  if(memory&&valid(memory,now))return memory
  try{
    const cache=JSON.parse(localStorage.getItem(key)||'null')
    if(cache?.source===sources.bcb&&valid(cache,now)){
      memory={amount:cache.amount,month:cache.month,checked:cache.checked}
      return memory
    }
  }catch{/* Armazenamento bloqueado ou conteúdo inválido. */}
  return pending??=consultar(now).then(ref=>{
    if(!valid(ref,new Date()))throw Error('Referência expirada')
    memory=ref
    try{localStorage.setItem(key,JSON.stringify({...ref,source:sources.bcb}))}catch{/* Só nesta página. */}
    return ref
  }).finally(()=>{pending=undefined})
}
