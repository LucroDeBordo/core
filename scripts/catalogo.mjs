/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com>
 * github.com/LucroDeBordo/core · FT-034 · _RCF/evolucao.md
 */
import {readFileSync} from 'node:fs'
import {normalizePath} from 'vite'
import {resolve} from 'node:path'
/** Adaptar os consumidores do catálogo sem alterar tabelas de migração v16. */
export default {
  name:'catalogo-por-documento',
  enforce:'pre',
  /** Incorporar somente os símbolos registrados. Os ícones permanecem locais no HTML final. */
  transformIndexHtml(html){
    const symbols=readFileSync(new URL('../src/assets/simbolos.svg',import.meta.url),'utf8')
    return html.replace('  <!-- simbolos-lucro-de-bordo -->',symbols.trimEnd())
  },
  resolveId(id,from=''){
    const file=from.replaceAll('\\','/')
    const local=name=>normalizePath(resolve('src/ui',name+'.ts'))
    if(file.endsWith('/src/calculation-validation.ts')&&id==='./domain/initial-scenarios')return local('permitidos')
    if(!file.includes('/src/components/')&&!file.endsWith('/src/calculation-storage.ts'))return
    if(file.endsWith('/offer-context.ts'))return
    if(['../domain/defaults','../domain/initial-scenarios','./offer-context'].includes(id))return local('catalogo')
    if(id==='../domain/management')return local('referencia')
    if(['../calculation-file','./calculation-file'].includes(id))return local('arquivo')
  }
}
