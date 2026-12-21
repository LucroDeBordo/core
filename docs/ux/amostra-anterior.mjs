/** MPL-2.0 · FT-079 · Regressão de arquivos anteriores sem alterar os totais de referência. */
export function amostraAnterior(M){
  const doc=M.amostra()
  M.cenarios.forEach((c,p)=>{
    doc.inputs.usageExpensesByScenario[c.id]=[{id:M.newPlannerId(),name:'Reserva de manutenção',unit:'km',
      valuesByUnit:{km:{rate:'0,30',quantity:['1400','1620','1750'][p]}},enabled:true,archived:false}]
  })
  for(const d of Object.values(doc.inputs.projectionsByContext))delete d.excludedGroups.usage
  return doc
}
