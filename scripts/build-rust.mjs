/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com> · github.com/LucroDeBordo/core · FT-084 · _RCF/distribuicao.md
 * Uso: node scripts/build-rust.mjs [--matrix]. Exige Rust com wasm32-unknown-unknown.
 * Compila o mesmo crate para o host e a Web. A matriz exige os alvos registrados abaixo.
 * O manifesto local é diagnóstico da compilação e não publica nem altera versões.
 */
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync, existsSync, realpathSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join, resolve, delimiter } from 'node:path'

const raiz=fileURLToPath(new URL('../',import.meta.url))
const argumentos=process.argv.slice(2)
if(argumentos.length>1||argumentos.some(a=>a!=='--matrix'))throw Error('Uso: node scripts/build-rust.mjs [--matrix]')
const matriz=argumentos.includes('--matrix')
const cache=resolve(raiz,'.cache')
const alvo=join(cache,'core-rust')
const web=join(cache,'core-web')
const nativo=join(cache,'core-native')
const fonte='src/core/rust/Cargo.toml'
const env={...process.env,CARGO_TARGET_DIR:alvo,PYTHONUTF8:'1'}
const executar=(cmd,args,ler=false)=>execFileSync(cmd,args,{
  cwd:raiz,env,windowsHide:true,encoding:'utf8',stdio:ler?'pipe':'inherit',timeout:600000
})
const versao=executar('rustc',['--version','--verbose'],true)
const host=versao.match(/^host: (.+)$/m)?.[1].trim()
const base=['--locked','--manifest-path',fonte]
const release=[...base,'--release','--lib']

// A instalação mínima GNU inclui o linker, mesmo quando ele não está no PATH global.
if(host==='x86_64-pc-windows-gnu'&&!env.CARGO_TARGET_X86_64_PC_WINDOWS_GNU_LINKER){
  const bin=join(executar('rustc',['--print','sysroot'],true).trim(),'lib','rustlib',host,'bin','self-contained')
  const linker='x86_64-w64-mingw32-gcc.exe'
  if(existsSync(join(bin,linker))){
    env.PATH=bin+delimiter+process.env.PATH
    env.CARGO_TARGET_X86_64_PC_WINDOWS_GNU_LINKER=linker
  }
}
const plataformas={
  windows:['i686-pc-windows-msvc','x86_64-pc-windows-msvc','aarch64-pc-windows-msvc'],
  linux:['armv7-unknown-linux-gnueabihf','aarch64-unknown-linux-gnu','i686-unknown-linux-gnu','x86_64-unknown-linux-gnu'],
  macos:['x86_64-apple-darwin','aarch64-apple-darwin'],
  android:['armv7-linux-androideabi','aarch64-linux-android','i686-linux-android','x86_64-linux-android']
}
const arquiteturas={armv7:'arm32',aarch64:'arm64',i686:'x86',x86_64:'x64'}
const sistemas={win32:'windows',darwin:'macos',linux:'linux'}
const arquitetura=t=>arquiteturas[t.split('-')[0]]
const so=sistemas[process.platform]
if(!so||!arquitetura(host))throw Error('Host sem mapeamento de artefato.')
const entradas=[]
const simbolos=['ldb_abi','ldb_documento','ldb_entrada','ldb_executar','ldb_saida','ldb_liberar']
for(const p of [cache,alvo,web,nativo]){
  mkdirSync(p,{recursive:true})
  if(realpathSync.native(p)!==p)throw Error('Diretório de saída indireto: '+p)
}
/** Escreve somente arquivos de saída conhecidos após conferir o formato e a API. */
function guardar(origem,destino,nome,target,arquivo=false){
  const dados=readFileSync(origem)
  if(!dados.length||arquivo&&dados.subarray(0,8).toString()!=='!<arch>\n')throw Error('Arquivo inválido: '+origem)
  if(nome.endsWith('.wasm')) {
    const exports=WebAssembly.Module.exports(new WebAssembly.Module(dados))
    if(!simbolos.every(n=>exports.some(e=>e.name===n&&e.kind==='function')))throw Error('WASM sem ABI')
  } else if(!nome.endsWith('.h')&&!simbolos.every(n=>dados.includes(n)))throw Error('Símbolo ausente: '+nome)
  const path=join(destino,nome)
  if(existsSync(path)&&realpathSync.native(path)!==path)throw Error('Destino indireto.')
  writeFileSync(path,dados)
  entradas.push({nome,target,bytes:dados.length,sha256:createHash('sha256').update(dados).digest('hex')})
}

executar('cargo',['test',...base])
executar('cargo',['rustc',...release,'--crate-type','cdylib','--target','wasm32-unknown-unknown'])
executar('cargo',['rustc',...release,'--crate-type','cdylib'])
const lib=so==='windows'?'lucrodebordo_core.dll':so==='macos'?'liblucrodebordo_core.dylib':'liblucrodebordo_core.so'
guardar(join(alvo,'wasm32-unknown-unknown','release','lucrodebordo_core.wasm'),web,'lucrodebordo-core-wasm32-web.wasm','wasm32-unknown-unknown')
const local='lucrodebordo-core-'+arquitetura(host)+'-'+so+'.'+lib.split('.').at(-1)
guardar(join(alvo,'release',lib),nativo,local,host)
guardar(join(raiz,'src/core/rust/lucrodebordo.h'),nativo,'lucrodebordo.h','C ABI 1')
if(matriz){
  const targets=Object.values(plataformas).flat()
  executar('cargo',['build',...release,...targets.flatMap(t=>['--target',t])])
  for(const [sistema,lista] of Object.entries(plataformas)){
    const win=sistema==='windows'
    for(const t of lista){
      const nome='lucrodebordo-core-'+arquitetura(t)+'-'+sistema+(win?'.lib':'.a')
      guardar(join(alvo,t,'release',win?'lucrodebordo_core.lib':'liblucrodebordo_core.a'),nativo,nome,t,true)
    }
  }
}
executar(process.execPath,['scripts/test-core.mjs','--native',join(nativo,local)])
for(const [nome,target] of [['lucrodebordo-core-es2024-web.mjs','es2024'],['lucrodebordo-core-wasm-es2024-web.mjs','es2024-wasm']]){
 const js=readFileSync(join(web,nome))
 entradas.push({nome,target,bytes:js.length,sha256:createHash('sha256').update(js).digest('hex')})
}
const manifesto={abi:1,host,compilador:versao.trim(),matriz,aliases:{AMD86:'x86',AMD64:'x64'},entradas}
writeFileSync(join(nativo,matriz?'matrix.json':'host.json'),JSON.stringify(manifesto,null,2)+'\n')
console.log(entradas.length,'arquivos verificados. Testes executados no host e em WASM.')
