/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com>
 * github.com/LucroDeBordo/core · FT-084 · _RCF/distribuicao.md
 */
import mensagens from './mensagens.json'

/** Localização explícita, sem alterar os retornos históricos ou os campos numéricos. */
export function diagnostico(mensagem:string, idioma='pt-BR'){
  if(typeof mensagem!=='string')throw Error('Mensagem inválida.')
  for(const [codigo,[pt,en]] of Object.entries(mensagens)){
    const chave=pt.includes('{campo}')?'campo':'n'
    const marcador='{'+chave+'}'
    const [inicio,fim]=pt.split(marcador)
    const valor=fim===undefined?'':mensagem.slice(inicio.length,mensagem.length-fim.length)
    if(fim===undefined?mensagem!==pt:!valor||mensagem!==inicio+valor+fim||chave==='n'&&!/^\d+$/.test(valor))continue
    const ingles=typeof idioma==='string'&&/^en(?:-|$)/i.test(idioma)
    return {codigo,idioma:ingles?'en':'pt-BR',mensagem:ingles?en.replace(marcador,()=>valor):mensagem,parametros:valor?{[chave]:valor}:{}}
  }
  return {codigo:'original',idioma:'pt-BR',mensagem,parametros:{}}
}
