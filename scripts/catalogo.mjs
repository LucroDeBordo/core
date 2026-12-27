/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com>
 * github.com/LucroDeBordo/core · FT-034 · _RCF/evolucao.md
 */
import {normalizePath} from 'vite'
import {resolve} from 'node:path'
/** Adaptar os consumidores do catálogo sem alterar tabelas de migração v16. */
export default {
  name:'catalogo-por-documento',
  enforce:'pre',
  resolveId(id,from=''){
    const file=from.replaceAll('\\','/')
    const local=name=>normalizePath(resolve('src/ui',name+'.ts'))
    if(file.endsWith('/src/calculation-validation.ts')&&id==='./domain/initial-scenarios')return local('permitidos')
    if(!file.includes('/src/components/'))return
    if(file.endsWith('/offer-context.ts'))return
    if(['../domain/defaults','../domain/initial-scenarios','./offer-context'].includes(id))return local('catalogo')
    if(id==='../calculation-file')return local('arquivo')
  }
}
