// MPL-2.0 · LucroDeBordo/core · FT-084 · _RCF/distribuicao.md
import { readFileSync, writeFileSync } from 'node:fs'
import {registrar} from './prova-abi.mjs'
import assert from 'node:assert/strict'

const destino=process.argv[2]
const casos=JSON.parse(readFileSync('.cache/corpus.json','utf8'))
assert.ok(casos.length>0)
if(destino==='entrada'){
  const linhas=casos.map(({operacao,entrada,grade,agora})=>JSON.stringify({operacao,entrada,grade,agora}))
  writeFileSync('.cache/entrada.ndjson',linhas.join('\n')+'\n',{flag:'wx'})
}else{
  assert.ok(['x86_64','x86','armeabi-v7a','arm64-v8a'].includes(destino))
  const respostas=readFileSync('.cache/android/'+destino+'/saida','utf8').trimEnd().split('\n')
  assert.equal(respostas.length,casos.length)
  for(const [i,linha] of respostas.entries()){
    assert.deepEqual(JSON.parse(linha),casos[i].esperado,destino+' caso '+(i+1))
  }
  const alvo={x86_64:'x86_64-linux-android',x86:'i686-linux-android','arm64-v8a':'aarch64-linux-android','armeabi-v7a':'armv7-linux-androideabi'}[destino]
  registrar(alvo,'Android API 30 emulador x86_64, ABI '+destino,['.cache/android/'+destino+'/lib/'+destino+'/liblucrodebordo_core.so'],casos,respostas.map(l=>JSON.parse(l)))
  console.log(destino,casos.length,'comparações da ABI no Android validadas.')
}
