# CORE · integração e distribuição · FT-083

## Autoridade e transição

LucroDeBordo/core DEVE entregar a calculadora independente. Pertencem ao núcleo modelos, referências, validação, migração de esquema, incidência, aritmética, estimativas, projeções, viabilidade, simulação e diagnósticos. O núcleo NÃO DEVE depender de DOM, React, rede, autenticação, armazenamento do navegador, localidade implícita ou relógio para calcular. Identidade, competência, data e dados externos necessários entram explicitamente. [PENDENTE-CODIGO]

LucroDeBordo/lucrodebordo responde pela aplicação em https://lucrodebordo.jcem.pro/, navegação, consultas externas, conta, formulários, armazenamento, importação, exportação, acessibilidade, apresentação e impressão. A aplicação DEVE consumir o núcleo exclusivamente de https://cdn.lucrodebordo.jcem.pro/ em versão exata. Não incorporar uma segunda implementação local das regras. Dados de cálculo permanecem no cliente. [PENDENTE-CODIGO]

Até a migração comprovada, o RCF web e seus módulos preservam o comportamento do consumidor existente. Os requisitos de tela, marca, protocolo de acesso e publicação do site vinculam apenas essa aplicação. A divisão prevalece sobre a localização original desses requisitos e a hospedagem conjunta. São transversais somente a semântica das entradas e saídas, estados, precisão, formatos, versões e falhas, necessários à interoperabilidade. A entrega separada exige dois RCFs de escopo exclusivo, com referência à versão do contrato comum. Antes de retirar qualquer fonte, preservar regras, exceções, provas, histórico, vínculos e pendências no destino e validar paridade nos dois sentidos. [PENDENTE-CODIGO]

## Autonomia obrigatória e paridade · adendo 03 da issue #5

A única base Rust DEVE implementar integralmente o produto de cálculo, incluindo catálogos, regras de negócio, hipóteses, defaults, normalização, limites, precisão, referências, validação, migração e intercâmbio, custos, estimativas, projeções, comparação, simulação, diagnósticos e todos os caminhos de erro. Cada binário WASM e cada biblioteca nativa final DEVE executar o produto de forma autônoma. É proibido delegar qualquer cálculo ou regra ao hospedeiro, importar callbacks de negócio, pré-calcular referências no adaptador, preencher lacunas fora do motor ou selecionar implementação substituta por operação. Condicionais de plataforma restringem-se à ABI e ao sistema. [PENDENTE-CODIGO]

No caminho WASM, JS/TS DEVE limitar-se à integração, transporte fiel, conferência de integridade e versão, instanciação, gestão de memória e comunicação de resultados ou falhas. O hospedeiro fornece somente dados de entrada e contexto explícito, sem semântica financeira. A implementação TS pura permanece autônoma e as respostas históricas validadas servem de referência independente para regressão. Nenhuma exceção de orçamento, falha de carga ou indisponibilidade autoriza cálculo delegado. A recuperação aceita somente o artefato íntegro equivalente aprovado e preserva dados e estado anterior. O adendo prevalece sobre autorização anterior de fallback ou preferência condicional de motor. [PENDENTE-CODIGO]

Toda release, inclusive da aplicação dependente, DEVE permanecer bloqueada até que os artefatos finais de TODOS os alvos executem a mesma suíte de casos previamente validados e comprovem paridade funcional integral e retrocompatibilidade. A suíte imutável por revisão identifica entradas, versões de documentos, estados anteriores e resultados ou erros esperados independentes do candidato. Cobrir a superfície completa e versões legadas, casos válidos e inválidos, precisão e limites, ordem e aridade, omissões de parâmetros, propriedades e resultados, valores nulos, zero, vazio, indisponibilidade, erros e preservação após recusa. Comparar presença e ausência, tipos, valores, estados, códigos e mensagens. Impedir normalização que oculte divergência. [PENDENTE-CODIGO]

A prova DEVE vincular revisão, alvo, arquitetura, ABI, ferramenta, execução no sistema ou emulador, SHA-256 do artefato final e da suíte, conjunto completo de IDs e resultado individual. Falta de prova, hash divergente, caso omitido, ignorado ou repetido, erro inesperado, operação ausente, fallback ou regressão bloqueiam release, tag, distribuição e implantação. Compilação estática, testes do fonte, comparação parcial, mocks e resultados de outro destino não substituem a execução do pacote final. A cobertura parcial é exclusivamente de desenvolvimento. [PENDENTE-CODIGO]

O CORE DEVE manter três destinos de primeira classe. (1) TypeScript puro, também transpilado para JS, implementa soberanamente o cálculo integral, sem exigir Rust ou WASM. (2) TypeScript + WASM, distribuído como JS + WASM, usa somente o adaptador de integração e a execução soberana Rust. (3) Rust nativo usa a mesma fonte do WASM em cada SO e arquitetura. A escolha do destino antecede a chamada. Não misturar implementações ou completar uma com respostas da outra. Cada destino DEVE funcionar isoladamente e ser testado contra os mesmos casos validados antes de qualquer release. [PENDENTE-CODIGO]

Mensagens e diagnósticos do motor DEVEM ser internacionalizáveis por idioma explícito, com identificador estável e parâmetros separados do texto. Preservar as respostas históricas em pt-BR por padrão, inclusive erros e omissões, e aplicar fallback linguístico determinístico para tradução ausente ou idioma desconhecido. A localização não altera regras, unidades, estados, valores, representação decimal da ABI ou presença de campos. Rust localiza suas próprias respostas em WASM e nativo. Validar os idiomas e o fallback na suíte comum. [PENDENTE-CODIGO]

### Equivalência por dados · adendo 04 da issue #5

