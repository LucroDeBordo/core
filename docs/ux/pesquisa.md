# Como um motorista compara jornadas no celular?

Estudo de 18/12/2026 · [Critérios da FT-017](../../_RCF/prototipo-responsivo.md)

A pergunta que organiza a primeira tela é “quanto sobra no mês?”. Logo abaixo vêm os fatores que mudam a resposta. O motorista escolhe perfil e jornada, vê quanto falta ou sobra para cada objetivo e abre a composição de custos. O exemplo usa dezembro de 2026 e as metas do RCF §§5 e 11. Valores ilustrativos servem para comparar estados da interface.

## Decisões para testar

| Evidência | Aplicação | Como contestar a escolha |
| --- | --- | --- |
| [Navegação adaptativa do Android](https://developer.android.com/develop/ui/compose/layouts/adaptive/build-adaptive-navigation) | Manter quatro destinos com ícones e nomes. Usar a zona inferior no telefone, uma lateral no tablet e navegação horizontal quando os nomes couberem. A referência é de ergonomia, sem incorporar Compose. | Rodar o aparelho com uma jornada selecionada. Conferir que a mudança mantém o destino, os valores e a ordem de leitura. |
| [Refluxo](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) e [tamanho mínimo](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) da WCAG 2.2 | Escolher 44 px como alvo principal de projeto. O mínimo AA de 24 px tem exceções. Empilhar comparações em largura equivalente a 320 px, inclusive com zoom. | Verificar se o último comando e o foco permanecem visíveis acima da barra. |
| [Conteúdo adicional](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html) e [limite de tooltip no toque](https://react-aria.adobe.com/Tooltip) | Manter o dado essencial à vista. Oferecer uma dica curta por foco ou ponteiro e acesso por botão a uma explicação com unidade e consequência. | Usar Tab, Escape e toque sem depender de pressão longa. Mover o ponteiro até a dica. |
| [Diálogo modal da WAI](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) | Uma superfície temporária para editar, foco contido e cancelamento reversível. Usar expansão local para consultar custos sem perder a posição. | Cancelar uma alteração inválida e conferir foco, valor original e relatório. |
| [Impressão CSS](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Media_queries/Printing) e [formato da página](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@page/size) | Separar composição de papel e tela, partilhar os dados e imprimir mesmo de outra seção. | Conferir PDF A4 sem gráficos de fundo e com contexto alterado. |

## Escolha de componentes

O produto já inclui React 19, Sass, Vite e Lucide. A comparação distingue responsabilidades que a equipe deixaria de manter. Não houve instalação, benchmark de pacotes ou aprovação de versão.

| Candidato | O que aproveitaria | Custo e decisão |
| --- | --- | --- |
| HTML e CSS nativos | `dialog`, `details`, controles de formulário e media queries cobrem o estudo sem bibliotecas adicionais. | Referência inicial. A equipe ainda cuida do posicionamento de dicas, textos e estados. |
| [React Aria Components](https://react-aria.adobe.com/Popover) · [Apache-2.0](https://github.com/adobe/react-spectrum) | Popover com restauração de foco, disparador e tratamento de sobreposição. O Tooltip separa ajuda transitória da interação por toque. | Primeiro candidato para um teste isolado dos controles de ajuda. Exige estilos e integração do estado com o editor tipado. |
| [Radix Primitives](https://www.radix-ui.com/primitives/docs/components/tooltip) · [MIT](https://github.com/radix-ui/primitives) | Tooltip, [Popover](https://www.radix-ui.com/primitives/docs/components/popover) e fechamento de camadas. | Alternativa se reduzir o código de posicionamento e foco no mesmo teste. Evitar duas soluções de sobreposição. |
| [Mantine AppShell](https://mantine.dev/core/app-shell/) · [MIT](https://github.com/mantinedev/mantine) | Cabeçalho, barra lateral e recolhimento distintos em tela compacta e ampla. | Referência de organização. Adiar a suíte até demonstrar vantagem sobre a grade CSS e compatibilidade com a impressão. |

Para decidir, implementar a mesma ajuda e o mesmo editor em ramos experimentais. Comparar com o nativo usando o lockfile, Node 24 e o mesmo build ES2024. Registrar versões, manutenção, licença, integridade, auditoria, compatibilidade de pares com React, módulos efetivamente incluídos, diferenças de JS/CSS gzip, linhas próprias, testes e esforço de manutenção. Aplicar o fator 1,25 do RCF §2 só à estimativa de desenvolvimento próprio. Rejeitar perda de acessibilidade, funcionamento offline, isolamento de dados ou paridade A4. Adoção depende de ganho demonstrado e decisão própria.

Na migração, usar o catálogo único do §3 e conservar a barra global de arquivos, os painéis e os formatos salvos. O estudo demonstra abertura e download pelo contrato v16, sem acessar o armazenamento da aplicação. A integração com o produto permanece para avaliação futura. Uma hipótese a validar com motoristas é se eles conseguem identificar o déficit, explicar qual despesa o alterou e imprimir o cenário correto sem ajuda do avaliador.
