/**
 * MPL-2.0 — https://www.mozilla.org/MPL/2.0/
 * Origem: github.com/LucroDeBordo/core; RCF§2.
 * Autoria Git: JeanCarloEM <jeancarlo@jeancarloem.com>.
 */
import { defineConfig } from 'vite'
import catalogo from './scripts/catalogo.mjs'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'

// Ancorar os caminhos à configuração mantém a saída em dist independentemente de cwd.
export default defineConfig({
  root: fileURLToPath(new URL('./src', import.meta.url)),
  base: './',
  // Cache gerado fica fora da árvore de fontes, inclusive durante testes.
  cacheDir: fileURLToPath(new URL('./.cache/vite', import.meta.url)),
  plugins: [react(), process.env.VITEST ? null : catalogo, {
    name: 'preservar-modulo-no-proxy',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler: html => html.replace('<script type="module"', '<script data-cfasync="false" type="module"')
    }
  }],
  css: {
    preprocessorOptions: {
      // A página já declara UTF-8; manter a licença antes de qualquer regra CSS.
      scss: { charset: false }
    }
  },
  build: {
    target: 'es2024',
    outDir: fileURLToPath(new URL('./dist', import.meta.url)),
    emptyOutDir: true,
    manifest: true,
    sourcemap: false,
    rolldownOptions: {
      output: {
        comments: { legal: true },
        // Inserir depois da minificação preserva a identificação da licença.
        postBanner: '/*! MPL-2.0 — https://www.mozilla.org/MPL/2.0/ | github.com/LucroDeBordo/core | RCF§2 */'
      }
    }
  }
})
