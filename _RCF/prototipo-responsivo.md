# Protótipo responsivo · FT-017 → FT-018

Escopo exclusivo de `docs/ux/`, conforme o [pedido](../.ia.rules/state/requests/FT-017/request.md). Os §§2–4 e 10 e os módulos de produção continuam vigentes. A [pesquisa](../docs/ux/pesquisa.md) orienta uma eventual implementação.

1. **Isolamento.** O estudo DEVE abrir localmente sem instalação ou rede, identificar dados fictícios e manter ajustes em memória. NÃO DEVE acessar o cadastro, simular persistência, instalar dependências, alterar o motor, integrar o build ou disparar publicação. Para abrir por arquivo, admite-se JavaScript de demonstração sem módulo e seleção estática de pictogramas locais com licença. A exceção termina na documentação. [PENDENTE-CODIGO]

2. **Orientação.** A navegação DEVE manter destinos, seleção e acesso aos ajustes ao passar de barra inferior a lateral ou superior. A tela DEVE identificar competência, perfil e jornada, distinguir projeção de medição e permitir comparar as três jornadas pelos dois objetivos do §5. O resumo DEVE ligar resultado, composição de custos e origem de edição sem exigir interpretação de cores. [PENDENTE-CODIGO]

3. **Interação.** Ações DEVEM associar ícone, nome acessível e texto quando o sentido depender dele. Ajuda breve por foco e ponteiro DEVE admitir Escape, permanência e passagem do ponteiro ao texto. Toque DEVE abrir explicação equivalente. Painéis DEVEM admitir teclado, foco visível, fechamento e retorno à origem. O editor DEVE indicar unidade, domínio, erro e efeito antes de aplicar, preservando a última seleção válida no cancelamento. [PENDENTE-CODIGO]

4. **Adaptação.** A interface DEVE refluir até 320 CSS px, com alvos primários de pelo menos 44 × 44 CSS px, contraste de texto comum de 4,5:1 ou maior e foco livre de barras fixas. Transições de orientação DEVEM durar de 120 a 220 ms e cessar com redução de movimento. A validação DEVE abranger celular, tablet, desktop e ampliação. [PENDENTE-CODIGO]

5. **Papel.** A impressão DEVE usar A4 retrato, fundo claro, texto selecionável e o mesmo retrato de dados do resumo, inclusive após ajuste. Identificação, premissas, objetivos, repasse projetado, deduções, margem, resultado e ressalvas DEVEM sobreviver à impressão sem menus, rolagem ou dependência de cor. A demonstração cobre um mês fictício. A adoção DEVE ainda cumprir [interface e resultados](interface-resultados.md), itens 4–6, inclusive pendências e despesas extensas. [PENDENTE-CODIGO]
