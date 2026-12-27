# Biblioteca Lucro de Bordo · FT-084

[Contrato de distribuição](../_RCF/distribuicao.md) · [Entrada TypeScript](../src/core/index.ts) · [ABI 1](../src/core/rust/lucrodebordo.h) · [Testes de paridade](../scripts/test-core.mjs)

Esta é uma construção de desenvolvimento sobre a base 0.1.14. O número da ABI descreve o transporte. A versão 16 identifica o documento interno. Nenhum dos dois é uma versão de release.

## Construção na raiz de core

1. Instalar as dependências da trava com `npm ci` no Node compatível com o projeto. Ambiente testado com Node 24.24.0 e npm 10.9.4.
2. Executar `npm run build:lib`. O Vite gera um ES module ES2024 minificado. O TypeScript gera os tipos. O teste de consumo independente rejeita diferença de exportações e dependência de React nas declarações. Distribuir juntos o `.mjs`, o `.d.mts`, a árvore `types/`, `api.json` e `LICENCAS.md` e `integridade.json` em `.cache/core-web`. O arquivo de tipos pressupõe resolução Bundler e os pacotes de tipos incluídos em decimal.js, fraction.js e valibot nas versões da trava. O JS executa sozinho.
3. Para Rust, usar Cargo com o alvo `wasm32-unknown-unknown`, o linker do host e Python 3. Executar `npm run build:core` para o host e o navegador. Acrescentar `-- --matrix` para os 13 alvos estáticos definidos em [build-rust.mjs](../scripts/build-rust.mjs), com os respectivos componentes rust-std instalados. A matriz é adicional ao WASM e à biblioteca dinâmica do host. O Cargo usa `--locked` e a mesma [fonte](../src/core/rust/lib.rs) para todos os alvos.
4. Para repetir as provas locais complementares, rodar `node scripts/test-core-browser.mjs` com Playwright e Chrome. Em Windows x64 com MSVC, SDK Windows 10 e Ubuntu x64 em WSL, executar `pwsh -File scripts/test-platforms.ps1` após a matriz. São testes locais. O WSL precisa de Python 3, glibc e binutils. O script liga a biblioteca com a glibc dessa instalação. Uma release exige definir e testar a versão mínima de cada sistema.
5. Executar `node scripts/verify-core.mjs` após a matriz. Acrescentar `--executados` após as provas MSVC e WSL. O verificador confere tamanhos e hashes, reúne avisos de licença e gera `integridade.json` no diretório web. Conferir `.cache/core-native/matrix.json` e `.cache/core-native/executados.json`. O segundo usa pastas por alvo para separar as DLLs MSVC da biblioteca GNU do host. Conferir o SHA-256 de cada arquivo e a disponibilidade do pacote antes de usá-lo. A pasta de cache contém também intermediários. Nunca publicar a pasta inteira.

## Consumo web

Exemplo após copiar os arquivos web para a mesma pasta do módulo consumidor. Os nomes da grade devem vir do catálogo correspondente ao documento.

```js
import * as core from './lucrodebordo-core-es2024-web.mjs'

const grade = core.defaults()
core.activate(grade)
const { contextos, projecao } = core.catalogo()
const id = contextos[0].id
const valor = n => ({status:'ready', value:{numerator:String(n), denominator:'1'}})
const dados = {
  ...projecao, assumption:'Exemplo de conferência', revenue:'1000',
  totalDistanceKm:'1000', extraordinary:'0', fixedTaxes:'0', taxMode:'off'
}
const custos = [valor(500), valor(400), valor(0)]
const mes = core.projectMonth(id, '2026-12', dados, ...custos)
if (mes.status === 'ready') {
  const km = core.projectedKilometerCosts('2026-12', dados, ...custos, mes)
  console.log(core.precificar(km, custos[0], mes, valor(100), '20'))
}
```

