# Validação do estudo e plano para o relatório

[Galeria e roteiro de reprodução](README.md) · FT-018 · 18/12/2026

## Evidência local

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

Em cada perfil e jornada, confrontar o lucro do cartão com o da folha e os dois saldos da linha selecionada com os dois saldos da tabela de objetivos. Conferência automatizada dos nove lucros e de 18 saldos. Em seguida imprimir com fundos desativados e sem cabeçalhos do navegador. Cada PDF ocupou uma página A4 retrato, 594,96 × 841,92 pontos, com margem CSS de 15 mm. O texto continuou selecionável.

| Perfil equilibrado | Repasse | Deduções | Lucro | Margem |
| --- | ---: | ---: | ---: | ---: |
| [6 h/dia a R$ 4,00/L](mockups/relatorio.pdf) | R$ 4.820,00 | R$ 2.978,00 | R$ 1.842,00 | 38,2% |
| [8 h/dia a R$ 5,00/L](mockups/ajuste.pdf) | R$ 5.940,00 | R$ 3.909,00 | R$ 2.031,00 | 34,2% |

## Ordem proposta para adoção futura

1. **Preservar as entradas.** Adaptar a navegação ao cabeçalho global, à barra de arquivos e aos editores existentes. Manter identidade, competência, seleção, origem, pendências e retorno ao controle editado. Reservar acesso à avaliação de ofertas. Não levar as amostras nem a aritmética do protótipo para o produto.
2. **Compartilhar a projeção.** Usar os dados de [ScenarioExpenseOverview](../../src/components/ScenarioExpenseOverview.tsx) e [MonthlyProjection](../../src/components/MonthlyProjection.tsx) para tela e papel. Conferir extraordinárias ativas, coberturas, vínculos e retornos sem duplicar parcelas. Distinguir exclusão, zero, dado ausente e resultado desatualizado. Preservar o arquivo restaurável completo.
3. **Preservar os dois relatórios.** [printReport](../../src/components/print-report.ts) distingue orçamento e [oferta](../../src/components/OfferReport.tsx). Os [estilos de impressão](../../src/_offer-report.scss) dependem dos ancestrais e de seletores de filhos diretos. Ao inserir painéis, testar os dois destinos antes de mudar a hierarquia. Garantir que recolher um painel não retire linhas do papel e que cancelar a impressão restaure o estado. Manter 15 mm, cabeçalhos repetidos, títulos junto às linhas e quebras entre registros.
4. **Liberar só após validação própria.** Comparar tela, reabertura JSON, PDF e papel em casos de dados incompletos, cenário extenso, duas ou mais páginas, temas e troca de perfil. Repetir com leitor de tela, aparelhos reais, Safari/iOS, Firefox e Edge. Medir custo de bundle e confirmar compreensão com motoristas. A demonstração não cobre esses aceites nem altera a publicação.
