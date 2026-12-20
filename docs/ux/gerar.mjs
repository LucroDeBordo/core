/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com>
 * github.com/jcempro/uber · FT-022 · _RCF/cenarios.md · demonstração isolada
 */
import pacto from './adaptar-pacto.mjs'
import study from '../../scripts/catalogo.mjs'
import {build} from 'vite'
import {refinar} from './refinar.mjs'
import fs from 'node:fs'
import '../../scripts/identidade.mjs'
const [{output}]=await build({plugins:[study,pacto],configFile:false,publicDir:false,logLevel:'error',define:{'process.env.NODE_ENV':'"production"'},build:{write:false,target:'es2024',minify:true,lib:{entry:'docs/ux/oficina.tsx',name:'Motor',formats:['iife']},license:true}})
const head='/*! MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM · github.com/jcempro/uber · FT-022 · _RCF/cenarios.md · oficina.tsx · LICENCAS.md */\n'
const save=(name,contents)=>{
 const file='docs/ux/'+name
 if(fs.existsSync(file)&&!fs.lstatSync(file).isFile())throw Error(name)
 const data=contents.replaceAll('\r\n','\n').replace(/[ \t]+$/gm,'').trimEnd()+'\n'
 console.log(name,data.length)
 if(fs.existsSync(file)&&fs.readFileSync(file,'utf8').replaceAll('\r\n','\n')===data)return
 fs.writeFileSync(file+'.novo',data,{flag:'wx'});fs.renameSync(file+'.novo',file)
}
for(const o of output){
 if(o.type==='chunk')save('motor.js',head+o.code)
 else if(o.fileName.endsWith('.md'))save('LICENCAS.md',o.source.toString())
 else if(!o.fileName.includes('icon-licenses'))throw Error(o.fileName)
}
/** O estudo local usa a mesma interface e o mesmo motor, sem importar o provedor de identidade. */
const source=file=>fs.readFileSync('src/ui/'+file,'utf8').replaceAll('\r\n','\n')
for(const file of ['identidade.css','estudo.css','conta.css','oficina.css','estrada.svg','estrada-iris.svg'])save(file,source(file))
const sprite=fs.readFileSync('src/assets/simbolos.svg','utf8')
const html=fs.readFileSync('docs/ux/index.html','utf8')
save('index.html',html.replace(/  <svg xmlns=[^]*?  <\/svg>/,sprite.slice(sprite.indexOf('  <svg xmlns=')).trimEnd()))
const planner=source('planejador.js')
const markers=['const el =','let referencia;','const editor=','return {iniciarPlanejador,']
const at=markers.map(m=>planner.indexOf(m))
if(at.some((n,i)=>n<0||i&&n<=at[i-1]))throw Error('Confira os limites dos módulos da interface')
for(const [i,name] of ['interacoes','cenarios','editores'].entries()){
 let body=planner.slice(at[i],at[i+1]).replace(/\/\*\* MPL-2\.0[^]*?\*\/\s*$/,'')
 // FT-038 · pontos de integração exclusivos da demonstração local.
 if(name==='editores'){
   const integrar=(antes,depois)=>{
     if(body.split(antes).length!==2)throw Error('Revise a integração de premissas em '+antes)
     body=body.replace(antes,depois)
   }
   integrar('el("horas").selectedIndex=el("objetivo").selectedIndex=1;', 'el("horas").selectedIndex=Number(el("jornadaNova")?.value??1); el("objetivo").selectedIndex=1;')
   integrar('editor.close(); mudou();\n      if(novo)', 'editor.querySelector("form").aplicarLote?.(); editor.close(); mudou();\n      if(novo)')
   integrar('case "novo":return editarDados(true);','case "novo":return abrirPremissas(true);')
   integrar('case "dados":return editarDados();','case "premissas":case "dados":return abrirPremissas(false);')
   integrar('A eficiência inicial é 6,8 km/L, editável em Veículo.")',
     'Use a mesma referência do rendimento.")+campo("novoConsumo","Rendimento do etanol (km/L)","","Informe a média do veículo para calcular os litros.")')
   integrar('const preco=decimal("novoPreco",el("incluirEtanol").checked,true);',
     'const preco=decimal("novoPreco",el("incluirEtanol").checked,true), consumo=decimal("novoConsumo",el("incluirEtanol").checked,true);')
   integrar('dados().fuel.ethanol.price=preco;', 'dados().fuel.ethanol.price=preco; dados().fuel.ethanol.efficiency=consumo;')
 }
 body=refinar(name,body)
 save(name+'.js',head+'"use strict";\n'+body.replace('setTimeout(resolve,32)','setTimeout(resolve,480)').replace('Execução local · Etapas concluídas','Execução local · Ritmo de demonstração'))
}
