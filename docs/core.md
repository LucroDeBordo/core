# Biblioteca Lucro de Bordo · FT-084

[Contrato de distribuição](../_RCF/distribuicao.md) · [Entrada TypeScript](../src/core/index.ts) · [ABI 1](../src/core/rust/lucrodebordo.h) · [Testes de paridade](../scripts/test-core.mjs)

A versão 0.1.15 separa o CORE da [aplicação](https://github.com/LucroDeBordo/lucrodebordo). A ABI 1 descreve o transporte. A versão 16 identifica o documento de cálculo.

## Homologação de 85f8947

A [matriz](./matriz-85f8947.json) vincula cada arquivo à [execução](https://github.com/LucroDeBordo/core/actions/runs/52138688758) e aos testes locais. Foram 30.097 casos por destino, com 1.196 erros esperados, totalizando 451.455 comparações nos 15 alvos. O ensaio usa o artefato distribuível, sem recompilação após a prova. Inclui Windows x86, x64 e ARM64, Linux x86, x64, ARM32 e ARM64, macOS x64 e ARM64, quatro ABIs Android, TS puro e TS com WASM. Linux x64 foi executado em Ubuntu no WSL. Os demais Linux usaram QEMU. No emulador Android API 30 x86_64, as ABIs ARM usaram tradução. A matriz não certifica outras versões dos sistemas, aparelhos ou condições de desempenho.

O arquivo `lucrodebordo-core-v0.1.15.zip` de 18.607.898 bytes tem SHA-256 `652378ef6022130bf5d04b00b4b4109ee069392e883d348d807a6ef20ebacc44`. O manifesto cobre 123 entradas além do próprio manifesto. O diretório `web/` reúne ESM, tipos, carregador, módulo WASM, licenças e inventário. Há 13 bibliotecas em `nativo/`, o cabeçalho em `include/` e a suíte e resultados individuais em `provas/`. A abertura e verificação das entradas acontece antes da promoção. Somente os bytes correspondentes à revisão e ao SHA-256 aprovados são aceitos. Nenhum arquivo HTML integra o pacote.

### Chamada dos três motores

TS puro conserva suas assinaturas. Importe o módulo `lucrodebordo-core-es2024-web.mjs` ou inicie o motor Rust com `iniciarWasm(bytes, true, sha256)` a partir do carregador `lucrodebordo-core-wasm-es2024-web.mjs`. O módulo WASM não tem importações. Os cálculos e os textos traduzidos são do próprio motor. A chamada `diagnostico(mensagem, 'en-US')` devolve código, parâmetros e texto. O padrão é pt-BR e o conteúdo livre desconhecido permanece literal.

Na ABI C, confira `ldb_abi() == 1`. Reserve os bytes do pedido UTF-8 com `ldb_entrada`. Para leitura e escrita de arquivo, `ldb_documento` aceita até 56 MiB no envelope escapado. O documento original mantém o limite de 8 MiB. Depois de copiar os bytes, chame `ldb_executar()`. Zero indica falha de transporte. Copie exatamente o tamanho retornado a partir de `ldb_saida()` e chame `ldb_liberar()` na mesma thread. Envie, por exemplo, `{"operacao":"read","entrada":["3,50"]}` para obter `{"dados":"3.5"}`. O envelope de erro tem a propriedade `erro`. No macOS as bibliotecas usam `@rpath` e assinatura ad hoc, sem notarização.

Os 223 membros agrupados incluem 17 contratos com funções ou instâncias no TS. A tabela histórica abaixo identifica seus grupos. Em Rust, a entrada é um vetor posicional de dados. Use texto decimal para Decimal e um objeto com `numerator` e `denominator` textuais para a fração. Em `thresholds`, acrescente comprimento e minutos aos seis parâmetros para obter o resultado do ciclo. Em `planningArithmetic`, passe orçamento e nome da operação antes dos operandos. Em `offerPolicyFor`, use contexto, mapa de políticas e substituição opcional. Em `subtotal`, envie os pares ordenados do lote, chave e valor. Em `fileDateFields` e `regrasCarro`, informe primeiro o seletor. Os [casos históricos](../testes/dados-a955a66.json.gz) e [fronteiras](../testes/fronteiras-a955a66.json.gz) registram argumentos, resultados e erros. A [projeção TS](../scripts/referencia-dados.mjs) é exclusiva dos testes.

A revisão af40ade passou nos 30.012 casos anteriores, mas falhou em sondagens adicionais de frações e omissões. A versão ensaiada incorporou 85 casos congelados de a955a66. A referência da suíte é `063e0c6d71d309a79b0d6a0c93676074bf2710ffd31b97f0e2efcbb4e1f51c94`. Use `node scripts/consolidar-provas.mjs 85f894766f0d77f1d4655c6b6ca434de8e95132f 52138688758` no ambiente de revisão com o corpus, os recibos locais e remotos, LLVM e a chave de transporte privada local. O ZIP contém os comprovantes descompactáveis para auditoria posterior sem a chave de transporte. A reprodução dos testes em outra máquina pode produzir binários distintos. O hash aprovado não é transferível entre builds.

No Chrome 159 em loopback, 100 projeções com cache quente levaram 22,4 ms em TS e 13,7 ms em WASM. A transferência inicial incluiu 296.724 bytes do ESM e 1.141.357 bytes do WASM. O consumidor usa o TS puro pela carga inicial menor. Os tempos não medem a rede pública.

## Publicação e integração de 0.1.15

O [workflow da release](https://github.com/LucroDeBordo/core/actions/runs/52140249406) publicou [v0.1.15](https://github.com/LucroDeBordo/core/releases/tag/v0.1.15) no commit c45be55066d52d1d01da0af9afc2f06d5e16bdf6. O pacote de cálculo, o arquivo documental e as notas foram conferidos pelo tamanho e pelo SHA-256. O fechamento do gatilho avançou main e dev até 2c28579.

O [Pages do CORE](https://github.com/LucroDeBordo/core/actions/runs/52140380461) publicou o [catálogo](https://cdn.lucrodebordo.jcem.pro/catalogo.json). O [inventário](https://cdn.lucrodebordo.jcem.pro/v0.1.15/integridade.json) tem SHA-256 `5aa17effd19e61a0c0f51720e382a8f34d044e2c8ad74f898fc0a8ee1aea0305`. Foram comparados os 104 arquivos por HTTPS com o build homologado. Os três módulos executáveis passaram em MIME e CORS. A raiz e index.html permanecem sem aplicação. Em um documento de teste com a origem do consumidor, o Chrome carregou os três módulos públicos e confirmou igualdade da projeção, rejeição de arquivo inválido e diagnóstico em inglês. O ESM puro também foi exercitado na aplicação local usando o CDN real.

A entrega do CORE concluiu a FT-084. O [consumidor](https://github.com/LucroDeBordo/lucrodebordo/blob/1d31c4d/docs/integracao.md) publicou a própria v0.1.15 após o [ensaio assistivo](validacao-assistiva.md). Os 18 arquivos de produção coincidiram com o ZIP antes e depois da recuperação da primeira versão independente. O [site](https://lucrodebordo.jcem.pro/) respondeu 200 e o CDN permaneceu sem aplicação. As FTs 082 e 085 foram concluídas.

## Histórico dos ensaios anteriores

## Construção na raiz de core

1. Instalar as dependências da trava com `npm ci` no Node compatível com o projeto. Ambiente testado com Node 24.24.0 e npm 10.9.4.
2. Executar `npm run build:lib`. O Vite gera dois módulos ES2024 minificados, o motor TS e a integração WASM. O TypeScript gera os tipos. O teste de consumo independente rejeita diferença de exportações e dependência de React nas declarações. Distribuir juntos o `.mjs`, o `.d.mts`, a árvore `types/`, `api.json` e `LICENCAS.md` e `integridade.json` em `.cache/core-web`. O arquivo de tipos pressupõe resolução Bundler e os pacotes de tipos incluídos em decimal.js, fraction.js e valibot nas versões da trava. O JS executa sozinho.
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

Para o alvo TS + WASM, o integrador fornece os bytes verificados e importa apenas o adaptador. O compilador rejeita a inclusão de módulos de cálculo no adaptador e o carregador rejeita qualquer importação externa do WASM.

```js
import { iniciarWasm } from './lucrodebordo-core-wasm-es2024-web.mjs'

export async function calcular(bytes, sha256, semana) {
  const motor = await iniciarWasm(bytes, true, sha256)
  return motor.contarSemana(semana)
}
```

Passe um `ArrayBuffer` e o SHA-256 hexadecimal de um manifesto confiável da mesma versão. Um módulo já compilado pressupõe validação anterior e dispensa o terceiro argumento. O segundo argumento permanece por compatibilidade. Mesmo com `false`, uma falha de inicialização rejeita a promessa. A ponte transporta a grade bruta definida em `activate`. Cada instância é independente. A determinação de metas, salário e dízimo ocorre dentro do Rust.

O ESM de TS puro expõe 37 símbolos em `api.json`. Os nomes históricos `ui` e `components` em alguns módulos e tipos identificam funções puras usadas pelo contrato anterior. A aplicação React, o protótipo e a publicação do site pertencem ao [repositório web](https://github.com/LucroDeBordo/lucrodebordo/tree/dev).

| Grupo da ABI Rust | Operações |
| --- | --- |
| Grade e entradas | `defaults`, `catalogo`, `createCalculationInputs`, `referenciasMensais`, `maxCalculationFileBytes` |
| Escala e bases observadas | `contarSemana`, `escalarSemana`, `compararTurnos`, `estimar` |
| Componentes do orçamento | `budgetGroupAmount`, `porDistancia`, `previaPacto`, `exibir`, `monthlyFixedExpenseSubtotal`, `monthlyUsageExpenseSubtotal` |
| Custo e resultado | `calculateOperatingCost`, `calculateFinancialProjection`, `projectMonth`, `projectedKilometerCosts`, `precificar` |
| Oferta e retorno | `calculateGreenMargin`, `calculateOfferCard`, `calculateOfferReturn`, `calculateReturnLeg`, `monthlyReturnExpense`, `monthlyDraftReturnExpense` |
| Veículo | `reservaMensal`, `previaEnergia`, `custoEssencial`, `configurarCarro` |
| Projeções e arquivos | `projetar`, `readCalculationFile`, `writeCalculationFile` |
| Catálogos e identificação | `catalogosEstaticos`, `catalogosGrade`, `newPlannerId`, `newCalculationDocument` |
| Diagnósticos | `diagnostico` |

A interface web apresenta `maxCalculationFileBytes` como número obtido do binário. O adaptador expõe um subconjunto de `modulos` e mantém as listas da grade por instância. A seção de 27/12 identifica as lacunas que impedem a homologação.

## Mensagens e diagnósticos

A chamada `core.diagnostico('Grade inválida.', 'en-US')` devolve `{ codigo: 'grade', idioma: 'en', mensagem: 'Invalid schedule grid.', parametros: {} }`. A operação existe também no Rust, com o [catálogo comum](../src/core/mensagens.json) incorporado ao binário. O padrão é pt-BR. A seleção de inglês aceita `en` e suas variantes regionais. Outros idiomas utilizam pt-BR. Um texto desconhecido conserva o original e recebe o código `original`. Os parâmetros numéricos e nomes informados pelo usuário são preservados. A localização é explícita para manter as mensagens legadas na resposta de cálculo. A cobertura verificada se limita aos diagnósticos exercitados, sem garantia de tradução de toda a API.

## ABI nativa

Conferir `ldb_abi() == 1`. Enviar JSON UTF-8 de 1 byte a 8 MiB. Copiar os bytes sem terminador para o endereço de `ldb_entrada(n)`, abortando se for nulo. Chamar `ldb_executar()` uma vez e copiar exatamente o tamanho retornado a partir de `ldb_saida()`. Zero indica falha de transporte. Liberar com `ldb_liberar()` na mesma thread mesmo em falha. Cada reserva invalida o ponteiro anterior. Ver o [cliente C](../scripts/test-abi.c) e o [cliente Python](../scripts/test-native.py).

```json
{"operacao":"contarSemana","entrada":{"month":"2026-12","days":[1,2,3,4,5],"loss":0}}
```

Sem argumentos, envie `entrada` como lista vazia. Com um argumento, use o valor diretamente. Para vários argumentos, use uma lista posicional. O campo opcional `grade` transporta os dados brutos, sem referências pré-calculadas pelo hospedeiro. Na ausência dele, o Rust constrói a grade padrão. O envelope contém `dados` ou `erro`. Preservar estados de indisponibilidade em `dados`. O JSON omite propriedades indefinidas. Uma omissão é diferente de `null`, zero e `false`. A escala lê dias ISO em ordem crescente e a comparação limita o lote a 4.096 destinos. O limite conservador de 128 bytes de certos componentes numéricos e as restrições de precisão ainda exigem prova de equivalência de domínio.

Para arquivos com salário consultado, informar `agora` em milissegundos Unix no envelope de leitura ou escrita. O Rust valida a data de consulta e a competência. O prefixo `calculation_file.` seleciona o contrato original, sem grade. Para criar identificador ou documento, enviar em `entrada` os 16 bytes aleatórios fornecidos pelo sistema. A montagem do UUID e do documento ocorre no Rust. A operação `catalogosGrade` recebe em `entrada` a grade bruta e devolve as listas de referências ativas.

## Evidência de desenvolvimento · 27/12/2026

O conjunto `3a0b2fd`, `839d43c`, `a3f42df` e `b9c1b2a` passou em 3.449 comparações por destino exercitado. O [executor](../scripts/test-core.mjs) confere os hashes dos arquivos históricos. Nenhuma das referências é atualizada ao testar o candidato.

| Origem | Casos |
| --- | ---: |
| Referência inicial e complemento de `a955a66` | 1.411 |
| [Configuração de veículo](../testes/veiculos-a955a66.json.gz) | 448 |
| [Projeções por jornada](../testes/projecoes-a955a66.json.gz) | 393 |
| [Arquivos e migrações](../testes/arquivos-a955a66.json.gz) | 300 |
| [Funções de módulos](../testes/modulos-a955a66.json.gz) | 258 |
| [Catálogos ativos, arquivos originais e identificação](../testes/contratos-a955a66.json.gz) | 371 |
| Diagnósticos em pt-BR e inglês, com 88 mensagens distintas | 267 |
| Comparação dos catálogos estáticos | 1 |

A execução cobriu TS puro, TS + WASM e seis dos 13 alvos nativos. As DLLs Windows MSVC x86 e x64 rodaram via cliente C. O Linux GNU x64 rodou em WSL. Linux GNU x86, ARMv7 hard-float e ARM64 rodaram via QEMU user em WSL. A DLL Windows GNU x64 do hospedeiro é uma prova adicional. Windows ARM64, ambos os macOS e os quatro Android têm só compilação estática. A campanha é local e parcial. Ainda faltam pacotes finais homologados e prova por ID, versão, hash e destino.

Após a matriz e as provas MSVC e WSL, executar na raiz do CORE com o índice APT correspondente no Ubuntu. A preparação verifica os SHA-512 e extrai os pacotes em `.cache/linux-cross`.

```powershell
wsl.exe -d Ubuntu --exec python3 -B scripts/preparar-linux.py
pwsh -NoProfile -File scripts/test-linux.ps1
node scripts/verify-core.mjs --executados --emulados
```

O verificador conferiu 24 arquivos e inventariou 105 entradas web. O ESM puro mediu 274.836 bytes, o adaptador 10.438 e o WASM 865.452. No Chrome 159 em loopback, cinco lotes de 100 projeções após aquecimento deram medianas de 48,5 ms em JS e 29,6 ms em WASM. A primeira transferência do binário levou 149,3 ms e a inicialização 104,1 ms. Com cache, os dois recursos medidos registraram zero bytes transferidos e as medianas foram 57,7 e 25,2 ms. O maior custo inicial ainda exige avaliação em dispositivos e rede reais antes de mudar o consumidor.

### Omissões e despesas em a808f84

A [referência adicional](../testes/omissoes-veiculo-a955a66.json.gz) foi extraída do ESM histórico de `a955a66` após verificar o SHA-256. Partindo de rascunhos aceitos e das suas configurações persistidas, retirou-se uma propriedade de cada vez ou o argumento de competência. A comparação eliminou entradas repetidas. Dos 9.566 casos distintos, 9.210 omitem uma propriedade e 356 omitem o segundo argumento. O histórico devolve uma configuração em 2.365 deles e `null` nos outros 7.201. A suíte também exige que a entrada continue intacta.

Outros 618 casos exercitam identificação de serviços, despesas opcionais, categoria explícita, nomes históricos e ausência do tipo do veículo. As funções `erroIndividual` e `correspondeAoModelo` estão disponíveis em `ui_despesas` e `core_modelo`. Quatro novas mensagens sobre óleo e filtros acrescentam 12 verificações de idioma. A suíte passou de 3.449 para **13.645 comparações por destino exercitado**, com 92 diagnósticos distintos. A mesma matriz local passou nos dois alvos web, nos seis nativos descritos acima e na DLL GNU x64 adicional. O ESM puro mediu 275.534 bytes, o adaptador 10.542 e o WASM 869.130. A prova continua parcial.

### Migrações, cabeçalhos e vínculos em 1be46de

A [nova referência](../testes/migracoes-a955a66.json.gz) usa respostas do ESM histórico de `a955a66`. Partindo dos arquivos aceitos de v1 a v16 e dos cinco formatos com grade, a prova retira campos, troca valores por nulos, modifica versões e rompe vínculos. Foram excluídos 50 casos já presentes na referência de arquivos. Os 2.656 novos casos cobrem 2.202 leituras, 120 gravações, 280 operações de cabeçalho, 20 separações e 34 restaurações. Desse total, 2.516 retornam `unavailable`. A conferência inclui JSON truncado, documento interno de versão incompatível, referência de despesa órfã, semana sem contexto, seguro incompatível com o modo guiado e chave excedente no envelope.

A ABI expõe `createPlannerFileHeader` com data e competência, além de `inspectPlannerFileHeader` com o objeto de cabeçalho. A competência nula é válida. Omiti-la impede a criação. A ponte conserva o cabeçalho congelado. Em `separar`, o Rust devolve a cópia e os vínculos aplicáveis. A integração preserva a propriedade `extras` com valor indefinido quando não há vínculos.

Use `restaurar` somente em uma prévia descartável. O Rust recebe a prévia, os vínculos e o indicador semanal opcional. Devolve `resultado` e uma lista ordenada de `alteracoes`. Os itens `week` e `pledge` identificam um contexto. O item `byDistance` identifica o cenário e a posição da despesa. A ponte transfere as alterações determinadas pelo Rust para os objetos originais. Em sete casos de recusa, a função histórica já havia alterado parte da prévia. Os testes comparam o resultado, o estado e os vínculos por referência. A leitura pública só disponibiliza a prévia aprovada.

A suíte passou em **16.301 comparações por destino exercitado** nos dois alvos web, nos seis nativos descritos acima e na DLL GNU x64 adicional. O ESM puro mediu 276.369 bytes, o adaptador 11.377 e o WASM 879.867. As provas de desenvolvimento não autorizam distribuição.

### FT-084 · Critérios, retornos e combustíveis em 51d5086

A suíte passou de 16.301 para **21.710 casos** por destino exercitado. O conjunto serializado tem SHA-256 `28956bde6f62f52ca8a101ac23f28aecdf1d5515cf9c79a31fdf222f0dcc2e9c`. Para conferir a identidade antes de testar uma biblioteca, executar `node scripts/test-core.mjs --sha` após preparar os módulos web e o WASM. A opção `--corpus` cria `.cache/corpus.json` uma única vez num ambiente limpo, sem substituir arquivo existente.

| Revisão | Referência do ESM histórico a955a66 | Comportamentos exercitados |
| --- | --- | --- |
| 0c97c9c | [2.615 casos](../testes/criterios-a955a66.json.gz) | Despesas extraordinárias e fixas, conversão de calendário, escopo, receita, tetos, ganho, margem e nota |
| 20af91b | [1.938 casos](../testes/retornos-a955a66.json.gz) | Retornos legados e atuais, manutenção, edição da mistura, competência brasileira e dados externos, incluindo 648 recusas por exceção |
| 51d5086 | [856 casos](../testes/combustiveis-a955a66.json.gz) | Preço, custo por km, autonomia, composição e ordenação entre alternativas do mesmo ciclo |

Os cálculos são executados no Rust, inclusive a projeção do instante UTC no fuso de São Paulo. Para `currentMonth`, o transporte web converte a data em ISO UTC e fornece o instante atual quando omitido. A ABI recebe o instante explicitamente. Em `interpretarMinimo`, o segundo argumento contém as linhas fornecidas pelo consumidor. O motor não consulta o BCB.

O [workflow de paridade](../.github/workflows/paridade.yml) compara o hash obtido no Linux com o da suíte registrada, distribui o mesmo conjunto de casos aos demais ambientes e executa a ABI das bibliotecas dinâmicas. Os testes comparam inclusive estados de erro e chaves ausentes. A prova de Android usa uma imagem Google APIs de API 30 com NDK 27.3.13750724. Cada APK de teste contém uma única ABI e o cliente C ligado à biblioteca correspondente. As provas de ARM nesse emulador usam tradução de instruções. Não há entrega do APK. A CI retém somente o conjunto de testes por dois dias e não tem permissão para publicar.

As 15 plataformas executaram os mesmos 21.710 casos de desenvolvimento. O [registro de hashes](./matriz-51d5086.json) identifica os bytes dos dois módulos web, do WASM e das 13 bibliotecas nativas. A confirmação da [execução 52083296194](https://github.com/LucroDeBordo/core/actions/runs/52083296194) inclui as quatro ABIs Android no emulador, DLL Windows ARM64 e dylibs para macOS Intel e ARM64. As provas locais acrescentaram as DLLs MSVC x86 e x64, a biblioteca Linux x64 no Ubuntu e as três bibliotecas Linux testadas via QEMU. Android usou Rust 1.100.1, os demais nativos registrados usaram Rust 1.101.0. Os hashes remotos identificam as bibliotecas temporárias testadas. A entrega ainda requer conservar os pacotes finais, conferir a suíte integral por caso e por arquivo e completar a superfície de API e a internacionalização. A marca de liberação permanece desativada.

### Fluxo, parcelas, metas e indicadores

A [execução de 542724b](https://github.com/LucroDeBordo/core/actions/runs/52085326753) usou 23.922 casos por destino, incluindo [956 de fluxo e calendário](../testes/fluxos-a955a66.json.gz) e [1.256 de inclusão de veículo](../testes/parcelas-a955a66.json.gz). O Rust compartilha as rubricas de veículo entre a inclusão avulsa e a projeção.

Na revisão `388a0ac`, a [matriz de desenvolvimento](./matriz-388a0ac.json) registra os hashes dos 15 destinos. A [execução remota](https://github.com/LucroDeBordo/core/actions/runs/52087087075) cobre as quatro ABIs Android no emulador de API 30 com tradução para ARM, macOS Intel e ARM64 e Windows ARM64. Os testes locais cobrem TS, WASM, Windows MSVC x86 e x64, Ubuntu x64 e três alvos Linux via QEMU. Todos passaram nos mesmos 26.072 casos. O Android usou Rust 1.100.1 e os demais nativos usaram Rust 1.101.0.

Esta revisão acrescenta [698 casos de metas](../testes/metas-a955a66.json.gz), [1.380 de indicadores](../testes/taxas-a955a66.json.gz) e [72 de precedência dos diagnósticos](../testes/denominadores-a955a66.json.gz). As referências foram fixadas a partir de `a955a66`. Em 36 dos últimos 72 casos, um limite sobre o valor mensal ocultava o diagnóstico do denominador. A validação agora confere os dias e as horas antes de dividir o valor mensal. O teste verifica também a imutabilidade das respostas antes da serialização. As novas operações limitam a materialização de números a 4.096 dígitos. A equivalência para orçamentos maiores continua pendente.

Na retomada, o verificador recusou uma cópia local da biblioteca Linux x86 com os últimos 16.804 bytes zerados a partir de 6 MiB. A causa não foi determinada. A cópia foi preservada fora do pacote. A nova ligação a partir do arquivo estático conferido reproduziu o SHA-256 original. Os três alvos QEMU repetiram a suíte e o verificador confirmou os 24 arquivos locais após os testes.

### Pendências históricas anteriores a 85f8947

- [Pacto](../src/ui/pacto.ts) recebe uma função arbitrária em `subtotal` e uma operação aritmética em `aplicarPacto`. A prova precisa cobrir a ordem das chamadas, erros, reutilização por chave e preservação do estado.
- [Políticas de oferta](../src/components/offer-context.ts), [regras de veículo](../src/ui/veiculo.ts), [aritmética](../src/domain/planning-arithmetic.ts) e [campos do cabeçalho](../src/domain/planner-file-header.ts) expõem funções em objetos. Verificar também a aplicação de atualizações e a validação dos esquemas.
- [Limites](../src/core/limites.ts) e [gestão](../src/domain/management.ts) usam objetos Decimal, um construtor configurável e uma função de projeção por ciclo. A prova precisa abranger precisão, arredondamento, erros e métodos usados pelos consumidores.

A representação dessas operações por dados na ABI com adaptadores de compatibilidade ainda depende de decisão. A assinatura histórica do TS permanece. O hospedeiro não pode executar regras do motor Rust. As provas desta rodada identificam artefatos de desenvolvimento. A liberação ainda depende da suíte integral com resultados individuais vinculados aos pacotes finais.

### Membros ausentes na superfície agrupada de 388a0ac

A verificação de presença e tipo alcançou 206 dos 223 membros em 50 módulos. A tabela mostra as 17 lacunas observadas em `node scripts/test-core.mjs --integral`. Os membros já expostos ainda exigem equivalência nos limites numéricos, no tamanho efetivo de entrada e saída do envelope de 8 MiB, nas omissões e nos diagnósticos. A presença de uma função também não comprova que ela reproduz todo o domínio do TS.

| Módulo | Membros pendentes |
| --- | --- |
| `components_offer_context` | `offerPolicyFor` |
| `core_limites` | `decimalRelatorio`, `exact`, `read`, `thresholds` |
| `core_modelo` | `regrasCarro` |
| `domain_management` | `combined`, `evaluate`, `irpf`, `money`, `numberOf` |
| `domain_planner_file_header` | `fileDateFields` |
| `domain_planning_arithmetic` | `planningArithmetic` |
| `ui_catalogo` | `offerPolicyFor` |
| `ui_pacto` | `aplicarPacto`, `subtotal` |
| `ui_veiculo` | `regrasCarro` |

## Evidência de desenvolvimento · 26/12/2026

Em `3f90be1`, com Rust 1.101.0, ABI 1, a suíte executou 1.570 comparações por motor. A [referência inicial](../testes/paridade-v1.json.gz) contém 987 casos. O [complemento](../testes/legado-adicional-v1.json.gz) acrescenta 424 respostas confrontadas diretamente com o ESM de `a955a66` pelo hash registrado abaixo. Os 159 casos restantes exercitam localização, inclusive 52 diagnósticos distintos, o motivo vazio e parâmetros literais. A suíte verifica o hash das referências antes de aceitá-las e nunca as regenera a partir do candidato.

Os resultados coincidiram em TS puro, WASM, DLL GNU x64 do host, DLLs MSVC x86 e x64 via C e biblioteca Linux x64 em Ubuntu via WSL. Houve três testes unitários Rust e 902 testes TS. O ensaio também verifica o piso verde de R$ 1,88, ausência de fallback, integridade, erros, alterações de grade e omissões. A leitura e gravação de arquivos foram testadas em TS. A publicação exige que a mesma suíte integral previamente validada passe nos artefatos finais de todos os destinos.

| Plataforma | Compilação estática | Execução adicional comprovada |
| --- | --- | --- |
| Windows MSVC | x86, x64, ARM64 | DLL x86 e x64 |
| Linux GNU | ARMv7 hard-float, ARM64, x86, x64 | .so x64 em WSL |
| macOS Darwin | x64, ARM64 | Pendente em macOS |
| Android | ARMv7, ARM64, x86, x64 | Pendente com NDK e dispositivo ou emulador |

AMD86 corresponde a x86 e AMD64 a x64 na solicitação. A matriz usa os alvos do contrato. Sem execução, a inspeção do contêiner e dos nomes de símbolos não prova linkedição nem compatibilidade em dispositivo.

No Chrome 159 por loopback, a mediana de cinco lotes de 100 projeções após aquecimento foi 25,6 ms em JS e 13,2 ms em WASM na primeira navegação. Na segunda, 23,1 e 10,7 ms. A transferência local de WASM e a inicialização levaram 8,7 e 10,8 ms na primeira navegação. Na segunda, os dois recursos medidos indicaram zero bytes transferidos. Esta amostra não mede CDN, celular, pico de memória ou a aplicação inteira.

O [contrato](../_RCF/distribuicao.md) mantém bloqueada a publicação até a paridade de operações, domínios, erros, empacotamento, licenças, matriz executada, migração do consumidor e validação de retorno. Os arquivos de navegador não contêm a aplicação, scripts Firebase, CSS ou bibliotecas nativas. O procedimento não altera o site atual.

## Integração de desenvolvimento com a aplicação · FT-085

Desde c9435b8, `modulos` expõe os grupos de funções e catálogos usados pelo consumidor. Em a955a66, `modulos.core_limites` passou a compartilhar a leitura de entradas, conversão exata e limites por distância, hora, corrida e ciclo entre os dois relatórios. `decimalRelatorio()` fornece um construtor isolado com 280 dígitos de precisão. No contrato Rust em 85f8947, a chamada recebe dados. Consultar tipos em `types/core/limites.d.ts` e nomes em `api.json`.

O ESM histórico de a955a66 mede 255.788 bytes e tem SHA-256 `692c9ae873a1b8e05ec5db122932aa84eeb060f78cc1700ea80ea7b02dde7130`. A verificação confirmou 36 símbolos, 103 entradas web e 20 arquivos da matriz com os testes complementares. Os 987 vetores passaram de novo em JS, WASM, Windows GNU x64, Windows MSVC x86 e x64 e Linux GNU x64 pelo WSL. Chrome em loopback, cinco lotes de 100 projeções após aquecimento, mediana de 68,8 ms em JS e 28,6 ms em WASM na primeira navegação, 72,7 e 24,7 na segunda. A primeira transferência de WASM demorou 183 ms e a inicialização 7 ms. Não há base para mudar o padrão do consumidor.

Após verificar a matriz, `node scripts/test-cdn.mjs` testa recusa de mutação, adulteração e HTML. `node scripts/ensaio-cdn.mjs v0.1.15` preparou um espelho **local** em `.cache/ensaio-cdn/v0.1.15`. Verifica as versões preexistentes, guarda o inventário, omite intermediários do Vite e recusa substituir uma versão diferente. Ao repetir o ensaio com outros bytes, selecionar outra versão local inédita. A marca de publicação permanece falsa. Essa área de desenvolvimento não é fonte de deploy.

O [consumidor](https://github.com/LucroDeBordo/lucrodebordo/tree/dev) carrega o módulo por versão e hash. A [integração](https://github.com/LucroDeBordo/lucrodebordo/blob/dev/docs/integracao.md) descreve as provas com a resposta HTTPS reproduzida no navegador. A transferência real, CORS, MIME e retorno na origem exigem o domínio operacional. Manter o site anterior em serviço até concluir a transição.

### FT-085 · Diagnóstico da origem em 27/12/2026

O GitHub aprovou o certificado do CDN. A resposta HTTP e HTTPS em `/` e `/index.html` foi 200 com HTML. Os 14 arquivos conferidos em HTTPS coincidiram byte a byte com o [deploy de 21/12](https://github.com/LucroDeBordo/core/actions/runs/50877935144) da aplicação em 690f7f4. O SHA-256 do ZIP é `b5ff849b1078f10985c53cf52042d19ccd0637cbc3e9a76549ecdd9da6bfe890`. O site principal respondeu 404. A decisão do responsável foi retirar a publicação legada do CORE, manter o domínio e deixar a aplicação indisponível. Não restaurar o pacote monolítico.

Para conferir a [retirada pelo Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/unpublishing-a-github-pages-site), executar `node scripts/conferir-cdn.mjs --retirada`. O diagnóstico exige 404 ou 410 na raiz e em `/index.html` por HTTP e HTTPS. Aceita redirecionamento de HTTP para o mesmo caminho HTTPS, conferido separadamente. Falhas de rede, certificado e servidor deixam a verificação pendente.

Para comparar com uma referência local existente, executar `node scripts/conferir-cdn.mjs v0.1.15`. O comando verifica também a ausência de página na versão e confere status, MIME, CORS, tamanho e SHA-256 dos módulos de execução disponíveis no inventário local. A referência histórica antecede o adaptador WASM e sua declaração. A checagem aponta essas ausências e falha mesmo se os demais arquivos coincidirem. Nesta consulta o ESM puro e o WASM retornaram 404. Preservar esse ensaio sem regravação. O diagnóstico não executa os módulos, não publica e não habilita release.

### FT-085 · Substituição do site antigo pelo catálogo vazio

Em 27/12/2026 o responsável autorizou uma publicação restrita a `catalogo.json` com zero versões, mantendo indisponível a aplicação. A revisão [c6b4bae](https://github.com/LucroDeBordo/core/commit/c6b4baef27601f6f4cb7f18e993f1287374e6625) alterou somente o workflow de Pages em main. O gatilho oficial conferiu a revisão e o hash do HTML legado. O fluxo recusa executar novamente sobre uma origem diferente ou outra revisão pai.

O [deploy 52079040333](https://github.com/LucroDeBordo/core/actions/runs/52079040333) entregou somente o [catálogo](https://cdn.lucrodebordo.jcem.pro/catalogo.json). A conferência do ZIP e do TAR confirmou uma única entrada. A resposta pública por HTTP e HTTPS teve 15 bytes, MIME `application/json`, CORS `*` e SHA-256 `2e1334c1de3f24fe9f81996a001cdb7c085f76467202b95c9714acaa8c0bab95`. A raiz, `/index.html` e o JS da aplicação antiga passaram a retornar 404. Nenhuma tag, release ou implantação do consumidor foi criada. A próxima entrega do produto exige outro fluxo de montagem do histórico validado e a paridade integral.
