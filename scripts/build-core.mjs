/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com> · github.com/LucroDeBordo/core · FT-084 · _RCF/distribuicao.md
 * Uso: node scripts/build-core.mjs. Monta só o ESM do CORE, sem limpar a aplicação.
 */
import { build } from 'vite'
import { fileURLToPath } from 'node:url'
import catalogo from './catalogo.mjs'

const raiz = fileURLToPath(new URL('../', import.meta.url))
const entrada = fileURLToPath(new URL('../src/core/index.ts', import.meta.url))
const saida = fileURLToPath(new URL('../.cache/core-web', import.meta.url))
const banner = '/*! MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com> · github.com/LucroDeBordo/core · FT-084 · _RCF/distribuicao.md */'

// Compartilha as mesmas tabelas dinâmicas do planejador, sem página ou dependência de DOM.
const [{ output }] = await build({
  root: raiz, configFile: false, publicDir: false, plugins: [catalogo],
  build: {
    outDir: saida, emptyOutDir: false, target: 'es2024', minify: true, license: true,
    lib: { entry: entrada, formats: ['es'], fileName: () => 'lucrodebordo-core-es2024-web.mjs' },
    rolldownOptions: { output: { postBanner: banner } }
  }
})
const js = output.filter(item => item.type === 'chunk')
if (js.length !== 1 || js[0].imports.length || js[0].dynamicImports.length)
  throw Error('O motor deve ser autônomo.')
const modulos = Object.keys(js[0].modules).map(id => id.replaceAll('\\', '/'))
const indevidos = modulos.filter(id => /\.(?:tsx|s?css)$|\/(?:react|react-dom|@firebase)\/|\/ui\/(?:acesso|planejador|referencia)\./.test(id))
if (indevidos.length) throw Error('Módulos de aplicação no CORE: ' + indevidos.join(', '))
if (/\b(?:fetch|localStorage|sessionStorage|XMLHttpRequest)\b/.test(js[0].code))
  throw Error('O artefato de cálculo incorporou rede ou armazenamento do navegador.')
console.log(modulos.length, 'módulos,', js[0].exports.length, 'exportações.')

// A ponte não compartilha o grafo do TS puro e nunca contém implementação de domínio.
const ponte=fileURLToPath(new URL('../src/core/wasm.ts',import.meta.url))
const [{output:integracao}]=await build({
  root:raiz, configFile:false,publicDir:false,
  build:{outDir:saida,emptyOutDir:false,target:'es2024',minify:true,
    lib:{entry:ponte,formats:['es'],fileName:()=> 'lucrodebordo-core-wasm-es2024-web.mjs'},
    rolldownOptions:{output:{postBanner:banner}}}
})
const adaptadores=integracao.filter(i=>i.type==='chunk')
if(adaptadores.length!==1||adaptadores[0].imports.length||adaptadores[0].dynamicImports.length||
   Object.keys(adaptadores[0].modules).some(id=>id.replaceAll('\\','/')!==ponte.replaceAll('\\','/')))
  throw Error('A ponte WASM deve conter apenas o adaptador de transporte.')
