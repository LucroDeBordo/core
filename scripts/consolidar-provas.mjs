// MPL-2.0 · LucroDeBordo/core · FT-084/085 · _RCF/distribuicao.md
// node --max-old-space-size=4096 scripts/consolidar-provas.mjs <revisão> <run-id>
// Trabalha no cache local e não autoriza nem publica uma versão.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {mkdirSync,readFileSync,writeFileSync,realpathSync,readdirSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import path from 'node:path'
import paridade from './paridade.cjs'
const {alvos,conferir}=paridade
const [revisao,run]=process.argv.slice(2)
assert.match(revisao,/^[a-f0-9]{40}$/)
assert.match(run,/^[1-9]\d+$/)
const sha=b=>createHash('sha256').update(b).digest('hex')
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',windowsHide:true}).trim()
const base=f=>git('show',revisao+':'+f)
const suite=base('testes/suite.sha256')
const versao=JSON.parse(base('package.json')).version
assert.equal(versao,'0.1.15')
assert.equal(git('diff','--name-only',revisao,'--','src','testes','package.json','package-lock.json'),'')
const cache=path.resolve('.cache')
function seguro(p){
 const f=path.resolve(p)
 assert.ok(f===cache||f.startsWith(cache+path.sep))
 assert.equal(realpathSync.native(f),f)
 return f
}
const ler=(...p)=>readFileSync(seguro(path.join(cache,...p)))
function criar(...p){
 let d=seguro(cache)
 for(const nome of p){
  assert.match(nome,/^[\w.-]+$/)
  assert.ok(nome!=='.'&&nome!=='..')
  d=path.join(d,nome)
  if(!existsSync(d))mkdirSync(d)
  seguro(d)
 }
 return d
}
const destino=criar('candidata-015','verificada',revisao)
function guardar(dir,nome,bytes){
 assert.match(nome,/^[\w-]+\.[\w.]+$/)
 const f=path.join(seguro(dir),nome)
 if(existsSync(f))assert.equal(sha(readFileSync(seguro(f))),sha(bytes),nome)
 else writeFileSync(f,bytes,{flag:'wx'})
}
const remoto=path.join('recebidos',revisao)
const registro=JSON.parse(ler(remoto,'execucao.json'))
assert.equal(String(registro.databaseId),run)
assert.equal(registro.headSha,revisao)
assert.equal(registro.headBranch,'dev')
assert.equal(registro.conclusion,'success')
assert.equal(registro.url,'https://github.com/LucroDeBordo/core/actions/runs/'+run)
const corpus=ler(remoto,'casos-'+revisao,'corpus.json')
assert.equal(sha(corpus),suite)
function ordenar(x){
 if(Array.isArray(x))return x.map(ordenar)
 if(x&&typeof x==='object')return Object.fromEntries(Object.keys(x).sort().map(k=>[k,ordenar(x[k])]))
 return x
}
const respostas=JSON.parse(corpus).map(({esperado})=>sha(JSON.stringify(ordenar(esperado))))
assert.equal(respostas.length,30097)
const ids=respostas.map((_,i)=>i+1)
const contrato={versao,revisao,suite,ids,respostas:Object.fromEntries(ids.map(i=>[i,respostas[i-1]])),arquivos:{}}
const relatorio={abi:1,aliases:{AMD86:'x86',AMD64:'x64'},versao,revisao,suite,run:'https://github.com/LucroDeBordo/core/actions/runs/'+run,casos:ids.length,alvos:[]}
// llvm-tools-preview da mesma instalação local do Rust. Inspeção sem carregar binários remotos.
const executar=(cmd,...args)=>execFileSync(cmd,args,{encoding:'utf8',windowsHide:true}).trim()
const host=executar('rustc','-vV').match(/^host: (\S+)/m)[1]
const llvm=nome=>path.join(executar('rustc','--print','sysroot'),'lib','rustlib',host,'bin','llvm-'+nome+(process.platform==='win32'?'.exe':''))
const funcoes=['abi','documento','entrada','executar','liberar','saida'].map(f=>'ldb_'+f)
function analisar(f,arq,os){
 const leitura=executar(llvm('readobj'),'--needed-libs','--coff-exports','--dyn-symbols',f)
 const cpu=leitura.match(/^Arch: (\S+)/m)[1]
 assert.equal(cpu,{x86:'i386',x64:'x86_64',arm32:'arm',arm64:'aarch64'}[arq])
 const libs=leitura.match(/NeededLibraries \[([\s\S]*?)\]/)[1].trim().split(/\r?\n/).map(v=>v.trim())
 const permitidas={
  windows:/^(?:kernel32|vcruntime140|bcryptprimitives|ntdll|api-ms-win-(?:core|crt)-[a-z0-9-]+)\.dll$/i,
  android:/^lib(?:c|dl|m|log)\.so$/,
  linux:/^(?:ld-linux(?:-armhf|-aarch64|-x86-64)?|libc|libgcc_s|libm)\.so\.[0-9]+$/,
  macos:/^\/usr\/lib\/libSystem\.B\.dylib$/
 }
 if(os==='macos'){
  const id=executar(llvm('objdump'),'--macho','--dylib-id',f).split('\n').at(-1).trim()
  assert.equal(id,'@rpath/'+path.basename(f))
  assert.ok(libs.includes(id))
  libs.splice(libs.indexOf(id),1)
 }
 assert.ok(libs.length)
 for(const dep of libs)assert.match(dep,permitidas[os],f)
 const nomes=os==='macos'?executar(llvm('nm'),'-gU',f):leitura
 for(const fn of funcoes)assert.match(nomes,new RegExp((os==='macos'?' T _':'Name: ')+fn+'\\b'))
 return {cpu,libs}
}
const execucoes=[]
const ausentes=[]
const openssl=process.platform==='win32'?'C:/Program Files/Git/usr/bin/openssl.exe':'openssl'
for(const alvo of alvos){
 const web=alvo==='ts-es2024'||alvo==='wasm32-unknown-unknown'
 const android=alvo.includes('android')
 const windows=alvo.includes('windows')
 const mac=alvo.includes('apple')
 const ci=android||mac||alvo==='aarch64-pc-windows-msvc'
 const pasta=ci?path.join(remoto,'prova-'+(android?'android':alvo)+'-'+revisao):path.join('provas',revisao)
 const dir=path.join(cache,pasta)
 const arquivos=existsSync(dir)?readdirSync(seguro(dir)).filter(n=>n.startsWith(alvo+'-')&&n.endsWith('.json.gz')):[]
 if(!arquivos.length){ausentes.push(alvo);continue}
 assert.equal(arquivos.length,1,alvo+' duplicado')
 const b=ler(pasta,arquivos[0])
 assert.equal(arquivos[0],alvo+'-'+sha(b)+'.json.gz')
 const e=JSON.parse(gunzipSync(b,{maxOutputLength:16*1024*1024}))
 assert.equal(e.alvo,alvo)
 assert.equal(e.revisao,revisao)
 assert.equal(e.abi,1)
 assert.equal(e.suite,suite)
 assert.equal(e.casos.length,ids.length)
 e.casos.forEach(({id,estado,esperado,obtido},i)=>{
  assert.equal(id,i+1)
  assert.equal(estado,'aprovado')
  assert.equal(esperado,respostas[i])
  assert.equal(obtido,esperado)
 })
 const arq={i686:'x86',x86_64:'x64',armv7:'arm32',aarch64:'arm64'}[alvo.split('-')[0]]
 const os=android?'android':windows?'windows':mac?'macos':'linux'
 const ext=windows?'dll':mac?'dylib':'so'
 const nomes=web?(alvo==='ts-es2024'?['es2024-web.mjs']:['wasm-es2024-web.mjs','wasm32-web.wasm']):[arq+'-'+os+'.'+ext]
 contrato.arquivos[alvo]=nomes.map(n=>'lucrodebordo-core-'+n)
 assert.equal(e.artefatos.length,nomes.length)
 const local=criar('candidata-015','verificada',revisao,alvo)
 for(const [i,a] of e.artefatos.entries()){
  const nome=contrato.arquivos[alvo][i]
  assert.match(a.sha256,/^[a-f0-9]{64}$/)
  assert.equal(a.nome,windows?'lucrodebordo_core.dll':mac||android?'liblucrodebordo_core.'+ext:nome)
  const bytes=ci?execFileSync(openssl,['cms','-decrypt','-binary','-inform','DER','-inkey',
   seguro(path.join(cache,'candidata-015','privada.pem'))],{windowsHide:true,maxBuffer:32*1024*1024,input:ler(pasta,alvo+'-'+a.sha256+'.cms')}):
   web?ler('core-web',nome):ler('core-native',alvo,nome)
  assert.equal(a.bytes,bytes.length)
  assert.equal(a.sha256,sha(bytes),nome)
  if(ext==='dll'&&!web)assert.equal(bytes.toString('ascii',0,2),'MZ')
  if(!web&&!mac&&!windows)assert.equal(bytes.readUInt32BE(),0x7f454c46)
  if(nome.endsWith('.wasm')){
   const modulo=new WebAssembly.Module(bytes)
   assert.deepEqual(WebAssembly.Module.imports(modulo),[])
   const lista=WebAssembly.Module.exports(modulo)
   for(const fn of funcoes)assert.ok(lista.some(e=>e.name===fn&&e.kind==='function'))
  }
  guardar(local,nome,bytes)
  if(!web)e.inspecao=analisar(path.join(local,nome),arq,os)
  a.nome=nome
 }
 const {casos,...meta}=e
 relatorio.alvos.push({...meta,prova:sha(b)})
 // A execução isolada usa exclusivamente a biblioteca indicada. A ponte foi testada sem importações WASM.
 execucoes.push({...e,delegacao:false})
 console.log(alvo,e.casos.length,'e bytes conferidos')
}
if(ausentes.length){
 const parcial=JSON.stringify({...relatorio,ausentes},null,2)+'\n'
 guardar(destino,'parcial-'+sha(parcial)+'.json',parcial)
 throw Error('Faltam provas de '+ausentes.join(', '))
}
const prova={versao,revisao,suite,execucoes}
conferir(prova,contrato,(alvo,nome)=>readFileSync(seguro(path.join(destino,alvo,nome))))
const json=x=>JSON.stringify(x)+'\n'
const dados=json(prova)
contrato.prova=sha(dados)
guardar(destino,'suite.json',corpus)
guardar(destino,'paridade.json',dados)
guardar(destino,'contrato.json',json(contrato))
relatorio.contrato=sha(json(contrato))
relatorio.prova=contrato.prova
guardar(destino,'matriz.json',JSON.stringify(relatorio,null,2)+'\n')
console.log(execucoes.length*ids.length,'verificações. Contrato candidato',relatorio.contrato)
