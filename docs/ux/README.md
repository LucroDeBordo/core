# Lucro de Bordo · Estudo de interface

As capturas históricas mantêm o nome da época. O [guia de marca](../marca/README.md) apresenta as versões oficiais da Dobra e o estudo original.

**Quanto sobra no mês se eu mudar de jornada?** O resumo relaciona essa decisão ao repasse previsto, aos custos e às metas de lucro. A mesma escolha acompanha a consulta das despesas e a impressão.

Abra [index.html](index.html) no navegador a partir da cópia local, mantendo os arquivos da pasta juntos. A demonstração funciona sem instalação ou servidor. A consulta automática do salário mínimo requer internet quando não há referência válida em cache. Há uma referência documental para 2026. No GitHub, use as imagens e os PDFs abaixo. O produto publicado permanece separado.

[Pesquisa e bibliotecas](pesquisa.md) · [Critérios do protótipo](../../_RCF/prototipo-responsivo.md) · [Verificação e migração](validacao.md)

## Vale a pena dirigir mais duas horas?

O [assistente](mockups/origens-estudo.png) começa com o que você conhece. A [auditoria do estudo](auditoria.md) registra o que foi verificado e os limites dos testes. A galeria de versões anteriores serve de histórico. Os controles atuais estão no HTML local.

| Resultado no celular | Histórico por duração | Conferência das jornadas |
| --- | --- | --- |
| ![Resumo e margem](mockups/resumo-revisao.png) | ![Dias e horas por grupo](mockups/registro-turnos.png) | ![Comparação com seleção de destinos](mockups/jornadas-revisao.png) |

1. **Origem** · Escolha **Novo** para começar do zero ou **Premissas** para editar a jornada selecionada. Para reaproveitar seus totais, escolha **Partir do mês atual**. Ajuste a explicação de termos conforme sua familiaridade.
2. **Dados** · Informe o mínimo pedido pela fonte. Com registros de vários dias, use **Tenho vários registros** e agrupe os dias de duração igual. Não repita dias entre grupos. Some os repasses já descontadas as taxas da plataforma e inclua km vazios e tempo de espera.
3. **Conferência** · Para simular outras jornadas, informe o tempo conectado quando solicitado. Compare as estimativas, marque apenas os horários desejados e confirme. **Calcular** atualiza o orçamento e libera o relatório.

Por exemplo, 120 km e R$ 240 em 6 horas equivalem a 20 km/h e R$ 40/h. Mantendo esse ritmo por 20 dias, a projeção de 8 h/d dá 3.200 km e R$ 6.400 de repasse. Esse valor ainda terá os custos e as deduções do contexto. Se houver medições de 8 h/d no histórico, elas têm prioridade sobre a extrapolação. [Ver modelos e limites](../../_RCF/jornadas.md).

As projeções aplicadas são independentes. Se mudar dias, jornada, produtividade ou outra premissa, revise a seleção e projete de novo. A quantidade por perfil só acompanha a projeção se você marcar **Usar os km de cada jornada** na despesa por km. Confira também combustível, dízimo e grupos excluídos.

### Semana de trabalho

No assistente, **Escolher dias da semana** começa ativo nas projeções por dias. A ordem é **Dom · Seg · Ter · Qua · Qui · Sex · Sáb**. O padrão sugerido é de cinco dias, de segunda a sexta. Marque outra combinação ou desative a opção e informe diretamente o total do mês. Folgas extras são ausências nos dias marcados. Feriados não são deduzidos automaticamente.

Para mudar uma projeção, abra **Jornadas → Semana de trabalho**. Confira o mês, a prévia do lucro e a abrangência da mudança. O painel usa a base de produção anterior. Quando ela não está registrada, informe quantos dias geraram os totais. Aplique o mesmo ajuste em conjunto somente se a base informada servir para todos os destinos sem escala. Para editar o mês da amostra, use **Ajustar dados** no assistente.

