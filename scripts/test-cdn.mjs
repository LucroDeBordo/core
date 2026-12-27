/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM · github.com/LucroDeBordo/core · FT-085 */
import { preparar } from './ensaio-cdn.mjs'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join, resolve } from 'node:path'
import assert from 'node:assert/strict'
import { test } from 'node:test'

test('Histórico local recusa versão regravada, fontes adulteradas, HTML e acervo alterado',()=>{
  const cache=mkdtempSync(resolve('.cache/teste-cdn-'))
  const pasta=join(cache,'core-web')
  mkdirSync(join(pasta,'types/core'),{recursive:true})
  const montar=valor=>{
    const itens=['lucrodebordo-core-wasm-es2024-web.mjs','lucrodebordo-core-wasm-es2024-web.d.mts','api.json','LICENCAS.md','lucrodebordo-core-es2024-web.mjs','lucrodebordo-core-es2024-web.d.mts','lucrodebordo-core-wasm32-web.wasm','types/core/index.d.ts'].map(nome=>{
      writeFileSync(join(pasta,nome),valor)
      return {nome,bytes:Buffer.byteLength(valor),sha256:createHash('sha256').update(valor).digest('hex')}
    })
    writeFileSync(join(pasta,'integridade.json'),JSON.stringify({abi:1,itens}))
  }
  montar('original')
  assert.throws(()=>preparar(cache,'../v0.1.0'))
  const antigo=preparar(cache,'v0.1.0')
  assert.equal(preparar(cache,'v0.1.0'),antigo)
  montar('novo')
  assert.throws(()=>preparar(cache,'v0.1.0'),/imutável/)
  preparar(cache,'v0.1.1')
  assert.equal(readFileSync(join(antigo,'api.json'),'utf8'),'original')
  writeFileSync(join(pasta,'api.json'),'erro')
  assert.throws(()=>preparar(cache,'v0.1.2'))
  montar('novo')
  writeFileSync(join(antigo,'api.json'),'alterado')
  assert.throws(()=>preparar(cache,'v0.1.2'))
  writeFileSync(join(antigo,'api.json'),'original')
  writeFileSync(join(pasta,'index.html'),'<html>')
  assert.throws(()=>preparar(cache,'v0.1.2'))
  assert.deepEqual(readdirSync(join(cache,'ensaio-cdn')).sort(),['v0.1.0','v0.1.1'])
})
