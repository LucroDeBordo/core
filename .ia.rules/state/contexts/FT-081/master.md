# Conciliação de 26/12/2026 · LucroDeBordo/core

Pedido do mantenedor em 26/12/2026 para executar o [prompt integral](../../requests/FT-081/request.md) com localworker quando pertinente. SHA-256 b7bbf6675e12e09757b93bb4265e61e08bfe2acaf62a51e525d6d27f84438771. Base local e remota dev/main 690f7f4d87312ffac0ab19e425bc4a253ad4f721. Sem índice de recusas. Repositório consumidor da governança. O inbox aponta a Axiotrel/governance, portanto não aplicar rótulos nem comentários lá por demandas deste produto.

## Inventário e precedência

Cinco issues abertas, sem comentários. Identidade por ID do GitHub, inclusive após renomeação. A [campanha de dezembro](../ISSUES-20261213/master.md) preserva os 39 critérios e evidências de #1–3. Revalidar na integração sem recriar as frentes.

| Origem e ID | Frentes e destino | Situação e aceite |
| --- | --- | --- |
| [#1](../../requests/ISSUES-20261213/issue-1.json) 6950375928 | 011/012, 002, 007 · aplicação, interface-resultados | ES2024 e módulos ESNext conforme §2. Repetir teclado, movimento, CPU, matriz mínima, equivalência de tabela, arquivo e A4 e neutralidade. |
| [#2](../../requests/ISSUES-20261213/issue-2.json) 6988697715 | 013/014, 003, 006 · painéis na aplicação, contratos no CORE | Preservar fixos, uso, agregação e acesso à origem. Conferir isolamento, exclusões reversíveis e reimportação. |
| [#3](../../requests/ISSUES-20261213/issue-3.json) 6988983306 | 015/016, 003–006 · custos-e-arquivo-do-calculo | CORE calcula e valida. UI cria, salva e importa. Repetir limites do retorno, incidências, recomendações com fonte, opcionais, novos registros, migração e rejeição sem perda. |
| [#4](../../requests/FT-081/issue-4.json) 7222161238 | 081/082 · premissas e aplicação, parcelas no CORE | A [captura](../../requests/FT-081/issue-4.png) corresponde às entradas periodo e mes em src/ui/planejador.js. O seletor exige pesquisarFipe e filtro separado. A FT-080 individualizou rubricas, mas o veículo conserva um nome de serviço. |
| [#5](../../requests/FT-081/issue-5.json) 7222387628 | 083/084/085 · distribuição e contrato do CORE | A divisão prevalece no destino e na publicação. Não muda fórmulas. Transferência para outro repositório depende de execução própria naquela raiz. |

SHA-256 das fontes de #4, da captura e de #5, nessa ordem, em UTF-8/LF para JSON e bytes originais para PNG.

- 99e31b470a4d761b17d036b1773ccec8844adc69f84448977ce69a252a38c404
- beb48e51b405d6988c69c54a95b377b641d705fb234da62327bb9d388cdd5f2e
- 4ec0e5920fcffa5447422fc93195f15a5516eb5271257f21b853b2acdd6e729c

As FTs 001, 008 e 010 preservam as fontes e o histórico. 002 e 009 verificam cada produto. 003–006 retêm modelo, reservas, metas, projeções, simulador e dados, separando efeitos de navegador na UI. 007 e os estudos 017–041 seguem a aplicação. 042–049 separam regras de contribuições, jornadas e projeções das respectivas vistas. 050–059 preservam histórico publicado, identidade, consentimento, acesso e busca do site. A FT-053 não autoriza ligar login. 060–080 mantêm criação, FIPE, formatação, revisão, despesas e sugestões na UI, com validação, precisão, incidência e migração no CORE. Preservar estados e adendos, inclusive óleo e filtro juntos conforme FT-078. Nenhuma validação humana presumida.

## Plano e subcontextos

Em todas as etapas valem AGENTS, RCF, fontes acima, proibição de regressão e escopo da raiz. Cada etapa entrega evidência à seguinte. Antes de código novo, validar a norma e obter autorização posterior conforme §§4–6. As tarefas 1 e 2 são normativas, as demais técnicas.

1. FT-081 concluída · Comparar componentes e explicitar requisitos acessíveis do assistente em premissas, com casos de preservação. Aceite por confronto com #4 e FT-078.
2. FT-083 concluída · Delimitar contratos, targets, compatibilidade e transição na entrada do RCF e módulo próprio. Validar rotas, vínculos e exceções contra #5. Não remover normas antes da recepção.
3. FT-082 concluída · Após 081 e autorização, aplicar à prévia e ao planejador preservado. Validar modos, fluxos equivalentes, seleção, serviço individual e múltiplo, dados antigos, teclado, leitor, contraste, responsividade e relatórios. Handoff para o repositório consumidor.
4. FT-084 concluída · Após 083 e autorização, extrair núcleo sem DOM, testar paridade de TS e Rust, produzir interfaces, matriz, manifesto e pacotes. Comparar casos válidos e inválidos, precisão, desempenho e conteúdo final.
5. FT-085 concluída · Após 082 e 084, verificar integração com aplicação externa, HTTPS e transição sem indisponibilidade. Só publicar PATCH de 0.1.14 para 0.1.15 com todos os artefatos, testes, histórico e rollback comprovados. Confrontar bytes servidos e revisão implantada. Fechamento individual após aceite.

## Base e impedimentos

Em 26/12, Node 24.24.0, npm 10.9.4, agent:verify OK e app:verify OK, 936 testes em 136 arquivos. Vite 8.3.5, JS principal 726,60 kB (232,73 gzip), CSS 79,12 kB (17,56 gzip). Aviso de chunk acima de 500 kB. SHA-256 de dist/index.html 484b776eb11148c055393d206945ae121c29ec8120b08fbf3d5360b134db34da. O login está desativado. A última release é v0.1.14. Pages do CORE está configurado para lucrodebordo.jcem.pro, o consumidor estava vazio e sem Pages. Cargo e rustc ausentes no PATH. Preservar a implantação até confirmar destino, DNS e artefatos. A simulação oficial da atualização 0.1.25 → 0.1.27 passou.

### Aceite normativo da FT-081

Governança 0.1.27 em 2a4ff6f, verificados 179 arquivos e 58 nós. [Comparação por função](componentes.md) e [requisitos da criação](../../../../_RCF/premissas.md#criação-e-revisão-sem-duplicidade--ft-081). Cobertos os quatro exemplos e a revisão transversal de #4. A consulta só começa por intenção no campo. Evitar a dupla cobrança exige conferir também o balanceamento. Sem nova biblioteca até provar ganho. O módulo preservou as linhas anteriores e passou de 15.381 a 18.953 bytes UTF-8/LF, acréscimo estimado de 893 tokens a 4 bytes/token, sem leitura adicional do índice. A alternativa de repetir regras de manutenção por tela dispersaria exceções.

FT-082 aguarda nova autorização para a prévia existente. Registrar casos e aprovação humana da versão exata e da documentação antes da UI de produção, com homologação antes de publicar. A prévia não constitui essa aprovação.

Base normativa de comparação 690f7f4, sem outra revisão aprovada informada. Leitores RCF.md, _RCF/premissas.md, mantenedores, CI e agentes. Restringir a leitura do novo contrato de distribuição à integração e manter o histórico fora da norma.

### Aceite normativo da FT-083

O [contrato de distribuição](../../../../_RCF/distribuicao.md) cobre os cinco grupos de #5. A revisão preservou todas as linhas anteriores. A entrada cresceu de 103.583 para 103.863 bytes UTF-8/LF. O módulo novo acrescentou 6.320 bytes só na rota de distribuição, estimados em 1.580 tokens a quatro bytes/token. A consulta da interface não exige essa segunda leitura. Sem medição de latência ou custo financeiro. Índice e links locais verificados, com controles de módulo órfão e destino ausente.

A família de 32 bits foi identificada como x86 para a expressão AMD86, sem inventar outra plataforma. O quadro de alvos é requisito, não evidência de compilação. As operações puras ainda residem também em src/ui e src/components. Preservar contratos durante a extração. A aplicação ainda ocupa o Pages do CORE. A autorização prévia de publicação não supre a verificação de integração, as aprovações da interface ou a autoridade sobre a outra raiz.

Retomada após autorização de código nas FTs 082 e 084. Validar ferramenta Rust e SDKs, protótipo, regressão e interoperabilidade antes de 085. Revisar estado da aprovação e do consumidor sem assumir conclusão por decurso de tempo. Nenhuma issue encerrada.

### Autorização de 26/12/2026 após 513ce3f

[Resposta literal do mantenedor](../../requests/FT-081/adendo-01.md), SHA-256 fa73f2dcb1c4592ac7e99a161f308aabc70df7e315e936c3ec59a873f0cb580c. Supre a espera descrita acima exclusivamente para o protótipo (082) e o código do CORE (084). Validar no Chrome a demonstração isolada com dados fictícios. Validar o núcleo com tipos, build de biblioteca, testes nativos, WASM e comparação do JS minificado. O site respondeu HTTP 200 e o workflow 50877935144 confirma 690f7f4. O CDN não resolveu nesta máquina.

FT-082 · [Prévia interativa](../../../../docs/ux/index.html) e [resultado](../../../../docs/ux/validacao.md). Pedido de retomada de 26/12 após mudança física do CORE. A outra raiz não recebe alterações. Aguarda aprovação da prévia e da documentação. Permanecem pendentes a implementação de UI no destino e a homologação. O trabalho de FT-084 prossegue independentemente.

### Provas na raiz core · 26/12/2026

A pasta da organização agora contém dois repositórios. O trabalho prosseguiu na raiz Git de LucroDeBordo/core após conferir histórico, origem e governança. Nenhuma escrita na outra raiz. O pedido de continuação mantém a aprovação do estudo antes de alterar a UI do produto.

FT-082 · Versão para aprovação em 0990c41, inclusive [documentação da prévia](../../../../docs/ux/validacao.md#prévia-para-aprovação--ft-082--26122026). Os quatro percursos no Chrome também passaram com uma asserção temporária de conservação de nome alterado e valor durante a troca cobrar → incluso → cobrar. A hipótese indicada pelo localworker não se confirmou. O evento que escreve a sugestão exige um clique. Não confundir o teste com aprovação humana. A produção, o repositório consumidor e o Pages permaneceram intactos.

FT-084 · [Guia, limites e provas](../../../../docs/core.md). A extração em 955e61a e a ampliação em bcc8f1b permitem compilar o ES module, testar 35 símbolos sem React e comparar 13 operações Rust em 987 vetores. Windows x86 e x64 MSVC, Windows x64 GNU, Ubuntu x64 em WSL e WASM passaram. O verificador de 371fbac conferiu tamanho e SHA-256 em 20 arquivos e inventariou 90 arquivos web. Além dos testes de ABI, os dois testes Rust e os 936 testes da aplicação passaram. O hash do HTML e os nomes de recursos de produção coincidem com a base inicial. Mantido o aviso anterior de bundle. Os resultados em loopback não autorizam adoção automática do WASM.

O verificador do RCF registrou 204 vínculos para 174 sentenças materiais após a sincronização isolada em fc738f1. Preservados os 176 vínculos anteriores. Foram recuperadas 15 lacunas históricas, uma delas pendente, além das 13 entradas novas em aberto. A validação do mapa não encerra as pendências.

Retomar a FT-084 pelas interfaces de arquivo e migração, validação, veículo, composição por contexto, ofertas, equivalência dos limites de precisão e referências explícitas. Repetir os mesmos vetores em Windows ARM64, Linux x86 e ARM, Android e macOS com SDKs e ambientes próprios. Só há prova estática nesses dez destinos. Falta testar o pacote pronto para release, licenças do runtime, memória, falhas reais de carregamento e custo completo em rede. A FT-085 depende de paridade, aprovação, homologação e continuidade do site. Nenhuma release ou issue encerrada.

### Aprovação posterior à prévia

[Autorização da UI de produção](../../requests/FT-081/adendo-02.md) para 0990c41 e sua documentação, com confirmação do tratamento consolidado das issues e da migração solicitada em #5. Plano único e execução independente em cada raiz. A aplicação ativa fica em serviço até a comprovação do consumidor. A aprovação da prévia não antecipa o aceite da entrega instalada.

### Entrega integrada em desenvolvimento · 26/12/2026

- FT-082 · 21ec4a6 aplicou a revisão aprovada em produção no código. Em 7eb8395 do [consumidor](https://github.com/LucroDeBordo/lucrodebordo/tree/7eb8395), os quatro fluxos rodaram contra o módulo de a955a66, com dados de ensaio, serviços, correções, importação, resumo e detalhamento. [Evidências e limites](https://github.com/LucroDeBordo/lucrodebordo/blob/dev/docs/integracao.md). Falta homologação do consumidor implantado, inclusive leitura assistiva.
- FT-084 · 938 testes no produto de referência. Ver [guia atualizado](../../../../docs/core.md) para a repetição dos 987 vetores, os 36 símbolos e os limites de equivalência. A matriz binária e as operações nativas continuam incompletas.
- FT-085 · a aplicação tem histórico próprio a partir da licença em c4c48a2, com migração em 422394a, b6afebf e 7eb8395. Testes locais do consumidor e falhas de rede passaram. O CORE conserva a fonte do site enquanto não há migração comprovada. O ensaio local de versões imutáveis em 66a1069 não publica arquivos. Site vigente com HTTP 200. No consumidor, Pages retornou 404 e o CDN falhou com ENOTFOUND. Não trocar CNAME, remover fontes nem divulgar v0.1.15 nessas condições.
- A consulta à organização acrescentou [lucrodebordo#1](https://github.com/LucroDeBordo/lucrodebordo/issues/1), ID 7223449904, às cinco issues de core. [Estudo](https://github.com/LucroDeBordo/lucrodebordo/tree/1571286/docs/cores) em commit exclusivo, com 48 capturas e recomendação sem aplicação ao produto. O aceite e encerramento de cada issue permanecem independentes. Preservar a validação das pendências anteriores e dos 39 critérios de #1–3 do CORE.

### Revisão da separação · 26/12/2026

[Adendo 03](../../requests/FT-081/adendo-03.md) da mesma issue #5. Preservar etapas 1–5 e os casos aceitos. As seis issues continuam abertas. Planejamento comum, entregas de código exclusivas por produto. A aprovação da UI não muda. O adendo veda a execução parcial com delegação ao hospedeiro.

1/4 · FT-083, reaberta para especificar autonomia e prova por artefato antes de ampliar a FT-084. Critério de aceite no módulo de distribuição e mapa do RCF.
2/4 · FTs 082 e 085, dependem da entrega em b5ce644. Conferir a recepção de fontes, protótipo, testes e documentação na aplicação antes de retirar a cópia do CORE em dev. Preservar o site ativo em main.
3/4 · FT-084, após 1/4. Isolar o protocolo Rust, proibir delegação, ampliar as operações e comparar o mesmo conjunto de respostas com o legado congelado, inclusive recusas e omissões.
4/4 · FT-085, após 2/4 e 3/4. Verificar os binários finais e a origem versionada com bloqueio da release na primeira lacuna. Preservar o histórico anterior e ensaiar retorno.

### Consolidação por produto · 27/12/2026

- FT-082 e issues core#1–4. A implementação aprovada em 0990c41 e integrada em 21ec4a6 passou ao [consumidor](https://github.com/LucroDeBordo/lucrodebordo/tree/83e4713). A recepção foi conferida antes da retirada das fontes React, estilos, estáticos e scripts de site desta raiz. A UI recebeu a regressão de edição, o protótipo estático e os testes da prévia. Passaram 36 testes da aplicação e 34 da prévia. Manter a homologação do site instalado, os critérios de acessibilidade e a leitura assistiva pendentes. O [estudo de cores da issue web#1](https://github.com/LucroDeBordo/lucrodebordo/blob/1571286/docs/cores/estudo.md) continua separado do estilo de produção.
- FT-084 e core#5. Em 1257fd3 restaram fontes puras de cálculo. A limpeza da distribuição, do acervo da prévia e dos geradores foi concluída até 25bbbb3. A implementação em 3f90be1 separa a integração do WASM, com rejeição de importações e sem substituição por TS. TS puro continua independente. O Rust deriva as referências da grade e compartilha o catálogo de diagnósticos com o TS. A prova em 9fca8cf confronta 1.411 casos com a955a66 e mais 159 de localização. Passaram 902 testes TS, 3 Rust, 14 de distribuição e 1.570 comparações por motor exercitado. Os 36 símbolos antigos do manifesto e 223 nomes de 50 módulos são preservados. O tipo TS puro anterior foi satisfeito em modo estrito, excluído o inicializador WASM cujo contrato mudou. Detalhes e limites em [docs/core.md](../../../../docs/core.md).
- FT-085 e core#5. O consumidor usa o hash do ESM de a955a66 em ensaio. Site anterior HTTP 200, API Pages do novo repositório HTTP 404, DNS do CDN sem resolução em 26/12. O encadeamento oficial passou na verificação dos dois produtos. Manter bloqueio até completar as interfaces Rust, comprovar o domínio de precisão, localizar os demais diagnósticos e testar os artefatos finais nos 15 destinos, inclusive os dez nativos com apenas prova estática. A liberação ainda exige montagem verificada, publicação e retorno reais e continuidade do domínio. Nenhuma issue encerrada.

### Revalidação integrada de 27/12/2026

- FT-082 e FT-085 no [consumidor](https://github.com/LucroDeBordo/lucrodebordo/blob/29577dc/docs/integracao.md). O ensaio de 8b3abf0 verificou cache adulterado ou indisponível, recuperação após rejeição, abertura offline com o CORE íntegro, quatro larguras, exportação e A4. O site anterior respondeu HTTP 200, a API Pages retornou 404 e o nome do CDN não resolveu. Faltam leitura assistiva, instalação, homologação e teste de retorno na origem.
- FT-084 no CORE. A série 3a0b2fd, 839d43c, a3f42df e b9c1b2a incorporou veículo, projeção, documentos e módulos. A [matriz e o inventário](../../../../docs/core.md) registram 3.449 comparações por alvo exercitado, 168 de 223 membros agrupados e 88 diagnósticos. Faltam 55 membros, limites e omissões, demais diagnósticos, sete execuções nativas e comprovação em todos os produtos finais. O teste integral confirmou a recusa. Sem release, migração de domínio ou encerramento de issues.
- FT-084 em a808f84. A referência histórica de omissões de veículo e despesas ampliou a suíte para 13.645 comparações por destino exercitado. A execução local passou nos dois alvos web e seis nativos exigidos, além da DLL GNU do hospedeiro. A API agrupada alcançou 172 de 223 membros e 92 diagnósticos verificados. O modo integral recusou os 51 membros ausentes. Permanecem os bloqueios dos pacotes finais e do consumidor.
- FT-084 em 1be46de. A matriz exercitada passou em 16.301 casos por destino, incluindo 2.656 novos de cabeçalhos, migrações e vínculos. O inventário de 176 membros disponíveis ainda aponta 47 ausências. O teste integral manteve o bloqueio.
- FT-082 e FT-085 em [4629677](https://github.com/LucroDeBordo/lucrodebordo/blob/4629677/docs/integracao.md). O diálogo de recuperação em b68ce53 expõe nome e descrição ao Chrome. O dado de controle persistiu sem reinicialização a cada navegação. Permanecem pendentes leitura assistiva real, validação dos artefatos finais, CDN, Pages, implantação e retorno.
- FT-085 em 449abb9. O certificado do CDN foi aprovado. Os 14 arquivos do deploy de 690f7f4 ainda estavam no CDN. O consumidor retornou 404. Por decisão do responsável, retirar a publicação legada sem restaurar a aplicação. Conferir a retirada e os módulos separadamente conforme [diagnóstico](../../../../docs/core.md). Manter a release bloqueada.
- FT-085. O responsável autorizou substituir a aplicação por um catálogo vazio. Em c6b4bae, o workflow oficial do CORE publicou somente catalogo.json e a conferência de HTTP, HTTPS e pacote passou. Site principal mantido indisponível. Sem tag ou release.
- FT-084. A [matriz de 51d5086](../../../../docs/matriz-51d5086.json) cobre os 15 alvos em desenvolvimento, 21.710 casos por destino, com 200 de 223 membros presentes. Os [23 membros pendentes](../../../../docs/core.md), precisão, limites, diagnósticos e homologação dos pacotes finais ainda bloqueiam a release. Nenhuma issue encerrada.
- FT-084. A [matriz de 388a0ac](../../../../docs/matriz-388a0ac.json) comprova 26.072 casos em cada um dos 15 destinos de desenvolvimento. Os [17 membros pendentes](../../../../docs/core.md), limites, localização e provas dos pacotes finais ainda bloqueiam a entrega. FT-085 no [consumidor](https://github.com/LucroDeBordo/lucrodebordo/blob/32c879e/docs/integracao.md) confirma o catálogo vazio e a indisponibilidade deliberada da aplicação.
- FT-084. Em 85f8947 os 17 membros passaram por equivalência autorizada sem mudar a API TS pura. A [matriz](../../../../docs/matriz-85f8947.json) registra 451.455 comparações em 15 alvos, com 85 novos casos após detectar divergências fora da suíte anterior. FT-082 e FT-085 em cfb0310 no consumidor passaram nos ensaios locais. Faltam conferência da entrega e validação da UI instalada com leitor de tela.
- FT-084 concluída com [matriz](../../../../docs/matriz-85f8947.json), release v0.1.15 e CDN, sem HTML. FT-082 e FT-085 seguem em validação. A aplicação em 6e232ec consome o ESM público. Preparo local em fb4c7a8, ZIP da UI restaurado e ensaiado localmente. Para confirmar o encerramento das issues #1–5 faltam aceite assistivo e verificação da instalação separada. Não presumir aprovação manual.

## Encerramento de 27/12/2026

O GitHub confirmou as cinco issues de origem como concluídas. A [aplicação](https://github.com/LucroDeBordo/lucrodebordo/blob/1d31c4d/docs/integracao.md) também está sem issues abertas. A avaliação cromática local continua um estudo separado. Os registros datados anteriores preservam os bloqueios de cada estágio.

| Issue | Critério e evidência de encerramento |
| --- | --- |
| [#1](https://github.com/LucroDeBordo/core/issues/1) · FT-012 | A [matriz das três primeiras issues](../ISSUES-20261213/master.md) cobre os 15 critérios de apresentação e os 12 de cada uma das duas seguintes. A repetição no site confirmou navegação, redução de movimento, quatro jornadas, exportação, reimportação e igualdade dos indicadores em A4. |
| [#2](https://github.com/LucroDeBordo/core/issues/2) · FT-014 | A suíte cobre isolamento de contexto, ativação, edição, remoção e rubricas vinculadas. A composição instalada reconciliou R$ 3.861,76 com o total e permitiu abrir o seguro pelo agregado. |
| [#3](https://github.com/LucroDeBordo/core/issues/3) · FT-016 | Custos fixos, por uso e extraordinários, reposicionamento, cobertura, armazenamento e migrações conferidos pela matriz, pelos testes da aplicação e pelos casos do CORE. O documento exportado em produção foi reimportado nas três larguras verificadas. |
| [#4](https://github.com/LucroDeBordo/core/issues/4) · FT-082 | Protótipo 0990c41 aprovado. A [validação](https://github.com/LucroDeBordo/lucrodebordo/blob/1d31c4d/docs/ux/validacao.md) inclui a [escuta com Narrador](../../../../docs/validacao-assistiva.md), FIPE real, período único, múltiplos serviços e cobertura sem cobrança adicional. |
| [#5](https://github.com/LucroDeBordo/core/issues/5) · FT-084/085 | [Matriz de 15 alvos](../../../../docs/matriz-85f8947.json), domínios distintos, releases independentes, 104 arquivos do CDN e 18 da UI verificados. No domínio da aplicação, TS e WASM concordaram em projeção, falha de leitura e diagnóstico em inglês. |

A [implantação](https://github.com/LucroDeBordo/lucrodebordo/actions/runs/52146461999) e a [recuperação](https://github.com/LucroDeBordo/lucrodebordo/actions/runs/52146778014) usaram o mesmo pacote verificado. A versão imediatamente anterior do site estava indisponível por decisão expressa. O ensaio de retorno comprovou a restauração da primeira versão independente com sete respostas válidas e sem divergência nos arquivos. Não há versão anterior desacoplada para um teste de troca entre versões.
