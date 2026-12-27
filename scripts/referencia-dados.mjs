// MPL-2.0 · LucroDeBordo/core · FT-084 · _RCF/distribuicao.md
// Exclusivo dos testes. Projeta chamadas do TS histórico no protocolo explícito da ABI.
export function referencia(js,grupo,nome,args) {
 const api=js.modulos[grupo][nome], D=js.modulos.core_limites.decimalRelatorio()
 const [x,y,z,w]=args
 const decimal=v=>v===null?null:new D(v)
 switch(nome){
 case 'regrasCarro':{
   if(x==='catalogo')return JSON.parse(JSON.stringify(api))
   const valor=x==='custosSP.calcular'?api.custosSP.calcular(y):api[x](...args.slice(1))
   return valor===undefined?{presente:false}:{presente:true,valor}
 }
 case 'fileDateFields':return api[x]['~run']({value:y},{}).issues===undefined
 case 'offerPolicyFor':{
   let policies=y
   const {policy,editPolicy}=api(x,[policies,fn=>{policies=fn(policies)}])
   if(args.length===3)editPolicy(()=>z)
   return {policy,policies}
 }
 case 'subtotal':{
   const map=x===null?undefined:new Map(x)
   let usado=false
   const valor=api(map,y,()=>{usado=true;return z})
   return {valor,usado,lote:map?[...map]:null}
 }
 case 'aplicarPacto':return api(x,y??undefined,z,js.modulos.domain_planning_arithmetic.planningArithmetic(w).arithmetic)
 case 'planningArithmetic':return api(x)[y](...args.slice(2))
 case 'decimalRelatorio':{const C=api();return {precision:C.precision,valor:new C(x).toString()}}
 case 'thresholds':{
   const r=api(...args.slice(0,6).map(decimal))
   return r&&{km:r.km,hour:r.hour,ride:r.ride,cycle:r.cycle(...args.slice(6).map(decimal))}
 }
 case 'irpf':return api(decimal(x),decimal(y))
 case 'money':return api(decimal(x))
 default:return api(...args)
 }
}
export function executarDados(js,{grupo,operacao,entrada},historico){
 try{
  const valores=structuredClone(entrada)
  const dados=historico?referencia(js,grupo,operacao,valores):js.modulos[grupo][operacao](...valores)
  return {dados:JSON.parse(JSON.stringify(dados))}
 }catch(e){return {erro:e.message}}
}
