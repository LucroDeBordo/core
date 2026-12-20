# Planejador · auditoria da experiência

FT-039 a FT-041 · 20/12/2026 · [pedido](../../.ia.rules/state/requests/FT-039/request.md) e [identidade confirmada](../../.ia.rules/state/requests/FT-039/adendo-01.md) · [abrir estudo](index.html). Esta revisão trata do protótipo local. Nenhuma mudança de produção ou implantação.

## O que foi verificado

O [roteiro automatizado](auditoria.mjs) percorre a mesma aplicação local que o leitor pode abrir. São **pontos de verificação**, incluindo telas, painéis e estados intermediários. A contagem de controles usa identificadores, ações ou nomes distintos vistos durante o percurso. Uma ação repetida em várias linhas pode contar uma vez. A inspeção de rótulos, referências de ícone e largura dos contêineres complementa as ações realmente exercitadas. Não equivale a acionar todas as combinações de campos.

| Janela CSS | Temas testados | Pontos por tema | Identificadores de controles por tema | Síntese impressa do exemplo |
|---|---|---:|---:|---|
| 320 × 660 | Claro e escuro | 53 | 275 | 1 A4 |
| 390 × 900 | Claro e escuro | 53 | 275 | 1 A4 |
| 768 × 900 | Claro e escuro | 53 | 275 | 1 A4 |
| 1366 × 900 | Claro e escuro | 52 | 267 | 1 A4 |

As oito execuções finais terminaram sem erros de página, de asserção ou de verificação dos contêineres monitorados. No desktop a navegação por abas dispensa a verificação da folha de ferramentas compacta. Dados fictícios e resposta salarial simulada de dezembro de 2026. Testes complementares usaram a paleta Íris, alteração de meta e jornada, exclusão cancelada e confirmada e edição do mês no orçamento completo.

## Rastreabilidade dos dez critérios

Os números identificam os critérios do pedido. Os detalhes do contrato estão em [RCF](../../RCF.md), [resultados](../../_RCF/interface-resultados.md), [painéis](../../_RCF/paineis-de-configuracao.md), [custos e intercâmbio](../../_RCF/custos-e-arquivo-do-calculo.md), [gestão](../../_RCF/gestao.md), [identidade](../../_RCF/identidade.md), [princípios e acervo](../../_RCF/evolucao.md), [cenários](../../_RCF/cenarios.md), [estudo](../../_RCF/prototipo-responsivo.md), [premissas](../../_RCF/premissas.md) e [projeções por jornada](../../_RCF/jornadas.md).

| Superfície e critérios | Contrato e questão identificada | Tratamento e evidência |
|---|---|---|
| Entrada, aceite, conta e Sobre · 1, 3, 4, 8 | Identidade 21–29 e evolução 5–8. A chamada genérica e a menção ao provedor podiam sugerir login de verdade | [Apresentação](mockups/iniciar-estudo.png) explica a comparação de horas e o perfil fictício. Exercitados três erros simulados, privacidade antes do acesso, recusa, aceite, recarga, saída e troca de titular. A consulta simulada só ocorreu após o aceite |
| Resumo, atalhos e ajuda · 2–8 | Estudo 2–4, RCF §§4 e 10. No telefone os comandos empurravam a síntese para baixo. Dados do veículo e da cidade pareciam universais | [Resultado antes dos comandos](mockups/resumo-revisao.png), cartão único reposicionado, referência local do exemplo identificada, explicação da margem e alerta de grupos excluídos. Conferidos navegação, ajuda e troca de tamanho |
| Premissas, início e edição · 1–4, 7 | Premissas e jornadas. Exigia repetir o mês, misturava disponibilidade de histórico com conhecimento de gestão e não indicava etapas | [Origem](mockups/origens-estudo.png), dados e conferência. Ajuda opcional, roteiro para iniciante, escolha de nove fontes, reaproveitamento do mês e retorno aos dados. A ausência de repasse permanece explícita mesmo que os km sejam conhecidos |
| Jornada única e histórico · 1–4, 7 | RCF §§7–8 e jornadas. Faltava uma ponte verificável entre durações. Repetir o mesmo líquido ou escalar custos fixos produziria falsa comparação | [Grupos](mockups/registro-turnos.png) e [destinos](mockups/jornadas-revisao.png). Cenários não marcados ficam intactos. Casos de tempo ausente, pesos diferentes, opção de extrapolar, duração divergente, seleção de destinos e arredondamento em [testes](jornadas.test.mjs) e no navegador |
| Jornadas, metas e configurações · 1, 2, 4–7 | Cenários 1–3. A seleção do cartão não era retomada como a do seletor. A jornada personalizada podia produzir chaves vazias incompatíveis com o JSON | [Matriz no tablet](mockups/tablet-jornadas.png). Rótulos de origem, seleção persistida, exclusões booleanas, aviso se a duração mudou. Testado 7,5 h/d com R$ 6.000, retomada e alteração para 7 h/d. Seleção de 8 h/d recuperada após recarga |
| Custos, veículo, retorno, dízimo e grupos · 1–4, 7 | Painéis 1–5 e estudo 6–11. O dízimo inicial e o alcance das despesas precisavam aparecer antes da decisão | Dízimo visível na criação. Conferidos os editores, conversor salarial, inclusão, edição, liga/desliga, remoção e restauração de fixos, recorrentes e variáveis. Quantidades manuais pertencem ao perfil. A FT-043 permite vincular explicitamente uma despesa por km à distância de cada jornada |
| Reservas, orçamento, oferta, demanda, combustíveis, manutenção e arquivos · 2–6, 8 | Gestão 1–10 e RCF §§5–10. Abas fragmentavam palavras e era difícil distinguir os dois cadastros | [Barra no desktop](mockups/painel-orcamento.png), [menu compacto](mockups/ferramentas-compactas.png), orientação por ferramenta e foco ao retornar. Verificadas abertura, navegação, retorno das sete ferramentas e aplicação do orçamento. A biblioteca do estudo e o cadastro do produto têm escopos separados |
| Biblioteca, download, abertura · 1, 2, 7 | Evolução 7–8. A exportação foi cancelada no primeiro ensaio. A indicação de problema estrutural podia ser confundida com falta de espaço | Link de download anexado ao diálogo, pasta de teste explícita e diagnóstico de validação. Testados gravação nomeada, nome e bytes do download, rejeição de arquivo inválido, reimportação do download e biblioteca vazia no outro perfil |
| Cálculo, andamento e relatório · 1, 2, 4–7 | Estudo 6, 9 e 11, resultados 6 e cenários 5. A folha escondia comandos externos e faltava explicitar a parcela extra após cobertura | Comandos e seleção fora da folha, detalhamento pelo mesmo cálculo de extraordinárias, nenhuma entrada na folha. Exercitados bloqueio de relatório pendente, progresso, cancelamento, nova execução, síntese, detalhe e geração de PDF A4 |
| Revisão final · 9, 10 | Evolução 1–4. Evitar divergências entre estudo e interface compartilhada | [Adaptações com verificação da origem](refinar.mjs), [geração](gerar.mjs) e execução final das oito variantes da tabela. As mudanças ficam em docs/ux |

