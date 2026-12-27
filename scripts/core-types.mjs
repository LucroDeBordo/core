/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com> · github.com/LucroDeBordo/core · FT-084 · _RCF/distribuicao.md
 * Após tsc, liga o módulo às declarações e verifica o contrato em um consumidor sem JSX.
 */
import { readFileSync, writeFileSync, realpathSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import ts from 'typescript'

const raiz = fileURLToPath(new URL('../', import.meta.url))
const web = resolve(raiz, '.cache/core-web')
const nome = 'lucrodebordo-core-es2024-web'
const entrada = resolve(web, nome+'.d.mts')
const banner = readFileSync(resolve(web, 'types/core/index.d.ts'),'utf8').split('export *')[0]
if (!banner.includes('MPL-2.0') || realpathSync.native(web) !== web)
  throw Error('Declaração sem autoria ou caminho indireto.')

writeFileSync(entrada, banner+"export * from './types/core/index.js'\n")

const ponte=resolve(web,'lucrodebordo-core-wasm-es2024-web.d.mts')
writeFileSync(ponte,banner+"export { iniciarWasm } from './types/core/wasm.js'\n")
const consumidor = ts.createProgram([entrada,ponte],{
  noEmit:true, strict:true, types:[], module:ts.ModuleKind.ESNext, target:ts.ScriptTarget.ES2024,
  moduleResolution:ts.ModuleResolutionKind.Bundler, lib:['lib.es2024.d.ts','lib.dom.d.ts']
})
const erros = ts.getPreEmitDiagnostics(consumidor)
if (erros.length) throw Error(erros.map(e=>ts.flattenDiagnosticMessageText(e.messageText,' ')).join('\n'))
if (consumidor.getSourceFiles().some(f=>/\/node_modules\/(?:@types\/)?react\//.test(f.fileName.replaceAll('\\','/'))))
  throw Error('Tipo de interface visual no contrato público.')
const verificador = consumidor.getTypeChecker()
const modulo = verificador.getSymbolAtLocation(consumidor.getSourceFile(entrada))
const js = await import(pathToFileURL(resolve(web,nome+'.mjs')))
const simbolos = verificador.getExportsOfModule(modulo)
if (simbolos.length!==Object.keys(js).length||simbolos.some(s=>!Object.hasOwn(js,s.name)))
  throw Error('Exportações JS e TS divergentes.')
const versao = JSON.parse(readFileSync(resolve(raiz,'package.json'),'utf8')).version
const modulos=Object.fromEntries(Object.entries(js.modulos).map(([id,grupo])=>[id,Object.keys(grupo).sort()]))
const funcoes = simbolos.map(s=>{
  const tipo = verificador.getTypeOfSymbol(s)
  const assinatura = tipo.getCallSignatures()[0]
  return {nome:s.name,tipo:typeof js[s.name],parametros:assinatura?.getParameters().map(p=>p.name==='__0'?'entrada':p.name)}
})
writeFileSync(resolve(web,'api.json'),JSON.stringify({versaoBase:versao,abi:1,declaracoes:nome+'.d.mts',funcoes,modulos},null,2)+'\n')
console.log(simbolos.length,'símbolos compatíveis com as declarações sem React.')
