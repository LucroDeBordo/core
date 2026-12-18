/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com>
 * github.com/jcempro/uber · FT-022 · _RCF/cenarios.md · demonstração isolada
 */
import {hIds,gIds} from './catalogo'
import {INITIAL_SCENARIOS} from '../../src/domain/initial-scenarios'
export {INITIAL_SCENARIOS}
/** Universo do validador do estudo. O arquivo ainda precisa pertencer ao subconjunto configurado. */
export const INITIAL_EVALUATION_CONTEXTS=INITIAL_SCENARIOS.flatMap(p=>hIds.flatMap(h=>gIds.map(g=>({id:JSON.stringify([p.id,h,g])}))))