`activate` troca a grade do módulo. Usar somente grades válidas. Ativar a grade do documento antes do lote síncrono e separar documentos concorrentes em Workers. `catalogo()` fornece cópias. O cálculo recebe a competência. A validação legada do instante de consulta salarial em arquivos com origem externa ainda lê o relógio do host. Preservar a validação durante a migração para data explícita.

Para optar pelo WASM, usar `await core.iniciarWasm(bytes, false, sha256)` com um ArrayBuffer e o hash hexadecimal de um manifesto confiável da mesma versão. Um módulo já compilado pressupõe conferência anterior e dispensa o terceiro argumento. Nenhuma dessas funções busca arquivos pela rede. A inicialização recusada devolve `motor === 'js'` e o motivo. O modo estrito lança o erro, inclusive quando a entrada excede o domínio numérico da porta Rust. O teste estrito evita contabilizar respostas JS como evidência nativa.

As 36 exportações estão descritas nas declarações e listadas em `api.json`. A fachada inicializada mantém a API de cálculo. A tabela descreve somente as **13 operações executadas por Rust**. As outras continuam em JS, inclusive a leitura, migração e gravação de documentos, cadastro, composição completa do veículo, custos por origem, simulação de corridas e projeção conjunta por perfil.

| Grupo | Operações no protocolo de transporte |
| --- | --- |
| Escala e bases observadas | `contarSemana`, `escalarSemana`, `compararTurnos`, `estimar` |
| Componentes do orçamento | `budgetGroupAmount`, `porDistancia`, `previaPacto`, `exibir` |
| Custo e resultado | `calculateOperatingCost`, `calculateFinancialProjection`, `projectMonth`, `projectedKilometerCosts`, `precificar` |

## ABI nativa

Conferir `ldb_abi() == 1`. Enviar JSON UTF-8 de 1 byte a 8 MiB. Copiar os bytes sem terminador para o endereço de `ldb_entrada(n)`, abortando se for nulo. Chamar `ldb_executar()` uma vez e copiar exatamente o tamanho retornado a partir de `ldb_saida()`. Zero indica falha de transporte. Liberar com `ldb_liberar()` na mesma thread mesmo em falha. Cada reserva invalida o ponteiro anterior. Ver o [cliente C](../scripts/test-abi.c) e o [cliente Python](../scripts/test-native.py).

```json
{"operacao":"contarSemana","entrada":{"month":"2026-12","days":[1,2,3,4,5],"loss":0}}
```

Um argumento ocupa `entrada`. Mais de um exige uma lista posicional. Em `projectMonth`, passar também `referencias` com o resultado de `referenciasMensais(id)` da mesma grade. Ausência de referência não autoriza inventar meta ou dízimo. O retorno contém `dados` ou `erro`. Preservar estados de indisponibilidade dentro de `dados`. A comparação usa o contrato JSON, que omite propriedades indefinidas. A escala lê dias ISO em ordem crescente. A comparação limita o lote a 4.096 destinos. A rota financeira Rust aplica um limite conservador de 18 caracteres em componentes numéricos e exige orçamento de ao menos 256 dígitos nas operações diretas. A fachada web usa a referência JS ao receber o erro de orçamento em modo normal. O cliente nativo deve sinalizar a indisponibilidade. Esse limite impede declarar equivalência integral.

## Evidência de desenvolvimento · 26/12/2026

Rust 1.101.0, ABI 1. Nos 987 vetores, o JS minificado coincidiu com WASM, DLL GNU do host x64, DLLs MSVC x86 e x64 com cliente C e biblioteca Linux x64 em Ubuntu 24.04 via WSL. O teste cobre diagnóstico e valor, calendário, lacunas, deduções, oferta fixa com casas preservadas, exclusões, troca de meta e o piso verde de R$ 1,88. A leitura e a gravação foram testadas separadamente em JS, incluindo rejeição de tamanho e arquivo inválido.

