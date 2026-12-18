# Validação do estudo e plano para o relatório

[Galeria e roteiro de reprodução](README.md) · FT-018 · 18/12/2026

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

## Reprodução do adaptador local

O [adaptador](modelo.ts) usa as rotinas do projeto para abrir, normalizar e projetar dados. Para conferir o [artefato local](motor.js) a partir da raiz, usar a API de Vite instalada, sem gravar a saída no diretório de publicação.

```js
import { build } from "vite"
const [{ output }] = await build({
  configFile: false, publicDir: false, logLevel: "error",
  build: {
    write: false, target: "es2024", minify: true, license: true,
    lib: { entry: "docs/ux/modelo.ts", name: "Motor", formats: ["iife"] }
  }
})
```

Comparar o código do único bloco JavaScript após a primeira linha de atribuição de `motor.js` e o texto do ativo de [licenças](LICENCAS.md). Normalizar para LF com uma quebra final e retirar espaços no fim das linhas. A reconstrução em memória coincidiu com ambos os arquivos.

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
