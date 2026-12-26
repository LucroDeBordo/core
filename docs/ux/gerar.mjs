/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com>
 * github.com/LucroDeBordo/core · FT-022 · _RCF/cenarios.md · demonstração isolada
 */
import study from '../../scripts/catalogo.mjs'
import {build} from 'vite'
import fs from 'node:fs'
import '../../scripts/identidade.mjs'
// A extensão fica restrita à demonstração e não modifica o formato aceito pelo site.
const previa={
  name:'cobertura-no-estudo',enforce:'pre',
  transform(source,id){
    if(!id.replaceAll('\\','/').endsWith('/src/ui/veiculo.ts'))return
    const pontos=[
      ['if(c.manutencaoNome!==undefined){', "const semServico=['incluso','nenhum'].includes(c.coberturaServico)\n  if(semServico)v.coberturaServico=c.coberturaServico\n  if(!semServico&&c.manutencaoNome!==undefined){"],
      ['for(const [id] of aplicaveis(c.tipo)){', "if(id==='manutencao'&&semServico)continue"],
      ['for(const [id,name] of regrasCarro.aplicaveis(c.tipo)){', "if(id==='manutencao'&&c.coberturaServico)continue"]
    ]
    for(const [i,[ponto,regra]] of pontos.entries()){
      if(source.split(ponto).length!==2)throw Error('Revisar cobertura · '+ponto)
      source=source.replace(ponto,i?ponto+'\n    '+regra:regra)
    }
    return source
  }
}
const [{output}]=await build({plugins:[previa,study],configFile:false,publicDir:false,logLevel:'error',define:{'process.env.NODE_ENV':'"production"'},build:{write:false,target:'es2024',minify:true,lib:{entry:'docs/ux/oficina.tsx',name:'Motor',formats:['iife']},license:true}})
const head='/*! MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM · github.com/LucroDeBordo/core · FT-022 · _RCF/cenarios.md · oficina.tsx · LICENCAS.md */\n'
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
for(const file of ['identidade.css','estudo.css','conta.css','oficina.css','premissas.css','revisao.css','estrada.svg','estrada-iris.svg'])save(file,source(file))
const sprite=fs.readFileSync('src/assets/simbolos.svg','utf8')
const html=fs.readFileSync('docs/ux/index.html','utf8')
save('index.html',html.replace(/  <svg xmlns=[^]*?  <\/svg>/,sprite.slice(sprite.indexOf('  <svg xmlns=')).trimEnd()))
const planner=source('planejador.js')
// Uma fonte para o produto e para os scripts clássicos da prévia local.
const nomes=["interacoes","cenarios","editores","jornadas","premissas","pacto","semana","orientacao"]
const markers=[...nomes.map(n=>'/* módulo: '+n+' */'),'return {iniciarPlanejador,']
const at=markers.map(m=>planner.indexOf(m))
if(at.some((n,i)=>n<0||i&&n<=at[i-1]))throw Error('Confira os limites dos módulos da interface')
for(const [i,name] of nomes.entries()){
 // FT-082 mantém o assistente experimental isolado até a aprovação da prévia.
 if(name==='premissas')continue
 const body=planner.slice(at[i]+markers[i].length+1,at[i+1])
   .replace('${icone("Check")}${botao}','${icone(botao.startsWith("Avançar")?"ChevronRight":"Check")}${botao}')
   .replace('novo?"Veículo":"Aplicar"','novo?"Avançar para veículo":"Aplicar"')
   .replace('},"Revisar");','},"Avançar para revisão");')
 save(name+'.js',head+'"use strict";\n'+body)
}