| Plataforma | Compilação estática | Execução adicional comprovada |
| --- | --- | --- |
| Windows MSVC | x86, x64, ARM64 | DLL x86 e x64 |
| Linux GNU | ARMv7 hard-float, ARM64, x86, x64 | .so x64 em WSL |
| macOS Darwin | x64, ARM64 | Pendente em macOS |
| Android | ARMv7, ARM64, x86, x64 | Pendente com NDK e dispositivo ou emulador |

AMD86 corresponde a x86 e AMD64 a x64 na solicitação. A matriz usa os alvos do contrato. Sem execução, a inspeção do contêiner e dos nomes de símbolos não prova linkedição nem compatibilidade em dispositivo.

Na medição anterior à integração, no Chrome 159 por loopback, a mediana de cinco lotes de 100 projeções após aquecimento foi 53,1 ms em JS e 25,2 ms em WASM na primeira navegação. Na segunda, foram 37,6 e 16,7 ms. O módulo JS ocupou 213.674 bytes e o WASM acrescentou 254.632 bytes. A primeira transferência local do WASM e a inicialização levaram 10 e 8,5 ms. Na segunda navegação, os dois recursos indicaram zero bytes transferidos. Uma amostra local não mede CDN, celular, pico de memória, conexão móvel ou a aplicação inteira. JS continua como padrão.

O [contrato](../_RCF/distribuicao.md) mantém bloqueada a publicação até a paridade de operações, domínios, erros, empacotamento, licenças, matriz executada, migração do consumidor e validação de retorno. Os arquivos de navegador não contêm a aplicação, scripts Firebase, CSS ou bibliotecas nativas. O procedimento não altera o site atual.

## Integração de desenvolvimento com a aplicação · FT-085

Desde c9435b8, `modulos` expõe os grupos de funções e catálogos usados pelo consumidor. Em a955a66, `modulos.core_limites` passou a compartilhar a leitura de entradas, conversão exata e limites por distância, hora, corrida e ciclo entre os dois relatórios. `decimalRelatorio()` fornece um construtor isolado com 280 dígitos de precisão. Essa operação permanece em JS. Consultar tipos em `types/core/limites.d.ts` e nomes em `api.json`.

O ESM de a955a66 mede 255.788 bytes e tem SHA-256 `692c9ae873a1b8e05ec5db122932aa84eeb060f78cc1700ea80ea7b02dde7130`. A verificação confirmou 36 símbolos, 103 entradas web e 20 arquivos da matriz com os testes complementares. Os 987 vetores passaram de novo em JS, WASM, Windows GNU x64, Windows MSVC x86 e x64 e Linux GNU x64 pelo WSL. Chrome em loopback, cinco lotes de 100 projeções após aquecimento, mediana de 68,8 ms em JS e 28,6 ms em WASM na primeira navegação, 72,7 e 24,7 na segunda. A primeira transferência de WASM demorou 183 ms e a inicialização 7 ms. Não há base para mudar o padrão do consumidor.

Após verificar a matriz, `node scripts/test-cdn.mjs` testa recusa de mutação, adulteração e HTML. `node scripts/ensaio-cdn.mjs v0.1.15` prepara um espelho **local** em `.cache/ensaio-cdn/v0.1.15`. Verifica as versões preexistentes, guarda o inventário, omite intermediários do Vite e recusa substituir uma versão diferente. Um segundo ensaio usa o mesmo conteúdo. A marca de publicação permanece falsa. Essa área de desenvolvimento não é fonte de deploy.

O [consumidor](https://github.com/LucroDeBordo/lucrodebordo/tree/dev) carrega o módulo por versão e hash. A [integração](https://github.com/LucroDeBordo/lucrodebordo/blob/dev/docs/integracao.md) descreve as provas com a resposta HTTPS reproduzida no navegador. A transferência real, CORS, MIME e retorno na origem exigem o domínio operacional. Manter o site anterior em serviço até concluir a transição.
