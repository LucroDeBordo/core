/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com>
 * github.com/LucroDeBordo/core · FT-034 · _RCF/evolucao.md
 */
import { describe, expect, it } from 'vitest'
import { defaults, activate, INITIAL_EVALUATION_CONTEXTS, label } from './catalogo'
import { newCalculationDocument, readCalculationFile, writeCalculationFile } from './arquivo'
import { writeCalculationFile as legacy } from '../calculation-file'

/** Documentos sem lançamentos isolam a validação da grade do motor de projeção. */
function sample(){
  const {inputs,...identity}=newCalculationDocument()
  const metadata={...identity,exportedAt:new Date().toISOString()}
  return {inputs,metadata,grid:defaults()}
}
describe('Grade do planejador',()=>{
  it('migra a v16, mantém identificadores e ativa 36 contextos',()=>{
    const {inputs,metadata}=sample()
    const result=legacy(inputs,metadata)
    if(result.status!=='ready') throw Error(result.reason)
    const parsed=readCalculationFile(result.text)
    if(parsed.status!=='preview')throw Error()
    expect(parsed.header.calculationId).toBe(metadata.calculationId)
    expect(parsed.inputs.grid.hours.map(h=>h.value)).toEqual([4,6,8,10])
    expect(parsed.inputs.grid.goals.map(g=>label(g.value))).toEqual(['15% · 0,15S','100% · 1S','200% · 2S'])
    activate(parsed.inputs.grid)
    expect(INITIAL_EVALUATION_CONTEXTS).toHaveLength(36)
  })
  it('preserva catálogo customizado e rejeita grade corrompida ou data futura',()=>{
    const {inputs,grid,metadata}=sample()
    grid.hours[0].value=4.5
    const result=writeCalculationFile({...inputs,grid},metadata)
    if(result.status!=='ready')throw Error(result.reason)
    expect(readCalculationFile(result.text)).toMatchObject({status:'preview',inputs:{grid}})
    for(const changes of [{hours:[]},{goals:[]},{hours:[{...grid.hours[0],value:3}]},
      {goals:[grid.goals[0],grid.goals[0]]},{salary:{amount:'1621.00',checked:'2999-01-02T12:00:00.000Z',month:'2999-01'}},
      {cycle:{km:'1',minutes:''}},{hours:[{id:'estranho',value:8}]}]){
      expect(readCalculationFile(JSON.stringify({...JSON.parse(result.text),grid:{...grid,...changes}})).status).toBe('unavailable')
    }
  })
})
