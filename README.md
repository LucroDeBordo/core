# Lucro de Bordo · CORE

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/LucroDeBordo/lucrodebordo/dev/docs/marca/oficial/simbolo-escuro.svg">
  <img src="https://raw.githubusercontent.com/LucroDeBordo/lucrodebordo/dev/docs/marca/oficial/simbolo-claro.svg" width="84" height="84" alt="Dobra, símbolo do Lucro de Bordo">
</picture>

Biblioteca para aplicativos que estimam a viabilidade do trabalho de motoristas. O CORE projeta jornadas, compara receita e custos, calcula metas e avalia ofertas. A implementação TypeScript funciona localmente sem rede, DOM ou WebAssembly.

Para fazer uma simulação, abra o [site](https://lucrodebordo.jcem.pro/). A [aplicação web](https://github.com/LucroDeBordo/lucrodebordo/tree/dev) mantém os formulários, relatórios, acesso e impressão. Consulte o [guia de ferramentas](https://github.com/LucroDeBordo/lucrodebordo/blob/dev/docs/ux/ferramentas.md) e o [guia anterior de dados, privacidade e hospedagem](https://github.com/LucroDeBordo/core/blob/60a1eee/README.md).

## Calcular uma jornada

Use Node.js 24.22.1 ou posterior na série 24 e npm 10.9.4. Na raiz do CORE, execute `npm ci` e `npm run build:lib`. Grave o exemplo em um módulo `.mjs` na raiz ou use o modo de módulos do Node.

```js
import * as core from './.cache/core-web/lucrodebordo-core-es2024-web.mjs'

const semana = { month: '2026-12', days: [1, 2, 3, 4, 5], loss: 3 }
console.log(core.contarSemana(semana))
// { previstos: 23, efetivos: 20, limite: 31 }
```

Os dias seguem a numeração ISO. Em dezembro de 2026 há 23 dias de segunda a sexta. Com três folgas, restam 20 dias de trabalho.

## Escolher o motor

| Alvo | Execução | Situação em desenvolvimento |
| --- | --- | --- |
| TS puro | Módulo JS ES2024 autônomo | Referência funcional do consumidor |
| TS + WASM | Adaptador compilado para JS e cálculo integralmente em Rust nas operações disponíveis | API parcial, sem substituição de motor em caso de falha |
| Nativo | Mesmo código Rust com ABI C | API parcial e validação por plataforma em curso |

A publicação permanece bloqueada até comprovar paridade funcional, erros, omissões e retrocompatibilidade dos artefatos finais em todos os destinos. Execute `npm run app:verify` para verificar o TS. A [documentação técnica](docs/core.md) detalha requisitos adicionais, comandos Rust, diagnóstico por idioma e limites de uso.

## Contratos e manutenção

- [RCF](RCF.md) e [distribuição](_RCF/distribuicao.md) definem a semântica do cálculo, a matriz de destinos e o aceite.
- [Suíte de paridade](scripts/test-core.mjs) confronta os resultados com casos congelados e comparações adicionais.
- [AGENTS.md](AGENTS.md) e [estado das frentes](handoff.md) orientam a continuidade do trabalho.

Autoria de [JeanCarloEM](https://www.jeancarloem.com). [Repositório do projeto](https://github.com/LucroDeBordo/core) · [Licença MPL-2.0](https://www.mozilla.org/MPL/2.0/).
