# Planejador UberX · Estudo de interface

**Quanto sobra no mês se eu mudar de jornada?** O resumo relaciona essa decisão ao repasse previsto, aos custos e às duas metas de lucro. A mesma escolha acompanha a consulta das despesas e a impressão.

Abra [index.html](index.html) no navegador a partir da cópia local, mantendo os arquivos da pasta juntos. A demonstração funciona sem instalação, servidor ou rede. No GitHub, use as imagens e os PDFs abaixo. O produto publicado permanece separado.

[Pesquisa e bibliotecas](pesquisa.md) · [Critérios do protótipo](../../_RCF/prototipo-responsivo.md) · [Verificação e migração](validacao.md)

![Resumo no desktop com lucro, decomposição dos custos e seis comparações](mockups/desktop.png)

## Experimente uma decisão

1. No perfil **Equilibrado**, compare 3, 6 e 8 h/dia. A linha selecionada atualiza o resumo. O botão de ajuda junto ao lucro mostra a conta.
2. Em **Custos**, abra as deduções. Em **Editar preço**, troque o etanol de R$ 4,00 para R$ 5,00 por litro. Com 6 h/dia, os 250 litros projetados reduzem o lucro de R$ 1.842,00 para R$ 1.592,00. Cancelar preserva o valor original.
3. Aplique a alteração e selecione **8 h/dia**. Em **Relatório**, o lucro passa a R$ 2.031,00. Use **Imprimir ou salvar PDF** com papel A4. Compare o [orçamento inicial](mockups/relatorio.pdf) com o [orçamento ajustado](mockups/ajuste.pdf).
4. Abra **Configurações** para testar o tema escuro e a redução de movimento. Recarregue para restaurar a amostra.

Os dados são fictícios. Os nove exemplos cruzam três perfis com três jornadas. Em cada exemplo, as metas de 15% e 100% do salário mínimo usam a mesma projeção para tornar visível a diferença entre os objetivos. No motor de produção, a aceitação de ofertas pode mudar as próprias premissas de cada objetivo.

## Galeria

| Celular · resumo | Ajuda por toque | Ajuste com prévia |
| --- | --- | --- |
| ![Barra inferior e resumo](mockups/celular.png) | ![Fórmula e ressalva em diálogo](mockups/ajuda.png) | ![Edição do etanol com impacto no lucro](mockups/edicao.png) |

| Configurações | Custos no tema escuro | Fonte ampliada a 125% |
| --- | --- | --- |
| ![Aparência e veículo](mockups/ajustes.png) | ![Custos com combustível expandido](mockups/custos.png) | ![Resumo a 320 pixels com fonte ampliada](mockups/ampliado.png) |

| Tablet · navegação lateral | Desktop · comparação em déficit |
| --- | --- |
| ![Layout de tablet com barra lateral](mockups/tablet.png) | ![Jornada de três horas com déficit nos dois objetivos](mockups/jornadas.png) |

| A4 · antes | A4 · após alteração |
| --- | --- |
| [![Seis horas com etanol a quatro reais](mockups/folha.png)](mockups/relatorio.pdf) | [![Oito horas com etanol a cinco reais](mockups/folha-ajustada.png)](mockups/ajuste.pdf) |

A ilustração [Estrada](estrada.svg) é original deste estudo. Os 29 símbolos do HTML vêm do Lucide React 1.91.0 já instalado no projeto, com [avisos locais de licença](LICENCA-ICONES.txt). O JavaScript de demonstração permite abertura direta por arquivo. A aplicação mantém TypeScript, TSX, Sass e o catálogo central.

[Projeto de JeanCarloEM](https://github.com/jcempro/uber) · [MPL-2.0](https://www.mozilla.org/MPL/2.0/) · [Governança](../../AGENTS.md) · [RCF](../../RCF.md)
