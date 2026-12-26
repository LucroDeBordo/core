# Validação do estudo e plano para o relatório

[Galeria e roteiro de reprodução](README.md) · FT-018 · 18/12/2026

## FT-060 a FT-062 · Criação guiada

21/12/2026 · [Contrato](../../_RCF/premissas.md#criação-guiada) · [Regras e cálculos](../../src/ui/veiculo.ts) · [Roteiro interativo](criacao.mjs) · [Intercâmbio](../../src/ui/arquivo.ts)

Em **Novo**, escolha a origem. Confira os dias de trabalho nas premissas. Segunda a sexta já vêm marcadas. Para o mês completo, a escala aparece na conferência mesmo sem comparar jornadas. Ajustar os dias nessa tela mantém os totais do mês. Para redimensionar uma projeção gravada, use **Semana de trabalho** em Jornadas.

Em **Veículo**, informe preço e rendimento no mesmo ciclo. Para recarga externa e combustível combinados, informe a fração dos km atribuída à eletricidade. A consulta opcional da [Parallelum v2](https://deividfortuna.github.io/fipe/v2/) envia código e variante, sem placa. Confirme o modelo, ano e preço sugeridos. A resposta só é oferecida se a competência coincidir. Digitar o valor ou o modelo cancela a consulta pendente. O teste no navegador simula as respostas e a falha de rede. A conferência separada da API pública verificou CORS, código, variantes e preço em dezembro de 2026.

Em **Custos**, informe tarifa por km ou valor e intervalo por troca. Para seguro, licenciamento e IPVA, declare valor e período ou justifique a não incidência. Confira as sugestões antes de usá-las. O veículo vale para os perfis do documento. Os opcionais pertencem ao perfil selecionado. **Revisar custos essenciais** abre a mesma ficha depois de criar. O envelope `planejador-veiculo-1` mantém a v16 interna, a grade, os vínculos de km, a escala e as contribuições. Os envelopes anteriores mantêm o caminho anterior.

### Evidência local

- Primeiro foi exercitado o estudo isolado no commit a502e10. Após a integração, o gerador restaurou a fonte comum. O aviso de recálculo prematuro no topo da ficha foi removido e as telas foram verificadas de novo.
- `node docs/ux/criacao.mjs` percorreu cancelamento, retorno, dias vazios, 23 dias úteis ou 8 de fim de semana em dezembro, medição confirmada, FIPE, custo por ciclo, não incidência, edição de opcionais e bloqueio de zero. Com 1.200 km, a energia custou R$ 240 no elétrico, R$ 456 no híbrido com 40% dos km elétricos e R$ 600 nos dois casos a gasolina. Resumo e orçamento detalhado coincidiram. Edição de pneus, recálculo, gravação, abertura e relatório mantiveram o vínculo.
- Chrome local, `node docs/ux/auditoria.mjs`, 320, 390, 768 e 1366 px em ambos os temas. Sem ocorrência detectada, A4 de uma página. Os 33 testes do estudo passaram. Não houve sessão com usuários ou leitor de tela real.
- Node 24.24.0, `npm run app:verify`, TypeScript, ESLint, 930 testes, build e seis recursos verificados. Aviso do Vite sobre tamanho do JavaScript principal (686,54 kB minificado). `node scripts/conferir-site.mjs --desenvolvimento` reproduziu R$ 288,82, R$ 938,24, R$ 1.587,65 e R$ 2.237,06 com o mesmo total de custos discriminado em rubricas. A reabertura conservou a jornada de 6 h. O build de produção local foi testado até a barreira de login da FT-053. Nenhuma publicação.

## FT-039 a FT-041 · Assistente por jornada e auditoria

A [matriz de revisão](auditoria.md) registra alterações, cenários verificados e limites. O [roteiro reproduzível](auditoria.mjs) usa perfis descartáveis. Os resultados abaixo correspondem às respectivas revisões anteriores.

## FT-038 · Premissas por fonte · 19/12/2026

Estudo local em [index.html](index.html), sem implantação. Regenerar com Node 24 e `node docs/ux/gerar.mjs`. O [adaptador visual](premissas.js) usa o [cálculo decimal](premissas.ts) via oficina.tsx. O gerador verifica os pontos de integração do editor mensal. A entrada do TypeScript identifica a extensão para evitar resolução pelo script clássico de mesmo nome.

- `node --test docs/ux/premissas.test.mjs` passou em dez casos, inclusive remoção de cada entrada exigida em 4 bases × 6 fontes de km × 4 de repasse. Houve aviso de detecção automática de ESM. Passaram também o TypeScript estrito com `--allowImportingTsExtensions --noEmit` na entrada do estudo e os 913 testes do produto.
- Chrome local automatizado, com salário simulado e dados de teste. Conferidos painéis em larguras de 320, 390, 768 e 1366 px, temas claro e escuro e ausência de transbordamento horizontal nos fluxos exercitados. Sem validação em aparelhos físicos.
- Período com 750 km e R$ 1.500 em cinco dias. Em vinte dias a prévia trouxe 3.000 km e R$ 6.000. Dias nulos e trinta dias em fevereiro bloquearam a aplicação. Verificados retorno à origem, cancelamento, sinal de desatualização e recálculo.
- Lote com três corridas, 25 km e R$ 55. A projeção para 90 corridas levou 750 km, R$ 1.650 e a origem ao JSON, conferido pelo leitor do motor. Médias de 10 km e R$ 23 para 70 corridas dispensaram quantidade histórica. A tela também alertou sobre diferença entre cinco horas observadas e jornada de seis horas.
- Conferidos consumo sem repasse, combinação com repasse por km, hipótese de iniciante e criação com preço e rendimento próprios. A estimativa do assistente dura até a aplicação ou o fechamento. A justificativa persiste como texto e não reconstitui o formulário de origem.

## FT-032 · Dispositivo pessoal

A [escolha de permanência](../../_RCF/identidade.md#ft-031--permanecer-conectado-em-dispositivo-pessoal) usa no estudo somente a chave `estudo-ft032:pessoal` em localStorage, com início e revisão do aviso. A seleção ainda pendente de aceite fica na aba. Os marcadores são fictícios e editáveis por scripts. Não os usar como credencial no produto.

| Teste no Chrome 159 com perfil isolado e BCB simulado | Resultado |
| --- | --- |
| Opção desmarcada, recusa e recarga antes do aceite | Nenhum acesso duradouro. A recarga antes de aceitar preservou apenas a escolha pendente. |
| Fechar o processo do navegador e reabrir o mesmo perfil | Acesso direto com o mesmo prazo. A nova revisão solicitou apenas o aviso e preservou a data inicial. |
| Sair e esquecer com duas abas abertas | Uma falha de limpeza simulada bloqueou o acesso. Após nova tentativa, as duas abas exibiram a entrada. Nova abertura do navegador manteve a conta desconectada. |
| Prazo de 30 dias alcançado, data futura ou inválida | Registro descartado e entrada pública. |
| Escrita persistente bloqueada | Aviso da limitação, continuidade na aba e recarga sem nova entrada. |

Antes de integrar o SDK, testar em HTTPS com origem isolada. Confirmar ausência de migração automática, identidade e vínculo do aceite, revogação, troca de usuário, restauração do histórico, limites de armazenamento, falhas de limpeza e concorrência entre abas. O ensaio da prévia em arquivo local não comprova autenticação.

## FT-030 · Retomar o acesso

A [regra da FT-029](../../_RCF/identidade.md#ft-029--retomada-segura-na-mesma-aba) atualiza a FT-028. A prévia usa a chave `estudo-ft030:etapa` em sessionStorage. Ela representa a etapa de um único perfil fictício e, após aceite, a revisão do aviso. Editar esse estado pode mudar a tela da prévia. Ele não comprova autenticação e não serve de modelo para validar uma sessão Firebase.

| Ensaio no Chrome 159 | Resultado observado |
| --- | --- |
| Recarregar antes do aceite | Retorno ao aviso. Recusa seguida de recarga voltou à entrada. Nenhuma consulta ao BCB. |
| Simular revisão anterior | Somente o novo aviso apareceu. O aceite atualizado sobreviveu a três recargas do relatório e uma de custos. Uma consulta salarial interceptada em todo o ensaio. |
| Outra aba independente, saída confirmada ou registro ilegível | Entrada pública. Sem dados do planejador antes da liberação. |
| Falha ao limpar a sessão gravada | O estudo bloqueou o planejador e avisou que não confirmou a saída. Ao liberar o armazenamento e tentar novamente, voltou à entrada. |
| Bloquear sessionStorage | Aviso sobre a perda de continuidade. Uso em memória até recarregar. |

No aplicativo futuro, testar restauração pelo SDK na origem isolada, renovação de token sem perda de aceite, revogação, troca de conta, revisão inválida, falha de limpeza e histórico do navegador. Confirmar que uma preferência forjada não permite acesso sem a sessão válida. A prévia não cobre esses testes de integração.

## FT-028 · Entrada obrigatória e privacidade

O [fluxo vigente](../../_RCF/identidade.md#ft-027--acesso-gratuito-e-aviso-essencial) substitui a identificação opcional da FT-026. A [demonstração](conta.js) controla as etapas em memória. A consulta do Banco Central foi interceptada com uma resposta de teste. A verificação de interface não comprova autenticação real.

| Ensaio no Chrome 159 | Resultado observado |
| --- | --- |
| Entrada e aviso | 13 larguras de 320 a 1440 px. Aviso também em tema escuro com fonte a 125%, sem rolagem horizontal. Sobre acessível antes da entrada e no menu da conta. |
| Recusa e falhas | Escape repetido manteve a entrada disponível. Escape durante a espera cancelou a tentativa. Recusa voltou à entrada. Janela bloqueada, cancelamento e falta de conexão não liberaram o planejador. |
| Link direto para o relatório | Conteúdo e folha de impressão indisponíveis antes do aceite. Sem consulta salarial ou gravação do orçamento antes da liberação. Após aceite, a rota abriu o relatório. Prova analítica com uma página A4. |
| Isolamento e saída | Nenhuma chamada ao provedor. Nome fictício ausente no JSON. Cancelar a saída preservou o acesso. Confirmar voltou à entrada. Só o cache salarial apareceu em localStorage. Uma única consulta em duas entradas no mesmo navegador. |

Na integração futura, validar o projeto Spark sem faturamento em domínio autorizado, expiração, troca de conta, perda da sessão, retorno pelo histórico e falha ou indisponibilidade da biblioteca. Testar versão do aviso, ações inequívocas, recusa mesmo com categoria essencial ativa, dados gravados e limpeza. Reexaminar os limites do plano, a privacidade e as licenças dos pacotes efetivamente adotados.

## FT-024 · Identidade visual

1. Em [identidade.css](identidade.css), ajuste os matizes de marca, iluminação, vegetação e alerta. O seletor raiz contém Mata e o atributo `data-paleta="iris"` seleciona a segunda opção. Os papéis semânticos definem as superfícies, textos, ações, gráficos, estados, sombras, cena e impressão. As configurações de cor ficam nessa fonte. Os componentes consomem variáveis.
2. Após uma alteração, execute `node docs/ux/gerar.mjs`. A [arte-base](estrada.base.svg) recebe as mesmas variáveis no SVG gerado para cada opção. Uma imagem de fundo externa não herda as variáveis da página. Os literais de entrada no adaptador Sass identificam estilos de terceiros ou da aplicação já existentes e os convertem em papéis do estudo. A geração acusa uma cor inesperada no Sass compartilhado ou uma referência sem definição. Não edite os derivados à mão.
3. Use **Editar dados → Aparência**. Mude a identidade, a luminosidade e a redução de movimento separadamente. Confira foco, confirmação, avisos, estados positivos e negativos, gráfico de custos, calendário, painel de reservas, menu, papel e ilustração. A aparência não faz parte do cálculo nem da autenticação. A versão impressa mantém o fundo claro.
4. Para adoção futura, importar os papéis diretamente nos componentes. O adaptador que traduz literais serve apenas para não modificar a aplicação durante o estudo. A entrada no estudo é simulada.

No Chrome 159, a razão entre luminâncias relativas dos pares de cor computados foi medida pela fórmula (L mais clara + 0,05) ÷ (L mais escura + 0,05). O quadro registra o mínimo em cada grupo de amostras.

| Identidade | Texto e ação | Contorno sobre superfície e fundo |
| --- | ---: | ---: |
| Mata clara | 5,28 | 3,66 |
| Mata escura | 5,27 | 5,22 |
| Íris clara | 6,39 | 5,02 |
| Íris escura | 6,79 | 4,53 |

A amostra abrange texto principal e secundário, ação, texto sobre ação, seleção, aviso, lucro, déficit e cartão sobre cor sólida. A inspeção visual complementou o ensaio na ilustração. Não constitui certificação de acessibilidade. A prova detalhada continuou em uma página A4 após a troca para Íris escura. Os [critérios](../../_RCF/identidade.md) também registram as fontes de segurança e custo.

## FT-022 · Matriz configurável e leitura em A4

A [norma vigente](../../_RCF/cenarios.md) define o comportamento futuro. O [protótipo](index.html) mantém sua própria grade em memória. Os registros abaixo desta seção sobre v16, 18 contextos e cinco etapas documentam verificações anteriores.

- No Chrome 159, a grade de 36 contextos reproduziu R$ 243,15, R$ 1.621,00 e R$ 3.242,00 para a amostra. O exemplo de 6 h, alterado para 125%, mostrou meta de R$ 2.026,25. Com 7,5 h e 50% adicionados, a grade de 60 combinações sobreviveu à reabertura. Foram testados armazenamento local, exclusão com confirmação, última opção protegida, duplicatas, relações órfãs e ciclo incompleto.
- O estudo aceita até 12 opções por eixo e duas casas decimais, até 99.999% por meta. São limites de demonstração. Novos cruzamentos ficam sem receita até o preenchimento. O arquivo [estudo-cenarios-1](arquivo.ts) isola os dados experimentais da v16. A importação de v16 preserva os identificadores e troca a duração curta. As entradas mensais não são extrapoladas.
- O navegador obteve R$ 1.621,00 de dezembro de 2026 diretamente do SGS 1619. Com respostas controladas, recarga e conversores compartilharam a referência válida. Data futura, 30 dias, outro mês, valor negativo, origem divergente e conteúdo ilegível exigiram nova consulta. Sem rede, a amostra permaneceu disponível. A referência consultada não substitui a salva sem confirmação.
- A síntese e o detalhamento couberam em uma página A4 cada, com margens de 15 mm, na amostra de 36 contextos. A prova analítica inclui despesas por item, indicadores por quilômetro, equivalentes por período e limites de corrida. Um ensaio com 49 despesas fixas e uma variável usou três páginas. Sem campos de edição na folha. Larguras verificadas de 320 a 1280 px nas duas apresentações. O relatório anterior do produto continua em duas páginas.
- Sem alterações no aplicativo ou em dist. TypeScript, lint e os 911 testes da base em 133 arquivos passaram. Esses testes da base continuam verificando a v16. Os ensaios do protótipo são distintos.

## Edição e atualização dos resultados

Verificação dos adendos 2 a 4 no Chrome local. As quatro seções couberam em 19 larguras de 320 a 1440 CSS px, incluindo 385 px e os limites da lista de larguras abaixo. Seis painéis também foram verificados em 320, 390 e 820 px. No menor tamanho, a fonte raiz a 125% manteve o documento dentro da janela. Ao dispensar uma dica com Escape, o editor ficava fechado junto com ela. Após a correção o primeiro Escape fecha só a dica.

| Ação | Resultado conferido |
| --- | --- |
| Alterar uma entrada e descartar | O editor avisa desde a primeira alteração. Descartar restaura o estado anterior. |
| Aplicar e navegar | O aviso **Resultados desatualizados** acompanha a prévia em Resumo, Jornadas, Custos e Relatório. A troca de jornada e o download preservam a pendência. |
| Cancelar o cálculo ou falhar por falta de dados de retorno | O aviso permanece. A impressão pelo navegador mostra uma orientação no lugar dos números. |
| Calcular com dados válidos | A barra avança após validar, projetar os dois objetivos de cada jornada e conferir o resultado escolhido. São cinco etapas com 480 ms de pausa cada para demonstração. Só o sucesso libera a folha e dispensa o aviso. |
| Salvar, abrir e salvar novamente | Os dados do JSON v16 coincidiram. O arquivo inválido `{}` e o cancelamento da substituição preservaram o rascunho. |
| Filtrar, desativar, remover e restaurar | O filtro muda a lista. A desativação e a remoção confirmada retiram a despesa do cálculo, preservando a possibilidade de recuperação. |

Na [amostra editada](exemplos/custos.json), a retirada do dízimo devolve R$ 482,00 ao saldo de R$ 1.842,00. Garagem de R$ 80,25 por quinzena, oito horas de estacionamento a R$ 7,25 e recorrência de R$ 240,00 ao ano descontam R$ 160,50, R$ 58,00 e R$ 20,00 por mês. Restam **R$ 2.085,50**. A reabertura recuperou o valor quinzenal. Em **Novo**, o caso independente de R$ 5.000,00 com 1.700 km, 6,8 km/L, R$ 4,00/L e dízimo ativo resultou em R$ 3.500,00.

## Valor e período

Ensaio com uma cobrança de R$ 80,00 por período. Os equivalentes mensais são arredondados para exibição. A unidade informada no editor continua disponível ao reabrir o arquivo.

| Entrada | Equivalente mensal | Representação em v16 |
| --- | ---: | --- |
| Diária | R$ 2.400,00 | Diária, 30 dias por mês |
| Semanal | R$ 342,86 | Semanal, 30 ÷ 7 semanas por mês |
| Quinzenal | R$ 160,00 | Mensal, valor × 2 |
| Mensal | R$ 80,00 | Mensal |
| Bimestral | R$ 40,00 | Anual, valor × 6 |
| Trimestral | R$ 26,67 | Anual, valor × 4 |
| Semestral | R$ 13,33 | Anual, valor × 2 |
| Anual | R$ 6,67 | Anual, 12 meses por ano |

Nos quatro períodos adaptados, o nome guarda a origem legível, como em `Garagem · Quinzenal R$ 80,25`. O editor confere a correspondência com o total gravado antes de recuperar a entrada. O sufixo ` · Recorrente` separa recorrências dos demais fixos. Editar esses sufixos em outro programa pode perder a identificação. É uma convenção do estudo. Nenhuma extensão do formato publicado foi introduzida.

## Verificação conjunta · FT-020

Na base de desenvolvimento com Node 24.24.0, TypeScript da aplicação e da entrada do estudo, ESLint e 911 testes em 133 arquivos passaram. No Chrome headless, as quatro rotas foram verificadas em 19 larguras entre 320 e 1440 px, incluindo os 18 contextos da amostra, e as sete ferramentas em 320, 390, 820 e 1280 px. A abertura do seletor não empurra o formulário para baixo. A interface fechada mede cerca de 62 px no celular de 390 px. Escape fechou Sobre e restaurou o foco no rodapé.

O BCB retornou 1621.00 para dezembro de 2026 na consulta real feita pelo navegador. Os testes incluem referência vencida, duplicada, inválida e rede indisponível. Teste do modo híbrido nas duas interfaces com R$ 9.000 de receita, R$ 4.500 de custos e R$ 500 de compromissos, tributáveis informados separadamente em R$ 6.000 e desconto simplificado. Separados R$ 295,91, saldo R$ 3.704,09, diferença de IR descoberta R$ 98,63. Editar a reserva desfez a revisão. Na amostra vinculada, R$ 100 adicionais reduziram o saldo escolhido de R$ 1.842 a R$ 1.742. Salvar localmente no protótipo gravou apenas a chave com prefixo do estudo.

Comparação em modo de impressão com 180 mm de largura útil, ciclo de 10 km e 30 min. A pilha ocupou 966 CSS px de altura. Composição e limites em paralelo, com a comparação abaixo, ocuparam 824 CSS px na segunda medição, economia aproximada de 15%. O ajuste incluiu espaçamentos e aumento da fonte da comparação. As duas provas finais da demonstração têm uma página cada. No [aplicativo](mockups/aplicativo.pdf), o detalhamento e os equivalentes permaneceram em duas páginas. Conferir a [composição](mockups/app-1.png) e a [avaliação de corridas](mockups/app-2.png). Renderização com Poppler e contagem com pypdf. Listas extensas podem continuar em páginas seguintes.

### Reprodução dos arquivos locais

Com as dependências instaladas, execute `node docs/ux/gerar.mjs` na raiz. O [gerador local](gerar.mjs) compila a demonstração com [catálogo próprio](catalogo.ts), [cache](referencia.ts) e [leitura](leitura.tsx). A resolução desses módulos se limita ao pacote do estudo. O comando não escreve em dist.

Conferir [motor.js](motor.js), [licenças](LICENCAS.md) e [oficina.css](oficina.css). O inventário Vite das duas entradas confirmou dez pacotes. Os avisos locais de React, React DOM, Scheduler, Decimal.js, Fraction.js e Valibot são lidos dos pacotes instalados. Os símbolos de Fluent, Bootstrap via Iconify, Font Awesome e Lucide usam o [catálogo e avisos de ícones](../../src/assets/icon-licenses.txt). A [tela Sobre](../../src/components/About.tsx) os expõe offline. A compilação da aplicação foi feita em memória e exercitada diretamente no navegador, com cerca de 155 kB de JavaScript gzip. Não houve deploy.

## Verificação visual inicial

Os registros desta seção descrevem a primeira versão. Na ampliação, o preço do veículo passou a ser compartilhado e as quantidades por uso são definidas por perfil. As provas de impressão a seguir já refletem essa mudança.

Windows, Node 24.24.0, Playwright do ambiente e Chrome 159.0.8154.110 em modo headless, via arquivo local. Dados e ativos próprios da demonstração. O navegador não requisitou recursos externos. Para repetir, abrir o arquivo, usar o modo responsivo, seguir o roteiro e comparar com as capturas na mesma largura.

| Região | Observação e critério | Resultado após ajuste |
| --- | --- | --- |
| Resumo, cabeçalho a 320 px com fonte 125% | O botão de configurações ultrapassava a borda em 20 px. | Comprimir a identificação da marca por largura disponível resolveu o excesso. [Captura](mockups/ampliado.png) |
| Celular a 390 px, navegação | A captura de página inteira sobrepunha a barra fixa às linhas abaixo da dobra. O foco precisava ficar visível na rolagem. | Usar captura da janela, reservar espaço no fim e rolar o controle focado. Em 22 avanços por Tab no resumo, nenhum alvo de conteúdo ficou atrás da barra. [Celular](mockups/celular.png) |
| Ajuda do lucro, 320 px | Escape fechava o diálogo, mas a devolução de foco reabria a dica. | Suprimir a dica ao fechar. Testados foco, abertura por Enter, Escape, permanência ao mover o ponteiro e toque emulado a 390 px com densidade 2. [Ajuda](mockups/ajuda.png) |
| Editor e custos | O diálogo móvel ocupava altura excessiva. | Ajustar à altura do conteúdo. Preço zero mantém o editor aberto, Escape restaura o foco, R$ 5,00 atualiza só o perfil escolhido. [Editor](mockups/edicao.png) |
| Folha A4 | Barras fixas, rolagem e tema podem vazar para impressão. | A folha usa o mesmo objeto da tela e uma composição própria. Conferência visual dos dois PDFs renderizados com Poppler e extração com pypdf. |

As quatro seções passaram pela verificação de largura do documento e dos contêineres em 320, 360, 375, 390, 430, 540, 720, 721, 768, 820, 864, 900, 1024, 1088, 1089, 1152, 1280 e 1440 CSS px. No resumo, fonte raiz a 125% também em 320, 390, 820 e 1280. A largura de 320 representa o espaço disponível a 400% em 1280. O ensaio variou a janela e a fonte, sem acionar zoom físico do sistema.

No desktop, nenhum controle visível do resumo mediu menos de 44 CSS px de altura. A abertura do painel levou 190 ms pela configuração CSS. A preferência interna removeu a animação e a emulação de movimento reduzido foi usada nas capturas. Contrastes calculados por luminância relativa dos pares sólidos de texto secundário, saldo positivo e negativo ficaram entre 5,37 e 7,82 para 1 nos dois temas. A verificação amostral não equivale a certificação de acessibilidade.

## Paridade do orçamento

Em cada perfil e jornada, confrontar o lucro do cartão com o da folha e os dois saldos da linha selecionada com os dois saldos da tabela de objetivos. Conferência automatizada de 18 combinações de perfil, jornada e objetivo. Em seguida imprimir com fundos desativados e sem cabeçalhos do navegador. Cada PDF ocupou uma página A4 retrato, 594,96 × 841,92 pontos, com margem CSS de 15 mm. O texto continuou selecionável.

| Perfil equilibrado | Repasse | Deduções | Lucro | Margem |
| --- | ---: | ---: | ---: | ---: |
| [6 h/dia a R$ 4,00/L](mockups/relatorio.pdf) | R$ 4.820,00 | R$ 2.978,00 | R$ 1.842,00 | 38,2% |
| [8 h/dia a R$ 5,00/L](mockups/ajuste.pdf) | R$ 5.940,00 | R$ 3.765,00 | R$ 2.175,00 | 36,6% |

## Onde o redesenho pode afetar a impressão

Referências da revisão `91cbb36`. São riscos para a migração futura. As provas acima exercitam o orçamento do protótipo.

| Ponto de integração | Risco e teste de aceite |
| --- | --- |
| [Orçamento condicional](../../src/components/ScenarioExpenseOverview.tsx#L34) e [seletores de orçamento](../../src/_offer-report.scss#L84-L96) | A classe `budget-report` depende de `contextReturn`. Uma camada extra entre o painel e o relatório pode ocultar o orçamento inteiro. Testar a presença e a ausência do contexto e conferir que só o orçamento selecionado aparece quando disponível. |
| [Detalhes e última coluna](../../src/_offer-report.scss#L90-L92) | A impressão oculta `details` e a última célula de cada linha de despesas. Mover um total para um painel retrátil ou reordenar a coluna de ações pode eliminar valores do papel. Comparar as rubricas e o total com os painéis abertos e fechados. |
| [Oferta](../../src/components/OfferReport.tsx#L14-L26) e [estrutura do simulador](../../src/_offer-report.scss#L105-L112) | Se a oferta migrar para uma janela fora de `.offer-simulator`, os seletores podem esconder o resultado. Imprimir uma oferta após um orçamento e verificar que os indicadores da corrida aparecem sozinhos. |
| [Seleção e limpeza](../../src/components/print-report.ts#L2-L15) | O tipo de relatório fica no elemento raiz até `afterprint` ou erro. Cancelar a prévia, trocar de aba interna e imprimir o outro tipo. Conferir a remoção do atributo e a restauração dos controles. |

## Ordem proposta para adoção futura

1. **Preservar as entradas.** Adaptar a navegação ao cabeçalho global, à barra de arquivos e aos editores existentes. Manter identidade, competência, seleção, origem, pendências e retorno ao controle editado. Reservar acesso à avaliação de ofertas. Não levar as amostras nem a aritmética do protótipo para o produto.
2. **Compartilhar a projeção.** Usar os dados de [ScenarioExpenseOverview](../../src/components/ScenarioExpenseOverview.tsx) e [MonthlyProjection](../../src/components/MonthlyProjection.tsx) para tela e papel. Conferir extraordinárias ativas, coberturas, vínculos e retornos sem duplicar parcelas. Distinguir exclusão, zero, dado ausente e resultado desatualizado. Preservar o arquivo restaurável completo.
3. **Preservar os dois relatórios.** [printReport](../../src/components/print-report.ts) distingue orçamento e [oferta](../../src/components/OfferReport.tsx). Os [estilos de impressão](../../src/_offer-report.scss) dependem dos ancestrais e de seletores de filhos diretos. Ao inserir painéis, testar os dois destinos antes de mudar a hierarquia. Garantir que recolher um painel não retire linhas do papel e que cancelar a impressão restaure o estado. Manter 15 mm, cabeçalhos repetidos, títulos junto às linhas e quebras entre registros.
4. **Liberar só após validação própria.** Comparar tela, reabertura JSON, PDF e papel em casos de dados incompletos, cenário extenso, duas ou mais páginas, temas e troca de perfil. Repetir com leitor de tela, aparelhos reais, Safari/iOS, Firefox e Edge. Medir custo de bundle e confirmar compreensão com motoristas. A demonstração não cobre esses aceites nem altera a publicação.

## FT-036 · Integração

Rodada local de 18/12/2026 · base ac75bdb · [contrato](../../_RCF/evolucao.md). As seções anteriores documentam etapas históricas. Os ensaios abaixo se referem ao build integrado e ao estudo isolado. O acesso do estudo é fictício.

| Recorte auditado | Divergência ou risco | Resultado e reprodução |
| --- | --- | --- |
| FT-001, 002, 008–010, TODO | Artefato estático e referência histórica misturados na avaliação | Conferir o manifesto e as asserções de scripts/verify-dist.mjs. A publicação exclui estudo, dados de teste, controles de simulação de identidade e biblioteca experimental. A planilha histórica não foi modificada. |
| FT-003 a 005, 011–016 e 019–022 | Horas e objetivos fixos na aplicação antiga, relatório editável, destino de seleção ambíguo | Exemplo Equilibrado de 6 h e 1S com R$ 4.820,00 de repasse, R$ 2.978,00 de deduções e R$ 1.842,00 de lucro. A grade 4 × 3 × 3 aparece em 12 linhas do relatório. Alterar 15 para 20%, conferir aviso de pendência e relatório bloqueado. Recalcular, baixar e reabrir o JSON. |
| FT-006, 015–016 e 034 | Vínculos legados, UTF-8 inválido, arquivo com data impossível ou sem opção válida | O adaptador conserva o conteúdo v16 em document e o catálogo em grid. Casos de migração e rejeição em src/ui/arquivo.test.ts. O cadastro original salvou e listou o cálculo no navegador. |
| FT-007, 017–018 e 023–024 | Telas e ícones separados no produto antigo | Cotejo do resumo em 390 e 1280 px, Íris escura em tablet de 820 px. Quatro destinos e sete ferramentas testados em 320, 360, 390, 480, 720, 768, 820, 1024, 1280 e 1440 px sem rolagem horizontal da página. Síntese e análise do exemplo em uma página A4 cada, sem formulário no relatório. |
| FT-025 a 034 | Login obrigatório anterior e aceite repetido | Chrome 159. Recusa e Escape mantiveram o bloqueio. Recarregar após o aceite preservou o acesso sem solicitar Firebase. A troca de revisão inválida e a retirada exigiram nova decisão. Bloqueio do armazenamento permitiu sessão efêmera. Com login exigido em teste local, sem origem válida, o relatório e a consulta permaneceram bloqueados. |
| FT-035 | Rascunho descartado e acervo compartilhado no estudo anterior | Trocar Ana por Rui, verificar a lista vazia e retornar a Ana. Recuperar seleção e nome, baixar JSON, simular 20 cópias, cota indisponível e corrupção. [Biblioteca](mockups/acervo.png) e [salvamento](mockups/salvar-opcoes.png). Apenas para dados fictícios. |

No orçamento novo de dezembro com repasse de R$ 4.000, 1.700 km e etanol a R$ 4/L, o resultado de R$ 2.600 passou a R$ 2.440 com limpeza de R$ 80 por quinzena. A referência de teste usa a série 1619 com resposta controlada para medir requisições. A consulta independente ao [BCB](https://api.bcb.gov.br/dados/serie/bcdata.sgs.1619/dados/ultimos/3?formato=json) retornou HTTP 200 e 1621.00 em dezembro de 2026.

Node 24.24.0, verificação da governança, TypeScript, ESLint, 913 testes em 134 arquivos, build Vite e seis recursos no manifesto. O arquivo principal ficou em 615,56 kB (192,68 kB gzip), com aviso de tamanho do Vite. O módulo de login separado, 35,60 kB gzip, só é solicitado no modo autenticado com configuração. O SDK modular evita manter os outros serviços do metapacote. Versões travadas de @firebase/app 0.16.8 e @firebase/auth 1.13.13 (Apache 2.0), vanilla-cookieconsent 3.3.1 (MIT). npm audit --omit=dev retornou zero avisos no recorte instalado.

A revisão local não comprova login Google de ponta a ponta, revogação remota, compatibilidade em todos os navegadores ou todos os critérios históricos das FTs. Para ativação, testar popup, saída entre abas, expiração e recuperação com projeto e domínio autorizados. Não há segredos ou conta de produção cadastrados no repositório.

### Verificação do GitHub Pages

Em 18/12/2026 o [workflow 50411396153](https://github.com/LucroDeBordo/core/actions/runs/50411396153) publicou [a71e018](https://github.com/LucroDeBordo/core/commit/a71e01804527a84ae6391865df1f6d4d3595c123) em [uber.jcem.pro](https://uber.jcem.pro/). Resultado success nas etapas de build e implantação. A abertura sem parâmetros e a consulta por revisão devolveram HTTP 200 e o mesmo SHA-256 do HTML, `35da4a59674b2508b9b40c3c4fb82b2e778302784b6e210f60088b9b3563172e`.

O pacote github-pages 17277835771 teve SHA-256 `b0994ea840645b3a03089a72a8f44ea5051efdc4b7f3a18d66ccd765d7358626`, igual ao digest do GitHub. Os oito arquivos servidos coincidiram byte a byte com o conteúdo do pacote, incluindo JavaScript principal e Firebase. Esses dois arquivos e o HTML que referencia o principal diferiram do build Windows local. A verificação da implantação usou o artefato do runner.

No Chrome 159, sem interceptação de rede, o aceite liberou o exemplo de R$ 1.842,00. A recarga aproveitou a única consulta ao BCB, que indicou R$ 1.621,00 para 2026-12. A matriz de dez larguras passou nos quatro destinos e nas sete ferramentas, sem erros de página ou de requisições observadas. Conferidos também troca de meta para 20%, bloqueio até recálculo, download e reabertura do JSON, Sobre e impressão em uma folha A4 nas duas variantes do exemplo.

## FT-043 · Dízimo e oferta no estudo local · 20/12/2026

[Regras](../../_RCF/dizimo.md) · implementação 40b4857. A comparação aberta no Chrome partiu de 6 horas, 120 km e repasse líquido de R$ 240 por dia. Para 20 dias a R$ 40/h e 20 km/h, com etanol a R$ 4/L, 6,8 km/L, fixos de R$ 1.010 e manutenção vinculada aos km totais, o resultado foi o seguinte. Valores em R$ por mês, sem oferta, imposto simulado ou outros encargos adicionais. Arredondamento para exibição.

| h/d | km | Repasse | Etanol | Manutenção | Dízimo | Lucro |
|---:|---:|---:|---:|---:|---:|---:|
| 4 | 1.600 | 3.200 | 941,18 | 480 | 320 | 448,82 |
| 6 | 2.400 | 4.800 | 1.411,76 | 720 | 480 | 1.178,24 |
| 8 | 3.200 | 6.400 | 1.882,35 | 960 | 640 | 1.907,65 |
| 10 | 4.000 | 8.000 | 2.352,94 | 1.200 | 800 | 2.637,06 |

- `node docs/ux/gerar.mjs` e `node --test docs/ux/pacto.test.mjs docs/ux/premissas.test.mjs docs/ux/jornadas.test.mjs` passaram nos 20 testes. Quatro casos sobre o motor gerado incluem prejuízo, fator nulo, persistência e rejeição de adulterações.
- Chrome em 390 px. O exemplo original de R$ 4.820 recusou 101%, manteve dízimo de R$ 482 e, com oferta de 2,5%, mostrou R$ 120,50 e lucro de R$ 1.721,50 em uma página A4. Oferta mensal de R$ 100 com dízimo desligado resultou em R$ 2.224. Retirar a oferta e religar o dízimo restaurou R$ 1.842.
- No cálculo novo com oferta fixa de R$ 100, cada lucro acima diminuiu em R$ 100. Em 6 h o detalhamento mostrou 2.400 km e R$ 720. A prévia manual de 1.000 km mostrou R$ 300 e o vínculo restaurou R$ 720.
- `node docs/ux/auditoria.mjs 320 390 768 1366` passou nos dois temas e a impressão do exemplo ocupou uma página em cada execução. Após isolar a cópia dos custos de exemplo da grade anterior, a execução final no Chrome confirmou as quatro jornadas visíveis, as três metas por jornada e a seleção de 6 h. A produtividade constante é hipótese, sem garantia de repetição. O site publicado não recebeu a extensão.

## FT-045 · Comparação de contribuições

Em 20/12/2026 o Chrome exibiu a comparação do estudo 7864699 com 6 h selecionadas, quatro jornadas visíveis e todas as metas preenchidas. Dados da FT-043, acrescentando 5% de oferta sobre o mesmo repasse que o dízimo de 10%. Mantidos os custos e a hipótese de produtividade constante. Cada linha adicional varia somente a premissa indicada. Lucro mensal em reais.

| Condição | 4 h/d | 6 h/d | 8 h/d | 10 h/d |
|---|---:|---:|---:|---:|
| 20 dias, R$ 40/h, 20 km/h, R$ 4/L e 6,8 km/L | 288,82 | 938,24 | 1.587,65 | 2.237,06 |
| 15 dias | −35,88 | 451,18 | 938,24 | 1.425,29 |
| R$ 5/L | 53,53 | 585,29 | 1.117,06 | 1.648,82 |
| R$ 30/h | −391,18 | −81,76 | 227,65 | 537,06 |
| 8 km/L | 430,00 | 1.150,00 | 1.870,00 | 2.590,00 |

A jornada de 6 h gera R$ 4.800 de repasse. Deduzir R$ 1.010 de fixos, R$ 720 de manutenção, R$ 480 de dízimo, R$ 240 de oferta e etanol de 2.400 ÷ 6,8 × 4. O saldo arredondado é R$ 938,24. As alternativas não são somáveis. O resultado não inclui imposto simulado, encargos ou reservas adicionais não informados.

### Desempenho local

Chrome sem janela em 1366 × 900, exemplo original, meta de 100%, mesmo perfil, 36 execuções por operação descartando 5 de aquecimento. Medições com performance.now em ms. A navegação inclui seleção, reconstrução da tela e persistência síncrona, sem aguardar pintura. O recálculo completo foi medido uma vez por versão, com a janela de progresso.

| Operação | Antes mediana / p95 | Depois mediana / p95 |
|---|---:|---:|
| Projetar 4 jornadas × 3 metas | 6,8 / 13,7 | 4,8 / 6,5 |
| Alternar jornada | 10,5 / 16,7 | 3,1 / 3,6 |
| Recálculo com progresso, amostra única | 2.954,1 | 572,8 |

O maior ganho de tempo percebido decorre da redução de pausas. As medições dependem de máquina, carga e versão do navegador. Nenhuma garantia de latência em outros dispositivos.

### Verificações

- `node --test docs/ux/pacto.test.mjs docs/ux/jornadas.test.mjs docs/ux/premissas.test.mjs` passou nos 27 testes. Referência independente em centavos para 60 combinações, comparação com cálculo isolado, arredondamento de meio centavo, integridade de arquivos e isolamento de perfis. O Node avisou da detecção automática de módulo em TypeScript.
- `node docs/ux/auditoria.mjs 320 390 768 1366` passou em claro e escuro, com 54–55 telas ou estados e 282–290 controles distintos pela classificação do script. Conferidos cancelamento e bloqueio de impressão pendente. Testes adicionais no Chrome confirmaram prévia, aplicação de 12 combinações, troca de perfil e meta, recuperação após recarga e relatório de 6 h em uma folha A4 com a oferta.
- Produto de referência sem mudanças. `app:typecheck`, `app:lint` e `app:test` passaram, incluindo 913 testes em 134 arquivos. A cobertura automatizada do estudo é separada da suíte do aplicativo. A avaliação de usabilidade por pessoas e a verificação em dispositivos físicos permanecem abertas.

## FT-047 · Semana de trabalho

[Contrato](../../_RCF/jornadas.md#semana-de-trabalho) · 20/12/2026 · estudo 41f53e5. A sugestão inicial de segunda a sexta é editável. Um plano existente mantém sua seleção. A ordem visível é Dom, Seg, Ter, Qua, Qui, Sex, Sáb.

- `node --test docs/ux/semana.test.mjs docs/ux/jornadas.test.mjs docs/ux/pacto.test.mjs docs/ux/premissas.test.mjs` passou nos 33 testes, incluindo todas as 127 combinações não vazias em 24 competências, fevereiro bissexto, dias inválidos, escala sem dias efetivos, cadastro anterior e arquivo adulterado.
- Em dezembro de 2026 há 23 datas de segunda a sexta. A 6 h, 120 km e R$ 240 por dia, são 138 horas, 2.760 km e R$ 5.520 antes das deduções. Para reproduzir os 20 dias do exemplo anterior foram indicadas três folgas extras. O relatório então mostrou 120 horas, 2.400 km, repasse de R$ 4.800 e lucro projetado de R$ 938,24, com dízimo de R$ 480 e oferta de R$ 240. O relatório sintético ocupou uma página A4. A ferramenta de demanda indicou 120 horas.
- A troca para sábado e domingo sem folgas levou a 8 dias, 48 horas, 960 km e R$ 1.920. O prejuízo de R$ 230,71 persistiu após recarga. A previsão mantém produtividade diária e compromissos mensais da simulação.
- `node docs/ux/auditoria.mjs 320 390 768 1366` passou em claro e escuro, com cancelamento, controle de alcance, seleção inicial e cinco cores de legenda iguais aos respectivos arcos. Após ajuste de espaçamento, conferência adicional a 320, 360, 390, 768 e 1366 px sem estouro horizontal no assistente. Remover todas as marcações exibiu orientação, escolher só domingo e voltar preservou a escolha. Testes no Chrome, sem estudo presencial com usuários.

## FT-049 · Integração ao aplicativo 0.1.14

O produto usa diretamente os módulos de src/ui. As adaptações de texto do estudo foram substituídas pelas mesmas funções tipadas e pela geração dos scripts clássicos a partir do controlador do aplicativo. O calendário orçamentário anterior de quatro dias agora usa os mesmos cinco dias iniciais da semana sugerida. As referências da v16 continuam disponíveis para migração.

- `npm run app:verify` passou com 914 testes em 134 arquivos, tipos, lint e conferência da distribuição. `npm run agent:verify` verificou o consumidor. O Vite informa um aviso de tamanho do JS principal.
- `node --test docs/ux/*.test.mjs` passou em 33 casos. `node docs/ux/auditoria.mjs 390 768 1366` percorreu ambos os temas no Chrome. Por tema, 57 telas e estados e 308 controles em cada largura menor, 56 e 300 na maior, sem problemas detectados e com uma página A4 no exemplo.
- `node scripts/conferir-site.mjs` requer Playwright e Chrome de validação. Exercita o build de produção, aceite após recarga, projeção, download, reabertura e recálculo do JSON, navegação e impressão. Para 120 km, R$ 240, 6 h, 23 dias úteis menos 3 folgas em dezembro de 2026 e custos do exemplo com dízimo e oferta de 5%, os lucros mensais nas jornadas de 4, 6, 8 e 10 h são R$ 288,82, R$ 938,24, R$ 1.587,65 e R$ 2.237,06. O teste de uma folha é específico deste cenário.

## FT-050 e FT-051 · Publicação estável 0.1.14

Em 20/12/2026, o [workflow de release](https://github.com/LucroDeBordo/core/actions/runs/50651407985) publicou [v0.1.14](https://github.com/LucroDeBordo/core/releases/tag/v0.1.14) em d7d9a80. O primeiro disparo falhou na leitura do YAML antes de iniciar o job. A correção preservou a versão. A finalização oficial retirou somente o arquivo de gatilho. O comando `npm run publish` acionou o [Pages](https://github.com/LucroDeBordo/core/actions/runs/50651549189) sobre a400098. A implantação verificou o hash do HTML público.

- Quatro anexos baixados por API e conferidos por SHA-256 contra os hashes do GitHub. O manifesto relaciona os dois ZIPs, as notas e a revisão da tag. Os 13 arquivos públicos em [uber.jcem.pro](https://uber.jcem.pro/) conferiram com o manifesto. O índice interno do Vite não entra nesta contagem.
- `node scripts/conferir-site.mjs --publicado` confirmou em Chrome a entrada, o aceite após recarga, os quatro lucros da FT-049, o ciclo de JSON e o relatório de uma folha A4 em 390, 768 e 1366 px. A prova usa o modo público padrão. Não foi necessário um provedor de login.
- O HTML servido contém título, descrição, URL canônica, instruções de indexação, JSON-LD, imagens Open Graph e cartão amplo. As três URLs sem parâmetros retornaram HTTP 200 e image/jpeg. A composição quadrada foi diagramada separadamente. Verificação de entrega não comprova indexação por buscadores nem a escolha de recorte ou cache de cada rede social.

## FT-053 · Comparação pública e preparo do login

Em 20/12/2026 o Chrome abriu a instalação pública 0.1.14 com 6 h, 120 km e R$ 240 por dia, cinco dias semanais em dezembro de 2026 e três folgas extras. Os 20 resultados abaixo, em R$ líquidos por mês, coincidiram até o centavo com o cálculo independente e com os testes de escala e oferta. Cada linha adicional altera apenas um parâmetro da base. A referência usa o repasse proporcional às horas × 0,85, menos R$ 1.010 e menos a distância mensal × (R$ 0,30 + preço por litro ÷ km/L).

| Cenário | 4 h | 6 h | 8 h | 10 h |
| --- | ---: | ---: | ---: | ---: |
| 20 dias, etanol a R$ 4, 6,8 km/L | 288,82 | 938,24 | 1.587,65 | 2.237,06 |
| 15 dias | −35,88 | 451,18 | 938,24 | 1.425,29 |
| Etanol a R$ 5 | 53,53 | 585,29 | 1.117,06 | 1.648,82 |
| Repasse de R$ 180 em 6 h | −391,18 | −81,76 | 227,65 | 537,06 |
| 8 km/L | 430,00 | 1.150,00 | 1.870,00 | 2.590,00 |

O build com login ativo e sem configuração permaneceu bloqueado em #jornadas, inclusive após Escape, em 390, 768 e 1366 px. Sem consulta ao Banco Central. O verificador de publicação retornou 1, como esperado. O modo de desenvolvimento local repetiu os quatro valores da base, JSON e A4 nas três larguras. A entrada real no provedor, a persistência entre recargas e a saída dependem do cadastro Firebase do mantenedor. A versão pública ainda não exige login.

## Assistente publicado em 21/12/2026

A [implantação de f208b4f](https://github.com/LucroDeBordo/core/actions/runs/50843865898) confirmou a integridade do HTML no [domínio do produto](https://lucrodebordo.jcem.pro/). A autorização temporária do §14 de evolução mantém o aviso obrigatório e o cálculo local. A ativação do login Google continua pendente.

O comando `node scripts/conferir-site.mjs --publicado --parallelum` passou no Chrome. Em 390, 768 e 1366 px o aviso resistiu a Escape, sem chamadas prévias ao BCB ou à Parallelum. A escala inicial marcou cinco dias por semana. Em dezembro de 2026 os 23 dias previstos com três folgas resultaram em 20 dias trabalhados. As quatro saídas da base acima coincidiram. A reabertura do JSON e o A4 de uma página passaram nas três larguras.

Em 390 px a consulta voluntária do código 001004-9, ano 1998 a gasolina, retornou o Fiat Palio EX 1.0 mpi 2p por R$ 7.434,00 na tabela 339 de novembro de 2026. O campo permaneceu vazio até a confirmação. A alteração posterior para R$ 7.500,00 foi identificada como manual.

## Campos, guias e despesas do veículo · FT-067 a FT-071

Em 21/12/2026 a prévia foi exercitada no Chrome em 320, 390, 768 e 1366 px. A leitura do campo de repasse confirmou 1.234.567,89 durante a digitação e seis casas na colagem. As dicas abertas com o teclado ficaram no plano superior e dentro da janela. A tecla Escape dispensou a dica e manteve o editor. As abas visitadas preservaram valores e bloquearam a conclusão enquanto a FIPE estava vazia.

Com 1.200 km e repasse de R$ 4.600,00, o teste de combustão aplicou a taxa manual de 6% sobre R$ 7.508,00 e dez retornos de dois km a R$ 1,20/km. As deduções adicionais de R$ 37,54 e R$ 24,00 levaram o lucro de R$ 3.134,00 a R$ 3.072,46. O híbrido usou R$ 24/h durante dez retornos de cinco minutos. O híbrido com recarga aplicou os 5% sugeridos. O elétrico preservou o resultado sem os dois opcionais. A revisão no painel avançado e a reabertura do JSON passaram nos quatro fluxos.

A API pública da Parallelum entregou a mesma cotação de novembro de 2026 pela marca 21, modelo 530 e pelo código 001004-9, variante 1998-1. A referência de novembro de 2025 exigiu assinatura. A base anterior pode ser informada pelo motorista, com redução limitada a zero em caso de valorização.

## FT-073 · Precificação e criação em um preenchimento

O Chrome percorreu as quatro motorizações em 320, 390, 768 e 1366 px, com temas claro e escuro. A escala determina os dias da semana típica e a duração principal fica visível quando serve de hipótese. São comparadas quatro jornadas e três metas em cada um dos três perfis independentes. Um clique calcula a grade. Conferidos o lucro, o custo por km, o rateio de fixos, o repasse de equilíbrio, a meta e a reabertura. O valor de equilíbrio considera as deduções no próprio piso. No celular os indicadores ficam em duas colunas e o repasse tem linha própria.

O preenchimento do veículo usa uma via por vez. A [orientação de abas do W3C](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/) fundamenta as setas e o foco. Avaliados [IMask](https://imask.js.org/guide.html) e [AutoNumeric](https://docs.autonumeric.org/) para números. O editor nativo já controla precisão e vírgula explícita. Estender a entrada em centavos preserva colagem, correção e a mesma leitura no arquivo, sem manter um segundo analisador. A busca usa o catálogo Parallelum já adotado.

Conferidos valor venal, aproximação pela FIPE, troca de incidência e edição manual. Referências de [IPVA](https://www.bibliotecajuridica.sp.gov.br/ipva-2026-veja-datas-de-pagamento-e-como-obter-desconto/) e [licenciamento](https://www.bibliotecajuridica.sp.gov.br/licenciamento-2026-ja-esta-disponivel-em-sp-pagamento-antecipado-evita-pendencias/) restritas à hipótese paulista de 2026. A [faixa de seguro](https://www.vivaxcorretora.com/quanto-custa-seguro-motorista-aplicativo) orienta a pesquisa de cotação e não preenche um prêmio fictício.

### Semáforo · FT-073

O trio abre o resumo e acompanha a seleção. No Chrome, 320 e 390 px mostram os três valores sem rolagem lateral. Na simulação com 20% de km fora do cartão mudam os dois pisos, mantendo o custo por km rodado. Rejeição de 100%, sinalização de base não confirmada e ocultação dos valores ao editar foram exercitadas nas quatro larguras. O estado temporário da prévia será substituído pelo parâmetro opcional da grade no produto.
FT-073 · As cinco referências aparecem juntas a 320 px. Conferidos pisos horários para 48 e 138 horas de conexão, estabilidade na troca da fração de km da oferta e igualdade de tela e relatório após reabertura.
FT-073 · Relatório em leitura. As quatro sínteses de teste cabem em uma página A4. Detalhamento com doze linhas para a meta escolhida e ensaio de lucro insuficiente. A estimativa adicional não pressupõe preço ou demanda disponíveis.

## Composição de custos · FT-076

A lista abre antes das guias de cadastro e mantém as mesmas cores do gráfico. Os controles de edição abrem o veículo, as obrigações, os ajustes ou o lançamento correspondente. Em Chrome, a soma dos itens fechou com o cartão no exemplo anterior e nos quatro tipos de veículo em 320, 390, 768 e 1366 px. Conferidos troca de jornada, filtro, edição de pneus, dízimo, energia e acesso a recorrentes, encargos e avulsos. As 33 verificações do estudo passaram. A exposição das mesmas parcelas no detalhamento do orçamento e na leitura analítica depende da ligação com o motor tipado.

## Despesas sugeridas e troca conjunta · FT-079

Chrome em 320, 390, 768 e 1366 px, quatro motorizações. Conferidos preço em branco, inclusão e revisão da prestação, suspensão da depreciação e retorno à escolha anterior, desistência de estacionamento, bloqueio de reserva genérica, pneu com alinhamento e filtro de óleo avulso, aviso de cobertura e edição dos pneus. O protótipo conserva o nome do serviço em memória e simula o arquivo anterior na reabertura. Persistência do nome e relatório dependem do motor tipado. Passaram as 34 verificações, inclusive os valores da amostra antiga em arquivo de teste independente.

## Despesas individualizadas no motor · FT-080

Passaram 936 testes do produto e 34 da prévia. Chrome em 320, 390, 768 e 1366 px com conferência de reabertura, custo por distância adicional, nome do serviço no relatório e resumo em A4. Auditoria de 57 telas em 390 px nos dois temas. A compilação local foi verificada em 390, 768 e 1366 px com a busca real da Parallelum no primeiro fluxo. A demonstração inicial sem a rubrica genérica de R$ 486 mostra R$ 2.328 de lucro hipotético. O teste de arquivo anterior conserva R$ 1.842. Nenhum desses valores constitui recomendação de preço.

## Prévia para aprovação · FT-082 · 26/12/2026

A versão deste commit da pasta docs/ux é uma demonstração. A UI de produção continua vinculada à implementação anterior. O gerador preserva premissas.js como fonte do estudo até a aprovação. O motor da demonstração admite uma escolha explícita de serviço já incluído ou ausente. Arquivos com essa extensão não se destinam ao produto anterior.

| Fluxo | Alteração e prova local em Chrome |
| --- | --- |
| Período | Sete acessos. Um acesso para dia, semana, mês ou outro período. Validados escala, dias observados e aplicação dos totais do mês. Os botões identificam o destino de avanço. |
| FIPE | Lista nativa pesquisável no próprio campo, chave por código, resposta tardia descartada e alternativa manual. Simulação de modelos homônimos, marca trocada, vazio e falha de rede. A 320 px o rótulo Marca quebrava no meio. Após mover o rótulo para cima do campo, a nova captura mostrou a palavra inteira. |
| Manutenção | Pastilhas, alinhamento e balanceamento simultâneos, remoção individual, cobertura sem preço, recálculo e reabertura. O serviço coberto fica fora das parcelas. Não há rateio arbitrário. |
| Regressão | 34 testes de domínio da prévia. criacao.mjs com elétrico a 320, híbrido plug-in a 390, híbrido a 768 e combustão a 1366 px. auditoria.mjs nos dois temas e quatro larguras, 57 telas e 309 controles até 768 px, 56 telas e 301 controles a 1366 px. Uma página no teste de impressão de resumo. |

Aprovação visual e homologação de produção estão em aberto. A matriz automatizada não comprova comportamento de leitor de tela, outros motores, aparelhos físicos, interação com usuários ou serviço FIPE real. Conferir a lista nativa nesses contextos antes da adoção.
