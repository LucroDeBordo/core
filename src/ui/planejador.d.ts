/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com>
 * github.com/LucroDeBordo/core · FT-034 · _RCF/evolucao.md
 */
import type * as engine from './oficina'
export function montar(motor:typeof engine):{iniciarPlanejador:()=>void;avisar:(texto:string)=>void;mensagem:(titulo:string,corpo:string,rotulo:string,confirmar:()=>void)=>void}
