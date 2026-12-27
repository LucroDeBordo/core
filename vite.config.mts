/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com>
 * github.com/LucroDeBordo/core · FT-084 · _RCF/distribuicao.md
 */
import {defineConfig} from 'vitest/config'
import {fileURLToPath} from 'node:url'

/** A biblioteca não tem HTML, diretório público ou plugin de aplicação. */
export default defineConfig({
  root:fileURLToPath(new URL('./src',import.meta.url)),
  publicDir:false,
  cacheDir:fileURLToPath(new URL('./.cache/vite',import.meta.url)),
  test:{include:['**/*.test.ts'],exclude:['**/node_modules/**','**/.cache/**']}
})