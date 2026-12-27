/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com> · github.com/LucroDeBordo/core · FT-084 · _RCF/distribuicao.md
 * Uso: node scripts/test-core-browser.mjs. Playwright + Chrome, só loopback, sem aplicativo.
 * Mede o custo da interface em duas navegações, sem inferir desempenho de CDN.
 */
import { createRequire } from 'node:module'
import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { once } from 'node:events'

const { chromium } = createRequire(import.meta.url)('playwright')
const origem = new URL('../.cache/core-web/', import.meta.url)
const rotas = new Map([
  ['/core.mjs', ['text/javascript',readFileSync(new URL('lucrodebordo-core-es2024-web.mjs',origem))]],
  ['/ponte.mjs', ['text/javascript',readFileSync(new URL('lucrodebordo-core-wasm-es2024-web.mjs',origem))]],
  ['/core.wasm', ['application/wasm',readFileSync(new URL('lucrodebordo-core-wasm32-web.wasm',origem))]]
])
const servidor = createServer((req,res)=>{
  const arquivo = rotas.get(req.url)
  if(arquivo){
    res.writeHead(200,{'Content-Type':arquivo[0],'Cache-Control':'max-age=600'})
    res.end(arquivo[1])
  }else if(req.url==='/'){
    res.writeHead(200,{'Content-Type':'text/html','Cache-Control':'no-store','Content-Security-Policy':"default-src 'self'; script-src 'self' 'wasm-unsafe-eval'"})
    res.end('<!doctype html><title>Teste local</title>')
  }else{ res.writeHead(404).end() }
})
const navegador=await chromium.launch({channel:'chrome',headless:true})
try{
  servidor.listen(0,'127.0.0.1')
  await once(servidor,'listening')
  const pagina=await navegador.newPage()
  const erros=[]
  pagina.on('pageerror',e=>erros.push(e.message))
  const host='http://127.0.0.1:'+servidor.address().port
  for(const cache of ['frio','quente']){
    await pagina.goto(host)
    const dados=await pagina.evaluate(async()=>{
      const inicio=performance.now()
      const js=await import('/core.mjs')
      const carregado=performance.now()
      const bytes=await (await fetch('/core.wasm')).arrayBuffer()
      const recebido=performance.now()
      const {iniciarWasm}=await import('/ponte.mjs')
      const motor=await iniciarWasm(bytes,true)
      const pronto=performance.now()
      const id=js.catalogo().contextos[0].id
      const m=n=>({status:'ready',value:{numerator:String(n),denominator:'1'}})
      const d={...js.catalogo().projecao,assumption:'Teste',totalDistanceKm:'1000',revenue:'1000',extraordinary:'0',fixedTaxes:'0',taxMode:'off'}
      const args=[id,'2026-12',d,m(500),m(400),m(0)]
      // Alternar a ordem reduz o efeito de aquecimento da máquina sobre a comparação.
      const amostras=[[],[]]
      const motores=[js,motor]
      for(let i=0;i<6;i++)for(const k of [i%2,1-i%2]){
        const t=performance.now()
        for(let j=0;j<100;j++){
          const p=motores[k].projectMonth(...args)
          if(p.status!=='ready'||p.value.netProfit.numerator!=='0')throw Error('Resultado divergente.')
        }
        if(i)amostras[k].push(performance.now()-t)
      }
      const mediana=a=>Number(a.sort((a,b)=>a-b)[2].toFixed(2))
      return {motor:motor.motor,js:js.projectMonth(...args),wasm:motor.projectMonth(...args),
        falha:await iniciarWasm(bytes.slice(0,8)).then(()=>false,()=>true),
        medidas:{importar:carregado-inicio,transferir:recebido-carregado,iniciar:pronto-recebido,
          js100:mediana(amostras[0]),wasm100:mediana(amostras[1]),
          bytes:performance.getEntriesByType('resource').filter(x=>x.name.includes('/core.')).map(x=>x.transferSize)}}
    })
    assert.equal(dados.motor,'wasm')
    assert.equal(dados.falha,true)
    assert.deepEqual(dados.js,dados.wasm)
    assert.deepEqual(erros,[])
    console.log(navegador.version(),cache,'ms',dados.medidas)
  }
} finally {
  await navegador.close()
  servidor.close()
}
