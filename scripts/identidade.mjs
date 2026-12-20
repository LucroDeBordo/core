/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com>
 * github.com/LucroDeBordo/core · FT-034 · _RCF/evolucao.md
 */
import fs from 'node:fs'
import {compile} from 'sass'
const head='/*! MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM · github.com/LucroDeBordo/core · FT-022 · _RCF/cenarios.md · oficina.tsx · LICENCAS.md */\n'
const save=(name,contents)=>{
 const file='src/ui/'+name
 if(fs.existsSync(file)&&!fs.lstatSync(file).isFile())throw Error(name)
 const data=contents.replaceAll('\r\n','\n').replace(/[ \t]+$/gm,'').trimEnd()+'\n'
 console.log(name,data.length)
 if(fs.existsSync(file)&&fs.readFileSync(file,'utf8').replaceAll('\r\n','\n')===data)return
 fs.writeFileSync(file+'.novo',data,{flag:'wx'});fs.renameSync(file+'.novo',file)
}
/** Faz a ponte dos estilos legados com papéis do estudo, em ambas as interfaces.
 * Um literal novo no Sass exige revisão explícita em vez de escapar da paleta. */
function adaptFinance(css) {
  const roles={
    ink:['#153e35','#10271f','#23403e'],main:['#066453','#057360','#056653'],
    control:['#98b6ae','#8da9a0'],sub:['#455e59'],mint:['#eef7f3','#f2faf7'],
    line:['#c9dfd9','#cadcd6','#ccded8','#a5bcb6','#cee1da','#bfd8cd','#689688'],
    notice:['#ffedc7'],'notice-ink':['#763a08'],focus:['#1684b1'],paper:['white','#fff'],
    depth:['rgba(0, 28, 40, 0.2509803922)'],scrim:['rgba(6, 46, 43, 0.7019607843)']
  }
  const lookup=new Map(Object.entries(roles).flatMap(([key,values])=>values.map(v=>[v,key])))
  return css.replace(/^  --ink: *#14392f;\n/m,'').replaceAll('color: white;', 'color: var(--on-main);')
    .replace(/#[\da-f]{3,8}\b|\bwhite\b(?!-space)|rgba?\([^)]+\)/gi, value=>{
      if(!lookup.has(value))throw Error('Cor sem papel no estudo: '+value)
      return 'var(--'+lookup.get(value)+')'
    })
}
/** A imagem de fundo não herda variáveis da página. Incorporar as mesmas definições em cada SVG. */
const palette=fs.readFileSync('src/ui/identidade.css','utf8').split('/* Interfaces e gráficos.')[0]
if(!palette.includes('--hero:')||palette.includes('--paper:'))throw Error('Confira a separação da cena em identidade.css')
const road=fs.readFileSync('src/ui/estrada.base.svg','utf8')
// Detecta regressões na fonte humana e referências ausentes antes de gerar as variantes.
const ui=fs.readFileSync('src/ui/conta.css','utf8')+fs.readFileSync('src/ui/estudo.css','utf8')+fs.readFileSync('src/ui/oficina.scss','utf8')
const definitions=fs.readFileSync('src/ui/identidade.css','utf8')
for(const ref of (ui+road).matchAll(/var\((--[\w-]+)\)/g)){
  if(!definitions.includes(ref[1]+':'))throw Error('Papel ausente em identidade.css: '+ref[1])
}
if(/#[\da-f]{3,8}\b|\bwhite\b(?!-space)|(?:rgb|hsl|oklch)a?\(/i.test(ui+road))
  throw Error('Cor fora de identidade.css')
for(const variant of ['','iris']){
  const artwork=road.replace('<svg ', '<svg data-paleta="'+variant+'" ')
    .replace('<!-- PALETA -->','<style><![CDATA['+palette+']]></style>')
  save(variant?'estrada-iris.svg':'estrada.svg',artwork)
}
save('oficina.css',head+adaptFinance(compile('src/ui/oficina.scss',{charset:false}).css))