## Reprodução e limites

Use Node 24, dependências do projeto, Chrome e Playwright resolvível no ambiente de teste. O estudo funciona sem Playwright. O roteiro abre perfis descartáveis e usa uma pasta temporária de download sob a raiz.

```sh
node docs/ux/gerar.mjs
node --test docs/ux/premissas.test.mjs docs/ux/jornadas.test.mjs
node docs/ux/auditoria.mjs
npm test
```

A suíte do estudo passou nos 16 testes de entradas e jornadas, inclusive 96 combinações de fontes. TypeScript estrito da entrada do estudo e os 913 testes do produto passaram. O aviso de detecção de módulo ES no Node não impediu a execução.

**Limites de aceite.** A simulação de perfil não testa OAuth real. O roteiro não certifica disponibilidade atual do BCB, persistência em todos os navegadores, cotas reais, cada ramo de cada formulário das ferramentas, cobertura completa do RCF histórico, contraste em cada estado ou comando com leitor de tela. A folha de exemplo não garante uma página para históricos extensos. Abertura em aparelho físico, avaliação com iniciantes e medição de conversão comercial permanecem sem evidência. O estudo não estima a probabilidade de realizar uma renda, nem substitui a revisão dos custos e da capacidade. A projeção salva é independente e conserva a memória agregada. O histórico detalhado por linha não é reconstituído pelo JSON.

## Revisão FT-045 · Jornadas e contribuições

A ação **Dízimo e oferta** permite mudar 12 combinações do exemplo numa única edição com escopo explícito. A prévia mantém o orçamento intacto até aplicar. A linha de cada jornada informa o percentual ou a modalidade fixa. Em telas pequenas, **Ver impacto** leva o foco à comparação sem percorrer os campos novamente. A validação de percentual, a escolha de alcance e o cancelamento integram `auditoria.mjs`.

A matriz repetia fixos por meta e a seleção acionava uma projeção completa. Agora uma execução partilha só subtotais brutos do mesmo perfil e, para variáveis, da mesma distância. O mapa é descartado ao fim do lote. Exclusões, metas, fontes, dízimo e oferta continuam individuais. As projeções confirmadas servem ao alternar jornadas e metas do mesmo perfil. O indicador de progresso distribui uma janela visual de 560 ms entre etapas, descontando o tempo já gasto. A confirmação depende da conclusão real e continua cancelável.

O estudo ainda usa adaptações de código-fonte em `adaptar-pacto.mjs` e `refinar.mjs`. A geração falha em substituições ausentes ou ambíguas. Na integração futura, preferir funções tipadas compartilhadas com o aplicativo e testar explicitamente a evolução do formato de arquivo. Não tentar usar a extensão no site atual. [Medições e limites](validacao.md#ft-045--comparação-de-contribuições).

## FT-047 · Calendário e leitura do gráfico

O assistente e o painel de jornadas distinguem seleção semanal, dias da amostra e contagem mensal direta. A ordem visual e de teclado começa no domingo e termina no sábado. As identidades ISO persistidas continuam de 1 (segunda-feira) a 7 (domingo). A conferência de calendário usa a competência civil sem depender do fuso horário do navegador.

No cartão de custos, o token da oferta tentava resolver na raiz uma cor definida no corpo da página. Isso deixava o arco e o indicador da legenda sem cor. A nova derivação usa o matiz da paleta ativa e acompanha o tema. O roteiro agora compara as cores calculadas dos cinco arcos e seus cinco marcadores nos dois temas, além dos controles de semana e da preservação das escolhas.