A projeção supõe o mesmo ritmo diário. Os custos por km vinculados acompanham a distância. Fixos do mês e quantidades manuais continuam com os valores cadastrados. A contagem do mês civil substitui a aproximação semanal do orçamento para essa projeção. [Regras de calendário](../../_RCF/jornadas.md#semana-de-trabalho).

### Dízimo e oferta

Em **Jornadas → Dízimo e oferta**, escolha a combinação atual, todas as jornadas da meta ou todas as jornadas e metas já calculáveis do perfil. Use **Ver impacto** para comparar o lucro antes e depois na meta selecionada. O alcance ampliado também substitui contribuições personalizadas nas demais combinações indicadas. Cancele para manter o orçamento ou aplique e recalcule. [Veja as simulações e medições](validacao.md#ft-045--comparação-de-contribuições).

Em **Novo → Conferir novo cálculo**, a opção **Usar custos do exemplo** traz R$ 1.010 em fixos, manutenção de R$ 0,30 por km da jornada e etanol de R$ 4,00/L a 6,8 km/L. O exemplo original continua com quantidades manuais por perfil. Use **Opções avançadas → Usar em todas as metas** para preencher também as demais metas das jornadas selecionadas no novo cálculo.

Em **Editar dados → Dízimo e outros ajustes**, o dízimo ligado corresponde sempre a 10% do repasse líquido após retenções da plataforma, antes das despesas. **Incluir oferta / pacto** começa desligada. Escolha reais por mês ou percentual desse mesmo repasse. As duas contribuições são independentes. Confira a jornada e a meta no cabeçalho antes de aplicar e recalcule para atualizar o relatório. [Critérios e fórmulas](../../_RCF/dizimo.md).

[Comparação no tablet](mockups/tablet-jornadas.png) · [Orçamento no desktop](mockups/painel-orcamento.png) · [Ferramentas no celular](mockups/ferramentas-compactas.png)

## Como chegar às premissas

Abra **Premissas** no resumo ou escolha **Novo**. Comece pelo que você conhece e combine uma fonte de quilômetros com uma de repasse do mesmo período. Para quem ainda não tem histórico, **Ainda não rodei** oferece um roteiro de medição e uma simulação marcada como hipótese.

| Escolha da fonte | Médias e projeção mensal |
| --- | --- |
| ![Escolha de fonte no celular](mockups/premissas-fontes.png) | ![Projeção de 70 corridas no tema escuro](mockups/premissas-medias.png) |

Se você consumiu R$ 45 de combustível a R$ 4,50/L e mediu 8 km/L, a distância estimada é de 80 km. Ainda falta saber o repasse. Veja a [prévia parcial no desktop](mockups/premissas-consumo.png). Use apenas o que foi consumido no trabalho.

**Revisar** mostra os totais do mês e a memória da estimativa. Volte para corrigir a origem ou aplique e recalcule. O JSON conserva os totais e a justificativa em texto. Para alterar manualmente, escolha **Revisar valores atuais** e atualize a justificativa. As medidas da amostra não modificam a demanda, o veículo ou o calendário. [Mínimos e fórmulas por fonte](../../_RCF/premissas.md).

## Biblioteca e rascunho · somente no protótipo

Experimente **Ana Martins** e **Rui Costa** na entrada simulada. Use só dados fictícios. O protótipo guarda o último cálculo aplicado por perfil e o recupera como prévia. Recalcule antes de imprimir. Sair preserva cópias. O navegador pode limpar ou restringir o armazenamento. A separação entre perfis na interface não oferece sigilo contra quem controla o dispositivo.

| Escolha do destino | Biblioteca deste perfil |
| --- | --- |
| ![Baixar ou salvar no navegador](mockups/salvar-opcoes.png) | ![Nome, data, identificação e exclusão](mockups/acervo.png) |

Use **Abrir** para escolher arquivo ou biblioteca. **Salvar** oferece download com o nome escolhido ou uma de até vinte cópias locais, conforme o espaço disponível. O nome abaixo da barra também abre a biblioteca. Em conflito, baixe o JSON antes de substituir ou excluir qualquer cópia. O cadastro anterior de **Arquivos** é independente. O produto mantém esse cadastro, sem a biblioteca experimental nem a retomada automática do cálculo.

## Entrada e privacidade

[![Entrada do Lucro de Bordo no desktop](mockups/iniciar-estudo.png)](index.html)

1. Selecione **Entrar na demonstração**. O perfil fictício de Ana Martins permite testar a experiência sem fornecer credenciais. **Sobre e privacidade** fica disponível mesmo antes da entrada.
2. Confira o aviso. **Recusar e sair** volta à entrada. **Aceitar e continuar** abre o planejador e libera a consulta salarial. Em **Testar outros estados**, experimente cancelamento, janela bloqueada ou falta de conexão.
3. Abra **AM** para rever a privacidade e sair. Salve o rascunho antes de confirmar a saída. Os arquivos locais continuam no dispositivo. Recarregar na mesma aba mantém a entrada e o aceite válidos.

**Experimente recarregar.** Antes do aceite, você volta ao aviso. Após o aceite, a seção atual abre diretamente. Para simular uma mudança de versão, selecione **Testar outros estados → Sessão ativa com aviso atualizado** na entrada. O [novo aviso](mockups/aviso-atualizado.png) aparece sem pedir nova identificação. Se o navegador bloquear o armazenamento da sessão, a prévia avisa que a recarga pode exigir nova entrada.

A [sessão da aba](../../_RCF/identidade.md#ft-029--retomada-segura-na-mesma-aba) continua sendo o padrão. Em dispositivo compartilhado, deixe a opção de permanência desmarcada e use **Sair da conta** ao terminar. O navegador pode restaurar abas fechadas.

| Entrar | Conferir o aviso | Conta |
| --- | --- | --- |
| ![Entrada no celular](mockups/entrada.png) | ![Aviso essencial](mockups/privacidade.png) | ![Perfil fictício no menu](mockups/conta.png) |

[Tablet em tema escuro](mockups/entrada-tablet.png) · [Aviso no desktop](mockups/privacidade-desktop.png) · [Falha de conexão](mockups/conta-falha.png) · [Conta no desktop](mockups/conta-desktop.png) · [Sobre e privacidade](mockups/sobre-privacidade.png)

O uso é gratuito. Os cálculos rodam no navegador, sem coleta de orçamentos ou estatísticas. A prévia simula as [integrações previstas](../../_RCF/identidade.md#ft-027--acesso-gratuito-e-aviso-essencial) com Firebase Authentication e vanilla-cookieconsent. A tela Sobre separa essas previsões dos créditos e das licenças dos componentes em uso.

### Permanecer conectado em dispositivo pessoal

Marque **Permanecer conectado** antes de simular a entrada. Após o aceite, feche o navegador e abra novamente o protótipo no mesmo perfil e endereço. A sessão e o aceite podem ser retomados por até **30 dias**. A opção vale para todos que usam o perfil. A navegação privada e a limpeza dos dados podem interromper a retomada.

| Escolha opcional | Aviso personalizado | Prazo e saída |
| --- | --- | --- |
| ![Permanecer conectado marcado](mockups/entrada-pessoal.png) | ![Duração e privacidade](mockups/aviso-pessoal.png) | ![Menu com data limite](mockups/conta-pessoal.png) |

No menu **AM**, confira o limite e selecione **Sair e esquecer** para encerrar o acesso nas abas deste perfil. Salve os rascunhos de todas as abas antes de confirmar. Os cálculos já salvos continuam no dispositivo. O [prazo do estudo](../../_RCF/identidade.md#ft-031--permanecer-conectado-em-dispositivo-pessoal) não se renova com o uso nem com a revisão do aviso.

## Resumo do mês

![Resumo no desktop com lucro, decomposição dos custos e doze comparações](mockups/desktop.png)

## Identidade visual

Em **Editar dados → Aparência**, alterne entre Mata e Íris e combine com o tema claro ou escuro. A escolha vale para esta página e não muda os dados do orçamento.

| Mata clara | Mata escura | Íris clara | Íris escura |
| --- | --- | --- | --- |
| ![Mata clara](mockups/mata-claro.png) | ![Mata escura](mockups/mata-escuro.png) | ![Íris clara](mockups/iris-claro.png) | ![Íris escura](mockups/iris-escuro.png) |

[Íris no desktop](mockups/iris.png) · [Painel de reservas](mockups/iris-gestao.png) · [Fonte da paleta](../../src/ui/identidade.css) · [Validação](validacao.md#ft-024--identidade-visual)

O tema escolhido na entrada também se aplica ao resumo e aos editores. Recarregar repõe o tema inicial e tenta retomar o rascunho aplicado.

## Cenários e relatório de leitura

Em **Cenários**, ajuste as jornadas e os percentuais. O painel mantém ao menos uma opção em cada grupo. O seletor mostra 15% · 0,15S, 100% · 1S e 200% · 2S. Um S equivale a um salário mínimo. A nova matriz começa com quatro jornadas e três metas em cada um dos três perfis. As entradas de 3 h dos arquivos antigos passam para 4 h. Revise o repasse e o percurso antes de recalcular.

| Gerenciar cenários | Editar o ciclo | Consultar os limites |
| --- | --- | --- |
| ![Jornadas e metas](mockups/cenarios.png) | ![Quilômetros e minutos](mockups/ciclo.png) | ![Limites sem formulário](mockups/leitura.png) |

Use **Cenários → Ciclo de referência** para informar a distância e o tempo. Para retirar a simulação, limpe os dois campos. Depois de aplicar, use **Calcular → Relatório**. Alterne entre a síntese e **Ver detalhamento**. A folha é somente para leitura, inclusive em tela.

[![Proposta de uma página A4 com os 36 resultados](mockups/analitico.png)](mockups/analitico.pdf)

[Proposta analítica em A4](mockups/analitico.pdf) · [Critérios de cenários](../../_RCF/cenarios.md) · [Amostra de 36 contextos](exemplos/cenarios.json)

## Ferramentas e gestão financeira

[Comparação com o produto, fontes e fórmulas](ferramentas.md) · [Relatório resumido em duas colunas](mockups/relatorio.pdf) · [Referência anterior do aplicativo · duas páginas](mockups/aplicativo.pdf)

Em **Mais ferramentas**, toque no nome da seção no topo para trocar de painel. No desktop, escolha uma aba. As alterações do orçamento valem após **Aplicar** e exigem recálculo. O exemplo já considera um ciclo de 10 km e 30 minutos. Use **Sobre** no menu de edição ou no rodapé para consultar autoria, repositório e licenças.

| Acesso compacto | Ferramentas | Oferta |
| --- | --- | --- |
| ![Reservas e provisões](mockups/gestao.png) | ![Seletor de seção](mockups/menu.png) | ![Simulação de corrida](mockups/oferta.png) |

[Demanda e capacidade](mockups/demanda.png) · [Sobre e atribuições](mockups/sobre.png) · [Critérios compartilhados](../../_RCF/gestao.md)

## Crie ou abra um cálculo

- **Novo** abre um orçamento independente para o perfil selecionado, com a grade padrão e a meta de 1S. Confira a jornada principal sugerida com base na duração informada ou no padrão de 6 h/d. Para incluir etanol, informe preço e rendimento. Em **Opções avançadas**, escolha se todas as metas usam os mesmos dados. Confirme a substituição em **Criar cálculo**.
- **Abrir** valida e mostra a prévia do JSON antes de substituir o rascunho. Experimente os arquivos anteriores da v16 [inicial](exemplos/inicial.json) e [com custos editados](exemplos/custos.json).
- **Salvar → Baixar arquivo JSON** exporta a grade e as entradas em `planejador-cenarios-1`. Com oferta ativa ou despesa vinculada aos km, o aplicativo e o protótipo usam `estudo-cenarios-2`. Com escala semanal, ambos usam `estudo-cenarios-3` e guardam também mês, dias, folgas e totais de origem para evitar arredondamentos sucessivos. O site a partir de 0.1.14 também lê esses documentos. O produto também lê a versão anterior `estudo-cenarios-1`. As hipóteses gerenciais são salvas à parte em **Reservas**.
- **Editar dados** abre as configurações. Jornada, dízimo e demais opções pertencem à combinação de perfil, jornada e meta indicada. A competência e o etanol são compartilhados. A aparência fica no fim desse painel.
- **Calcular** valida o rascunho e percorre as jornadas cadastradas do perfil. A barra reflete as etapas concluídas. Pausas curtas permitem acompanhar a demonstração. Uma falha no contexto selecionado ou cancelamento mantém o aviso de pendência.

| Criar | Configurar | Abrir |
| --- | --- | --- |
| ![Começo do cálculo](mockups/premissas-fontes.png) | ![Painéis por finalidade](mockups/config.png) | ![Confirmação de abertura de arquivo](mockups/abrir.png) |

## Inclua uma despesa

Em **Custos**, escolha **Fixos**, **Variáveis** ou **Recorrentes** e use **Adicionar**. O ponto de interrogação explica o campo por toque, foco ou ponteiro. Escape dispensa a dica antes de fechar o editor.

![Cadastro de garagem por quinzena com equivalente mensal](mockups/quinzena.png)

Digite a cobrança no período contratado. Por exemplo, R$ 80,25 por quinzena aparecem como R$ 160,50 por mês. Ao editar novamente, a interface recupera o valor de R$ 80,25 e o período quinzenal. [Confira as oito periodicidades e como o JSON guarda a origem](validacao.md#valor-e-período). As variáveis usam uma tarifa por km, hora, viagem, dia trabalhado, passagem ou ocorrência e a quantidade mensal do perfil.

O lápis abre a edição. A chave desativa um item sem apagar os valores. **Só ativos** esconde itens sem mudar a soma. A lixeira pede confirmação e permite restaurar depois. **Opções avançadas** oferece cálculo percentual nos períodos nativos. Para desligar um grupo ou o dízimo, use **Editar dados → Dízimo e outros ajustes**.

| Lista de custos | Tarifa por hora | Dízimo e opcionais |
| --- | --- | --- |
| ![Ações por rubrica](mockups/lista.png) | ![Oito horas de estacionamento](mockups/variavel.png) | ![Configuração sem dízimo](mockups/dizimo.png) |

## Confira se o resultado está atualizado

Assim que você altera um dado, o painel avisa que o resultado ainda reflete as entradas anteriores. Cancelar descarta essa edição. Ao aplicar, o aviso acompanha todas as seções. As [prévias](mockups/previa.png) ajudam a estimar o efeito. Salvar o JSON preserva as entradas e mantém a pendência. Execute o cálculo para liberar a impressão.

[![Aviso persistente e despesa com período original](mockups/pendente.png)](mockups/pendente.png)

![Cálculo em andamento com três de seis etapas concluídas](mockups/progresso.png)

## Reproduza o exemplo de impressão

1. Abra [o exemplo atualizado](exemplos/cenarios.json) e calcule o perfil **Equilibrado**, 6 h/dia, meta de 100%. O repasse de R$ 4.820,00 deixa R$ 1.842,00.
2. Em **Editar dados → Veículo e combustível**, troque o preço de R$ 4,00 para R$ 5,00 por litro. Os 250 litros projetados reduzem o lucro para R$ 1.592,00.
3. Aplique, selecione **8 h/dia** e use **Calcular**. O lucro passa a R$ 2.175,00. Confira os limites em **Relatório**. Use **Imprimir ou salvar PDF** com papel A4. Compare os dois documentos no fim da galeria.

A amostra cruza três perfis, quatro jornadas e três metas, com premissas editáveis por objetivo. As quantidades de despesas por uso pertencem ao perfil e são independentes da distância da jornada, como no arquivo de cálculo.

## Galeria

| Celular · resumo | Ajuda por toque | Ajuste com prévia |
| --- | --- | --- |
| ![Barra inferior e resumo](mockups/celular.png) | ![Fórmula e ressalva em diálogo](mockups/ajuda.png) | ![Edição do etanol com impacto no custo](mockups/edicao.png) |

| Configurações | Custos no tema escuro | Fonte ampliada a 125% |
| --- | --- | --- |
| ![Aparência e veículo](mockups/ajustes.png) | ![Despesas ativas no tema escuro](mockups/custos.png) | ![Resumo a 320 pixels com fonte ampliada](mockups/ampliado.png) |

| Tablet · navegação lateral | Desktop · comparação em déficit |
| --- | --- |
| ![Layout de tablet com barra lateral](mockups/tablet.png) | ![Jornada de quatro horas com déficit nos três objetivos](mockups/jornadas.png) |

| A4 · antes | A4 · após alteração |
| --- | --- |
| [![Seis horas com etanol a quatro reais](mockups/folha.png)](mockups/relatorio.pdf) | [![Oito horas com etanol a cinco reais](mockups/folha-ajustada.png)](mockups/ajuste.pdf) |

A ilustração [Estrada](estrada.svg) é original deste estudo. Os 41 símbolos do HTML vêm do Lucide React 1.91.0 já instalado no projeto, com [avisos locais de licença](LICENCA-ICONES.txt). O JavaScript de demonstração permite abertura direta por arquivo. O [adaptador do estudo](modelo.ts) usa as rotinas atuais do projeto e suas [licenças](LICENCAS.md). A aplicação mantém TypeScript, TSX, Sass e o catálogo central.

[Projeto de JeanCarloEM](https://github.com/LucroDeBordo/core) · [MPL-2.0](https://www.mozilla.org/MPL/2.0/) · [Governança](../../AGENTS.md) · [RCF](../../RCF.md)
