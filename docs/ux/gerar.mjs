/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com>
 * github.com/jcempro/uber · FT-022 · _RCF/cenarios.md · demonstração isolada
 */
import {normalizePath} from 'vite'
import {resolve} from 'node:path'
/** Somente o pacote estático da demonstração recebe as listas e o cache do estudo. */
const study={
  name:'estudo-de-interface',
  enforce:'pre',
  resolveId(id,from=''){
    const file=from.replaceAll('\\','/')
    const local=name=>normalizePath(resolve('docs/ux',name+'.ts'))
    if(file.endsWith('/src/calculation-validation.ts')&&id==='./domain/initial-scenarios')return local('permitidos')
    if(!file.includes('/src/components/')&&!file.endsWith('/src/calculation-storage.ts'))return
    if(file.endsWith('/offer-context.ts'))return
    if(['../domain/defaults','../domain/initial-scenarios','./offer-context'].includes(id))return local('catalogo')
    if(id==='../domain/management')return local('referencia')
    if(['../calculation-file','./calculation-file'].includes(id))return local('arquivo')
  }
}
import {build} from 'vite'
import fs from 'node:fs'
import {compile} from 'sass'
const [{output}]=await build({plugins:[study],configFile:false,publicDir:false,logLevel:'error',define:{'process.env.NODE_ENV':'"production"'},build:{write:false,target:'es2024',minify:true,lib:{entry:'docs/ux/oficina.tsx',name:'Motor',formats:['iife']},license:true}})
const head='/*! MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM · github.com/jcempro/uber · FT-022 · _RCF/cenarios.md · oficina.tsx · LICENCAS.md */\n'
const save=(name,contents)=>{
 const file='docs/ux/'+name
 if(fs.existsSync(file)&&(fs.lstatSync(file).isSymbolicLink()||fs.statSync(file).nlink>1))throw Error(name)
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
save('oficina.css',head+compile('docs/ux/oficina.scss',{charset:false}).css)