Conforme autorização expressa de 27/12/2026, preservar as assinaturas históricas do TS puro. WASM e nativos DEVEM receber dados equivalentes para as operações que no TS usam funções, instâncias ou esquemas. A regra e a decisão de estado são do Rust. Cada chamada deve declarar o contexto necessário e retornar o resultado observável, inclusive a ausência de valor, erro ou estado posterior. Não executar callbacks do hospedeiro. [PENDENTE-CODIGO]

Usar argumentos posicionais com números decimais textuais, frações com numerador e denominador textuais, operações de leitura, aritmética e validação discriminadas por nome, mudanças explícitas de política, valores já disponíveis ou entradas para cálculo e instantâneos ordenados do lote. O adaptador de ensaio do TS pode projetar esse contrato sobre assinaturas históricas para confrontar dados, estados e diagnósticos. O motor distribuído não pode recorrer a esse adaptador para calcular. Casos sem equivalência comprovada continuam bloqueando a entrega. [PENDENTE-CODIGO]

## Contrato único

A API TypeScript, o ES module minificado, a interface do WASM e a biblioteca nativa DEVEM expor operações equivalentes. Preservar nomes, ordem, tipos, unidades e estados de readCalculationFile(text), writeCalculationFile(inputs, metadata), projectMonth, projectedKilometerCosts, compararTurnos e das demais operações extraídas. Publicar declarações TypeScript e mapa versionado de funções, objetos, parâmetros, limites, resultados e erros por destino. Diferenças inevitáveis de ABI exigem adaptador e teste do mesmo exemplo. Manter o acesso anterior compatível. [PENDENTE-CODIGO]

Separar versão do motor, ABI e versão do documento. Preservar identificação histórica, v16, migrações aceitas, limite de 8 MiB UTF-8 e rejeição sem mutação. Não degradar decimais, frações, arredondamento na saída, ausências, distinção de zero, contexto, cobertura e proveniência. Entrada inválida DEVE devolver diagnóstico equivalente em todos os destinos. O transporte nativo DEVE delimitar tamanho, codificação UTF-8, propriedade e liberação de memória, versão e códigos de erro, sem propagar pânico através da ABI. [PENDENTE-CODIGO]

## Matriz de distribuição

Uma base Rust DEVE servir WASM e todas as bibliotecas nativas. Restringir condicionais a diferenças de plataforma e arquitetura. Compartilhar operações, validação e laços. Toda release DEVE identificar ferramenta, alvo, ABI, teste em host ou emulador, tamanho e SHA-256 por artefato. Usar nomes `lucrodebordo-core-<arquitetura>-<os>.<ext>` sob a versão da release. O manifesto DEVE mapear x86 e a designação AMD86 da solicitação à família de 32 bits, x64 e AMD64 a x86-64, sem duplicar conteúdo nem sugerir outra ABI. [PENDENTE-CODIGO]

| Destino | Alvos e entregas exigidos na respectiva plataforma |
| --- | --- |
| Web | TypeScript → JavaScript ESM otimizado, tipos, wasm32-unknown-unknown, WASM e carregador JS/TS pronto para uso. [PENDENTE-CODIGO] |
| Windows | i686, x86_64 e aarch64 com ABI MSVC, DLL e interfaces de incorporação. [PENDENTE-CODIGO] |
| Linux | armv7 hard-float, aarch64, i686 e x86_64 GNU, biblioteca .so e interfaces. [PENDENTE-CODIGO] |
| macOS | x86_64 e aarch64 Apple Darwin, biblioteca .dylib e interfaces. [PENDENTE-CODIGO] |
| Android | armeabi-v7a, arm64-v8a, x86 e x86_64 com NDK, .so por ABI ou pacote de incorporação equivalente. [PENDENTE-CODIGO] |

Conferir a [matriz do compilador](https://doc.rust-lang.org/rustc/platform-support.html) e os SDKs ao definir a versão da toolchain. Documentar exclusões técnicas por combinação, sem prometer suporte não executado. Para cada destino, comparar o comportamento final contra os mesmos vetores do motor anterior e casos de fronteira. Falta de artefato exigido, paridade ou prova de execução bloqueia a release. [PENDENTE-CODIGO]

## CDN, resiliência e aceite

GitHub Releases DEVE preservar os pacotes, manifesto, interfaces, licenças e hashes da versão. O Pages do CORE serve apenas os arquivos de navegador por caminhos imutáveis `/v<semver>/`, sem aplicativo, index.html, bibliotecas nativas ou redirecionamento para o site. Conservar todas as versões anteriormente distribuídas pelo CDN sem sobrescrever a mesma versão. Verificar HTTPS, origem permitida, MIME, CORS, importação em navegador, integridade e paridade dos bytes publicados em versão atual e anterior quando existente. [PENDENTE-CODIGO]

O carregador DEVE oferecer inicialização e chamadas diretas sem exigir integração WASM pelo consumidor. Exigir autonomia Rust e medir tempo de transferência, inicialização, conversão, chamadas repetidas, memória e tempo de cálculo em cargas equivalentes. Medir cache frio e quente. Em falha transitória, repetir leituras com limite e espera crescente. Usar cópia íntegra da mesma versão, ou nova inicialização do mesmo motor Rust validado. Não repetir mutações, aceitar bytes divergentes, misturar versões ou substituir dados válidos por resultados parciais. Esgotadas as rotas seguras, conservar o último estado íntegro, sinalizar indisponibilidade e permitir recuperação. [PENDENTE-CODIGO]

O corte DEVE preservar acesso contínuo ao site, com entrega do consumidor homologada, domínio e certificado verificados, versão anterior recuperável e teste real de retorno. Não desativar o site atual para testar o CDN. Separar publicação dos artefatos e implantação da aplicação, com conferência de revisão e conteúdo em cada destino. [PENDENTE-CODIGO]
