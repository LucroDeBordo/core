/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com> · github.com/LucroDeBordo/core · FT-084 · _RCF/distribuicao.md
 * Uso: node scripts/verify-core.mjs [--executados [--emulados]]. Verifica construções locais, sem acionar release.
 */
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync, readdirSync, realpathSync } from 'node:fs'
import { resolve, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'

const raiz=fileURLToPath(new URL('../',import.meta.url))
const web=resolve(raiz,'.cache/core-web')
const nativo=resolve(raiz,'.cache/core-native')
const extras=process.argv[2]==='--executados'
const emulados=extras&&process.argv[3]==='--emulados'
assert.ok(process.argv.length===(emulados?4:extras?3:2),'Uso: node scripts/verify-core.mjs [--executados [--emulados]]')
const ler=p=>JSON.parse(readFileSync(p,'utf8'))
const sha=d=>createHash('sha256').update(d).digest('hex')
const executar=(cmd,args)=>execFileSync(cmd,args,{cwd:raiz,encoding:'utf8',windowsHide:true})
const matriz=ler(join(nativo,'matrix.json'))
assert.equal(matriz.abi,1)
assert.equal(matriz.matriz,true)
assert.equal(matriz.entradas.length,18)
assert.equal(new Set(matriz.entradas.map(e=>e.nome)).size,18)
assert.equal(matriz.compilador,executar('rustc',['--version','--verbose']).trim())
const adicionais=extras?ler(join(nativo,'executados.json')):[]
if(extras)assert.deepEqual(adicionais.map(a=>a.target).sort(),['i686-pc-windows-msvc','x86_64-pc-windows-msvc','x86_64-unknown-linux-gnu'].sort())
assert.ok(matriz.entradas.some(i=>i.nome==='lucrodebordo-core-wasm-es2024-web.mjs'&&i.target==='es2024-wasm'))
if(emulados){
  const linux=ler(join(nativo,'emulados.json'))
  assert.deepEqual(linux.map(i=>i.target).sort(),['aarch64-unknown-linux-gnu','armv7-unknown-linux-gnueabihf','i686-unknown-linux-gnu'])
  for(const lib of linux){
    assert.equal(lib.abi,1)
    assert.equal(lib.ambiente,'QEMU user, WSL Ubuntu')
    assert.ok(matriz.entradas.some(a=>a.target===lib.target&&a.nome.replace(/\.a$/,'.so')===lib.nome&&a.sha256===lib.origem))
    adicionais.push(lib)
  }
}
for(const [dir,lista] of [[nativo,matriz.entradas],[null,adicionais]]){
  for(const item of lista){
    assert.match(item.nome,/^[a-z0-9.-]+$/)
    assert.match(item.target,/^[a-z0-9_ -]+$/i)
    const base=dir===null?join(nativo,item.target):/\.(wasm|mjs)$/.test(item.nome)?web:dir
    const bytes=readFileSync(join(base,item.nome))
    assert.equal(bytes.length,item.bytes,item.nome)
    assert.equal(sha(bytes),item.sha256,item.nome)
  }
}

// Conservar os avisos inclusive das dependências opcionais registradas na trava.
const cargo=JSON.parse(executar('cargo',['metadata','--locked','--offline','--format-version','1','--manifest-path','src/core/rust/Cargo.toml']))
const licencas=['# Lucro de Bordo · MPL-2.0 · https://mozilla.org/MPL/2.0/','https://github.com/LucroDeBordo/core',readFileSync(join(web,'.vite/license.md'),'utf8')]
for(const pacote of cargo.packages.filter(p=>p.source)){
  const pasta=dirname(pacote.manifest_path)
  const arquivos=readdirSync(pasta).filter(n=>n.startsWith('LICENSE')).sort()
  assert.ok(arquivos.length,pacote.name)
  licencas.push('## '+pacote.name+' '+pacote.version+' ('+pacote.license+')')
  for(const arquivo of arquivos)licencas.push(readFileSync(join(pasta,arquivo),'utf8'))
}
const rust=join(executar('rustc',['--print','sysroot']).trim(),'share','doc','rust','licenses')
const avisos=readdirSync(rust).filter(x=>/^(?:LICENSE-(?:MIT|APACHE)|(?:MIT|Apache-2\.0|Unicode-3\.0|LLVM-exception)\.txt)$/.test(x)).sort()
assert.ok(avisos.some(f=>f.includes('MIT'))&&avisos.some(f=>/Apache|APACHE/.test(f)),'Licenças da biblioteca padrão ausentes.')
for(const f of avisos)
  licencas.push('## Rust · '+f,readFileSync(join(rust,f),'utf8'))
for(const pasta of [web,nativo]){
  assert.equal(realpathSync.native(pasta),pasta)
  writeFileSync(join(pasta,'LICENCAS.md'),licencas.join('\n\n')+'\n')
}
const arquivos=readdirSync(web,{recursive:true,withFileTypes:true}).filter(i=>i.isFile()).map(i=>join(i.parentPath,i.name).slice(web.length+1).replaceAll('\\','/')).sort()
const itens=[]
for(const nome of arquivos){
  if(nome==='integridade.json')continue
  assert.match(nome,/^(?:types\/.+\.d\.ts|lucrodebordo-core-(?:wasm-)?es2024-web\.(?:mjs|d\.mts)|lucrodebordo-core-wasm32-web\.wasm|api\.json|LICENCAS\.md|\.vite\/license\.md)$/)
  const dados=readFileSync(join(web,nome))
  itens.push({nome,bytes:dados.length,sha256:sha(dados)})
}
assert.ok(itens.some(i=>i.nome==='api.json')&&itens.some(i=>i.nome.endsWith('.d.mts')))
const mapa={abi:1,versaoBase:ler(join(raiz,'package.json')).version,publicado:false,itens}
writeFileSync(join(web,'integridade.json'),JSON.stringify(mapa,null,2)+'\n')
console.log(matriz.entradas.length+adicionais.length,'arquivos verificados,',itens.length,'arquivos web inventariados.')
